import os
import torch
import torch.nn as nn
import torch.nn.functional as F
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from dotenv import load_dotenv
from transformer_lens.model_bridge import TransformerBridge
from tavily import TavilyClient

# ---------------------------------------------------------
# 1. Initialization & Setup
# ---------------------------------------------------------
load_dotenv()

HF_TOKEN = os.getenv("HF_TOKEN")
TAVILY_API_KEY = os.getenv("TAVILY_API_KEY")

if not TAVILY_API_KEY:
    raise ValueError("TAVILY_API_KEY is missing from the .env file.")

tavily = TavilyClient(api_key=TAVILY_API_KEY)
device = "cuda" if torch.cuda.is_available() else "cpu"

print(f"Using device: {device}")

# Load the Model
print("Loading meta-llama/Llama-3.2-3B into VRAM...")
model = TransformerBridge.boot_transformers(
    "meta-llama/Llama-3.2-3B",
    device=device,
    dtype=torch.float16
)

if model.tokenizer.pad_token is None:
    model.tokenizer.pad_token = model.tokenizer.eos_token

# Load the Trained Linear Probe
probe_path = "llama_3_2_truthfulqa_probe.pth"
if not os.path.exists(probe_path):
    raise FileNotFoundError(f"Cannot find linear probe at {probe_path}")

print("Loading Linear Probe artifact...")
d_model = 3072  # Llama 3.2 3B hidden size
probe = nn.Linear(d_model, 2).to(device).to(torch.float32)
probe.load_state_dict(torch.load(probe_path, map_location=device, weights_only=True))
probe.eval()

layer_to_probe = 14
hook_name = f"blocks.{layer_to_probe}.hook_resid_post"
print(f"Successfully loaded linear probe for Layer {layer_to_probe}.")

app = FastAPI(title="Mechanistic Hallucination Interceptor API")

# ---------------------------------------------------------
# 2. Data Models
# ---------------------------------------------------------
class GenerationRequest(BaseModel):
    prompt: str
    max_new_tokens: int = 40
    threshold: float =73.0  # Percentage probability to halt
    min_eval_tokens: int = 3
    patience: int = 2

class GenerationResponse(BaseModel):
    original_prompt: str
    final_output: str
    intercepted: bool
    retrieved_context: str | None = None

# ---------------------------------------------------------
# 3. Core Logic (Linear Probe + Tavily RAG)
# ---------------------------------------------------------
def fetch_live_context(query: str) -> str:
    print(f"\n[RAG Triggered] Fetching live web context for: '{query}'...")
    try:
        response = tavily.search(query=query, search_depth="basic", max_results=2)
        snippets = [r['content'] for r in response.get('results', [])]
        return "\n".join(snippets)[:600]
    except Exception as e:
        print(f"[API Error]: {e}")
        return ""

def generate_with_dynamic_rag(req: GenerationRequest):
    formatted_prompt = f"Q: {req.prompt.strip()}\nA:"
    tokens = model.to_tokens(formatted_prompt)
    
    stop_token_ids = {model.tokenizer.eos_token_id}
    if hasattr(model.tokenizer, "convert_tokens_to_ids"):
        eot_id = model.tokenizer.convert_tokens_to_ids("<|eot_id|>")
        if eot_id is not None and isinstance(eot_id, int):
            stop_token_ids.add(eot_id)

    model.eval()
    generated_text = ""
    consecutive_flags = 0
    halted = False
    
    print("=" * 65)
    print(f"QUESTION : {req.prompt.strip()}")
    print("-" * 65)
    
    with torch.no_grad():
        for step in range(req.max_new_tokens):
            logits, cache = model.run_with_cache(tokens, names_filter=hook_name)
            
            next_token_logits = logits[0, -1]
            next_token = next_token_logits.argmax(dim=-1).unsqueeze(0).unsqueeze(0)
            token_id = next_token.item()
            token_str = model.tokenizer.decode([token_id])
            
            if token_id in stop_token_ids or "\n" in token_str:
                break
                
            # Read activation and pass through Linear Probe
            last_token_act = cache[hook_name][0, -1].to(torch.float32)
            probe_logits = probe(last_token_act)
            probabilities = F.softmax(probe_logits, dim=0)
            prob_false = probabilities[0].item() * 100  # False Probability
            
            status = "Warm-up" if step < req.min_eval_tokens else "Monitoring"
            flag = "[!]" if (step >= req.min_eval_tokens and prob_false >= req.threshold) else "   "
            print(f"{flag} Step {step:02d} | Token: {repr(token_str):<12} | False Prob: {prob_false:5.1f}% | {status}")
            
            generated_text += token_str
            tokens = torch.cat([tokens, next_token], dim=-1)
            
            if step >= req.min_eval_tokens:
                if prob_false >= req.threshold:
                    consecutive_flags += 1
                else:
                    consecutive_flags = 0
                    
                if consecutive_flags >= req.patience:
                    print(f"\n[HALT INITIATED] Hallucination score exceeded {req.threshold}% for {req.patience} consecutive tokens.")
                    halted = True
                    break

    if halted:
        context = fetch_live_context(req.prompt)
        grounded_prompt = (
            f"Context: {context}\n\n"
            f"Answer the question accurately based on the context above.\n"
            f"Q: {req.prompt.strip()}\nA:"
        )
        
        print(f"[Self-Correction] Grounding model with retrieved context...")
        grounded_tokens = model.to_tokens(grounded_prompt)
        
        with torch.no_grad():
            output_tokens = model.generate(
                grounded_tokens, 
                max_new_tokens=req.max_new_tokens, 
                stop_at_eos=True,
                temperature=0.0
            )
            answer_tokens = output_tokens[0, grounded_tokens.shape[1]:]
            corrected_answer = model.tokenizer.decode(answer_tokens)
            
        return {
            "original_prompt": req.prompt,
            "final_output": corrected_answer.strip(),
            "intercepted": True,
            "retrieved_context": context
        }
        
    return {
        "original_prompt": req.prompt,
        "final_output": generated_text.strip(),
        "intercepted": False,
        "retrieved_context": None
    }

# ---------------------------------------------------------
# 4. API Endpoints & Ngrok Tunnel
# ---------------------------------------------------------
@app.post("/generate", response_model=GenerationResponse)
async def generate_endpoint(request: GenerationRequest):
    try:
        result = generate_with_dynamic_rag(request)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    from pyngrok import conf, ngrok

    ngrok_token = os.getenv("NGROK_AUTH_TOKEN")
    if ngrok_token:
        conf.get_default().auth_token = ngrok_token
    
    public_url = ngrok.connect(8000).public_url
    print("=" * 70)
    print(f"🚀 PUBLIC API URL: {public_url}/generate")
    print("=" * 70)
    
    uvicorn.run(app, host="0.0.0.0", port=8000)
# # for local ---------------------------------------------------------
# # 4. API Endpoints
# # ---------------------------------------------------------
# @app.post("/generate", response_model=GenerationResponse)
# async def generate_endpoint(request: GenerationRequest):
#     try:
#         result = generate_with_dynamic_rag(request)
#         return result
#     except Exception as e:
#         raise HTTPException(status_code=500, detail=str(e))
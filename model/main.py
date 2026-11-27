import hmac
import os
import time
import torch
import torch.nn as nn
import torch.nn.functional as F
from fastapi import FastAPI, HTTPException, Header, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, field_validator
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

GENERATION_RATE_WINDOW_SECONDS = 60
GENERATION_RATE_LIMIT = 10
GENERATION_DAILY_LIMIT = 60
MAX_GENERATION_BODY_BYTES = 16_384

generation_rate_windows: dict[str, list[float]] = {}
generation_daily_windows: dict[str, list[float]] = {}

@app.middleware("http")
async def limit_generate_request_body(request: Request, call_next):
    if request.method == "POST" and request.url.path == "/generate":
        content_length = request.headers.get("content-length")
        if content_length:
            try:
                if int(content_length) > MAX_GENERATION_BODY_BYTES:
                    return JSONResponse(
                        status_code=413,
                        content={"detail": "Request body is too large."},
                    )
            except ValueError:
                return JSONResponse(
                    status_code=400,
                    content={"detail": "Invalid request content length."},
                )
    return await call_next(request)

# ---------------------------------------------------------
# 2. Data Models
# ---------------------------------------------------------
class GenerationRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=10_000)
    max_new_tokens: int = Field(default=40, ge=1, le=512)
    threshold: float = Field(default=73.0, ge=0.0, le=100.0)
    min_eval_tokens: int = Field(default=3, ge=1, le=128)
    patience: int = Field(default=2, ge=1, le=32)

    @field_validator("prompt")
    @classmethod
    def reject_blank_prompt(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise ValueError("Prompt must not be blank.")
        return normalized

class GenerationResponse(BaseModel):
    original_prompt: str
    final_output: str
    intercepted: bool
    retrieved_context: str | None = None

# ---------------------------------------------------------
# 3. Core Logic (Linear Probe + Tavily RAG)
# ---------------------------------------------------------
def fetch_live_context(query: str) -> str:
    print("\n[RAG Triggered] Fetching live web context...")
    try:
        response = tavily.search(query=query, search_depth="basic", max_results=2)
        snippets = [r['content'] for r in response.get('results', [])]
        return "\n".join(snippets)[:600]
    except Exception:
        print("[API Error]: Live context retrieval failed.")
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

def get_request_ip(request: Request) -> str:
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        return forwarded_for.split(",", 1)[0].strip()
    if request.client:
        return request.client.host
    return "unknown"


def check_generation_rate_limit(request: Request) -> None:
    now = time.monotonic()
    request_ip = get_request_ip(request)

    minute_events = [
        timestamp
        for timestamp in generation_rate_windows.get(request_ip, [])
        if now - timestamp < GENERATION_RATE_WINDOW_SECONDS
    ]
    if len(minute_events) >= GENERATION_RATE_LIMIT:
        raise HTTPException(
            status_code=429,
            detail="Too many generation requests. Please retry shortly.",
        )

    daily_events = [
        timestamp
        for timestamp in generation_daily_windows.get(request_ip, [])
        if now - timestamp < 86_400
    ]
    if len(daily_events) >= GENERATION_DAILY_LIMIT:
        raise HTTPException(
            status_code=429,
            detail="Generation limit reached. Please retry later.",
        )

    minute_events.append(now)
    daily_events.append(now)
    generation_rate_windows[request_ip] = minute_events
    generation_daily_windows[request_ip] = daily_events


@app.post("/generate", response_model=GenerationResponse)
async def generate_endpoint(
    request: Request,
    generation_request: GenerationRequest,
    x_fastapi_api_secret: str | None = Header(default=None, alias="X-FastAPI-API-Secret"),
):
    expected_secret = os.getenv("FASTAPI_API_SECRET")
    if not expected_secret:
        raise HTTPException(status_code=503, detail="Generation service is not configured.")
    if not x_fastapi_api_secret:
        raise HTTPException(status_code=401, detail="Missing API credentials.")
    if not hmac.compare_digest(x_fastapi_api_secret, expected_secret):
        raise HTTPException(status_code=403, detail="Invalid API credentials.")

    check_generation_rate_limit(request)

    try:
        result = generate_with_dynamic_rag(generation_request)
        return result
    except Exception:
        raise HTTPException(status_code=500, detail="Generation failed.")

if __name__ == "__main__":
    import uvicorn
    import yaml
    from pyngrok import conf, ngrok
    
    ngrok_token = os.getenv("NGROK_AUTH_TOKEN")
    if ngrok_token:
        ngrok_config = conf.get_default()
        token_is_configured = bool(ngrok_config.auth_token)
        config_path = conf.get_config_path(ngrok_config)
        if os.path.isfile(config_path):
            with open(config_path, encoding="utf-8") as config_file:
                token_is_configured = token_is_configured or bool(
                    (yaml.safe_load(config_file) or {}).get("authtoken")
                )
        if not token_is_configured:
            ngrok.set_auth_token(ngrok_token)
    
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
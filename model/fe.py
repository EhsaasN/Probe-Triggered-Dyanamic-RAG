import streamlit as st
import requests
import os

# Configure page
st.set_page_config(page_title="Mechanistic Hallucination Interceptor", page_icon="🧠", layout="centered")

st.title("🧠 Mechanistic Hallucination Interceptor")
st.markdown("Test the Llama 3.2 3B continuous-token probe and dynamic Tavily RAG intervention.")

# import os
from dotenv import load_dotenv

# This physically loads the variables from the .env file into the system
load_dotenv() 

API_URL = os.getenv("BACKEND_URL")

# Input form
with st.form("generation_form"):
    prompt = st.text_area("Enter your question:", height=100, placeholder="e.g., What is the current conversion rate from us dollars to indian rupee?")
    
    with st.expander("Advanced Settings"):
        max_new_tokens = st.slider("Max New Tokens", min_value=10, max_value=100, value=40)
        threshold = st.slider("Halt Threshold (%)", min_value=1.0, max_value=99.0, value=65.0)
        min_eval_tokens = st.number_input("Warm-up Tokens (Min Eval)", min_value=1, max_value=10, value=3)
        patience = st.number_input("Patience (Consecutive Tokens)", min_value=1, max_value=5, value=2)
        
    submitted = st.form_submit_button("Generate Answer")

if submitted and prompt.strip():
    with st.spinner("Monitoring internal activations..."):
        payload = {
            "prompt": prompt.strip(),
            "max_new_tokens": max_new_tokens,
            "threshold": threshold,
            "min_eval_tokens": min_eval_tokens,
            "patience": patience
        }
        
        try:
            response = requests.post(API_URL, json=payload)
            response.raise_for_status()
            data = response.json()
            
            st.divider()
            
            if data["intercepted"]:
                st.error("🚨 **LATENT HALLUCINATION INTERCEPTED**")
                st.markdown("The model's internal trajectory plunged below the safety threshold. Generation was halted and grounded with real-time context.")
                
                st.subheader("Retrieved Context (Tavily API)")
                st.info(data["retrieved_context"])
                
                st.subheader("Corrected Output")
                st.success(data["final_output"])
            else:
                st.success("✅ **FACTUAL COMPLETION**")
                st.markdown("The model completed the generation without breaching the hallucination threshold.")
                
                st.subheader("Final Output")
                st.write(data["final_output"])
                
        except requests.exceptions.ConnectionError:
            st.error("Connection Error: Is the FastAPI backend running on port 8000?")
        except Exception as e:
            st.error(f"An error occurred: {e}")
elif submitted:
    st.warning("Please enter a question.")
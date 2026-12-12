"""HiMind Emotion Recognition: Streamlit demo.

Loads the trained model Alina07Amir/himind-emotion-roberta from the Hugging Face Hub
and shows the detected emotions. Same decision logic as hf-space/app.py (/predict).
Run locally:  streamlit run streamlit-demo/app.py
"""
import json
import os

import pandas as pd
import streamlit as st
import torch
from huggingface_hub import hf_hub_download
from transformers import AutoModelForSequenceClassification, AutoTokenizer

MODEL_PATH = os.getenv("EMOTION_MODEL_PATH", "Alina07Amir/himind-emotion-roberta")
MAX_LENGTH = 128
DEFAULT_THRESHOLD = 0.35
UNKNOWN_CUTOFF = 0.25
MAX_CHARS = 1000

EXAMPLES = [
    "I have my final exams next week and I cannot stop worrying about failing.",
    "I finally got the job! I am so happy and relieved.",
    "I feel so alone lately, nobody seems to care.",
    "My roommate keeps ignoring me and I am furious.",
]

st.set_page_config(page_title="HiMind Emotion Recognition", page_icon="🧠", layout="centered")


@st.cache_resource(show_spinner="Loading the model (first run takes a minute)...")
def load_model():
    tokenizer = AutoTokenizer.from_pretrained(MODEL_PATH)
    model = AutoModelForSequenceClassification.from_pretrained(MODEL_PATH)
    model.eval()
    try:
        path = hf_hub_download(repo_id=MODEL_PATH, filename="label_config.json")
        with open(path, "r", encoding="utf-8") as f:
            thresholds = json.load(f).get("thresholds", {})
    except Exception:
        thresholds = {}
    return tokenizer, model, thresholds


def analyze(text: str):
    tokenizer, model, thresholds = load_model()
    inputs = tokenizer(text, return_tensors="pt", truncation=True, max_length=MAX_LENGTH)
    with torch.no_grad():
        probs = torch.sigmoid(model(**inputs).logits[0]).tolist()

    scored = sorted(
        ((model.config.id2label[i], float(p)) for i, p in enumerate(probs)),
        key=lambda x: x[1],
        reverse=True,
    )
    active = [(l, p) for l, p in scored if p >= thresholds.get(l, DEFAULT_THRESHOLD)]
    status = "detected"
    if not active:
        top_label, top_prob = scored[0]
        if top_prob < UNKNOWN_CUTOFF:
            return {"primary": "unknown", "status": "insufficient_evidence", "emotions": []}, scored
        active, status = [(top_label, top_prob)], "ambiguous"

    non_neutral = [(l, p) for l, p in active if l != "neutral"]
    ordered = non_neutral or active
    emotions = [
        {"emotion": l, "confidence": round(p, 4), "intensity": max(1, min(100, round(p * 100)))}
        for l, p in ordered[:4]
    ]
    return {"primary": ordered[0][0], "status": status, "emotions": emotions}, scored


st.title("🧠 HiMind Emotion Recognition")
st.caption(f"Model: `{MODEL_PATH}` · RoBERTa fine-tuned on GoEmotions + EmpatheticDialogues")

if "text" not in st.session_state:
    st.session_state.text = ""

st.write("Try an example or write your own message:")
cols = st.columns(len(EXAMPLES))
for i, ex in enumerate(EXAMPLES):
    if cols[i].button(f"Example {i + 1}", use_container_width=True):
        st.session_state.text = ex

text = st.text_area("Message", key="text", max_chars=MAX_CHARS, height=120,
                    placeholder="e.g. I feel anxious about my exams...")

if st.button("Detect emotions", type="primary"):
    if not text.strip():
        st.warning("Please type a message first.")
    else:
        result, scored = analyze(text.strip())
        if result["primary"] == "unknown":
            st.info("No clear emotion detected in this message.")
        else:
            st.success(f"Primary emotion: **{result['primary']}** ({result['status']})")
            st.dataframe(pd.DataFrame(result["emotions"]), hide_index=True, use_container_width=True)
        st.subheader("All emotion probabilities")
        st.bar_chart(pd.DataFrame(scored, columns=["emotion", "probability"]).set_index("emotion"))
        with st.expander("Raw JSON"):
            st.json(result)

st.divider()
st.caption("HiMind provides guidance only. This demo does not diagnose any condition and is not a "
           "substitute for professional or emergency support.")

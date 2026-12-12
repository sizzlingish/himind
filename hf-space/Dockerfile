FROM python:3.11-slim

WORKDIR /app

# CPU-only PyTorch (much smaller than the default CUDA build)
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

ENV EMOTION_MODEL_PATH=Alina07Amir/himind-emotion-roberta
ENV HF_HOME=/app/hf-cache

# Bake the model into the image so cold starts don't re-download ~500 MB.
RUN python -c "from huggingface_hub import snapshot_download; snapshot_download('${EMOTION_MODEL_PATH}')"

COPY app.py .

# Hugging Face Spaces uses 7860; Cloud Run injects $PORT.
ENV PORT=7860
EXPOSE 7860
CMD ["sh", "-c", "uvicorn app:app --host 0.0.0.0 --port ${PORT}"]

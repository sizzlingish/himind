# HiMind deployment

| Part | Folder | Host |
|---|---|---|
| Frontend | `frontend/` | Vercel (root `vercel.json`) |
| Backend | `backend/` + `chatbot/` | Render (`render.yaml`) |
| Emotion model | `hf-space/` | Google Cloud Run (below) |

## Emotion model on Google Cloud Run

Requires a Google Cloud project with billing enabled (card needed; the free tier covers light use).

```bash
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com

gcloud run deploy himind-emotion \
  --source hf-space \
  --region us-central1 \
  --port 7860 \
  --memory 4Gi --cpu 2 \
  --min-instances 0 --max-instances 1 \
  --allow-unauthenticated
```

The first build takes ~10 minutes. The command prints a service URL; check `<URL>/health`.

Then set on the Render backend:

- `EMOTION_SERVICE_URL` = the Cloud Run URL (no trailing slash)
- `EMOTION_SERVICE_TIMEOUT_MS` = `8000`

`--max-instances 1` caps usage so it stays inside the free tier. The same `hf-space/` folder also works as a Hugging Face Docker Space.

## No card? Free option: run the model from Colab

Open `colab/himind_emotion_colab.ipynb` in Google Colab and run all cells. It starts the model API and prints a public `trycloudflare.com` URL. Set that as `EMOTION_SERVICE_URL` on the backend. Keep the notebook open; the URL changes each restart. Good for demos and presentations, not for permanent hosting.

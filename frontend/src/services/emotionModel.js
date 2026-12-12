// Runs the HiMind emotion model (RoBERTa, ONNX int8) in the user's browser.
// The model files are downloaded once from the Hugging Face Hub and cached by the browser,
// so no server, GPU or paid hosting is needed. Everything here fails soft: if the model
// can't load, the chatbot simply falls back to the server-side detection.
import { decideEmotion } from "./emotionDecision";

const MODEL_ID = import.meta.env.VITE_EMOTION_MODEL_ID || "Alina07Amir/himind-emotion-roberta-onnx";
const ENABLED = import.meta.env.VITE_EMOTION_MODEL_ENABLED !== "false";
const MAX_LENGTH = 128;

let loadPromise = null;
let ready = null; // { tokenizer, model, id2label, thresholds }
let failed = false;
let listeners = new Set();

export const getEmotionModelStatus = () => (!ENABLED ? "disabled" : ready ? "ready" : failed ? "failed" : loadPromise ? "loading" : "idle");
export const onEmotionModelStatus = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const notify = () => listeners.forEach((fn) => fn(getEmotionModelStatus()));

async function fetchThresholds() {
  try {
    const res = await fetch(`https://huggingface.co/${MODEL_ID}/resolve/main/label_config.json`);
    if (!res.ok) return {};
    const data = await res.json();
    return data.thresholds || {};
  } catch {
    return {};
  }
}

/** Start downloading the model in the background (safe to call many times). */
export function preloadEmotionModel() {
  if (!ENABLED || loadPromise) return loadPromise;
  loadPromise = (async () => {
    try {
      const { AutoTokenizer, AutoModelForSequenceClassification, env } = await import("@huggingface/transformers");
      env.allowLocalModels = false;
      const [tokenizer, model, thresholds] = await Promise.all([
        AutoTokenizer.from_pretrained(MODEL_ID),
        AutoModelForSequenceClassification.from_pretrained(MODEL_ID, { dtype: "q8" }),
        fetchThresholds(),
      ]);
      ready = { tokenizer, model, id2label: model.config.id2label, thresholds };
    } catch (err) {
      console.warn("HiMind emotion model could not be loaded in the browser:", err);
      failed = true;
    }
    notify();
  })();
  notify();
  return loadPromise;
}

/**
 * Returns an EmotionSchema-shaped object, or null if the model isn't ready / fails.
 * Never throws and never blocks the chat waiting for a download.
 */
export async function predictEmotionInBrowser(text) {
  if (!ready) return null;
  try {
    const inputs = ready.tokenizer(text, { truncation: true, max_length: MAX_LENGTH });
    const { logits } = await ready.model(inputs);
    const probs = {};
    Array.from(logits.data).forEach((z, i) => {
      probs[ready.id2label[i]] = 1 / (1 + Math.exp(-z));
    });
    return decideEmotion(probs, ready.thresholds);
  } catch (err) {
    console.warn("Browser emotion prediction failed:", err);
    return null;
  }
}

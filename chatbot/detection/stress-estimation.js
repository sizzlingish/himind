// Language-based stress estimation (low / moderate / high). Rule-based fallback.
// This estimates stress expressed in the text only. It is not a clinical measure.

const STRESS_WORDS = [
  "stressed", "stress", "pressure", "overwhelmed", "exhausted", "burnout", "burnt out", "deadline",
  "can't cope", "cannot cope", "too much", "breaking down", "falling apart", "panic", "anxious",
  "can't breathe", "can't sleep", "no time", "drowning", "swamped", "behind on",
];
const RELIEF_WORDS = ["fine", "okay", "calm", "relaxed", "peaceful", "better", "manageable", "under control"];

function count(text, words) {
  return words.filter((w) => text.includes(w)).length;
}

/**
 * @param {string} message
 * @param {{ emotion?: {primary:string, intensity:string}, topics?: string[] }} [context]
 */
export function ruleBasedStress(message, context = {}) {
  const text = message.toLowerCase();
  let score = count(text, STRESS_WORDS) - count(text, RELIEF_WORDS);

  const { emotion, topics = [] } = context;
  if (emotion && ["fear", "anger", "sadness"].includes(emotion.primary)) {
    if (emotion.intensity === "high") score += 2;
    else if (emotion.intensity === "moderate") score += 1;
  }
  if (topics.includes("academic_stress") || topics.includes("anxiety")) score += 1;

  let level = "low";
  if (score >= 4) level = "high";
  else if (score >= 2) level = "moderate";

  return { level, confidence: 0.5 };
}

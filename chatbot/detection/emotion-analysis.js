// Emotion analysis + intensity. Rule-based fallback used when Gemini is unavailable or returns bad output.

const EMOTION_KEYWORDS = {
  happiness: ["happy", "glad", "great", "amazing", "excited", "joy", "proud", "relieved", "grateful", "good news", "wonderful", "better today"],
  sadness: ["sad", "cry", "crying", "depressed", "heartbroken", "lonely", "empty", "hopeless", "miserable", "down", "grief", "lost someone", "hurt"],
  anger: ["angry", "furious", "mad", "annoyed", "frustrated", "hate", "irritated", "fed up", "rage", "resent"],
  fear: ["scared", "afraid", "anxious", "anxiety", "nervous", "panic", "worried", "terrified", "dread", "overwhelmed", "on edge"],
  surprise: ["surprised", "shocked", "unexpected", "can't believe", "cannot believe", "suddenly", "out of nowhere", "wow"],
};

const INTENSIFIERS = ["very", "so", "extremely", "really", "totally", "completely", "absolutely", "incredibly", "constantly", "always", "can't stop", "unbearable", "too much"];
const DOWNTONERS = ["a bit", "a little", "slightly", "kind of", "sort of", "somewhat", "bit"];

function countMatches(text, words) {
  let n = 0;
  for (const w of words) {
    const re = new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "g");
    const m = text.match(re);
    if (m) n += m.length;
  }
  return n;
}

export function estimateIntensity(message) {
  const text = message.toLowerCase();
  let score = 0;

  score += Math.min(countMatches(text, INTENSIFIERS), 3);
  score -= Math.min(countMatches(text, DOWNTONERS), 2);
  if ((message.match(/!/g) || []).length >= 2) score += 1;
  if (/[A-Z]{4,}/.test(message)) score += 1; // shouting
  if (/(.)\1{3,}/.test(text)) score += 1; // "soooo", "noooo"

  if (score >= 3) return "high";
  if (score >= 1) return "moderate";
  return "low";
}

export function ruleBasedEmotion(message) {
  const text = message.toLowerCase();
  const scores = Object.entries(EMOTION_KEYWORDS)
    .map(([emotion, words]) => [emotion, countMatches(text, words)])
    .sort((a, b) => b[1] - a[1]);

  const [top, second] = scores;
  if (top[1] === 0) {
    return { primary: "neutral", secondary: null, intensity: estimateIntensity(message), confidence: 0.4 };
  }

  return {
    primary: top[0],
    secondary: second[1] > 0 ? second[0] : null,
    intensity: estimateIntensity(message),
    confidence: Math.min(0.5 + top[1] * 0.1, 0.8),
  };
}

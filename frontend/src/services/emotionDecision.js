// Pure decision logic: turns per-label probabilities into the HiMind EmotionSchema JSON.
// Mirrors hf-space/app.py (analyze_text) so browser and server give the same results.

const DEFAULT_THRESHOLD = 0.35;
const UNKNOWN_CUTOFF = 0.25;

const intensityLevel = (score) => (score >= 67 ? "strong" : score >= 34 ? "moderate" : "mild");

/**
 * @param {Record<string, number>} probs   label -> probability (0..1)
 * @param {Record<string, number>} thresholds label -> threshold
 */
export function decideEmotion(probs, thresholds = {}) {
  const scored = Object.entries(probs).sort((a, b) => b[1] - a[1]);
  if (!scored.length) return null;

  let active = scored.filter(([label, p]) => p >= (thresholds[label] ?? DEFAULT_THRESHOLD));
  let status = "detected";

  if (!active.length) {
    const [topLabel, topProb] = scored[0];
    if (topProb < UNKNOWN_CUTOFF) {
      return {
        primary: "unknown",
        secondary: [],
        mixed: false,
        status: "insufficient_evidence",
        confidence: Number(topProb.toFixed(4)),
        evidence: [],
        emotions: [],
      };
    }
    active = [[topLabel, topProb]];
    status = "ambiguous";
  }

  const nonNeutral = active.filter(([label]) => label !== "neutral");
  const ordered = nonNeutral.length ? nonNeutral : active;
  const [primary, primaryProb] = ordered[0];
  const secondary = ordered
    .slice(1, 4)
    .map(([label]) => label)
    .filter((label) => label !== "neutral");

  const POSITIVE = new Set(["happiness", "relief"]);
  const NEGATIVE = new Set([
    "sadness", "anger", "fear", "anxiety", "loneliness", "frustration",
    "guilt", "shame", "hopelessness", "overwhelm", "disappointment",
  ]);
  const labels = new Set(ordered.map(([label]) => label));
  const hasPos = [...labels].some((l) => POSITIVE.has(l));
  const hasNeg = [...labels].some((l) => NEGATIVE.has(l));

  return {
    primary,
    secondary,
    mixed: (hasPos && hasNeg) || secondary.length > 0,
    status,
    confidence: Number(primaryProb.toFixed(4)),
    evidence: [],
    emotions: ordered.slice(0, 4).map(([label, p]) => {
      const score = Math.max(1, Math.min(100, Math.round(p * 100)));
      return {
        emotion: label,
        intensityScore: score,
        intensityLevel: intensityLevel(score),
        confidence: Number(p.toFixed(4)),
        evidence: [],
        sourceType: "current",
      };
    }),
  };
}

// Intent detection. Rule-based fallback.

const RULES = [
  ["greeting", /^\s*(hi|hello|hey|heyy+|good (morning|evening|afternoon)|yo)\b[\s!.,]*$/i],
  [
    "request_exercise",
    /\b(exercise|breathing|breathe|meditat\w*|relax\w*|calm me|help me calm|grounding|mindfulness|technique|something to (do|try)|coping (tip|strateg))/i,
  ],
  [
    "seek_information",
    /\b(blog|article|test|screening|assessment|therapist|psychologist|counsel+or|professional|appointment|book (a )?(session|consultation)|resources?|where can i find)\b/i,
  ],
  [
    "ask_question",
    /(\?|^\s*(what|why|how|when|can|could|should|is|are|do|does)\b)/i,
  ],
  [
    "emotional_support",
    /\b(i feel|i'?m feeling|i am feeling|i'?m (so )?(sad|anxious|stressed|lonely|scared|tired|overwhelmed|upset|angry)|can'?t (cope|sleep|stop)|need (someone|to talk)|want to talk|struggling|hard time)\b/i,
  ],
];

export function ruleBasedIntent(message) {
  for (const [intent, re] of RULES) {
    if (re.test(message)) {
      return { intent, confidence: intent === "ask_question" ? 0.55 : 0.65 };
    }
  }
  return { intent: "other", confidence: 0.3 };
}

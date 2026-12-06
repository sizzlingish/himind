// Shared label sets used by the detection module (and by response-generation later).

export const EMOTIONS = ["happiness", "sadness", "anger", "fear", "surprise", "neutral"];

export const INTENSITY_LEVELS = ["low", "moderate", "high"];

export const STRESS_LEVELS = ["low", "moderate", "high"];

export const INTENTS = [
  "emotional_support",
  "ask_question",
  "request_exercise",
  "seek_information",
  "greeting",
  "other",
];

export const TOPICS = [
  "anxiety",
  "depression_related",
  "sleep",
  "relationships",
  "academic_stress",
  "self_esteem",
  "other",
];

// none     -> no crisis language found
// elevated -> concerning language, backend should soften/append support resources
// high     -> explicit self-harm / suicide language, backend safety process takes over
export const CRISIS_LEVELS = ["none", "elevated", "high"];

export const MAX_MESSAGE_LENGTH = 2000;

// Topic classification + trigger keyword identification. Rule-based fallback.

const TOPIC_KEYWORDS = {
  anxiety: ["anxious", "anxiety", "panic", "worried", "worry", "nervous", "overthinking", "overthink", "on edge", "racing thoughts", "restless"],
  depression_related: ["depressed", "depression", "hopeless", "empty", "numb", "worthless", "no motivation", "unmotivated", "nothing matters", "cry all", "crying", "sad all the time"],
  sleep: ["sleep", "insomnia", "can't sleep", "cannot sleep", "awake all night", "nightmares", "tired all", "restless night", "oversleep"],
  relationships: ["relationship", "boyfriend", "girlfriend", "partner", "breakup", "broke up", "divorce", "family", "parents", "friend", "friends", "fight with", "argument"],
  academic_stress: ["exam", "exams", "test", "study", "studying", "grades", "gpa", "assignment", "deadline", "university", "semester", "thesis", "teacher", "fail", "failing", "results"],
  self_esteem: ["not good enough", "ugly", "worthless", "hate myself", "useless", "failure", "confidence", "self-esteem", "self esteem", "compare myself", "stupid", "insecure"],
};

// Words/phrases that point at a possible source of distress.
const TRIGGER_PHRASES = [
  "exam", "exams", "final exams", "deadline", "deadlines", "assignment", "grades", "results", "thesis",
  "work pressure", "boss", "manager", "workload", "job", "layoff", "unemployed", "overtime",
  "lonely", "loneliness", "alone", "isolated",
  "breakup", "broke up", "divorce", "fight", "argument", "family", "parents", "partner",
  "money", "debt", "rent", "bills", "financial",
  "social media", "comparison", "bullied", "bullying",
  "sleep", "insomnia", "nightmares",
  "health", "illness", "loss", "grief", "funeral",
];

function hasPhrase(text, phrase) {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`, "i").test(text);
}

export function ruleBasedTopicTrigger(message) {
  const text = message.toLowerCase();

  const scored = Object.entries(TOPIC_KEYWORDS)
    .map(([topic, words]) => [topic, words.filter((w) => hasPhrase(text, w)).length])
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);

  const topics = scored.slice(0, 3).map(([t]) => t);
  const triggers = [...new Set(TRIGGER_PHRASES.filter((p) => hasPhrase(text, p)))].slice(0, 8);

  return { topics: topics.length ? topics : ["other"], triggers };
}

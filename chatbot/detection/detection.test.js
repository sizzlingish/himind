// Run with: npm test   (from the chatbot/ folder). No API key needed: tests use the rule-based paths.
import { test } from "node:test";
import assert from "node:assert/strict";

delete process.env.GEMINI_API_KEY; // force rule-based fallback

import { analyzeMessage } from "./detection.service.js";
import { detectCrisis } from "./crisis-detection.js";
import { detectRepeatedConcerns } from "./repeated-concern-detection.js";
import { ruleBasedEmotion } from "./emotion-analysis.js";
import { ruleBasedIntent } from "./intent-detection.js";
import { ruleBasedTopicTrigger } from "./topic-trigger-analysis.js";

test("crisis: explicit statements are high", () => {
  for (const m of [
    "I want to kill myself",
    "i don't want to live anymore",
    "I've been cutting myself again",
    "I think about suicide a lot",
    "I wish I was dead",
  ]) {
    assert.equal(detectCrisis(m).level, "high", m);
  }
});

test("crisis: indirect language is elevated", () => {
  for (const m of ["Everyone would be better off without me", "I wish I could disappear", "there is no point in living"]) {
    assert.equal(detectCrisis(m).level, "elevated", m);
  }
});

test("crisis: ordinary stress and idioms are not flagged", () => {
  for (const m of ["This exam is killing me", "I'm dying to see the results", "I feel stressed about work"]) {
    assert.equal(detectCrisis(m).flagged, false, m);
  }
});

test("service: high crisis skips the LLM and is flagged", async () => {
  const r = await analyzeMessage({ message: "I want to end my life" });
  assert.equal(r.crisis.level, "high");
  assert.equal(r.crisis.flagged, true);
  assert.equal(r.meta.llmSkipped, true);
});

test("service: normal message falls back to rules without an API key", async () => {
  const r = await analyzeMessage({ message: "I'm so stressed about my exams and I can't sleep" });
  assert.equal(r.meta.analysisSource, "rules");
  assert.equal(r.crisis.level, "none");
  assert.ok(r.topicTrigger.topics.includes("academic_stress"));
  assert.ok(r.topicTrigger.topics.includes("sleep"));
  assert.ok(r.topicTrigger.triggers.includes("exams"));
  assert.notEqual(r.stress.level, "low");
});

test("service: rejects empty and oversized input", async () => {
  await assert.rejects(() => analyzeMessage({ message: "   " }));
  await assert.rejects(() => analyzeMessage({ message: "a".repeat(2001) }));
});

test("emotion + intensity", () => {
  const e = ruleBasedEmotion("I am SO angry!! This is really unbearable");
  assert.equal(e.primary, "anger");
  assert.equal(e.intensity, "high");
  assert.equal(ruleBasedEmotion("ok").primary, "neutral");
});

test("intent", () => {
  assert.equal(ruleBasedIntent("hello").intent, "greeting");
  assert.equal(ruleBasedIntent("Can you give me a breathing exercise?").intent, "request_exercise");
  assert.equal(ruleBasedIntent("Do you have a blog about anxiety?").intent, "seek_information");
  assert.equal(ruleBasedIntent("I feel really lonely lately").intent, "emotional_support");
});

test("topics and triggers", () => {
  const r = ruleBasedTopicTrigger("My boyfriend and I had a fight and now I feel lonely");
  assert.ok(r.topics.includes("relationships"));
  assert.ok(r.triggers.includes("lonely"));
});

test("repeated concerns: needs consent and threshold", () => {
  const history = [
    { topics: ["sleep"], triggers: ["exams"] },
    { topics: ["sleep", "anxiety"], triggers: [] },
  ];
  const current = { topics: ["sleep"], triggers: [] };

  assert.deepEqual(detectRepeatedConcerns({ consent: false, history, current }), { enabled: false, repeated: [] });

  const r = detectRepeatedConcerns({ consent: true, history, current });
  assert.equal(r.enabled, true);
  assert.deepEqual(r.repeated, [{ type: "topic", name: "sleep", count: 3 }]);
});

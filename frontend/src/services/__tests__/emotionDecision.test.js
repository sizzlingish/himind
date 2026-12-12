import { test } from "node:test";
import assert from "node:assert/strict";
import { decideEmotion } from "../emotionDecision.js";

test("picks the strongest emotion above its threshold", () => {
  const r = decideEmotion({ anxiety: 0.8, sadness: 0.1, neutral: 0.05 }, { anxiety: 0.4 });
  assert.equal(r.primary, "anxiety");
  assert.equal(r.status, "detected");
  assert.equal(r.emotions[0].intensityScore, 80);
  assert.equal(r.emotions[0].intensityLevel, "strong");
});

test("mixed positive and negative emotions are flagged", () => {
  const r = decideEmotion({ happiness: 0.7, sadness: 0.6 }, {});
  assert.equal(r.mixed, true);
  assert.deepEqual(r.secondary, ["sadness"]);
});

test("below the unknown cutoff gives insufficient_evidence", () => {
  const r = decideEmotion({ anxiety: 0.1, sadness: 0.05 }, {});
  assert.equal(r.primary, "unknown");
  assert.equal(r.status, "insufficient_evidence");
});

test("ambiguous when nothing passes its threshold but the top score is above the cutoff", () => {
  const r = decideEmotion({ fear: 0.3, anger: 0.1 }, { fear: 0.5 });
  assert.equal(r.status, "ambiguous");
  assert.equal(r.primary, "fear");
});

test("neutral is ignored when another emotion is active", () => {
  const r = decideEmotion({ neutral: 0.9, relief: 0.5 }, {});
  assert.equal(r.primary, "relief");
});

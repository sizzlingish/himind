# Detection module (Member 1)

Analyses each user message and returns one structured object for Member 2 (response generation) and Member 3 (retrieval). English only for now.

## Usage

```js
import { analyzeMessage } from "../chatbot/detection/detection.service.js";

const result = await analyzeMessage({
  message: "I'm so stressed about my exams and can't sleep",
  consent: true,          // repeated-concern detection only runs when true
  history: [              // previous detection results (topics/triggers), not raw text
    { topics: ["sleep"], triggers: ["exams"], timestamp: "2026-12-01T10:00:00Z" },
  ],
});

if (result.crisis.flagged) {
  // hand off to the backend safety process BEFORE any normal LLM reply
}
```

## Result shape

| Field | Values |
|---|---|
| `emotion` | `primary`/`secondary`: happiness, sadness, anger, fear, surprise, neutral; `intensity`: low, moderate, high; `confidence` |
| `intent` | emotional_support, ask_question, request_exercise, seek_information, greeting, other |
| `topicTrigger` | `topics` (anxiety, depression_related, sleep, relationships, academic_stress, self_esteem, other) and `triggers` (short phrases such as "exams") |
| `stress` | `level`: low, moderate, high (language-based only, not clinical) |
| `crisis` | `level`: none, elevated, high; `flagged`; `signals`; `source` |
| `repeatedConcerns` | `enabled` (consent) and `repeated` list of `{type, name, count}` |
| `meta` | `llmSkipped`, `analysisSource` ("llm" or "rules"), `language` |

## How it works

1. **Crisis check first, in code** (`crisis-detection.js`). Explicit self-harm or suicide language returns `high` and the Gemini call is skipped entirely. Gemini can only raise `none` to `elevated` through `crisisHint`, never lower anything.
2. **Components 1-4** (emotion, intent, topics/triggers, stress) come from a single Gemini JSON call, validated with Zod. If there is no API key, a timeout, or invalid output, each component falls back to its keyword rules.
3. **Repeated concerns** are computed only when `consent` is true.

## Environment

`GEMINI_API_KEY` (required for the LLM path) and optional `GEMINI_MODEL` (default `gemini-2.5-flash`). See `.env.example` at the repo root. The service reads `process.env`, so load dotenv in whichever entry point imports it.

## Tests

```bash
cd chatbot
npm install
npm test
```

Tests use the rule-based paths and need no API key.

## Notes for integration

- Crisis keyword lists are conservative starting points. Have the team and, ideally, a clinician review them before launch.
- The chatbot gives guidance only. It must not diagnose or replace professional or emergency support.

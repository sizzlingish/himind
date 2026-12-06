import { z } from "zod";
import {
  EMOTIONS,
  INTENSITY_LEVELS,
  STRESS_LEVELS,
  INTENTS,
  TOPICS,
  CRISIS_LEVELS,
  MAX_MESSAGE_LENGTH,
} from "../shared/constants/index.js";

const confidence = z.number().min(0).max(1);

export const EmotionSchema = z.object({
  primary: z.enum(EMOTIONS),
  secondary: z.enum(EMOTIONS).nullable().default(null),
  intensity: z.enum(INTENSITY_LEVELS),
  confidence,
});

export const IntentSchema = z.object({
  intent: z.enum(INTENTS),
  confidence,
});

export const TopicTriggerSchema = z.object({
  topics: z.array(z.enum(TOPICS)).max(4),
  triggers: z.array(z.string().min(1).max(60)).max(8),
});

export const StressSchema = z.object({
  level: z.enum(STRESS_LEVELS),
  confidence,
});

export const CrisisSchema = z.object({
  level: z.enum(CRISIS_LEVELS),
  flagged: z.boolean(),
  signals: z.array(z.string()),
  source: z.enum(["rules", "rules+llm"]),
});

export const RepeatedConcernSchema = z.object({
  enabled: z.boolean(),
  repeated: z.array(
    z.object({
      type: z.enum(["topic", "trigger"]),
      name: z.string(),
      count: z.number().int().min(2),
    })
  ),
});

// Shape the LLM is asked to return (crisis is NOT decided by the LLM; it can only add a hint).
export const LlmDetectionSchema = z.object({
  emotion: EmotionSchema,
  intent: IntentSchema,
  topicTrigger: TopicTriggerSchema,
  stress: StressSchema,
  crisisHint: z.boolean().default(false),
});

export const DetectionInputSchema = z.object({
  message: z.string().trim().min(1).max(MAX_MESSAGE_LENGTH),
  consent: z.boolean().default(false),
  history: z
    .array(
      z.object({
        topics: z.array(z.string()).default([]),
        triggers: z.array(z.string()).default([]),
        timestamp: z.union([z.string(), z.number(), z.date()]).optional(),
      })
    )
    .default([]),
});

// Final object handed to the backend / response-generation (Member 2) and retrieval (Member 3).
export const DetectionResultSchema = z.object({
  emotion: EmotionSchema,
  intent: IntentSchema,
  topicTrigger: TopicTriggerSchema,
  stress: StressSchema,
  crisis: CrisisSchema,
  repeatedConcerns: RepeatedConcernSchema,
  meta: z.object({
    // true when explicit crisis language was found: the LLM was not called for this message
    llmSkipped: z.boolean(),
    // "llm" when Gemini produced components 1-4, "rules" when the keyword fallback did
    analysisSource: z.enum(["llm", "rules"]),
    language: z.literal("en"),
  }),
});

import express from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import ChatbotDetectionLog from "../models/ChatbotDetectionLog.js";
import { runDetection } from "../../chatbot/detection/detection.service.js";
import {
  CRISIS_SAFETY_NOTICE,
  REPEATED_WINDOW_DAYS,
} from "../../chatbot/shared/constants/detection.constants.js";

const router = express.Router();

const isDbConnected = () => mongoose.connection.readyState === 1;

function buildOwnerKey({ userEmail, sessionId }) {
  if (typeof userEmail === "string" && userEmail.trim()) {
    return `user:${userEmail.trim().toLowerCase()}`;
  }
  if (typeof sessionId === "string" && sessionId.trim()) {
    return `session:${sessionId.trim()}`;
  }
  return null;
}

async function resolveConsent({ userEmail, explicitConsent }) {
  if (typeof explicitConsent?.trackConcerns === "boolean") {
    return explicitConsent.trackConcerns;
  }
  if (typeof userEmail === "string" && userEmail.trim() && isDbConnected()) {
    const user = await User.findOne({ email: userEmail.trim().toLowerCase() })
      .select("chatbotConsent")
      .lean();
    return Boolean(user?.chatbotConsent?.trackConcerns);
  }
  return false;
}

/**
 * POST /api/chatbot/detect
 * Runs Member 1 English-only detection pipeline (deterministic crisis check first).
 */
router.post("/detect", async (req, res) => {
  try {
    const { message, recentMessages, history, consent, userEmail, sessionId, clientEmotion } = req.body ?? {};
    const ownerKey = buildOwnerKey({ userEmail, sessionId });
    const trackConcerns = await resolveConsent({ userEmail, explicitConsent: consent });

    let resolvedHistory = [];
    if (trackConcerns) {
      if (Array.isArray(history)) {
        resolvedHistory = history;
      } else if (ownerKey && isDbConnected()) {
        const cutoff = new Date(Date.now() - REPEATED_WINDOW_DAYS * 86_400_000);
        resolvedHistory = await ChatbotDetectionLog.find({
          ownerKey,
          createdAt: { $gte: cutoff },
        })
          .select("topics emotions createdAt -_id")
          .lean();
      }
    }

    const detection = await runDetection({
      message,
      recentMessages: Array.isArray(recentMessages) ? recentMessages : [],
      history: resolvedHistory,
      consent: { trackConcerns },
      clientEmotion,
    });

    if (trackConcerns && ownerKey && isDbConnected()) {
      const activeEmotions = (detection.emotion.emotions ?? [])
        .filter((e) => e.sourceType === "current")
        .map((e) => e.emotion);
      await ChatbotDetectionLog.create({
        ownerKey,
        topics: detection.topicTrigger.topics,
        emotions: activeEmotions.length ? activeEmotions : [detection.emotion.primary],
        emotionPrimary: detection.emotion.primary,
        emotionIntensity: detection.emotion.intensity,
        intentPrimary: detection.intent.primary,
        stressLevel: detection.stress.level,
        crisisLevel: detection.crisis.level,
      });
    }

    res.json({
      success: true,
      detection,
      safetyProtocol: detection.crisis.requiresSafetyProtocol ? CRISIS_SAFETY_NOTICE : null,
    });
  } catch (err) {
    if (err?.name === "ZodError") {
      return res.status(400).json({
        success: false,
        message: "Invalid detection request payload.",
        issues: err.issues,
      });
    }
    console.error("Chatbot detection error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to run message detection.",
    });
  }
});

/**
 * GET /api/chatbot/consent?userEmail=...
 * Returns the saved repeated-concern tracking consent flag for a registered user.
 */
router.get("/consent", async (req, res) => {
  try {
    const userEmail = String(req.query.userEmail ?? "").trim().toLowerCase();
    if (!userEmail) {
      return res.json({ success: true, trackConcerns: false });
    }
    if (!isDbConnected()) {
      return res.status(503).json({ success: false, message: "Database unavailable." });
    }
    const user = await User.findOne({ email: userEmail }).select("chatbotConsent").lean();
    res.json({
      success: true,
      trackConcerns: Boolean(user?.chatbotConsent?.trackConcerns),
    });
  } catch (err) {
    console.error("Get chatbot consent error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

/**
 * PATCH /api/chatbot/consent
 * Updates consent for repeated-concern tracking and optionally clears saved topic history.
 */
router.patch("/consent", async (req, res) => {
  try {
    const { userEmail, sessionId, trackConcerns, clearHistory = false } = req.body ?? {};
    if (typeof trackConcerns !== "boolean") {
      return res.status(400).json({ success: false, message: "trackConcerns boolean is required." });
    }

    const ownerKey = buildOwnerKey({ userEmail, sessionId });
    if (!isDbConnected()) {
      return res.status(503).json({ success: false, message: "Database unavailable." });
    }

    if (typeof userEmail === "string" && userEmail.trim()) {
      await User.findOneAndUpdate(
        { email: userEmail.trim().toLowerCase() },
        { chatbotConsent: { trackConcerns, updatedAt: new Date() } }
      );
    }

    if ((!trackConcerns || clearHistory) && ownerKey) {
      await ChatbotDetectionLog.deleteMany({ ownerKey });
    }

    res.json({
      success: true,
      trackConcerns,
      historyCleared: Boolean((!trackConcerns || clearHistory) && ownerKey),
    });
  } catch (err) {
    console.error("Update chatbot consent error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

/**
 * DELETE /api/chatbot/history
 * Deletes stored topic detection logs for the user or session.
 */
router.delete("/history", async (req, res) => {
  try {
    const { userEmail, sessionId } = req.body ?? req.query ?? {};
    const ownerKey = buildOwnerKey({ userEmail, sessionId });
    if (!ownerKey) {
      return res.status(400).json({ success: false, message: "userEmail or sessionId is required." });
    }
    if (!isDbConnected()) {
      return res.status(503).json({ success: false, message: "Database unavailable." });
    }
    const result = await ChatbotDetectionLog.deleteMany({ ownerKey });
    res.json({ success: true, deletedCount: result.deletedCount });
  } catch (err) {
    console.error("Delete chatbot history error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

export default router;

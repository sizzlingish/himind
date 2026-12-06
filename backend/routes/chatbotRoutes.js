import express from "express";
import { analyzeMessage } from "../../chatbot/detection/detection.service.js";

const router = express.Router();

// POST /api/chatbot/detect
// body: { message: string, consent?: boolean, history?: [{ topics, triggers, timestamp? }] }
// Runs the detection pipeline only (no reply generation). Crisis checks run in code first.
router.post("/detect", async (req, res) => {
  try {
    const result = await analyzeMessage(req.body || {});
    res.json({ success: true, result });
  } catch (error) {
    // Zod validation errors from the detection schema (zod lives in chatbot/, not backend/)
    if (error?.name === "ZodError") {
      return res.status(400).json({
        success: false,
        message: "Invalid request",
        errors: error.issues.map((i) => ({ field: i.path.join("."), message: i.message })),
      });
    }
    console.error("Detection error:", error);
    res.status(500).json({ success: false, message: "Detection failed" });
  }
});

export default router;

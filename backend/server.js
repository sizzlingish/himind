import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import morgan from "morgan";
import helmet from "helmet";

/* ROUTES */
import authRoutes from "./routes/authRoutes.js";
import consultationRoutes from "./routes/consultationRoutes.js";
import sessionRoutes from "./routes/sessionRoutes.js";
import testRoutes from "./routes/testRoutes.js";
import serviceRoutes from "./routes/serviceRoutes.js"; // ✅ added
import chatbotRoutes from "./routes/chatbotRoutes.js";

/* CONFIG */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config();

const app = express();

/* =========================
   SECURITY + MIDDLEWARE
========================= */

app.use(helmet());
app.use(morgan("dev"));

// Allowed frontend origins. In production set CLIENT_URL to your deployed
// frontend URL (comma-separate several, e.g. "https://himind.vercel.app,https://www.himind.app").
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  ...(process.env.CLIENT_URL || "")
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean),
];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

/* =========================
   BASE PREFIX
========================= */

const API_PREFIX = "/api";

app.get("/", (req, res) => {
  res.send("HiMind Backend Running 🚀");
});

/* =========================
   ROUTES
========================= */

app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/consultations`, consultationRoutes);
app.use(`${API_PREFIX}/sessions`, sessionRoutes);
app.use(`${API_PREFIX}/tests`, testRoutes);
app.use(`${API_PREFIX}/services`, serviceRoutes); // ✅ FIXED STEP 3
app.use(`${API_PREFIX}/chatbot`, chatbotRoutes);

/* =========================
   HEALTH CHECK
========================= */

app.get(`${API_PREFIX}/health`, (req, res) => {
  res.json({
    success: true,
    message: "Backend is healthy ✅",
    time: new Date(),
  });
});

/* =========================
   404 HANDLER
========================= */

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found ❌",
  });
});

/* =========================
   ERROR HANDLER
========================= */

app.use((err, req, res, next) => {
  console.error("🔥 Server Error:", err);

  res.status(500).json({
    success: false,
    message: "Internal Server Error",
  });
});

/* =========================
   DB CONNECTION
========================= */

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected ✅");
  } catch (err) {
    console.error("MongoDB Connection Error ❌", err.message);
    process.exit(1);
  }
};

/* =========================
   START SERVER
========================= */

const PORT = process.env.PORT || 5000;
const argPath = process.argv[1] ? path.resolve(process.argv[1]) : "";
const isDirectRun = argPath === __filename || `${argPath}.js` === __filename;

if (isDirectRun) {
  connectDB().then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT} 🚀`);
    });
  });
}

export default app;
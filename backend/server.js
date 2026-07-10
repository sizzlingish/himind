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

/* CONFIG */
dotenv.config();

const app = express();

/* =========================
   SECURITY + MIDDLEWARE
========================= */

app.use(helmet());
app.use(morgan("dev"));

app.use(
  cors({
    origin: "http://localhost:5173",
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

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT} 🚀`);
  });
});
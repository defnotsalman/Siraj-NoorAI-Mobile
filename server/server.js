import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

import aiRoutes from "./routes/ai.js";
import storiesRoutes from "./routes/stories.js";
import quizRoutes from "./routes/quiz.js";
import quranRoutes from "./routes/quran.js";
import adminRoutes from "./routes/admin.js";
import reviewsRoutes from "./routes/reviews.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1); // behind Caddy

// Security headers (helmet-equivalent basics, no extra dependency)
app.use((req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "Content-Security-Policy": "default-src 'none'",
  });
  next();
});

// CORS: Capacitor app origins + local dev only (was wide open *)
const ALLOWED_ORIGINS = new Set([
  "capacitor://localhost",
  "https://localhost",
  "http://localhost",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || ALLOWED_ORIGINS.has(origin)) return cb(null, true);
    return cb(null, false);
  },
}));
app.use(express.json({ limit: "100kb" }));

app.use("/videos", express.static(path.join(__dirname, "videos"), {
  maxAge: "1d",
  setHeaders: (res) => res.set("Cache-Control", "public, max-age=86400"),
}));

// OTA web-bundle updates (self-hosted): latest.json manifest + bundle zips.
// Manifest must never be cached; zips are versioned so they can cache briefly.
app.use("/updates", express.static(path.join(__dirname, "updates"), {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith(".json")) res.set("Cache-Control", "no-store");
    else res.set("Cache-Control", "public, max-age=3600");
  },
}));

app.get("/", (req, res) => {
  res.send("🚀 NoorKids AI Server Running");
});

app.get("/health", (req, res) => {
  res.json({
    ok: true,
    aiEngineConfigured: Boolean(process.env.AI_ENGINE_URL),
  });
});

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: { error: "Too many AI requests from this IP, please try again after 15 minutes." }
});
const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: { error: "Too many admin requests from this IP, please try again after 15 minutes." }
});
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  message: { error: "Too many requests from this IP, please try again after 15 minutes." }
});

app.use("/api/ai", aiLimiter, aiRoutes);
app.use("/api/stories", generalLimiter, storiesRoutes);
app.use("/api/quiz", generalLimiter, quizRoutes);
app.use("/api/quran", generalLimiter, quranRoutes);
app.use("/api/admin", adminLimiter, adminRoutes);
app.use("/api/reviews", generalLimiter, reviewsRoutes);

// JSON 404 for unknown API routes
app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));

// JSON error handler — never leak stack traces/paths (malformed JSON, 413, multer, etc.)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  if (err.type === "entity.parse.failed" || err instanceof SyntaxError) {
    return res.status(400).json({ error: "Invalid JSON" });
  }
  if (status === 413 || err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "Payload too large" });
  }
  console.error("Unhandled error:", err.message);
  return res.status(status >= 400 && status < 600 ? status : 500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
});

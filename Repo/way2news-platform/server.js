// server.js
// Simple, robust server bootstrap for Way2News backend
// Uses CommonJS to match your project

const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");

const categoryRoutes = require("./routes/categoryRoutes");

dotenv.config();


const app = express();
const PORT = process.env.PORT || 5000;

console.log("🚀 Way2News server starting...");

// ==================================================
// ✅ CORS (MUST BE FIRST—BEFORE helmet, json, limiter)
// ==================================================
const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://152.57.5.67:5173",
  "https://your-production-domain.com",
  "https://meryl-parallelepipedous-thora.ngrok-free.dev",
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("CORS policy: origin not allowed"));
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    credentials: true,
  })
);

// ❗ EXPRESS 5 FIX — DO NOT USE ANY WILDCARDS
app.options("/", cors());

// --------------------------------------------------
// Preflight middleware (Private Network Access)
// --------------------------------------------------
app.use((req, res, next) => {
  if (req.method !== "OPTIONS") return next();

  const origin = req.headers.origin || "";

  if (process.env.NODE_ENV !== "production") {
    console.log("[CORS PRELIGHT] origin=", origin);
  }

  if (!origin) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
    res.setHeader("Access-Control-Allow-Credentials", "true");
    return res.sendStatus(204);
  }

  if (allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
    res.setHeader("Access-Control-Allow-Credentials", "true");

    if (req.headers["access-control-request-private-network"]) {
      res.setHeader("Access-Control-Allow-Private-Network", "true");
    }

    return res.sendStatus(204);
  }

  return res.status(403).send("CORS policy: origin not allowed");
});

// ==================================================
// Security & performance middleware
// ==================================================
app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== "production") {
  app.use(morgan("dev"));
}

// ==================================================
// API Rate Limiter
// ==================================================
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api", apiLimiter);

// ⭐ Comments-specific rate limiter (anti-spam)
const commentLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 6,
  standardHeaders: true,
  legacyHeaders: false,
});

// ==================================================
// Request logger
// ==================================================
app.use((req, res, next) => {
  if (process.env.NODE_ENV !== "production") {
    console.log(`➡️ ${req.method} ${req.originalUrl}`);
  }
  next();
});

// ==================================================
// Mount Routes
// ==================================================
const newsRoutes = require("./routes/newsRoutes");
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const adminCategoryRoutes = require("./routes/adminCategoryRoutes");
const adminLanguageRoutes = require("./routes/adminLanguageRoutes");
const adminAnalyticsRoutes = require("./routes/adminAnalyticsRoutes");
const publicCategoryRoutes = require("./routes/publicCategoryRoutes");

const languagesRouter = require("./routes/languages");
const uploadRoutes = require("./routes/uploads");
const commentsRoutes = require("./routes/commentsRoutes");
const userRoutes = require("./routes/userRoutes");



// 🌐 TRANSLATION ROUTE
const translateRoutes = require("./routes/translateRoutes");


// ==================================================
// PUBLIC + USER ROUTES
// ==================================================
app.use("/api/categories", publicCategoryRoutes);
app.use("/api/languages", languagesRouter);
app.use("/api/news", newsRoutes);
app.use("/api/auth", authRoutes);


// 🌐 TRANSLATE API
app.use("/api/translate", translateRoutes);


// COMMENTS ROUTES
app.use("/api/comments", commentLimiter, commentsRoutes);

// UPLOADS
app.use("/api/uploads", uploadRoutes);

// =====================
// ADMIN ROUTES
// =====================
app.use("/api/admin/categories", adminCategoryRoutes);
app.use("/api/admin/languages", adminLanguageRoutes);
app.use("/api/admin/analytics", adminAnalyticsRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/users", userRoutes);
app.use("/api/categories", categoryRoutes);



// Backwards compat
app.use("/api/admins", adminRoutes);

app.get("/", (req, res) =>
  res.send("Way2News backend is running successfully 🚀")
);

// ==================================================
// Global Error Handler
// ==================================================
app.use((err, req, res, next) => {
  console.error("💥 Error:", err?.message || err);
  const status = err.status || 500;
  res.status(status).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

// ==================================================
// Connect to MongoDB + Start Server
// ==================================================
const connectDbAndStart = async () => {
  const mongooseOpts = {
    maxPoolSize: 50,
    minPoolSize: 5,
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    family: 4,
  };

  let attempts = 0;
  const maxAttempts = 6;

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  while (attempts < maxAttempts) {
    try {
      attempts++;
      console.log(`⏳ Connecting to MongoDB (attempt ${attempts})...`);

      await mongoose.connect(process.env.MONGO_URI, mongooseOpts);
      console.log("🧪 MONGO_URI USED =>", process.env.MONGO_URI);
      console.log("✅ MongoDB connected (pool ready)");

      try {
        const News = require("./models/News");
        const count = await News.countDocuments();
        console.log(`🗞️ Found ${count} news articles`);
      } catch (e) {
        console.warn("⚠️ News sanity check failed:", e.message);
      }

      const server = app.listen(PORT, () =>
        console.log(`✅ Server running on port ${PORT}`)
      );

      const shutdown = async (signal) => {
        console.log(`\n🛑 Received ${signal}. Closing server...`);

        server.close(async () => {
          try {
            await mongoose.disconnect();
            console.log("✅ MongoDB disconnected");
            process.exit(0);
          } catch (err) {
            console.error("❌ Shutdown error:", err);
            process.exit(1);
          }
        });

        setTimeout(() => {
          console.warn("⚠️ Forced exit");
          process.exit(1);
        }, 10000);
      };

      process.on("SIGINT", () => shutdown("SIGINT"));
      process.on("SIGTERM", () => shutdown("SIGTERM"));

      return;
    } catch (err) {
      console.error(`❌ MongoDB attempt ${attempts} failed:`, err.message);

      if (attempts >= maxAttempts) {
        console.error("❌ Max connection attempts reached. Exiting.");
        process.exit(1);
      }

      const backoffMs = Math.min(30000, 1000 * 2 ** (attempts - 1));
      console.log(`⏳ Retrying in ${backoffMs / 1000}s...`);
      await wait(backoffMs);
    }
  }
};

connectDbAndStart();

process.on("uncaughtException", (err) => {
  console.error("💥 Uncaught Exception:", err);
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  console.error("💥 Unhandled Rejection:", reason);
});

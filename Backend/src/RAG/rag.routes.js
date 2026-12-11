const express = require("express");
const rateLimit = require("express-rate-limit");
const authMiddleware = require("../middleware/authMiddleware");
const subscriptionGuard = require("../middleware/subscriptionGuard");
const {
  publicRagChat,
  storeRagChat,
  adminRagChat,
  reindexRagKnowledgeBase,
} = require("./rag.controller");

const ragRouter = express.Router();

const publicRagLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Rate limit exceeded. Please wait a minute before asking another question." },
  skip: () => process.env.NODE_ENV === "test",
});

const adminRagLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Rate limit exceeded for Admin Copilot. Please slow down briefly." },
  skip: () => process.env.NODE_ENV === "test",
});

// 1. Public Milkify Advisor (Landing page, /gallery, /version — ZERO private DB access)
ragRouter.post("/public", publicRagLimiter, publicRagChat);

// 2. Public Storefront Concierge (/store/[slug] — strictly scoped to single outlet slug)
ragRouter.post("/store/:slug", publicRagLimiter, storeRagChat);

// 3. Authenticated Dairy Admin Copilot (/dashboard/* — JWT + Subscription + Strict Tenant Isolation)
ragRouter.post("/admin", authMiddleware, subscriptionGuard, adminRagLimiter, adminRagChat);
ragRouter.post("/admin/reindex", authMiddleware, subscriptionGuard, reindexRagKnowledgeBase);

module.exports = { ragRouter };

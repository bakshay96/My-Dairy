const RagAuditLogModel = require("./ragAuditLog.model");
const { sanitizeUserQuery, hashIp } = require("./ragSecurity");
const { ensureRagCorpusSynced, runThinkingRag } = require("./ragEngine");
const { StoreProfileModel } = require("../Store/models");

const verifiedStoreSlugs = new Map(); // slug -> cachedAt

async function handleRagChatRequest({ req, res, persona, adminId = null, storeSlug = "" }) {
  const wantsStream = req.query.stream !== "false" && String(req.headers.accept || "").includes("text/event-stream");
  const check = sanitizeUserQuery(req.body?.query || "");
  const ipHash = hashIp(req.ip);

  if (!check.ok) {
    RagAuditLogModel.create({
      persona,
      adminId,
      storeSlug,
      ipHash,
      queryPreview: String(req.body?.query || "").slice(0, 120),
      blockedReason: check.reason,
      status: "blocked",
    }).catch(() => {});

    return res.status(400).json({ success: false, message: check.message, reason: check.reason });
  }

  if (persona === "store") {
    const cleanSlug = String(storeSlug || "").toLowerCase();
    const cachedAt = verifiedStoreSlugs.get(cleanSlug);
    if (!cachedAt || Date.now() - cachedAt > 60 * 1000) {
      const exists = await StoreProfileModel.exists({ slug: cleanSlug }).maxTimeMS(3500);
      if (!exists) {
        return res.status(404).json({ success: false, message: "Storefront not found." });
      }
      verifiedStoreSlugs.set(cleanSlug, Date.now());
    }
  }

  let sseClosed = false;
  let heartbeatTimer = null;
  const sendSse = (eventName, payload) => {
    if (!wantsStream || sseClosed || res.writableEnded) return;
    res.write(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`);
  };

  if (wantsStream) {
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();
    heartbeatTimer = setInterval(() => {
      if (!sseClosed && !res.writableEnded) {
        res.write(": keepalive\n\n");
      }
    }, 3000);
    req.on("close", () => {
      sseClosed = true;
      if (heartbeatTimer) clearInterval(heartbeatTimer);
    });
  }

  try {
    const result = await runThinkingRag({
      query: check.query,
      history: req.body?.history || [],
      persona,
      adminId,
      storeSlug,
      fastIntent: check.fastIntent || null,
      onEvent: (ev, payload) => sendSse(ev, payload),
    });

    // Fire-and-forget audit persistence so MongoDB writes NEVER delay response delivery
    RagAuditLogModel.create({
      persona,
      adminId,
      storeSlug,
      ipHash,
      queryPreview: check.query.slice(0, 120),
      toolsCalled: result.toolsCalled,
      citationsUsed: (result.citations || []).map((c) => c.chunkId),
      modelUsed: result.modelUsed,
      latencyMs: result.latencyMs,
      status: result.aiStatus && result.aiStatus !== "ok" ? "fallback" : "ok",
    }).catch(() => {});

    if (wantsStream) {
      sendSse("meta", {
        thoughtSummary: result.thoughtSummary,
        toolsCalled: result.toolsCalled,
        citations: result.citations,
        aiStatus: result.aiStatus || "ok",
      });

      const words = result.answer.split(/(\s+)/);
      const chunkSize = 10;
      for (let i = 0; i < words.length; i += chunkSize) {
        if (sseClosed) break;
        sendSse("delta", { text: words.slice(i, i + chunkSize).join("") });
      }
      sendSse("done", { latencyMs: result.latencyMs, aiStatus: result.aiStatus || "ok" });
      return res.end();
    }

    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    console.error("handleRagChatRequest error:", err);
    RagAuditLogModel.create({
      persona,
      adminId,
      storeSlug,
      ipHash,
      queryPreview: check.query.slice(0, 120),
      blockedReason: err.message?.slice(0, 100),
      status: "error",
    }).catch(() => {});

    if (heartbeatTimer) clearInterval(heartbeatTimer);
    if (wantsStream && !res.writableEnded) {
      sendSse("error", {
        message: "Milkify Mitra had a brief connection hiccup. Please tap Retry to ask again.",
        retryable: true,
      });
      return res.end();
    }
    return res.status(500).json({
      success: false,
      message: "Milkify Mitra had a brief connection hiccup. Please retry.",
      aiStatus: "unavailable",
    });
  } finally {
    if (heartbeatTimer) clearInterval(heartbeatTimer);
  }
}

exports.publicRagChat = async (req, res) =>
  handleRagChatRequest({ req, res, persona: "public" });

exports.storeRagChat = async (req, res) =>
  handleRagChatRequest({
    req,
    res,
    persona: "store",
    storeSlug: req.params.slug,
  });

exports.adminRagChat = async (req, res) =>
  handleRagChatRequest({
    req,
    res,
    persona: "admin",
    adminId: req.admin._id || req.admin.id,
  });

exports.reindexRagKnowledgeBase = async (req, res) => {
  try {
    const stats = await ensureRagCorpusSynced(true);
    return res.status(200).json({
      success: true,
      message: "Milkify RAG knowledge corpus re-indexed cleanly.",
      ...(stats || {}),
    });
  } catch (err) {
    console.error("reindexRagKnowledgeBase error:", err);
    return res.status(500).json({ success: false, message: "Failed to reindex RAG knowledge base." });
  }
};

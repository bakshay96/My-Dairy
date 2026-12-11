const mongoose = require("mongoose");

const ragAuditLogSchema = new mongoose.Schema(
  {
    persona: {
      type: String,
      enum: ["public", "admin", "store"],
      required: true,
      index: true,
    },
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
      index: true,
    },
    storeSlug: {
      type: String,
      default: "",
    },
    ipHash: {
      type: String,
      default: "",
    },
    queryPreview: {
      type: String,
      default: "",
      maxlength: 140,
    },
    blockedReason: {
      type: String,
      default: "",
    },
    toolsCalled: [{ type: String }],
    citationsUsed: [{ type: String }],
    modelUsed: {
      type: String,
      default: "",
    },
    latencyMs: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["ok", "fallback", "blocked", "error"],
      default: "ok",
    },
  },
  { timestamps: true, collection: "rag_audit_logs" }
);

// Auto-expire audit logs after 30 days
ragAuditLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });

const RagAuditLogModel =
  mongoose.models.RagAuditLog || mongoose.model("RagAuditLog", ragAuditLogSchema);

module.exports = RagAuditLogModel;

const mongoose = require("mongoose");

const ragChunkSchema = new mongoose.Schema(
  {
    chunkId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    module: {
      type: String,
      required: true,
      index: true,
    },
    scope: {
      type: String,
      enum: ["public", "admin", "store"],
      default: "public",
      index: true,
    },
    storeSlug: {
      type: String,
      default: "",
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      required: true,
    },
    keywords: [{ type: String }],
    routeHref: {
      type: String,
      default: "/",
    },
    language: {
      type: String,
      default: "en",
    },
    embedding: {
      type: [Number],
      default: [],
    },
    contentHash: {
      type: String,
      required: true,
      index: true,
    },
  },
  { timestamps: true, collection: "rag_knowledge_chunks" }
);

ragChunkSchema.index({ scope: 1, module: 1 });
ragChunkSchema.index({ storeSlug: 1, scope: 1 });

const RagChunkModel =
  mongoose.models.RagChunk || mongoose.model("RagChunk", ragChunkSchema);

module.exports = RagChunkModel;

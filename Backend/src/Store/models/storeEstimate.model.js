const mongoose = require("mongoose");

const storeEstimateItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "StoreProduct",
    required: true,
  },
  name: { type: String, required: true },
  category: { type: String, default: "dairy" },
  unit: { type: String, default: "piece" },
  packageSize: { type: String, default: "" },
  image: { type: String, default: "" },
  price: { type: Number, required: true },
  mrp: { type: Number, default: 0 },
  quantity: { type: Number, required: true, min: 1 },
  totalItemAmount: { type: Number, required: true },
});

const storeEstimateSchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
      index: true,
    },
    estimateNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    docType: {
      type: String,
      enum: ["estimate", "challan"],
      default: "estimate",
      index: true,
    },
    customerName: {
      type: String,
      default: "Walk-in Customer",
      trim: true,
    },
    customerPhone: {
      type: String,
      default: "",
      trim: true,
    },
    village: {
      type: String,
      default: "",
      trim: true,
    },
    validUntil: {
      type: Date,
      default: () => new Date(Date.now() + 7 * 86400000),
    },
    items: [storeEstimateItemSchema],
    itemCount: {
      type: Number,
      default: 1,
    },
    subtotal: {
      type: Number,
      required: true,
    },
    discountAmount: {
      type: Number,
      default: 0,
    },
    taxDetails: {
      isTaxApplied: { type: Boolean, default: false },
      taxRate: { type: Number, default: 0 },
      taxAmount: { type: Number, default: 0 },
      cgst: { type: Number, default: 0 },
      sgst: { type: Number, default: 0 },
      gstNumber: { type: String, default: "" },
    },
    grandTotal: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["open", "converted", "expired", "cancelled"],
      default: "open",
      index: true,
    },
    convertedOrderNumber: {
      type: String,
      default: "",
    },
    convertedOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StoreOrder",
      default: null,
    },
    convertedAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true }
);

storeEstimateSchema.index({ adminId: 1, createdAt: -1 });

const StoreEstimateModel =
  mongoose.models.StoreEstimate || mongoose.model("StoreEstimate", storeEstimateSchema);

module.exports = StoreEstimateModel;

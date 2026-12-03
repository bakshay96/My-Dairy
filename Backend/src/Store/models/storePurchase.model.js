const mongoose = require("mongoose");

const storePurchaseItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "StoreProduct",
    required: true,
  },
  name: { type: String, required: true },
  unit: { type: String, default: "piece" },
  packageSize: { type: String, default: "" },
  quantity: { type: Number, required: true, min: 1 },
  unitCost: { type: Number, required: true, min: 0 },
  gstRate: { type: Number, default: 0, min: 0 },
  taxAmount: { type: Number, default: 0, min: 0 },
  totalAmount: { type: Number, required: true, min: 0 },
});

const storePurchaseSchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
      index: true,
    },
    purchaseNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    supplierInvoiceNo: {
      type: String,
      default: "",
      trim: true,
    },
    supplierName: {
      type: String,
      required: true,
      trim: true,
    },
    supplierPhone: {
      type: String,
      default: "",
      trim: true,
      index: true,
    },
    supplierGstin: {
      type: String,
      default: "",
      trim: true,
    },
    items: [storePurchaseItemSchema],
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    taxAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    grandTotal: {
      type: Number,
      required: true,
      min: 0,
    },
    paidAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    balanceDue: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: ["cash_counter", "upi_qr", "bank_transfer", "credit", "cheque"],
      default: "credit",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "partial", "paid"],
      default: "pending",
      index: true,
    },
    paymentHistory: [
      {
        amount: { type: Number, required: true },
        method: { type: String, default: "cash_counter" },
        reference: { type: String, default: "" },
        note: { type: String, default: "" },
        recordedAt: { type: Date, default: Date.now },
      },
    ],
    purchaseDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    billDateStr: {
      type: String,
      default: () => new Date().toISOString().slice(0, 10),
      index: true,
    },
    notes: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true }
);

storePurchaseSchema.index({ adminId: 1, purchaseDate: -1 });
storePurchaseSchema.index({ adminId: 1, supplierPhone: 1, purchaseDate: -1 });

const StorePurchaseModel =
  mongoose.models.StorePurchase || mongoose.model("StorePurchase", storePurchaseSchema);

module.exports = StorePurchaseModel;

const mongoose = require("mongoose");

const storeExpenseSchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
      index: true,
    },
    expenseNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    category: {
      type: String,
      enum: [
        "electricity",
        "transport",
        "packaging",
        "cold_storage",
        "rent",
        "staff_wages",
        "maintenance",
        "other",
      ],
      default: "other",
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    paidTo: {
      type: String,
      default: "",
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    paymentMode: {
      type: String,
      enum: ["cash_counter", "upi_qr", "bank_transfer", "card"],
      default: "cash_counter",
    },
    reference: {
      type: String,
      default: "",
      trim: true,
    },
    expenseDate: {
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
    attachmentUrl: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

storeExpenseSchema.index({ adminId: 1, expenseDate: -1 });
storeExpenseSchema.index({ adminId: 1, category: 1, expenseDate: -1 });

const StoreExpenseModel =
  mongoose.models.StoreExpense || mongoose.model("StoreExpense", storeExpenseSchema);

module.exports = StoreExpenseModel;

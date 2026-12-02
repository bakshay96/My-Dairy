const mongoose = require("mongoose");

const storeProductSchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    category: {
      type: String,
      enum: [
        "dairy",
        "ghee_sweets",
        "cold_beverages",
        "farming",
        "veterinary",
        "dairy_equipment",
        "kirana",
      ],
      required: true,
      index: true,
    },
    subCategory: {
      type: String,
      default: "General",
      trim: true,
    },
    brand: {
      type: String,
      default: "",
      trim: true,
    },
    sku: {
      type: String,
      trim: true,
      default: "",
    },
    barcode: {
      type: String,
      trim: true,
      default: "",
    },
    description: {
      type: String,
      default: "",
    },
    highlights: [{ type: String }],
    images: [{ type: String }],
    imageGallery: {
      mainImages: [{ type: String }],
      brandImages: [{ type: String }],
      packagingImages: [{ type: String }],
      additionalImages: [{ type: String }],
    },
    unit: {
      type: String,
      enum: ["kg", "liter", "bag", "packet", "bottle", "piece", "gm", "box"],
      default: "piece",
    },
    packageSize: {
      type: String,
      default: "1 unit",
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    mrp: {
      type: Number,
      default: 0,
    },
    costPrice: {
      type: Number,
      default: 0,
    },
    // Minimum Selling Price (Floor Price): Discounts and promo offers cannot drop price below this value
    minSellingPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    stockQuantity: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    minStockAlert: {
      type: Number,
      default: 5,
    },
    // Business & Cold Store Logistics Fields
    storageType: {
      type: String,
      enum: ["ambient", "chilled", "frozen"],
      default: "ambient",
      index: true,
    },
    storageTempRange: {
      type: String,
      default: "Room Temp",
      trim: true,
    },
    batchNumber: {
      type: String,
      default: "",
      trim: true,
    },
    expiryDate: {
      type: Date,
      default: null,
    },
    shelfLifeDays: {
      type: Number,
      default: 0,
      min: 0,
    },
    hsnCode: {
      type: String,
      default: "",
      trim: true,
    },
    gstRate: {
      type: Number,
      default: 5,
      min: 0,
      max: 28,
    },
    supplierName: {
      type: String,
      default: "",
      trim: true,
    },
    totalSoldCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastRestockedAt: {
      type: Date,
      default: null,
    },
    isAvailable: {
      type: Boolean,
      default: true,
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    rating: {
      type: Number,
      default: 4.8,
    },
    ratingCount: {
      type: Number,
      default: 12,
    },
  },
  { timestamps: true }
);

storeProductSchema.index({ adminId: 1, category: 1, isAvailable: 1 });
storeProductSchema.index({ adminId: 1, name: "text", brand: "text", description: "text" });

const StoreProductModel = mongoose.models.StoreProduct || mongoose.model("StoreProduct", storeProductSchema);

module.exports = StoreProductModel;

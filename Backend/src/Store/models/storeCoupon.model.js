const mongoose = require("mongoose");

const storeCouponSchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
      index: true,
    },
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    title: {
      type: String,
      default: "",
    },
    description: {
      type: String,
      default: "",
    },
    badgeText: {
      type: String,
      default: "SPECIAL OFFER",
    },
    // Applicable Channel: POS Counter only, Online Public Outlet only, or Both
    channel: {
      type: String,
      enum: ["both", "pos", "public_outlet"],
      default: "both",
      index: true,
    },
    // Product Scope: All products, Specific selected products, or whole category
    productScope: {
      type: String,
      enum: ["all_products", "specific_products", "category"],
      default: "all_products",
      index: true,
    },
    // When productScope === "specific_products"
    applicableProductIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "StoreProduct",
      },
    ],
    // When productScope === "category"
    applicableCategories: [
      {
        type: String,
        enum: ["farming", "dairy", "kirana"],
      },
    ],
    // Audience / User Profile Segmentation (Dynamic Targeting Engine)
    // "all": All customers
    // "new_user": First-time buyers (0 previous orders)
    // "churn_winback": Dormant users who haven't ordered in X days
    // "high_value": High spenders / VIP buyers
    // "farmer_members": Dairy milk supplying farmer accounts
    targetAudience: {
      type: String,
      enum: ["all", "new_user", "churn_winback", "high_value", "farmer_members"],
      default: "all",
      index: true,
    },
    // Inactivity threshold in days for "churn_winback" offers (e.g. 7 days, 14 days, 30 days)
    dormantDaysThreshold: {
      type: Number,
      default: 7,
      min: 1,
    },
    // Lifetime spend threshold for "high_value" VIP offers
    minLifetimeSpend: {
      type: Number,
      default: 1000,
      min: 0,
    },
    // Profit Protection: Never allow discount to reduce item price below minSellingPrice
    protectMinSellingPrice: {
      type: Boolean,
      default: true,
    },
    discountType: {
      type: String,
      enum: ["percentage", "fixed"],
      default: "fixed",
    },
    discountValue: {
      type: Number,
      required: true,
      min: 0,
    },
    minOrderValue: {
      type: Number,
      default: 0,
    },
    maxDiscountAmount: {
      type: Number,
      default: 0,
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    validTill: {
      type: Date,
      default: null,
    },
    usageLimit: {
      type: Number,
      default: 100,
    },
    timesUsed: {
      type: Number,
      default: 0,
    },
    // Max redemptions allowed per individual customer (mobile number)
    usageLimitPerUser: {
      type: Number,
      default: 1,
      min: 1,
    },
    // Usage ledger per customer to enforce per-user caps accurately
    usedByUsers: [
      {
        customerId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "StoreCustomer",
        },
        mobile: {
          type: String,
          trim: true,
        },
        orderNumber: {
          type: String,
          trim: true,
        },
        discountGiven: {
          type: Number,
          default: 0,
        },
        channel: {
          type: String,
          default: "online",
        },
        usedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

storeCouponSchema.index({ adminId: 1, code: 1 }, { unique: true });

const StoreCouponModel = mongoose.models.StoreCoupon || mongoose.model("StoreCoupon", storeCouponSchema);

module.exports = StoreCouponModel;

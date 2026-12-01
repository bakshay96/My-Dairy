const { StoreCouponModel, StoreProductModel, StoreOrderModel, StoreCustomerModel } = require("../models");
const { farmerModel } = require("../../Farmer/farmer.model");

/**
 * Helper: Analyze user order history, dormancy, VIP lifetime spend, and farmer membership
 * Dynamic customer profile analytics & segmentation engine
 */
const getUserAnalyticsProfile = async (adminId, { mobile, customerId }) => {
  const profile = {
    customerId: customerId || null,
    mobile: mobile ? mobile.trim().replace(/\D/g, "").slice(-10) : "",
    orderCount: 0,
    isNewUser: true,
    lifetimeSpend: 0,
    lastOrderDate: null,
    daysSinceLastOrder: null,
    isFarmerMember: false,
  };

  const orQueries = [];
  if (customerId) orQueries.push({ customerId });
  if (profile.mobile) {
    orQueries.push({ "deliveryAddress.recipientPhone": profile.mobile });
    orQueries.push({ customerPhone: profile.mobile });
  }

  if (adminId && orQueries.length > 0) {
    try {
      const pastOrders = await StoreOrderModel.find({
        adminId,
        $or: orQueries,
        orderStatus: { $ne: "cancelled" },
      })
        .sort({ createdAt: -1 })
        .select("grandTotal createdAt orderNumber");

      profile.orderCount = pastOrders.length;
      profile.isNewUser = pastOrders.length === 0;

      if (pastOrders.length > 0) {
        profile.lifetimeSpend = pastOrders.reduce((sum, o) => sum + (Number(o.grandTotal) || 0), 0);
        profile.lastOrderDate = pastOrders[0].createdAt;
        const diffMs = Date.now() - new Date(pastOrders[0].createdAt).getTime();
        profile.daysSinceLastOrder = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
      }
    } catch (err) {
      console.warn("[Coupon] Error fetching past orders for user profiling:", err.message);
    }
  }

  // Check Dairy Farmer Membership status
  if (adminId && profile.mobile) {
    try {
      const farmer = await farmerModel.findOne({
        adminId,
        mobile: profile.mobile,
      });
      if (farmer) profile.isFarmerMember = true;
    } catch (_) {}
  }

  return profile;
};

/**
 * Helper: Profit-Safe Dynamic Discount Calculator
 * - Respects channel (POS / Online)
 * - Respects target audience (new_user, churn_winback, high_value, farmer_members)
 * - Respects product scope (all_products, specific_products, category)
 * - Enforces minimum selling price (minSellingPrice) floor to ensure profitability
 */
const evaluateCouponCalculation = async ({
  coupon,
  items = [],
  cartAmount = 0,
  channel = "public_outlet",
  userProfile,
}) => {
  // 1. Channel check
  if (coupon.channel && coupon.channel !== "both" && coupon.channel !== channel) {
    const channelName = coupon.channel === "pos" ? "In-Store POS Counter" : "Online Storefront";
    return {
      isValid: false,
      message: `This coupon is exclusively valid on ${channelName}.`,
    };
  }

  // 2. Audience / User profile eligibility check
  if (coupon.targetAudience && coupon.targetAudience !== "all") {
    if (coupon.targetAudience === "new_user") {
      if (!userProfile?.isNewUser) {
        return {
          isValid: false,
          message: "This exclusive offer is valid only on your first order. Explore our other active promotions!",
        };
      }
    } else if (coupon.targetAudience === "churn_winback") {
      const requiredDormantDays = coupon.dormantDaysThreshold || 7;
      if (userProfile?.isNewUser) {
        return {
          isValid: false,
          message: "This special welcome-back offer is reserved for returning customers. Check out our New User discounts!",
        };
      }
      if (
        userProfile?.daysSinceLastOrder === null ||
        userProfile?.daysSinceLastOrder < requiredDormantDays
      ) {
        return {
          isValid: false,
          message: `Special win-back deal reserved for customers who haven't ordered in ${requiredDormantDays}+ days.`,
        };
      }
    } else if (coupon.targetAudience === "high_value") {
      const threshold = coupon.minLifetimeSpend || 1000;
      if (!userProfile || userProfile.lifetimeSpend < threshold) {
        return {
          isValid: false,
          message: `Exclusive VIP Club offer for customers with ₹${threshold}+ lifetime purchases.`,
        };
      }
    } else if (coupon.targetAudience === "farmer_members") {
      if (!userProfile?.isFarmerMember) {
        return {
          isValid: false,
          message: "This special coupon is reserved exclusively for registered Dairy Farmer members.",
        };
      }
    }
  }

  // 3. Per-user redemption limit
  if (coupon.usageLimitPerUser && userProfile?.mobile) {
    const userUsages = (coupon.usedByUsers || []).filter(
      (u) => u.mobile === userProfile.mobile || (userProfile.customerId && String(u.customerId) === String(userProfile.customerId))
    ).length;
    if (userUsages >= coupon.usageLimitPerUser) {
      return {
        isValid: false,
        message: `You have already redeemed this promo code the maximum allowed ${coupon.usageLimitPerUser} time(s).`,
      };
    }
  }

  // 4. Cart Minimum Order Value
  const totalCart = Number(cartAmount) || 0;
  if (coupon.minOrderValue > 0 && totalCart < coupon.minOrderValue) {
    return {
      isValid: false,
      message: `Minimum order value of ₹${coupon.minOrderValue} required for promo code '${coupon.code}'.`,
    };
  }

  // 5. Product Scoping & Item Filtering
  let eligibleItems = [];
  if (Array.isArray(items) && items.length > 0) {
    if (coupon.productScope === "specific_products") {
      const allowedIds = (coupon.applicableProductIds || []).map((id) => (id._id || id).toString());
      eligibleItems = items.filter((it) => {
        const pId = (it.productId?._id || it.productId || "").toString();
        return allowedIds.includes(pId);
      });
    } else if (coupon.productScope === "category") {
      const allowedCats = coupon.applicableCategories || [];
      eligibleItems = items.filter((it) => allowedCats.includes(it.category));
    } else {
      eligibleItems = [...items];
    }
  } else {
    // If raw cartAmount is passed without item breakdown (e.g. basic POS)
    eligibleItems = [];
  }

  // If specific product targeting was defined but no eligible items are in cart
  if (
    (coupon.productScope === "specific_products" || coupon.productScope === "category") &&
    Array.isArray(items) &&
    items.length > 0 &&
    eligibleItems.length === 0
  ) {
    const scopeLabel =
      coupon.productScope === "specific_products" ? "selected dairy & feed products" : "selected categories";
    return {
      isValid: false,
      message: `Coupon '${coupon.code}' is only applicable on ${scopeLabel}. Please add eligible items to your cart.`,
    };
  }

  // Calculate eligible subtotal
  const eligibleSubtotal =
    eligibleItems.length > 0
      ? eligibleItems.reduce((acc, it) => acc + Number(it.price || 0) * Number(it.quantity || 1), 0)
      : totalCart;

  // 6. Tentative raw discount calculation
  let rawDiscount = 0;
  if (coupon.discountType === "percentage") {
    rawDiscount = (eligibleSubtotal * coupon.discountValue) / 100;
    if (coupon.maxDiscountAmount > 0) {
      rawDiscount = Math.min(rawDiscount, coupon.maxDiscountAmount);
    }
  } else {
    rawDiscount = Math.min(coupon.discountValue, eligibleSubtotal);
  }

  // 7. PROFIT PROTECTION: Minimum Selling Price (Floor Price) Enforcement
  // Ensures discount never brings an item below its minSellingPrice or cost floor
  let totalAllowedSafeDiscount = 0;
  let hasCheckedMinPrices = false;

  if (coupon.protectMinSellingPrice !== false && eligibleItems.length > 0) {
    hasCheckedMinPrices = true;
    for (const item of eligibleItems) {
      const pId = item.productId?._id || item.productId;
      const product = await StoreProductModel.findById(pId).select("price costPrice minSellingPrice");
      const unitPrice = product?.price || Number(item.price) || 0;
      const qty = Number(item.quantity) || 1;

      // Determine floor price per unit
      let floorPrice = 0;
      if (product?.minSellingPrice && product.minSellingPrice > 0) {
        floorPrice = product.minSellingPrice;
      } else if (product?.costPrice && product.costPrice > 0) {
        floorPrice = product.costPrice * 1.05; // 5% minimum profit guarantee
      } else {
        floorPrice = unitPrice * 0.70; // 30% max discount limit
      }

      const itemTotal = unitPrice * qty;
      const floorTotal = floorPrice * qty;
      const safeDiscountForItem = Math.max(0, itemTotal - floorTotal);
      totalAllowedSafeDiscount += safeDiscountForItem;
    }
  }

  let finalDiscount = rawDiscount;
  let isMarginProtected = false;

  if (hasCheckedMinPrices && totalAllowedSafeDiscount < rawDiscount) {
    finalDiscount = totalAllowedSafeDiscount;
    isMarginProtected = true;
  }

  finalDiscount = Math.max(0, Math.round(finalDiscount));

  if (finalDiscount <= 0 && rawDiscount > 0 && isMarginProtected) {
    return {
      isValid: false,
      message: "The items in your cart are already at minimum promotional floor prices. No additional discount can be applied.",
    };
  }

  return {
    isValid: true,
    discountAmount: finalDiscount,
    rawDiscount,
    eligibleSubtotal,
    eligibleItemsCount: eligibleItems.length,
    isMarginProtected,
    message: isMarginProtected
      ? `Offer applied! Best price guaranteed with ₹${finalDiscount} maximum profit-safe discount.`
      : `Coupon '${coupon.code}' applied! You saved ₹${finalDiscount}.`,
  };
};

/**
 * Admin: Get all coupons for logged-in dairy admin with aggregated metrics
 */
exports.getAdminCoupons = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    const coupons = await StoreCouponModel.find({ adminId })
      .populate("applicableProductIds", "name category price images")
      .sort({ createdAt: -1 });

    const totalCoupons = coupons.length;
    const activeCoupons = coupons.filter((c) => c.isActive).length;
    const totalTimesUsed = coupons.reduce((sum, c) => sum + (c.timesUsed || 0), 0);
    const totalDiscountDisbursed = coupons.reduce(
      (sum, c) =>
        sum +
        (c.usedByUsers || []).reduce((userSum, u) => userSum + (Number(u.discountGiven) || 0), 0),
      0
    );

    res.status(200).json({
      success: true,
      coupons,
      metrics: {
        totalCoupons,
        activeCoupons,
        totalTimesUsed,
        totalDiscountDisbursed,
      },
    });
  } catch (error) {
    console.error("getAdminCoupons error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Admin: Create a new promotional / coupon code with channel, audience & product scoping
 */
exports.createAdminCoupon = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    const {
      code,
      title,
      description = "",
      badgeText = "SPECIAL OFFER",
      channel = "both",
      productScope = "all_products",
      applicableProductIds = [],
      applicableCategories = [],
      targetAudience = "all",
      dormantDaysThreshold = 7,
      minLifetimeSpend = 1000,
      protectMinSellingPrice = true,
      discountType = "fixed",
      discountValue,
      minOrderValue = 0,
      maxDiscountAmount = 0,
      startDate = Date.now(),
      validTill = null,
      usageLimit = 100,
      usageLimitPerUser = 1,
    } = req.body;

    if (!code || discountValue === undefined) {
      return res.status(400).json({ success: false, message: "Coupon code and discount value are required." });
    }

    const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");

    const existing = await StoreCouponModel.findOne({ adminId, code: cleanCode });
    if (existing) {
      return res.status(400).json({ success: false, message: `Coupon '${cleanCode}' already exists.` });
    }

    const coupon = await StoreCouponModel.create({
      adminId,
      code: cleanCode,
      title: title || cleanCode,
      description: description || "",
      badgeText: badgeText || "SPECIAL OFFER",
      channel,
      productScope,
      applicableProductIds: Array.isArray(applicableProductIds) ? applicableProductIds : [],
      applicableCategories: Array.isArray(applicableCategories) ? applicableCategories : [],
      targetAudience,
      dormantDaysThreshold: Number(dormantDaysThreshold) || 7,
      minLifetimeSpend: Number(minLifetimeSpend) || 1000,
      protectMinSellingPrice: Boolean(protectMinSellingPrice),
      discountType,
      discountValue: Number(discountValue),
      minOrderValue: Number(minOrderValue) || 0,
      maxDiscountAmount: Number(maxDiscountAmount) || 0,
      startDate: startDate ? new Date(startDate) : new Date(),
      validTill: validTill ? new Date(validTill) : null,
      usageLimit: Number(usageLimit) || 100,
      usageLimitPerUser: Number(usageLimitPerUser) || 1,
      isActive: true,
    });

    const populatedCoupon = await StoreCouponModel.findById(coupon._id).populate(
      "applicableProductIds",
      "name category price images"
    );

    // Real-time socket broadcast
    try {
      const { StoreProfileModel } = require("../models");
      const profile = await StoreProfileModel.findOne({ adminId });
      const { emitStoreCouponsUpdated } = require("../../services/socketService");
      emitStoreCouponsUpdated(adminId, profile?.slug, { action: "created", coupon: populatedCoupon });
    } catch (e) {}

    res.status(201).json({
      success: true,
      message: `Coupon '${coupon.code}' created successfully!`,
      coupon: populatedCoupon,
    });
  } catch (error) {
    console.error("createAdminCoupon error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Admin: Update coupon with targeting and margin protection
 */
exports.updateAdminCoupon = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    const { id } = req.params;

    const updateData = { ...req.body };
    delete updateData.adminId;
    if (updateData.code) {
      updateData.code = updateData.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    }

    const coupon = await StoreCouponModel.findOneAndUpdate(
      { _id: id, adminId },
      { $set: updateData },
      { new: true }
    ).populate("applicableProductIds", "name category price images");

    if (!coupon) {
      return res.status(404).json({ success: false, message: "Coupon not found." });
    }

    // Real-time socket broadcast
    try {
      const { StoreProfileModel } = require("../models");
      const profile = await StoreProfileModel.findOne({ adminId });
      const { emitStoreCouponsUpdated } = require("../../services/socketService");
      emitStoreCouponsUpdated(adminId, profile?.slug, { action: "updated", coupon });
    } catch (e) {}

    res.status(200).json({
      success: true,
      message: "Coupon updated successfully",
      coupon,
    });
  } catch (error) {
    console.error("updateAdminCoupon error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Admin: Delete coupon
 */
exports.deleteAdminCoupon = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    const { id } = req.params;

    const coupon = await StoreCouponModel.findOneAndDelete({ _id: id, adminId });
    if (!coupon) {
      return res.status(404).json({ success: false, message: "Coupon not found." });
    }

    // Real-time socket broadcast
    try {
      const { StoreProfileModel } = require("../models");
      const profile = await StoreProfileModel.findOne({ adminId });
      const { emitStoreCouponsUpdated } = require("../../services/socketService");
      emitStoreCouponsUpdated(adminId, profile?.slug, { action: "deleted", couponId: id });
    } catch (e) {}

    res.status(200).json({
      success: true,
      message: "Coupon deleted successfully",
    });
  } catch (error) {
    console.error("deleteAdminCoupon error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Public & POS: Validate coupon code with user profile & margin check
 */
exports.validateCouponCode = async (req, res) => {
  try {
    const {
      code,
      cartAmount = 0,
      items = [],
      outletSlug,
      adminId: directAdminId,
      channel = "public_outlet",
      mobile = "",
      customerId = null,
    } = req.body;

    if (!code) {
      return res.status(400).json({ success: false, message: "Coupon code is required" });
    }

    let adminId = directAdminId;
    if (!adminId && outletSlug) {
      const { StoreProfileModel } = require("../models");
      const cleanOutletSlug = (outletSlug || "").trim();
      const profile = await StoreProfileModel.findOne({
        $or: [{ slug: cleanOutletSlug.toLowerCase() }, { publicStoreId: cleanOutletSlug.toUpperCase() }],
      });
      if (profile) adminId = profile.adminId;
    }

    if (!adminId) {
      return res.status(400).json({ success: false, message: "Unable to identify store outlet for coupon" });
    }

    // Analyze customer profile
    const userProfile = await getUserAnalyticsProfile(adminId, { mobile, customerId });

    // Universal default starter coupon check (e.g. WELCOME50)
    if (code.toUpperCase() === "WELCOME50") {
      const subtotal = Number(cartAmount) || 0;
      if (subtotal < 150) {
        return res.status(400).json({
          success: false,
          message: "Minimum cart value of ₹150 required for WELCOME50 promo code.",
        });
      }
      if (!userProfile.isNewUser) {
        return res.status(400).json({
          success: false,
          message: "WELCOME50 is exclusive for first-time orders. Try our other live store promotions!",
        });
      }
      const disc = Math.min(50, subtotal);
      return res.status(200).json({
        success: true,
        coupon: {
          code: "WELCOME50",
          title: "Welcome Special - 1st Order Bonus",
          discountType: "fixed",
          discountAmount: disc,
          audienceBadge: "FIRST ORDER EXCLUSIVE",
        },
        message: `Welcome to Farm Fresh Dairy! ₹${disc} discount applied to your 1st order.`,
      });
    }

    const coupon = await StoreCouponModel.findOne({
      adminId,
      code: code.trim().toUpperCase(),
      isActive: true,
    }).populate("applicableProductIds", "name category price minSellingPrice costPrice");

    if (!coupon) {
      return res.status(400).json({ success: false, message: "Invalid or inactive promo code" });
    }

    if (coupon.validTill && new Date(coupon.validTill) < new Date()) {
      return res.status(400).json({ success: false, message: "This promo code has expired" });
    }

    if (coupon.usageLimit && coupon.timesUsed >= coupon.usageLimit) {
      return res.status(400).json({ success: false, message: "This promo code total usage limit has been reached" });
    }

    // Run the core calculation engine
    const evalResult = await evaluateCouponCalculation({
      coupon,
      items,
      cartAmount,
      channel,
      userProfile,
    });

    if (!evalResult.isValid) {
      return res.status(400).json({
        success: false,
        message: evalResult.message,
      });
    }

    res.status(200).json({
      success: true,
      coupon: {
        code: coupon.code,
        title: coupon.title,
        badgeText: coupon.badgeText,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        discountAmount: evalResult.discountAmount,
        channel: coupon.channel,
        productScope: coupon.productScope,
        targetAudience: coupon.targetAudience,
        isMarginProtected: evalResult.isMarginProtected,
      },
      message: evalResult.message,
    });
  } catch (error) {
    console.error("validateCouponCode error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Public: List active promotions and coupons with personalized badges based on user profile
 */
exports.getPublicCoupons = async (req, res) => {
  try {
    const { slug } = req.params;
    const { channel = "public_outlet", mobile = "", customerId = null } = req.query;
    const { StoreProfileModel } = require("../models");
    let adminId = null;

    if (slug) {
      const cleanSlug = slug.trim();
      const profile = await StoreProfileModel.findOne({
        $or: [{ slug: cleanSlug.toLowerCase() }, { publicStoreId: cleanSlug.toUpperCase() }],
      });
      if (profile) adminId = profile.adminId;
    }

    if (!adminId) {
      const defaultProfile = await StoreProfileModel.findOne();
      if (defaultProfile) adminId = defaultProfile.adminId;
    }

    if (!adminId) {
      return res.status(200).json({
        success: true,
        coupons: [
          {
            code: "WELCOME50",
            title: "Welcome Special - Flat ₹50 OFF",
            badgeText: "NEW USER",
            discountType: "fixed",
            discountValue: 50,
            minOrderValue: 200,
            targetAudience: "new_user",
            channel: "both",
            isEligible: true,
          },
        ],
      });
    }

    // Profile the user if mobile or customerId provided
    const userProfile = await getUserAnalyticsProfile(adminId, { mobile, customerId });

    const now = new Date();
    const andConditions = [
      { $or: [{ validTill: null }, { validTill: { $gte: now } }] },
    ];

    if (channel) {
      andConditions.push({
        $or: [
          { channel: { $in: ["both", channel] } },
          { channel: { $exists: false } },
          { channel: null },
        ],
      });
    }

    const query = {
      adminId,
      isActive: true,
      $and: andConditions,
    };

    const outletCoupons = await StoreCouponModel.find(query)
      .populate("applicableProductIds", "name category price images")
      .sort({ discountValue: -1 })
      .limit(12)
      .lean();

    // Map each coupon with personalized audience tags
    const enrichedCoupons = outletCoupons.map((c) => {
      let isEligible = true;
      let ineligibilityReason = "";
      let audienceBadge = c.badgeText || "SPECIAL OFFER";

      if (c.targetAudience === "new_user") {
        audienceBadge = "FIRST ORDER BONUS";
        if (userProfile && !userProfile.isNewUser) {
          isEligible = false;
          ineligibilityReason = "Valid on 1st order only";
        }
      } else if (c.targetAudience === "churn_winback") {
        audienceBadge = "WE MISSED YOU!";
        const reqDays = c.dormantDaysThreshold || 7;
        if (userProfile) {
          if (userProfile.isNewUser) {
            isEligible = false;
            ineligibilityReason = "For returning customers";
          } else if (userProfile.daysSinceLastOrder !== null && userProfile.daysSinceLastOrder < reqDays) {
            isEligible = false;
            ineligibilityReason = `For orders after ${reqDays}+ days of break`;
          }
        }
      } else if (c.targetAudience === "high_value") {
        audienceBadge = "VIP PRIVILEGE";
        const minSpend = c.minLifetimeSpend || 1000;
        if (userProfile && userProfile.lifetimeSpend < minSpend) {
          isEligible = false;
          ineligibilityReason = `Unlocked at ₹${minSpend} lifetime orders`;
        }
      } else if (c.targetAudience === "farmer_members") {
        audienceBadge = "DAIRY FARMER SPECIAL";
        if (userProfile && !userProfile.isFarmerMember) {
          isEligible = false;
          ineligibilityReason = "For registered milk farmers";
        }
      }

      // Check per-user limit
      if (c.usageLimitPerUser && userProfile?.mobile) {
        const timesUsed = (c.usedByUsers || []).filter(
          (u) => u.mobile === userProfile.mobile || (userProfile.customerId && String(u.customerId) === String(userProfile.customerId))
        ).length;
        if (timesUsed >= c.usageLimitPerUser) {
          isEligible = false;
          ineligibilityReason = "Already redeemed";
        }
      }

      return {
        ...c,
        isEligible,
        ineligibilityReason,
        audienceBadge,
        channelBadge: c.channel === "pos" ? "POS Counter Only" : c.channel === "public_outlet" ? "Online Only" : "POS & Online",
        productBadge:
          c.productScope === "specific_products"
            ? `${(c.applicableProductIds || []).length} Selected Items`
            : c.productScope === "category"
            ? `Category: ${(c.applicableCategories || []).join(", ")}`
            : "All Products",
      };
    });

    // Ensure a fallback new user starter deal if list is empty
    if (enrichedCoupons.length === 0) {
      enrichedCoupons.push({
        _id: "welcome-default",
        code: "WELCOME50",
        title: "Welcome Special - First Order Gift",
        badgeText: "NEW USER",
        discountType: "fixed",
        discountValue: 50,
        minOrderValue: 200,
        targetAudience: "new_user",
        channel: "both",
        isEligible: userProfile ? userProfile.isNewUser : true,
        audienceBadge: "FIRST ORDER BONUS",
        channelBadge: "POS & Online",
        productBadge: "All Products",
      });
    }

    res.status(200).json({
      success: true,
      coupons: enrichedCoupons,
      userMetrics: {
        isNewUser: userProfile.isNewUser,
        daysSinceLastOrder: userProfile.daysSinceLastOrder,
        lifetimeSpend: userProfile.lifetimeSpend,
        isFarmerMember: userProfile.isFarmerMember,
      },
    });
  } catch (error) {
    console.error("getPublicCoupons error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const { StoreProfileModel, StoreProductModel } = require("../models");
const { AdminModel } = require("../../Admin/admin.model");
const { calculateHaversineDistanceKm } = require("../services/geofence.service");
const QRCode = require("qrcode");

const generateUniquePublicStoreId = async (adminId) => {
  const baseCode = "STORE-" + adminId.toString().slice(-6).toUpperCase();
  const existing = await StoreProfileModel.findOne({ publicStoreId: baseCode });
  if (!existing || existing.adminId?.toString() === adminId.toString()) {
    return baseCode;
  }
  const crypto = require("crypto");
  return `STORE-${adminId.toString().slice(-4).toUpperCase()}${crypto.randomBytes(1).toString("hex").toUpperCase()}`;
};

/**
 * Get or create the Store Profile for the logged-in Dairy Admin
 */
exports.getMyStoreProfile = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    let profile = await StoreProfileModel.findOne({ adminId });
    let admin = await AdminModel.findById(adminId).select("-password");

    // Bi-directional backfill: If admin has no profilePhoto, check if StoreCustomer has one
    if (admin && (!admin.profilePhoto || admin.profilePhoto === "") && admin.mobile) {
      try {
        const StoreCustomerModel = require("../models/storeCustomer.model");
        const customer = await StoreCustomerModel.findOne({
          mobile: admin.mobile,
          profilePhoto: { $exists: true, $ne: "" },
        });
        if (customer?.profilePhoto) {
          admin = await AdminModel.findByIdAndUpdate(
            adminId,
            { profilePhoto: customer.profilePhoto },
            { new: true }
          ).select("-password");
          if (profile && (!profile.ownerPhoto || profile.ownerPhoto === "")) {
            profile = await StoreProfileModel.findByIdAndUpdate(
              profile._id,
              { ownerPhoto: customer.profilePhoto },
              { new: true }
            );
          }
        }
      } catch (e) {}
    } else if (admin?.profilePhoto && profile && (!profile.ownerPhoto || profile.ownerPhoto === "")) {
      profile = await StoreProfileModel.findByIdAndUpdate(
        profile._id,
        { ownerPhoto: admin.profilePhoto },
        { new: true }
      );
    }

    if (!profile) {
      const baseSlug = (admin?.shopName || "dairy-outlet")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "-")
        .replace(/-+/g, "-");
      const uniqueSlug = `${baseSlug}-${adminId.toString().slice(-4)}`;
      const publicStoreId = await generateUniquePublicStoreId(adminId);

      profile = await StoreProfileModel.create({
        adminId,
        storeName: admin?.shopName || "Farm Fresh Dairy & Feed Store",
        slug: uniqueSlug,
        publicStoreId,
        village: admin?.village || "Main Village",
        serviceVillages: [admin?.village || "Main Village"],
        phone: admin?.mobile || "",
        email: admin?.email || "",
        ownerPhoto: admin?.profilePhoto || "",
      });
    } else if (!profile.publicStoreId) {
      profile.publicStoreId = await generateUniquePublicStoreId(adminId);
      await profile.save();
    }

    // Resolve public store front URL & Scannable QR Code
    let clientOrigin = null;
    try {
      if (req.get("origin")) {
        clientOrigin = req.get("origin");
      } else if (req.get("referer")) {
        clientOrigin = new URL(req.get("referer")).origin;
      }
    } catch (_) {}

    const frontendBase = process.env.FRONTEND_URL || clientOrigin || "http://localhost:3000";
    const publicStoreUrl = `${frontendBase}/store/${profile.slug}`;

    let qrCodeDataUrl = "";
    try {
      qrCodeDataUrl = await QRCode.toDataURL(publicStoreUrl, {
        errorCorrectionLevel: "H",
        margin: 2,
        width: 480,
        color: {
          dark: "#0f172a",
          light: "#ffffff",
        },
      });
    } catch (qrErr) {
      console.error("[QRCode] generation error:", qrErr.message);
    }

    res.status(200).json({
      success: true,
      profile,
      admin,
      publicStoreId: profile.publicStoreId,
      publicStoreUrl,
      qrCodeDataUrl,
    });
  } catch (error) {
    console.error("getMyStoreProfile error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Update the Store Profile & Geofence Settings
 */
exports.updateMyStoreProfile = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    const {
      slug,
      storeName,
      tagline,
      description,
      bannerImage,
      logoImage,
      village,
      serviceVillages,
      coordinates,
      deliveryRadiusKm,
      deliveryFee,
      freeDeliveryThreshold,
      allowSelfPickup,
      phone,
      email,
      addressDetails,
      isOpen,
      operatingHours,
      upiId,
      isOnlinePaymentEnabled,
      isCodEnabled,
      isFarmerCreditEnabled,
    } = req.body;

    const updateData = {};
    if (slug) {
      const cleanSlug = slug
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");
      if (cleanSlug.length < 3) {
        return res.status(400).json({ success: false, message: "Store handle/slug must be at least 3 characters long." });
      }
      const existingSlug = await StoreProfileModel.findOne({ slug: cleanSlug, adminId: { $ne: adminId } });
      if (existingSlug) {
        return res.status(400).json({
          success: false,
          message: `The store URL handle '${cleanSlug}' is already claimed by another outlet. Please choose a different handle.`,
        });
      }
      updateData.slug = cleanSlug;
    }
    if (storeName) updateData.storeName = storeName.trim();
    if (tagline !== undefined) updateData.tagline = tagline;
    if (description !== undefined) updateData.description = description;
    if (bannerImage !== undefined) updateData.bannerImage = bannerImage;
    if (logoImage !== undefined) updateData.logoImage = logoImage;
    if (req.body.ownerPhoto !== undefined) {
      updateData.ownerPhoto = req.body.ownerPhoto;
      try {
        const admin = await AdminModel.findByIdAndUpdate(
          adminId,
          { profilePhoto: req.body.ownerPhoto },
          { new: true }
        );
        const StoreCustomerModel = require("../models/storeCustomer.model");
        if (admin?.mobile) {
          await StoreCustomerModel.updateMany(
            { $or: [{ mobile: admin.mobile }, { adminId: admin._id, mobile: admin.mobile }] },
            { $set: { profilePhoto: req.body.ownerPhoto } }
          );
        }
      } catch (syncErr) {
        console.error("[Sync] storeProfile to admin/customer sync error:", syncErr.message);
      }
    }
    if (village) updateData.village = village.trim();
    if (Array.isArray(serviceVillages)) updateData.serviceVillages = serviceVillages.map((v) => v.trim()).filter(Boolean);
    if (Array.isArray(coordinates) && coordinates.length === 2) {
      updateData.location = { type: "Point", coordinates: [Number(coordinates[0]), Number(coordinates[1])] };
    }
    if (deliveryRadiusKm !== undefined) updateData.deliveryRadiusKm = Number(deliveryRadiusKm);
    if (deliveryFee !== undefined) updateData.deliveryFee = Number(deliveryFee);
    if (freeDeliveryThreshold !== undefined) updateData.freeDeliveryThreshold = Number(freeDeliveryThreshold);
    if (allowSelfPickup !== undefined) updateData.allowSelfPickup = Boolean(allowSelfPickup);
    if (phone !== undefined) updateData.phone = phone;
    if (email !== undefined) updateData.email = email;
    if (addressDetails !== undefined) updateData.addressDetails = addressDetails;
    if (isOpen !== undefined) updateData.isOpen = Boolean(isOpen);
    if (operatingHours !== undefined) updateData.operatingHours = operatingHours;
    if (upiId !== undefined) updateData.upiId = upiId;
    if (isOnlinePaymentEnabled !== undefined) updateData.isOnlinePaymentEnabled = Boolean(isOnlinePaymentEnabled);
    if (isCodEnabled !== undefined) updateData.isCodEnabled = Boolean(isCodEnabled);
    if (isFarmerCreditEnabled !== undefined) updateData.isFarmerCreditEnabled = Boolean(isFarmerCreditEnabled);

    const profile = await StoreProfileModel.findOneAndUpdate(
      { adminId },
      { $set: updateData },
      { new: true, upsert: true }
    );

    // Real-time socket broadcast to public store and admin
    try {
      const { emitStoreProfileUpdated } = require("../../services/socketService");
      emitStoreProfileUpdated(adminId, profile?.slug, { profile });
    } catch (e) {}

    res.status(200).json({ success: true, message: "Store profile updated successfully", profile });
  } catch (error) {
    console.error("updateMyStoreProfile error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Public: Get Store Profile by Outlet Slug or Unique Public Store ID
 */
exports.getPublicStoreBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const clean = (slug || "").trim();
    const profile = await StoreProfileModel.findOne({
      $or: [{ slug: clean.toLowerCase() }, { publicStoreId: clean.toUpperCase() }],
    }).populate("adminId", "shopName name mobile village email Status");

    if (!profile) {
      return res.status(404).json({ success: false, message: "Dairy outlet not found" });
    }

    if (!profile.isStoreEnabled) {
      return res.status(403).json({ success: false, message: "This online store is currently disabled by administrator." });
    }

    // Auto-backfill publicStoreId if missing
    if (!profile.publicStoreId && profile.adminId?._id) {
      profile.publicStoreId = await generateUniquePublicStoreId(profile.adminId._id);
      await profile.save();
    }

    const resolvedAdminId = profile.adminId?._id || profile.adminId;
    const catAgg = await StoreProductModel.aggregate([
      { $match: { adminId: resolvedAdminId } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ]);

    const categoryCounts = {
      dairy: 0,
      ghee_sweets: 0,
      cold_beverages: 0,
      farming: 0,
      veterinary: 0,
      dairy_equipment: 0,
      kirana: 0,
    };
    for (const row of catAgg) {
      if (row._id && categoryCounts[row._id] !== undefined) {
        categoryCounts[row._id] = row.count;
      }
    }

    res.status(200).json({
      success: true,
      store: profile,
      categoryCounts,
    });
  } catch (error) {
    console.error("getPublicStoreBySlug error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Public: Validate Delivery Geofence & Village for a checkout address
 */
exports.validateDeliveryEligibility = async (req, res) => {
  try {
    const { slug } = req.params;
    const clean = (slug || "").trim();
    const { village, latitude, longitude } = req.body;

    const profile = await StoreProfileModel.findOne({
      $or: [{ slug: clean.toLowerCase() }, { publicStoreId: clean.toUpperCase() }],
    });
    if (!profile) {
      return res.status(404).json({ success: false, message: "Store outlet not found" });
    }

    const outletLng = profile.location?.coordinates?.[0] || 77.2090;
    const outletLat = profile.location?.coordinates?.[1] || 28.6139;
    const maxRadiusKm = profile.deliveryRadiusKm || 8;

    let distanceKm = 0;
    if (latitude && longitude) {
      distanceKm = calculateHaversineDistanceKm(outletLat, outletLng, Number(latitude), Number(longitude));
    }

    const normalizedInputVillage = (village || "").trim().toLowerCase();
    const primaryVillage = (profile.village || "").toLowerCase();
    const serviceList = (profile.serviceVillages || []).map((v) => v.toLowerCase());

    const isVillageMatched =
      normalizedInputVillage === primaryVillage || serviceList.includes(normalizedInputVillage);

    const isDistanceEligible = distanceKm > 0 ? distanceKm <= maxRadiusKm : true;
    const isDeliveryAvailable = isVillageMatched || isDistanceEligible;

    res.status(200).json({
      success: true,
      eligible: isDeliveryAvailable,
      outletVillage: profile.village,
      serviceVillages: profile.serviceVillages,
      deliveryRadiusKm: maxRadiusKm,
      computedDistanceKm: distanceKm,
      allowSelfPickup: profile.allowSelfPickup,
      deliveryFee: profile.deliveryFee,
      freeDeliveryThreshold: profile.freeDeliveryThreshold,
      message: isDeliveryAvailable
        ? `Delivery available in ${village || "your area"} (approx. ${distanceKm} km from dairy).`
        : `Delivery is currently restricted to ${profile.village} and neighbouring villages within ${maxRadiusKm} km. You may select In-Store Counter Pickup.`,
    });
  } catch (error) {
    console.error("validateDeliveryEligibility error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Admin & Public: Generate or Download Scannable Store QR Code
 * Formats: dataurl (default JSON), png (binary stream/download), svg (vector)
 */
exports.getStoreQrCode = async (req, res) => {
  try {
    const adminId = req.admin?._id || req.admin?.id;
    const { slug } = req.params;
    let profile = null;

    if (adminId) {
      profile = await StoreProfileModel.findOne({ adminId });
    } else if (slug) {
      const clean = (slug || "").trim();
      profile = await StoreProfileModel.findOne({
        $or: [{ slug: clean.toLowerCase() }, { publicStoreId: clean.toUpperCase() }],
      });
    }

    if (!profile) {
      return res.status(404).json({ success: false, message: "Dairy outlet not found" });
    }

    if (!profile.publicStoreId && profile.adminId) {
      profile.publicStoreId = await generateUniquePublicStoreId(profile.adminId);
      await profile.save();
    }

    const { format = "dataurl", download = "false", origin } = req.query;
    let clientOrigin = origin;
    try {
      if (!clientOrigin) {
        if (req.get("origin")) {
          clientOrigin = req.get("origin");
        } else if (req.get("referer")) {
          clientOrigin = new URL(req.get("referer")).origin;
        }
      }
    } catch (_) {}

    const frontendBase = clientOrigin || process.env.FRONTEND_URL || "http://localhost:3000";
    const storeUrl = `${frontendBase}/store/${profile.slug}`;

    if (format === "png" || download === "true") {
      const buffer = await QRCode.toBuffer(storeUrl, {
        errorCorrectionLevel: "H",
        margin: 2,
        width: 600,
        color: {
          dark: "#0f172a",
          light: "#ffffff",
        },
      });

      res.setHeader("Content-Type", "image/png");
      if (download === "true") {
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="store-qr-${profile.publicStoreId || profile.slug}.png"`
        );
      }
      return res.send(buffer);
    }

    if (format === "svg") {
      const svgString = await QRCode.toString(storeUrl, {
        type: "svg",
        errorCorrectionLevel: "H",
        margin: 2,
        color: {
          dark: "#0f172a",
          light: "#ffffff",
        },
      });
      res.setHeader("Content-Type", "image/svg+xml");
      if (download === "true") {
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="store-qr-${profile.publicStoreId || profile.slug}.svg"`
        );
      }
      return res.send(svgString);
    }

    const qrCodeDataUrl = await QRCode.toDataURL(storeUrl, {
      errorCorrectionLevel: "H",
      margin: 2,
      width: 500,
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    });

    res.status(200).json({
      success: true,
      publicStoreId: profile.publicStoreId,
      slug: profile.slug,
      storeName: profile.storeName,
      storeUrl,
      qrCodeDataUrl,
    });
  } catch (error) {
    console.error("getStoreQrCode error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

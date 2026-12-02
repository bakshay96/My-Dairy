const mongoose = require("mongoose");
const { StoreProfileModel, StoreProductModel, StoreOrderModel } = require("../models");
const { emitStoreInventoryUpdated } = require("../../services/socketService");

const ALLOWED_CATEGORIES = [
  "dairy",
  "ghee_sweets",
  "cold_beverages",
  "farming",
  "veterinary",
  "dairy_equipment",
  "kirana",
];

// Helper: Emit real-time inventory sync event to both outlet storefront & admin room
async function syncInventoryRealtime(adminId, data = {}) {
  try {
    const profile = await StoreProfileModel.findOne({ adminId }).select("slug").lean();
    emitStoreInventoryUpdated(adminId, profile?.slug, data);
  } catch (e) {
    console.warn("[Socket] syncInventoryRealtime notice:", e.message);
  }
}

// Helper: Compute real-time Most Ordered Category & Top Selling Products from completed/active orders
async function computeMostOrderedStats(adminId) {
  try {
    const adminObjectId = mongoose.Types.ObjectId.isValid(adminId)
      ? new mongoose.Types.ObjectId(adminId)
      : adminId;

    const itemStats = await StoreOrderModel.aggregate([
      {
        $match: {
          adminId: adminObjectId,
          orderStatus: { $ne: "cancelled" },
        },
      },
      { $unwind: "$items" },
      {
        $group: {
          _id: {
            productId: "$items.productId",
            category: "$items.category",
          },
          totalQty: { $sum: "$items.quantity" },
          orderCount: { $sum: 1 },
        },
      },
    ]);

    const categorySales = {};
    const productSales = {};

    for (const row of itemStats) {
      const cat = row._id?.category;
      const pid = row._id?.productId ? String(row._id.productId) : null;
      if (cat) {
        categorySales[cat] = (categorySales[cat] || 0) + (row.totalQty || 0);
      }
      if (pid) {
        productSales[pid] = (productSales[pid] || 0) + (row.totalQty || 0);
      }
    }

    // Determine top category from orders, or fallback to product totalSoldCount
    let mostOrderedCategory = null;
    let maxCatSales = 0;
    for (const [cat, qty] of Object.entries(categorySales)) {
      if (qty > maxCatSales) {
        maxCatSales = qty;
        mostOrderedCategory = cat;
      }
    }

    if (!mostOrderedCategory) {
      const topProd = await StoreProductModel.findOne({ adminId })
        .sort({ totalSoldCount: -1, ratingCount: -1 })
        .select("category")
        .lean();
      mostOrderedCategory = topProd?.category || "dairy";
    }

    return {
      mostOrderedCategory,
      categorySales,
      productSales,
    };
  } catch (err) {
    console.warn("computeMostOrderedStats notice:", err.message);
    return {
      mostOrderedCategory: "dairy",
      categorySales: {},
      productSales: {},
    };
  }
}

/**
 * Admin: Get all inventory items with filtering (category, search, stock level, cold storage)
 */
exports.getAdminProducts = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    const { category, search, stockAlert, storageType, page = 1, limit = 100 } = req.query;

    const query = { adminId };

    if (category && ALLOWED_CATEGORIES.includes(category)) {
      query.category = category;
    }

    if (storageType && ["ambient", "chilled", "frozen"].includes(storageType)) {
      query.storageType = storageType;
    }

    if (stockAlert === "true") {
      query.$expr = { $lte: ["$stockQuantity", "$minStockAlert"] };
    }

    if (search && search.trim()) {
      const term = search.trim();
      query.$or = [
        { name: { $regex: term, $options: "i" } },
        { brand: { $regex: term, $options: "i" } },
        { sku: { $regex: term, $options: "i" } },
        { barcode: { $regex: term, $options: "i" } },
        { subCategory: { $regex: term, $options: "i" } },
        { supplierName: { $regex: term, $options: "i" } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [products, total, allCategoryDocs, lowStockCount, outOfStockCount, orderStats] = await Promise.all([
      StoreProductModel.find(query).sort({ updatedAt: -1 }).skip(skip).limit(Number(limit)).lean(),
      StoreProductModel.countDocuments(query),
      StoreProductModel.aggregate([
        { $match: { adminId: new mongoose.Types.ObjectId(adminId) } },
        { $group: { _id: "$category", count: { $sum: 1 } } },
      ]),
      StoreProductModel.countDocuments({ adminId, $expr: { $lte: ["$stockQuantity", "$minStockAlert"] } }),
      StoreProductModel.countDocuments({
        adminId,
        $or: [{ stockQuantity: { $lte: 0 } }, { isAvailable: false }],
      }),
      computeMostOrderedStats(adminId),
    ]);

    const categoryCounts = {};
    for (const cat of ALLOWED_CATEGORIES) categoryCounts[cat] = 0;
    let totalProducts = 0;
    for (const row of allCategoryDocs) {
      if (row._id) {
        categoryCounts[row._id] = row.count;
        totalProducts += row.count;
      }
    }

    // Enrich products with real-time order counts
    const enrichedProducts = products.map((p) => {
      const pid = String(p._id);
      const soldQty = orderStats.productSales[pid] ?? p.totalSoldCount ?? 0;
      return {
        ...p,
        orderedCount: soldQty,
      };
    });

    res.status(200).json({
      success: true,
      products: enrichedProducts,
      total,
      mostOrderedCategory: orderStats.mostOrderedCategory,
      categorySales: orderStats.categorySales,
      stats: {
        totalProducts,
        dairyCount: categoryCounts.dairy || 0,
        farmingCount: categoryCounts.farming || 0,
        kiranaCount: categoryCounts.kirana || 0,
        categoryCounts,
        lowStockCount,
        outOfStockCount,
      },
    });
  } catch (error) {
    console.error("getAdminProducts error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

function cleanUrlArray(arr) {
  if (!Array.isArray(arr)) return [];
  return [...new Set(arr.map((s) => (typeof s === "string" ? s.trim() : "")).filter(Boolean))];
}

function normalizeProductImages(images, imageGallery) {
  const gallery = imageGallery && typeof imageGallery === "object" ? imageGallery : {};
  const mainImages = cleanUrlArray(gallery.mainImages);
  const brandImages = cleanUrlArray(gallery.brandImages);
  const packagingImages = cleanUrlArray(gallery.packagingImages);
  const additionalImages = cleanUrlArray(gallery.additionalImages);
  const flatImages = cleanUrlArray(images);

  if (mainImages.length === 0 && flatImages.length > 0 && brandImages.length === 0 && packagingImages.length === 0 && additionalImages.length === 0) {
    mainImages.push(flatImages[0]);
    additionalImages.push(...flatImages.slice(1));
  }

  const mergedImages = cleanUrlArray([
    ...mainImages,
    ...brandImages,
    ...packagingImages,
    ...additionalImages,
    ...flatImages,
  ]);

  return {
    images: mergedImages,
    imageGallery: {
      mainImages,
      brandImages,
      packagingImages,
      additionalImages,
    },
  };
}

/**
 * Admin: Create Product in Inventory
 */
exports.createAdminProduct = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    const {
      name,
      category,
      subCategory,
      brand,
      sku,
      barcode,
      description,
      highlights,
      images,
      imageGallery,
      unit,
      packageSize,
      price,
      mrp,
      costPrice,
      minSellingPrice,
      stockQuantity,
      minStockAlert,
      storageType,
      storageTempRange,
      batchNumber,
      expiryDate,
      shelfLifeDays,
      hsnCode,
      gstRate,
      supplierName,
      isAvailable,
      isFeatured,
    } = req.body;

    if (!name || !category || price === undefined) {
      return res.status(400).json({ success: false, message: "Product name, category, and price are required." });
    }

    const baseSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "-")
      .replace(/-+/g, "-");
    const uniqueSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;

    const qtyNum = stockQuantity !== undefined ? Number(stockQuantity) : 0;
    const normalizedMedia = normalizeProductImages(images, imageGallery);

    const product = await StoreProductModel.create({
      adminId,
      name: name.trim(),
      slug: uniqueSlug,
      category,
      subCategory: subCategory || "General",
      brand: brand || "",
      sku: sku || `SKU-${Date.now().toString().slice(-6)}`,
      barcode: barcode || "",
      description: description || "",
      highlights: Array.isArray(highlights) ? highlights : [],
      images: normalizedMedia.images,
      imageGallery: normalizedMedia.imageGallery,
      unit: unit || "piece",
      packageSize: packageSize || "1 unit",
      price: Number(price),
      mrp: mrp ? Number(mrp) : Number(price),
      costPrice: costPrice ? Number(costPrice) : 0,
      minSellingPrice:
        minSellingPrice !== undefined && minSellingPrice !== null && !isNaN(minSellingPrice)
          ? Number(minSellingPrice)
          : 0,
      stockQuantity: qtyNum,
      minStockAlert: minStockAlert !== undefined ? Number(minStockAlert) : 5,
      storageType: storageType || (["dairy", "cold_beverages", "ghee_sweets"].includes(category) ? "chilled" : "ambient"),
      storageTempRange: storageTempRange || (category === "cold_beverages" ? "2°C to 4°C" : "Room Temp"),
      batchNumber: batchNumber || "",
      expiryDate: expiryDate || null,
      shelfLifeDays: shelfLifeDays ? Number(shelfLifeDays) : 0,
      hsnCode: hsnCode || "",
      gstRate: gstRate !== undefined && gstRate !== null ? Number(gstRate) : 5,
      supplierName: supplierName || "",
      isAvailable: isAvailable !== false && qtyNum > 0 ? true : isAvailable !== false,
      isFeatured: Boolean(isFeatured),
      lastRestockedAt: qtyNum > 0 ? new Date() : null,
    });

    await syncInventoryRealtime(adminId, { action: "created", product });

    res.status(201).json({ success: true, message: "Product created successfully", product });
  } catch (error) {
    console.error("createAdminProduct error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Admin: Update Product & Adjust Stock
 */
exports.updateAdminProduct = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    const { id } = req.params;

    const updateData = { ...req.body };
    delete updateData.adminId;

    if (updateData.expiryDate === "") {
      updateData.expiryDate = null;
    }

    if (updateData.imageGallery !== undefined || updateData.images !== undefined) {
      const normalizedMedia = normalizeProductImages(updateData.images, updateData.imageGallery);
      updateData.images = normalizedMedia.images;
      updateData.imageGallery = normalizedMedia.imageGallery;
    }

    const product = await StoreProductModel.findOneAndUpdate(
      { _id: id, adminId },
      { $set: updateData },
      { new: true }
    );

    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    await syncInventoryRealtime(adminId, { action: "updated", product });

    res.status(200).json({ success: true, message: "Product updated successfully", product });
  } catch (error) {
    console.error("updateAdminProduct error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Admin: Upload Multiple Categorized Product Images (Main, Brand, Packaging, Additional)
 * POST /api/store/admin/products/upload-images
 */
exports.uploadAdminProductImages = async (req, res) => {
  try {
    const files = Array.isArray(req.files) ? req.files : [];
    const imageCategory = req.body?.imageCategory || "mainImages";

    if (files.length === 0) {
      return res.status(400).json({ success: false, message: "Please select at least one image file to upload." });
    }

    const urls = [];
    for (const file of files) {
      let url = "";
      try {
        const { uploadToS3 } = require("../../services/s3.service");
        url = await uploadToS3(file.buffer, file.originalname, `store/products/${imageCategory}`);
      } catch (s3Err) {
        const mime = file.mimetype || "image/jpeg";
        url = `data:${mime};base64,${file.buffer.toString("base64")}`;
      }
      if (url) urls.push(url);
    }

    res.status(200).json({
      success: true,
      message: `Uploaded ${urls.length} image(s) under ${imageCategory}.`,
      imageCategory,
      count: urls.length,
      urls,
    });
  } catch (error) {
    console.error("uploadAdminProductImages error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Admin: Restock Product Stock Atomically & Update Batch / Expiry / Availability
 * PATCH /api/store/admin/products/:id/restock
 */
exports.restockAdminProduct = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    const { id } = req.params;
    const {
      addQuantity,
      batchNumber,
      expiryDate,
      costPrice,
      price,
      supplierName,
      markAvailable = true,
    } = req.body;

    const qtyToAdd = Number(addQuantity);
    if (!qtyToAdd || qtyToAdd <= 0 || isNaN(qtyToAdd)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid positive restock quantity.",
      });
    }

    const setFields = {
      lastRestockedAt: new Date(),
    };
    if (markAvailable) setFields.isAvailable = true;
    if (batchNumber !== undefined && String(batchNumber).trim() !== "") {
      setFields.batchNumber = String(batchNumber).trim();
    }
    if (expiryDate) setFields.expiryDate = new Date(expiryDate);
    if (costPrice !== undefined && costPrice !== "" && !isNaN(costPrice)) {
      setFields.costPrice = Number(costPrice);
    }
    if (price !== undefined && price !== "" && !isNaN(price)) {
      setFields.price = Number(price);
    }
    if (supplierName !== undefined && String(supplierName).trim() !== "") {
      setFields.supplierName = String(supplierName).trim();
    }

    const product = await StoreProductModel.findOneAndUpdate(
      { _id: id, adminId },
      {
        $inc: { stockQuantity: qtyToAdd },
        $set: setFields,
      },
      { new: true }
    );

    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    await syncInventoryRealtime(adminId, { action: "restocked", product });

    res.status(200).json({
      success: true,
      message: `Restocked +${qtyToAdd} ${product.unit} for ${product.name}. New stock: ${product.stockQuantity} ${product.unit}.`,
      product,
    });
  } catch (error) {
    console.error("restockAdminProduct error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Admin: Delete Product
 */
exports.deleteAdminProduct = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    const { id } = req.params;

    const product = await StoreProductModel.findOneAndDelete({ _id: id, adminId });
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    await syncInventoryRealtime(adminId, { action: "deleted", productId: id });

    res.status(200).json({ success: true, message: "Product deleted from inventory" });
  } catch (error) {
    console.error("deleteAdminProduct error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Public: Browse Products for a specific Outlet by Category
 * Includes Out-of-Stock items (sorted after in-stock items) so live Out-Of-Stock badges show seamlessly
 */
exports.getPublicProducts = async (req, res) => {
  try {
    const { slug } = req.params;
    const { category, search, sort = "featured" } = req.query;

    const cleanSlug = (slug || "").trim();
    const profile = await StoreProfileModel.findOne({
      $or: [{ slug: cleanSlug.toLowerCase() }, { publicStoreId: cleanSlug.toUpperCase() }],
    });
    if (!profile) {
      return res.status(404).json({ success: false, message: "Store outlet not found" });
    }

    const query = {
      adminId: profile.adminId,
    };

    if (category && ALLOWED_CATEGORIES.includes(category)) {
      query.category = category;
    }

    if (search && search.trim()) {
      const term = search.trim();
      query.$or = [
        { name: { $regex: term, $options: "i" } },
        { brand: { $regex: term, $options: "i" } },
        { subCategory: { $regex: term, $options: "i" } },
      ];
    }

    let sortObj = { isFeatured: -1, createdAt: -1 };
    if (sort === "price_asc") sortObj = { price: 1 };
    if (sort === "price_desc") sortObj = { price: -1 };
    if (sort === "rating") sortObj = { rating: -1 };

    const [productsRaw, orderStats] = await Promise.all([
      StoreProductModel.find(query).sort(sortObj).lean(),
      computeMostOrderedStats(profile.adminId),
    ]);

    // Sort in-stock & available items before out-of-stock items while preserving selected sort order
    const products = productsRaw
      .map((p) => ({
        ...p,
        orderedCount: orderStats.productSales[String(p._id)] ?? p.totalSoldCount ?? 0,
      }))
      .sort((a, b) => {
        const aInStock = a.isAvailable !== false && a.stockQuantity > 0 ? 1 : 0;
        const bInStock = b.isAvailable !== false && b.stockQuantity > 0 ? 1 : 0;
        return bInStock - aInStock;
      });

    res.status(200).json({
      success: true,
      count: products.length,
      category: category || "all",
      mostOrderedCategory: orderStats.mostOrderedCategory,
      products,
    });
  } catch (error) {
    console.error("getPublicProducts error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const express = require("express");
const storeRouter = express.Router();

const {
  // Outlet Profile
  getMyStoreProfile,
  updateMyStoreProfile,
  getPublicStoreBySlug,
  validateDeliveryEligibility,
  getStoreQrCode,

  // Products
  getAdminProducts,
  createAdminProduct,
  updateAdminProduct,
  restockAdminProduct,
  uploadAdminProductImages,
  deleteAdminProduct,
  getPublicProducts,

  // Orders & POS Counter
  placeCustomerOnlineOrder,
  verifyOnlineOrderPayment,
  createPosCounterSale,
  getFarmerMilkBalance,
  getAdminOrders,
  updateOrderStatus,
  trackPublicOrder,
  getStoreAnalytics,
  getAdminBills,
  recordBillPaymentIn,
  recordBillSalesReturn,
  getPartyKhataDirectory,
  getPartyLedger,
  getPrintableBillHtml,
  getPrintableBillPdf,
  cancelCustomerOrder,
  timeoutCustomerOrder,

  // Coupons
  getAdminCoupons,
  createAdminCoupon,
  updateAdminCoupon,
  deleteAdminCoupon,
  validateCouponCode,
  getPublicCoupons,

  // Customers
  registerCustomer,
  loginCustomer,
  getCustomerProfile,
  getCustomerOrders,
  updateCustomerProfile,
  uploadCustomerPhoto,
  deleteCustomerPhoto,
  changeCustomerPassword,
  resetCustomerPassword,

  // Master Admin
  getMasterStoreNetworkStats,
  toggleMasterOutletStatus,

  // Store Accounting: Expenses, Supplier Purchases, Estimates & Inventory Valuation
  getAdminExpenses,
  createAdminExpense,
  deleteAdminExpense,
  getAdminPurchases,
  createAdminPurchase,
  recordPurchasePaymentOut,
  getVendorKhataDirectory,
  getVendorLedger,
  getAdminEstimates,
  createAdminEstimate,
  convertEstimateToBill,
  getPrintableEstimateHtml,
  getInventoryValuationAnalytics,
} = require("../controllers");

const authMiddleware = require("../../middleware/authMiddleware");
const subscriptionGuard = require("../../middleware/subscriptionGuard");
const masterAuthMiddleware = require("../../middleware/masterAuthMiddleware");
const { upload } = require("../../middleware/upload.middleware.js");

// ─── PUBLIC STOREFRONT ENDPOINTS (For End Customers) ─────────────────────────
storeRouter.get("/public/outlet/:slug", getPublicStoreBySlug);
storeRouter.get("/public/outlet/:slug/qrcode", getStoreQrCode);
storeRouter.get("/public/outlet/:slug/products", getPublicProducts);
storeRouter.get("/public/outlet/:slug/coupons", getPublicCoupons);
storeRouter.post("/public/outlet/:slug/validate-delivery", validateDeliveryEligibility);
storeRouter.post("/public/outlet/:slug/order", placeCustomerOnlineOrder);
storeRouter.post("/public/order/verify-payment", verifyOnlineOrderPayment);
storeRouter.get("/public/order/track/:orderNumber", trackPublicOrder);
storeRouter.put("/public/order/:orderNumber/cancel", cancelCustomerOrder);
storeRouter.put("/public/order/:orderNumber/timeout", timeoutCustomerOrder);
storeRouter.post("/public/coupon/validate", validateCouponCode);
storeRouter.get("/public/bill/:orderNumber/print", getPrintableBillHtml);
storeRouter.get("/public/bill/:orderNumber/pdf", getPrintableBillPdf);
storeRouter.get("/public/bill/:orderNumber/download", getPrintableBillPdf);
storeRouter.get("/public/estimate/:estimateNumber/print", getPrintableEstimateHtml);

// ─── PUBLIC STORE CUSTOMER AUTH & PROFILE (Saved Addresses & Purchase History) ─
storeRouter.post("/public/customer/register", registerCustomer);
storeRouter.post("/public/customer/login", loginCustomer);
storeRouter.get("/public/customer/profile", getCustomerProfile);
storeRouter.put("/public/customer/profile", updateCustomerProfile);
storeRouter.post("/public/customer/photo", upload.single("photo"), uploadCustomerPhoto);
storeRouter.delete("/public/customer/photo", deleteCustomerPhoto);
storeRouter.put("/public/customer/change-password", changeCustomerPassword);
storeRouter.post("/public/customer/reset-password", resetCustomerPassword);
storeRouter.get("/public/customer/orders", getCustomerOrders);

// ─── PROTECTED DAIRY ADMIN STORE ENDPOINTS (Requires Active SaaS Plan) ────────
storeRouter.get("/admin/profile", authMiddleware, subscriptionGuard, getMyStoreProfile);
storeRouter.get("/admin/qrcode", authMiddleware, subscriptionGuard, getStoreQrCode);
storeRouter.put("/admin/profile", authMiddleware, subscriptionGuard, updateMyStoreProfile);

storeRouter.get("/admin/products", authMiddleware, subscriptionGuard, getAdminProducts);
storeRouter.post(
  "/admin/products/upload-images",
  authMiddleware,
  subscriptionGuard,
  upload.array("images", 12),
  uploadAdminProductImages
);
storeRouter.post("/admin/products", authMiddleware, subscriptionGuard, createAdminProduct);
storeRouter.put("/admin/products/:id", authMiddleware, subscriptionGuard, updateAdminProduct);
storeRouter.patch("/admin/products/:id/restock", authMiddleware, subscriptionGuard, restockAdminProduct);
storeRouter.delete("/admin/products/:id", authMiddleware, subscriptionGuard, deleteAdminProduct);

storeRouter.post("/admin/pos-sale", authMiddleware, subscriptionGuard, createPosCounterSale);
storeRouter.get("/admin/farmer-milk-balance", authMiddleware, subscriptionGuard, getFarmerMilkBalance);
storeRouter.get("/admin/orders", authMiddleware, subscriptionGuard, getAdminOrders);
storeRouter.patch("/admin/orders/:id/status", authMiddleware, subscriptionGuard, updateOrderStatus);
storeRouter.get("/admin/analytics", authMiddleware, subscriptionGuard, getStoreAnalytics);
storeRouter.get("/admin/analytics/valuation", authMiddleware, subscriptionGuard, getInventoryValuationAnalytics);
storeRouter.get("/admin/bills", authMiddleware, subscriptionGuard, getAdminBills);
storeRouter.get("/admin/bills/parties", authMiddleware, subscriptionGuard, getPartyKhataDirectory);
storeRouter.get("/admin/bills/party-ledger", authMiddleware, subscriptionGuard, getPartyLedger);
storeRouter.post("/admin/bills/:orderNumber/payment-in", authMiddleware, subscriptionGuard, recordBillPaymentIn);
storeRouter.post("/admin/bills/:orderNumber/sales-return", authMiddleware, subscriptionGuard, recordBillSalesReturn);

// ─── EXPENSE BOOK, SUPPLIER PURCHASES & ESTIMATES (MILKIFY ACCOUNTING) ───────
storeRouter.get("/admin/expenses", authMiddleware, subscriptionGuard, getAdminExpenses);
storeRouter.post("/admin/expenses", authMiddleware, subscriptionGuard, createAdminExpense);
storeRouter.delete("/admin/expenses/:id", authMiddleware, subscriptionGuard, deleteAdminExpense);

storeRouter.get("/admin/purchases", authMiddleware, subscriptionGuard, getAdminPurchases);
storeRouter.post("/admin/purchases", authMiddleware, subscriptionGuard, createAdminPurchase);
storeRouter.get("/admin/purchases/vendors", authMiddleware, subscriptionGuard, getVendorKhataDirectory);
storeRouter.get("/admin/purchases/vendor-ledger", authMiddleware, subscriptionGuard, getVendorLedger);
storeRouter.post("/admin/purchases/:purchaseNumber/payment-out", authMiddleware, subscriptionGuard, recordPurchasePaymentOut);

storeRouter.get("/admin/estimates", authMiddleware, subscriptionGuard, getAdminEstimates);
storeRouter.post("/admin/estimates", authMiddleware, subscriptionGuard, createAdminEstimate);
storeRouter.post("/admin/estimates/:id/convert-to-bill", authMiddleware, subscriptionGuard, convertEstimateToBill);

storeRouter.get("/admin/coupons", authMiddleware, subscriptionGuard, getAdminCoupons);
storeRouter.post("/admin/coupons", authMiddleware, subscriptionGuard, createAdminCoupon);
storeRouter.patch("/admin/coupons/:id", authMiddleware, subscriptionGuard, updateAdminCoupon);
storeRouter.delete("/admin/coupons/:id", authMiddleware, subscriptionGuard, deleteAdminCoupon);

// ─── PROTECTED MASTER ADMIN ENDPOINTS (Central Franchise Control) ─────────────
storeRouter.get("/master/network-stats", masterAuthMiddleware, getMasterStoreNetworkStats);
storeRouter.patch("/master/outlets/:outletId/toggle", masterAuthMiddleware, toggleMasterOutletStatus);

module.exports = { storeRouter };

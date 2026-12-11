/**
 * socketService.js
 * Centralizes all Socket.io emit calls so controllers stay clean.
 *
 * Room convention:
 *   admin:{adminId}   — standard admin dashboard users
 *   master:{masterId} — master admin sessions (future chat)
 *
 * Usage:
 *   const { emitMilkAdded, emitNewAdvertisement } = require('../services/socketService');
 */

let _io = null;
const _ragSyncTimers = new Map();

function scheduleStoreRagSync(adminId) {
  if (!adminId) return;
  const key = adminId.toString();
  if (_ragSyncTimers.has(key)) clearTimeout(_ragSyncTimers.get(key));
  const timer = setTimeout(() => {
    _ragSyncTimers.delete(key);
    try {
      const { syncStorefrontCatalogRagChunk } = require("../RAG/ragEngine");
      syncStorefrontCatalogRagChunk(adminId).catch(() => {});
    } catch {}
  }, 2000);
  _ragSyncTimers.set(key, timer);
}

/** Called once from app.js after socket.io is initialized */
function initSocketService(io) {
  _io = io;
}

function getIo() {
  if (!_io) {
    console.warn("[Socket] socketService not initialized — call initSocketService(io) first");
    return null;
  }
  return _io;
}

// ─── Emit Helpers ─────────────────────────────────────────────────────────────

/** Emit when a new milk entry is created. */
function emitMilkAdded(farmerId, milkData) {
  const io = getIo();
  if (!io) return;
  io.to(`admin:${milkData.adminId}`).emit("milk_entry_added", {
    farmerId: farmerId.toString(),
    milk: milkData,
    timestamp: new Date().toISOString(),
  });
}

/** Emit when a farmer profile is updated. */
function emitFarmerUpdated(adminId, farmerData) {
  const io = getIo();
  if (!io) return;
  io.to(`admin:${adminId}`).emit("farmer_updated", {
    farmer: farmerData,
    timestamp: new Date().toISOString(),
  });
}

/** Emit when a Razorpay payment is captured/verified. */
function emitPaymentCaptured(adminId, paymentData) {
  const io = getIo();
  if (!io) return;
  io.to(`admin:${adminId}`).emit("payment_captured", {
    payment: paymentData,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Emit a new/updated advertisement to the relevant admin rooms.
 *
 * @param {Object} ad          - The advertisement document (lean)
 * @param {'new'|'updated'|'removed'} action
 *
 * If targetAdmins is empty → broadcast to ALL connected admins via 'ads' room.
 * If targetAdmins has IDs  → emit only to those specific admin rooms.
 *
 * This is also the foundation for the future admin↔master chat system:
 * replace event name 'advertisement_push' with 'chat_message' using the same room logic.
 */
function emitNewAdvertisement(ad, action = "new") {
  const io = getIo();
  if (!io) return;

  const payload = {
    action,           // "new" | "updated" | "removed"
    advertisement: ad,
    timestamp: new Date().toISOString(),
  };

  const targets = ad.targetAdmins || [];

  if (targets.length === 0) {
    // Broadcast to all admins subscribed to the 'ads' room
    io.to("ads").emit("advertisement_push", payload);
  } else {
    // Targeted: emit only to the specific admin rooms
    targets.forEach((adminId) => {
      io.to(`admin:${adminId.toString()}`).emit("advertisement_push", payload);
    });
  }
}

/** Emit when an admin dismisses an ad (useful for future read-receipts / chat) */
function emitAdDismissed(adminId, adId) {
  const io = getIo();
  if (!io) return;
  io.to(`admin:${adminId}`).emit("advertisement_dismissed", { adId });
}

/** Emit real-time notification to store admin when new online order is placed */
function emitStoreOrderCreated(adminId, orderData) {
  const io = getIo();
  if (!io) return;
  io.to(`admin:${adminId}`).emit("store:new_order", {
    order: orderData,
    timestamp: new Date().toISOString(),
  });
}

/** Emit real-time update when an order status changes */
function emitStoreOrderStatusUpdated(adminId, orderNumber, newStatus) {
  const io = getIo();
  if (!io) return;
  const payload = {
    orderNumber,
    newStatus,
    timestamp: new Date().toISOString(),
  };
  if (adminId) io.to(`admin:${adminId}`).emit("store:order_status_updated", payload);
  io.emit("store:order_status_updated", payload);
}

/** Emit real-time inventory updates to public store and admin */
function emitStoreInventoryUpdated(adminId, slug, data = {}) {
  scheduleStoreRagSync(adminId);
  const io = getIo();
  if (!io) return;
  const payload = { ...data, timestamp: new Date().toISOString() };
  if (slug) io.to(`outlet:${slug.toLowerCase()}`).emit("store:inventory_updated", payload);
  if (adminId) io.to(`admin:${adminId.toString()}`).emit("store:inventory_updated", payload);
}

/** Emit real-time coupon updates to public store and admin */
function emitStoreCouponsUpdated(adminId, slug, data = {}) {
  const io = getIo();
  if (!io) return;
  const payload = { ...data, timestamp: new Date().toISOString() };
  if (slug) io.to(`outlet:${slug.toLowerCase()}`).emit("store:coupon_updated", payload);
  if (adminId) io.to(`admin:${adminId.toString()}`).emit("store:coupon_updated", payload);
}

/** Emit real-time profile / settings updates to public store and admin */
function emitStoreProfileUpdated(adminId, slug, data = {}) {
  scheduleStoreRagSync(adminId);
  const io = getIo();
  if (!io) return;
  const payload = { ...data, timestamp: new Date().toISOString() };
  if (slug) io.to(`outlet:${slug.toLowerCase()}`).emit("store:profile_updated", payload);
  if (adminId) io.to(`admin:${adminId.toString()}`).emit("store:profile_updated", payload);
}

module.exports = {
  initSocketService,
  getIo,
  emitMilkAdded,
  emitFarmerUpdated,
  emitPaymentCaptured,
  emitNewAdvertisement,
  emitAdDismissed,
  emitStoreOrderCreated,
  emitStoreOrderStatusUpdated,
  emitStoreInventoryUpdated,
  emitStoreCouponsUpdated,
  emitStoreProfileUpdated,
};

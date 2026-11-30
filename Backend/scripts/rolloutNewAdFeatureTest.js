/**
 * rolloutNewAdFeatureTest.js
 * Rolls out a live testing advertisement showcasing the new timed expiry,
 * countdown timers, and re-triggerable alerts.
 */

require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });
const mongoose = require("mongoose");
const { MasterAdminModel } = require("../src/MasterAdmin/masterAdmin.model");
const { AdvertisementModel } = require("../src/MasterAdmin/advertisement.model");

async function rolloutNewAd() {
  const mongoUrl = process.env.mongo_url || process.env.MONGO_URL || process.env.MONGODB_URI;
  if (!mongoUrl) {
    console.error("MongoDB connection URL missing from .env");
    process.exit(1);
  }

  await mongoose.connect(mongoUrl.trim());
  console.log("Connected to MongoDB for live advertisement rollout...");

  let master = await MasterAdminModel.findOne({ isActive: true });
  if (!master) {
    master = await MasterAdminModel.findOne();
  }

  if (!master) {
    console.error("No master admin found.");
    process.exit(1);
  }

  const title = "🚀 Live Update: Timed Broadcasts & Auto-Expiry Hub";
  const message =
    "We have upgraded the Announcements Hub! Master Admins can now schedule future rollouts, configure exact time limit spans (hours, days, or custom date/time), view live countdown timers, and re-trigger archived/expired broadcasts directly with internal platform routes.";

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 72 * 60 * 60 * 1000); // 72 hours (3 days)

  // Remove duplicate test if already exists or update it
  await AdvertisementModel.deleteMany({ title });

  const ad = await AdvertisementModel.create({
    createdBy: master._id,
    title,
    message,
    type: "update",
    targetAdmins: [], // Broadcast to all
    visibleFrom: now,
    expiresAt,
    visibleDurationHours: 72,
    priority: 10,
    ctaLabel: "Open Billing Hub",
    ctaUrl: "/dashboard/billing",
    isActive: true,
  });

  console.log("Successfully created live test advertisement:");
  console.log({
    id: ad._id,
    title: ad.title,
    expiresAt: ad.expiresAt,
    visibleDurationHours: ad.visibleDurationHours,
    isActive: ad.isActive,
  });

  await mongoose.disconnect();
  console.log("Disconnected from MongoDB.");
  process.exit(0);
}

rolloutNewAd().catch((err) => {
  console.error("Error rolling out test advertisement:", err);
  process.exit(1);
});

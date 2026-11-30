"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  Megaphone, Plus, Trash2, Edit2, X, Loader2, Send,
  Info, CheckCircle2, AlertTriangle, Gift, Zap,
  Users, Globe, Clock, Eye, ToggleLeft, ToggleRight,
  CalendarDays, ChevronDown, ChevronUp, RefreshCw,
  ExternalLink, Copy, Search,
  ArrowRight, Hourglass,
} from "lucide-react";

// ── Type configs ──────────────────────────────────────────────────────────────
const AD_TYPES = [
  { value: "info",    label: "Info",    Icon: Info,          bg: "bg-blue-50 dark:bg-blue-950/40",    border: "border-blue-200 dark:border-blue-800",    badge: "bg-blue-600",    text: "text-blue-700 dark:text-blue-300",    activeBorder: "border-blue-500", glow: "shadow-blue-500/10" },
  { value: "success", label: "Success", Icon: CheckCircle2,  bg: "bg-emerald-50 dark:bg-emerald-950/40", border: "border-emerald-200 dark:border-emerald-800", badge: "bg-emerald-600", text: "text-emerald-700 dark:text-emerald-300", activeBorder: "border-emerald-500", glow: "shadow-emerald-500/10" },
  { value: "warning", label: "Warning", Icon: AlertTriangle, bg: "bg-amber-50 dark:bg-amber-950/40",   border: "border-amber-200 dark:border-amber-800",   badge: "bg-amber-500",   text: "text-amber-700 dark:text-amber-300",   activeBorder: "border-amber-500", glow: "shadow-amber-500/10" },
  { value: "promo",   label: "Promo",   Icon: Gift,          bg: "bg-purple-50 dark:bg-purple-950/40", border: "border-purple-200 dark:border-purple-800", badge: "bg-purple-600", text: "text-purple-700 dark:text-purple-300", activeBorder: "border-purple-500", glow: "shadow-purple-500/10" },
  { value: "update",  label: "Update",  Icon: Zap,           bg: "bg-cyan-50 dark:bg-cyan-950/40",    border: "border-cyan-200 dark:border-cyan-800",    badge: "bg-cyan-600",    text: "text-cyan-700 dark:text-cyan-300",    activeBorder: "border-cyan-500", glow: "shadow-cyan-500/10" },
];
const typeCfg = (type) => AD_TYPES.find((t) => t.value === type) || AD_TYPES[0];

// Expiry Presets
const DURATION_PRESETS = [
  { label: "1 Hour",   hours: 1 },
  { label: "6 Hours",  hours: 6 },
  { label: "12 Hours", hours: 12 },
  { label: "24 Hours (1 Day)", hours: 24 },
  { label: "3 Days",   hours: 72 },
  { label: "7 Days (1 Wk)", hours: 168 },
  { label: "14 Days",  hours: 336 },
  { label: "30 Days (1 Mo)", hours: 720 },
];

const BLANK = {
  title: "",
  message: "",
  type: "info",
  targetAdmins: [],
  visibleDurationHours: 24,
  expiresAt: "",
  visibleFrom: "",
  scheduleMode: "now", // "now" | "future"
  expiryMode: "preset", // "preset" | "custom"
  priority: 0,
  ctaLabel: "",
  ctaUrl: "",
  isActive: true,
};

// ── Time remaining formatter ──────────────────────────────────────────────────
function formatTimeRemaining(expiresAt, visibleFrom) {
  if (!expiresAt) return null;
  const now = new Date();
  const exp = new Date(expiresAt);
  const start = visibleFrom ? new Date(visibleFrom) : null;

  if (start && start > now) {
    const diffMs = start - now;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays > 0) return `Starts in ${diffDays}d ${diffHours % 24}h`;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    return `Starts in ${diffHours}h ${diffMins % 60}m`;
  }

  const diffMs = exp - now;
  if (diffMs <= 0) {
    const passedMs = Math.abs(diffMs);
    const passedHours = Math.floor(passedMs / (1000 * 60 * 60));
    const passedDays = Math.floor(passedHours / 24);
    if (passedDays > 0) return `Expired ${passedDays}d ago`;
    if (passedHours > 0) return `Expired ${passedHours}h ago`;
    const passedMins = Math.floor(passedMs / (1000 * 60));
    return `Expired ${passedMins}m ago`;
  }

  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);
  const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  if (days > 0) return `${days}d ${hours % 24}h remaining`;
  if (hours > 0) return `${hours}h ${mins}m remaining`;
  return `${mins}m remaining`;
}

// ── Time Progress percentage helper (0 to 100%) ───────────────────────────────
function calculateTimeProgress(visibleFrom, expiresAt) {
  if (!visibleFrom || !expiresAt) return 0;
  const start = new Date(visibleFrom).getTime();
  const end = new Date(expiresAt).getTime();
  const now = Date.now();
  if (now <= start) return 0;
  if (now >= end) return 100;
  const total = end - start;
  if (total <= 0) return 100;
  return Math.min(100, Math.max(0, Math.round(((now - start) / total) * 100)));
}

export default function AdvertisementsPage() {
  const [ads, setAds] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [retriggering, setRetriggering] = useState(null);
  const [quickRetriggerAd, setQuickRetriggerAd] = useState(null);
  const [retriggerDuration, setRetriggerDuration] = useState(24);
  const [retriggerCustomDate, setRetriggerCustomDate] = useState("");
  const [retriggerResetDismissals, setRetriggerResetDismissals] = useState(true);

  // Filters & Tabs
  const [activeTab, setActiveTab] = useState("all"); // "all" | "live" | "scheduled" | "expired" | "paused"
  const [selectedType, setSelectedType] = useState("all"); // "all" | "info" | "success" | ...
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("priority"); // "priority" | "expiry" | "newest"
  const [expanded, setExpanded] = useState(null);
  const [adminSearch, setAdminSearch] = useState("");

  // Live timer tick every 30s to update countdowns smoothly
  const [currentTime, setCurrentTime] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const fetchAll = useCallback(async () => {
    try {
      const [adsRes, adminsRes] = await Promise.all([
        api.get("/master/advertisements"),
        api.get("/master/admins"),
      ]);
      setAds(adsRes.data?.data?.advertisements || adsRes.data?.advertisements || []);
      setAdmins(adminsRes.data?.data?.admins || adminsRes.data?.admins || []);
    } catch {
      toast.error("Failed to load advertisements");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // Derived categorized lists
  const now = useMemo(() => new Date(currentTime), [currentTime]);

  const categorizedAds = useMemo(() => {
    return ads.map((ad) => {
      const expDate = new Date(ad.expiresAt);
      const fromDate = new Date(ad.visibleFrom || ad.createdAt);
      const isExpired = expDate <= now;
      const isScheduled = fromDate > now;
      let status = "live";
      if (!ad.isActive) {
        status = isExpired ? "expired" : "paused";
      } else if (isExpired) {
        status = "expired";
      } else if (isScheduled) {
        status = "scheduled";
      }

      return {
        ...ad,
        isExpired,
        isScheduled,
        status,
        remainingText: formatTimeRemaining(ad.expiresAt, ad.visibleFrom),
        progress: calculateTimeProgress(ad.visibleFrom || ad.createdAt, ad.expiresAt),
      };
    });
  }, [ads, now]);

  // Live ads sorted for top showcase
  const topActiveAds = useMemo(() => {
    return categorizedAds
      .filter((a) => a.status === "live")
      .sort((a, b) => (b.priority || 0) - (a.priority || 0) || new Date(a.expiresAt) - new Date(b.expiresAt));
  }, [categorizedAds]);

  // Filtered & Sorted list
  const filteredAds = useMemo(() => {
    return categorizedAds
      .filter((a) => {
        // Tab filter
        if (activeTab === "live" && a.status !== "live") return false;
        if (activeTab === "scheduled" && a.status !== "scheduled") return false;
        if (activeTab === "expired" && a.status !== "expired") return false;
        if (activeTab === "paused" && a.status !== "paused") return false;

        // Type filter
        if (selectedType !== "all" && a.type !== selectedType) return false;

        // Search text
        if (search.trim()) {
          const q = search.toLowerCase();
          const titleMatch = (a.title || "").toLowerCase().includes(q);
          const msgMatch = (a.message || "").toLowerCase().includes(q);
          const adminMatch = (a.targetAdmins || []).some(
            (adm) => (adm.name || "").toLowerCase().includes(q) || (adm.shopName || "").toLowerCase().includes(q)
          );
          if (!titleMatch && !msgMatch && !adminMatch) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "priority") {
          return (b.priority || 0) - (a.priority || 0) || new Date(b.createdAt) - new Date(a.createdAt);
        }
        if (sortBy === "expiry") {
          return new Date(a.expiresAt) - new Date(b.expiresAt);
        }
        if (sortBy === "newest") {
          return new Date(b.createdAt) - new Date(a.createdAt);
        }
        return 0;
      });
  }, [categorizedAds, activeTab, selectedType, search, sortBy]);

  // Open Create Modal
  const openCreate = () => {
    setEditing(null);
    setForm(BLANK);
    setShowForm(true);
  };

  // Open Edit Modal
  const openEdit = (ad) => {
    setEditing(ad._id);
    const expDate = ad.expiresAt ? new Date(ad.expiresAt).toISOString().slice(0, 16) : "";
    const fromDate = ad.visibleFrom ? new Date(ad.visibleFrom).toISOString().slice(0, 16) : "";

    const isFuture = ad.visibleFrom && new Date(ad.visibleFrom) > new Date();

    setForm({
      title: ad.title || "",
      message: ad.message || "",
      type: ad.type || "info",
      targetAdmins: (ad.targetAdmins || []).map((a) => a._id || a),
      visibleDurationHours: ad.visibleDurationHours || 24,
      expiresAt: expDate,
      visibleFrom: fromDate,
      scheduleMode: isFuture ? "future" : "now",
      expiryMode: expDate ? "custom" : "preset",
      priority: ad.priority || 0,
      ctaLabel: ad.ctaLabel || "",
      ctaUrl: ad.ctaUrl || "",
      isActive: ad.isActive ?? true,
    });
    setShowForm(true);
  };

  // Quick Duplicate
  const handleDuplicate = (ad) => {
    setEditing(null);
    setForm({
      title: `${ad.title} (Copy)`,
      message: ad.message,
      type: ad.type,
      targetAdmins: (ad.targetAdmins || []).map((a) => a._id || a),
      visibleDurationHours: ad.visibleDurationHours || 24,
      expiresAt: "",
      visibleFrom: "",
      expiryMode: "preset",
      priority: ad.priority || 0,
      ctaLabel: ad.ctaLabel || "",
      ctaUrl: ad.ctaUrl || "",
      isActive: true,
    });
    setShowForm(true);
    toast.info("Copied alert into new broadcast draft");
  };

  // Handle Form Submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let ctaUrl = form.ctaUrl.trim();
      if (ctaUrl && !ctaUrl.startsWith("http://") && !ctaUrl.startsWith("https://") && !ctaUrl.startsWith("/")) {
        ctaUrl = `/${ctaUrl}`;
      }

      const payload = {
        title: form.title.trim(),
        message: form.message.trim(),
        type: form.type,
        targetAdmins: form.targetAdmins,
        priority: Number(form.priority) || 0,
        ctaLabel: form.ctaLabel.trim(),
        ctaUrl,
        isActive: form.isActive,
      };

      if (form.visibleFrom) {
        payload.visibleFrom = new Date(form.visibleFrom).toISOString();
      }

      if (form.expiryMode === "custom" && form.expiresAt) {
        payload.expiresAt = new Date(form.expiresAt).toISOString();
      } else {
        payload.visibleDurationHours = Number(form.visibleDurationHours) || 24;
      }

      if (editing) {
        await api.patch(`/master/advertisements/${editing}`, payload);
        toast.success("Advertisement updated!");
      } else {
        await api.post("/master/advertisements", payload);
        toast.success("Advertisement broadcasted live!");
      }
      setShowForm(false);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Operation failed");
    } finally {
      setSaving(false);
    }
  };

  // Quick Retrigger (Re-activate older/expired ad)
  const handleRetriggerSubmit = async () => {
    if (!quickRetriggerAd) return;
    setRetriggering(quickRetriggerAd._id);
    try {
      const payload = {
        resetDismissals: retriggerResetDismissals,
      };

      if (retriggerCustomDate) {
        payload.expiresAt = new Date(retriggerCustomDate).toISOString();
      } else {
        payload.visibleDurationHours = Number(retriggerDuration) || 24;
      }

      await api.post(`/master/advertisements/${quickRetriggerAd._id}/retrigger`, payload);
      toast.success("⚡ Advertisement re-triggered & active!");
      setQuickRetriggerAd(null);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Retrigger failed");
    } finally {
      setRetriggering(null);
    }
  };

  // Launch a scheduled ad immediately
  const handleLaunchNow = async (ad) => {
    try {
      await api.post(`/master/advertisements/${ad._id}/launch-now`);
      toast.success("🚀 Scheduled broadcast launched live now!");
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to launch broadcast");
    }
  };

  // Toggle active / paused
  const toggleActive = async (ad) => {
    try {
      await api.patch(`/master/advertisements/${ad._id}`, { isActive: !ad.isActive });
      toast.success(ad.isActive ? "Alert paused" : "Alert resumed");
      fetchAll();
    } catch {
      toast.error("Failed to update status");
    }
  };

  // Delete Ad
  const handleDelete = async (id) => {
    setDeleting(id);
    try {
      await api.delete(`/master/advertisements/${id}`);
      toast.success("Advertisement deleted");
      fetchAll();
    } catch {
      toast.error("Delete failed");
    } finally {
      setDeleting(null);
    }
  };

  // Target admin toggler
  const toggleTarget = (id) =>
    setForm((f) => ({
      ...f,
      targetAdmins: f.targetAdmins.includes(id)
        ? f.targetAdmins.filter((x) => x !== id)
        : [...f.targetAdmins, id],
    }));

  // Counts
  const counts = useMemo(() => {
    const live = categorizedAds.filter((a) => a.status === "live").length;
    const scheduled = categorizedAds.filter((a) => a.status === "scheduled").length;
    const expired = categorizedAds.filter((a) => a.status === "expired").length;
    const paused = categorizedAds.filter((a) => a.status === "paused").length;
    return { all: categorizedAds.length, live, scheduled, expired, paused };
  }, [categorizedAds]);

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-80 gap-3">
        <Loader2 className="h-10 w-10 animate-spin text-purple-600" />
        <p className="text-sm font-bold text-slate-500">Loading Advertisements & Alerts Hub...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* ── Top Header Banner ──────────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 border border-purple-900/30 p-6 sm:p-8 text-white shadow-xl shadow-purple-950/20">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 h-64 w-64 rounded-full bg-purple-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-10 h-48 w-48 rounded-full bg-blue-500/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/30 inline-flex items-center gap-1.5 shadow-xs">
                <Megaphone className="h-3.5 w-3.5" /> Broadcast Center
              </span>
              {counts.live > 0 && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 inline-flex items-center gap-1.5 animate-pulse">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  {counts.live} Active Now
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Advertisements & System Alerts
            </h1>
            <p className="text-slate-300 text-sm max-w-2xl mt-1 leading-relaxed">
              Publish targeted announcements, time-limited promos, maintenance notices, and critical updates directly to active dairy admin consoles with automated expiration and re-triggering.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => {
                fetchAll();
                toast.success("Refreshed alert statuses");
              }}
              title="Refresh alerts"
              className="h-11 w-11 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/10 flex items-center justify-center text-white transition-all hover:scale-105 active:scale-95"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <button
              onClick={openCreate}
              className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black px-5 h-11 rounded-2xl shadow-lg shadow-purple-600/30 transition-all hover:scale-[1.02] active:scale-98 text-sm"
            >
              <Plus className="h-4 w-4 stroke-[3]" /> New Broadcast
            </button>
          </div>
        </div>

        {/* ── Metric Strip ─────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-white/10">
          <div className="bg-white/5 backdrop-blur-xs rounded-2xl p-3 border border-white/5">
            <div className="flex items-center gap-2 text-slate-300 text-xs font-semibold">
              <Megaphone className="h-3.5 w-3.5 text-purple-400" /> Total Broadcasts
            </div>
            <p className="text-2xl font-black text-white mt-1">{counts.all}</p>
          </div>

          <div className="bg-white/5 backdrop-blur-xs rounded-2xl p-3 border border-emerald-500/20">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" /> Live & Running
            </div>
            <p className="text-2xl font-black text-emerald-400 mt-1">{counts.live}</p>
          </div>

          <div className="bg-white/5 backdrop-blur-xs rounded-2xl p-3 border border-amber-500/20">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-semibold">
              <Hourglass className="h-3.5 w-3.5 text-amber-400" /> Scheduled / Paused
            </div>
            <p className="text-2xl font-black text-amber-300 mt-1">{counts.scheduled + counts.paused}</p>
          </div>

          <div className="bg-white/5 backdrop-blur-xs rounded-2xl p-3 border border-white/5">
            <div className="flex items-center gap-2 text-slate-300 text-xs font-semibold">
              <Clock className="h-3.5 w-3.5 text-slate-400" /> Expired (Can Retrigger)
            </div>
            <p className="text-2xl font-black text-slate-400 mt-1">{counts.expired}</p>
          </div>
        </div>
      </div>

      {/* ── TOP ACTIVE SPOTLIGHT CAROUSEL ──────────────────────────────────── */}
      {topActiveAds.length > 0 && (
        <div className="bg-gradient-to-r from-emerald-500/10 via-purple-500/10 to-blue-500/10 dark:from-emerald-950/30 dark:via-purple-950/30 dark:to-blue-950/30 border border-emerald-500/30 dark:border-emerald-800/40 rounded-3xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
              </span>
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                🌟 Active Live Broadcasts On Dairy Consoles ({topActiveAds.length})
              </h2>
            </div>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 hidden sm:inline">
              Sorted by Priority & Expiration
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {topActiveAds.map((ad) => {
              const cfg = typeCfg(ad.type);
              const targetCount = (ad.targetAdmins || []).length;
              return (
                <div
                  key={ad._id}
                  className={`rounded-2xl border ${cfg.border} bg-white dark:bg-slate-900 p-4 shadow-sm relative flex flex-col justify-between hover:shadow-md transition-all group`}
                >
                  <div>
                    {/* Top Status & Type */}
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full text-white ${cfg.badge} flex items-center gap-1`}>
                          <cfg.Icon className="h-3 w-3" /> {ad.type}
                        </span>
                        {ad.priority > 0 && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                            P{ad.priority}
                          </span>
                        )}
                      </div>

                      <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                        <Clock className="h-3 w-3" />
                        {ad.remainingText}
                      </span>
                    </div>

                    <h3 className="font-extrabold text-slate-900 dark:text-white text-sm line-clamp-1 mb-1">
                      {ad.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                      {ad.message}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                    {/* Progress bar */}
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden mb-2.5">
                      <div
                        className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${ad.progress}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="flex items-center gap-1 font-semibold">
                        {targetCount > 0 ? (
                          <>
                            <Users className="h-3 w-3 text-purple-500" />
                            {targetCount} Admin(s)
                          </>
                        ) : (
                          <>
                            <Globe className="h-3 w-3 text-blue-500" />
                            All Dairy Admins
                          </>
                        )}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEdit(ad)}
                          className="px-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-purple-600 dark:text-purple-400 font-bold text-xs transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => toggleActive(ad)}
                          className="px-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-amber-600 dark:text-amber-400 font-bold text-xs transition-colors"
                        >
                          Pause
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Category Tabs, Search & Filters Bar ────────────────────────────── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-xs space-y-4">
        {/* Row 1: Status Tabs */}
        <div className="flex items-center justify-between gap-3 flex-wrap border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {[
              { id: "all", label: "All Broadcasts", count: counts.all },
              { id: "live", label: "🟢 Live Now", count: counts.live },
              { id: "scheduled", label: "🕒 Scheduled", count: counts.scheduled },
              { id: "expired", label: "🔴 Expired", count: counts.expired },
              { id: "paused", label: "⏸️ Paused", count: counts.paused },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shrink-0 ${
                  activeTab === tab.id
                    ? "bg-purple-600 text-white shadow-sm shadow-purple-600/20"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                    activeTab === tab.id ? "bg-white/20 text-white" : "bg-black/10 dark:bg-white/10"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Sort Selector */}
          <div className="flex items-center gap-1 text-xs">
            <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold rounded-xl px-2.5 py-1.5 border-none focus:outline-none cursor-pointer text-xs"
            >
              <option value="priority">Priority (High to Low)</option>
              <option value="expiry">Expiring Soonest</option>
              <option value="newest">Newest First</option>
            </select>
          </div>
        </div>

        {/* Row 2: Type Pills + Search Input */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Type Category Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => setSelectedType("all")}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all shrink-0 ${
                selectedType === "all"
                  ? "bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              All Types
            </button>
            {AD_TYPES.map((t) => (
              <button
                key={t.value}
                onClick={() => setSelectedType(t.value)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 shrink-0 ${
                  selectedType === t.value
                    ? `${t.bg} ${t.activeBorder} ${t.text} border-2`
                    : "bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 border border-transparent"
                }`}
              >
                <t.Icon className="h-3 w-3" />
                {t.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-72 shrink-0">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search title, message, admin..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
        </div>
      </div>

      {/* ── Main Categorized Advertisements List ───────────────────────────── */}
      <div className="space-y-3.5">
        {filteredAds.length === 0 ? (
          <div className="text-center py-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8">
            <Megaphone className="h-12 w-12 mx-auto mb-3 text-slate-300 dark:text-slate-700" />
            <h3 className="font-black text-slate-800 dark:text-slate-200 text-base">
              No advertisements match your filter
            </h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              Try switching tabs, clearing your search query, or create a brand new announcement.
            </p>
            <button
              onClick={openCreate}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-colors"
            >
              <Plus className="h-3.5 w-3.5" /> Create Broadcast
            </button>
          </div>
        ) : (
          filteredAds.map((ad) => {
            const cfg = typeCfg(ad.type);
            const isExp = expanded === ad._id;
            const targets = ad.targetAdmins || [];
            const isLive = ad.status === "live";
            const isExpired = ad.status === "expired";
            const isScheduled = ad.status === "scheduled";
            const isPaused = ad.status === "paused";

            return (
              <div
                key={ad._id}
                className={`rounded-2xl border transition-all bg-white dark:bg-slate-900 overflow-hidden ${
                  isLive
                    ? `${cfg.border} shadow-sm hover:shadow-md`
                    : isExpired
                    ? "border-slate-200 dark:border-slate-800 opacity-75 hover:opacity-100"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              >
                {/* Header card row */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  {/* Left: Type Icon + Title & Message */}
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div className={`mt-0.5 p-2.5 rounded-xl ${cfg.bg} ${cfg.text} shrink-0`}>
                      <cfg.Icon className="h-5 w-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      {/* Badge row */}
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded text-white ${cfg.badge}`}>
                          {ad.type}
                        </span>

                        {/* Status Badge */}
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                            isLive
                              ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
                              : isExpired
                              ? "bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700"
                              : isScheduled
                              ? "bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-800"
                              : "bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800"
                          }`}
                        >
                          {isLive && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />}
                          {isLive ? "LIVE NOW" : isExpired ? "EXPIRED" : isScheduled ? "SCHEDULED" : "PAUSED"}
                        </span>

                        {/* Remaining Time / Expired Label */}
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                          • {ad.remainingText}
                        </span>

                        {ad.priority > 0 && (
                          <span className="text-[10px] font-black bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 px-1.5 py-0.2 rounded border border-purple-200 dark:border-purple-800">
                            P{ad.priority}
                          </span>
                        )}
                      </div>

                      <h3 className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base leading-snug">
                        {ad.title}
                      </h3>
                      <p className={`text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed ${isExp ? "" : "line-clamp-2"}`}>
                        {ad.message}
                      </p>

                      {/* Meta Pills */}
                      <div className="flex flex-wrap items-center gap-3 mt-2.5 text-[11px] text-slate-400 dark:text-slate-500">
                        <span className="flex items-center gap-1 font-medium">
                          <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                          Visible: {new Date(ad.visibleFrom || ad.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} → {new Date(ad.expiresAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                        </span>

                        <span className="flex items-center gap-1 font-medium">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          Span: {ad.visibleDurationHours}h
                        </span>

                        <span className="flex items-center gap-1 font-medium">
                          {targets.length > 0 ? (
                            <>
                              <Users className="h-3.5 w-3.5 text-purple-500" />
                              {targets.length} Specific Admin(s)
                            </>
                          ) : (
                            <>
                              <Globe className="h-3.5 w-3.5 text-blue-500" />
                              Broadcast All
                            </>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right Actions Toolbar */}
                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center border-t sm:border-t-0 pt-2 sm:pt-0 w-full sm:w-auto justify-end">
                    {/* Launch Scheduled Ad Immediately */}
                    {isScheduled && (
                      <button
                        onClick={() => handleLaunchNow(ad)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs shadow-sm transition-all hover:scale-105 active:scale-95"
                        title="Launch this scheduled alert immediately now"
                      >
                        <Send className="h-3.5 w-3.5" /> Launch Now
                      </button>
                    )}

                    {/* Retrigger / Renew Button (Essential for Expired/Paused ads!) */}
                    {(isExpired || isPaused) && (
                      <button
                        onClick={() => {
                          setQuickRetriggerAd(ad);
                          setRetriggerDuration(24);
                          setRetriggerCustomDate("");
                        }}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs shadow-sm transition-all hover:scale-105 active:scale-95"
                        title="Re-activate and broadcast this alert again"
                      >
                        <Zap className="h-3.5 w-3.5 fill-current" /> Retrigger
                      </button>
                    )}

                    {/* Toggle Active / Pause */}
                    {!isExpired && (
                      <button
                        onClick={() => toggleActive(ad)}
                        className={`p-2 rounded-xl transition-colors ${
                          ad.isActive
                            ? "text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                            : "text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                        }`}
                        title={ad.isActive ? "Pause broadcast" : "Resume broadcast"}
                      >
                        {ad.isActive ? <ToggleRight className="h-5 w-5" /> : <ToggleLeft className="h-5 w-5" />}
                      </button>
                    )}

                    {/* Edit */}
                    <button
                      onClick={() => openEdit(ad)}
                      className="p-2 rounded-xl hover:bg-purple-50 dark:hover:bg-purple-950/40 text-purple-600 dark:text-purple-400 transition-colors"
                      title="Edit Alert"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>

                    {/* Duplicate */}
                    <button
                      onClick={() => handleDuplicate(ad)}
                      className="p-2 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-950/40 text-blue-600 dark:text-blue-400 transition-colors"
                      title="Duplicate as new alert"
                    >
                      <Copy className="h-4 w-4" />
                    </button>

                    {/* Delete */}
                    <button
                      onClick={() => handleDelete(ad._id)}
                      disabled={deleting === ad._id}
                      className="p-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/40 text-red-500 transition-colors"
                      title="Delete Alert"
                    >
                      {deleting === ad._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                    </button>

                    {/* Expand Details */}
                    <button
                      onClick={() => setExpanded(isExp ? null : ad._id)}
                      className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors"
                      title={isExp ? "Collapse" : "Expand details"}
                    >
                      {isExp ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Expanded Details Panel */}
                {isExp && (
                  <div className="bg-slate-50 dark:bg-slate-950/60 p-4 border-t border-slate-100 dark:border-slate-800 text-xs space-y-3">
                    {ad.ctaLabel && ad.ctaUrl && (
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-500 uppercase text-[10px]">Call To Action:</span>
                        <a
                          href={ad.ctaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-extrabold text-purple-600 dark:text-purple-400 underline inline-flex items-center gap-1 hover:text-purple-700"
                        >
                          {ad.ctaLabel} <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    )}

                    {targets.length > 0 && (
                      <div>
                        <span className="font-bold text-slate-500 uppercase text-[10px] block mb-1.5">
                          Targeted Dairy Admins ({targets.length}):
                        </span>
                        <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                          {targets.map((tgt, i) => (
                            <span
                              key={tgt._id || i}
                              className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-[11px]"
                            >
                              {tgt.name || "Admin"} • <strong className="text-purple-600 dark:text-purple-400">{tgt.shopName || "Dairy"}</strong>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Progress Bar in expanded view */}
                    <div>
                      <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                        <span>Timeline Progress</span>
                        <span>{ad.progress}% elapsed</span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isExpired ? "bg-slate-400" : isLive ? "bg-emerald-500" : "bg-amber-400"
                          }`}
                          style={{ width: `${ad.progress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* ── CREATE / EDIT MODAL ────────────────────────────────────────────── */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col max-h-[92vh] overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-slate-850/50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400">
                  <Megaphone className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 dark:text-white text-base">
                    {editing ? "Edit Broadcast Advertisement" : "Create New Advertisement"}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Set precise time limits, visual styles, and recipient target audience.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowForm(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
              <div className="flex-1 overflow-y-auto p-6 space-y-5 scrollbar-thin">
                {/* 1. Alert Type Selector */}
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-2">
                    Alert Category & Style
                  </label>
                  <div className="grid grid-cols-5 gap-2">
                    {AD_TYPES.map((t) => (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, type: t.value }))}
                        className={`flex flex-col items-center py-2.5 px-2 rounded-2xl border-2 text-xs font-bold transition-all ${
                          form.type === t.value
                            ? `${t.bg} ${t.activeBorder} ${t.text} shadow-sm scale-102`
                            : "border-slate-200 dark:border-slate-800 text-slate-400 hover:border-slate-300 dark:hover:border-slate-700"
                        }`}
                      >
                        <t.Icon className="h-4 w-4 mb-1" />
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Title & Message */}
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                    Alert Headline *
                  </label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    maxLength={120}
                    placeholder="e.g. Scheduled System Upgrade Tonight or Special Cattle Feed Discount!"
                    className="w-full h-11 px-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 transition font-semibold"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                      Announcement Message *
                    </label>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {form.message.length}/1000
                    </span>
                  </div>
                  <textarea
                    required
                    value={form.message}
                    onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                    rows={3}
                    maxLength={1000}
                    placeholder="Explain the update, instructions, or promo details..."
                    className="w-full p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none transition"
                  />
                </div>

                {/* 3. ROLLOUT TIMING (IMMEDIATE VS SCHEDULED FUTURE ROLLOUT) */}
                <div className="bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/50 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-1.5 text-indigo-700 dark:text-indigo-300 font-extrabold text-xs">
                      <CalendarDays className="h-4 w-4" /> Rollout Timing (When to Show)
                    </div>

                    {/* Mode Toggle: Now vs Future */}
                    <div className="flex items-center gap-1 bg-white dark:bg-slate-800 p-0.5 rounded-xl border border-indigo-200 dark:border-indigo-800 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, scheduleMode: "now", visibleFrom: "" }))}
                        className={`px-2.5 py-1 rounded-lg transition-all ${
                          form.scheduleMode !== "future"
                            ? "bg-indigo-600 text-white shadow-xs"
                            : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
                        }`}
                      >
                        🚀 Broadcast Immediately
                      </button>
                      <button
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, scheduleMode: "future" }))}
                        className={`px-2.5 py-1 rounded-lg transition-all ${
                          form.scheduleMode === "future"
                            ? "bg-indigo-600 text-white shadow-xs"
                            : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
                        }`}
                      >
                        📅 Schedule for Future
                      </button>
                    </div>
                  </div>

                  {form.scheduleMode === "future" ? (
                    <div className="space-y-2 pt-1 animate-in fade-in duration-150">
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        Choose Exact Date & Time to Roll Out on Admin Platform:
                      </label>
                      <input
                        type="datetime-local"
                        required={form.scheduleMode === "future"}
                        value={form.visibleFrom}
                        onChange={(e) => setForm((f) => ({ ...f, visibleFrom: e.target.value }))}
                        min={new Date().toISOString().slice(0, 16)}
                        className="w-full h-11 px-3 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 text-xs dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono font-semibold"
                      />
                      {form.visibleFrom && (
                        <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Alert will stay queued until {new Date(form.visibleFrom).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}, then automatically roll out live.
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      ⚡ This announcement will go live immediately on all targeted dairy admin desks once published.
                    </p>
                  )}
                </div>

                {/* 4. EXPIRY & TIME LIMIT CONFIGURATION (CORE USER REQUEST) */}
                <div className="bg-purple-50/60 dark:bg-purple-950/20 border border-purple-200/80 dark:border-purple-800/40 rounded-2xl p-4 space-y-3.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-1.5 text-purple-700 dark:text-purple-300 font-extrabold text-xs">
                      <Clock className="h-4 w-4" /> Expiry & Active Time Limit
                    </div>

                    {/* Mode Toggle: Preset vs Custom Date */}
                    <div className="flex items-center gap-1 bg-white dark:bg-slate-800 p-0.5 rounded-xl border border-purple-200 dark:border-purple-800 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, expiryMode: "preset" }))}
                        className={`px-2.5 py-1 rounded-lg transition-all ${
                          form.expiryMode === "preset"
                            ? "bg-purple-600 text-white shadow-xs"
                            : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
                        }`}
                      >
                        Duration Presets
                      </button>
                      <button
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, expiryMode: "custom" }))}
                        className={`px-2.5 py-1 rounded-lg transition-all ${
                          form.expiryMode === "custom"
                            ? "bg-purple-600 text-white shadow-xs"
                            : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
                        }`}
                      >
                        Custom Date & Time
                      </button>
                    </div>
                  </div>

                  {form.expiryMode === "preset" ? (
                    <div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">
                        Select how long this alert should stay active before automatically expiring:
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {DURATION_PRESETS.map((p) => (
                          <button
                            key={p.hours}
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, visibleDurationHours: p.hours }))}
                            className={`px-2.5 py-2 rounded-xl text-xs font-bold transition-all border ${
                              form.visibleDurationHours === p.hours
                                ? "bg-purple-600 text-white border-purple-600 shadow-sm"
                                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-purple-300"
                            }`}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                        Set Exact Expiration Date & Time:
                      </label>
                      <input
                        type="datetime-local"
                        required={form.expiryMode === "custom"}
                        value={form.expiresAt}
                        onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))}
                        min={form.visibleFrom || new Date().toISOString().slice(0, 16)}
                        className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono font-semibold"
                      />
                    </div>
                  )}
                </div>

                {/* 4. Priority & CTA Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                      Priority Level (0 to 10)
                    </label>
                    <select
                      value={form.priority}
                      onChange={(e) => setForm((f) => ({ ...f, priority: Number(e.target.value) }))}
                      className="w-full h-11 px-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs dark:text-white font-bold cursor-pointer"
                    >
                      <option value={0}>P0 - Normal (Standard Bulletin)</option>
                      <option value={3}>P3 - Medium (Highlighted)</option>
                      <option value={5}>P5 - High Priority (Banner Spotlight)</option>
                      <option value={10}>P10 - Urgent / Sticky (Pinned Top)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                      Button Label (Optional)
                    </label>
                    <input
                      value={form.ctaLabel}
                      onChange={(e) => setForm((f) => ({ ...f, ctaLabel: e.target.value }))}
                      placeholder="e.g. View Rates, Renew Now"
                      className="w-full h-11 px-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-semibold"
                    />
                  </div>
                </div>

                {form.ctaLabel && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500">
                        Button Destination Route / Link *
                      </label>
                      <span className="text-[10px] text-purple-600 dark:text-purple-400 font-bold">
                        Internal Route (e.g. /dashboard/billing) or External URL
                      </span>
                    </div>
                    <input
                      type="text"
                      required={!!form.ctaLabel}
                      value={form.ctaUrl}
                      onChange={(e) => setForm((f) => ({ ...f, ctaUrl: e.target.value }))}
                      placeholder="/dashboard/billing or /dashboard/pricing or https://..."
                      className="w-full h-11 px-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono"
                    />

                    {/* Quick Route Suggester Chips */}
                    <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                      <span className="text-[10px] text-slate-400 font-bold">Quick Routes:</span>
                      {[
                        { label: "Billing Hub", path: "/dashboard/billing" },
                        { label: "Pricing & Plans", path: "/dashboard/pricing" },
                        { label: "Add Milk", path: "/dashboard/add-milk" },
                        { label: "Store & Feed", path: "/dashboard/store" },
                        { label: "Subscription", path: "/dashboard/subscription" },
                      ].map((r) => (
                        <button
                          key={r.path}
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, ctaUrl: r.path }))}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-colors ${
                            form.ctaUrl === r.path
                              ? "bg-purple-600 text-white border-purple-600"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-purple-300"
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* 5. Target Audience Selector */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                      Target Dairy Admins
                    </label>
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, targetAdmins: [] }))}
                      className="text-xs text-purple-600 dark:text-purple-400 font-extrabold hover:underline"
                    >
                      Broadcast to All ({admins.length})
                    </button>
                  </div>

                  <p className="text-xs text-slate-400 mb-2">
                    {form.targetAdmins.length === 0
                      ? "🌍 Broadasting publicly to ALL dairy admins."
                      : `🎯 Targeted to ${form.targetAdmins.length} selected dairy admin(s).`}
                  </p>

                  <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden bg-slate-50 dark:bg-slate-950">
                    <div className="p-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                      <input
                        type="text"
                        placeholder="Search admins by name or dairy shop..."
                        value={adminSearch}
                        onChange={(e) => setAdminSearch(e.target.value)}
                        className="w-full h-8 px-2.5 text-xs bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 focus:outline-none text-slate-800 dark:text-white"
                      />
                    </div>

                    <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60 p-1">
                      {admins
                        .filter(
                          (a) =>
                            !adminSearch ||
                            (a.name || "").toLowerCase().includes(adminSearch.toLowerCase()) ||
                            (a.shopName || "").toLowerCase().includes(adminSearch.toLowerCase())
                        )
                        .map((adm) => {
                          const isChecked = form.targetAdmins.includes(adm._id);
                          return (
                            <label
                              key={adm._id}
                              className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-white dark:hover:bg-slate-900 rounded-xl transition-colors"
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleTarget(adm._id)}
                                className="h-4 w-4 rounded text-purple-600 focus:ring-purple-500"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                  {adm.name}
                                </p>
                                <p className="text-[10px] text-slate-400 truncate">
                                  {adm.shopName || "Dairy Center"}
                                </p>
                              </div>
                            </label>
                          );
                        })}
                    </div>
                  </div>
                </div>

                {/* 6. LIVE PREVIEW WINDOW (How it looks on dairy admin screen) */}
                <div className="pt-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 block mb-1.5 flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" /> Live Admin Preview
                  </span>
                  <div className={`p-4 rounded-2xl border ${typeCfg(form.type).border} ${typeCfg(form.type).bg} shadow-sm`}>
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-xl ${typeCfg(form.type).badge} text-white shrink-0`}>
                        {(() => {
                          const CfgIcon = typeCfg(form.type).Icon;
                          return <CfgIcon className="h-4 w-4" />;
                        })()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                            {form.title || "Broadcast Headline Preview"}
                          </h4>
                          <span className={`text-[10px] font-black uppercase px-2 py-0.2 rounded text-white ${typeCfg(form.type).badge}`}>
                            {form.type}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                          {form.message || "This is how the broadcast announcement will appear on all dairy collection desks..."}
                        </p>
                        {form.ctaLabel && (
                          <div className="mt-2.5">
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-purple-600 text-white font-extrabold text-xs shadow-xs">
                              {form.ctaLabel} <ArrowRight className="h-3 w-3" />
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-slate-850/50">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-2xl font-black text-xs shadow-lg shadow-purple-600/30 transition-all disabled:opacity-60"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {editing ? "Update Advertisement" : "Publish Broadcast"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── QUICK RETRIGGER / REACTIVATION MODAL ───────────────────────────── */}
      {quickRetriggerAd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-in fade-in duration-150">
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400">
                  <Zap className="h-5 w-5 fill-current" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 dark:text-white text-base">
                    Retrigger Advertisement
                  </h3>
                  <p className="text-xs text-slate-400">
                    Renew and broadcast this alert live again.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setQuickRetriggerAd(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <p className="font-extrabold text-xs text-slate-900 dark:text-white line-clamp-1">
                {quickRetriggerAd.title}
              </p>
              <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                {quickRetriggerAd.message}
              </p>
            </div>

            {/* Select Extension Duration */}
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-2">
                Extend Active Window By:
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "6 Hours", hours: 6 },
                  { label: "12 Hours", hours: 12 },
                  { label: "24 Hours (1 Day)", hours: 24 },
                  { label: "3 Days", hours: 72 },
                  { label: "7 Days", hours: 168 },
                  { label: "30 Days", hours: 720 },
                ].map((d) => (
                  <button
                    key={d.hours}
                    type="button"
                    onClick={() => {
                      setRetriggerDuration(d.hours);
                      setRetriggerCustomDate("");
                    }}
                    className={`py-2 px-1 text-xs font-bold rounded-xl border transition-all ${
                      retriggerDuration === d.hours && !retriggerCustomDate
                        ? "bg-purple-600 text-white border-purple-600 shadow-xs"
                        : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Expiry Date */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 mb-1">
                Or pick an exact custom expiration:
              </label>
              <input
                type="datetime-local"
                value={retriggerCustomDate}
                onChange={(e) => setRetriggerCustomDate(e.target.value)}
                min={new Date().toISOString().slice(0, 16)}
                className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-slate-800 dark:text-white"
              />
            </div>

            {/* Reset Dismissals Checkbox */}
            <label className="flex items-center gap-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={retriggerResetDismissals}
                onChange={(e) => setRetriggerResetDismissals(e.target.checked)}
                className="h-4 w-4 rounded text-purple-600"
              />
              <span className="text-xs text-slate-700 dark:text-slate-300 font-semibold">
                Reset dismissals (notify all target admins again)
              </span>
            </label>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setQuickRetriggerAd(null)}
                className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRetriggerSubmit}
                disabled={retriggering}
                className="flex items-center gap-1.5 px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-black text-xs shadow-md shadow-purple-600/30 transition-all disabled:opacity-60"
              >
                {retriggering ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5 fill-current" />}
                Confirm & Broadcast Live
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

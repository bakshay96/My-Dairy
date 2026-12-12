/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  Film,
  Image as ImageIcon,
  CheckCircle2,
  X,
  Clock,
  Layers,
  Loader2,
  AlertTriangle,
  ArrowUpRight,
  RefreshCw,
  Search,
  Heart,
  Share2,
  Check,
  LayoutGrid,
  MonitorPlay,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  PictureInPicture2,
  Sparkles,
  SkipForward,
} from "lucide-react";

export const GALLERY_ITEMS = [
  {
    id: "video-ecosystem-promo",
    type: "video",
    category: "videos",
    tag: "Ecosystem Walkthrough",
    duration: "Animated Tour",
    title: "Milkify Smart Dairy Ecosystem Walkthrough",
    subtitle: "Complete rural dairy collection, farmer passbooks & store POS",
    description:
      "Watch our flagship animated showcase explaining Milkify's complete rural dairy ecosystem—from automated Fat/SNF testing and transparent farmer payouts to online village stores and POS accounting.",
    src: "/videos/Milkify_Animated_Ecosystem_Promo.mp4",
    poster: "/images/gallery/milkify-smart-dairy-center.jpg",
    highlights: [
      "End-to-end visual tour of Milkify's rural dairy suite",
      "Visual walkthrough of dairy shift collection & digital passbooks",
      "Shows offline-friendly rural store POS & Milk-Pay integration",
    ],
    chapters: [
      { label: "Dairy Intake", seconds: 0 },
      { label: "Farmer App", seconds: 12 },
      { label: "Smart Store", seconds: 24 },
    ],
    location: "Milkify Platform Overview",
  },
  {
    id: "video-uplifting-dairy",
    type: "video",
    category: "videos",
    tag: "Brand Film",
    duration: "Full Story",
    title: "Milkify: Uplifting Rural Dairy Digitally",
    subtitle: "From sunrise collection cans to transparent village payouts",
    description:
      "Follow how Milkify connects morning village milk collection, ultrasonic Fat & SNF rate calculation, automated cloud passbooks, and rural co-op e-commerce into one unified platform.",
    src: "/videos/Milkify_Uplifting_Dairy_Digitally.mp4",
    poster: "/images/gallery/milkify-farmer-digital-passbook.jpg",
    highlights: [
      "Instant morning & evening shift milk grading",
      "Real-time farmer SMS & digital passbook sync",
      "Tamper-proof society ledger & billing audits",
    ],
    chapters: [
      { label: "Morning Intake", seconds: 0 },
      { label: "Smart Analytics", seconds: 10 },
      { label: "Village Growth", seconds: 20 },
    ],
    location: "Village Collection Societies • India",
  },
  {
    id: "video-our-services",
    type: "video",
    category: "videos",
    tag: "Services Reel",
    duration: "Services Tour",
    title: "Milkify Our Services: Village Collection to Doorstep Store",
    subtitle: "End-to-end dairy automation, cattle feed billing & GPS delivery",
    description:
      "Explore every core Milkify service module in action: cloud milk billing, geofenced doorstep store ordering, 10-day cycle settlements, and live multi-channel revenue analytics.",
    src: "/videos/milkiy%20our%20servies.mp4",
    poster: "/images/gallery/milkify-village-superstore.jpg",
    highlights: [
      "15 km GPS geofenced local store delivery validation",
      "Cattle feed & veterinary supply deduction via Milk-Pay",
      "Automated WhatsApp billing & payout notifications",
    ],
    chapters: [
      { label: "Core Platform", seconds: 0 },
      { label: "Retail & Delivery", seconds: 8 },
    ],
    location: "Milkify Services Suite",
  },
  {
    id: "video-promo-store",
    type: "video",
    category: "videos",
    tag: "Store & POS",
    duration: "Product Reel",
    title: "Milkify Smart Store, POS & Accounting Reel",
    subtitle: "Walk-in billing, 80mm thermal slips & hyperlocal village delivery",
    description:
      "See how dairy centers turn into modern superstores with 1-click GST invoicing, Farmer Milk-Pay checkout, Khata Udhaar settlement, Expense Book tracking, and Vendor Purchases.",
    src: "/videos/promo%20milki-2.mp4",
    poster: "/images/gallery/milkify-fresh-dairy-craft.jpg",
    highlights: [
      "80mm thermal receipt & A4 GST tax invoices",
      "Milk-Pay payout adjustment for registered farmers",
      "Expense Book, Purchases & Estimates in one dashboard",
    ],
    chapters: [
      { label: "Storefront Launch", seconds: 0 },
      { label: "Counter POS", seconds: 8 },
      { label: "Khata Settlement", seconds: 16 },
    ],
    location: "Milkify Omnichannel Store Suite",
  },
  {
    id: "photo-smart-dairy-center",
    type: "image",
    category: "operations",
    tag: "Collection Center",
    duration: "HD Photo",
    title: "Automated Morning Milk Collection Desk",
    subtitle: "Spotless stainless steel intake paired with live telemetry charts",
    description:
      "Dairy operators grade incoming buffalo and cow milk in seconds. Digital Fat/SNF analyzers push readings straight into the Milkify dashboard—eliminating manual register errors permanently.",
    src: "/images/gallery/milkify-smart-dairy-center.jpg",
    highlights: [
      "Direct analyzer-to-dashboard shift ingestion",
      "Automated cow & buffalo rate chart matrix",
      "Zero paper ledger bottlenecks at rush hours",
    ],
    location: "Morning Shift • 06:15 AM",
  },
  {
    id: "photo-village-superstore",
    type: "image",
    category: "store",
    tag: "Retail & POS",
    duration: "HD Photo",
    title: "Modern Village Dairy & Agro Superstore",
    subtitle: "Cattle feed, chilled dairy coolers & instant 80mm thermal billing",
    description:
      "Milkify empowers local collection centers to stock cattle nutrition feed, desi ghee, and chilled lassi with real-time inventory, touchscreen POS checkout, and automated supplier restocking.",
    src: "/images/gallery/milkify-village-superstore.jpg",
    highlights: [
      "Real-time stock valuation & low-stock alerts",
      "Fast touchscreen POS with UPI QR & cash drawer",
      "Integrated Expense Book & Vendor Khata",
    ],
    location: "Milkify Outlet Counter",
  },
  {
    id: "photo-fresh-dairy-craft",
    type: "image",
    category: "store",
    tag: "Dairy Craft",
    duration: "HD Photo",
    title: "Pure Farm-Fresh Ghee, Paneer & Matka Dahi",
    subtitle: "Authentic rural dairy craft delivered direct via /store/[slug]",
    description:
      "Showcase handcrafted Bilona Cow Desi Ghee, soft Malai Paneer, traditional Matka Dahi, and full-cream 6.5% Fat Buffalo Milk directly to village households through branded online storefronts.",
    src: "/images/gallery/milkify-fresh-dairy-craft.jpg",
    highlights: [
      "Cold-chain freshness tracking & expiry alerts",
      "1-click WhatsApp order confirmation & tracking",
      "Custom festive promo coupons & bundle offers",
    ],
    location: "Farm-to-Home Quality",
  },
  {
    id: "photo-farmer-passbook",
    type: "image",
    category: "operations",
    tag: "Farmer Trust",
    duration: "HD Photo",
    title: "Transparent Digital Farmer Passbook",
    subtitle: "Real-time collection weights, payouts & feed adjustment clarity",
    description:
      "Farmers view every liter poured, exact Fat/SNF bonuses, cycle payouts, and zero-cash cattle feed adjustments on their phone—building unshakeable trust between farmers and dairy societies.",
    src: "/images/gallery/milkify-farmer-digital-passbook.jpg",
    highlights: [
      "Crystal-clear 10-day settlement receipts",
      "Instant feed & veterinary credit reconciliation",
      "Clear visual farmer-friendly passbook breakdown",
    ],
    location: "Verified Member Network",
  },
];

const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5];
const ZOOM_LEVELS = [1, 1.75, 2.5];
const SAVED_STORAGE_KEY = "milkify_gallery_saved_v1";

function formatMediaTime(secs = 0) {
  const s = Math.max(0, Math.floor(secs || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? "0" : ""}${rem}`;
}

function getActiveChapterIndex(chapters, currentTime) {
  if (!chapters?.length) return -1;
  let active = 0;
  for (let i = 0; i < chapters.length; i++) {
    if (currentTime >= chapters[i].seconds - 0.3) {
      active = i;
    }
  }
  return active;
}

export default function MilkifyMediaGallery({ fullPageMode = false }) {
  const prefersReducedMotion = useReducedMotion();

  const [activeFilter, setActiveFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("theater"); // "theater" | "grid"
  const [selectedId, setSelectedId] = useState(GALLERY_ITEMS[0].id);
  const [savedIds, setSavedIds] = useState([]);
  const [copiedId, setCopiedId] = useState(null);

  // Interactive Stage & Lightbox media controls
  const stageVideoRef = useRef(null);
  const lightboxDialogRef = useRef(null);
  const lightboxVideoRef = useRef(null);
  const pendingSeekRef = useRef(null);

  const [isBuffering, setIsBuffering] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [autoNext, setAutoNext] = useState(true);
  const [pipSupported, setPipSupported] = useState(false);

  // Photo interactive zoom & pan state
  const [zoomIdx, setZoomIdx] = useState(0);
  const [panOrigin, setPanOrigin] = useState({ x: 50, y: 50 });

  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  // Hydrate saved favorites, PiP support, and URL ?item=<id> selection
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedIds(parsed);
      }
    } catch {}

    setPipSupported(Boolean(typeof document !== "undefined" && document.pictureInPictureEnabled));

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const itemParam = params.get("item");
      if (itemParam && GALLERY_ITEMS.some((it) => it.id === itemParam)) {
        setSelectedId(itemParam);
      }
    }
  }, []);

  // Build category tabs dynamically including Saved count
  const filterTabs = useMemo(
    () => [
      { id: "all", label: "All Media", count: GALLERY_ITEMS.length },
      { id: "videos", label: "Videos", count: GALLERY_ITEMS.filter((i) => i.type === "video").length },
      { id: "operations", label: "Dairy Operations", count: GALLERY_ITEMS.filter((i) => i.category === "operations").length },
      { id: "store", label: "Store & Craft", count: GALLERY_ITEMS.filter((i) => i.category === "store").length },
      { id: "saved", label: "Saved", count: savedIds.length },
    ],
    [savedIds.length]
  );

  // Filter items by category + live search query
  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GALLERY_ITEMS.filter((item) => {
      const matchesCat =
        activeFilter === "all"
          ? true
          : activeFilter === "saved"
          ? savedIds.includes(item.id)
          : item.category === activeFilter;

      if (!matchesCat) return false;
      if (!q) return true;

      const haystack = [
        item.title,
        item.subtitle,
        item.tag,
        item.description,
        item.location,
        ...(item.highlights || []),
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [activeFilter, savedIds, searchQuery]);

  const activeItem = useMemo(() => {
    return visibleItems.find((it) => it.id === selectedId) || visibleItems[0] || GALLERY_ITEMS[0];
  }, [visibleItems, selectedId]);

  const activeIndex = useMemo(() => {
    const idx = visibleItems.findIndex((it) => it.id === activeItem.id);
    return idx >= 0 ? idx : 0;
  }, [visibleItems, activeItem]);

  const activeChapterIdx = useMemo(
    () => getActiveChapterIndex(activeItem.chapters, currentTime),
    [activeItem.chapters, currentTime]
  );

  const zoomScale = ZOOM_LEVELS[zoomIdx] || 1;

  // Reset media state cleanly when switching items
  useEffect(() => {
    setVideoError(false);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
    setZoomIdx(0);
    setPanOrigin({ x: 50, y: 50 });

    if (activeItem.type !== "video") {
      setIsBuffering(false);
      return;
    }
    setIsBuffering(true);
    const vid = stageVideoRef.current;
    if (vid) {
      try {
        vid.playbackRate = playbackRate;
        vid.muted = isMuted;
        vid.load();
      } catch {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeItem.id, activeItem.type]);

  // Apply playbackRate & mute changes dynamically to stage & lightbox video
  useEffect(() => {
    if (stageVideoRef.current) {
      stageVideoRef.current.playbackRate = playbackRate;
      stageVideoRef.current.muted = isMuted;
    }
    if (lightboxVideoRef.current) {
      lightboxVideoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, isMuted]);

  // Manage native accessible <dialog> lightbox
  useEffect(() => {
    const dlg = lightboxDialogRef.current;
    if (!dlg) return;
    if (isLightboxOpen) {
      if (!dlg.open) dlg.showModal();
      if (stageVideoRef.current && !stageVideoRef.current.paused) {
        stageVideoRef.current.pause();
      }
    } else if (dlg.open) {
      dlg.close();
    }
  }, [isLightboxOpen]);

  const selectItem = useCallback((id) => {
    pendingSeekRef.current = null;
    setSelectedId(id);
  }, []);

  const goPrev = useCallback(() => {
    if (visibleItems.length === 0) return;
    pendingSeekRef.current = null;
    const prevIdx = (activeIndex - 1 + visibleItems.length) % visibleItems.length;
    setSelectedId(visibleItems[prevIdx].id);
  }, [activeIndex, visibleItems]);

  const goNext = useCallback(() => {
    if (visibleItems.length === 0) return;
    pendingSeekRef.current = null;
    const nextIdx = (activeIndex + 1) % visibleItems.length;
    setSelectedId(visibleItems[nextIdx].id);
  }, [activeIndex, visibleItems]);

  const togglePlayPause = useCallback(() => {
    const vid = isLightboxOpen ? lightboxVideoRef.current : stageVideoRef.current;
    if (!vid || activeItem.type !== "video") return;
    if (vid.paused) {
      vid.play().catch(() => {
        vid.muted = true;
        setIsMuted(true);
        vid.play().catch(() => {});
      });
    } else {
      vid.pause();
    }
  }, [activeItem.type, isLightboxOpen]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const toggleSaveItem = useCallback((id) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const handleShareItem = useCallback(async (id) => {
    if (typeof window === "undefined") return;
    const shareUrl = `${window.location.origin}/gallery?item=${encodeURIComponent(id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 2200);
    } catch {}
  }, []);

  const handleTogglePiP = async () => {
    const vid = stageVideoRef.current;
    if (!vid || typeof document === "undefined" || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await vid.requestPictureInPicture();
      }
    } catch {}
  };

  const handleJumpChapter = (seconds, target = "stage") => {
    const vid = target === "lightbox" ? lightboxVideoRef.current : stageVideoRef.current;
    if (!vid) return;
    const attemptPlay = () => {
      vid.currentTime = Math.min(seconds, vid.duration || seconds);
      vid.play().catch(() => {
        vid.muted = true;
        setIsMuted(true);
        vid.play().catch(() => {});
      });
    };
    if (vid.readyState >= 1) {
      attemptPlay();
    } else {
      pendingSeekRef.current = { time: seconds, shouldPlay: true };
      vid.load();
    }
  };

  const cycleZoom = () => {
    setZoomIdx((idx) => (idx + 1) % ZOOM_LEVELS.length);
  };

  const handleImagePanMove = (e) => {
    if (zoomScale <= 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setPanOrigin({ x, y });
  };

  const selectCategoryFilter = (catId) => {
    pendingSeekRef.current = null;
    setActiveFilter(catId);
  };

  const resetFilters = () => {
    setActiveFilter("all");
    setSearchQuery("");
  };

  // Keyboard shortcuts inside Lightbox or fullPageMode
  useEffect(() => {
    if (!isLightboxOpen && !fullPageMode) return;
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === " " && activeItem.type === "video") {
        // Only intercept Space when not focused on a native button/video element
        if (tag !== "button" && tag !== "video") {
          e.preventDefault();
          togglePlayPause();
        }
      } else if (e.key.toLowerCase() === "m" && activeItem.type === "video") {
        e.preventDefault();
        toggleMute();
      } else if (e.key.toLowerCase() === "f") {
        e.preventDefault();
        setIsLightboxOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isLightboxOpen, fullPageMode, activeItem.type, goNext, goPrev, togglePlayPause, toggleMute]);

  const isSaved = savedIds.includes(activeItem.id);
  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <section
      id="gallery"
      aria-label="Milkify Video & Photo Showcase Gallery"
      className={`${
        fullPageMode
          ? "py-6 sm:py-10"
          : "py-14 sm:py-20 border-t border-slate-200/80 dark:border-slate-800/70"
      } relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-emerald-50/30 dark:from-[#060b14] dark:via-slate-950 dark:to-[#07111b]`}
    >
      {/* Subtle Ambient Background Glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-blue-500/10 blur-3xl" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-6">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold tracking-wide uppercase">
                <Film className="w-3.5 h-3.5" />
                Milkify Video &amp; Photo Gallery
              </span>
              {!fullPageMode && (
                <Link
                  href="/gallery"
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-extrabold hover:opacity-90 transition cursor-pointer"
                >
                  Open Interactive Gallery <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
            <h2 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-[1.1]">
              Explore{" "}
              <span className="bg-gradient-to-r from-emerald-600 via-teal-500 to-blue-600 bg-clip-text text-transparent">
                Milkify In Action
              </span>
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
              Explore official Milkify product reels, automated rural collection workflows, and village smart-store photography in one interactive showcase.
            </p>
          </div>

          {/* Interactive View Switcher + Keyboard Hint */}
          <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
            <div
              role="group"
              aria-label="Gallery layout view"
              className="inline-flex items-center p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800"
            >
              <button
                type="button"
                onClick={() => setViewMode("theater")}
                aria-pressed={viewMode === "theater"}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                  viewMode === "theater"
                    ? "bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <MonitorPlay className="w-3.5 h-3.5" />
                Theater
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-pressed={viewMode === "grid"}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Grid Explorer
              </button>
            </div>
          </div>
        </div>

        {/* Interactive Search & Category Filter Toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 rounded-2xl p-2.5 shadow-sm">
          {/* Category Filter Pills */}
          <div
            role="tablist"
            aria-label="Gallery media categories"
            className="flex flex-wrap items-center gap-1.5"
          >
            {filterTabs.map((tab) => {
              const isSelected = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => selectCategoryFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/20"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  {tab.id === "saved" && (
                    <Heart className={`w-3 h-3 ${isSelected ? "fill-white" : "text-rose-500"}`} />
                  )}
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reels, POS, passbook..."
              aria-label="Search gallery items"
              className="w-full h-9 pl-8 pr-8 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Empty State if search or Saved filter has 0 results */}
        {visibleItems.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 mx-auto flex items-center justify-center text-slate-500">
              {activeFilter === "saved" ? <Heart className="w-5 h-5" /> : <Search className="w-5 h-5" />}
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
              {activeFilter === "saved" ? "No saved media items yet" : "No matching media found"}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {activeFilter === "saved"
                ? "Click the heart button on any video reel or photo to save it to your quick-access list."
                : `No videos or photos matched "${searchQuery}". Try another keyword or reset filters.`}
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Show All Media
            </button>
          </div>
        ) : (
          <>
            {/* THEATER MODE: Interactive 12-Col Stage */}
            {viewMode === "theater" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-white dark:bg-slate-900/95 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-4 sm:p-6 shadow-xl shadow-slate-900/5">
                {/* Left 7 Cols: Interactive Controls Bar + Media Viewport */}
                <div className="lg:col-span-7 flex flex-col gap-3">
                  {/* Top Action Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold">
                        {activeItem.type === "video" ? (
                          <Film className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <ImageIcon className="w-3.5 h-3.5 text-sky-600" />
                        )}
                        {activeItem.tag} • {activeItem.duration}
                      </span>

                      {activeItem.type === "video" && duration > 0 && (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-mono text-[11px] font-bold border border-emerald-200/60 dark:border-emerald-800/60">
                          {formatMediaTime(currentTime)} / {formatMediaTime(duration)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {activeItem.type === "video" ? (
                        <>
                          <button
                            type="button"
                            onClick={togglePlayPause}
                            aria-label={isPlaying ? "Pause video" : "Play video"}
                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-700 dark:text-slate-200 transition cursor-pointer"
                            title={isPlaying ? "Pause (Space)" : "Play (Space)"}
                          >
                            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={toggleMute}
                            aria-label={isMuted ? "Unmute video" : "Mute video"}
                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-700 dark:text-slate-200 transition cursor-pointer"
                            title={isMuted ? "Unmute (M)" : "Mute (M)"}
                          >
                            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                          </button>
                          {pipSupported && (
                            <button
                              type="button"
                              onClick={handleTogglePiP}
                              aria-label="Picture in picture"
                              className="hidden sm:inline-flex p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-700 dark:text-slate-200 transition cursor-pointer"
                              title="Picture-in-Picture"
                            >
                              <PictureInPicture2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={cycleZoom}
                          aria-label="Toggle photo zoom"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-sky-600 hover:text-white text-slate-700 dark:text-slate-200 font-bold transition cursor-pointer"
                        >
                          {zoomScale > 1 ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
                          {zoomScale}x
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleSaveItem(activeItem.id)}
                        aria-label={isSaved ? "Remove from saved" : "Save media item"}
                        aria-pressed={isSaved}
                        className={`p-1.5 rounded-lg border transition cursor-pointer ${
                          isSaved
                            ? "bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-600"
                            : "bg-slate-100 dark:bg-slate-800 border-transparent text-slate-600 dark:text-slate-300 hover:text-rose-500"
                        }`}
                        title={isSaved ? "Saved" : "Save to favorites"}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isSaved ? "fill-rose-500" : ""}`} />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleShareItem(activeItem.id)}
                        aria-label="Copy direct link"
                        className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer"
                        title="Copy direct link"
                      >
                        {copiedId === activeItem.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Share2 className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsLightboxOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 dark:bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Cinema</span>
                      </button>
                    </div>
                  </div>

                  {/* Clean Aspect-Video Viewport */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeItem.id}
                      initial={prefersReducedMotion ? false : { opacity: 0.4, scale: 0.99 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0.4 }}
                      transition={{ duration: 0.2 }}
                      className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black border border-slate-200 dark:border-slate-800 shadow-inner"
                    >
                      {activeItem.type === "video" ? (
                        <>
                          <video
                            key={activeItem.src}
                            ref={stageVideoRef}
                            src={activeItem.src}
                            poster={activeItem.poster}
                            controls
                            controlsList="nodownload"
                            playsInline
                            preload="metadata"
                            onLoadStart={() => {
                              setIsBuffering(true);
                              setVideoError(false);
                            }}
                            onLoadedMetadata={(e) => {
                              setIsBuffering(false);
                              setDuration(e.currentTarget.duration || 0);
                              e.currentTarget.playbackRate = playbackRate;
                              if (pendingSeekRef.current) {
                                const { time, shouldPlay } = pendingSeekRef.current;
                                pendingSeekRef.current = null;
                                e.currentTarget.currentTime = Math.min(time, e.currentTarget.duration || time);
                                if (shouldPlay) {
                                  e.currentTarget.play().catch(() => {
                                    e.currentTarget.muted = true;
                                    setIsMuted(true);
                                    e.currentTarget.play().catch(() => {});
                                  });
                                }
                              }
                            }}
                            onTimeUpdate={(e) => {
                              setCurrentTime(e.currentTarget.currentTime || 0);
                            }}
                            onCanPlay={() => setIsBuffering(false)}
                            onPlaying={() => {
                              setIsBuffering(false);
                              setIsPlaying(true);
                            }}
                            onPause={() => setIsPlaying(false)}
                            onEnded={() => {
                              setIsPlaying(false);
                              if (autoNext && visibleItems.length > 1) {
                                goNext();
                              }
                            }}
                            onWaiting={() => setIsBuffering(true)}
                            onError={() => {
                              setIsBuffering(false);
                              setVideoError(true);
                            }}
                            className="w-full h-full object-contain bg-black"
                          >
                            <source src={activeItem.src} type="video/mp4" />
                            Your browser does not support HTML5 video playback.
                          </video>

                          {isBuffering && !videoError && (
                            <div className="pointer-events-none absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/75 text-white text-[11px] font-bold flex items-center gap-1.5">
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                              Buffering...
                            </div>
                          )}

                          {videoError && (
                            <div className="absolute inset-0 bg-slate-950/90 text-white flex flex-col items-center justify-center p-6 text-center gap-3">
                              <AlertTriangle className="w-8 h-8 text-amber-400" />
                              <p className="text-sm font-bold">Could not load video stream cleanly.</p>
                              <button
                                type="button"
                                onClick={() => {
                                  setVideoError(false);
                                  setIsBuffering(true);
                                  stageVideoRef.current?.load();
                                }}
                                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <RefreshCw className="w-3.5 h-3.5" /> Reload Video
                              </button>
                            </div>
                          )}
                        </>
                      ) : (
                        <div
                          className={`relative w-full h-full group overflow-hidden ${
                            zoomScale > 1 ? "cursor-zoom-out" : "cursor-zoom-in"
                          }`}
                          onClick={cycleZoom}
                          onMouseMove={handleImagePanMove}
                        >
                          <img
                            src={activeItem.src}
                            alt={activeItem.title}
                            style={{
                              transform: `scale(${zoomScale})`,
                              transformOrigin: `${panOrigin.x}% ${panOrigin.y}%`,
                            }}
                            className="w-full h-full object-cover transition-transform duration-300 ease-out"
                          />
                          <div className="absolute bottom-3 right-3 flex items-center gap-2">
                            <span className="px-3 py-1.5 rounded-xl bg-black/75 text-white text-[11px] font-bold flex items-center gap-1.5">
                              <ZoomIn className="w-3.5 h-3.5 text-emerald-400" />
                              {zoomScale > 1
                                ? `Zoom ${zoomScale}x • Move cursor to pan`
                                : "Click to Zoom & Inspect"}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setIsLightboxOpen(true);
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer shadow-md"
                            >
                              <Maximize2 className="w-3 h-3" /> Fullscreen
                            </button>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>

                  {/* Interactive Playback Speed + Auto-Next Bar (for videos) */}
                  {activeItem.type === "video" && (
                    <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mr-1">
                          Speed:
                        </span>
                        {PLAYBACK_SPEEDS.map((spd) => (
                          <button
                            key={spd}
                            type="button"
                            onClick={() => setPlaybackRate(spd)}
                            className={`px-2 py-0.5 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                              playbackRate === spd
                                ? "bg-emerald-600 text-white shadow-xs"
                                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-emerald-500"
                            }`}
                          >
                            {spd}x
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="hidden sm:flex items-center gap-2 w-28 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-150"
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => setAutoNext((v) => !v)}
                          aria-pressed={autoNext}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                            autoNext
                              ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300"
                              : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500"
                          }`}
                        >
                          <SkipForward className="w-3 h-3" />
                          Auto-Next {autoNext ? "On" : "Off"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right 5 Cols: Story Deck, Chapters & Navigation */}
                <div className="lg:col-span-5 flex flex-col justify-between space-y-5 p-1 sm:p-2">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
                        <Layers className="w-3.5 h-3.5 text-emerald-600" />
                        {activeItem.location}
                      </span>
                      <span className="font-mono font-black text-slate-400">
                        {String(activeIndex + 1).padStart(2, "0")} / {String(visibleItems.length).padStart(2, "0")}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                        {activeItem.title}
                      </h3>
                      <p className="text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
                        {activeItem.subtitle}
                      </p>
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {activeItem.description}
                    </p>

                    {/* Key Visual Story Highlights */}
                    <div className="space-y-2 pt-1">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 block">
                        Featured Highlights
                      </span>
                      <ul className="space-y-1.5">
                        {activeItem.highlights.map((hl) => (
                          <li
                            key={hl}
                            className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200 font-medium"
                          >
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{hl}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Interactive Video Chapters with Live Progress Sync */}
                    {activeItem.type === "video" && activeItem.chapters?.length > 0 && (
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Interactive Video Chapters
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {activeItem.chapters.map((ch, chIdx) => {
                            const isCurrentChapter = isPlaying && chIdx === activeChapterIdx;
                            return (
                              <button
                                key={ch.label}
                                type="button"
                                onClick={() => handleJumpChapter(ch.seconds)}
                                className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition inline-flex items-center gap-1.5 cursor-pointer ${
                                  isCurrentChapter
                                    ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                                    : "bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-600 hover:text-white border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
                                }`}
                              >
                                {isCurrentChapter && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                                )}
                                {formatMediaTime(ch.seconds)} • {ch.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Bottom Controls Row + Shortcut Hint */}
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={goPrev}
                          className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" /> Prev
                        </button>
                        <button
                          type="button"
                          onClick={goNext}
                          className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                        >
                          Next <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setIsLightboxOpen(true)}
                        className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md transition cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                        Fullscreen Cinema
                      </button>
                    </div>

                    {fullPageMode && (
                      <p className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                        Shortcuts: ← → Switch • Space Play/Pause • M Mute • F Cinema
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Media Cards Grid (Interactive Selector in Theater Mode, or Direct Cinema Explorer in Grid Mode) */}
            <div
              className={`grid gap-4 ${
                viewMode === "grid"
                  ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
                  : "grid-cols-2 sm:grid-cols-4 lg:grid-cols-4"
              }`}
            >
              {visibleItems.map((item, idx) => {
                const isSelected = item.id === activeItem.id;
                const itemSaved = savedIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      selectItem(item.id);
                      if (viewMode === "grid") {
                        setIsLightboxOpen(true);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        selectItem(item.id);
                        if (viewMode === "grid") {
                          setIsLightboxOpen(true);
                        }
                      }
                    }}
                    className={`group text-left rounded-2xl overflow-hidden border transition-all duration-300 cursor-pointer bg-white dark:bg-slate-900 ${
                      isSelected
                        ? "border-emerald-500 ring-2 ring-emerald-500/30 shadow-lg -translate-y-0.5"
                        : "border-slate-200 dark:border-slate-800 hover:border-emerald-400/60 hover:-translate-y-0.5 hover:shadow-md"
                    }`}
                  >
                    <div className="relative aspect-video bg-slate-900 overflow-hidden">
                      <img
                        src={item.type === "video" ? item.poster : item.src}
                        alt={item.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

                      {/* Top Badges + Quick Save Button */}
                      <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase text-white inline-flex items-center gap-1 ${
                            item.type === "video" ? "bg-emerald-600" : "bg-slate-900/80"
                          }`}
                        >
                          {item.type === "video" ? (
                            <>
                              <Play className="w-2.5 h-2.5 fill-white" /> Video
                            </>
                          ) : (
                            "Photo"
                          )}
                        </span>

                        <div className="flex items-center gap-1">
                          {isSelected && viewMode === "theater" && (
                            <span className="px-2 py-0.5 rounded-md bg-white/90 text-slate-900 text-[9px] font-black inline-flex items-center gap-1">
                              <Sparkles className="w-2.5 h-2.5 text-emerald-600" /> Active
                            </span>
                          )}
                          <button
                            type="button"
                            aria-label={itemSaved ? "Remove from saved" : "Save item"}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleSaveItem(item.id);
                            }}
                            className={`p-1 rounded-md backdrop-blur-md transition cursor-pointer ${
                              itemSaved
                                ? "bg-rose-500 text-white"
                                : "bg-black/50 text-white/80 hover:bg-black/80 hover:text-white"
                            }`}
                          >
                            <Heart className={`w-3 h-3 ${itemSaved ? "fill-white" : ""}`} />
                          </button>
                        </div>
                      </div>

                      {/* Hover Quick Action Overlay */}
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
                        <span className="px-3 py-1.5 rounded-full bg-black/75 backdrop-blur-md text-white text-[11px] font-bold inline-flex items-center gap-1.5 border border-white/15 shadow-lg">
                          {item.type === "video" ? (
                            <>
                              <Play className="w-3 h-3 fill-emerald-400 text-emerald-400" />
                              {viewMode === "grid" ? "Watch in Cinema" : "Play on Stage"}
                            </>
                          ) : (
                            <>
                              <ZoomIn className="w-3 h-3 text-sky-400" />
                              {viewMode === "grid" ? "Inspect Fullscreen" : "Inspect on Stage"}
                            </>
                          )}
                        </span>
                      </div>

                      <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[10px] text-white/90">
                        <span className="font-bold truncate">{item.tag}</span>
                        <span className="font-mono font-bold">#{String(idx + 1).padStart(2, "0")}</span>
                      </div>
                    </div>

                    <div className="p-3 space-y-1.5">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white line-clamp-1">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                        {item.description}
                      </p>

                      {viewMode === "grid" && item.chapters?.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1.5">
                          {item.chapters.map((ch) => (
                            <span
                              key={ch.label}
                              className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold border border-emerald-200/70 dark:border-emerald-800/60"
                            >
                              {formatMediaTime(ch.seconds)} {ch.label}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Native Accessible Cinema Lightbox Modal */}
      <dialog
        ref={lightboxDialogRef}
        onClose={() => {
          setIsLightboxOpen(false);
          if (lightboxVideoRef.current) lightboxVideoRef.current.pause();
        }}
        onClick={(e) => {
          if (e.target === lightboxDialogRef.current) {
            setIsLightboxOpen(false);
          }
        }}
        className="backdrop:bg-slate-950/90 backdrop:backdrop-blur-md bg-transparent p-0 max-w-5xl w-[94vw] rounded-3xl overflow-hidden m-auto shadow-2xl border border-white/15"
      >
        <div className="bg-slate-950 text-white flex flex-col">
          <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block">
                {activeItem.tag} • {activeItem.location}
              </span>
              <h4 className="font-extrabold text-sm sm:text-base truncate">{activeItem.title}</h4>
            </div>

            <div className="flex items-center gap-2">
              {activeItem.type === "image" && (
                <button
                  type="button"
                  onClick={cycleZoom}
                  className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  {zoomScale > 1 ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
                  {zoomScale}x
                </button>
              )}

              <button
                type="button"
                onClick={() => toggleSaveItem(activeItem.id)}
                aria-label={isSaved ? "Remove from saved" : "Save item"}
                className={`p-2 rounded-xl transition cursor-pointer ${
                  isSaved ? "bg-rose-500 text-white" : "bg-white/10 hover:bg-white/20 text-white"
                }`}
              >
                <Heart className={`w-4 h-4 ${isSaved ? "fill-white" : ""}`} />
              </button>

              <button
                type="button"
                onClick={() => handleShareItem(activeItem.id)}
                aria-label="Copy share link"
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              >
                {copiedId === activeItem.id ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Share2 className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsLightboxOpen(false)}
                aria-label="Close fullscreen showcase"
                className="p-2 rounded-xl bg-white/10 hover:bg-rose-500/80 text-white transition cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="relative aspect-video bg-black flex items-center justify-center overflow-hidden">
            {isLightboxOpen &&
              (activeItem.type === "video" ? (
                <video
                  key={`lb-${activeItem.src}`}
                  ref={lightboxVideoRef}
                  src={activeItem.src}
                  poster={activeItem.poster}
                  controls
                  autoPlay
                  playsInline
                  preload="auto"
                  onLoadedMetadata={(e) => {
                    e.currentTarget.playbackRate = playbackRate;
                  }}
                  onEnded={() => {
                    if (autoNext && visibleItems.length > 1) {
                      goNext();
                    }
                  }}
                  className="w-full h-full object-contain"
                >
                  <source src={activeItem.src} type="video/mp4" />
                </video>
              ) : (
                <div
                  className={`w-full h-full flex items-center justify-center overflow-hidden ${
                    zoomScale > 1 ? "cursor-zoom-out" : "cursor-zoom-in"
                  }`}
                  onClick={cycleZoom}
                  onMouseMove={handleImagePanMove}
                >
                  <img
                    src={activeItem.src}
                    alt={activeItem.title}
                    style={{
                      transform: `scale(${zoomScale})`,
                      transformOrigin: `${panOrigin.x}% ${panOrigin.y}%`,
                    }}
                    className="w-full h-full object-contain transition-transform duration-300 ease-out"
                  />
                </div>
              ))}
          </div>

          {/* Lightbox Chapter Jump Strip & Prev/Next Bar */}
          <div className="px-5 py-3.5 border-t border-white/10 flex flex-col gap-3 text-xs text-slate-300">
            {activeItem.type === "video" && activeItem.chapters?.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Chapters:
                </span>
                {activeItem.chapters.map((ch) => (
                  <button
                    key={ch.label}
                    type="button"
                    onClick={() => handleJumpChapter(ch.seconds, "lightbox")}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-emerald-600 text-white text-[11px] font-bold transition cursor-pointer"
                  >
                    {formatMediaTime(ch.seconds)} • {ch.label}
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="line-clamp-2">{activeItem.description}</p>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono text-[11px] text-slate-400 mr-1">
                  {String(activeIndex + 1).padStart(2, "0")}/{String(visibleItems.length).padStart(2, "0")}
                </span>
                <button
                  type="button"
                  onClick={goPrev}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" /> Prev
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1 cursor-pointer"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </dialog>
    </section>
  );
}

/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Play,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  Film,
  Image as ImageIcon,
  CheckCircle2,
  X,
  Clock,
  Layers,
  Languages,
  Loader2,
  AlertTriangle,
  ArrowUpRight,
  RefreshCw,
} from "lucide-react";

export const GALLERY_ITEMS = [
  {
    id: "video-ecosystem-multilang",
    type: "video",
    category: "videos",
    tag: "Multi-Language Promo",
    duration: "EN • हिं • म",
    title: "Milkify Smart Dairy Ecosystem (English / हिंदी / मराठी)",
    subtitle: "Switch narration anytime between English, Hindi & Marathi",
    description:
      "Watch our flagship animated showcase explaining Milkify's complete rural dairy ecosystem—from automated Fat/SNF testing and transparent farmer payouts to online village stores and POS accounting.",
    src: "/videos/Milkify_Animated_Ecosystem_Promo.mp4",
    poster: "/images/gallery/milkify-smart-dairy-center.jpg",
    languages: {
      en: {
        code: "en",
        label: "English",
        nativeLabel: "English",
        src: "/videos/Milkify_Animated_Ecosystem_Promo.mp4",
        title: "Milkify Animated Ecosystem Promo (English)",
        note: "Full English narration covering Dairy Intake, Farmer Passbooks & Store POS.",
      },
      hi: {
        code: "hi",
        label: "Hindi",
        nativeLabel: "हिंदी",
        src: "/videos/Milkify_Animated_Promo_Hindi.mp4",
        title: "मिल्कीफाय स्मार्ट डेयरी इकोसिस्टम (हिंदी)",
        note: "दूध संकलन, ऑटोमैटिक रेट चार्ट, किसान पासबुक और स्मार्ट स्टोर की संपूर्ण हिंदी जानकारी।",
      },
      mr: {
        code: "mr",
        label: "Marathi",
        nativeLabel: "मराठी",
        src: "/videos/Milkify_Animated_Promo_Marathi.mp4",
        title: "मिल्कीफाय स्मार्ट डेअरी इकोसिस्टम (मराठी)",
        note: "सकाळ-संध्याकाळ दूध संकलन, पारदर्शक पेमेंट आणि डिजिटल स्टोअरची संपूर्ण मराठी माहिती।",
      },
    },
    highlights: [
      "Available in English, हिंदी (Hindi) & मराठी (Marathi)",
      "Visual walkthrough of dairy shift collection & digital passbooks",
      "Shows offline-friendly rural store POS & Milk-Pay integration",
    ],
    chapters: [
      { label: "Dairy Intake", seconds: 0 },
      { label: "Farmer App", seconds: 12 },
      { label: "Smart Store", seconds: 24 },
    ],
    location: "English • हिंदी • मराठी",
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
      "Multilingual farmer-friendly UI breakdown",
    ],
    location: "Verified Member Network",
  },
];

const FILTER_TABS = [
  { id: "all", label: "All Media", count: GALLERY_ITEMS.length },
  { id: "videos", label: "All Videos", count: GALLERY_ITEMS.filter((i) => i.type === "video").length },
  { id: "operations", label: "Dairy Operations", count: GALLERY_ITEMS.filter((i) => i.category === "operations").length },
  { id: "store", label: "Store & Craft", count: GALLERY_ITEMS.filter((i) => i.category === "store").length },
];

function formatMediaTime(secs = 0) {
  const s = Math.max(0, Math.floor(secs || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? "0" : ""}${rem}`;
}

export default function MilkifyMediaGallery({
  fullPageMode = false,
  initialLanguage = "en",
}) {
  const [activeFilter, setActiveFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(GALLERY_ITEMS[0].id);
  const [selectedLang, setSelectedLang] = useState(initialLanguage);

  const stageVideoRef = useRef(null);
  const lightboxDialogRef = useRef(null);
  const lightboxVideoRef = useRef(null);
  const pendingSeekRef = useRef(null);

  const [isBuffering, setIsBuffering] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  // Sync external initialLanguage updates when passed from /gallery top bar
  useEffect(() => {
    setSelectedLang(initialLanguage);
  }, [initialLanguage]);

  const visibleItems = useMemo(() => {
    if (activeFilter === "all") return GALLERY_ITEMS;
    return GALLERY_ITEMS.filter((it) => it.category === activeFilter);
  }, [activeFilter]);

  const activeItem = useMemo(() => {
    return visibleItems.find((it) => it.id === selectedId) || visibleItems[0] || GALLERY_ITEMS[0];
  }, [visibleItems, selectedId]);

  const activeIndex = useMemo(() => {
    const idx = visibleItems.findIndex((it) => it.id === activeItem.id);
    return idx >= 0 ? idx : 0;
  }, [visibleItems, activeItem]);

  // Resolve active video source + title when an item supports multiple languages
  const activeLangVariant = activeItem.languages?.[selectedLang] || null;
  const activeSrc = activeLangVariant ? activeLangVariant.src : activeItem.src;
  const activeTitle = activeLangVariant ? activeLangVariant.title : activeItem.title;
  const activeSubtitle = activeLangVariant ? activeLangVariant.note : activeItem.subtitle;

  // Force clean reload whenever video source changes
  useEffect(() => {
    setVideoError(false);
    if (activeItem.type !== "video") {
      setIsBuffering(false);
      return;
    }
    setIsBuffering(true);
    const vid = stageVideoRef.current;
    if (vid) {
      try {
        vid.load();
      } catch {}
    }
  }, [activeSrc, activeItem.type]);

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

  // Keyboard Left/Right navigation inside Lightbox
  useEffect(() => {
    if (!isLightboxOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLightboxOpen, activeIndex, visibleItems]);

  const goPrev = () => {
    pendingSeekRef.current = null;
    const prevIdx = (activeIndex - 1 + visibleItems.length) % visibleItems.length;
    setSelectedId(visibleItems[prevIdx].id);
  };

  const goNext = () => {
    pendingSeekRef.current = null;
    const nextIdx = (activeIndex + 1) % visibleItems.length;
    setSelectedId(visibleItems[nextIdx].id);
  };

  const handleSwitchLanguage = (langCode) => {
    if (langCode === selectedLang) return;
    const vid = stageVideoRef.current;
    // Preserve current position & play state when toggling EN / HI / MR
    if (vid && activeItem.languages) {
      pendingSeekRef.current = {
        time: vid.currentTime || 0,
        shouldPlay: !vid.paused,
      };
    }
    setSelectedLang(langCode);
  };

  const handleJumpChapter = (seconds) => {
    const vid = stageVideoRef.current;
    if (!vid) return;
    const attemptPlay = () => {
      vid.currentTime = Math.min(seconds, vid.duration || seconds);
      vid.play().catch(() => {
        vid.muted = true;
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

  const selectCategoryFilter = (catId) => {
    pendingSeekRef.current = null;
    setActiveFilter(catId);
    const matches = catId === "all" ? GALLERY_ITEMS : GALLERY_ITEMS.filter((i) => i.category === catId);
    if (matches.length > 0 && !matches.some((m) => m.id === selectedId)) {
      setSelectedId(matches[0].id);
    }
  };

  return (
    <section
      id="gallery"
      aria-label="Milkify Video & Photo Showcase Gallery"
      className={`${fullPageMode ? "py-8 sm:py-12" : "py-14 sm:py-20 border-t border-slate-200/80 dark:border-slate-800/70"} relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-emerald-50/30 dark:from-[#060b14] dark:via-slate-950 dark:to-[#07111b]`}
    >
      {/* Subtle Ambient Background Glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-blue-500/10 blur-3xl" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-7">
        {/* Section Header + Category Filter Pills */}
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
                  Open Dedicated Gallery Page <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
            <h2 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-[1.1]">
              Watch{" "}
              <span className="bg-gradient-to-r from-emerald-600 via-teal-500 to-blue-600 bg-clip-text text-transparent">
                Milkify In Your Language
              </span>
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
              Watch all Milkify product reels in <strong className="text-slate-800 dark:text-slate-200">English, हिंदी &amp; मराठी</strong> alongside high-resolution dairy collection and village smart-store photography.
            </p>
          </div>

          {/* Interactive Category Tabs */}
          <div
            role="tablist"
            aria-label="Gallery media categories"
            className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 shadow-xs self-start lg:self-auto"
          >
            {FILTER_TABS.map((tab) => {
              const isSelected = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => selectCategoryFilter(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/20"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                      isSelected ? "bg-white/20 text-white" : "bg-slate-200 dark:bg-slate-800 text-slate-500"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Theater Stage: 7-col Media Player + 5-col Story Deck */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-white dark:bg-slate-900/95 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-4 sm:p-6 shadow-xl shadow-slate-900/5">
          {/* Left 7 Cols: Language Switcher Bar + Native Controls Media Viewport */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            {/* Multi-Language Audio / Video Track Switcher Bar (Always crisp and visible when supported) */}
            {activeItem.languages && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-900">
                <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
                  <Languages className="w-4 h-4 shrink-0" />
                  <span>Select Video Language:</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Video language selector">
                  {Object.values(activeItem.languages).map((lang) => {
                    const active = selectedLang === lang.code;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => handleSwitchLanguage(lang.code)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer border ${
                          active
                            ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                            : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-500"
                        }`}
                      >
                        {lang.nativeLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Top Action Strip (Outside video frame so it never covers video controls) */}
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold">
                {activeItem.type === "video" ? (
                  <Film className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <ImageIcon className="w-3.5 h-3.5 text-sky-600" />
                )}
                {activeItem.tag}
                {activeLangVariant ? ` • ${activeLangVariant.nativeLabel}` : ` • ${activeItem.duration}`}
              </span>

              <button
                type="button"
                onClick={() => setIsLightboxOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 dark:bg-slate-800 hover:bg-emerald-600 text-white font-bold transition cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                Fullscreen Cinema
              </button>
            </div>

            {/* Clean Aspect-Video Viewport */}
            <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black border border-slate-200 dark:border-slate-800 shadow-inner">
              {activeItem.type === "video" ? (
                <>
                  <video
                    key={activeSrc}
                    ref={stageVideoRef}
                    src={activeSrc}
                    poster={activeItem.poster}
                    controls
                    controlsList="nodownload"
                    playsInline
                    preload="auto"
                    onLoadStart={() => {
                      setIsBuffering(true);
                      setVideoError(false);
                    }}
                    onLoadedMetadata={(e) => {
                      setIsBuffering(false);
                      if (pendingSeekRef.current) {
                        const { time, shouldPlay } = pendingSeekRef.current;
                        pendingSeekRef.current = null;
                        e.currentTarget.currentTime = Math.min(time, e.currentTarget.duration || time);
                        if (shouldPlay) {
                          e.currentTarget.play().catch(() => {
                            e.currentTarget.muted = true;
                            e.currentTarget.play().catch(() => {});
                          });
                        }
                      }
                    }}
                    onCanPlay={() => setIsBuffering(false)}
                    onPlaying={() => setIsBuffering(false)}
                    onWaiting={() => setIsBuffering(true)}
                    onError={() => {
                      setIsBuffering(false);
                      setVideoError(true);
                    }}
                    className="w-full h-full object-contain bg-black"
                  >
                    <source src={activeSrc} type="video/mp4" />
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
                <div className="relative w-full h-full group cursor-pointer" onClick={() => setIsLightboxOpen(true)}>
                  <img
                    src={activeSrc}
                    alt={activeTitle}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                  <div className="absolute bottom-3 right-3 px-3 py-1.5 rounded-xl bg-black/70 text-white text-[11px] font-bold flex items-center gap-1.5">
                    <Maximize2 className="w-3.5 h-3.5 text-emerald-400" />
                    Click to Inspect Fullscreen
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right 5 Cols: Rich Narrative Description & Interactive Chapter / Controls */}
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
                  {activeTitle}
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
                  {activeSubtitle}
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
                    <li key={hl} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{hl}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Interactive Video Chapters */}
              {activeItem.type === "video" && activeItem.chapters?.length > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Jump to Video Moment
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {activeItem.chapters.map((ch) => (
                      <button
                        key={ch.label}
                        type="button"
                        onClick={() => handleJumpChapter(ch.seconds)}
                        className="px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-600 hover:text-white border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold transition cursor-pointer"
                      >
                        {formatMediaTime(ch.seconds)} • {ch.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Controls Row */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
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
                Fullscreen View
              </button>
            </div>
          </div>
        </div>

        {/* All Media Cards Grid (Displays ALL 4 Video entries — including Multi-Lang — & ALL 4 Photos) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-3.5">
          {visibleItems.map((item, idx) => {
            const isSelected = item.id === activeItem.id;
            const thumbTitle = item.languages?.[selectedLang]?.title || item.title;
            return (
              <div
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedId(item.id);
                  }
                }}
                className={`group text-left rounded-2xl overflow-hidden border transition-all duration-300 cursor-pointer bg-white dark:bg-slate-900 ${
                  isSelected
                    ? "border-emerald-500 ring-2 ring-emerald-500/30 shadow-lg -translate-y-0.5"
                    : "border-slate-200 dark:border-slate-800 hover:border-emerald-400/60 hover:-translate-y-0.5"
                }`}
              >
                <div className="relative aspect-video bg-slate-900 overflow-hidden">
                  <img
                    src={item.type === "video" ? item.poster : item.src}
                    alt={thumbTitle}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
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
                    {item.languages && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-500 text-white text-[9px] font-black">
                        EN | हिं | म
                      </span>
                    )}
                  </div>
                  <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[10px] text-white/90">
                    <span className="font-bold truncate">{item.tag}</span>
                    <span className="font-mono font-bold">#{String(idx + 1).padStart(2, "0")}</span>
                  </div>
                </div>
                <div className="p-3 space-y-2">
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white line-clamp-1">
                    {thumbTitle}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                    {item.description}
                  </p>
                  {/* Inline language quick-pills right inside the Multi-Language playlist card */}
                  {item.languages && (
                    <div className="flex flex-wrap gap-1 pt-1" onClick={(e) => e.stopPropagation()}>
                      {Object.values(item.languages).map((lang) => (
                        <button
                          key={lang.code}
                          type="button"
                          onClick={() => {
                            setSelectedId(item.id);
                            setSelectedLang(lang.code);
                          }}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition cursor-pointer ${
                            isSelected && selectedLang === lang.code
                              ? "bg-emerald-600 text-white border-emerald-600"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-500"
                          }`}
                        >
                          {lang.nativeLabel}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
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
              <h4 className="font-extrabold text-sm sm:text-base truncate">{activeTitle}</h4>
            </div>

            <div className="flex items-center gap-2">
              {activeItem.languages &&
                Object.values(activeItem.languages).map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => setSelectedLang(lang.code)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                      selectedLang === lang.code
                        ? "bg-emerald-600 text-white"
                        : "bg-white/10 text-slate-200 hover:bg-white/20"
                    }`}
                  >
                    {lang.nativeLabel}
                  </button>
                ))}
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

          <div className="relative aspect-video bg-black flex items-center justify-center">
            {isLightboxOpen &&
              (activeItem.type === "video" ? (
                <video
                  key={`lb-${activeSrc}`}
                  ref={lightboxVideoRef}
                  src={activeSrc}
                  poster={activeItem.poster}
                  controls
                  autoPlay
                  playsInline
                  preload="auto"
                  className="w-full h-full object-contain"
                >
                  <source src={activeSrc} type="video/mp4" />
                </video>
              ) : (
                <img
                  src={activeSrc}
                  alt={activeTitle}
                  className="w-full h-full object-contain"
                />
              ))}
          </div>

          <div className="px-5 py-3.5 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-300">
            <p className="line-clamp-2">{activeItem.description}</p>
            <div className="flex items-center gap-2 shrink-0">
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
      </dialog>
    </section>
  );
}

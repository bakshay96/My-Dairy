/* eslint-disable @next/next/no-img-element */
"use client";

import { useState, useEffect, useMemo, useRef, useCallback, useId } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import api from "@/lib/api";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Loader2, Search, X, TrendingUp, Sun, Moon,
  Droplet, Layers, Beaker, Gauge, Calculator,
  Users, CheckCircle2, Clock, Sparkles, MapPin, Phone,
  ChevronRight, ChevronLeft, ChevronUp, ChevronDown,
  History, RefreshCw, PanelRightClose, PanelRightOpen
} from "lucide-react";
import { formatRupees, formatIndianDate, cn } from "@/lib/utils";
import { toast } from "@/lib/toast";

const formSchema = z.object({
  farmerId: z.string().min(1, "Please select a farmer"),
  category: z.enum(["cow", "buffalo", "goat", "sheep"]),
  fat: z.coerce.number({ invalid_type_error: "FAT is required" }).min(1.0, "Min 1.0").max(20.0, "Max 20.0"),
  snf: z.coerce.number().min(0).max(15.0).default(0),
  degree: z.coerce.number().min(0).max(35.0).default(0),
  litter: z.coerce.number({ invalid_type_error: "Quantity is required" }).min(0.1, "Min 0.1L").max(1000, "Max 1000L"),
  shift: z.enum(["morning", "evening"]),
});

const CATEGORY_EMOJI = { cow: "🐄", buffalo: "🐃", goat: "🐐", sheep: "🐑" };

const CATEGORY_OPTIONS = [
  { key: "cow", label: "Cow", emoji: "🐄" },
  { key: "buffalo", label: "Buffalo", emoji: "🐃" },
  { key: "goat", label: "Goat", emoji: "🐐" },
  { key: "sheep", label: "Sheep", emoji: "🐑" },
];

function isRecentlyAdded(createdAt) {
  if (!createdAt) return false;
  const ageMs = Date.now() - new Date(createdAt).getTime();
  return ageMs >= 0 && ageMs <= 7 * 24 * 60 * 60 * 1000;
}

export default function AddMilkForm() {
  const [loading, setLoading] = useState(false);
  const [allFarmers, setAllFarmers] = useState([]);
  const [farmersLoading, setFarmersLoading] = useState(true);
  const [activeRates, setActiveRates] = useState({});
  const [ratesLoading, setRatesLoading] = useState(true);
  const [noRateError, setNoRateError] = useState("");

  const [recentEntries, setRecentEntries] = useState([]);
  const [entriesLoading, setEntriesLoading] = useState(true);

  const [farmerSearch, setFarmerSearch] = useState("");
  const [selectedFarmer, setSelectedFarmer] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [submitError, setSubmitError] = useState("");

  // Right-side panel filters & squeeze / big-view layout state
  const [customerTab, setCustomerTab] = useState("recent"); // "recent" | "pending" | "all"
  const [panelSearch, setPanelSearch] = useState("");
  const [isSidePanelOpen, setIsSidePanelOpen] = useState(true);
  const [isCustomersExpanded, setIsCustomersExpanded] = useState(true);
  const [isEntriesExpanded, setIsEntriesExpanded] = useState(true);

  const sidePanelId = useId();
  const customersBodyId = useId();
  const entriesBodyId = useId();

  useEffect(() => {
    try {
      const saved = localStorage.getItem("milkify_addmilk_sidepanel");
      if (saved === "closed") setIsSidePanelOpen(false);
    } catch {}
  }, []);

  const toggleSidePanel = () => {
    setIsSidePanelOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("milkify_addmilk_sidepanel", next ? "open" : "closed");
      } catch {}
      return next;
    });
  };

  const containerRef = useRef(null);
  const fatInputRef = useRef(null);

  const defaultShift = new Date().getHours() < 12 ? "morning" : "evening";

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      category: "cow",
      fat: "",
      snf: "",
      degree: "",
      litter: "",
      farmerId: "",
      shift: defaultShift,
    },
  });

  const watchCategory = form.watch("category");
  const watchFat = form.watch("fat");
  const watchLitter = form.watch("litter");
  const watchShift = form.watch("shift");
  const watchDegree = form.watch("degree");
  const watchSnf = form.watch("snf");

  const calculatedSnf = useMemo(() => {
    const f = parseFloat(watchFat) || 0;
    const s = parseFloat(watchSnf) || 0;
    const d = parseFloat(watchDegree) || 0;
    if (s > 0) return s;
    if (d > 0) {
      return parseFloat(((d / 4) + (0.21 * f) + 0.36).toFixed(2));
    }
    return 0;
  }, [watchFat, watchSnf, watchDegree]);

  const calculatedRate = useMemo(() => {
    const config = activeRates[watchCategory];
    if (!config) return 0;
    const fat = parseFloat(watchFat) || 0;
    const snf = calculatedSnf;
    const baseRate = parseFloat(config.baseRate) || 0;
    const baseFat = parseFloat(config.baseFat) || 0;
    const baseSnf = parseFloat(config.baseSnf) || 0;
    const fatPointValue = parseFloat(config.fatPointValue) || 0;
    const snfPointValue = parseFloat(config.snfPointValue) || 0;

    const fatDiff = Math.round((fat - baseFat) * 10);
    const snfDiff = Math.round((snf - baseSnf) * 10);

    const rate = baseRate + (fatDiff * fatPointValue) + (snfDiff * snfPointValue);
    return Math.max(0, parseFloat(rate.toFixed(4)));
  }, [watchCategory, watchFat, calculatedSnf, activeRates]);

  const previewAmount = useMemo(() => {
    if (!watchFat || !watchLitter || !activeRates[watchCategory]) return null;
    const rate = calculatedRate;
    const litter = parseFloat(watchLitter) || 0;
    return parseFloat((rate * litter).toFixed(2));
  }, [watchFat, watchLitter, calculatedRate, watchCategory, activeRates]);

  const fetchRecentEntries = useCallback(async () => {
    try {
      const mRes = await api.get("/milk/get?page=1&pageSize=6");
      const list = mRes.data?.milkcollections || [];
      setRecentEntries(list.filter((item) => item.isActive !== false).slice(0, 5));
    } catch {
      // keep existing entries silently if network glitches
    } finally {
      setEntriesLoading(false);
    }
  }, []);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [fRes, rRes] = await Promise.all([api.get("/farmer"), api.get("/rates")]);
        setAllFarmers(fRes.data?.farmers || fRes.data || []);
        const rates = rRes.data?.data || rRes.data || [];
        const map = {};
        rates.forEach((r) => { map[r.animalType] = r; });
        setActiveRates(map);
      } catch (e) {
        console.error("Data load error:", e);
      } finally {
        setFarmersLoading(false);
        setRatesLoading(false);
      }
    };
    loadData();
    fetchRecentEntries();
  }, [fetchRecentEntries]);

  useEffect(() => {
    if (!ratesLoading) {
      setNoRateError(activeRates[watchCategory] ? "" : `No rate configured for "${watchCategory}".`);
    }
  }, [watchCategory, activeRates, ratesLoading]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Sort farmers newest-first so recently added customers appear at the top
  const sortedRecentFarmers = useMemo(() => {
    return [...allFarmers].sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
  }, [allFarmers]);

  const filteredFarmers = useMemo(() => {
    const q = farmerSearch.toLowerCase().trim();
    if (!q) return sortedRecentFarmers;
    return sortedRecentFarmers.filter(
      (f) =>
        f.name?.toLowerCase().includes(q) ||
        String(f.mobile || "").includes(q) ||
        (f.memberId || f.farmerMemberId || "").toLowerCase().includes(q) ||
        (f.village || f.address || "").toLowerCase().includes(q)
    );
  }, [sortedRecentFarmers, farmerSearch]);

  // Right panel filtered customer list
  const panelCustomers = useMemo(() => {
    let base = sortedRecentFarmers;
    if (customerTab === "pending") {
      base = base.filter((f) => !(watchShift === "morning" ? f.submittedMorning : f.submittedEvening));
    } else if (customerTab === "recent") {
      base = base.slice(0, 12);
    }

    const q = panelSearch.toLowerCase().trim();
    if (!q) return base;
    return sortedRecentFarmers.filter(
      (f) =>
        f.name?.toLowerCase().includes(q) ||
        String(f.mobile || "").includes(q) ||
        (f.memberId || f.farmerMemberId || "").toLowerCase().includes(q) ||
        (f.village || f.address || "").toLowerCase().includes(q)
    );
  }, [sortedRecentFarmers, customerTab, panelSearch, watchShift]);

  // Shift collection stats for header progress bar
  const shiftStats = useMemo(() => {
    const total = allFarmers.length;
    const submitted = allFarmers.filter((f) =>
      watchShift === "morning" ? f.submittedMorning : f.submittedEvening
    ).length;
    const pending = Math.max(0, total - submitted);
    const percent = total > 0 ? Math.round((submitted / total) * 100) : 0;
    return { total, submitted, pending, percent };
  }, [allFarmers, watchShift]);

  const handleSelectFarmer = (farmer, shouldFocusFat = false) => {
    setSelectedFarmer(farmer);
    form.setValue("farmerId", farmer._id, { shouldValidate: true });
    setFarmerSearch("");
    setShowSuggestions(false);
    setSubmitError("");
    if (shouldFocusFat) {
      setTimeout(() => {
        fatInputRef.current?.focus();
      }, 60);
    }
  };

  const onSubmit = async (values) => {
    setLoading(true);
    setSuccessMsg("");
    setSubmitError("");
    try {
      const finalSnf = parseFloat(values.snf) || calculatedSnf;
      const payload = {
        ...values,
        snf: finalSnf,
      };
      const res = await api.post(`/milk/${values.farmerId}`, payload);
      const savedMilk = res.data?.milk;
      const amount = savedMilk?.calculatedAmount || previewAmount || 0;

      const successText = `✓ ${values.litter}L added to ${selectedFarmer.name}'s account. Total: ${formatRupees(amount)}`;
      setSuccessMsg(successText);
      toast.success("Milk entry added");

      setAllFarmers((prev) =>
        prev.map((f) =>
          f._id === values.farmerId
            ? {
                ...f,
                submittedMorning: values.shift === "morning" ? true : f.submittedMorning,
                submittedEvening: values.shift === "evening" ? true : f.submittedEvening,
              }
            : f
        )
      );

      if (savedMilk) {
        setRecentEntries((prev) => [
          {
            ...savedMilk,
            farmerId: {
              _id: selectedFarmer._id,
              name: selectedFarmer.name,
              mobile: selectedFarmer.mobile,
            },
          },
          ...prev,
        ].slice(0, 5));
      }
      fetchRecentEntries();

      form.reset({
        category: values.category,
        fat: "",
        snf: "",
        degree: "",
        litter: "",
        farmerId: "",
        shift: values.shift,
      });
      setSelectedFarmer(null);
      setTimeout(() => setSuccessMsg(""), 6000);
    } catch (error) {
      setSubmitError(error.response?.data?.message || "Failed to submit milk entry");
      toast.error("Failed to record entry");
    } finally {
      setLoading(false);
    }
  };

  const currentRate = activeRates[watchCategory];
  const canSubmit = !loading && !!selectedFarmer && !!watchFat && !!watchLitter && !noRateError;
  const fatRegister = form.register("fat");

  return (
    <div className="w-full max-w-6xl mx-auto space-y-5">
      {/* ── Top Collection Desk Status Strip ───────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-4 sm:px-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-primary to-blue-600 text-white flex items-center justify-center shadow-md shadow-primary/20 shrink-0">
            {watchShift === "morning" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-white">
                Milk Collection Desk
              </h1>
              <span
                className={cn(
                  "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border",
                  watchShift === "morning"
                    ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/50"
                    : "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/50"
                )}
              >
                {watchShift === "morning" ? "☀️ Morning Shift" : "🌙 Evening Shift"}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Select a farmer from search or the recent customer list to record daily milk entry.
            </p>
          </div>
        </div>

        {/* Live Shift Coverage Progress + View Toggle */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
          <div className="flex-1 sm:min-w-[210px] bg-slate-50/90 dark:bg-slate-800/60 px-3.5 py-2.5 rounded-xl border border-slate-200/70 dark:border-slate-700/70">
            <div className="flex items-center justify-between text-[11px] font-bold mb-1.5">
              <span className="text-slate-600 dark:text-slate-300 capitalize">{watchShift} Progress</span>
              <span className="text-primary font-black tabular-nums">
                {shiftStats.submitted}/{shiftStats.total} ({shiftStats.percent}%)
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary to-emerald-500 transition-all duration-500"
                style={{ width: `${shiftStats.percent}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={toggleSidePanel}
            aria-expanded={isSidePanelOpen}
            aria-controls={sidePanelId}
            className={cn(
              "inline-flex items-center gap-1.5 h-10 px-3 rounded-xl text-xs font-bold border transition-all duration-200 shrink-0 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
              isSidePanelOpen
                ? "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-primary/40 hover:text-primary"
                : "bg-primary/10 border-primary/30 text-primary shadow-xs hover:bg-primary/15"
            )}
            title={isSidePanelOpen ? "Hide right containers for Big Form View" : "Show Recent Customers & Entries"}
          >
            {isSidePanelOpen ? (
              <>
                <PanelRightClose className="h-4 w-4" />
                <span>Big Form View</span>
              </>
            ) : (
              <>
                <PanelRightOpen className="h-4 w-4" />
                <span>Show Customers &amp; Entries</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── Main Responsive Split View with Interactive Toggle Seam ───────── */}
      <div className="flex flex-col lg:flex-row gap-5 lg:gap-0 items-stretch lg:items-start">
        {/* ══ LEFT COLUMN: Add Milk Collection Form (Expands smoothly when right panel is closed) ═ */}
        <div
          className={cn(
            "w-full min-w-0 transition-all duration-300 ease-in-out motion-reduce:transition-none",
            isSidePanelOpen ? "lg:flex-1 lg:pr-2.5" : "lg:flex-1 lg:pr-1.5"
          )}
        >
          <Card className="overflow-hidden border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-lg bg-white dark:bg-slate-900 transition-colors duration-300">
            {/* Header Section */}
            <CardHeader className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-slate-50/90 via-blue-50/30 to-slate-50/90 dark:from-slate-800/40 dark:via-slate-800/20 dark:to-slate-800/40">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-primary/10 text-primary">
                    <Droplet className="h-4 w-4 sm:h-5 sm:w-5" />
                  </div>
                  <div>
                    <h2 className="text-xs sm:text-sm font-black uppercase tracking-widest text-slate-800 dark:text-slate-100">
                      {watchShift} Collection Entry
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Auto rate &amp; SNF pricing enabled
                    </p>
                  </div>
                </div>
                {currentRate && (
                  <div className="flex flex-col items-end animate-in fade-in slide-in-from-right-1 text-right bg-white/80 dark:bg-slate-900/70 px-3 py-1.5 rounded-xl border border-slate-200/70 dark:border-slate-700/70">
                    <div className="flex items-center gap-1 text-primary">
                      <TrendingUp className="h-3 w-3" />
                      <span className="text-[10px] font-black uppercase tracking-widest">
                        {CATEGORY_EMOJI[watchCategory]} {watchCategory} Rate Chart
                      </span>
                    </div>
                    <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200 leading-none mt-1 tabular-nums">
                      Base: {formatRupees(currentRate.baseRate)}{" "}
                      <span className="text-[10px] opacity-75 font-medium">
                        (F:{currentRate.baseFat}% / S:{currentRate.baseSnf}%)
                      </span>
                    </p>
                  </div>
                )}
              </div>
            </CardHeader>

            <CardContent className="p-4 sm:p-6">
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                {/* 1. Farmer Selection */}
                <div className="space-y-1.5" ref={containerRef}>
                  <div className="flex items-center justify-between px-1">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                      1. Farmer Info *
                    </label>
                    {!selectedFarmer && (
                      <span className="text-[10px] font-medium text-primary hidden sm:inline">
                        Tip: Click any customer on the right panel to select fast
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    {!selectedFarmer ? (
                      <>
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search by Farmer ID (e.g. MI-FAR-0001), name or mobile..."
                          value={farmerSearch}
                          onFocus={() => setShowSuggestions(true)}
                          onKeyDown={(e) => {
                            if (e.key === "Escape") setShowSuggestions(false);
                          }}
                          onChange={(e) => {
                            setFarmerSearch(e.target.value);
                            setShowSuggestions(true);
                          }}
                          className="w-full h-11 bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-4 text-sm font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-primary/25 focus:border-primary outline-none transition-all"
                        />
                        {showSuggestions && (
                          <div className="absolute z-[100] w-full mt-1.5 bg-white dark:bg-slate-800 border-2 border-primary/20 rounded-xl shadow-2xl max-h-64 overflow-y-auto overscroll-contain">
                            {farmersLoading ? (
                              <div className="p-8 flex items-center justify-center gap-2 text-slate-400">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                <span className="text-xs font-bold italic">Loading farmers...</span>
                              </div>
                            ) : filteredFarmers.length > 0 ? (
                              filteredFarmers.map((f) => {
                                const doneToday = watchShift === "morning" ? f.submittedMorning : f.submittedEvening;
                                return (
                                  <button
                                    type="button"
                                    key={f._id}
                                    onMouseDown={(e) => {
                                      e.preventDefault();
                                      handleSelectFarmer(f, true);
                                    }}
                                    className="w-full px-4 py-3 text-left hover:bg-primary/5 dark:hover:bg-primary/10 border-b last:border-0 border-slate-100 dark:border-slate-700 transition-colors group/row cursor-pointer"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="flex items-center gap-2.5 min-w-0">
                                        <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                                          {f.profilePhoto ? (
                                            <img src={f.profilePhoto} alt={f.name} className="h-full w-full object-cover" />
                                          ) : (
                                            f.name?.charAt(0)?.toUpperCase()
                                          )}
                                        </div>
                                        <div className="min-w-0">
                                          <div className="flex items-center gap-2 flex-wrap">
                                            <p className="font-bold text-sm text-slate-900 dark:text-white truncate">{f.name}</p>
                                            {(f.memberId || f.farmerMemberId) && (
                                              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                                                {f.memberId || f.farmerMemberId}
                                              </span>
                                            )}
                                            {doneToday && (
                                              <span className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 text-[9px] px-1.5 py-0.5 rounded font-black tracking-widest uppercase">
                                                Submitted
                                              </span>
                                            )}
                                          </div>
                                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                            {f.mobile}{f.village ? ` • ${f.village}` : ""}
                                          </p>
                                        </div>
                                      </div>
                                      <div className="text-[10px] font-bold text-primary bg-primary/10 group-hover/row:bg-primary group-hover/row:text-white px-2.5 py-1 rounded-lg transition-colors uppercase tracking-widest shrink-0">
                                        Select
                                      </div>
                                    </div>
                                  </button>
                                );
                              })
                            ) : (
                              <div className="p-4 text-center text-slate-400 text-xs italic">No results found...</div>
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="flex items-center justify-between min-h-[52px] px-3.5 py-2 bg-gradient-to-r from-primary/10 via-blue-50/70 to-indigo-50/50 dark:from-primary/15 dark:via-slate-800 dark:to-slate-800 border-2 border-primary/30 rounded-xl shadow-xs animate-in fade-in zoom-in-95 duration-200">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-9 w-9 rounded-xl bg-primary text-white flex items-center justify-center font-black text-sm shadow-sm overflow-hidden shrink-0">
                            {selectedFarmer.profilePhoto ? (
                              <img src={selectedFarmer.profilePhoto} alt={selectedFarmer.name} className="h-full w-full object-cover" />
                            ) : (
                              selectedFarmer.name.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                                {selectedFarmer.name}
                              </span>
                              {(selectedFarmer.memberId || selectedFarmer.farmerMemberId) && (
                                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-white/90 dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                                  {selectedFarmer.memberId || selectedFarmer.farmerMemberId}
                                </span>
                              )}
                              {(watchShift === "morning" ? selectedFarmer.submittedMorning : selectedFarmer.submittedEvening) && (
                                <span className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 text-[9px] px-1.5 py-0.5 rounded font-black tracking-widest uppercase shrink-0">
                                  ✓ Submitted
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                              📱 {selectedFarmer.mobile}{selectedFarmer.village ? ` • 📍 ${selectedFarmer.village}` : ""}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedFarmer(null);
                            form.setValue("farmerId", "");
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors shrink-0"
                          title="Change Farmer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <Separator className="opacity-60" />

                {/* 2. Animal Category Pills & Shift Toggle */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                  <div className="sm:col-span-8 space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 ml-1">
                      2. Animal Type
                    </label>
                    <div
                      role="radiogroup"
                      aria-label="Animal category"
                      className="grid grid-cols-4 gap-2"
                    >
                      {CATEGORY_OPTIONS.map((opt) => {
                        const isActive = watchCategory === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            role="radio"
                            aria-checked={isActive}
                            onClick={() => form.setValue("category", opt.key, { shouldValidate: true })}
                            className={cn(
                              "flex flex-col items-center justify-center py-2 px-1.5 rounded-xl border text-center transition-all duration-150 cursor-pointer active:scale-95",
                              isActive
                                ? "bg-primary/10 border-primary text-primary shadow-sm ring-2 ring-primary/20 font-extrabold"
                                : "bg-slate-50/80 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary/40 hover:bg-slate-100/70 dark:hover:bg-slate-800 font-semibold"
                            )}
                          >
                            <span className="text-lg leading-none mb-1">{opt.emoji}</span>
                            <span className="text-[10px] uppercase tracking-wider">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                    {currentRate && (
                      <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 leading-snug ml-1">
                        Base: {formatRupees(currentRate.baseRate)} (F:{currentRate.baseFat}% / S:{currentRate.baseSnf}%) • Diff: +{formatRupees(currentRate.fatPointValue)}/Fat, +{formatRupees(currentRate.snfPointValue)}/SNF (per 0.1%)
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-4 space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 ml-1">
                      Shift
                    </label>
                    <div className="flex bg-slate-100 dark:bg-slate-800/60 p-1 rounded-xl h-[58px] border border-slate-200/70 dark:border-slate-700/70">
                      <button
                        type="button"
                        onClick={() => form.setValue("shift", "morning")}
                        className={cn(
                          "flex-1 flex flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-black uppercase transition-all",
                          watchShift === "morning"
                            ? "bg-white dark:bg-slate-700 text-amber-600 dark:text-amber-300 shadow-sm"
                            : "text-slate-400 hover:text-slate-600"
                        )}
                      >
                        <Sun className="h-3.5 w-3.5" />
                        <span>MOR</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => form.setValue("shift", "evening")}
                        className={cn(
                          "flex-1 flex flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-black uppercase transition-all",
                          watchShift === "evening"
                            ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm"
                            : "text-slate-400 hover:text-slate-600"
                        )}
                      >
                        <Moon className="h-3.5 w-3.5" />
                        <span>EVE</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* 3. Fat & Liters */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 ml-1">
                      3. Fat % *
                    </label>
                    <div className="relative">
                      <Layers className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type="number"
                        step="0.1"
                        placeholder="0.0"
                        {...fatRegister}
                        ref={(el) => {
                          fatRegister.ref(el);
                          fatInputRef.current = el;
                        }}
                        className="w-full h-12 bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-9 text-base font-bold tabular-nums text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">%</span>
                    </div>
                    {form.formState.errors.fat && (
                      <p className="text-[10px] font-semibold text-red-500 ml-1">{form.formState.errors.fat.message}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 ml-1">
                      Liters *
                    </label>
                    <div className="relative">
                      <Droplet className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        {...form.register("litter")}
                        className="w-full h-12 bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-9 text-base font-bold tabular-nums text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">L</span>
                    </div>
                    {form.formState.errors.litter && (
                      <p className="text-[10px] font-semibold text-red-500 ml-1">{form.formState.errors.litter.message}</p>
                    )}
                  </div>
                </div>

                {/* 4. SNF & CLR */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between ml-1">
                      <label className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                        SNF (Optional)
                      </label>
                      {watchDegree > 0 && parseFloat(watchSnf || 0) === 0 && (
                        <span className="text-[10px] font-bold text-primary">
                          Auto: {calculatedSnf}%
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <Beaker className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type="number"
                        step="0.01"
                        placeholder={calculatedSnf > 0 ? String(calculatedSnf) : "0.0"}
                        {...form.register("snf")}
                        className="w-full h-11 bg-slate-50/70 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-11 text-sm font-bold tabular-nums text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-primary/20"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">SNF</span>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-1">
                      CLR / Degree
                    </label>
                    <div className="relative">
                      <Gauge className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type="number"
                        step="1"
                        placeholder="0"
                        {...form.register("degree")}
                        className="w-full h-11 bg-slate-50/70 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700 rounded-xl pl-10 pr-11 text-sm font-bold tabular-nums text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-primary/20"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">CLR</span>
                    </div>
                  </div>
                </div>

                {/* Status Messages */}
                {selectedFarmer && (watchShift === "morning" ? selectedFarmer.submittedMorning : selectedFarmer.submittedEvening) && (
                  <div className="p-3 bg-amber-50 dark:bg-amber-900/15 text-amber-700 dark:text-amber-400 rounded-xl text-xs font-bold border border-amber-200 dark:border-amber-900/30 animate-in fade-in zoom-in-95">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">⚠️</span>
                      Note: {selectedFarmer.name} has already submitted milk for the {watchShift} shift today.
                    </div>
                  </div>
                )}

                {noRateError && (
                  <div className="p-3 bg-red-50 dark:bg-red-900/15 text-red-600 dark:text-red-400 rounded-xl text-xs font-bold border border-red-200 dark:border-red-900/30 animate-in fade-in zoom-in-95">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-3.5 w-3.5 shrink-0" />
                      {noRateError}
                    </div>
                  </div>
                )}

                {submitError && (
                  <div className="p-3 bg-red-50 dark:bg-red-900/15 text-red-600 dark:text-red-400 rounded-xl text-xs font-bold border border-red-200 dark:border-red-900/30">
                    {submitError}
                  </div>
                )}

                {successMsg && (
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-900/15 text-emerald-700 dark:text-emerald-300 rounded-xl text-xs font-bold border border-emerald-200 dark:border-emerald-900/30 flex items-center gap-2 animate-in slide-in-from-bottom-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>{successMsg}</span>
                  </div>
                )}

                {/* Summary Preview */}
                {previewAmount !== null && currentRate && (
                  <div className="p-4 bg-gradient-to-br from-primary/5 via-blue-50/60 to-emerald-50/40 dark:from-primary/15 dark:via-slate-800/80 dark:to-slate-900 border-2 border-primary/25 rounded-2xl animate-in zoom-in-95 duration-200">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="mt-0.5 p-2 rounded-xl bg-primary/15 text-primary shrink-0">
                          <Calculator className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                            Live Pricing Breakdown
                          </div>
                          <div className="text-xs font-bold text-slate-700 dark:text-slate-200 mt-1 space-y-0.5 tabular-nums">
                            <div>
                              FAT: {watchFat || 0}%{" "}
                              <span className="text-[10px] font-normal text-slate-400">(Base: {currentRate.baseFat}%)</span>
                            </div>
                            <div>
                              SNF: {calculatedSnf}%{" "}
                              <span className="text-[10px] font-normal text-slate-400">(Base: {currentRate.baseSnf}%)</span>{" "}
                              {watchDegree > 0 && parseFloat(watchSnf || 0) === 0 && (
                                <span className="text-[10px] text-primary font-semibold">(From CLR {watchDegree})</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-xl sm:text-2xl font-black text-primary leading-none tabular-nums">
                          {formatRupees(previewAmount)}
                        </div>
                        <div className="text-[11px] font-black text-slate-700 dark:text-slate-200 mt-1 tabular-nums">
                          Rate/Ltr: {formatRupees(calculatedRate)}
                        </div>
                        <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          Qty: {watchLitter} L
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={!canSubmit}
                  className="w-full h-12 rounded-xl text-xs font-black tracking-widest uppercase text-white shadow-md active:scale-[0.99] transition-all bg-primary hover:bg-primary/90"
                >
                  {loading ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Recording Entry...</>
                  ) : noRateError ? (
                    "No Rate Set"
                  ) : (
                    "Submit Entry"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* ══ CENTER SEAM: Interactive Toggle Handle Between Form & Side Containers ══ */}
        <div className="hidden lg:flex flex-col items-center self-stretch shrink-0 px-0.5 relative">
          <div className="w-px flex-1 bg-gradient-to-b from-transparent via-slate-200 dark:via-slate-800 to-transparent" />
          <button
            type="button"
            onClick={toggleSidePanel}
            aria-expanded={isSidePanelOpen}
            aria-controls={sidePanelId}
            aria-label={isSidePanelOpen ? "Squeeze side panel for big form view" : "Expand right side customer & entries panel"}
            title={isSidePanelOpen ? "Hide right containers (Big Form View)" : "Show Recent Customers & Entries"}
            className={cn(
              "sticky top-48 z-20 flex flex-col items-center justify-center w-7 h-16 rounded-full border shadow-md transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary group",
              isSidePanelOpen
                ? "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:text-primary hover:border-primary/50 hover:bg-primary/5"
                : "bg-primary text-white border-primary shadow-primary/25 hover:bg-primary/90"
            )}
          >
            {isSidePanelOpen ? (
              <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            ) : (
              <ChevronLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            )}
          </button>
          <div className="w-px flex-1 bg-gradient-to-b from-transparent via-slate-200 dark:via-slate-800 to-transparent" />
        </div>

        {/* ══ RIGHT COLUMN: Squeezable Recent Added Customers + Recent Entries ══ */}
        <div
          id={sidePanelId}
          className={cn(
            "transition-all duration-300 ease-in-out motion-reduce:transition-none overflow-hidden",
            isSidePanelOpen
              ? "w-full lg:w-[400px] xl:w-[430px] lg:pl-2.5 shrink-0 space-y-4 lg:sticky lg:top-4 opacity-100"
              : "w-full lg:w-0 h-0 lg:h-auto opacity-0 pointer-events-none"
          )}
          aria-hidden={!isSidePanelOpen}
        >
          {isSidePanelOpen && (
            <>
              {/* Card 1: Recent Added Customers (Individually Squeezable) */}
              <Card className="overflow-hidden border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-lg bg-white dark:bg-slate-900 transition-all duration-200">
                <CardHeader className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setIsCustomersExpanded((prev) => !prev)}
                      aria-expanded={isCustomersExpanded}
                      aria-controls={customersBodyId}
                      className="flex items-center gap-2 text-left min-w-0 flex-1 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
                    >
                      <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shrink-0">
                        <Users className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-800 dark:text-slate-100 truncate group-hover:text-primary transition-colors">
                          Recent Added Customers
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {isCustomersExpanded
                            ? "Click any customer to fill farmer info"
                            : `${shiftStats.pending} pending for ${watchShift} shift`}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 tabular-nums">
                        {allFarmers.length} Total
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsCustomersExpanded((prev) => !prev)}
                        aria-expanded={isCustomersExpanded}
                        aria-controls={customersBodyId}
                        aria-label={isCustomersExpanded ? "Squeeze Recent Added Customers" : "Expand Recent Added Customers"}
                        title={isCustomersExpanded ? "Squeeze container" : "Expand container"}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        {isCustomersExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Filter Tabs + Inline Quick Search (Shown when expanded) */}
                  {isCustomersExpanded && (
                    <div className="flex flex-col gap-2 animate-in fade-in duration-150">
                      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/70">
                        {[
                          { id: "recent", label: "Recent" },
                          { id: "pending", label: `Pending (${shiftStats.pending})` },
                          { id: "all", label: "All" },
                        ].map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setCustomerTab(tab.id)}
                            className={cn(
                              "py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all",
                              customerTab === tab.id
                                ? "bg-white dark:bg-slate-700 text-primary shadow-xs"
                                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                            )}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="text"
                          value={panelSearch}
                          onChange={(e) => setPanelSearch(e.target.value)}
                          placeholder="Quick filter by name, ID or mobile..."
                          className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-8 text-xs font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                        {panelSearch && (
                          <button
                            type="button"
                            onClick={() => setPanelSearch("")}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                            aria-label="Clear filter"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </CardHeader>

                {isCustomersExpanded && (
                  <CardContent id={customersBodyId} className="p-3 animate-in fade-in duration-150">
                    {farmersLoading ? (
                      <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400">
                        <Loader2 className="h-5 w-5 animate-spin text-primary" />
                        <span className="text-xs font-medium">Loading customers...</span>
                      </div>
                    ) : panelCustomers.length === 0 ? (
                      <div className="py-10 text-center text-slate-400 text-xs">
                        <Users className="h-8 w-8 mx-auto mb-2 opacity-40" />
                        {panelSearch
                          ? "No customers match your filter."
                          : customerTab === "pending"
                          ? `All farmers have submitted for ${watchShift} shift!`
                          : "No customers registered yet."}
                      </div>
                    ) : (
                      <div className="max-h-[340px] overflow-y-auto pr-1 space-y-2">
                        {panelCustomers.map((f) => {
                          const isSelected = selectedFarmer?._id === f._id;
                          const doneToday = watchShift === "morning" ? f.submittedMorning : f.submittedEvening;
                          const memberCode = f.memberId || f.farmerMemberId;
                          const isNew = isRecentlyAdded(f.createdAt);

                          return (
                            <button
                              key={f._id}
                              type="button"
                              onClick={() => handleSelectFarmer(f, true)}
                              className={cn(
                                "w-full text-left p-3 rounded-xl border transition-all duration-150 flex items-center justify-between gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                                isSelected
                                  ? "bg-primary/10 dark:bg-primary/15 border-primary shadow-sm ring-1 ring-primary/30"
                                  : "bg-slate-50/60 dark:bg-slate-800/35 border-slate-200/80 dark:border-slate-700/70 hover:bg-white dark:hover:bg-slate-800 hover:border-primary/40 hover:shadow-xs"
                              )}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div
                                  className={cn(
                                    "h-9 w-9 rounded-xl flex items-center justify-center font-extrabold text-xs shrink-0 overflow-hidden border transition-colors",
                                    isSelected
                                      ? "bg-primary text-white border-primary"
                                      : "bg-white dark:bg-slate-900 text-primary border-slate-200 dark:border-slate-700"
                                  )}
                                >
                                  {f.profilePhoto ? (
                                    <img src={f.profilePhoto} alt={f.name} className="h-full w-full object-cover" />
                                  ) : (
                                    f.name?.charAt(0)?.toUpperCase() || "F"
                                  )}
                                </div>

                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                                      {f.name}
                                    </span>
                                    {memberCode && (
                                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800">
                                        {memberCode}
                                      </span>
                                    )}
                                    {isNew && (
                                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300">
                                        <Sparkles className="h-2.5 w-2.5" /> New
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-2.5 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex-wrap">
                                    <span className="inline-flex items-center gap-1">
                                      <Phone className="h-3 w-3 opacity-70" />
                                      {f.mobile}
                                    </span>
                                    {(f.village || f.address) && (
                                      <span className="inline-flex items-center gap-0.5 truncate max-w-[120px]">
                                        <MapPin className="h-3 w-3 opacity-70 shrink-0" />
                                        {f.village || f.address}
                                      </span>
                                    )}
                                    {f.createdAt && (
                                      <span className="text-[10px] opacity-75 hidden sm:inline">
                                        • {formatIndianDate(f.createdAt)}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-col items-end gap-1 shrink-0">
                                {doneToday ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50">
                                    <CheckCircle2 className="h-2.5 w-2.5" /> Done
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/50">
                                    <Clock className="h-2.5 w-2.5" /> Pending
                                  </span>
                                )}
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-0.5 text-[10px] font-extrabold uppercase tracking-wider transition-colors",
                                    isSelected ? "text-primary" : "text-slate-400 group-hover:text-primary"
                                  )}
                                >
                                  {isSelected ? "Selected" : "Fill"}
                                  <ChevronRight className="h-3 w-3" />
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                )}
              </Card>

              {/* Card 2: Recent Milk Submissions Feed (Individually Squeezable) */}
              <Card className="overflow-hidden border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-md bg-white dark:bg-slate-900 transition-all duration-200">
                <CardHeader className="px-4 sm:px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 flex flex-row items-center justify-between space-y-0">
                  <button
                    type="button"
                    onClick={() => setIsEntriesExpanded((prev) => !prev)}
                    aria-expanded={isEntriesExpanded}
                    aria-controls={entriesBodyId}
                    className="flex items-center gap-2 text-left min-w-0 flex-1 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
                  >
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                      <History className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex items-center gap-2">
                      <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-100 group-hover:text-primary transition-colors truncate">
                        Recent Milk Entries
                      </h3>
                      {!isEntriesExpanded && recentEntries.length > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800 tabular-nums">
                          {recentEntries.length}
                        </span>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={fetchRecentEntries}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      title="Refresh recent entries"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEntriesExpanded((prev) => !prev)}
                      aria-expanded={isEntriesExpanded}
                      aria-controls={entriesBodyId}
                      aria-label={isEntriesExpanded ? "Squeeze Recent Milk Entries" : "Expand Recent Milk Entries"}
                      title={isEntriesExpanded ? "Squeeze container" : "Expand container"}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      {isEntriesExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                  </div>
                </CardHeader>

                {isEntriesExpanded && (
                  <CardContent id={entriesBodyId} className="p-3 animate-in fade-in duration-150">
                    {entriesLoading ? (
                      <div className="py-6 flex justify-center">
                        <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                      </div>
                    ) : recentEntries.length === 0 ? (
                      <p className="text-center text-xs text-slate-400 py-5">No recent milk entries recorded yet.</p>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {recentEntries.map((entry) => (
                          <div
                            key={entry._id}
                            className="py-2.5 px-1.5 first:pt-1 last:pb-1 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="text-base leading-none shrink-0">
                                {CATEGORY_EMOJI[entry.category] || "🥛"}
                              </span>
                              <div className="min-w-0">
                                <p className="font-bold text-slate-800 dark:text-slate-100 truncate">
                                  {entry.farmerId?.name || "Farmer"}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                  {entry.litter} L • FAT {entry.fat}% •{" "}
                                  <span className="uppercase font-semibold">{entry.shift === "morning" ? "MOR" : "EVE"}</span>
                                </p>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                                {formatRupees(entry.calculatedAmount)}
                              </p>
                              <p className="text-[10px] text-slate-400 tabular-nums">
                                @ {formatRupees(entry.rate)}/L
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                )}
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

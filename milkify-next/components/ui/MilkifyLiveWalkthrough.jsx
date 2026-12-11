"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Compass,
  CheckCircle2,
  ArrowUpRight,
  Bot,
  Users,
  Droplet,
  FileText,
  ShoppingBag,
  Grid,
  Shield,
  Store,
  Tag,
  TicketIcon,
  Eye,
  Cpu,
  Sparkles,
  Play,
} from "lucide-react";

const TOUR_CONFIGS = {
  admin: {
    storageKey: "milkify_live_tour_dismissed_admin_v1",
    badge: "Dairy Admin Live Walkthrough",
    accentGradient: "from-blue-600 via-indigo-600 to-emerald-600",
    pillClass: "text-blue-700 dark:text-blue-300 bg-blue-500/10 border-blue-500/25",
    steps: [
      {
        id: "admin-overview",
        title: "1. Daily Dairy Command Center",
        route: "/dashboard",
        icon: Compass,
        summary:
          "Monitor live milk intake liters, active farmer members, Fat/SNF averages, and monthly collection charts in real time.",
        actions: [
          "Switch date range filters (Weekly, Monthly, Custom Range) to track milk volume trends.",
          "Check active farmer participation and current cycle payout totals at a glance.",
        ],
        ctaLabel: "Open Overview",
      },
      {
        id: "admin-farmers",
        title: "2. Farmer Directory & Member IDs",
        route: "/dashboard/farmers",
        icon: Users,
        summary:
          "Onboard village milk producers with auto-assigned Member IDs (MI-FAR-...) and mobile passbook credentials.",
        actions: [
          "Add new farmers with village, milk preference, and 10-digit mobile number.",
          "Pause or reactivate seasonal members without losing historical collection ledgers.",
        ],
        ctaLabel: "Go to Farmers",
      },
      {
        id: "admin-add-milk",
        title: "3. Morning / Evening Milk Intake (<4s)",
        route: "/dashboard/add-milk",
        icon: Droplet,
        summary:
          "Record daily cow or buffalo pours at rush hour using keyboard-first numpad navigation and instant 80mm thermal receipts.",
        actions: [
          "Type Member ID -> press [Enter], enter Liters -> [Tab], enter Fat & SNF/CLR -> press [Enter] to save.",
          "Select Morning or Evening shift; payout amount computes immediately from your society rate chart.",
        ],
        ctaLabel: "Open Add Milk Desk",
      },
      {
        id: "admin-rates",
        title: "4. Dynamic Fat / SNF / CLR Rate Engine",
        route: "/dashboard/rates",
        icon: Grid,
        summary:
          "Configure exact pricing matrices and step factors independently for Cow and Buffalo milk.",
        actions: [
          "Adjust Base Rate, Standard Fat %, Standard SNF %, or CLR degree formula.",
          "Use Rate Settings to customize society header text for thermal slips & PDFs.",
        ],
        ctaLabel: "Configure Rates",
      },
      {
        id: "admin-billing",
        title: "5. 10-Day Cycle Billing & Marathi PDFs",
        route: "/dashboard/billing",
        icon: FileText,
        summary:
          "Settle cooperative cycles (1-10, 11-20, 21-end) automatically with cattle feed deductions and Unicode Devanagari PDFs.",
        actions: [
          "Verify unsettled milk amounts minus Farmer Milk-Pay feed deductions before marking paid.",
          "Generate individual or batch 10-day farmer settlement slips for instant payout disbursement.",
        ],
        ctaLabel: "Open 10-Day Billing",
      },
      {
        id: "admin-store",
        title: "6. Omnichannel Dairy Store, POS & Accounting",
        route: "/dashboard/store",
        icon: ShoppingBag,
        summary:
          "Run Walk-in POS (80mm Thermal + A4 GST), manage Customer Khata Udhaar, Expense Book Cash-in-Drawer, Supplier Purchases, and Estimates.",
        actions: [
          "Manage products, promo coupons, and share your public /store/[slug] QR link.",
          "Track Customer Khata balances, record Payment-Out expenses, and view Stock Valuation margins.",
        ],
        ctaLabel: "Launch Dairy Store",
      },
      {
        id: "admin-copilot",
        title: "7. Ask Milkify Thinking AI Copilot",
        route: "/dashboard",
        icon: Bot,
        isAiStep: true,
        summary:
          "Use the floating Milkify Copilot in the bottom-right corner to query live store cash, today's milk collection, customer Udhaar, or low-stock risks in English, हिंदी, or मराठी.",
        actions: [
          "Example: \"What is today's total milk collection and Net Cash in Drawer?\"",
          "Click the bottom-right Copilot button anytime or close this walkthrough permanently with X.",
        ],
        ctaLabel: "Try AI Copilot Now",
      },
    ],
  },
  master: {
    storageKey: "milkify_live_tour_dismissed_master_v1",
    badge: "Master Superadmin Live Walkthrough",
    accentGradient: "from-purple-600 via-indigo-600 to-slate-900",
    pillClass: "text-purple-700 dark:text-purple-300 bg-purple-500/10 border-purple-500/25",
    steps: [
      {
        id: "master-overview",
        title: "1. Multi-Tenant Dairy Admin Directory",
        route: "/master/dashboard",
        icon: Shield,
        summary:
          "Supervise all onboarded Dairy Admins, nested Farmer accounts, credentials vault, and live trial/subscription statuses.",
        actions: [
          "Expand any Dairy Admin row to inspect their active farmers and reset credentials cleanly.",
          "Extend subscription trial days or activate/pause dairy tenants in 1 click.",
        ],
        ctaLabel: "Open Overview",
      },
      {
        id: "master-store-network",
        title: "2. Franchise Store Network Control",
        route: "/master/dashboard/store-network",
        icon: Store,
        summary:
          "Audit every dairy's public storefront slug (/store/[slug]), product count, order volume, and enable/disable outlet availability.",
        actions: [
          "Inspect live store delivery radii and monitor omnichannel GMV across districts.",
          "Toggle public outlet status immediately if compliance or maintenance is needed.",
        ],
        ctaLabel: "Open Store Network",
      },
      {
        id: "master-pricing",
        title: "3. SaaS Plans, Pricing & Promo Codes",
        route: "/master/dashboard/pricing",
        icon: Tag,
        summary:
          "Configure Starter, Smart Dairy Pro, and Enterprise subscription tiers along with platform promo codes.",
        actions: [
          "Update monthly pricing, farmer limits, or trial durations across new signups.",
          "Manage promotional discount codes under Promo Codes for seasonal campaigns.",
        ],
        ctaLabel: "Manage Pricing Plans",
      },
      {
        id: "master-tickets",
        title: "4. Real-Time Support Desk & Broadcasts",
        route: "/master/dashboard/tickets",
        icon: TicketIcon,
        summary:
          "Respond to incoming Dairy Admin tickets live via Socket.io and broadcast platform notifications or advertisements.",
        actions: [
          "Watch the live unread alert badge update automatically as admins raise support requests.",
          "Publish announcements under Notifications or targeted banners under Advertisements.",
        ],
        ctaLabel: "Open Support Desk",
      },
      {
        id: "master-analytics",
        title: "5. Visitor Telemetry & System Architecture",
        route: "/master/dashboard/visitor-stats",
        icon: Eye,
        summary:
          "Monitor real-time visitor traffic trends, media library assets, and platform application architecture blueprints.",
        actions: [
          "Review visitor conversion stats under Visitor Analytics.",
          "Explore live system module architecture inside My Application.",
        ],
        ctaLabel: "View Visitor Analytics",
      },
      {
        id: "master-complete",
        title: "6. Quick Settings & Architecture View",
        route: "/master/dashboard/application",
        icon: Cpu,
        summary:
          "Inspect platform topology, API status, and master security settings anytime. Close this tour anytime or re-open from the header.",
        actions: [
          "Click 'Live Tour' in the top bar whenever you want to revisit this walkthrough.",
          "Click Finish & Close below to return to full-screen Master Control.",
        ],
        ctaLabel: "Open Architecture",
      },
    ],
  },
};

export default function MilkifyLiveWalkthrough({
  tourType = "admin",
  onOpenAiCopilot = null,
  triggerLabel = "Live Walkthrough",
  compact = false,
}) {
  const config = TOUR_CONFIGS[tourType] || TOUR_CONFIGS.admin;
  const pathname = usePathname() || "";
  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [completedSteps, setCompletedSteps] = useState({});

  // Auto-open cleanly on first visit unless user previously closed it
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const dismissed = localStorage.getItem(config.storageKey);
      if (!dismissed) {
        const timer = setTimeout(() => setIsOpen(true), 600);
        return () => clearTimeout(timer);
      }
    } catch {}
  }, [config.storageKey]);

  // Allow Escape key to close the walkthrough cleanly
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        handleCloseTour(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const handleCloseTour = (rememberDismissal = true) => {
    setIsOpen(false);
    if (rememberDismissal && typeof window !== "undefined") {
      try {
        localStorage.setItem(config.storageKey, "true");
      } catch {}
    }
  };

  const handleOpenTour = () => {
    // Sync initial step to matching route if user re-opens while already on a specific subpage
    const matchingIdx = config.steps.findIndex((s) => s.route === pathname);
    setStepIdx(matchingIdx >= 0 ? matchingIdx : 0);
    setIsOpen(true);
  };

  const currentStep = config.steps[stepIdx] || config.steps[0];
  const StepIcon = currentStep.icon || Compass;
  const progressPct = Math.round(((stepIdx + 1) / config.steps.length) * 100);

  const handleStepAction = () => {
    setCompletedSteps((prev) => ({ ...prev, [currentStep.id]: true }));
    if (currentStep.isAiStep) {
      if (typeof onOpenAiCopilot === "function") {
        onOpenAiCopilot();
      } else if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("milkify:open-ai-chatbot"));
      }
      return;
    }
    if (currentStep.route && pathname !== currentStep.route) {
      router.push(currentStep.route);
    }
  };

  return (
    <>
      {/* Persistent Re-launch Pill Button (Always available even after closing) */}
      <button
        type="button"
        onClick={handleOpenTour}
        title={`Start ${config.badge}`}
        className={`inline-flex items-center gap-1.5 rounded-xl border font-bold transition cursor-pointer ${config.pillClass} ${
          compact ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs"
        } hover:opacity-90`}
      >
        <Play className="w-3 h-3 fill-current" />
        <span>{triggerLabel}</span>
      </button>

      {/* Non-Blocking Interactive Live Walkthrough Docked Card */}
      {isOpen && (
        <div
          role="dialog"
          aria-label={config.badge}
          className="fixed bottom-5 left-4 right-4 sm:left-6 sm:right-auto sm:w-[410px] z-[70] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl overflow-hidden"
        >
          {/* Top Gradient Header */}
          <div className={`p-4 bg-gradient-to-r ${config.accentGradient} text-white flex items-center justify-between gap-3`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
                <StepIcon className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-white/85 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  <span>{config.badge}</span>
                </div>
                <div className="text-xs font-extrabold truncate">
                  Step {stepIdx + 1} of {config.steps.length} • {progressPct}%
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleCloseTour(true)}
              aria-label="Close live walkthrough"
              title="Close Walkthrough (Esc)"
              className="p-1.5 rounded-xl bg-white/15 hover:bg-rose-500 text-white transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Progress Bar */}
          <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Body */}
          <div className="p-4 sm:p-5 space-y-3.5 text-xs">
            <div className="flex items-start justify-between gap-2">
              <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-snug">
                {currentStep.title}
              </h4>
              {pathname === currentStep.route && !currentStep.isAiStep && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-black shrink-0">
                  Current Screen
                </span>
              )}
            </div>

            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              {currentStep.summary}
            </p>

            <ul className="space-y-1.5 bg-slate-50 dark:bg-slate-950 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800">
              {currentStep.actions.map((act) => (
                <li key={act} className="flex items-start gap-2 text-[11.5px] text-slate-700 dark:text-slate-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{act}</span>
                </li>
              ))}
            </ul>

            {/* Interactive Stepper Dots */}
            <div className="flex items-center justify-center gap-1.5 pt-1">
              {config.steps.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStepIdx(idx)}
                  aria-label={`Jump to step ${idx + 1}: ${s.title}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === stepIdx
                      ? "w-6 bg-emerald-600"
                      : completedSteps[s.id]
                      ? "w-2.5 bg-emerald-400"
                      : "w-2 bg-slate-300 dark:bg-slate-700"
                  }`}
                />
              ))}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={stepIdx === 0}
                  onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-700 dark:text-slate-200 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => handleCloseTour(true)}
                  className="px-2.5 py-1.5 rounded-xl text-slate-500 hover:text-rose-600 font-bold cursor-pointer"
                >
                  Close Tour
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleStepAction}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>{currentStep.ctaLabel}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>

                {stepIdx < config.steps.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCompletedSteps((prev) => ({ ...prev, [currentStep.id]: true }));
                      setStepIdx((i) => Math.min(config.steps.length - 1, i + 1));
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold inline-flex items-center gap-1 cursor-pointer"
                  >
                    Next <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleCloseTour(true)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold cursor-pointer"
                  >
                    Finish
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

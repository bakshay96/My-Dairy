"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  X,
  Send,
  Sparkles,
  Bot,
  User,
  RotateCcw,
  Store,
  Calendar,
  CreditCard,
  Truck,
  Printer,
  Zap,
  HelpCircle,
  MessageSquareText,
  ChevronRight,
  ChevronDown,
  Layers,
  Cpu,
  Brain,
  Database,
  ShieldCheck,
  Square,
  ExternalLink,
  GripVertical,
  LocateFixed,
} from "lucide-react";

const FAQ_CATEGORIES = [
  { id: "all", label: "All Questions" },
  { id: "collection", label: "Intake & Rates", icon: Cpu },
  { id: "billing", label: "10-Day Billing", icon: Calendar },
  { id: "store", label: "E-Store & POS", icon: Store },
  { id: "milkpay", label: "Farmer Credit", icon: CreditCard },
  { id: "hardware", label: "Thermal Printers", icon: Printer },
  { id: "delivery", label: "Village Delivery", icon: Truck },
];

const MOST_ASKED_QUESTIONS = [
  {
    category: "collection",
    question: "How fast is daily milk intake recording during peak morning shift?",
    shortAnswer: "Under 4 seconds per farmer using keyboard-first numpad navigation.",
    detailedAnswer:
      "During peak morning shifts (6:00 AM – 8:30 AM), Milkify features a keyboard-only entry flow:\n\n1. Type farmer Member ID and press [Enter]\n2. Enter quantity in liters and press [Tab]\n3. Enter Fat % and SNF / CLR degree\n4. Rate and payout calculate automatically in real time\n5. Press [Enter] to save and auto-print the 80mm thermal slip.",
    link: { label: "Try Rate Sandbox", href: "/#roles" },
  },
  {
    category: "billing",
    question: "How does the automated 10-day cycle billing work in practice?",
    shortAnswer: "Three cooperative cycles per month (1-10, 11-20, 21-end) with batch PDF statements.",
    detailedAnswer:
      "Milkify automates 3 cooperative cycles per month (1–10, 11–20, 21–end), subtracting cattle feed deductions and advance loans before generating Unicode Marathi Devanagari batch PDF statements and running Zero-Collection member alerts.",
    link: { label: "Go to Billing Portal", href: "/login" },
  },
  {
    category: "milkpay",
    question: "What is Farmer Milk-Pay credit and how do feed deductions work?",
    shortAnswer: "Farmers buy cattle feed or dairy items with zero cash; cost is auto-deducted from upcoming milk payout.",
    detailedAnswer:
      "Registered farmers choose 'Farmer Milk Bill Deduction (Milk-Pay)' at POS or storefront. Milkify validates live unsettled dairy cash (unpaid milk collection minus pending store deductions) and deducts the bill on the upcoming 10-day settlement statement.",
    link: { label: "Explore Store POS", href: "/dashboard/store" },
  },
  {
    category: "store",
    question: "How does Milkify Khata, Expense Book & Supplier Purchase accounting work?",
    shortAnswer: "Built-in Payment-In Udhaar, Expense Book Cash Register, Auto Stock-In Purchases & Estimates.",
    detailedAnswer:
      "Inside Milkify Store, admins manage Customer Khata Ledgers, Sales Returns (Credit Notes with auto-restock), daily shop Expense Book with Net Cash-in-Drawer reconciliation, Supplier Purchase Bills with Vendor Udhaar, Proforma Estimates/Delivery Challans, and Inventory Valuation.",
    link: { label: "Watch Video Demos", href: "/gallery" },
  },
  {
    category: "delivery",
    question: "How does the 15 km GPS geofencing delivery engine prevent out-of-area orders?",
    shortAnswer: "Haversine formula checks customer coordinates against the dairy's GPS pin before order placement.",
    detailedAnswer:
      "Milkify computes exact great-circle distance from customer coordinates to the dairy center pin using Haversine, blocking out-of-zone spoilage risk while computing distance-based fees or free-shipping thresholds.",
    link: { label: "Ecosystem Specs", href: "/#ecosystem" },
  },
  {
    category: "hardware",
    question: "Which printers are supported for 80mm and 58mm thermal receipts?",
    shortAnswer: "All standard USB, Bluetooth, and network ESC/POS thermal printers (TVS, Epson, Posiflex, Everycom).",
    detailedAnswer:
      "Supports 80mm & 58mm thermal slip rolls alongside Milkify A4 GST Tax Invoices (?format=a4), vector PDF downloads, and 1-tap WhatsApp bill/reminder sharing.",
    link: { label: "Release Highlights", href: "/version" },
  },
];

function formatBoldInline(line, keyPrefix) {
  const parts = String(line).split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-extrabold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={`${keyPrefix}-c-${idx}`}
          className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[11px] text-emerald-700 dark:text-emerald-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={`${keyPrefix}-t-${idx}`}>{part}</span>;
  });
}

function SafeMarkdown({ text }) {
  const lines = String(text || "").split("\n");
  return (
    <div className="space-y-1.5 leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        const isBullet = /^([•\-*]|\d+\.)\s+/.test(trimmed);
        return (
          <div key={i} className={isBullet ? "pl-2 flex items-start gap-1.5" : ""}>
            {formatBoldInline(line, `l-${i}`)}
          </div>
        );
      })}
    </div>
  );
}

function resolvePersonaContext(pathname = "/") {
  if (pathname.startsWith("/dashboard")) {
    return {
      persona: "admin",
      endpoint: "/api/ai/rag/admin",
      badgeText: "Admin Smart Copilot • Live Ledger Access",
      fabLabel: "Milkify Copilot",
      welcomeText:
        "Namaste Admin! 🙏 I am your **Milkify Thinking Copilot**. I can reason across live daily milk intake, Net Cash in Drawer, Customer & Vendor Khata balances, low-stock/expiry alerts, and Milkify workflows.\n\nTry asking in English, हिंदी, or मराठी!",
      prompts: [
        "Today's milk collection & active farmers?",
        "Show my Store Day-Book & Net Cash in Drawer",
        "Which products are low stock or expiring soon?",
        "How many open estimates & vendor dues do I have?",
      ],
    };
  }

  if (pathname.startsWith("/store/") && !pathname.startsWith("/store/track/")) {
    const slug = pathname.split("/")[2] || "";
    return {
      persona: "store",
      slug,
      endpoint: `/api/ai/rag/store/${encodeURIComponent(slug)}`,
      badgeText: `Store Concierge • ${slug}`,
      fabLabel: "Store AI Help",
      welcomeText:
        "Namaste! 🥛 Welcome to our dairy store assistant. Ask me about live product prices, stock availability (ghee, paneer, milk, cattle feed), village delivery radius, or Farmer Milk-Pay checkout!",
      prompts: [
        "Which fresh dairy products or ghee are in stock?",
        "What is the delivery fee and village radius?",
        "How does Farmer Milk-Pay checkout work?",
      ],
    };
  }

  return {
    persona: "public",
    endpoint: "/api/ai/rag/public",
    badgeText: "Thinking Hybrid-RAG • v2.5.0",
    fabLabel: "Milkify AI ",
    welcomeText:
      "Namaste! 🙏 Welcome to **Milkify Thinking AI**. Ask me anything about 10-day cooperative billing, Fat/SNF/CLR rate matrices, Walk-in POS & Khata Accounting, 15 km GPS delivery, pricing plans, or watch demos in English, हिंदी & मराठी!",
    prompts: [
      "Why is Milkify good for farmers?",
      "What are Milkify AI's limitations?",
      "Compare Milkify pricing plans & 14-day trial",
      "How do Farmer Milk-Pay & Khata Udhaar work?",
      "मिल्कीफाय 10-दिवसीय बिलिंग आणि थर्मल प्रिंटर कसे चालतात?",
    ],
  };
}

export default function GlobalChatBot() {
  const pathname = usePathname() || "/";
  const context = useMemo(() => resolvePersonaContext(pathname), [pathname]);

  const [isOpen, setIsOpen] = useState(false);
  const [activeView, setActiveView] = useState("chat");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [expandedFaqIndex, setExpandedFaqIndex] = useState(null);
  const [expandedThoughtIds, setExpandedThoughtIds] = useState({});
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [thinkingStatus, setThinkingStatus] = useState("");
  const [thinkingStep, setThinkingStep] = useState("connecting");
  const [liveMatchedSources, setLiveMatchedSources] = useState([]);
  const [liveToolsRunning, setLiveToolsRunning] = useState([]);
  const [thinkingElapsedMs, setThinkingElapsedMs] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);
  const [fabPos, setFabPos] = useState(null);
  const [dialogPos, setDialogPos] = useState(null);
  const [draggingTarget, setDraggingTarget] = useState(null); // "fab" | "dialog" | null
  const fabRef = useRef(null);
  const dialogRef = useRef(null);
  const dragMetaRef = useRef(null);
  const justDraggedRef = useRef(false);
  const abortControllerRef = useRef(null);
  const messagesEndRef = useRef(null);

  const MILKIFY_THINKING_TIPS = useMemo(
    () => [
      "Morning Shift Tip: Operators can record milk intake with keyboard-only numpad shortcuts in under 4 seconds per farmer.",
      "Video Gallery: Watch Milkify ecosystem walkthroughs in English, हिंदी, and मराठी anytime at /gallery.",
      "Farmer Credit: With Milk-Pay, farmers buy cattle feed today and settle automatically from their 10-day milk payout.",
      "Smart Store POS: Every counter sale updates your public storefront stock live via Socket.io and prints 80mm thermal or A4 GST slips.",
      "GPS Geofencing: Haversine 15 km delivery checks keep fresh dairy deliveries fast and prevent out-of-area spoilage.",
      "Khata & Cash Register: Track Customer Udhaar, Vendor Payables, and live Net Cash in Drawer from one unified Store dashboard.",
    ],
    []
  );

  // Determine whether floating chatbot should render on current route
  const isVisibleOnRoute =
    pathname === "/" ||
    pathname.startsWith("/gallery") ||
    pathname.startsWith("/version") ||
    pathname.startsWith("/dashboard") ||
    (pathname.startsWith("/store/") && !pathname.startsWith("/store/track/"));

  // Initialize / reset welcome message when switching persona scope
  useEffect(() => {
    setMessages([
      {
        id: `welcome-${context.persona}`,
        sender: "bot",
        text: context.welcomeText,
        timestamp: "Just now",
      },
    ]);
  }, [context.persona, context.slug, context.welcomeText]);

  // Live elapsed timer & rotating interactive tips while AI searches/thinks
  useEffect(() => {
    if (!isStreaming) {
      setThinkingElapsedMs(0);
      return;
    }
    const start = Date.now();
    const timer = setInterval(() => {
      setThinkingElapsedMs(Date.now() - start);
    }, 200);
    const tipTimer = setInterval(() => {
      setTipIndex((i) => (i + 1) % MILKIFY_THINKING_TIPS.length);
    }, 2600);
    return () => {
      clearInterval(timer);
      clearInterval(tipTimer);
    };
  }, [isStreaming, MILKIFY_THINKING_TIPS.length]);

  useEffect(() => {
    if (isOpen && activeView === "chat") {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen, activeView, thinkingStatus, liveMatchedSources, liveToolsRunning]);

  // Allow Live Walkthroughs or dashboard CTAs to open Milkify AI directly
  useEffect(() => {
    const onOpenAi = () => {
      setIsOpen(true);
      setActiveView("chat");
    };
    window.addEventListener("milkify:open-ai-chatbot", onOpenAi);
    return () => window.removeEventListener("milkify:open-ai-chatbot", onOpenAi);
  }, []);

  // Restore saved drag positions safely within current viewport bounds
  const clampToViewport = (x, y, width, height) => {
    if (typeof window === "undefined") return { x, y };
    const pad = 8;
    const maxX = Math.max(pad, window.innerWidth - (width || 220) - pad);
    const maxY = Math.max(pad, window.innerHeight - (height || 56) - pad);
    return {
      x: Math.min(Math.max(pad, Math.round(x)), maxX),
      y: Math.min(Math.max(pad, Math.round(y)), maxY),
    };
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const savedFab = JSON.parse(localStorage.getItem("milkify_ai_fab_pos_v1") || "null");
      if (savedFab && Number.isFinite(savedFab.x) && Number.isFinite(savedFab.y)) {
        setFabPos(clampToViewport(savedFab.x, savedFab.y, 200, 52));
      }
      const savedDialog = JSON.parse(localStorage.getItem("milkify_ai_dialog_pos_v1") || "null");
      if (savedDialog && Number.isFinite(savedDialog.x) && Number.isFinite(savedDialog.y)) {
        setDialogPos(clampToViewport(savedDialog.x, savedDialog.y, 470, 650));
      }
    } catch {}
  }, []);

  // Global smooth pointermove & pointerup listeners for both FAB icon and Chat dialog
  useEffect(() => {
    const handlePointerMove = (e) => {
      const meta = dragMetaRef.current;
      if (!meta) return;
      const dx = e.clientX - meta.startX;
      const dy = e.clientY - meta.startY;
      if (!meta.moved && Math.hypot(dx, dy) < 5) return;

      if (!meta.moved) {
        meta.moved = true;
        setDraggingTarget(meta.target);
      }

      const next = clampToViewport(meta.originX + dx, meta.originY + dy, meta.width, meta.height);
      if (meta.target === "fab") {
        setFabPos(next);
      } else {
        setDialogPos(next);
      }
    };

    const handlePointerUp = () => {
      const meta = dragMetaRef.current;
      if (!meta) return;
      dragMetaRef.current = null;
      setDraggingTarget(null);

      if (meta.moved) {
        justDraggedRef.current = true;
        setTimeout(() => {
          justDraggedRef.current = false;
        }, 80);

        try {
          if (meta.target === "fab" && fabRef.current) {
            const rect = fabRef.current.getBoundingClientRect();
            localStorage.setItem(
              "milkify_ai_fab_pos_v1",
              JSON.stringify({ x: Math.round(rect.left), y: Math.round(rect.top) })
            );
          } else if (meta.target === "dialog" && dialogRef.current) {
            const rect = dialogRef.current.getBoundingClientRect();
            localStorage.setItem(
              "milkify_ai_dialog_pos_v1",
              JSON.stringify({ x: Math.round(rect.left), y: Math.round(rect.top) })
            );
          }
        } catch {}
      }
    };

    const handleResize = () => {
      setFabPos((prev) =>
        prev
          ? clampToViewport(prev.x, prev.y, fabRef.current?.offsetWidth || 200, fabRef.current?.offsetHeight || 52)
          : prev
      );
      setDialogPos((prev) =>
        prev
          ? clampToViewport(prev.x, prev.y, dialogRef.current?.offsetWidth || 470, dialogRef.current?.offsetHeight || 650)
          : prev
      );
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const startDrag = (target, e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (target === "dialog" && e.target.closest("button, a, input")) return;
    const node = target === "fab" ? fabRef.current : dialogRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    dragMetaRef.current = {
      target,
      startX: e.clientX,
      startY: e.clientY,
      originX: rect.left,
      originY: rect.top,
      width: rect.width,
      height: rect.height,
      moved: false,
    };
  };

  const resetChatPosition = () => {
    setDialogPos(null);
    setFabPos(null);
    try {
      localStorage.removeItem("milkify_ai_dialog_pos_v1");
      localStorage.removeItem("milkify_ai_fab_pos_v1");
    } catch {}
  };

  if (!isVisibleOnRoute) {
    return null;
  }

  const stopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
    setThinkingStatus("");
  };

  const sendRagQuery = async (rawQuery) => {
    const query = String(rawQuery || inputText).trim();
    if (!query || isStreaming) return;

    setActiveView("chat");
    setInputText("");

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const botMsgId = `bot-${Date.now() + 1}`;
    const placeholderBot = {
      id: botMsgId,
      sender: "bot",
      text: "",
      citations: [],
      toolsCalled: [],
      thoughtSummary: "",
      modelUsed: "",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const historyPayload = messages
      .filter((m) => !m.id.startsWith("welcome-"))
      .slice(-6)
      .map((m) => ({ sender: m.sender, text: m.text }));

    setMessages((prev) => [...prev, userMsg, placeholderBot]);
    setIsStreaming(true);
    setThinkingStep("connecting");
    setLiveMatchedSources([]);
    setLiveToolsRunning([]);
    setThinkingStatus("Analyzing your question & security context...");

    const controller = new AbortController();
    abortControllerRef.current = controller;
    let timedOutByClient = false;
    const clientTimeoutId = setTimeout(() => {
      timedOutByClient = true;
      controller.abort();
    }, 28000);

    try {
      const response = await fetch(context.endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        credentials: "include",
        body: JSON.stringify({ query: query.slice(0, 1000), history: historyPayload }),
        signal: controller.signal,
      });

      const contentType = String(response.headers.get("content-type") || "");

      // Handle JSON error or non-streamed fallback cleanly
      if (!response.ok || contentType.includes("application/json")) {
        const json = await response.json().catch(() => ({}));
        const errOrAnswer =
          json?.answer ||
          json?.message ||
          json?.msg ||
          "Could not complete that request. Please retry in a moment.";
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botMsgId
              ? {
                ...m,
                text: errOrAnswer,
                citations: json?.citations || [],
                toolsCalled: json?.toolsCalled || [],
                thoughtSummary: json?.thoughtSummary || "",
                modelUsed: json?.modelUsed || "",
                retryQuery: !response.ok ? query : undefined,
              }
              : m
          )
        );
        return;
      }

      // Stream SSE events incrementally (CRLF + LF safe)
      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      const processSseFrame = (frame) => {
        let eventType = "message";
        let dataLine = "";
        for (const line of frame.split(/\r?\n/)) {
          if (line.startsWith("event:")) eventType = line.slice(6).trim();
          else if (line.startsWith("data:")) dataLine += line.slice(5).trim();
        }
        if (!dataLine) return;

        let parsed;
        try {
          parsed = JSON.parse(dataLine);
        } catch {
          return;
        }

        if (eventType === "status") {
          setThinkingStatus(parsed.label || "Thinking...");
          if (parsed.step) setThinkingStep(parsed.step);
          if (Array.isArray(parsed.matchedSources) && parsed.matchedSources.length > 0) {
            setLiveMatchedSources(parsed.matchedSources);
          }
          if (parsed.toolName) {
            setLiveToolsRunning((prev) =>
              prev.includes(parsed.toolName) ? prev : [...prev, parsed.toolName]
            );
          }
        } else if (eventType === "meta") {
          setThinkingStatus("Writing verified answer...");
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botMsgId
                ? {
                  ...m,
                  thoughtSummary: parsed.thoughtSummary || "",
                  toolsCalled: parsed.toolsCalled || [],
                  citations: parsed.citations || [],
                  modelUsed: parsed.modelUsed || "",
                }
                : m
            )
          );
        } else if (eventType === "delta") {
          setMessages((prev) =>
            prev.map((m) => (m.id === botMsgId ? { ...m, text: m.text + (parsed.text || "") } : m))
          );
        } else if (eventType === "error") {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botMsgId
                ? { ...m, text: parsed.message || "Temporary AI interruption.", retryQuery: query }
                : m
            )
          );
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          if (buffer.trim()) processSseFrame(buffer);
          break;
        }
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split(/\r?\n\r?\n/);
        buffer = frames.pop() || "";

        for (const frame of frames) {
          processSseFrame(frame);
        }
      }
    } catch (err) {
      if (err.name === "AbortError" && !timedOutByClient) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botMsgId ? { ...m, text: m.text || "Response stopped.", retryQuery: query } : m
          )
        );
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botMsgId
              ? {
                ...m,
                text: timedOutByClient
                  ? "The request took longer than expected (server busy). Click Retry below to get an instant verified response."
                  : "Network interruption while contacting Milkify AI. Click Retry below.",
                retryQuery: query,
              }
              : m
          )
        );
      }
    } finally {
      clearTimeout(clientTimeoutId);
      abortControllerRef.current = null;
      setIsStreaming(false);
      setThinkingStatus("");
    }
  };

  const filteredFaqs = MOST_ASKED_QUESTIONS.filter(
    (faq) => selectedCategory === "all" || faq.category === selectedCategory
  );

  return (
    <>
      {/* Floating Action Button (FAB — Draggable anywhere in viewport) */}
      {!isOpen && (
        <div
          ref={fabRef}
          onPointerDown={(e) => startDrag("fab", e)}
          style={fabPos ? { left: `${fabPos.x}px`, top: `${fabPos.y}px` } : undefined}
          className={`fixed z-40 touch-none select-none ${
            fabPos ? "" : "bottom-6 right-6"
          } ${draggingTarget === "fab" ? "scale-105 cursor-grabbing" : "cursor-grab"}`}
        >
          <button
            type="button"
            onClick={() => {
              if (justDraggedRef.current) return;
              setIsOpen(true);
            }}
            aria-label="Open Milkify AI Assistant (Drag to move anywhere)"
            title="Click to open • Drag to move anywhere"
            className={`group relative flex items-center gap-2 px-3.5 py-3 rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-600 text-white shadow-2xl hover:shadow-emerald-500/30 font-bold text-xs ${
              draggingTarget === "fab" ? "ring-4 ring-emerald-400/50 cursor-grabbing" : "hover:scale-105 active:scale-95 transition-transform duration-200 cursor-grab"
            }`}
          >
            <GripVertical className="w-3.5 h-3.5 text-white/75 -ml-0.5 shrink-0" />
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
            </span>
            <Bot className="w-5 h-5 text-white shrink-0" />
            <span className="font-extrabold tracking-wide whitespace-nowrap">{context.fabLabel}</span>
          </button>
        </div>
      )}

      {/* Main RAG Chat & FAQ Modal (Draggable via header anywhere in viewport) */}
      {isOpen && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-label="Milkify Thinking AI Assistant"
          style={dialogPos ? { left: `${dialogPos.x}px`, top: `${dialogPos.y}px` } : undefined}
          className={`fixed z-50 w-[94vw] sm:w-[470px] max-h-[86vh] h-[650px] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200/90 dark:border-slate-800 flex flex-col overflow-hidden ${
            dialogPos ? "" : "bottom-6 right-6"
          } ${draggingTarget === "dialog" ? "ring-2 ring-emerald-500/60 select-none" : ""}`}
        >
          {/* Draggable Header */}
          <div
            onPointerDown={(e) => startDrag("dialog", e)}
            onDoubleClick={resetChatPosition}
            title="Drag header to move anywhere • Double-click to snap back"
            className={`p-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-emerald-950 text-white flex items-center justify-between shadow-md touch-none select-none ${
              draggingTarget === "dialog" ? "cursor-grabbing" : "cursor-grab"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <GripVertical className="w-4 h-4 text-white/50 shrink-0" />
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
                <Brain className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="font-extrabold text-sm flex items-center gap-1.5 truncate">
                  <span>Milkify Thinking AI</span>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                </div>
                <div className="text-[11px] text-emerald-200/90 flex items-center gap-1.5 font-medium truncate">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  <span className="truncate">{context.badgeText}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {(dialogPos || fabPos) && (
                <button
                  type="button"
                  onClick={resetChatPosition}
                  title="Snap chat back to bottom-right"
                  className="p-1.5 rounded-xl hover:bg-white/15 text-white/80 hover:text-white transition-colors cursor-pointer"
                >
                  <LocateFixed className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  setMessages([
                    {
                      id: `welcome-${Date.now()}`,
                      sender: "bot",
                      text: context.welcomeText,
                      timestamp: "Just now",
                    },
                  ])
                }
                title="Reset conversation"
                className="p-1.5 rounded-xl hover:bg-white/15 text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close assistant"
                className="p-1.5 rounded-xl hover:bg-white/15 text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Tabs: Smart RAG Chat vs FAQ */}
          <div className="px-3 pt-2 bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveView("chat")}
                className={`px-3 py-1.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-1.5 cursor-pointer ${activeView === "chat"
                    ? "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 border-t-2 border-emerald-600 shadow-2xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800"
                  }`}
              >
                <MessageSquareText className="w-3.5 h-3.5" />
                <span>Smart RAG Chat</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveView("faq")}
                className={`px-2.5 py-1.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-1 cursor-pointer ${activeView === "faq"
                    ? "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 border-t-2 border-emerald-600 shadow-2xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800"
                  }`}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Guides</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveView("workflow")}
                className={`px-2.5 py-1.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-1 cursor-pointer ${activeView === "workflow"
                    ? "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 border-t-2 border-emerald-600 shadow-2xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800"
                  }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Workflow</span>
              </button>
            </div>

            <Link
              href="/gallery"
              onClick={() => setIsOpen(false)}
              className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline hidden sm:flex items-center gap-1 pb-1"
            >
              <Layers className="w-3 h-3" />
              <span>Gallery</span>
            </Link>
          </div>

          {/* VIEW 0: Live Sample AI Workflow Walkthrough */}
          {activeView === "workflow" && (
            <div className="flex-1 p-3.5 overflow-y-auto space-y-3 bg-slate-50/50 dark:bg-slate-950/40 text-xs">
              <div className="p-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-indigo-600 text-white space-y-1 shadow-sm">
                <div className="font-extrabold text-sm">How to Use Milkify Thinking AI (Live Workflow)</div>
                <p className="text-[11px] text-white/90">
                  Follow these 4 steps or tap any &ldquo;Try Live&rdquo; sample query below to see RAG thinking &amp; real-time tools in action.
                </p>
              </div>

              {[
                {
                  step: "Step 1 • Pick Your Workspace Scope",
                  desc: "On Landing/Gallery I act as a Public Advisor; on /store/[slug] I check that store's live catalog & radius; on /dashboard/* I act as your Admin Copilot with live ledger tools.",
                  sampleQuery: context.prompts[0],
                },
                {
                  step: "Step 2 • Ask Multi-Part Questions (EN / हिंदी / मराठी)",
                  desc: "Ask natural combined questions (e.g., cash drawer balance + party Udhaar + workflow steps). Milkify AI plans multiple checks before answering.",
                  sampleQuery: context.prompts[1] || context.prompts[0],
                },
                {
                  step: "Step 3 • Watch Thinking & Live DB Tools",
                  desc: "During generation you'll see real-time reasoning milestones and live tool checks (only your own dairy tenant's data is ever read).",
                  sampleQuery:
                    context.persona === "admin"
                      ? "Which products are low stock or expiring soon?"
                      : "मिल्कीफाय 10-दिवसीय बिलिंग आणि थर्मल प्रिंटर कसे चालतात?",
                },
                {
                  step: "Step 4 • Inspect Verified Sources & Jump Direct",
                  desc: "Expand 'Verified: X sources • Y live checks' below any AI reply to verify reasoning and click deep links straight into Milkify modules.",
                  sampleQuery: context.prompts[context.prompts.length - 1],
                },
              ].map((wf) => (
                <div
                  key={wf.step}
                  className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-2 shadow-2xs"
                >
                  <div className="font-extrabold text-slate-900 dark:text-white">{wf.step}</div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">{wf.desc}</p>
                  <button
                    type="button"
                    onClick={() => sendRagQuery(wf.sampleQuery)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer transition"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Try Live: &ldquo;{wf.sampleQuery.slice(0, 34)}...&rdquo;</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* VIEW 1: Quick Guides */}
          {activeView === "faq" && (
            <div className="flex-1 flex flex-col overflow-hidden bg-slate-50/50 dark:bg-slate-950/40">
              <div className="p-2.5 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 flex gap-1.5 overflow-x-auto no-scrollbar">
                {FAQ_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`whitespace-nowrap px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${selectedCategory === cat.id
                        ? "bg-emerald-600 text-white shadow-2xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                      }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="flex-1 p-3.5 overflow-y-auto space-y-2.5">
                {filteredFaqs.map((faq, idx) => {
                  const isExpanded = expandedFaqIndex === idx;
                  return (
                    <div
                      key={idx}
                      className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-2xs overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedFaqIndex(isExpanded ? null : idx)}
                        className="w-full p-3 text-left flex items-start justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 cursor-pointer"
                      >
                        <div className="space-y-0.5">
                          <div className="font-extrabold text-xs text-slate-900 dark:text-white leading-snug">
                            {faq.question}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                            {faq.shortAnswer}
                          </div>
                        </div>
                        <div className="p-1 text-slate-400 shrink-0">
                          {isExpanded ? <ChevronDown className="w-4 h-4 text-emerald-600" /> : <ChevronRight className="w-4 h-4" />}
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="p-3.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 space-y-3 bg-slate-50/50 dark:bg-slate-950/30">
                          <p className="whitespace-pre-wrap leading-relaxed">{faq.detailedAnswer}</p>
                          <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-800/60">
                            <button
                              type="button"
                              onClick={() => sendRagQuery(faq.question)}
                              className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <span>Ask Thinking AI Follow-Up</span>
                              <ChevronRight className="w-3 h-3" />
                            </button>
                            {faq.link && (
                              <Link
                                href={faq.link.href}
                                onClick={() => setIsOpen(false)}
                                className="text-[11px] font-bold text-slate-600 dark:text-slate-400 hover:text-emerald-600 flex items-center gap-1"
                              >
                                <span>{faq.link.label}</span>
                                <Zap className="w-3 h-3 text-amber-500" />
                              </Link>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* VIEW 2: Thinking RAG Stream Chat */}
          {activeView === "chat" && (
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Role-Aware Quick Suggestion Chips */}
              <div className="p-2 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200/70 dark:border-slate-800/70 flex gap-1.5 overflow-x-auto no-scrollbar">
                {context.prompts.map((promptText, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={isStreaming}
                    onClick={() => sendRagQuery(promptText)}
                    className="whitespace-nowrap px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[10.5px] font-bold text-slate-700 dark:text-slate-300 hover:border-emerald-500 hover:text-emerald-600 transition-all flex items-center gap-1 shrink-0 shadow-2xs cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-2.5 h-2.5 text-amber-500" />
                    <span>{promptText}</span>
                  </button>
                ))}
              </div>

              {/* Messages List */}
              <div className="flex-1 p-3.5 overflow-y-auto space-y-3.5 text-xs bg-slate-50/50 dark:bg-slate-950/40">
                {messages.map((m) => {
                  const isBot = m.sender === "bot";
                  const showThoughts = !!expandedThoughtIds[m.id];
                  const hasMeta =
                    isBot &&
                    (m.thoughtSummary || (m.toolsCalled && m.toolsCalled.length > 0) || (m.citations && m.citations.length > 0));

                  return (
                    <div key={m.id} className={`flex gap-2.5 ${isBot ? "justify-start" : "justify-end"}`}>
                      {isBot && (
                        <div className="w-7 h-7 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                          <Bot className="w-4 h-4" />
                        </div>
                      )}

                      <div
                        className={`max-w-[86%] p-3.5 rounded-2xl ${isBot
                            ? "bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-800 dark:text-slate-200 shadow-sm"
                            : "bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-medium shadow-md rounded-br-xs"
                          }`}
                      >
                        {m.text ? (
                          isBot ? (
                            <SafeMarkdown text={m.text} />
                          ) : (
                            <div className="whitespace-pre-wrap leading-relaxed">{m.text}</div>
                          )
                        ) : (
                          <div className="space-y-2.5 py-0.5">
                            {/* Stage Header + Live Elapsed Timer */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-extrabold">
                                <span className="relative flex h-2.5 w-2.5">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                                </span>
                                <Brain className="w-3.5 h-3.5 animate-pulse" />
                                <span className="truncate">{thinkingStatus || "Thinking carefully..."}</span>
                              </div>
                              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 shrink-0 tabular-nums">
                                {(thinkingElapsedMs / 1000).toFixed(1)}s
                              </span>
                            </div>

                            {/* Interactive 4-Step Pipeline Indicator */}
                            <div className="grid grid-cols-4 gap-1 text-[9.5px] font-bold">
                              {[
                                { id: "retrieving", label: "Search KB" },
                                { id: "sources_found", label: "Match Docs" },
                                { id: "thinking", label: "Reason" },
                                { id: "verifying", label: "Verify" },
                              ].map((st, sIdx) => {
                                const order = ["connecting", "retrieving", "sources_found", "thinking", "tool", "verifying"];
                                const currIdx = Math.max(0, order.indexOf(thinkingStep));
                                const targetIdx = order.indexOf(st.id);
                                const isDone = currIdx > targetIdx;
                                const isActive = currIdx === targetIdx || (thinkingStep === "tool" && st.id === "thinking");
                                return (
                                  <div
                                    key={st.id}
                                    className={`px-1.5 py-1 rounded-lg text-center border transition-all ${
                                      isDone
                                        ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                                        : isActive
                                        ? "bg-indigo-500/15 border-indigo-500/40 text-indigo-700 dark:text-indigo-300 animate-pulse"
                                        : "bg-slate-50 dark:bg-slate-950 border-slate-200/70 dark:border-slate-800 text-slate-400"
                                    }`}
                                  >
                                    {sIdx + 1}. {st.label}
                                  </div>
                                );
                              })}
                            </div>

                            {/* Live Matched Knowledge Badges */}
                            {liveMatchedSources.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {liveMatchedSources.map((src) => (
                                  <span
                                    key={src.title}
                                    className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold"
                                  >
                                    ✓ {src.title}
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* Live Tool Checks */}
                            {liveToolsRunning.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {liveToolsRunning.map((tl) => (
                                  <span
                                    key={tl}
                                    className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-[10px] font-mono font-bold"
                                  >
                                    ⚡ {tl.replace(/_/g, " ")}
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* Interactive Rotating Milkify Tip Card */}
                            <button
                              type="button"
                              onClick={() => setTipIndex((i) => (i + 1) % MILKIFY_THINKING_TIPS.length)}
                              className="w-full text-left p-2.5 rounded-xl bg-gradient-to-r from-slate-50 to-emerald-50/60 dark:from-slate-950 dark:to-emerald-950/25 border border-slate-200/80 dark:border-slate-800 hover:border-emerald-400 transition cursor-pointer space-y-1"
                              title="Click to see another Milkify tip"
                            >
                              <div className="flex items-center justify-between text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                                <span className="flex items-center gap-1">
                                  <Sparkles className="w-3 h-3 text-amber-500" /> Did You Know?
                                </span>
                                <span className="text-[9.5px] font-semibold text-slate-400">Tap for next tip →</span>
                              </div>
                              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                                {MILKIFY_THINKING_TIPS[tipIndex]}
                              </p>
                            </button>
                          </div>
                        )}

                        {/* Collapsible Reasoning & Grounding Citations */}
                        {hasMeta && (
                          <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedThoughtIds((prev) => ({ ...prev, [m.id]: !prev[m.id] }))
                              }
                              className="w-full flex items-center justify-between text-[10.5px] font-bold text-slate-500 dark:text-slate-400 hover:text-emerald-600 cursor-pointer"
                            >
                              <span className="flex items-center gap-1">
                                <Database className="w-3 h-3 text-emerald-500" />
                                Verified: {m.citations?.length || 0} sources
                                {m.toolsCalled?.length ? ` • ${m.toolsCalled.length} live check(s)` : ""}
                              </span>
                              {showThoughts ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                            </button>

                            {showThoughts && (
                              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 text-[10.5px] space-y-2">
                                {m.thoughtSummary && (
                                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                                    <strong className="text-slate-800 dark:text-white block mb-0.5">Reasoning Summary:</strong>
                                    {m.thoughtSummary}
                                  </p>
                                )}
                                {m.toolsCalled?.length > 0 && (
                                  <div className="flex flex-wrap gap-1">
                                    {m.toolsCalled.map((t) => (
                                      <span
                                        key={t}
                                        className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-mono text-[9.5px]"
                                      >
                                        ⚡ {t}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                {m.citations?.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5 pt-1">
                                    {m.citations.map((c) => (
                                      <Link
                                        key={c.chunkId}
                                        href={c.routeHref || "/"}
                                        onClick={() => setIsOpen(false)}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 font-bold hover:border-emerald-500"
                                      >
                                        <span>{c.title}</span>
                                        <ExternalLink className="w-2.5 h-2.5" />
                                      </Link>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {isBot && m.retryQuery && !isStreaming && (
                          <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                            <button
                              type="button"
                              onClick={() => sendRagQuery(m.retryQuery)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold text-[11px] hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Retry Question</span>
                            </button>
                          </div>
                        )}

                        <div
                          className={`text-[9px] mt-1.5 text-right flex items-center justify-end gap-1.5 ${isBot ? "text-slate-400" : "text-blue-100"
                            }`}
                        >
                          {m.modelUsed && <span className="font-mono opacity-75">{m.modelUsed}</span>}
                          <span>{m.timestamp}</span>
                        </div>
                      </div>

                      {!isBot && (
                        <div className="w-7 h-7 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                          <User className="w-4 h-4" />
                        </div>
                      )}
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input Bar */}
              <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendRagQuery();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    maxLength={1000}
                    placeholder={
                      context.persona === "admin"
                        ? "Ask live milk stats, Cash in Drawer, Khata dues..."
                        : "Ask anything in English, हिंदी, or मराठी..."
                    }
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    className="flex-1 px-4 py-2.5 rounded-2xl text-xs bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  />
                  {isStreaming ? (
                    <button
                      type="button"
                      onClick={stopGeneration}
                      aria-label="Stop response"
                      className="p-2.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white transition-all shadow-md cursor-pointer"
                    >
                      <Square className="w-4 h-4 fill-white" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={!inputText.trim()}
                      aria-label="Send question"
                      className="p-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white transition-all shadow-md shadow-emerald-600/20 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  )}
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}

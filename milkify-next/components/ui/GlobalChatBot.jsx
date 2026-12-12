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
  ChevronRight,
  ChevronDown,
  Square,
  ExternalLink,
  GripVertical,
  LocateFixed,
  PanelLeft,
  PanelRight,
  AlertCircle,
} from "lucide-react";

function formatInlineText(line, keyPrefix, onClose) {
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(\/[^)\s]+\))/g;
  const parts = String(line).split(tokenRegex);

  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={`${keyPrefix}-c-${idx}`}
          className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[11px] text-emerald-700 dark:text-emerald-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\((\/[^)\s]+)\)$/);
    if (linkMatch && !linkMatch[2].startsWith("//")) {
      return (
        <Link
          key={`${keyPrefix}-l-${idx}`}
          href={linkMatch[2]}
          onClick={onClose}
          className="font-semibold text-emerald-600 dark:text-emerald-400 underline underline-offset-2 hover:text-emerald-500"
        >
          {linkMatch[1]}
        </Link>
      );
    }
    return <span key={`${keyPrefix}-t-${idx}`}>{part}</span>;
  });
}

function SafeMarkdown({ text, onNavigate }) {
  const lines = String(text || "").split("\n");
  return (
    <div className="space-y-1.5 leading-relaxed text-[12.5px] text-slate-700 dark:text-slate-200">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;

        if (/^#{1,3}\s+/.test(trimmed)) {
          return (
            <div key={i} className="font-bold text-slate-900 dark:text-white pt-1">
              {formatInlineText(trimmed.replace(/^#{1,3}\s+/, ""), `h-${i}`, onNavigate)}
            </div>
          );
        }

        const isBullet = /^([•\-*]|\d+\.)\s+/.test(trimmed);
        if (isBullet) {
          const clean = trimmed.replace(/^([•\-*]|\d+\.)\s+/, "");
          return (
            <div key={i} className="pl-2 flex items-start gap-2">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
              <div className="flex-1">{formatInlineText(clean, `b-${i}`, onNavigate)}</div>
            </div>
          );
        }

        return <div key={i}>{formatInlineText(line, `p-${i}`, onNavigate)}</div>;
      })}
    </div>
  );
}

function resolvePersonaContext(pathname = "/") {
  if (pathname.startsWith("/dashboard")) {
    return {
      persona: "admin",
      endpoint: "/api/ai/rag/admin",
      subtitle: "Dairy Admin Assistant",
      fabLabel: "Milkify Mitra",
      welcomeText:
        "Namaste! I am **Milkify Mitra**, your smart dairy assistant. Ask me about live milk stats, Cash in Drawer, Udhaar dues, low stock, or workflows in English, हिंदी, or मराठी.",
      prompts: [
        "Today's milk collection & active farmers",
        "Store Day-Book & Cash in Drawer",
        "Low-stock & expiring products",
      ],
    };
  }

  if (pathname.startsWith("/store/") && !pathname.startsWith("/store/track/")) {
    const slug = pathname.split("/")[2] || "";
    return {
      persona: "store",
      slug,
      endpoint: `/api/ai/rag/store/${encodeURIComponent(slug)}`,
      subtitle: `Store Helper • ${slug}`,
      fabLabel: "Milkify Mitra",
      welcomeText:
        "Namaste! I am **Milkify Mitra**. Ask me about fresh ghee, paneer, milk prices, stock availability, village delivery radius, or Farmer Milk-Pay checkout.",
      prompts: [
        "Which dairy items & ghee are in stock?",
        "Delivery fee & village radius?",
        "How does Farmer Milk-Pay work?",
      ],
    };
  }

  return {
    persona: "public",
    endpoint: "/api/ai/rag/public",
    subtitle: "Smart Dairy Companion",
    fabLabel: "Milkify Mitra",
    welcomeText:
      "Namaste! I am **Milkify Mitra**, your smart dairy companion. Ask me anything about farmer benefits, 10-day billing, Store POS & Khata, or plans in English, हिंदी, or मराठी.",
    prompts: [
      "Why is Milkify good for farmers?",
      "Compare pricing plans & free trial",
      "What are Milkify AI's limitations?",
    ],
  };
}

export default function GlobalChatBot() {
  const pathname = usePathname() || "/";
  const context = useMemo(() => resolvePersonaContext(pathname), [pathname]);

  const [isOpen, setIsOpen] = useState(false);
  const [dockSide, setDockSide] = useState("right"); // "left" | "right"
  const [expandedDetailIds, setExpandedDetailIds] = useState({});
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [thinkingStatus, setThinkingStatus] = useState("");
  const [thinkingElapsedMs, setThinkingElapsedMs] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);
  const [fabPos, setFabPos] = useState(null);
  const [dialogPos, setDialogPos] = useState(null);
  const [draggingTarget, setDraggingTarget] = useState(null);

  const fabRef = useRef(null);
  const dialogRef = useRef(null);
  const dragMetaRef = useRef(null);
  const justDraggedRef = useRef(false);
  const abortControllerRef = useRef(null);
  const messagesEndRef = useRef(null);

  const INTERACTIVE_TIPS = useMemo(
    () => [
      "Morning pours save in under 4 seconds with keyboard-only Fat/SNF entry.",
      "With Milk-Pay, farmers buy cattle feed cash-free and settle via 10-day billing.",
      "Every walk-in POS sale syncs online stock live and prints 80mm thermal or A4 GST slips.",
      "Track Customer Udhaar, Vendor Payables & Net Cash in Drawer in one Store portal.",
      "Drag Milkify Mitra anywhere on screen, or toggle Left / Right dock in the header.",
    ],
    []
  );

  const isVisibleOnRoute =
    pathname === "/" ||
    pathname.startsWith("/gallery") ||
    pathname.startsWith("/version") ||
    pathname.startsWith("/dashboard") ||
    (pathname.startsWith("/store/") && !pathname.startsWith("/store/track/"));

  useEffect(() => {
    setMessages([
      {
        id: `welcome-${context.persona}`,
        sender: "bot",
        text: context.welcomeText,
        timestamp: "Just now",
        isWelcome: true,
      },
    ]);
  }, [context.persona, context.slug, context.welcomeText]);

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
      setTipIndex((i) => (i + 1) % INTERACTIVE_TIPS.length);
    }, 2800);
    return () => {
      clearInterval(timer);
      clearInterval(tipTimer);
    };
  }, [isStreaming, INTERACTIVE_TIPS.length]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen, thinkingStatus]);

  useEffect(() => {
    const onOpenAi = () => setIsOpen(true);
    window.addEventListener("milkify:open-ai-chatbot", onOpenAi);
    return () => window.removeEventListener("milkify:open-ai-chatbot", onOpenAi);
  }, []);

  const clampToViewport = (x, y, width, height) => {
    if (typeof window === "undefined") return { x, y };
    const pad = 10;
    const maxX = Math.max(pad, window.innerWidth - (width || 200) - pad);
    const maxY = Math.max(pad, window.innerHeight - (height || 52) - pad);
    return {
      x: Math.min(Math.max(pad, Math.round(x)), maxX),
      y: Math.min(Math.max(pad, Math.round(y)), maxY),
    };
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const savedDock = localStorage.getItem("milkify_ai_dock_side_v1");
      if (savedDock === "left" || savedDock === "right") {
        setDockSide(savedDock);
      }
      const savedFab = JSON.parse(localStorage.getItem("milkify_ai_fab_pos_v1") || "null");
      if (savedFab && Number.isFinite(savedFab.x) && Number.isFinite(savedFab.y)) {
        setFabPos(clampToViewport(savedFab.x, savedFab.y, 190, 48));
      }
      const savedDialog = JSON.parse(localStorage.getItem("milkify_ai_dialog_pos_v1") || "null");
      if (savedDialog && Number.isFinite(savedDialog.x) && Number.isFinite(savedDialog.y)) {
        setDialogPos(clampToViewport(savedDialog.x, savedDialog.y, 410, 580));
      }
    } catch {}
  }, []);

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
      if (meta.target === "fab") setFabPos(next);
      else setDialogPos(next);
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
          ? clampToViewport(prev.x, prev.y, fabRef.current?.offsetWidth || 190, fabRef.current?.offsetHeight || 48)
          : prev
      );
      setDialogPos((prev) =>
        prev
          ? clampToViewport(prev.x, prev.y, dialogRef.current?.offsetWidth || 410, dialogRef.current?.offsetHeight || 580)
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

  const setDefaultDockSide = (side) => {
    setDockSide(side);
    setDialogPos(null);
    setFabPos(null);
    try {
      localStorage.setItem("milkify_ai_dock_side_v1", side);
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

  const sendMessage = async (rawQuery) => {
    const query = String(rawQuery || inputText).trim();
    if (!query || isStreaming) return;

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
      aiStatus: "ok",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const historyPayload = messages
      .filter((m) => !m.isWelcome)
      .slice(-6)
      .map((m) => ({ sender: m.sender, text: m.text }));

    setMessages((prev) => [...prev, userMsg, placeholderBot]);
    setIsStreaming(true);
    setThinkingStatus("Understanding your question...");

    const controller = new AbortController();
    abortControllerRef.current = controller;
    let timedOutByClient = false;
    const clientTimeoutId = setTimeout(() => {
      timedOutByClient = true;
      controller.abort();
    }, 24000);

    const applyJsonPayload = (json, isError = false) => {
      const answerText =
        json?.answer ||
        json?.message ||
        json?.msg ||
        "Milkify Mitra could not complete that right now. Please tap Retry below.";
      const aiStatus = json?.aiStatus || (isError ? "unavailable" : "ok");
      setMessages((prev) =>
        prev.map((m) =>
          m.id === botMsgId
            ? {
                ...m,
                text: answerText,
                citations: json?.citations || [],
                toolsCalled: json?.toolsCalled || [],
                thoughtSummary: json?.thoughtSummary || "",
                aiStatus,
                retryQuery: isError || aiStatus !== "ok" ? query : undefined,
              }
            : m
        )
      );
    };

    const runNonStreamFallback = async () => {
      const fallbackRes = await fetch(`${context.endpoint}?stream=false`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ query: query.slice(0, 1000), history: historyPayload }),
        signal: controller.signal,
      });
      const fallbackJson = await fallbackRes.json().catch(() => ({}));
      applyJsonPayload(fallbackJson, !fallbackRes.ok);
    };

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
      if (!response.ok || contentType.includes("application/json")) {
        const json = await response.json().catch(() => ({}));
        applyJsonPayload(json, !response.ok);
        return;
      }

      if (!response.body) {
        await runNonStreamFallback();
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";
      let receivedText = "";
      let receivedDone = false;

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
        } else if (eventType === "meta") {
          setThinkingStatus("Preparing your answer...");
          const metaStatus = parsed.aiStatus || "ok";
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botMsgId
                ? {
                    ...m,
                    thoughtSummary: parsed.thoughtSummary || "",
                    toolsCalled: parsed.toolsCalled || [],
                    citations: parsed.citations || [],
                    aiStatus: metaStatus,
                    retryQuery: metaStatus !== "ok" ? query : m.retryQuery,
                  }
                : m
            )
          );
        } else if (eventType === "delta") {
          const piece = parsed.text || "";
          receivedText += piece;
          setMessages((prev) =>
            prev.map((m) => (m.id === botMsgId ? { ...m, text: m.text + piece } : m))
          );
        } else if (eventType === "done") {
          receivedDone = true;
          if (parsed.aiStatus && parsed.aiStatus !== "ok") {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === botMsgId ? { ...m, aiStatus: parsed.aiStatus, retryQuery: query } : m
              )
            );
          }
        } else if (eventType === "error") {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botMsgId
                ? {
                    ...m,
                    text:
                      parsed.message ||
                      "Milkify Mitra had a temporary interruption. Tap Retry below.",
                    aiStatus: "unavailable",
                    retryQuery: query,
                  }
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

      // Auto-recover transparently if stream closed before delivering content
      if (!receivedText.trim() && !receivedDone) {
        setThinkingStatus("Reconnecting smoothly...");
        await runNonStreamFallback();
      }
    } catch (err) {
      if (err.name === "AbortError" && !timedOutByClient) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botMsgId
              ? { ...m, text: m.text || "Response stopped.", retryQuery: query }
              : m
          )
        );
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botMsgId
              ? {
                  ...m,
                  text: timedOutByClient
                    ? "The assistant took longer than expected. Tap Retry below for a fresh answer."
                    : "Could not reach Milkify Mitra right now. Check your connection and tap Retry.",
                  aiStatus: "unavailable",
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

  const dockClass = dockSide === "left" ? "bottom-5 left-5" : "bottom-5 right-5";
  const showStarterSuggestions = messages.length === 1 && !isStreaming;

  return (
    <>
      {/* Floating Action Button (Draggable + Left/Right Dockable) */}
      {!isOpen && (
        <div
          ref={fabRef}
          onPointerDown={(e) => startDrag("fab", e)}
          style={fabPos ? { left: `${fabPos.x}px`, top: `${fabPos.y}px` } : undefined}
          className={`fixed z-40 touch-none select-none ${fabPos ? "" : dockClass} ${
            draggingTarget === "fab" ? "scale-105 cursor-grabbing" : "cursor-grab"
          }`}
        >
          <button
            type="button"
            onClick={() => {
              if (justDraggedRef.current) return;
              setIsOpen(true);
            }}
            aria-label="Open Milkify Mitra Assistant"
            title="Click to chat • Drag to move anywhere"
            className={`group flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-slate-900 dark:bg-emerald-600 text-white shadow-xl shadow-slate-900/20 border border-white/15 font-semibold text-xs ${
              draggingTarget === "fab"
                ? "ring-4 ring-emerald-400/40 cursor-grabbing"
                : "hover:bg-slate-800 dark:hover:bg-emerald-500 hover:scale-[1.03] active:scale-95 transition-all duration-200 cursor-grab"
            }`}
          >
            <GripVertical className="w-3.5 h-3.5 text-white/60 -ml-0.5 shrink-0" />
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
            </span>
            <Sparkles className="w-4 h-4 text-emerald-300 dark:text-white shrink-0" />
            <span className="tracking-tight whitespace-nowrap">{context.fabLabel}</span>
          </button>
        </div>
      )}

      {/* Clean Minimal Professional Chat Dialog */}
      {isOpen && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-label="Milkify Mitra Assistant"
          style={dialogPos ? { left: `${dialogPos.x}px`, top: `${dialogPos.y}px` } : undefined}
          className={`fixed z-50 w-[92vw] sm:w-[410px] max-h-[82vh] h-[580px] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden ${
            dialogPos ? "" : dockClass
          } ${draggingTarget === "dialog" ? "ring-2 ring-emerald-500/60 select-none" : ""}`}
        >
          {/* Draggable Top Header + Left/Right Dock Switcher */}
          <div
            onPointerDown={(e) => startDrag("dialog", e)}
            onDoubleClick={resetChatPosition}
            title="Drag header to move anywhere • Double-click to snap to default corner"
            className={`px-3.5 py-3 bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950 text-white flex items-center justify-between gap-2 touch-none select-none ${
              draggingTarget === "dialog" ? "cursor-grabbing" : "cursor-grab"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <GripVertical className="w-4 h-4 text-white/45 shrink-0" />
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-sm leading-tight truncate flex items-center gap-1.5">
                  <span>Milkify Mitra</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                </div>
                <div className="text-[11px] text-slate-300 truncate">{context.subtitle}</div>
              </div>
            </div>

            {/* Header Controls: Left/Right Default Position + Snap + Reset + Close */}
            <div className="flex items-center gap-1 shrink-0">
              <div
                className="flex items-center bg-white/10 rounded-lg p-0.5 mr-0.5"
                title="Set default left or right corner"
              >
                <button
                  type="button"
                  onClick={() => setDefaultDockSide("left")}
                  aria-label="Dock chatbot to bottom-left"
                  title="Default position: Bottom-Left"
                  className={`p-1 rounded-md transition cursor-pointer ${
                    dockSide === "left" && !dialogPos
                      ? "bg-emerald-500 text-white shadow-xs"
                      : "text-white/70 hover:text-white"
                  }`}
                >
                  <PanelLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDefaultDockSide("right")}
                  aria-label="Dock chatbot to bottom-right"
                  title="Default position: Bottom-Right"
                  className={`p-1 rounded-md transition cursor-pointer ${
                    dockSide === "right" && !dialogPos
                      ? "bg-emerald-500 text-white shadow-xs"
                      : "text-white/70 hover:text-white"
                  }`}
                >
                  <PanelRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {(dialogPos || fabPos) && (
                <button
                  type="button"
                  onClick={resetChatPosition}
                  title={`Snap back to ${dockSide}`}
                  className="p-1.5 rounded-lg hover:bg-white/15 text-white/75 hover:text-white transition-colors cursor-pointer"
                >
                  <LocateFixed className="w-3.5 h-3.5" />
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
                      isWelcome: true,
                    },
                  ])
                }
                title="New conversation"
                className="p-1.5 rounded-lg hover:bg-white/15 text-white/75 hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close"
                className="p-1.5 rounded-lg hover:bg-white/15 text-white/75 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Clean Messages Body */}
          <div className="flex-1 p-3.5 overflow-y-auto space-y-3 bg-slate-50/70 dark:bg-slate-950/50">
            {messages.map((m) => {
              const isBot = m.sender === "bot";
              const showDetails = !!expandedDetailIds[m.id];
              const hasDetails =
                isBot &&
                ((m.citations && m.citations.length > 0) || (m.toolsCalled && m.toolsCalled.length > 0));

              return (
                <div key={m.id} className={`flex gap-2 ${isBot ? "justify-start" : "justify-end"}`}>
                  {isBot && (
                    <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 ${
                      isBot
                        ? m.aiStatus === "unavailable"
                          ? "bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 shadow-2xs"
                          : "bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs"
                        : "bg-slate-900 dark:bg-emerald-600 text-white text-[12.5px] shadow-sm rounded-br-xs"
                    }`}
                  >
                    {m.text ? (
                      isBot ? (
                        <SafeMarkdown text={m.text} onNavigate={() => setIsOpen(false)} />
                      ) : (
                        <div className="whitespace-pre-wrap leading-relaxed">{m.text}</div>
                      )
                    ) : (
                      /* Interactive Animated Thinking State */
                      <div className="space-y-2.5 py-1 min-w-[220px]">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold text-xs">
                            <span className="flex items-end gap-0.5 h-3.5" aria-hidden="true">
                              <span className="w-1 h-2 rounded-full bg-emerald-500 animate-pulse" />
                              <span className="w-1 h-3.5 rounded-full bg-emerald-400 animate-bounce" />
                              <span className="w-1 h-2.5 rounded-full bg-teal-500 animate-pulse" />
                            </span>
                            <span className="truncate">{thinkingStatus || "Thinking..."}</span>
                          </div>
                          <span className="font-mono text-[10px] text-slate-400 tabular-nums shrink-0">
                            {(thinkingElapsedMs / 1000).toFixed(1)}s
                          </span>
                        </div>

                        <div className="space-y-1.5 animate-pulse">
                          <div className="h-2 bg-slate-200/80 dark:bg-slate-800 rounded-full w-4/5" />
                          <div className="h-2 bg-slate-200/60 dark:bg-slate-800/80 rounded-full w-3/5" />
                        </div>

                        <button
                          type="button"
                          onClick={() => setTipIndex((i) => (i + 1) % INTERACTIVE_TIPS.length)}
                          className="w-full text-left px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 hover:border-emerald-400 transition cursor-pointer"
                          title="Tap for another quick Milkify tip"
                        >
                          <div className="flex items-center justify-between text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 mb-0.5">
                            <span className="flex items-center gap-1">
                              <Sparkles className="w-3 h-3" /> Quick Tip
                            </span>
                            <span className="text-slate-400">Next →</span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                            {INTERACTIVE_TIPS[tipIndex]}
                          </p>
                        </button>
                      </div>
                    )}

                    {/* Degraded Backup / Failure Recovery Controls */}
                    {isBot && m.aiStatus === "degraded" && m.text && (
                      <div className="mt-2 pt-1.5 border-t border-amber-200/60 dark:border-amber-900/40 flex items-center justify-between gap-2 text-[10.5px] text-amber-700 dark:text-amber-300">
                        <span className="flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 shrink-0" />
                          <span>Verified offline help (live AI busy)</span>
                        </span>
                        {!isStreaming && m.retryQuery && (
                          <button
                            type="button"
                            onClick={() => sendMessage(m.retryQuery)}
                            className="font-semibold underline hover:text-amber-600 cursor-pointer shrink-0"
                          >
                            Retry AI
                          </button>
                        )}
                      </div>
                    )}

                    {isBot && m.aiStatus !== "degraded" && m.retryQuery && !isStreaming && (
                      <div className="mt-2 pt-2 border-t border-slate-200/70 dark:border-slate-800 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => sendMessage(m.retryQuery)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] transition cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Try Again</span>
                        </button>
                      </div>
                    )}

                    {/* Clean Minimal Related Links Expander */}
                    {hasDetails && (
                      <div className="mt-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedDetailIds((prev) => ({ ...prev, [m.id]: !prev[m.id] }))
                          }
                          className="flex items-center gap-1 text-[10.5px] font-medium text-slate-400 hover:text-emerald-600 cursor-pointer"
                        >
                          <span>Helpful links ({m.citations?.length || 0})</span>
                          {showDetails ? (
                            <ChevronDown className="w-3 h-3" />
                          ) : (
                            <ChevronRight className="w-3 h-3" />
                          )}
                        </button>

                        {showDetails && (
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {m.citations.map((c) => (
                              <Link
                                key={c.chunkId}
                                href={c.routeHref || "/"}
                                onClick={() => setIsOpen(false)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-[10.5px] font-medium text-emerald-700 dark:text-emerald-400 hover:border-emerald-500"
                              >
                                <span>{c.title}</span>
                                <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <div
                      className={`text-[9.5px] mt-1 text-right ${
                        isBot ? "text-slate-400" : "text-slate-300 dark:text-emerald-100"
                      }`}
                    >
                      {m.timestamp}
                    </div>
                  </div>

                  {!isBot && (
                    <div className="w-7 h-7 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              );
            })}

            {/* Clean Starter Prompt Pills (Visible on fresh conversation) */}
            {showStarterSuggestions && (
              <div className="pt-1 pl-9 flex flex-wrap gap-1.5">
                {context.prompts.map((promptText, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => sendMessage(promptText)}
                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition shadow-2xs cursor-pointer text-left"
                  >
                    {promptText}
                  </button>
                ))}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Clean Input Bar */}
          <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                maxLength={1000}
                placeholder={
                  context.persona === "admin"
                    ? "Ask Milkify Mitra about dairy stats or guides..."
                    : "Ask Milkify Mitra anything..."
                }
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-xl text-xs bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              {isStreaming ? (
                <button
                  type="button"
                  onClick={stopGeneration}
                  aria-label="Stop response"
                  className="p-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white transition cursor-pointer"
                >
                  <Square className="w-4 h-4 fill-white" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!inputText.trim()}
                  aria-label="Send message"
                  className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white transition shadow-sm cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              )}
            </form>
          </div>
        </div>
      )}
    </>
  );
}

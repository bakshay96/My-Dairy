"use client";

import Link from "next/link";
import { useState } from "react";
import Brand from "@/components/ui/Brand";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { Button } from "@/components/ui/button";
import MilkifyMediaGallery from "@/components/landing/MilkifyMediaGallery";
import { ArrowLeft, ArrowRight, Film, Languages } from "lucide-react";

const HERO_LANGUAGES = [
  { code: "en", nativeLabel: "English", helper: "Watch Ecosystem Promo in English" },
  { code: "hi", nativeLabel: "हिंदी (Hindi)", helper: "हिंदी में मिल्कीफाय वीडियो देखें" },
  { code: "mr", nativeLabel: "मराठी (Marathi)", helper: "मराठीत मिल्कीफाय व्हिडिओ पहा" },
];

export default function MilkifyGalleryPage() {
  const [preferredLang, setPreferredLang] = useState("en");

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Header */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-white/85 dark:bg-slate-950/85 border-b border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-3">
              <Brand textClassName="text-slate-900 dark:text-white font-black" />
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold border border-emerald-500/25">
              <Film className="w-3 h-3" /> Video &amp; Photo Gallery
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/">
              <Button variant="ghost" className="text-xs font-bold rounded-xl gap-1.5">
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
              </Button>
            </Link>
            <ThemeToggle />
            <Link href="/login">
              <Button className="h-9 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md">
                Start Free Trial <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Dedicated Language Hero Banner */}
      <section className="pt-10 pb-2 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white p-6 sm:p-8 shadow-2xl border border-emerald-800/40 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/30">
              <Languages className="w-3.5 h-3.5" /> Multi-Language Dairy Cinema (EN / हिंदी / मराठी)
            </div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
              Milkify Official Video Library &amp; Visual Showcase
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Every official Milkify reel from rural collection centers, POS retail counters, and our multi-language animated ecosystem walkthrough in one high-speed showcase.
            </p>
          </div>

          <div className="flex flex-col gap-2 shrink-0">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              Choose Narration Language
            </span>
            <div className="flex flex-wrap gap-2">
              {HERO_LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setPreferredLang(l.code)}
                  title={l.helper}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer border ${
                    preferredLang === l.code
                      ? "bg-emerald-500 text-white border-emerald-400 shadow-lg shadow-emerald-500/30"
                      : "bg-white/10 text-slate-200 border-white/15 hover:bg-white/20"
                  }`}
                >
                  {l.nativeLabel}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Main Interactive Video & Photo Showcase */}
      <main>
        <MilkifyMediaGallery fullPageMode initialLanguage={preferredLang} />
      </main>
    </div>
  );
}

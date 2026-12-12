"use client";

import Link from "next/link";
import Brand from "@/components/ui/Brand";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { Button } from "@/components/ui/button";
import MilkifyMediaGallery from "@/components/landing/MilkifyMediaGallery";
import { ArrowLeft, ArrowRight, Film } from "lucide-react";

export default function MilkifyGalleryPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Header */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-white/85 dark:bg-slate-950/85 border-b border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-3">
              <Brand textClassName="text-slate-900 dark:text-white font-black" />
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold border border-emerald-500/25">
              <Film className="w-3 h-3" /> Interactive Gallery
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

      {/* Main Interactive Video & Photo Showcase */}
      <main>
        <MilkifyMediaGallery fullPageMode />
      </main>
    </div>
  );
}

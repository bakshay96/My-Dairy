"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Package, TrendingUp, AlertTriangle, Download, Truck, Loader2 } from "lucide-react";

export default function MilkifyValuationPanel({ onRestockPurchase }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [filterMode, setFilterMode] = useState("all"); // all | low_stock | expiring | top_margin

  const fetchValuation = async () => {
    try {
      setLoading(true);
      const res = await api.get("/store/admin/analytics/valuation");
      if (res.data?.success) setData(res.data);
    } catch {
      toast.error("Failed to load inventory valuation");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchValuation();
  }, []);

  const summary = data?.summary || {};
  let items = data?.items || [];

  if (filterMode === "low_stock") {
    items = items.filter((it) => it.isOutOfStock || it.isLowStock);
  } else if (filterMode === "expiring") {
    items = items.filter((it) => ["expired", "critical_7d", "warning_30d"].includes(it.expiryStatus));
  } else if (filterMode === "top_margin") {
    items = [...items].sort((a, b) => b.marginPct - a.marginPct);
  }

  const handleExportCsv = () => {
    const rows = [
      ["Product", "Category", "Stock", "Unit", "Cost Price", "Selling Price", "Margin %", "Stock Cost Value", "Stock Sale Value", "Expiry Status"],
      ...items.map((x) => [
        x.name,
        x.category,
        x.stockQuantity,
        x.unit,
        x.costPrice,
        x.sellingPrice,
        `${x.marginPct}%`,
        x.stockCostValue,
        x.stockSellingValue,
        x.expiryStatus,
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `milkify_stock_valuation_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Package className="w-4 h-4 text-emerald-600" />
            Inventory Valuation, Batch Expiry &amp; Margin Analytics
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-500" />}
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Live stock asset worth, cost-vs-retail gross profit margin, and restock triggers
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "all", label: `All (${data?.items?.length || 0})` },
            { id: "low_stock", label: `Low Stock (${(summary.lowStockCount || 0) + (summary.outOfStockCount || 0)})` },
            { id: "expiring", label: `Expiry Risk (${(summary.expiringSoonCount || 0) + (summary.expiredCount || 0)})` },
            { id: "top_margin", label: "Top Margin %" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterMode(f.id)}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition ${
                filterMode === f.id
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              {f.label}
            </button>
          ))}
          <Button type="button" size="sm" variant="outline" onClick={handleExportCsv} className="text-[11px] rounded-xl gap-1">
            <Download className="w-3 h-3" /> CSV
          </Button>
        </div>
      </div>

      {/* Valuation Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <span className="text-[10px] font-bold uppercase text-slate-400 block">Stock Asset (At Cost)</span>
          <strong className="text-base font-black text-slate-900 dark:text-white">
            ₹{Number(summary.totalCostValue || 0).toLocaleString("en-IN")}
          </strong>
          <span className="text-[10px] text-slate-400 block">{summary.totalUnitsInStock || 0} units across {summary.totalSkus || 0} SKUs</span>
        </div>
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
          <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400 block">Retail Stock Value</span>
          <strong className="text-base font-black text-emerald-700 dark:text-emerald-300">
            ₹{Number(summary.totalSellingValue || 0).toLocaleString("en-IN")}
          </strong>
          <span className="text-[10px] text-emerald-600 block">Avg Margin {summary.avgMarginPct || 0}%</span>
        </div>
        <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900">
          <span className="text-[10px] font-bold uppercase text-indigo-700 dark:text-indigo-400 block flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> Potential Gross Profit
          </span>
          <strong className="text-base font-black text-indigo-700 dark:text-indigo-300">
            ₹{Number(summary.potentialGrossProfit || 0).toLocaleString("en-IN")}
          </strong>
        </div>
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900">
          <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400 block flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" /> Stock / Expiry Alerts
          </span>
          <strong className="text-sm font-black text-amber-700 dark:text-amber-300">
            {(summary.lowStockCount || 0) + (summary.outOfStockCount || 0)} Low • {(summary.expiringSoonCount || 0) + (summary.expiredCount || 0)} Expiry
          </strong>
        </div>
      </div>

      {/* Item Margin Table */}
      <div className="overflow-x-auto max-h-80 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 uppercase text-[10px] sticky top-0 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="px-3 py-2.5">Product</th>
              <th className="px-3 py-2.5 text-center">In Stock</th>
              <th className="px-3 py-2.5 text-right">Cost → Sell</th>
              <th className="px-3 py-2.5 text-right">Margin</th>
              <th className="px-3 py-2.5 text-right">Stock Worth</th>
              <th className="px-3 py-2.5 text-right">Quick Restock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {items.slice(0, 25).map((item) => (
              <tr key={item._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                <td className="px-3 py-2">
                  <div className="font-bold text-slate-800 dark:text-slate-200">{item.name}</div>
                  <span className="text-[10px] text-slate-400 uppercase">{item.category.replace(/_/g, " ")}</span>
                </td>
                <td className="px-3 py-2 text-center">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                      item.isOutOfStock
                        ? "bg-rose-500/15 text-rose-600"
                        : item.isLowStock
                        ? "bg-amber-500/15 text-amber-700"
                        : "bg-emerald-500/10 text-emerald-600"
                    }`}
                  >
                    {item.stockQuantity} {item.unit}
                  </span>
                </td>
                <td className="px-3 py-2 text-right font-mono">
                  ₹{item.costPrice} → <strong>₹{item.sellingPrice}</strong>
                </td>
                <td className="px-3 py-2 text-right font-bold text-emerald-600">
                  {item.marginPct}% (₹{item.unitProfit})
                </td>
                <td className="px-3 py-2 text-right font-bold text-slate-900 dark:text-white">
                  ₹{Number(item.stockSellingValue || 0).toLocaleString("en-IN")}
                </td>
                <td className="px-3 py-2 text-right">
                  <button
                    type="button"
                    onClick={() => onRestockPurchase?.(item)}
                    className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold inline-flex items-center gap-1"
                  >
                    <Truck className="w-3 h-3" /> Purchase
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

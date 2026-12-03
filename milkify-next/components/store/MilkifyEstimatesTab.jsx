"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import {
  FileText,
  Printer,
  Share2,
  Search,
  Loader2,
  CheckCircle2,
  ArrowRightCircle,
  Plus,
} from "lucide-react";

export default function MilkifyEstimatesTab({
  storeName = "Milkify Store",
  onGoToPos,
  onConvertedToBill,
}) {
  const [estimates, setEstimates] = useState([]);
  const [summary, setSummary] = useState({
    totalCount: 0,
    openCount: 0,
    openValue: 0,
    convertedCount: 0,
    challanCount: 0,
  });
  const [loading, setLoading] = useState(false);
  const [docTypeFilter, setDocTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [convertingId, setConvertingId] = useState(null);
  const [convertPayMode, setConvertPayMode] = useState("cash_counter");

  const fetchEstimates = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (docTypeFilter !== "all") params.set("docType", docTypeFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (search.trim()) params.set("search", search.trim());

      const res = await api.get(`/store/admin/estimates?${params.toString()}`);
      if (res.data?.success) {
        setEstimates(res.data.estimates || []);
        if (res.data.summary) setSummary(res.data.summary);
      }
    } catch {
      toast.error("Failed to load estimates & delivery challans");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEstimates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docTypeFilter, statusFilter]);

  const handlePrintEstimate = (estimateNumber) => {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3030/api";
    window.open(
      `${baseUrl}/store/public/estimate/${estimateNumber}/print?autoprint=1`,
      "_blank",
      "width=900,height=760"
    );
  };

  const handleConvertToBill = async (est) => {
    setConvertingId(est._id);
    try {
      const res = await api.post(`/store/admin/estimates/${est._id}/convert-to-bill`, {
        paymentMethod: convertPayMode,
      });
      toast.success(res.data?.message || "Converted to Tax Bill!");
      fetchEstimates();
      onConvertedToBill?.(res.data?.order);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not convert estimate to bill");
    } finally {
      setConvertingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            Proforma Estimates, Quotations &amp; Delivery Challans
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Issue bulk quotes without locking stock, share on WhatsApp, and convert to GST Tax Invoices in 1 click
          </p>
        </div>

        <Button
          type="button"
          onClick={onGoToPos}
          className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          New Quote / Challan in POS
        </Button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <span className="text-[10px] font-bold uppercase text-slate-400 block">Open Quotes</span>
          <strong className="text-lg font-black text-slate-900 dark:text-white">{summary.openCount}</strong>
        </div>
        <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900">
          <span className="text-[10px] font-bold uppercase text-indigo-700 dark:text-indigo-400 block">
            Pipeline Quote Value
          </span>
          <strong className="text-lg font-black text-indigo-700 dark:text-indigo-300">
            ₹{Number(summary.openValue || 0).toLocaleString("en-IN")}
          </strong>
        </div>
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
          <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400 block">
            Converted to Bills
          </span>
          <strong className="text-lg font-black text-emerald-700 dark:text-emerald-300">
            {summary.convertedCount}
          </strong>
        </div>
        <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900">
          <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400 block">
            Delivery Challans
          </span>
          <strong className="text-lg font-black text-amber-700 dark:text-amber-300">{summary.challanCount}</strong>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-3.5 rounded-2xl text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && fetchEstimates()}
              placeholder="Search EST #, CH # or customer..."
              className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-8 pr-3 py-1.5 focus:outline-none"
            />
          </div>
          <select
            value={docTypeFilter}
            onChange={(e) => setDocTypeFilter(e.target.value)}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5"
          >
            <option value="all">All Doc Types</option>
            <option value="estimate">Estimates / Quotes</option>
            <option value="challan">Delivery Challans</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5"
          >
            <option value="all">All Status</option>
            <option value="open">Open Quotes</option>
            <option value="converted">Converted to Bill</option>
          </select>
          <Button type="button" size="sm" variant="outline" onClick={fetchEstimates} className="text-xs rounded-xl font-bold">
            Search
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-slate-500">Convert Payment Mode:</span>
          <select
            value={convertPayMode}
            onChange={(e) => setConvertPayMode(e.target.value)}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs font-semibold"
          >
            <option value="cash_counter">💵 Cash</option>
            <option value="upi_qr">📲 UPI / QR</option>
            <option value="credit">📒 Udhaar Credit</option>
          </select>
        </div>
      </div>

      {/* Estimates Table */}
      <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950/70 text-slate-500 uppercase text-[11px] border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">Document #</th>
                <th className="px-4 py-3">Type &amp; Date</th>
                <th className="px-4 py-3">Party / Customer</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    <Loader2 className="w-4 h-4 animate-spin inline mr-2" /> Loading estimates...
                  </td>
                </tr>
              ) : estimates.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No Proforma Estimates or Delivery Challans yet. Use POS Billing to create one in 1 click.
                  </td>
                </tr>
              ) : (
                estimates.map((est) => {
                  const phone = (est.customerPhone || "").replace(/\D/g, "").slice(-10);
                  return (
                    <tr key={est._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white">
                        {est.estimateNumber}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            est.docType === "challan"
                              ? "bg-amber-500/15 text-amber-700"
                              : "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300"
                          }`}
                        >
                          {est.docType}
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          {new Date(est.createdAt).toLocaleDateString("en-IN")}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-800 dark:text-slate-200">{est.customerName}</div>
                        {phone && <span className="text-[10px] font-mono text-slate-400">{phone}</span>}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {est.itemCount} units ({(est.items || []).length} SKUs)
                      </td>
                      <td className="px-4 py-3 font-black text-slate-900 dark:text-white">
                        ₹{Number(est.grandTotal || 0).toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3">
                        {est.status === "converted" ? (
                          <div>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> Converted
                            </span>
                            <span className="text-[10px] font-mono text-slate-400 block mt-0.5">
                              #{est.convertedOrderNumber}
                            </span>
                          </div>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600">
                            Open
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handlePrintEstimate(est.estimateNumber)}
                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 hover:text-emerald-600"
                            title="Print A4 Estimate / Challan"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          {phone.length === 10 && (
                            <a
                              href={`https://wa.me/91${phone}?text=${encodeURIComponent(
                                `*${est.docType === "challan" ? "DELIVERY CHALLAN" : "QUOTATION"} - ${storeName}*\nDoc #: ${est.estimateNumber}\nParty: ${est.customerName}\nEstimated Total: ₹${est.grandTotal}\nThank you!`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-lg bg-green-500/15 text-green-600"
                              title="Share on WhatsApp"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {est.status === "open" && (
                            <button
                              type="button"
                              disabled={convertingId === est._id}
                              onClick={() => handleConvertToBill(est)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black inline-flex items-center gap-1"
                            >
                              {convertingId === est._id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <ArrowRightCircle className="w-3 h-3" />
                              )}
                              Convert to Bill
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

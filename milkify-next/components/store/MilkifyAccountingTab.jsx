"use client";

import { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import {
  Wallet,
  Plus,
  Trash2,
  Search,
  Loader2,
  Truck,
  Users,
  X,
  ChevronLeft,
  ChevronRight,
  IndianRupee,
  Download,
  Building2,
  RefreshCw,
  AlertTriangle,
  Share2,
} from "lucide-react";

const EXPENSE_CATEGORIES = [
  { id: "electricity", label: "⚡ Electricity & Chiller Power" },
  { id: "transport", label: "🚚 Milk Van / Delivery Fuel" },
  { id: "packaging", label: "📦 Pouches, Cups & Packaging" },
  { id: "cold_storage", label: "❄️ Ice & Cold Storage" },
  { id: "rent", label: "🏪 Shop / Center Rent" },
  { id: "staff_wages", label: "👷 Staff Wages & Tea" },
  { id: "maintenance", label: "🔧 Equipment Repair" },
  { id: "other", label: "🧾 Misc Shop Expense" },
];

export default function MilkifyAccountingTab({
  products = [],
  prefillPurchaseProduct = null,
  onClearPrefillProduct,
  onStockChanged,
}) {
  const [subView, setSubView] = useState(prefillPurchaseProduct ? "purchases" : "expenses");

  // ─── Expense Book State ────────────────────────────────────────────────────
  const [expenses, setExpenses] = useState([]);
  const [expenseSummary, setExpenseSummary] = useState({
    count: 0,
    totalExpenses: 0,
    cashExpenses: 0,
    digitalExpenses: 0,
    categoryBreakdown: {},
  });
  const [cashRegister, setCashRegister] = useState({
    cashSalesCollected: 0,
    cashExpenses: 0,
    cashVendorPaid: 0,
    netCashInDrawer: 0,
  });
  const [expLoading, setExpLoading] = useState(false);
  const [expError, setExpError] = useState("");
  const [expCategoryFilter, setExpCategoryFilter] = useState("all");
  const [expSearch, setExpSearch] = useState("");
  const [expStartDate, setExpStartDate] = useState("");
  const [expEndDate, setExpEndDate] = useState("");
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [expSubmitting, setExpSubmitting] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    title: "",
    category: "electricity",
    amount: "",
    paymentMode: "cash_counter",
    paidTo: "",
    reference: "",
    expenseDate: new Date().toISOString().slice(0, 10),
    notes: "",
  });

  // ─── Supplier Purchases & Vendor Khata State ──────────────────────────────
  const [purchases, setPurchases] = useState([]);
  const [purchaseSummary, setPurchaseSummary] = useState({
    count: 0,
    totalPurchases: 0,
    totalPaid: 0,
    totalPayableDue: 0,
    totalInputGst: 0,
  });
  const [purLoading, setPurLoading] = useState(false);
  const [purError, setPurError] = useState("");
  const [purSearch, setPurSearch] = useState("");
  const [purStatusFilter, setPurStatusFilter] = useState("all");
  const [isAddPurchaseOpen, setIsAddPurchaseOpen] = useState(false);
  const [purSubmitting, setPurSubmitting] = useState(false);
  const [purchaseForm, setPurchaseForm] = useState({
    supplierName: "",
    supplierPhone: "",
    supplierGstin: "",
    supplierInvoiceNo: "",
    paymentMethod: "credit",
    paidAmount: "0",
    purchaseDate: new Date().toISOString().slice(0, 10),
    notes: "",
    items: [],
  });

  // Pay-Out Modal for settling Vendor Udhaar
  const [vendorPayModal, setVendorPayModal] = useState({
    isOpen: false,
    purchase: null,
    amount: "",
    method: "cash_counter",
    reference: "",
    note: "",
    loading: false,
  });

  // Vendor Khata Directory & Ledger Drawer
  const [vendorDrawer, setVendorDrawer] = useState({
    isOpen: false,
    mode: "directory",
    loading: false,
    search: "",
    vendors: [],
    vendor: null,
    summary: null,
    transactions: [],
  });

  // Unique known suppliers from loaded purchases for quick autocomplete
  const knownSuppliers = useMemo(() => {
    const map = new Map();
    for (const p of purchases) {
      if (!p.supplierName) continue;
      const key = p.supplierName.trim().toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          name: p.supplierName.trim(),
          phone: p.supplierPhone || "",
          gstin: p.supplierGstin || "",
        });
      }
    }
    return Array.from(map.values());
  }, [purchases]);

  const fetchExpenses = async (overrides = {}) => {
    const cat = overrides.category ?? expCategoryFilter;
    const sDate = overrides.startDate ?? expStartDate;
    const eDate = overrides.endDate ?? expEndDate;
    const qSearch = overrides.search ?? expSearch;

    try {
      setExpLoading(true);
      setExpError("");
      const params = new URLSearchParams();
      if (sDate) params.set("startDate", sDate);
      if (eDate) params.set("endDate", eDate);
      if (cat && cat !== "all") params.set("category", cat);
      if (String(qSearch || "").trim()) params.set("search", String(qSearch).trim());

      const res = await api.get(`/store/admin/expenses?${params.toString()}`);
      if (res.data?.success) {
        setExpenses(res.data.expenses || []);
        if (res.data.summary) setExpenseSummary(res.data.summary);
        if (res.data.cashRegister) setCashRegister(res.data.cashRegister);
      } else {
        setExpError(res.data?.message || "Unexpected response from expenses endpoint");
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.msg || err.message || "Failed to fetch Milkify expenses";
      setExpError(msg);
      toast.error(msg);
    } finally {
      setExpLoading(false);
    }
  };

  const fetchPurchases = async (overrides = {}) => {
    const pStatus = overrides.paymentStatus ?? purStatusFilter;
    const qSearch = overrides.search ?? purSearch;

    try {
      setPurLoading(true);
      setPurError("");
      const params = new URLSearchParams();
      if (pStatus && pStatus !== "all") params.set("paymentStatus", pStatus);
      if (String(qSearch || "").trim()) params.set("search", String(qSearch).trim());

      const res = await api.get(`/store/admin/purchases?${params.toString()}`);
      if (res.data?.success) {
        setPurchases(res.data.purchases || []);
        if (res.data.summary) setPurchaseSummary(res.data.summary);
      } else {
        setPurError(res.data?.message || "Unexpected response from purchases endpoint");
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.msg || err.message || "Failed to fetch supplier purchases";
      setPurError(msg);
      toast.error(msg);
    } finally {
      setPurLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
    fetchPurchases();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Support 1-click Restock shortcut from Inventory Valuation
  useEffect(() => {
    if (prefillPurchaseProduct) {
      setSubView("purchases");
      setPurchaseForm({
        supplierName: prefillPurchaseProduct.supplierName || "",
        supplierPhone: "",
        supplierGstin: "",
        supplierInvoiceNo: "",
        paymentMethod: "credit",
        paidAmount: "0",
        purchaseDate: new Date().toISOString().slice(0, 10),
        notes: `Restock alert for ${prefillPurchaseProduct.name}`,
        items: [
          {
            productId: prefillPurchaseProduct._id,
            quantity: 20,
            unitCost: prefillPurchaseProduct.costPrice || Math.round((prefillPurchaseProduct.sellingPrice || 100) * 0.8),
            gstRate: 5,
          },
        ],
      });
      setIsAddPurchaseOpen(true);
      onClearPrefillProduct?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefillPurchaseProduct]);

  const handleSaveExpense = async (e) => {
    e.preventDefault();
    setExpSubmitting(true);
    try {
      const res = await api.post("/store/admin/expenses", {
        ...expenseForm,
        amount: Number(expenseForm.amount),
      });
      toast.success(res.data?.message || "Expense recorded!");
      setIsAddExpenseOpen(false);
      setExpenseForm({
        title: "",
        category: "electricity",
        amount: "",
        paymentMode: "cash_counter",
        paidTo: "",
        reference: "",
        expenseDate: new Date().toISOString().slice(0, 10),
        notes: "",
      });
      fetchExpenses();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save expense");
    } finally {
      setExpSubmitting(false);
    }
  };

  const handleDeleteExpense = async (id, expenseNumber) => {
    try {
      await api.delete(`/store/admin/expenses/${id}`);
      toast.success(`Expense ${expenseNumber || ""} removed`.trim());
      fetchExpenses();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to remove expense");
    }
  };

  const handleOpenNewPurchase = () => {
    const firstProd = products[0];
    setPurchaseForm({
      supplierName: "",
      supplierPhone: "",
      supplierGstin: "",
      supplierInvoiceNo: "",
      paymentMethod: "credit",
      paidAmount: "0",
      purchaseDate: new Date().toISOString().slice(0, 10),
      notes: "",
      items: firstProd
        ? [
            {
              productId: firstProd._id,
              quantity: 10,
              unitCost: firstProd.costPrice || Math.round((firstProd.price || 100) * 0.8),
              gstRate: firstProd.gstRate ?? 5,
            },
          ]
        : [],
    });
    setIsAddPurchaseOpen(true);
  };

  const purchaseBreakdown = useMemo(() => {
    let subtotal = 0;
    let gst = 0;
    for (const it of purchaseForm.items) {
      const lineBase = Number(it.quantity || 0) * Number(it.unitCost || 0);
      const lineGst = (lineBase * Number(it.gstRate || 0)) / 100;
      subtotal += lineBase;
      gst += lineGst;
    }
    return {
      subtotal: Math.round(subtotal * 100) / 100,
      gst: Math.round(gst * 100) / 100,
      total: Math.round((subtotal + gst) * 100) / 100,
    };
  }, [purchaseForm.items]);

  const handleSavePurchase = async (e) => {
    e.preventDefault();
    if (!purchaseForm.items.length) {
      return toast.warning("Add at least 1 product line item");
    }
    setPurSubmitting(true);
    try {
      const res = await api.post("/store/admin/purchases", {
        ...purchaseForm,
        paidAmount:
          purchaseForm.paymentMethod === "credit"
            ? Number(purchaseForm.paidAmount || 0)
            : purchaseBreakdown.total,
      });
      toast.success(res.data?.message || "Purchase recorded & stock updated!");
      setIsAddPurchaseOpen(false);
      fetchPurchases();
      fetchExpenses();
      onStockChanged?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to record purchase");
    } finally {
      setPurSubmitting(false);
    }
  };

  const handleSubmitVendorPayment = async (e) => {
    e.preventDefault();
    if (!vendorPayModal.purchase) return;
    setVendorPayModal((prev) => ({ ...prev, loading: true }));
    try {
      const res = await api.post(
        `/store/admin/purchases/${vendorPayModal.purchase.purchaseNumber}/payment-out`,
        {
          amount: Number(vendorPayModal.amount),
          method: vendorPayModal.method,
          reference: vendorPayModal.reference,
          note: vendorPayModal.note,
        }
      );
      toast.success(res.data?.message || "Vendor payment recorded!");
      setVendorPayModal((prev) => ({ ...prev, isOpen: false, loading: false }));
      fetchPurchases();
      fetchExpenses();
      if (vendorDrawer.isOpen && vendorDrawer.mode === "detail" && vendorDrawer.vendor) {
        handleOpenVendorLedger(vendorDrawer.vendor);
      } else if (vendorDrawer.isOpen) {
        handleOpenVendorDirectory(vendorDrawer.search || "");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to settle vendor due");
      setVendorPayModal((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleOpenVendorDirectory = async (searchTerm = "") => {
    setVendorDrawer((prev) => ({
      ...prev,
      isOpen: true,
      mode: "directory",
      loading: true,
      search: searchTerm,
    }));
    try {
      const res = await api.get(
        `/store/admin/purchases/vendors${searchTerm ? `?search=${encodeURIComponent(searchTerm)}` : ""}`
      );
      if (res.data?.success) {
        setVendorDrawer((prev) => ({
          ...prev,
          isOpen: true,
          mode: "directory",
          loading: false,
          vendors: res.data.vendors || [],
        }));
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.msg || "Failed to load Vendor Khata Directory");
      setVendorDrawer((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleOpenVendorLedger = async (vendor) => {
    const phone = vendor?.supplierPhone || vendor?.phone || "";
    const name = vendor?.supplierName || vendor?.name || "";
    setVendorDrawer((prev) => ({
      ...prev,
      isOpen: true,
      mode: "detail",
      loading: true,
      vendor: { name, phone },
      summary: null,
      transactions: [],
    }));
    try {
      const res = await api.get(
        `/store/admin/purchases/vendor-ledger?phone=${encodeURIComponent(phone)}&name=${encodeURIComponent(name)}`
      );
      if (res.data?.success) {
        setVendorDrawer((prev) => ({
          ...prev,
          isOpen: true,
          mode: "detail",
          loading: false,
          vendor: res.data.vendor,
          summary: res.data.summary,
          transactions: res.data.transactions || [],
        }));
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load vendor ledger");
      setVendorDrawer((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleExportAccountingCsv = () => {
    const rows =
      subView === "expenses"
        ? [
            ["Expense No", "Date", "Title", "Category", "Paid To", "Mode", "Amount (INR)", "Reference"],
            ...expenses.map((e) => [
              e.expenseNumber,
              e.billDateStr,
              e.title,
              e.category,
              e.paidTo || "",
              e.paymentMode,
              e.amount,
              e.reference || "",
            ]),
          ]
        : [
            ["Purchase No", "Date", "Supplier", "Phone", "Supplier Inv", "Total", "Paid", "Due", "Status"],
            ...purchases.map((p) => [
              p.purchaseNumber,
              p.billDateStr,
              p.supplierName,
              p.supplierPhone || "",
              p.supplierInvoiceNo || "",
              p.grandTotal,
              p.paidAmount,
              p.balanceDue,
              p.paymentStatus,
            ]),
          ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `milkify_${subView}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header & Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Wallet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            Milkify Expense Book &amp; Supplier Purchases
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Track shop Payment-Out expenses, live Cash-in-Drawer balance, wholesale stock purchases &amp; Vendor Udhaar
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="bg-slate-100 dark:bg-slate-900 p-1 rounded-xl flex items-center gap-1 border border-slate-200 dark:border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setSubView("expenses")}
              className={`px-3 py-1.5 rounded-lg font-bold transition ${
                subView === "expenses"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              💸 Expense Book ({expenseSummary.count || 0})
            </button>
            <button
              type="button"
              onClick={() => setSubView("purchases")}
              className={`px-3 py-1.5 rounded-lg font-bold transition ${
                subView === "purchases"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              🚚 Purchases &amp; Vendors ({purchaseSummary.count || 0})
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => (subView === "expenses" ? fetchExpenses() : fetchPurchases())}
            className="text-xs font-bold rounded-xl gap-1.5 border-slate-300 dark:border-slate-700"
            title="Refresh live data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${(expLoading || purLoading) ? "animate-spin" : ""}`} />
            Refresh
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={handleExportAccountingCsv}
            className="text-xs font-bold rounded-xl gap-1.5 border-slate-300 dark:border-slate-700"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </Button>
        </div>
      </div>

      {/* Live Cash-in-Drawer & Outflow Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">
            Cash Collected (Bills)
          </span>
          <strong className="text-lg font-black text-emerald-700 dark:text-emerald-300 mt-0.5 block tabular-nums">
            ₹{Number(cashRegister.cashSalesCollected || 0).toLocaleString("en-IN")}
          </strong>
        </div>
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400 block">
            Cash Shop Expenses
          </span>
          <strong className="text-lg font-black text-rose-700 dark:text-rose-300 mt-0.5 block tabular-nums">
            ₹{Number(cashRegister.cashExpenses || 0).toLocaleString("en-IN")}
          </strong>
        </div>
        <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 block">
            Cash Paid to Vendors
          </span>
          <strong className="text-lg font-black text-amber-700 dark:text-amber-300 mt-0.5 block tabular-nums">
            ₹{Number(cashRegister.cashVendorPaid || 0).toLocaleString("en-IN")}
          </strong>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-900 dark:bg-slate-800 text-white border border-slate-800">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block">
            Net Cash in Drawer
          </span>
          <strong className="text-lg font-black mt-0.5 block tabular-nums">
            ₹{Number(cashRegister.netCashInDrawer || 0).toLocaleString("en-IN")}
          </strong>
        </div>
      </div>

      {/* ─── SUBVIEW A: EXPENSE BOOK ─── */}
      {subView === "expenses" && (
        <div className="space-y-4">
          {expError && (
            <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{expError}</span>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={() => fetchExpenses()} className="text-xs rounded-xl">
                Retry
              </Button>
            </div>
          )}

          {/* Category Breakdown Chips */}
          {Object.keys(expenseSummary.categoryBreakdown || {}).length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setExpCategoryFilter("all");
                  fetchExpenses({ category: "all" });
                }}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border transition ${
                  expCategoryFilter === "all"
                    ? "bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                All Categories (₹{Number(expenseSummary.totalExpenses || 0).toLocaleString("en-IN")})
              </button>
              {Object.entries(expenseSummary.categoryBreakdown || {}).map(([cat, val]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    const next = expCategoryFilter === cat ? "all" : cat;
                    setExpCategoryFilter(next);
                    fetchExpenses({ category: next });
                  }}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold border capitalize transition ${
                    expCategoryFilter === cat
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-400"
                  }`}
                >
                  {cat.replace(/_/g, " ")}: ₹{Number(val || 0).toLocaleString("en-IN")}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-3.5 rounded-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={expSearch}
                  onChange={(e) => setExpSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && fetchExpenses()}
                  placeholder="Search title, payee or EXP #..."
                  className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs focus:outline-none"
                />
              </div>
              <select
                value={expCategoryFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  setExpCategoryFilter(val);
                  fetchExpenses({ category: val });
                }}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs"
              >
                <option value="all">All Categories</option>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={expStartDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setExpStartDate(val);
                  fetchExpenses({ startDate: val });
                }}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs"
              />
              <input
                type="date"
                value={expEndDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setExpEndDate(val);
                  fetchExpenses({ endDate: val });
                }}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs"
              />
              {(expSearch || expCategoryFilter !== "all" || expStartDate || expEndDate) && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setExpSearch("");
                    setExpCategoryFilter("all");
                    setExpStartDate("");
                    setExpEndDate("");
                    fetchExpenses({ category: "all", startDate: "", endDate: "", search: "" });
                  }}
                  className="text-xs text-slate-500 rounded-xl"
                >
                  Clear
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => fetchExpenses()}
                className="text-xs rounded-xl font-bold"
              >
                Filter
              </Button>
            </div>

            <Button
              type="button"
              onClick={() => setIsAddExpenseOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Add Expense (Payment-Out)
            </Button>
          </div>

          <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-300">
                Total Filtered Expenses ({expenseSummary.count}):{" "}
                <strong className="text-rose-600 dark:text-rose-400">
                  ₹{Number(expenseSummary.totalExpenses || 0).toLocaleString("en-IN")}
                </strong>
                <span className="text-[11px] font-normal text-slate-400 ml-2">
                  (Cash: ₹{Number(expenseSummary.cashExpenses || 0).toLocaleString("en-IN")} • Digital: ₹
                  {Number(expenseSummary.digitalExpenses || 0).toLocaleString("en-IN")})
                </span>
              </span>
              {expLoading && <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-950/70 text-slate-500 uppercase text-[11px] border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Expense #</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Title &amp; Category</th>
                    <th className="px-4 py-3">Paid To / Ref</th>
                    <th className="px-4 py-3">Mode</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {expLoading && expenses.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400">
                        <Loader2 className="w-4 h-4 animate-spin inline mr-2" /> Loading expenses...
                      </td>
                    </tr>
                  ) : expenses.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400">
                        No expenses found for the current filters. Click &ldquo;Add Expense (Payment-Out)&rdquo; to log daily payouts.
                      </td>
                    </tr>
                  ) : (
                    expenses.map((exp) => (
                      <tr key={exp._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                        <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white">
                          {exp.expenseNumber}
                        </td>
                        <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                          {new Date(exp.expenseDate || exp.createdAt).toLocaleDateString("en-IN")}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-800 dark:text-slate-200">{exp.title}</div>
                          <span className="text-[10px] text-slate-400 uppercase">{exp.category.replace(/_/g, " ")}</span>
                          {exp.notes && <div className="text-[10px] text-slate-400 italic mt-0.5">{exp.notes}</div>}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          <div>{exp.paidTo || "—"}</div>
                          {exp.reference && <span className="text-[10px] font-mono text-slate-400">{exp.reference}</span>}
                        </td>
                        <td className="px-4 py-3 capitalize">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800">
                            {exp.paymentMode.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-black text-rose-600 dark:text-rose-400 tabular-nums">
                          ₹{Number(exp.amount || 0).toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(exp._id, exp.expenseNumber)}
                            className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 hover:bg-rose-500/20"
                            title="Delete Expense"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ─── SUBVIEW B: SUPPLIER PURCHASES & VENDOR KHATA ─── */}
      {subView === "purchases" && (
        <div className="space-y-4">
          {purError && (
            <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{purError}</span>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={() => fetchPurchases()} className="text-xs rounded-xl">
                Retry
              </Button>
            </div>
          )}

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Total Purchases</span>
              <strong className="text-base font-black text-slate-900 dark:text-white">
                ₹{Number(purchaseSummary.totalPurchases || 0).toLocaleString("en-IN")}
              </strong>
            </div>
            <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Paid to Suppliers</span>
              <strong className="text-base font-black text-emerald-600">
                ₹{Number(purchaseSummary.totalPaid || 0).toLocaleString("en-IN")}
              </strong>
            </div>
            <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Vendor Payable Due</span>
              <strong className="text-base font-black text-amber-600">
                ₹{Number(purchaseSummary.totalPayableDue || 0).toLocaleString("en-IN")}
              </strong>
            </div>
            <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Input GST Credit</span>
              <strong className="text-base font-black text-indigo-600">
                ₹{Number(purchaseSummary.totalInputGst || 0).toLocaleString("en-IN")}
              </strong>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-3.5 rounded-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={purSearch}
                  onChange={(e) => setPurSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && fetchPurchases()}
                  placeholder="Search supplier or PUR #..."
                  className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs focus:outline-none"
                />
              </div>
              <select
                value={purStatusFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  setPurStatusFilter(val);
                  fetchPurchases({ paymentStatus: val });
                }}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs"
              >
                <option value="all">All Status</option>
                <option value="pending">Due / Credit</option>
                <option value="partial">Partial Paid</option>
                <option value="paid">Settled</option>
              </select>
              {(purSearch || purStatusFilter !== "all") && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setPurSearch("");
                    setPurStatusFilter("all");
                    fetchPurchases({ paymentStatus: "all", search: "" });
                  }}
                  className="text-xs text-slate-500 rounded-xl"
                >
                  Clear
                </Button>
              )}
              <Button type="button" size="sm" variant="outline" onClick={() => fetchPurchases()} className="text-xs rounded-xl font-bold">
                Filter
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                onClick={() => handleOpenVendorDirectory("")}
                className="bg-amber-500 hover:bg-amber-400 text-white font-bold text-xs rounded-xl gap-1.5"
              >
                <Users className="w-3.5 h-3.5" />
                Vendor Khata Ledger
              </Button>
              <Button
                type="button"
                onClick={handleOpenNewPurchase}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl gap-1.5"
              >
                <Truck className="w-3.5 h-3.5" />
                + Record Purchase Bill
              </Button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-950/70 text-slate-500 uppercase text-[11px] border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Purchase #</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Supplier (Vendor Khata)</th>
                    <th className="px-4 py-3">Items Purchased</th>
                    <th className="px-4 py-3">Total / GST</th>
                    <th className="px-4 py-3">Payable Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {purLoading && purchases.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400">
                        <Loader2 className="w-4 h-4 animate-spin inline mr-2" /> Loading supplier purchases...
                      </td>
                    </tr>
                  ) : purchases.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400">
                        No supplier purchase bills found. Click &ldquo;+ Record Purchase Bill&rdquo; to restock inventory &amp; track vendor dues.
                      </td>
                    </tr>
                  ) : (
                    purchases.map((p) => (
                      <tr key={p._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                        <td className="px-4 py-3">
                          <span className="font-mono font-bold text-slate-900 dark:text-white block">{p.purchaseNumber}</span>
                          {p.supplierInvoiceNo && (
                            <span className="text-[10px] text-slate-400">Inv: {p.supplierInvoiceNo}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                          {new Date(p.purchaseDate || p.createdAt).toLocaleDateString("en-IN")}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleOpenVendorLedger(p)}
                            className="text-left group"
                          >
                            <span className="font-bold text-slate-800 dark:text-slate-200 group-hover:text-emerald-600 underline decoration-dotted block">
                              {p.supplierName}
                            </span>
                            {p.supplierPhone && <span className="text-[10px] font-mono text-slate-400">{p.supplierPhone}</span>}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {(p.items || []).map((it) => `${it.name} × ${it.quantity}`).join(", ")}
                        </td>
                        <td className="px-4 py-3">
                          <strong className="text-slate-900 dark:text-white block">₹{p.grandTotal}</strong>
                          <span className="text-[10px] text-slate-400">Input GST ₹{p.taxAmount || 0}</span>
                        </td>
                        <td className="px-4 py-3">
                          {p.balanceDue > 0 ? (
                            <div className="space-y-0.5">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                                Due ₹{p.balanceDue}
                              </span>
                              {p.paidAmount > 0 && (
                                <span className="text-[10px] text-emerald-600 block">Paid ₹{p.paidAmount}</span>
                              )}
                            </div>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600">
                              Settled ₹{p.paidAmount}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {p.balanceDue > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setVendorPayModal({
                                  isOpen: true,
                                  purchase: p,
                                  amount: String(p.balanceDue),
                                  method: "cash_counter",
                                  reference: "",
                                  note: "",
                                  loading: false,
                                })
                              }
                              className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-white text-[10px] font-black"
                            >
                              Pay Vendor
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL: ADD EXPENSE ─── */}
      {isAddExpenseOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <IndianRupee className="w-4 h-4 text-rose-500" />
                Record Milkify Expense (Payment-Out)
              </h3>
              <button type="button" onClick={() => setIsAddExpenseOpen(false)} className="p-1.5 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveExpense} className="space-y-3 text-xs">
              <div>
                <label className="font-bold block mb-1">Expense Title *</label>
                <input
                  required
                  value={expenseForm.title}
                  onChange={(e) => setExpenseForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Chiller Compressor Electricity Bill"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold block mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={expenseForm.amount}
                    onChange={(e) => setExpenseForm((f) => ({ ...f, amount: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 font-black"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Category</label>
                  <select
                    value={expenseForm.category}
                    onChange={(e) => setExpenseForm((f) => ({ ...f, category: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-2"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold block mb-1">Payment Mode</label>
                  <select
                    value={expenseForm.paymentMode}
                    onChange={(e) => setExpenseForm((f) => ({ ...f, paymentMode: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-2"
                  >
                    <option value="cash_counter">💵 Cash Drawer</option>
                    <option value="upi_qr">📲 UPI / QR</option>
                    <option value="bank_transfer">🏦 Bank Transfer</option>
                    <option value="card">💳 Card</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold block mb-1">Date</label>
                  <input
                    type="date"
                    value={expenseForm.expenseDate}
                    onChange={(e) => setExpenseForm((f) => ({ ...f, expenseDate: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-2"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold block mb-1">Paid To</label>
                  <input
                    value={expenseForm.paidTo}
                    onChange={(e) => setExpenseForm((f) => ({ ...f, paidTo: e.target.value }))}
                    placeholder="Vendor / Staff Name"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Reference / Receipt #</label>
                  <input
                    value={expenseForm.reference}
                    onChange={(e) => setExpenseForm((f) => ({ ...f, reference: e.target.value }))}
                    placeholder="Optional UTR / Bill No"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="font-bold block mb-1">Notes</label>
                <input
                  value={expenseForm.notes}
                  onChange={(e) => setExpenseForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Optional remarks..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <Button type="button" variant="outline" onClick={() => setIsAddExpenseOpen(false)} className="text-xs rounded-xl">
                  Cancel
                </Button>
                <Button type="submit" disabled={expSubmitting} className="bg-emerald-600 text-white font-bold text-xs rounded-xl">
                  {expSubmitting ? "Saving..." : "Save Expense"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: RECORD SUPPLIER PURCHASE (AUTO STOCK-IN) ─── */}
      {isAddPurchaseOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <Truck className="w-4 h-4 text-emerald-600" />
                  Record Supplier Purchase Bill (Auto Stock-In)
                </h3>
                <p className="text-[11px] text-slate-400">
                  Adds stock to inventory automatically and tracks Vendor Udhaar payables
                </p>
              </div>
              <button type="button" onClick={() => setIsAddPurchaseOpen(false)} className="p-1.5 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSavePurchase} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="font-bold block mb-1">Supplier / Distributor Name *</label>
                  <input
                    required
                    list="milkify-known-vendors"
                    value={purchaseForm.supplierName}
                    onChange={(e) => {
                      const val = e.target.value;
                      const match = knownSuppliers.find((s) => s.name.toLowerCase() === val.trim().toLowerCase());
                      setPurchaseForm((f) => ({
                        ...f,
                        supplierName: val,
                        supplierPhone: match?.phone || f.supplierPhone,
                        supplierGstin: match?.gstin || f.supplierGstin,
                      }));
                    }}
                    placeholder="e.g. Sahyadri Dairy & Agro Traders"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  />
                  <datalist id="milkify-known-vendors">
                    {knownSuppliers.map((s) => (
                      <option key={s.name} value={s.name} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="font-bold block mb-1">Supplier Phone</label>
                  <input
                    value={purchaseForm.supplierPhone}
                    onChange={(e) => setPurchaseForm((f) => ({ ...f, supplierPhone: e.target.value }))}
                    placeholder="10-digit mobile"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Supplier Invoice #</label>
                  <input
                    value={purchaseForm.supplierInvoiceNo}
                    onChange={(e) => setPurchaseForm((f) => ({ ...f, supplierInvoiceNo: e.target.value }))}
                    placeholder="Wholesale Bill #"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold block mb-1">Supplier GSTIN (Optional)</label>
                  <input
                    value={purchaseForm.supplierGstin}
                    onChange={(e) => setPurchaseForm((f) => ({ ...f, supplierGstin: e.target.value }))}
                    placeholder="e.g. 27AABCS1429B1Z5"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Purchase Bill Date</label>
                  <input
                    type="date"
                    value={purchaseForm.purchaseDate}
                    onChange={(e) => setPurchaseForm((f) => ({ ...f, purchaseDate: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              {/* Line Items */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold uppercase tracking-wider text-slate-500">Purchased Stock Items</label>
                  <button
                    type="button"
                    onClick={() => {
                      const p = products[0];
                      if (!p) return;
                      setPurchaseForm((f) => ({
                        ...f,
                        items: [
                          ...f.items,
                          {
                            productId: p._id,
                            quantity: 10,
                            unitCost: p.costPrice || Math.round((p.price || 100) * 0.8),
                            gstRate: p.gstRate ?? 5,
                          },
                        ],
                      }));
                    }}
                    className="text-emerald-600 font-bold hover:underline"
                  >
                    + Add Line Item
                  </button>
                </div>

                {purchaseForm.items.map((it, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div className="col-span-5">
                      <select
                        value={it.productId}
                        onChange={(e) => {
                          const prod = products.find((p) => p._id === e.target.value);
                          setPurchaseForm((f) => ({
                            ...f,
                            items: f.items.map((row, i) =>
                              i === idx
                                ? {
                                    ...row,
                                    productId: e.target.value,
                                    unitCost: prod?.costPrice || Math.round((prod?.price || 100) * 0.8),
                                    gstRate: prod?.gstRate ?? 5,
                                  }
                                : row
                            ),
                          }));
                        }}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2 py-1.5"
                      >
                        {products.map((p) => (
                          <option key={p._id} value={p._id}>
                            {p.name} (Stock: {p.stockQuantity})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        min="1"
                        value={it.quantity}
                        onChange={(e) =>
                          setPurchaseForm((f) => ({
                            ...f,
                            items: f.items.map((row, i) => (i === idx ? { ...row, quantity: Number(e.target.value) } : row)),
                          }))
                        }
                        placeholder="Qty"
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2 py-1.5 text-center font-bold"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={it.unitCost}
                        onChange={(e) =>
                          setPurchaseForm((f) => ({
                            ...f,
                            items: f.items.map((row, i) => (i === idx ? { ...row, unitCost: Number(e.target.value) } : row)),
                          }))
                        }
                        placeholder="Cost ₹"
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2 py-1.5 text-right font-bold"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        min="0"
                        max="28"
                        value={it.gstRate}
                        onChange={(e) =>
                          setPurchaseForm((f) => ({
                            ...f,
                            items: f.items.map((row, i) => (i === idx ? { ...row, gstRate: Number(e.target.value) } : row)),
                          }))
                        }
                        placeholder="GST%"
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2 py-1.5 text-center"
                      />
                    </div>
                    <div className="col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setPurchaseForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }))
                        }
                        className="text-rose-500 p-1"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <label className="font-bold block mb-1">Payment Settlement</label>
                  <select
                    value={purchaseForm.paymentMethod}
                    onChange={(e) => setPurchaseForm((f) => ({ ...f, paymentMethod: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-2"
                  >
                    <option value="credit">📒 Vendor Udhaar (Credit)</option>
                    <option value="cash_counter">💵 Paid Cash Drawer</option>
                    <option value="upi_qr">📲 Paid UPI / QR</option>
                    <option value="bank_transfer">🏦 Bank / NEFT</option>
                  </select>
                </div>
                {purchaseForm.paymentMethod === "credit" && (
                  <div>
                    <label className="font-bold block mb-1">Advance Paid Now (₹)</label>
                    <input
                      type="number"
                      min="0"
                      max={purchaseBreakdown.total}
                      step="0.01"
                      value={purchaseForm.paidAmount}
                      onChange={(e) => setPurchaseForm((f) => ({ ...f, paidAmount: e.target.value }))}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 font-bold"
                    />
                  </div>
                )}
                <div className="flex flex-col justify-end text-right sm:col-start-3">
                  <span className="text-[10px] text-slate-400">
                    Subtotal ₹{purchaseBreakdown.subtotal.toLocaleString("en-IN")} + GST ₹{purchaseBreakdown.gst.toLocaleString("en-IN")}
                  </span>
                  <strong className="text-lg font-black text-emerald-600">
                    ₹{purchaseBreakdown.total.toLocaleString("en-IN")}
                  </strong>
                </div>
              </div>

              <div>
                <label className="font-bold block mb-1">Purchase Notes</label>
                <input
                  value={purchaseForm.notes}
                  onChange={(e) => setPurchaseForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Optional unload / batch / lorry remarks..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <Button type="button" variant="outline" onClick={() => setIsAddPurchaseOpen(false)} className="text-xs rounded-xl">
                  Cancel
                </Button>
                <Button type="submit" disabled={purSubmitting} className="bg-emerald-600 text-white font-bold text-xs rounded-xl">
                  {purSubmitting ? "Saving..." : "Save Purchase & Restock"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL: PAY VENDOR (SETTLE VENDOR UDHAAR) ─── */}
      {vendorPayModal.isOpen && vendorPayModal.purchase && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                  Pay Vendor (Milkify Payment-Out)
                </h3>
                <p className="text-[11px] text-slate-500">
                  {vendorPayModal.purchase.purchaseNumber} • {vendorPayModal.purchase.supplierName} • Due ₹
                  {vendorPayModal.purchase.balanceDue}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVendorPayModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-1.5 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitVendorPayment} className="space-y-3 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold">Pay Amount (₹) *</label>
                  <button
                    type="button"
                    onClick={() =>
                      setVendorPayModal((prev) => ({ ...prev, amount: String(prev.purchase.balanceDue) }))
                    }
                    className="text-[11px] font-bold text-emerald-600 hover:underline"
                  >
                    Fill Full Due
                  </button>
                </div>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  max={vendorPayModal.purchase.balanceDue}
                  required
                  value={vendorPayModal.amount}
                  onChange={(e) => setVendorPayModal((prev) => ({ ...prev, amount: e.target.value }))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 font-black"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold block mb-1">Mode</label>
                  <select
                    value={vendorPayModal.method}
                    onChange={(e) => setVendorPayModal((prev) => ({ ...prev, method: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-2"
                  >
                    <option value="cash_counter">💵 Cash Drawer</option>
                    <option value="upi_qr">📲 UPI</option>
                    <option value="bank_transfer">🏦 Bank / NEFT</option>
                    <option value="cheque">🧾 Cheque</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold block mb-1">Reference</label>
                  <input
                    value={vendorPayModal.reference}
                    onChange={(e) => setVendorPayModal((prev) => ({ ...prev, reference: e.target.value }))}
                    placeholder="UTR / Cheque #"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="font-bold block mb-1">Note</label>
                <input
                  value={vendorPayModal.note}
                  onChange={(e) => setVendorPayModal((prev) => ({ ...prev, note: e.target.value }))}
                  placeholder="Supplier settlement note..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setVendorPayModal((prev) => ({ ...prev, isOpen: false }))}
                  className="text-xs rounded-xl"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={vendorPayModal.loading} className="bg-amber-500 hover:bg-amber-400 text-white font-bold text-xs rounded-xl">
                  {vendorPayModal.loading ? "Saving..." : "Confirm Payment-Out"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── DRAWER: VENDOR KHATA DIRECTORY & LEDGER ─── */}
      {vendorDrawer.isOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end"
          onClick={() => setVendorDrawer((prev) => ({ ...prev, isOpen: false }))}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {vendorDrawer.mode === "detail" && (
                    <button
                      type="button"
                      onClick={() => handleOpenVendorDirectory(vendorDrawer.search || "")}
                      className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  )}
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2 truncate">
                    <Building2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    {vendorDrawer.mode === "directory" ? "Vendor Khata Directory" : "Vendor Ledger"}
                  </h3>
                </div>
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  {vendorDrawer.mode === "directory"
                    ? `${vendorDrawer.vendors.length} wholesale suppliers`
                    : `${vendorDrawer.vendor?.name}${vendorDrawer.vendor?.phone ? ` • ${vendorDrawer.vendor.phone}` : ""}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVendorDrawer((prev) => ({ ...prev, isOpen: false }))}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {vendorDrawer.mode === "directory" ? (
                <>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={vendorDrawer.search}
                        onChange={(e) => {
                          const val = e.target.value;
                          setVendorDrawer((prev) => ({ ...prev, search: val }));
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleOpenVendorDirectory(vendorDrawer.search);
                        }}
                        placeholder="Search supplier name, phone or GSTIN..."
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleOpenVendorDirectory(vendorDrawer.search)}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl px-3"
                    >
                      Search
                    </Button>
                  </div>

                  {vendorDrawer.loading ? (
                    <div className="py-12 flex justify-center text-xs text-slate-400">
                      <Loader2 className="w-4 h-4 animate-spin mr-2" /> Loading suppliers...
                    </div>
                  ) : vendorDrawer.vendors.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-400">
                      No supplier purchase bills found yet.
                    </div>
                  ) : (
                    vendorDrawer.vendors.map((v, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleOpenVendorLedger(v)}
                        className="w-full text-left p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 transition flex items-center justify-between"
                      >
                        <div>
                          <div className="font-bold text-sm text-slate-900 dark:text-white">{v.name}</div>
                          <div className="text-[11px] text-slate-500">
                            {v.phone || "No phone"} • {v.billCount} purchases
                          </div>
                        </div>
                        <div className="text-right">
                          {v.totalDue > 0 ? (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-amber-500/15 text-amber-700">
                              Payable ₹{v.totalDue}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600">
                              Settled
                            </span>
                          )}
                          <span className="text-[10px] text-slate-400 block mt-1">
                            View <ChevronRight className="w-3 h-3 inline" />
                          </span>
                        </div>
                      </button>
                    ))
                  )}
                </>
              ) : vendorDrawer.loading ? (
                <div className="py-12 flex justify-center text-xs text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin mr-2" /> Loading vendor statement...
                </div>
              ) : (
                <>
                  {vendorDrawer.summary && (
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                        <span className="text-[10px] text-slate-400 block">Billed</span>
                        <strong>₹{vendorDrawer.summary.totalBilled}</strong>
                      </div>
                      <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
                        <span className="text-[10px] text-emerald-600 block">Paid</span>
                        <strong>₹{vendorDrawer.summary.totalPaid}</strong>
                      </div>
                      <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900">
                        <span className="text-[10px] text-amber-600 block">Payable</span>
                        <strong>₹{vendorDrawer.summary.totalDue}</strong>
                      </div>
                    </div>
                  )}
                  {vendorDrawer.vendor?.phone?.length >= 10 && vendorDrawer.summary && (
                    <a
                      href={`https://wa.me/91${vendorDrawer.vendor.phone.replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(
                        `*MILKIFY VENDOR LEDGER STATEMENT*\nSupplier: ${vendorDrawer.vendor.name}\nTotal Billed: ₹${vendorDrawer.summary.totalBilled}\nTotal Paid: ₹${vendorDrawer.summary.totalPaid}\n*Balance Payable: ₹${vendorDrawer.summary.totalDue}*`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 bg-green-600 hover:bg-green-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition shadow-sm"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Share Vendor Account on WhatsApp
                    </a>
                  )}
                  <div className="space-y-2">
                    {vendorDrawer.transactions.map((tx) => (
                      <div
                        key={tx._id}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs flex items-center justify-between"
                      >
                        <div>
                          <span className="font-mono font-bold block">{tx.purchaseNumber}</span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(tx.purchaseDate || tx.createdAt).toLocaleDateString("en-IN")}
                          </span>
                        </div>
                        <div className="text-right flex items-center gap-2">
                          <div>
                            <strong className="block">₹{tx.grandTotal}</strong>
                            {tx.balanceDue > 0 ? (
                              <span className="text-[10px] font-bold text-amber-600">Due ₹{tx.balanceDue}</span>
                            ) : (
                              <span className="text-[10px] font-bold text-emerald-600">Settled</span>
                            )}
                          </div>
                          {tx.balanceDue > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setVendorPayModal({
                                  isOpen: true,
                                  purchase: tx,
                                  amount: String(tx.balanceDue),
                                  method: "cash_counter",
                                  reference: "",
                                  note: "",
                                  loading: false,
                                })
                              }
                              className="px-2 py-1 rounded-lg bg-amber-500 text-white text-[10px] font-black"
                            >
                              Pay
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

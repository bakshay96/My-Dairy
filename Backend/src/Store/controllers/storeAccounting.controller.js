const crypto = require("crypto");
const {
  StoreProductModel,
  StoreOrderModel,
  StoreProfileModel,
  StoreExpenseModel,
  StorePurchaseModel,
  StoreEstimateModel,
} = require("../models");

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function generateDocNumber(prefix = "DOC") {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randPart = crypto.randomBytes(3).toString("hex").toUpperCase().slice(0, 5);
  return `${prefix}-${datePart}-${randPart}`;
}

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatIstDateStr(dateObj, rawInput = "") {
  const s = String(rawInput || "").trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(dateObj || new Date());
  } catch {
    return (dateObj || new Date()).toISOString().slice(0, 10);
  }
}

function buildDateFilter(startDate, endDate, field = "billDateStr") {
  if (!startDate && !endDate) return {};
  if (field === "billDateStr") {
    const cond = {};
    if (startDate) cond.$gte = String(startDate).slice(0, 10);
    if (endDate) cond.$lte = String(endDate).slice(0, 10);
    return { billDateStr: cond };
  }
  const cond = {};
  if (startDate) cond.$gte = new Date(`${String(startDate).slice(0, 10)}T00:00:00.000Z`);
  if (endDate) cond.$lte = new Date(`${String(endDate).slice(0, 10)}T23:59:59.999Z`);
  return { [field]: cond };
}

/* ════════════════════════════════════════════════════════════════════════════
   1. MILKIFY EXPENSE BOOK (PAYMENT-OUT) & LIVE CASH-IN-DRAWER REGISTER
   ════════════════════════════════════════════════════════════════════════════ */

exports.getAdminExpenses = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    const { startDate, endDate, category, paymentMode, search } = req.query;

    const query = { adminId, ...buildDateFilter(startDate, endDate, "billDateStr") };
    if (category && category !== "all") query.category = category;
    if (paymentMode && paymentMode !== "all") query.paymentMode = paymentMode;
    if (search && search.trim()) {
      const term = search.trim();
      query.$or = [
        { title: { $regex: term, $options: "i" } },
        { expenseNumber: { $regex: term, $options: "i" } },
        { paidTo: { $regex: term, $options: "i" } },
        { reference: { $regex: term, $options: "i" } },
      ];
    }

    const billDateCond = buildDateFilter(startDate, endDate, "billDateStr");

    const [expenses, cashOrders, cashPurchases, allPurchasesCashOut] = await Promise.all([
      StoreExpenseModel.find(query).sort({ expenseDate: -1, createdAt: -1 }).lean(),
      StoreOrderModel.find({
        adminId,
        orderStatus: { $ne: "cancelled" },
        ...billDateCond,
      })
        .select("paymentMethod paymentStatus grandTotal paidAmount paymentHistory")
        .lean(),
      StorePurchaseModel.find({ adminId, ...billDateCond })
        .select("paymentMethod paidAmount paymentHistory")
        .lean(),
      StoreExpenseModel.find({ adminId, ...billDateCond })
        .select("amount paymentMode category")
        .lean(),
    ]);

    const categoryMap = {};
    let totalExpenses = 0;
    let cashExpensesFiltered = 0;
    let digitalExpensesFiltered = 0;

    for (const exp of expenses) {
      const amt = Number(exp.amount || 0);
      totalExpenses += amt;
      if (exp.paymentMode === "cash_counter") cashExpensesFiltered += amt;
      else digitalExpensesFiltered += amt;
      categoryMap[exp.category] = round2((categoryMap[exp.category] || 0) + amt);
    }

    // Cash Register calculation over the active date range
    let cashSalesCollected = 0;
    for (const ord of cashOrders) {
      if (Array.isArray(ord.paymentHistory) && ord.paymentHistory.length > 0) {
        for (const ph of ord.paymentHistory) {
          if (ph.method === "cash_counter" || ph.method === "cod") {
            cashSalesCollected += Number(ph.amount || 0);
          }
        }
      } else if (
        (ord.paymentMethod === "cash_counter" || ord.paymentMethod === "cod") &&
        ord.paymentStatus === "paid"
      ) {
        cashSalesCollected += Number(ord.paidAmount ?? ord.grandTotal ?? 0);
      }
    }

    let cashExpenseTotal = 0;
    for (const e of allPurchasesCashOut) {
      if (e.paymentMode === "cash_counter") cashExpenseTotal += Number(e.amount || 0);
    }

    let cashVendorPaidTotal = 0;
    for (const p of cashPurchases) {
      if (Array.isArray(p.paymentHistory) && p.paymentHistory.length > 0) {
        for (const ph of p.paymentHistory) {
          if (ph.method === "cash_counter") cashVendorPaidTotal += Number(ph.amount || 0);
        }
      } else if (p.paymentMethod === "cash_counter") {
        cashVendorPaidTotal += Number(p.paidAmount || 0);
      }
    }

    return res.status(200).json({
      success: true,
      expenses,
      summary: {
        count: expenses.length,
        totalExpenses: round2(totalExpenses),
        cashExpenses: round2(cashExpensesFiltered),
        digitalExpenses: round2(digitalExpensesFiltered),
        categoryBreakdown: categoryMap,
      },
      cashRegister: {
        cashSalesCollected: round2(cashSalesCollected),
        cashExpenses: round2(cashExpenseTotal),
        cashVendorPaid: round2(cashVendorPaidTotal),
        netCashInDrawer: round2(cashSalesCollected - cashExpenseTotal - cashVendorPaidTotal),
      },
    });
  } catch (error) {
    console.error("getAdminExpenses error:", error);
    return res.status(500).json({ success: false, message: "Failed to load expenses" });
  }
};

exports.createAdminExpense = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    const { title, category, amount, paymentMode, paidTo, reference, expenseDate, notes } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ success: false, message: "Expense title is required." });
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      return res.status(400).json({ success: false, message: "Expense amount must be greater than 0." });
    }

    const dt = expenseDate ? new Date(expenseDate) : new Date();
    const expense = await StoreExpenseModel.create({
      adminId,
      expenseNumber: generateDocNumber("EXP"),
      category: category || "other",
      title: String(title).trim(),
      paidTo: String(paidTo || "").trim(),
      amount: round2(amt),
      paymentMode: paymentMode || "cash_counter",
      reference: String(reference || "").trim(),
      expenseDate: dt,
      billDateStr: formatIstDateStr(dt, expenseDate),
      notes: String(notes || "").trim(),
    });

    return res.status(201).json({
      success: true,
      message: `Expense ${expense.expenseNumber} recorded successfully.`,
      expense,
    });
  } catch (error) {
    console.error("createAdminExpense error:", error);
    return res.status(500).json({ success: false, message: "Failed to save expense" });
  }
};

exports.deleteAdminExpense = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    const deleted = await StoreExpenseModel.findOneAndDelete({ _id: req.params.id, adminId });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Expense entry not found." });
    }
    return res.status(200).json({ success: true, message: "Expense removed." });
  } catch (error) {
    console.error("deleteAdminExpense error:", error);
    return res.status(500).json({ success: false, message: "Failed to delete expense" });
  }
};

/* ════════════════════════════════════════════════════════════════════════════
   2. SUPPLIER PURCHASE BILLS & VENDOR KHATA (PAYMENT-OUT)
   ════════════════════════════════════════════════════════════════════════════ */

exports.getAdminPurchases = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    const { startDate, endDate, paymentStatus, search } = req.query;

    const query = { adminId, ...buildDateFilter(startDate, endDate, "billDateStr") };
    if (paymentStatus && paymentStatus !== "all") query.paymentStatus = paymentStatus;
    if (search && search.trim()) {
      const term = search.trim();
      query.$or = [
        { purchaseNumber: { $regex: term, $options: "i" } },
        { supplierInvoiceNo: { $regex: term, $options: "i" } },
        { supplierName: { $regex: term, $options: "i" } },
        { supplierPhone: { $regex: term, $options: "i" } },
      ];
    }

    const purchases = await StorePurchaseModel.find(query)
      .sort({ purchaseDate: -1, createdAt: -1 })
      .lean();

    let totalPurchases = 0;
    let totalPaid = 0;
    let totalPayableDue = 0;
    let totalInputGst = 0;

    for (const p of purchases) {
      totalPurchases += Number(p.grandTotal || 0);
      totalPaid += Number(p.paidAmount || 0);
      totalPayableDue += Number(p.balanceDue || 0);
      totalInputGst += Number(p.taxAmount || 0);
    }

    return res.status(200).json({
      success: true,
      purchases,
      summary: {
        count: purchases.length,
        totalPurchases: round2(totalPurchases),
        totalPaid: round2(totalPaid),
        totalPayableDue: round2(totalPayableDue),
        totalInputGst: round2(totalInputGst),
      },
    });
  } catch (error) {
    console.error("getAdminPurchases error:", error);
    return res.status(500).json({ success: false, message: "Failed to load purchases" });
  }
};

exports.createAdminPurchase = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    const {
      supplierName,
      supplierPhone,
      supplierGstin,
      supplierInvoiceNo,
      items,
      paidAmount = 0,
      paymentMethod = "credit",
      purchaseDate,
      notes,
      updateProductCost = true,
    } = req.body;

    if (!supplierName || !String(supplierName).trim()) {
      return res.status(400).json({ success: false, message: "Supplier name is required." });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: "Add at least one product line item." });
    }

    const validatedItems = [];
    const productUpdates = [];
    let subtotal = 0;
    let taxAmount = 0;

    for (const it of items) {
      const prod = await StoreProductModel.findOne({ _id: it.productId, adminId });
      if (!prod) {
        return res.status(404).json({ success: false, message: `Product not found for purchase item.` });
      }
      const qty = Number(it.quantity);
      const unitCost = Number(it.unitCost ?? prod.costPrice ?? prod.price ?? 0);
      const gstRate = Number(it.gstRate ?? prod.gstRate ?? 0);
      if (!Number.isFinite(qty) || qty <= 0) {
        return res.status(400).json({ success: false, message: `Invalid quantity for ${prod.name}.` });
      }
      if (!Number.isFinite(unitCost) || unitCost < 0) {
        return res.status(400).json({ success: false, message: `Invalid unit cost for ${prod.name}.` });
      }

      const lineBase = round2(qty * unitCost);
      const lineTax = round2((lineBase * gstRate) / 100);
      const lineTotal = round2(lineBase + lineTax);
      subtotal += lineBase;
      taxAmount += lineTax;

      validatedItems.push({
        productId: prod._id,
        name: prod.name,
        unit: prod.unit || "piece",
        packageSize: prod.packageSize || "",
        quantity: qty,
        unitCost: round2(unitCost),
        gstRate,
        taxAmount: lineTax,
        totalAmount: lineTotal,
      });

      productUpdates.push({ prod, qty, unitCost });
    }

    const grandTotal = round2(subtotal + taxAmount);
    let effectivePaid = paymentMethod === "credit" ? Number(paidAmount || 0) : Number(paidAmount || grandTotal);
    effectivePaid = Math.max(0, Math.min(grandTotal, round2(effectivePaid)));
    const balanceDue = round2(grandTotal - effectivePaid);
    const paymentStatus = balanceDue <= 0 ? "paid" : effectivePaid > 0 ? "partial" : "pending";

    const dt = purchaseDate ? new Date(purchaseDate) : new Date();
    const paymentHistory =
      effectivePaid > 0
        ? [
            {
              amount: effectivePaid,
              method: paymentMethod === "credit" ? "cash_counter" : paymentMethod,
              reference: supplierInvoiceNo || "",
              note: "Initial payment against purchase bill",
              recordedAt: dt,
            },
          ]
        : [];

    const purchase = await StorePurchaseModel.create({
      adminId,
      purchaseNumber: generateDocNumber("PUR"),
      supplierInvoiceNo: String(supplierInvoiceNo || "").trim(),
      supplierName: String(supplierName).trim(),
      supplierPhone: String(supplierPhone || "").trim(),
      supplierGstin: String(supplierGstin || "").trim(),
      items: validatedItems,
      subtotal: round2(subtotal),
      taxAmount: round2(taxAmount),
      grandTotal,
      paidAmount: effectivePaid,
      balanceDue,
      paymentMethod,
      paymentStatus,
      paymentHistory,
      purchaseDate: dt,
      billDateStr: formatIstDateStr(dt, purchaseDate),
      notes: String(notes || "").trim(),
    });

    // Atomically increment live stock for every purchased product
    for (const u of productUpdates) {
      u.prod.stockQuantity = Number(u.prod.stockQuantity || 0) + u.qty;
      u.prod.lastRestockedAt = new Date();
      u.prod.supplierName = String(supplierName).trim();
      if (updateProductCost && u.unitCost > 0) {
        u.prod.costPrice = u.unitCost;
      }
      await u.prod.save();
    }

    try {
      const profile = await StoreProfileModel.findOne({ adminId }).select("slug").lean();
      const { emitStoreInventoryUpdated } = require("../../services/socketService");
      emitStoreInventoryUpdated(adminId, profile?.slug, { action: "purchase_stock_in" });
    } catch (_) {}

    return res.status(201).json({
      success: true,
      message: `Purchase ${purchase.purchaseNumber} saved & stock restocked.`,
      purchase,
    });
  } catch (error) {
    console.error("createAdminPurchase error:", error);
    return res.status(500).json({ success: false, message: "Failed to record purchase bill" });
  }
};

exports.recordPurchasePaymentOut = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    const { purchaseNumber } = req.params;
    const { amount, method = "cash_counter", reference = "", note = "" } = req.body;

    const purchase = await StorePurchaseModel.findOne({ adminId, purchaseNumber });
    if (!purchase) {
      return res.status(404).json({ success: false, message: "Purchase bill not found." });
    }

    const payAmt = round2(Number(amount));
    if (!Number.isFinite(payAmt) || payAmt <= 0) {
      return res.status(400).json({ success: false, message: "Payment amount must be greater than 0." });
    }
    if (payAmt > Number(purchase.balanceDue || 0) + 0.01) {
      return res.status(400).json({
        success: false,
        message: `Payment cannot exceed remaining vendor balance due (₹${purchase.balanceDue}).`,
      });
    }

    purchase.paidAmount = round2(Number(purchase.paidAmount || 0) + payAmt);
    purchase.balanceDue = Math.max(0, round2(Number(purchase.grandTotal || 0) - purchase.paidAmount));
    purchase.paymentStatus = purchase.balanceDue <= 0 ? "paid" : "partial";
    purchase.paymentHistory.push({
      amount: payAmt,
      method,
      reference: String(reference || "").trim(),
      note: String(note || "Vendor Udhaar Settlement").trim(),
      recordedAt: new Date(),
    });
    await purchase.save();

    return res.status(200).json({
      success: true,
      message: `Paid ₹${payAmt} against ${purchase.purchaseNumber}.`,
      purchase,
    });
  } catch (error) {
    console.error("recordPurchasePaymentOut error:", error);
    return res.status(500).json({ success: false, message: "Failed to record vendor payment" });
  }
};

exports.getVendorKhataDirectory = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    const { search = "" } = req.query;

    const purchases = await StorePurchaseModel.find({ adminId })
      .sort({ purchaseDate: -1 })
      .lean();

    const vendorMap = new Map();
    for (const p of purchases) {
      const cleanPhone = (p.supplierPhone || "").replace(/\D/g, "").slice(-10);
      const name = p.supplierName || "Supplier";
      const key = cleanPhone ? `ph:${cleanPhone}` : `nm:${name.toLowerCase()}`;

      if (!vendorMap.has(key)) {
        vendorMap.set(key, {
          name,
          phone: cleanPhone || p.supplierPhone || "",
          gstin: p.supplierGstin || "",
          billCount: 0,
          totalBilled: 0,
          totalPaid: 0,
          totalDue: 0,
          lastPurchaseAt: p.purchaseDate || p.createdAt,
        });
      }
      const entry = vendorMap.get(key);
      entry.billCount += 1;
      entry.totalBilled = round2(entry.totalBilled + Number(p.grandTotal || 0));
      entry.totalPaid = round2(entry.totalPaid + Number(p.paidAmount || 0));
      entry.totalDue = round2(entry.totalDue + Number(p.balanceDue || 0));
      if (!entry.gstin && p.supplierGstin) entry.gstin = p.supplierGstin;
    }

    let vendors = Array.from(vendorMap.values());
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      vendors = vendors.filter(
        (v) =>
          v.name.toLowerCase().includes(q) ||
          (v.phone || "").toLowerCase().includes(q) ||
          (v.gstin || "").toLowerCase().includes(q)
      );
    }

    vendors.sort((a, b) => {
      if ((b.totalDue > 0) !== (a.totalDue > 0)) return b.totalDue > 0 ? 1 : -1;
      if (b.totalDue !== a.totalDue) return b.totalDue - a.totalDue;
      return new Date(b.lastPurchaseAt || 0) - new Date(a.lastPurchaseAt || 0);
    });

    return res.status(200).json({ success: true, count: vendors.length, vendors });
  } catch (error) {
    console.error("getVendorKhataDirectory error:", error);
    return res.status(500).json({ success: false, message: "Failed to load Vendor Khata Directory" });
  }
};

exports.getVendorLedger = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    const { phone = "", name = "" } = req.query;
    const cleanPhone = String(phone).replace(/\D/g, "").slice(-10);

    const orClauses = [];
    if (cleanPhone) orClauses.push({ supplierPhone: { $regex: `${cleanPhone}$` } });
    if (String(name).trim()) {
      const escaped = String(name).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      orClauses.push({ supplierName: { $regex: `^${escaped}$`, $options: "i" } });
    }
    if (orClauses.length === 0) {
      return res.status(400).json({ success: false, message: "Vendor name or phone is required." });
    }

    const transactions = await StorePurchaseModel.find({ adminId, $or: orClauses })
      .sort({ purchaseDate: -1 })
      .lean();

    let totalBilled = 0;
    let totalPaid = 0;
    let totalDue = 0;
    for (const tx of transactions) {
      totalBilled += Number(tx.grandTotal || 0);
      totalPaid += Number(tx.paidAmount || 0);
      totalDue += Number(tx.balanceDue || 0);
    }

    return res.status(200).json({
      success: true,
      vendor: {
        name: transactions[0]?.supplierName || name,
        phone: cleanPhone || phone,
        gstin: transactions[0]?.supplierGstin || "",
      },
      summary: {
        billCount: transactions.length,
        totalBilled: round2(totalBilled),
        totalPaid: round2(totalPaid),
        totalDue: round2(totalDue),
      },
      transactions,
    });
  } catch (error) {
    console.error("getVendorLedger error:", error);
    return res.status(500).json({ success: false, message: "Failed to load vendor ledger" });
  }
};

/* ════════════════════════════════════════════════════════════════════════════
   3. PROFORMA ESTIMATES / QUOTATIONS & DELIVERY CHALLANS
   ════════════════════════════════════════════════════════════════════════════ */

exports.getAdminEstimates = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    const { docType = "all", status = "all", search = "" } = req.query;

    const query = { adminId };
    if (docType && docType !== "all") query.docType = docType;
    if (status && status !== "all") query.status = status;
    if (search && search.trim()) {
      const term = search.trim();
      query.$or = [
        { estimateNumber: { $regex: term, $options: "i" } },
        { customerName: { $regex: term, $options: "i" } },
        { customerPhone: { $regex: term, $options: "i" } },
        { convertedOrderNumber: { $regex: term, $options: "i" } },
      ];
    }

    const estimates = await StoreEstimateModel.find(query).sort({ createdAt: -1 }).lean();

    let openCount = 0;
    let openValue = 0;
    let convertedCount = 0;
    let challanCount = 0;
    for (const est of estimates) {
      if (est.docType === "challan") challanCount++;
      if (est.status === "open") {
        openCount++;
        openValue += Number(est.grandTotal || 0);
      } else if (est.status === "converted") {
        convertedCount++;
      }
    }

    return res.status(200).json({
      success: true,
      estimates,
      summary: {
        totalCount: estimates.length,
        openCount,
        openValue: round2(openValue),
        convertedCount,
        challanCount,
      },
    });
  } catch (error) {
    console.error("getAdminEstimates error:", error);
    return res.status(500).json({ success: false, message: "Failed to load estimates" });
  }
};

exports.createAdminEstimate = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    const {
      docType = "estimate",
      customerName = "Walk-in Customer",
      customerPhone = "",
      village = "",
      items = [],
      discountAmount = 0,
      isTaxApplied = false,
      taxRate = 5,
      validDays = 7,
      notes = "",
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: "Cart items required to save quote/challan." });
    }

    let subtotal = 0;
    const quoteItems = [];
    for (const item of items) {
      const product = await StoreProductModel.findOne({ _id: item.productId, adminId }).lean();
      if (!product) {
        return res.status(404).json({ success: false, message: `Product not found in catalog.` });
      }
      const qty = Math.max(1, Number(item.quantity || 1));
      const lineTotal = round2(Number(product.price || 0) * qty);
      subtotal += lineTotal;
      quoteItems.push({
        productId: product._id,
        name: product.name,
        category: product.category,
        unit: product.unit || "piece",
        packageSize: product.packageSize || "",
        image: product.images?.[0] || "",
        price: Number(product.price || 0),
        mrp: Number(product.mrp || product.price || 0),
        quantity: qty,
        totalItemAmount: lineTotal,
      });
    }

    const discountVal = Math.min(subtotal, Math.max(0, Number(discountAmount || 0)));
    const taxable = Math.max(0, subtotal - discountVal);
    const rate = isTaxApplied ? Number(taxRate || 0) : 0;
    const taxAmount = rate > 0 ? round2((taxable * rate) / 100) : 0;
    const grandTotal = Math.round(taxable + taxAmount);

    const profile = await StoreProfileModel.findOne({ adminId }).select("gstNumber").lean();
    const prefix = docType === "challan" ? "CH" : "EST";

    const estimate = await StoreEstimateModel.create({
      adminId,
      estimateNumber: generateDocNumber(prefix),
      docType: docType === "challan" ? "challan" : "estimate",
      customerName: String(customerName || "Walk-in Customer").trim(),
      customerPhone: String(customerPhone || "").trim(),
      village: String(village || "").trim(),
      validUntil: new Date(Date.now() + Math.max(1, Number(validDays || 7)) * 86400000),
      items: quoteItems,
      itemCount: quoteItems.reduce((s, x) => s + x.quantity, 0),
      subtotal: round2(subtotal),
      discountAmount: round2(discountVal),
      taxDetails: {
        isTaxApplied: Boolean(isTaxApplied && rate > 0),
        taxRate: rate,
        taxAmount,
        cgst: round2(taxAmount / 2),
        sgst: round2(taxAmount / 2),
        gstNumber: profile?.gstNumber || "",
      },
      grandTotal,
      status: "open",
      notes: String(notes || "").trim(),
    });

    return res.status(201).json({
      success: true,
      message: `${docType === "challan" ? "Delivery Challan" : "Proforma Estimate"} ${estimate.estimateNumber} saved (No stock deducted).`,
      estimate,
    });
  } catch (error) {
    console.error("createAdminEstimate error:", error);
    return res.status(500).json({ success: false, message: "Failed to save estimate" });
  }
};

exports.convertEstimateToBill = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    const { paymentMethod = "cash_counter" } = req.body || {};

    const estimate = await StoreEstimateModel.findOne({ _id: req.params.id, adminId });
    if (!estimate) {
      return res.status(404).json({ success: false, message: "Estimate / Challan not found." });
    }
    if (estimate.status === "converted") {
      return res.status(400).json({
        success: false,
        message: `Already converted to bill #${estimate.convertedOrderNumber}.`,
      });
    }

    // Validate & decrement live inventory
    const validatedProducts = [];
    for (const it of estimate.items) {
      const prod = await StoreProductModel.findOne({ _id: it.productId, adminId });
      if (!prod) {
        return res.status(404).json({ success: false, message: `Product '${it.name}' no longer exists.` });
      }
      if (prod.isAvailable === false || Number(prod.stockQuantity || 0) < it.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for '${prod.name}' (Available: ${prod.stockQuantity || 0}, Needed: ${it.quantity}).`,
        });
      }
      validatedProducts.push({ prod, qty: it.quantity });
    }

    for (const vp of validatedProducts) {
      vp.prod.stockQuantity -= vp.qty;
      vp.prod.totalSoldCount = (vp.prod.totalSoldCount || 0) + vp.qty;
      await vp.prod.save();
    }

    const orderNumber = generateDocNumber("BILL");
    const isCredit = paymentMethod === "credit";
    const grandTotal = Number(estimate.grandTotal || 0);

    const newOrder = await StoreOrderModel.create({
      adminId,
      orderNumber,
      orderChannel: "pos_counter",
      items: estimate.items.map((x) => ({
        productId: x.productId,
        name: x.name,
        category: x.category || "dairy",
        unit: x.unit || "piece",
        packageSize: x.packageSize || "",
        image: x.image || "",
        price: x.price,
        mrp: x.mrp || x.price,
        quantity: x.quantity,
        totalItemAmount: x.totalItemAmount,
      })),
      itemCount: estimate.itemCount,
      subtotal: estimate.subtotal,
      discountAmount: estimate.discountAmount || 0,
      grandTotal,
      paidAmount: isCredit ? 0 : grandTotal,
      balanceDue: isCredit ? grandTotal : 0,
      taxDetails: estimate.taxDetails || { isTaxApplied: false, taxRate: 0, taxAmount: 0, cgst: 0, sgst: 0 },
      billDateStr: new Date().toISOString().slice(0, 10),
      fulfillmentType: "counter_pickup",
      deliveryAddress: {
        recipientName: estimate.customerName || "Walk-in Customer",
        recipientPhone: estimate.customerPhone || "",
        village: estimate.village || "",
        fullAddress: `Converted from ${estimate.estimateNumber}`,
      },
      paymentMethod,
      paymentStatus: isCredit ? "pending" : "paid",
      paymentHistory: isCredit
        ? []
        : [
            {
              amount: grandTotal,
              method: paymentMethod,
              reference: estimate.estimateNumber,
              note: `Converted from ${estimate.docType === "challan" ? "Challan" : "Estimate"} ${estimate.estimateNumber}`,
              recordedAt: new Date(),
            },
          ],
      orderStatus: "delivered",
    });

    estimate.status = "converted";
    estimate.convertedOrderNumber = orderNumber;
    estimate.convertedOrderId = newOrder._id;
    estimate.convertedAt = new Date();
    await estimate.save();

    try {
      const profile = await StoreProfileModel.findOne({ adminId }).select("slug").lean();
      const { emitStoreInventoryUpdated } = require("../../services/socketService");
      emitStoreInventoryUpdated(adminId, profile?.slug, { action: "estimate_converted" });
    } catch (_) {}

    return res.status(201).json({
      success: true,
      message: `Converted ${estimate.estimateNumber} to Tax Invoice #${orderNumber}.`,
      order: newOrder,
      estimate,
    });
  } catch (error) {
    console.error("convertEstimateToBill error:", error);
    return res.status(500).json({ success: false, message: "Failed to convert estimate to bill" });
  }
};

exports.getPrintableEstimateHtml = async (req, res) => {
  try {
    const { estimateNumber } = req.params;
    const autoprint = req.query.autoprint === "1";

    const estimate = await StoreEstimateModel.findOne({ estimateNumber }).lean();
    if (!estimate) {
      return res.status(404).send("<h2>Estimate / Delivery Challan not found</h2>");
    }

    const profile = await StoreProfileModel.findOne({ adminId: estimate.adminId }).lean();
    const storeName = profile?.storeName || "Milkify Store";
    const docLabel = estimate.docType === "challan" ? "DELIVERY CHALLAN" : "PROFORMA ESTIMATE / QUOTATION";

    const rowsHtml = (estimate.items || [])
      .map(
        (it, i) => `
        <tr>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">${i + 1}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-weight:600;">${escapeHtml(it.name)} <span style="font-size:11px;color:#64748b;">(${escapeHtml(it.packageSize || it.unit)})</span></td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:center;">${it.quantity} ${escapeHtml(it.unit)}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;">₹${Number(it.price || 0).toFixed(2)}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;">₹${Number(it.totalItemAmount || 0).toFixed(2)}</td>
        </tr>`
      )
      .join("");

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Milkify ${docLabel} - ${escapeHtml(estimate.estimateNumber)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 24px; background: #fff; }
    .sheet { max-width: 820px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; padding: 24px; }
    .hdr { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #059669; padding-bottom: 14px; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 12px; }
    th { background: #f8fafc; text-align: left; padding: 8px 10px; border-bottom: 2px solid #cbd5e1; font-size: 11px; text-transform: uppercase; color: #475569; }
    @media print { .no-print { display: none; } body { margin: 0; } .sheet { border: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="hdr">
      <div>
        <div style="font-size:20px;font-weight:900;color:#059669;">${escapeHtml(storeName)}</div>
        <div style="font-size:12px;color:#475569;">${escapeHtml(profile?.address || "")} ${profile?.contactPhone ? "• " + escapeHtml(profile.contactPhone) : ""}</div>
        ${profile?.gstNumber ? `<div style="font-size:11px;font-weight:700;margin-top:2px;">GSTIN: ${escapeHtml(profile.gstNumber)}</div>` : ""}
      </div>
      <div style="text-align:right;">
        <div style="font-size:14px;font-weight:900;background:#ecfdf5;color:#065f46;padding:4px 10px;border-radius:6px;display:inline-block;">${docLabel}</div>
        <div style="font-family:monospace;font-weight:800;margin-top:6px;">#${escapeHtml(estimate.estimateNumber)}</div>
        <div style="font-size:11px;color:#64748b;">Date: ${new Date(estimate.createdAt).toLocaleDateString("en-IN")} | Valid Till: ${new Date(estimate.validUntil || estimate.createdAt).toLocaleDateString("en-IN")}</div>
      </div>
    </div>

    <div style="display:flex;justify-content:space-between;background:#f8fafc;padding:12px 14px;border-radius:8px;font-size:12px;">
      <div><strong>Party / Customer:</strong> ${escapeHtml(estimate.customerName)} ${estimate.customerPhone ? "• " + escapeHtml(estimate.customerPhone) : ""}</div>
      <div><strong>Status:</strong> ${escapeHtml(String(estimate.status || "open").toUpperCase())} ${estimate.convertedOrderNumber ? `(${escapeHtml(estimate.convertedOrderNumber)})` : ""}</div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:40px;">#</th>
          <th>Item Description</th>
          <th style="text-align:center;">Qty</th>
          <th style="text-align:right;">Rate</th>
          <th style="text-align:right;">Amount</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div style="display:flex;justify-content:flex-end;margin-top:16px;">
      <div style="width:280px;font-size:13px;">
        <div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Subtotal:</span><strong>₹${Number(estimate.subtotal || 0).toFixed(2)}</strong></div>
        ${estimate.discountAmount > 0 ? `<div style="display:flex;justify-content:space-between;padding:4px 0;color:#e11d48;"><span>Discount:</span><strong>-₹${Number(estimate.discountAmount).toFixed(2)}</strong></div>` : ""}
        ${estimate.taxDetails?.isTaxApplied ? `<div style="display:flex;justify-content:space-between;padding:4px 0;"><span>GST (${estimate.taxDetails.taxRate}%):</span><strong>₹${Number(estimate.taxDetails.taxAmount || 0).toFixed(2)}</strong></div>` : ""}
        <div style="display:flex;justify-content:space-between;padding:8px 0;border-top:2px solid #0f172a;font-size:16px;font-weight:900;"><span>Estimated Total:</span><span>₹${Number(estimate.grandTotal || 0).toFixed(2)}</span></div>
      </div>
    </div>

    ${estimate.notes ? `<div style="margin-top:12px;font-size:12px;color:#475569;"><strong>Notes:</strong> ${escapeHtml(estimate.notes)}</div>` : ""}
    <div style="margin-top:24px;padding-top:10px;border-top:1px dashed #cbd5e1;display:flex;justify-content:space-between;font-size:11px;color:#64748b;">
      <span>Non-Tax Quotation Document • Powered by Milkify</span>
      <button class="no-print" onclick="window.print()" style="background:#059669;color:#fff;border:none;padding:6px 12px;border-radius:6px;font-weight:700;cursor:pointer;">Print Quote</button>
    </div>
  </div>
  ${autoprint ? `<script>window.onload = function() { setTimeout(function(){ window.print(); }, 250); };</script>` : ""}
</body>
</html>`;

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(200).send(html);
  } catch (error) {
    console.error("getPrintableEstimateHtml error:", error);
    return res.status(500).send("<h2>Failed to render estimate</h2>");
  }
};

/* ════════════════════════════════════════════════════════════════════════════
   4. INVENTORY VALUATION, EXPIRY ALERTS & MARGIN ANALYTICS
   ════════════════════════════════════════════════════════════════════════════ */

exports.getInventoryValuationAnalytics = async (req, res) => {
  try {
    const adminId = req.admin._id || req.admin.id;
    const products = await StoreProductModel.find({ adminId }).lean();

    const now = Date.now();
    const DAY_MS = 86400000;

    let totalUnitsInStock = 0;
    let totalCostValue = 0;
    let totalSellingValue = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let expiringSoonCount = 0;
    let expiredCount = 0;

    const items = products.map((p) => {
      const stock = Math.max(0, Number(p.stockQuantity || 0));
      const sellingPrice = Number(p.price || 0);
      // Fallback estimated cost at 80% of selling price only when admin hasn't entered costPrice
      const hasExplicitCost = Number(p.costPrice || 0) > 0;
      const costPrice = hasExplicitCost ? Number(p.costPrice) : round2(sellingPrice * 0.8);
      const unitProfit = round2(sellingPrice - costPrice);
      const marginPct = sellingPrice > 0 ? round2((unitProfit / sellingPrice) * 100) : 0;

      const stockCostValue = round2(stock * costPrice);
      const stockSellingValue = round2(stock * sellingPrice);

      totalUnitsInStock += stock;
      totalCostValue += stockCostValue;
      totalSellingValue += stockSellingValue;

      const minAlert = Number(p.minStockAlert ?? 5);
      const isOutOfStock = stock <= 0;
      const isLowStock = stock > 0 && stock <= minAlert;
      if (isOutOfStock) outOfStockCount++;
      else if (isLowStock) lowStockCount++;

      let daysToExpiry = null;
      let expiryStatus = "none";
      if (p.expiryDate) {
        daysToExpiry = Math.ceil((new Date(p.expiryDate).getTime() - now) / DAY_MS);
        if (daysToExpiry <= 0) {
          expiryStatus = "expired";
          expiredCount++;
        } else if (daysToExpiry <= 7) {
          expiryStatus = "critical_7d";
          expiringSoonCount++;
        } else if (daysToExpiry <= 30) {
          expiryStatus = "warning_30d";
          expiringSoonCount++;
        } else {
          expiryStatus = "healthy";
        }
      }

      return {
        _id: p._id,
        name: p.name,
        category: p.category,
        unit: p.unit,
        packageSize: p.packageSize,
        stockQuantity: stock,
        minStockAlert: minAlert,
        costPrice,
        hasExplicitCost,
        sellingPrice,
        unitProfit,
        marginPct,
        stockCostValue,
        stockSellingValue,
        expiryDate: p.expiryDate || null,
        daysToExpiry,
        expiryStatus,
        isLowStock,
        isOutOfStock,
        batchNumber: p.batchNumber || "",
        supplierName: p.supplierName || "",
      };
    });

    items.sort((a, b) => b.stockSellingValue - a.stockSellingValue);
    const potentialGrossProfit = round2(totalSellingValue - totalCostValue);
    const avgMarginPct =
      totalSellingValue > 0 ? round2((potentialGrossProfit / totalSellingValue) * 100) : 0;

    return res.status(200).json({
      success: true,
      summary: {
        totalSkus: items.length,
        totalUnitsInStock,
        totalCostValue: round2(totalCostValue),
        totalSellingValue: round2(totalSellingValue),
        potentialGrossProfit,
        avgMarginPct,
        lowStockCount,
        outOfStockCount,
        expiringSoonCount,
        expiredCount,
      },
      items,
    });
  } catch (error) {
    console.error("getInventoryValuationAnalytics error:", error);
    return res.status(500).json({ success: false, message: "Failed to load inventory valuation" });
  }
};

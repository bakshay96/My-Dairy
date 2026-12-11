const { StoreProfileModel, StoreProductModel, StoreOrderModel, StoreExpenseModel, StorePurchaseModel, StoreEstimateModel } = require("../Store/models");
const { MilkModel } = require("../Milk/milk.model");
const { FarmerModel } = require("../Farmer/farmer.model");
const { redactForLlm } = require("./ragSecurity");

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function getIstTodayStr() {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

/**
 * Gemini functionDeclarations per persona so the LLM ONLY sees tools permitted for that trust boundary.
 */
function getToolDeclarationsForPersona(persona) {
  if (persona === "public") {
    return [
      {
        name: "get_milkify_live_platform_summary",
        description:
          "Fetch live non-sensitive Milkify platform overview stats (number of active storefronts, product categories available, and v2.5.0 feature availability).",
        parameters: { type: "OBJECT", properties: {} },
      },
    ];
  }

  if (persona === "store") {
    return [
      {
        name: "search_storefront_catalog",
        description:
          "Search live products, prices, package sizes, and real-time stock availability inside the current dairy storefront.",
        parameters: {
          type: "OBJECT",
          properties: {
            search: {
              type: "STRING",
              description: "Product name, keyword, or category (e.g., ghee, paneer, buffalo milk, cattle feed).",
            },
          },
        },
      },
      {
        name: "get_storefront_delivery_policy",
        description:
          "Fetch live outlet open status, operating hours, GPS delivery radius (km), delivery fee, free shipping threshold, and serviced villages for this store.",
        parameters: { type: "OBJECT", properties: {} },
      },
    ];
  }

  if (persona === "admin") {
    return [
      {
        name: "get_today_milk_stats",
        description:
          "Fetch real-time daily milk collection totals (liters, calculated amount, average FAT/SNF, shift split) and active farmer member count for the authenticated dairy admin.",
        parameters: {
          type: "OBJECT",
          properties: {
            dateStr: {
              type: "STRING",
              description: "Optional YYYY-MM-DD date in IST (defaults to today).",
            },
          },
        },
      },
      {
        name: "get_store_daybook_and_cash",
        description:
          "Fetch live Milkify Store revenue, Customer Udhaar due, Expense Book totals, Supplier Purchase payables, and Net Cash in Drawer.",
        parameters: {
          type: "OBJECT",
          properties: {
            range: {
              type: "STRING",
              description: "Scope: 'today' or 'all' (defaults to 'all' for full outstanding ledger + today stats).",
            },
          },
        },
      },
      {
        name: "lookup_party_khata_balance",
        description:
          "Look up live Udhaar receivable/payable Khata ledger summary for a specific customer or supplier vendor by name.",
        parameters: {
          type: "OBJECT",
          properties: {
            partyName: {
              type: "STRING",
              description: "Customer or supplier name to look up.",
            },
          },
          required: ["partyName"],
        },
      },
      {
        name: "get_low_stock_and_expiry",
        description:
          "Fetch live low-stock / out-of-stock products, expiring batches (<=30 days), and total cost vs retail inventory valuation.",
        parameters: { type: "OBJECT", properties: {} },
      },
      {
        name: "get_open_estimates_and_vendor_dues",
        description:
          "Fetch count and total value of open Proforma Estimates, Delivery Challans, and unpaid Supplier Purchase bills.",
        parameters: { type: "OBJECT", properties: {} },
      },
    ];
  }

  return [];
}

let publicPlatformSummaryCache = { data: null, fetchedAt: 0 };

/**
 * Execute a sandboxed tool with strict server-enforced `adminId` / `storeSlug` isolation.
 */
async function executeToolCall({ name, args = {}, persona, adminId, storeSlug }) {
  const withTimeout = (promise, ms = 5000) =>
    Promise.race([
      promise,
      new Promise((_, reject) => setTimeout(() => reject(new Error(`Tool ${name} timed out`)), ms)),
    ]);

  return withTimeout(
    (async () => {
      if (persona === "public" && name === "get_milkify_live_platform_summary") {
        if (publicPlatformSummaryCache.data && Date.now() - publicPlatformSummaryCache.fetchedAt < 2 * 60 * 1000) {
          return publicPlatformSummaryCache.data;
        }
        const [activeOutlets, availableProducts] = await Promise.all([
          StoreProfileModel.countDocuments({ isOpen: true }).maxTimeMS(3500),
          StoreProductModel.countDocuments({ isAvailable: true }).maxTimeMS(3500),
        ]);
        const summary = {
          platformVersion: "v2.5.0",
          activeDigitalOutlets: activeOutlets,
          activeStoreProducts: availableProducts,
          supportedLanguages: ["English", "Hindi (हिंदी)", "Marathi (मराठी)"],
        };
        publicPlatformSummaryCache = { data: summary, fetchedAt: Date.now() };
        return summary;
      }

      if (persona === "store") {
        const profile = await StoreProfileModel.findOne({ slug: String(storeSlug || "").toLowerCase() }).lean();
        if (!profile) {
          return { error: "Storefront profile not found." };
        }

        if (name === "get_storefront_delivery_policy") {
          return redactForLlm({
            storeName: profile.storeName,
            village: profile.village,
            serviceVillages: profile.serviceVillages || [],
            isOpen: profile.isOpen,
            operatingHours: profile.operatingHours,
            deliveryRadiusKm: profile.deliveryRadiusKm,
            deliveryFee: profile.deliveryFee,
            freeDeliveryThreshold: profile.freeDeliveryThreshold,
            allowSelfPickup: profile.allowSelfPickup,
          });
        }

        if (name === "search_storefront_catalog") {
          const term = String(args.search || "").trim();
          const query = { adminId: profile.adminId, isAvailable: true };
          if (term) {
            const safe = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            query.$or = [
              { name: { $regex: safe, $options: "i" } },
              { category: { $regex: safe, $options: "i" } },
              { subCategory: { $regex: safe, $options: "i" } },
            ];
          }
          const items = await StoreProductModel.find(query)
            .select("name category subCategory unit packageSize price mrp stockQuantity gstRate")
            .limit(12)
            .lean();
          return redactForLlm({ storeName: profile.storeName, matchCount: items.length, items });
        }
      }

      if (persona === "admin" && adminId) {
        if (name === "get_today_milk_stats") {
          const targetDate = String(args.dateStr || "").trim() || getIstTodayStr();
          const [entries, totalActiveFarmers] = await Promise.all([
            MilkModel.find({ adminId, date: targetDate, isActive: true, deletedAt: null })
              .select("shift category litter fat snf calculatedAmount paymentStatus")
              .lean(),
            FarmerModel.countDocuments({ adminId, status: "active" }),
          ]);

          let totalLiters = 0;
          let totalAmount = 0;
          let fatWeighted = 0;
          let snfWeighted = 0;
          let morningLiters = 0;
          let eveningLiters = 0;

          for (const e of entries) {
            const l = Number(e.litter || 0);
            totalLiters += l;
            totalAmount += Number(e.calculatedAmount || 0);
            fatWeighted += Number(e.fat || 0) * l;
            snfWeighted += Number(e.snf || 0) * l;
            if (e.shift === "morning") morningLiters += l;
            else if (e.shift === "evening") eveningLiters += l;
          }

          return {
            date: targetDate,
            entryCount: entries.length,
            totalLiters: round2(totalLiters),
            morningLiters: round2(morningLiters),
            eveningLiters: round2(eveningLiters),
            totalPayoutAmount: round2(totalAmount),
            avgFat: totalLiters > 0 ? round2(fatWeighted / totalLiters) : 0,
            avgSnf: totalLiters > 0 ? round2(snfWeighted / totalLiters) : 0,
            activeFarmersCount: totalActiveFarmers,
          };
        }

        if (name === "get_store_daybook_and_cash") {
          const today = getIstTodayStr();
          const isTodayOnly = String(args.range || "").toLowerCase() === "today";
          const dateFilter = isTodayOnly ? { billDateStr: today } : {};

          const [orders, expenses, purchases] = await Promise.all([
            StoreOrderModel.find({ adminId, orderStatus: { $ne: "cancelled" }, ...dateFilter })
              .select("grandTotal paidAmount balanceDue paymentMethod paymentStatus paymentHistory creditNoteDetails")
              .lean(),
            StoreExpenseModel.find({ adminId, ...dateFilter })
              .select("amount paymentMode category")
              .lean(),
            StorePurchaseModel.find({ adminId, ...dateFilter })
              .select("grandTotal paidAmount balanceDue paymentMethod paymentHistory")
              .lean(),
          ]);

          let grossSales = 0;
          let collectedAmount = 0;
          let customerUdhaarDue = 0;
          let cashSalesCollected = 0;

          for (const o of orders) {
            const gt = Number(o.grandTotal || 0);
            const ret = Number(o.creditNoteDetails?.totalReturnAmount || 0);
            const net = Math.max(0, gt - ret);
            grossSales += net;
            const paid = o.paidAmount ?? (o.paymentStatus === "paid" ? net : 0);
            collectedAmount += Number(paid || 0);
            customerUdhaarDue += Number(o.balanceDue ?? Math.max(0, net - Number(paid || 0)));

            if (Array.isArray(o.paymentHistory) && o.paymentHistory.length > 0) {
              for (const ph of o.paymentHistory) {
                if (ph.method === "cash_counter" || ph.method === "cod") cashSalesCollected += Number(ph.amount || 0);
              }
            } else if ((o.paymentMethod === "cash_counter" || o.paymentMethod === "cod") && o.paymentStatus === "paid") {
              cashSalesCollected += Number(paid || 0);
            }
          }

          let totalExpenses = 0;
          let cashExpenses = 0;
          for (const e of expenses) {
            totalExpenses += Number(e.amount || 0);
            if (e.paymentMode === "cash_counter") cashExpenses += Number(e.amount || 0);
          }

          let vendorPayableDue = 0;
          let cashVendorPaid = 0;
          for (const p of purchases) {
            vendorPayableDue += Number(p.balanceDue || 0);
            if (Array.isArray(p.paymentHistory) && p.paymentHistory.length > 0) {
              for (const ph of p.paymentHistory) {
                if (ph.method === "cash_counter") cashVendorPaid += Number(ph.amount || 0);
              }
            } else if (p.paymentMethod === "cash_counter") {
              cashVendorPaid += Number(p.paidAmount || 0);
            }
          }

          return {
            scope: isTodayOnly ? `Today (${today})` : "All-time Ledger",
            totalBills: orders.length,
            grossSales: round2(grossSales),
            collectedAmount: round2(collectedAmount),
            customerUdhaarDue: round2(customerUdhaarDue),
            totalExpenses: round2(totalExpenses),
            vendorPayableDue: round2(vendorPayableDue),
            cashRegister: {
              cashSalesCollected: round2(cashSalesCollected),
              cashExpenses: round2(cashExpenses),
              cashVendorPaid: round2(cashVendorPaid),
              netCashInDrawer: round2(cashSalesCollected - cashExpenses - cashVendorPaid),
            },
          };
        }

        if (name === "lookup_party_khata_balance") {
          const term = String(args.partyName || "").trim();
          const safe = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          if (!safe) return { error: "Provide a party or supplier name." };

          const [custOrders, vendorPurchases] = await Promise.all([
            StoreOrderModel.find({
              adminId,
              orderStatus: { $ne: "cancelled" },
              $or: [
                { "deliveryAddress.recipientName": { $regex: safe, $options: "i" } },
                { farmerName: { $regex: safe, $options: "i" } },
              ],
            })
              .select("orderNumber grandTotal paidAmount balanceDue paymentStatus deliveryAddress farmerName billDateStr")
              .limit(15)
              .lean(),
            StorePurchaseModel.find({
              adminId,
              supplierName: { $regex: safe, $options: "i" },
            })
              .select("purchaseNumber supplierName grandTotal paidAmount balanceDue paymentStatus billDateStr")
              .limit(15)
              .lean(),
          ]);

          return redactForLlm({
            query: term,
            customerMatches: custOrders.map((c) => ({
              orderNumber: c.orderNumber,
              partyName: c.deliveryAddress?.recipientName || c.farmerName || "Walk-in",
              phone: c.deliveryAddress?.recipientPhone || "",
              grandTotal: c.grandTotal,
              paidAmount: c.paidAmount ?? 0,
              balanceDue: c.balanceDue ?? 0,
              date: c.billDateStr,
            })),
            vendorMatches: vendorPurchases,
          });
        }

        if (name === "get_low_stock_and_expiry") {
          const products = await StoreProductModel.find({ adminId })
            .select("name category stockQuantity minStockAlert costPrice price unit expiryDate")
            .lean();
          const now = Date.now();
          let totalCostValue = 0;
          let totalRetailValue = 0;
          const lowStockItems = [];
          const expiringItems = [];

          for (const p of products) {
            const stock = Math.max(0, Number(p.stockQuantity || 0));
            const cost = Number(p.costPrice || 0) > 0 ? Number(p.costPrice) : round2(Number(p.price || 0) * 0.8);
            totalCostValue += stock * cost;
            totalRetailValue += stock * Number(p.price || 0);

            if (stock <= Number(p.minStockAlert ?? 5)) {
              lowStockItems.push({ name: p.name, stockQuantity: stock, unit: p.unit });
            }
            if (p.expiryDate) {
              const days = Math.ceil((new Date(p.expiryDate).getTime() - now) / 86400000);
              if (days <= 30) {
                expiringItems.push({ name: p.name, daysRemaining: days, stockQuantity: stock });
              }
            }
          }

          return {
            totalSkus: products.length,
            totalCostValue: round2(totalCostValue),
            totalRetailValue: round2(totalRetailValue),
            potentialProfit: round2(totalRetailValue - totalCostValue),
            lowStockCount: lowStockItems.length,
            lowStockItems: lowStockItems.slice(0, 8),
            expiringCount: expiringItems.length,
            expiringItems: expiringItems.slice(0, 8),
          };
        }

        if (name === "get_open_estimates_and_vendor_dues") {
          const [openEstimates, unpaidPurchases] = await Promise.all([
            StoreEstimateModel.find({ adminId, status: "open" })
              .select("estimateNumber docType customerName grandTotal")
              .limit(10)
              .lean(),
            StorePurchaseModel.find({ adminId, balanceDue: { $gt: 0 } })
              .select("purchaseNumber supplierName balanceDue grandTotal")
              .limit(10)
              .lean(),
          ]);
          return redactForLlm({
            openEstimatesCount: openEstimates.length,
            openEstimatesValue: round2(openEstimates.reduce((s, e) => s + Number(e.grandTotal || 0), 0)),
            openEstimates,
            unpaidVendorBillsCount: unpaidPurchases.length,
            totalVendorPayableDue: round2(unpaidPurchases.reduce((s, p) => s + Number(p.balanceDue || 0), 0)),
            unpaidPurchases,
          });
        }
      }

      return { error: `Tool '${name}' is not permitted for persona '${persona}'.` };
    })()
  );
}

module.exports = {
  getToolDeclarationsForPersona,
  executeToolCall,
};

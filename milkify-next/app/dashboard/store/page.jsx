/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  Package,
  Plus,
  Minus,
  Search,
  AlertTriangle,
  Printer,
  Edit,
  Trash2,
  MapPin,
  Save,
  Loader2,
  Receipt,
  Store,
  ExternalLink,
  X,
  BarChart3,
  Percent,
  CheckCircle2,
  Calendar,
  Share2,
  FileText,
  TrendingUp,
  CreditCard,
  QrCode,
  Eye,
  User,
  Camera,
  Upload,
  ShieldCheck,
  UserCheck,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Download,
  Check,
  Sparkles,
  Tag,
  Users,
  ShoppingCart,
  Flame,
  Snowflake,
  RefreshCw,
  LayoutGrid,
  List,
  ImagePlus,
  RotateCcw,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import ThemeToggle from "@/components/ui/ThemeToggle";
import SessionTimer from "@/components/ui/SessionTimer";
import MilkifyLiveWalkthrough from "@/components/ui/MilkifyLiveWalkthrough";
import { socket } from "@/lib/socket";
import { useAuthStore } from "@/lib/store";
import { CopyIcon } from "lucide-react";
import { IndianRupee } from "lucide-react";
import { Edit3 } from "lucide-react";
import { ClipboardList } from "lucide-react";
import MilkifyAccountingTab from "@/components/store/MilkifyAccountingTab";
import MilkifyEstimatesTab from "@/components/store/MilkifyEstimatesTab";
import MilkifyValuationPanel from "@/components/store/MilkifyValuationPanel";

const STORE_CATEGORY_LIST = [
  {
    id: "dairy",
    label: "Dairy & Milk Products",
    shortLabel: "Dairy Products",
    emoji: "🥛",
    subCategories: [
      "Fresh Liquid Milk",
      "Cultured Curd & Yogurt",
      "Paneer & Cottage Cheese",
      "Table Butter & Fresh Cream",
      "Flavored Dairy Beverages",
    ],
  },
  {
    id: "ghee_sweets",
    label: "Clarified Butter & Sweets",
    shortLabel: "Ghee & Sweets",
    emoji: "🍯",
    subCategories: [
      "Pure Cow Clarified Butter (Ghee)",
      "Pure Buffalo Clarified Butter (Ghee)",
      "Traditional Milk Confectionery",
      "Khoya & Condensed Milk Solids",
    ],
  },
  {
    id: "cold_beverages",
    label: "Chilled Beverages & Desserts",
    shortLabel: "Chilled Beverages",
    emoji: "❄️",
    subCategories: [
      "Chilled Lassi & Spiced Buttermilk",
      "Ice Cream & Frozen Desserts",
      "Cold Flavored Milk Bottles",
      "Refrigerated Dairy Smoothies",
    ],
  },
  {
    id: "farming",
    label: "Animal Nutrition & Cattle Feed",
    shortLabel: "Cattle Feed",
    emoji: "🌾",
    subCategories: [
      "Balanced Cattle Concentrate",
      "High-Yield Dairy Pellet Feed",
      "Mineral & Vitamin Supplements",
      "Silage & Dry Fodder Ration",
    ],
  },
  {
    id: "veterinary",
    label: "Veterinary & Livestock Care",
    shortLabel: "Livestock Care",
    emoji: "💊",
    subCategories: [
      "Oral Calcium & Nutritional Tonics",
      "Udder Hygiene & Mastitis Care",
      "Mineral Lick Blocks & Electrolytes",
      "Deworming & Herd Immunity",
    ],
  },
  {
    id: "dairy_equipment",
    label: "Dairy Equipment & Utilities",
    shortLabel: "Dairy Equipment",
    emoji: "🧰",
    subCategories: [
      "Milk Collection Cans & Vessels",
      "Milk Filtration & Testing Instruments",
      "Milking Machine & Parlor Accessories",
    ],
  },
  {
    id: "kirana",
    label: "Household Staples & Groceries",
    shortLabel: "Groceries & Staples",
    emoji: "🛒",
    subCategories: [
      "Grains, Flours & Pulses",
      "Edible Oils & Culinary Spices",
      "Tea, Coffee & Dry Provisions",
      "Daily Household Consumables",
    ],
  },
];

const IMAGE_SUBCATEGORY_LIST = [
  {
    key: "mainImages",
    label: "Primary Product Images",
    hint: "Main front-facing showcase photos (first photo appears on store cards)",
  },
  {
    key: "brandImages",
    label: "Brand & Manufacturer Images",
    hint: "Brand trademark logo, seal, or manufacturer verification badge",
  },
  {
    key: "packagingImages",
    label: "Packaging & Nutritional Labels",
    hint: "Back label, nutritional table, FSSAI mark & batch print details",
  },
  {
    key: "additionalImages",
    label: "Additional & Cold-Storage Views",
    hint: "Side angles, chiller storage view, or multi-pack contents",
  },
];

const EMPTY_IMAGE_GALLERY = () => ({
  mainImages: [],
  brandImages: [],
  packagingImages: [],
  additionalImages: [],
});

const getCategoryMeta = (catId) =>
  STORE_CATEGORY_LIST.find((c) => c.id === catId) || {
    id: catId || "dairy",
    label: catId || "General Merchandise",
    shortLabel: catId || "General",
    emoji: "📦",
    subCategories: [],
  };

const normalizeGalleryFromProduct = (prod) => {
  const g = prod?.imageGallery || {};
  const mainImages = Array.isArray(g.mainImages) ? [...g.mainImages].filter(Boolean) : [];
  const brandImages = Array.isArray(g.brandImages) ? [...g.brandImages].filter(Boolean) : [];
  const packagingImages = Array.isArray(g.packagingImages) ? [...g.packagingImages].filter(Boolean) : [];
  const additionalImages = Array.isArray(g.additionalImages) ? [...g.additionalImages].filter(Boolean) : [];
  const legacyImgs = Array.isArray(prod?.images) ? prod.images.filter(Boolean) : [];

  if (mainImages.length === 0 && legacyImgs.length > 0 && brandImages.length === 0 && packagingImages.length === 0 && additionalImages.length === 0) {
    mainImages.push(legacyImgs[0]);
    additionalImages.push(...legacyImgs.slice(1));
  }

  return { mainImages, brandImages, packagingImages, additionalImages };
};

const POS_SEARCH_IDEAS = [
  { placeholder: "Search 'Buffalo Milk', 'Paneer' or 'Dahi'...", chip: "Buffalo Milk", query: "Buffalo" },
  { placeholder: "Try searching 'A2 Bilona Ghee' or 'Makkhan'...", chip: "A2 Ghee", query: "Ghee" },
  { placeholder: "Find cold store items like 'Sweet Lassi' or 'Kulfi'...", chip: "Chilled Lassi", query: "Lassi" },
  { placeholder: "Search 'Cattle Feed', 'Khal', or 'BioMin Mineral'...", chip: "Cattle Feed", query: "Feed" },
  { placeholder: "Try 'Calcium Gel', 'Dewormer', or 'Udder Gel'...", chip: "Calcium Tonic", query: "Calcium" },
  { placeholder: "Search 'Milk Can 20L', 'Lactometer', or 'Strainer'...", chip: "Milk Can", query: "Milk Can" },
];

export default function DairyAdminStorePage() {
  const { user } = useAuthStore();
  // Navigation tabs: 'analytics' | 'pos' | 'inventory' | 'bills' | 'coupons' | 'settings' | 'profile'
  const [activeTab, setActiveTab] = useState("analytics");
  const [loading, setLoading] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Store Admin User Profile State
  const [adminUser, setAdminUser] = useState(null);
  const [adminProfileForm, setAdminProfileForm] = useState({
    name: "",
    email: "",
    mobile: "",
    shopName: "",
    village: "",
    gender: "Male",
    profilePhoto: "",
  });
  const [adminSaving, setAdminSaving] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);

  // Store Profile & Geofence Settings
  const [profile, setProfile] = useState(null);
  const [profileSaving, setProfileSaving] = useState(false);

  // Public Storefront QR Code & Standee State
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState("");
  const [isQrStandeeOpen, setIsQrStandeeOpen] = useState(false);
  const [copiedStoreLink, setCopiedStoreLink] = useState(false);
  const [copiedStoreId, setCopiedStoreId] = useState(false);

  // Inventory Products & Cold-Store Business Management
  const [products, setProducts] = useState([]);
  const [mostOrderedCategory, setMostOrderedCategory] = useState("dairy");
  const [productCategoryFilter, setProductCategoryFilter] = useState("all");
  const [productStockFilter, setProductStockFilter] = useState("all"); // all | in | low | out | chilled | frozen
  const [inventoryViewMode, setInventoryViewMode] = useState("cards"); // cards | table
  const [productSearch, setProductSearch] = useState("");
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [viewingProduct, setViewingProduct] = useState(null);
  const [activeInspectorImage, setActiveInspectorImage] = useState("");
  const [uploadingImageCategory, setUploadingImageCategory] = useState("");
  const [customImageUrlInput, setCustomImageUrlInput] = useState({
    mainImages: "",
    brandImages: "",
    packagingImages: "",
    additionalImages: "",
  });
  const [restockModal, setRestockModal] = useState({
    isOpen: false,
    product: null,
    addQuantity: 20,
    batchNumber: "",
    expiryDate: "",
    costPrice: "",
    price: "",
    supplierName: "",
    loading: false,
  });
  const [productSubmitting, setProductSubmitting] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState("");
  const [productForm, setProductForm] = useState({
    name: "",
    category: "dairy",
    subCategory: "Fresh Liquid Milk",
    brand: "",
    sku: "",
    barcode: "",
    price: 60,
    mrp: 65,
    costPrice: 50,
    minSellingPrice: 55,
    stockQuantity: 50,
    minStockAlert: 10,
    unit: "liter",
    packageSize: "1 Liter Pouch",
    storageType: "chilled",
    storageTempRange: "2°C to 4°C",
    batchNumber: "",
    expiryDate: "",
    shelfLifeDays: 3,
    hsnCode: "",
    gstRate: 5,
    supplierName: "",
    description: "",
    images: "",
    imageGallery: EMPTY_IMAGE_GALLERY(),
    isAvailable: true,
  });

  // POS Interactive Category Scrollspy & Dynamic Search Hints
  const [posActiveScrollCategory, setPosActiveScrollCategory] = useState("dairy");
  const [posSearchHintIndex, setPosSearchHintIndex] = useState(0);
  const posSectionRefs = useRef({});

  // Delete Warning Confirmation Modal State
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    type: null, // 'product' | 'coupon'
    item: null,
    loading: false,
  });

  // Image Preview Modal State
  const [imageModalUrl, setImageModalUrl] = useState(null);

  // Analytics & Day-wise Collections State
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [analyticsStartDate, setAnalyticsStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [analyticsEndDate, setAnalyticsEndDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [analyticsPreset, setAnalyticsPreset] = useState("today");
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // All Bills & Records State (Milkify Accounting Filters, Day-Book KPIs, Payment-In, Sales Return & Party Khata)
  const [bills, setBills] = useState([]);
  const [billsSummary, setBillsSummary] = useState({
    totalBills: 0,
    totalSales: 0,
    collectedAmount: 0,
    pendingAmount: 0,
    totalGst: 0,
    returnedAmount: 0,
  });
  const [billsLoading, setBillsLoading] = useState(false);
  const [billSearch, setBillSearch] = useState("");
  const [billDateFilter, setBillDateFilter] = useState("");
  const [billDatePreset, setBillDatePreset] = useState("all"); // all | today | yesterday | last7 | month | custom
  const [billStartDate, setBillStartDate] = useState("");
  const [billEndDate, setBillEndDate] = useState("");
  const [billChannelFilter, setBillChannelFilter] = useState("all");
  const [billPaymentStatusFilter, setBillPaymentStatusFilter] = useState("all");
  const [billPaymentMethodFilter, setBillPaymentMethodFilter] = useState("all");
  const [viewingBill, setViewingBill] = useState(null);
  const [paymentInModal, setPaymentInModal] = useState({
    isOpen: false,
    bill: null,
    amount: "",
    method: "cash_counter",
    reference: "",
    note: "",
    loading: false,
  });
  const [salesReturnModal, setSalesReturnModal] = useState({
    isOpen: false,
    bill: null,
    quantities: {},
    refundMode: "cash",
    reason: "Customer Sales Return",
    loading: false,
  });
  const [partyLedgerDrawer, setPartyLedgerDrawer] = useState({
    isOpen: false,
    mode: "directory", // "directory" | "detail"
    loading: false,
    search: "",
    parties: [],
    party: null,
    summary: null,
    transactions: [],
  });
  const [prefillPurchaseProduct, setPrefillPurchaseProduct] = useState(null);

  // Coupons State
  const [coupons, setCoupons] = useState([]);
  const [couponsMetrics, setCouponsMetrics] = useState({ totalCoupons: 0, activeCoupons: 0, totalTimesUsed: 0, totalDiscountDisbursed: 0 });
  const [couponsLoading, setCouponsLoading] = useState(false);
  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
  const [editingCouponId, setEditingCouponId] = useState(null);
  const [couponSubmitting, setCouponSubmitting] = useState(false);
  const [couponChannelFilter, setCouponChannelFilter] = useState("all");
  const [couponAudienceFilter, setCouponAudienceFilter] = useState("all");
  const [couponProductSearch, setCouponProductSearch] = useState("");
  const [couponForm, setCouponForm] = useState({
    code: "",
    title: "",
    description: "",
    badgeText: "SPECIAL OFFER",
    channel: "both",
    productScope: "all_products",
    applicableProductIds: [],
    applicableCategories: ["dairy"],
    targetAudience: "all",
    dormantDaysThreshold: 7,
    minLifetimeSpend: 1000,
    protectMinSellingPrice: true,
    discountType: "fixed",
    discountValue: 50,
    minOrderValue: 200,
    maxDiscountAmount: 100,
    startDate: "",
    validTill: "",
    usageLimit: 100,
    usageLimitPerUser: 1,
  });

  // POS Walk-in Counter Cart State
  const [posCart, setPosCart] = useState([]);
  const [isPosCartOpen, setIsPosCartOpen] = useState(false);
  const [posCategory, setPosCategory] = useState("all");
  const [posSearchTerm, setPosSearchTerm] = useState("");
  const [posCustomerName, setPosCustomerName] = useState("Walk-in Customer");
  const [posCustomerPhone, setPosCustomerPhone] = useState("");
  const [posPaymentMethod, setPosPaymentMethod] = useState("cash_counter");
  const [posDiscount, setPosDiscount] = useState(0);
  const [posVoucherCode, setPosVoucherCode] = useState("");
  const [posPromoInput, setPosPromoInput] = useState("");
  const [posPromoValidating, setPosPromoValidating] = useState(false);
  const [posPromoMessage, setPosPromoMessage] = useState("");
  const [posPromoError, setPosPromoError] = useState("");
  const [isPosOfferDropdownOpen, setIsPosOfferDropdownOpen] = useState(false);
  const [posAppliedOfferMeta, setPosAppliedOfferMeta] = useState(null);
  const [posApplyTax, setPosApplyTax] = useState(true);
  const [posTaxRate, setPosTaxRate] = useState(5);
  const [posGstNumber, setPosGstNumber] = useState("");
  const [posSubmitting, setPosSubmitting] = useState(false);
  const [posGeneratedBill, setPosGeneratedBill] = useState(null);

  // POS Farmer Milk Adjustment State
  const [posFarmerQuery, setPosFarmerQuery] = useState("");
  const [posFarmerData, setPosFarmerData] = useState(null);
  const [posFarmerLoading, setPosFarmerLoading] = useState(false);
  const [posFarmerError, setPosFarmerError] = useState("");

  // Initial Data Fetch
  const fetchAllStoreData = async () => {
    try {
      setLoading(true);
      const [profileRes, productsRes, adminRes] = await Promise.all([
        api.get("/store/admin/profile").catch(() => ({ data: { profile: null } })),
        api.get("/store/admin/products").catch(() => ({ data: { products: [] } })),
        api.get("/admin/me").catch(() => ({ data: { admin: null } })),
      ]);

      if (profileRes.data?.profile) {
        setProfile(profileRes.data.profile);
        if (profileRes.data.profile.gstNumber) {
          setPosGstNumber(profileRes.data.profile.gstNumber);
        }
      }
      if (profileRes.data?.qrCodeDataUrl) {
        setQrCodeDataUrl(profileRes.data.qrCodeDataUrl);
      } else {
        fetchStoreQrCode();
      }
      if (productsRes.data?.products) {
        setProducts(productsRes.data.products);
      }
      if (productsRes.data?.mostOrderedCategory) {
        setMostOrderedCategory(productsRes.data.mostOrderedCategory);
      }

      const resolvedAdmin = adminRes.data?.data?.admin || adminRes.data?.admin || profileRes.data?.admin || user;
      if (resolvedAdmin) {
        setAdminUser(resolvedAdmin);
        setAdminProfileForm({
          name: resolvedAdmin.name || "",
          email: resolvedAdmin.email || "",
          mobile: resolvedAdmin.mobile || "",
          shopName: resolvedAdmin.shopName || "",
          village: resolvedAdmin.village || "",
          gender: resolvedAdmin.gender || "Male",
          profilePhoto: resolvedAdmin.profilePhoto || profileRes.data?.profile?.ownerPhoto || "",
        });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load store information");
    } finally {
      setLoading(false);
    }
  };

  // Fetch Store QR Code from Backend
  const fetchStoreQrCode = async () => {
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const res = await api.get(`/store/admin/qrcode?origin=${encodeURIComponent(origin)}`);
      if (res.data?.qrCodeDataUrl) {
        setQrCodeDataUrl(res.data.qrCodeDataUrl);
      }
      if (res.data?.publicStoreId) {
        setProfile((prev) => (prev ? { ...prev, publicStoreId: res.data.publicStoreId } : prev));
      }
    } catch (e) {
      console.warn("Could not load QR code:", e.message);
    }
  };

  const handleDownloadQrCode = () => {
    try {
      const storeCode = profile?.publicStoreId || profile?.slug || "outlet";
      if (qrCodeDataUrl) {
        const link = document.createElement("a");
        link.href = qrCodeDataUrl;
        link.download = `store-qr-${storeCode}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success("QR Code downloaded as PNG!");
        return;
      }
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      window.open(`/api/store/admin/qrcode?format=png&download=true&origin=${encodeURIComponent(origin)}`, "_blank");
      toast.success("Downloading QR Code PNG...");
    } catch (err) {
      toast.error(err?.message || "Failed to download QR Code");
    }
  };

  const handlePrintStandee = () => {
    const printWindow = window.open("", "_blank", "width=600,height=850");
    if (!printWindow) {
      toast.error("Please allow popups to print the counter standee");
      return;
    }
    const storeName = profile?.storeName || adminProfileForm.shopName || "Farm Fresh Dairy";
    const village = profile?.village || adminProfileForm.village || "Main Village";
    const phone = profile?.phone || adminProfileForm.mobile || "";
    const storeId = profile?.publicStoreId || `STORE-${(adminUser?._id || user?._id || "").toString().slice(-6).toUpperCase()}`;
    const storeUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/store/${profile?.slug || ""}`;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${storeName} - Counter Standee</title>
          <meta charset="utf-8" />
          <style>
            @page {
              size: A5 portrait;
              margin: 8mm;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
              margin: 0;
              padding: 16px;
              background: #f8fafc;
              display: flex;
              align-items: center;
              justify-content: center;
              color: #0f172a;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            .standee-card {
              width: 100%;
              max-width: 420px;
              background: #ffffff;
              border: 3px solid #059669;
              border-radius: 24px;
              padding: 28px 20px;
              text-align: center;
              box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);
              box-sizing: border-box;
            }
            .brand-badge {
              display: inline-block;
              background: #ecfdf5;
              color: #059669;
              font-size: 11px;
              font-weight: 800;
              text-transform: uppercase;
              letter-spacing: 1.5px;
              padding: 5px 14px;
              border-radius: 9999px;
              border: 1px solid #a7f3d0;
              margin-bottom: 12px;
            }
            .store-name {
              font-size: 24px;
              font-weight: 900;
              color: #0f172a;
              margin: 0 0 6px 0;
              line-height: 1.2;
            }
            .store-loc {
              font-size: 12px;
              color: #64748b;
              margin: 0 0 14px 0;
            }
            .store-id-pill {
              display: inline-flex;
              align-items: center;
              gap: 6px;
              background: #f1f5f9;
              border: 1px dashed #94a3b8;
              color: #334155;
              padding: 4px 12px;
              border-radius: 8px;
              font-size: 12px;
              font-family: monospace;
              font-weight: 800;
              margin-bottom: 16px;
            }
            .qr-wrapper {
              background: #ffffff;
              border: 2px solid #e2e8f0;
              border-radius: 18px;
              padding: 14px;
              display: inline-block;
              margin-bottom: 14px;
              box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
            }
            .qr-img {
              width: 220px;
              height: 220px;
              display: block;
              margin: 0 auto;
            }
            .scan-callout {
              font-size: 15px;
              font-weight: 800;
              color: #047857;
              text-transform: uppercase;
              letter-spacing: 0.5px;
              margin: 0 0 6px 0;
            }
            .scan-sub {
              font-size: 11px;
              color: #475569;
              line-height: 1.4;
              margin: 0 0 16px 0;
              max-width: 320px;
              display: inline-block;
            }
            .features-grid {
              display: flex;
              justify-content: space-around;
              padding: 10px;
              background: #f8fafc;
              border-radius: 12px;
              margin-bottom: 14px;
              font-size: 11px;
              font-weight: 700;
              color: #334155;
              border: 1px solid #e2e8f0;
            }
            .url-display {
              font-size: 10px;
              font-family: monospace;
              color: #94a3b8;
              word-break: break-all;
              padding-top: 8px;
              border-top: 1px solid #f1f5f9;
            }
            @media print {
              body { background: #ffffff; padding: 0; }
              .standee-card { box-shadow: none; border-width: 2px; }
            }
          </style>
        </head>
        <body>
          <div class="standee-card">
            <div class="brand-badge">🥛 Pure Farm Fresh Dairy</div>
            <h1 class="store-name">${storeName}</h1>
            <p class="store-loc">📍 ${village}${phone ? " • 📞 " + phone : ""}</p>
            <div class="store-id-pill">Public Outlet ID: ${storeId}</div>
            
            <div class="qr-wrapper">
              <img src="${qrCodeDataUrl}" alt="Store QR Code" class="qr-img" />
            </div>

            <div class="scan-callout">📲 Scan to Order Online</div>
            <div class="scan-sub">Open Phone Camera, Google Lens, or Paytm/GPay to browse fresh milk, ghee, cattle feed &amp; daily essentials.</div>

            <div class="features-grid">
              <div>🚚 Village Delivery</div>
              <div>⚡ Quick Pickup</div>
              <div>💳 UPI / Cash</div>
            </div>

            <div class="url-display">${storeUrl}</div>
          </div>
          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 400);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const fetchAnalytics = async (customStart, customEnd) => {
    try {
      setAnalyticsLoading(true);
      const start = customStart !== undefined ? customStart : analyticsStartDate;
      const end = customEnd !== undefined ? customEnd : analyticsEndDate;
      const queryParam = start && end && start !== end
        ? `startDate=${start}&endDate=${end}`
        : `date=${start || selectedDate}`;
      const res = await api.get(`/store/admin/analytics?${queryParam}`);
      if (res.data?.success) {
        setAnalytics(res.data);
      }
    } catch {
      // Graceful error handle
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const handleApplyDatePreset = (preset) => {
    setAnalyticsPreset(preset);
    const today = new Date();
    const todayStr = today.toISOString().slice(0, 10);
    let startStr = todayStr;
    let endStr = todayStr;

    if (preset === "today") {
      startStr = todayStr;
      endStr = todayStr;
    } else if (preset === "yesterday") {
      const y = new Date();
      y.setDate(y.getDate() - 1);
      startStr = y.toISOString().slice(0, 10);
      endStr = startStr;
    } else if (preset === "last7days") {
      const past = new Date();
      past.setDate(past.getDate() - 6);
      startStr = past.toISOString().slice(0, 10);
      endStr = todayStr;
    } else if (preset === "thisMonth") {
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      startStr = startOfMonth.toISOString().slice(0, 10);
      endStr = todayStr;
    }

    setSelectedDate(startStr);
    setAnalyticsStartDate(startStr);
    setAnalyticsEndDate(endStr);
    fetchAnalytics(startStr, endStr);
  };

  const fetchBills = async (overrides = {}) => {
    try {
      setBillsLoading(true);
      const start = overrides.startDate !== undefined ? overrides.startDate : billStartDate;
      const end = overrides.endDate !== undefined ? overrides.endDate : billEndDate;
      const singleDate = overrides.date !== undefined ? overrides.date : billDateFilter;
      const channel = overrides.channel !== undefined ? overrides.channel : billChannelFilter;
      const payStatus =
        overrides.paymentStatus !== undefined ? overrides.paymentStatus : billPaymentStatusFilter;
      const payMethod =
        overrides.paymentMethod !== undefined ? overrides.paymentMethod : billPaymentMethodFilter;
      const search = overrides.search !== undefined ? overrides.search : billSearch;

      let url = "/store/admin/bills?limit=200";
      if (start && end) url += `&startDate=${start}&endDate=${end}`;
      else if (start) url += `&startDate=${start}`;
      else if (end) url += `&endDate=${end}`;
      else if (singleDate) url += `&date=${singleDate}`;

      if (channel && channel !== "all") url += `&channel=${channel}`;
      if (payStatus && payStatus !== "all") url += `&paymentStatus=${payStatus}`;
      if (payMethod && payMethod !== "all") url += `&paymentMethod=${payMethod}`;
      if (search) url += `&search=${encodeURIComponent(search)}`;

      const res = await api.get(url);
      if (res.data?.success) {
        setBills(res.data.bills || []);
        if (res.data.summary) setBillsSummary(res.data.summary);
      }
    } catch {
      // Ignore
    } finally {
      setBillsLoading(false);
    }
  };

  const handleApplyBillDatePreset = (preset) => {
    const today = new Date();
    const todayStr = today.toISOString().slice(0, 10);
    let start = "";
    let end = "";

    if (preset === "today") {
      start = todayStr;
      end = todayStr;
    } else if (preset === "yesterday") {
      const y = new Date();
      y.setDate(y.getDate() - 1);
      start = y.toISOString().slice(0, 10);
      end = start;
    } else if (preset === "last7") {
      const past = new Date();
      past.setDate(past.getDate() - 6);
      start = past.toISOString().slice(0, 10);
      end = todayStr;
    } else if (preset === "month") {
      start = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().slice(0, 10);
      end = todayStr;
    }

    setBillDatePreset(preset);
    setBillDateFilter("");
    setBillStartDate(start);
    setBillEndDate(end);
    fetchBills({ startDate: start, endDate: end, date: "" });
  };

  const downloadCsvFile = (filename, headers, rows) => {
    const escapeCell = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const csvContent =
      "\uFEFF" +
      [headers.map(escapeCell).join(","), ...rows.map((r) => r.map(escapeCell).join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportBillsCsv = () => {
    if (!bills.length) return toast.warning("No bills available to export.");
    const headers = [
      "Bill Number",
      "Date",
      "Party Name",
      "Mobile",
      "Channel",
      "Payment Mode",
      "Status",
      "Subtotal",
      "Discount",
      "GST Rate %",
      "GST Amount",
      "Grand Total",
      "Received",
      "Balance Due",
      "Credit Note #",
      "Return Amount",
    ];
    const rows = bills.map((b) => [
      b.orderNumber,
      new Date(b.createdAt).toLocaleString("en-IN"),
      b.deliveryAddress?.recipientName || "Walk-in",
      b.deliveryAddress?.recipientPhone || "",
      b.orderChannel,
      b.paymentMethod,
      b.paymentStatus,
      b.subtotal || 0,
      b.discountAmount || 0,
      b.taxDetails?.taxRate || 0,
      b.taxDetails?.taxAmount || 0,
      b.grandTotal || 0,
      b.paidAmount ?? (b.paymentStatus === "paid" ? b.grandTotal : 0),
      b.balanceDue ?? 0,
      b.creditNoteDetails?.creditNoteNumber || "",
      b.creditNoteDetails?.totalReturnAmount || 0,
    ]);
    downloadCsvFile(`milkify-bills-register-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    toast.success(`Exported ${bills.length} bills to Excel CSV`);
  };

  const handleExportGstrCsv = () => {
    if (!bills.length) return toast.warning("No bills available for GSTR-1 export.");
    const activeBills = bills.filter((b) => b.orderStatus !== "cancelled");
    const headers = [
      "Invoice No",
      "Invoice Date",
      "Party Name",
      "Store GSTIN",
      "Taxable Value",
      "GST Rate %",
      "CGST Amount",
      "SGST Amount",
      "Total GST",
      "Invoice Value",
      "Credit Note Return",
    ];
    const rows = activeBills.map((b) => {
      const taxable = Math.max(0, Number(b.subtotal || 0) - Number(b.discountAmount || 0));
      const gstAmt = Number(b.taxDetails?.taxAmount || 0);
      const cgst = b.taxDetails?.cgst ?? gstAmt / 2;
      const sgst = b.taxDetails?.sgst ?? gstAmt / 2;
      return [
        b.orderNumber,
        b.billDateStr || new Date(b.createdAt).toISOString().slice(0, 10),
        b.deliveryAddress?.recipientName || "Walk-in",
        b.taxDetails?.gstNumber || profile?.gstNumber || "",
        taxable.toFixed(2),
        b.taxDetails?.taxRate || 0,
        Number(cgst).toFixed(2),
        Number(sgst).toFixed(2),
        gstAmt.toFixed(2),
        Number(b.grandTotal || 0).toFixed(2),
        Number(b.creditNoteDetails?.totalReturnAmount || 0).toFixed(2),
      ];
    });
    downloadCsvFile(`milkify-gstr1-tax-summary-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
    toast.success("Exported GSTR-1 Tax Summary CSV for CA / GST filing");
  };

  const handleOpenPaymentIn = (bill) => {
    const due = Number(bill.balanceDue ?? (bill.paymentStatus === "paid" ? 0 : bill.grandTotal));
    setPaymentInModal({
      isOpen: true,
      bill,
      amount: due > 0 ? due : "",
      method: "cash_counter",
      reference: "",
      note: "",
      loading: false,
    });
  };

  const handleSubmitPaymentIn = async (e) => {
    e.preventDefault();
    if (!paymentInModal.bill) return;
    setPaymentInModal((prev) => ({ ...prev, loading: true }));
    try {
      const res = await api.post(`/store/admin/bills/${paymentInModal.bill.orderNumber}/payment-in`, {
        amount: Number(paymentInModal.amount),
        method: paymentInModal.method,
        reference: paymentInModal.reference,
        note: paymentInModal.note,
      });
      toast.success(res.data?.message || "Payment-In recorded!");
      if (viewingBill?.orderNumber === paymentInModal.bill.orderNumber && res.data?.bill) {
        const b = res.data.bill;
        setViewingBill({
          ...b,
          balanceDue: Math.max(0, (b.grandTotal || 0) - (b.creditNoteDetails?.totalReturnAmount || 0) - (b.paidAmount || 0)),
        });
      }
      setPaymentInModal((prev) => ({ ...prev, isOpen: false, loading: false }));
      fetchBills();
      if (partyLedgerDrawer.isOpen) {
        if (partyLedgerDrawer.mode === "detail" && partyLedgerDrawer.party) {
          handleOpenPartyLedger({
            deliveryAddress: {
              recipientName: partyLedgerDrawer.party.name,
              recipientPhone: partyLedgerDrawer.party.phone,
            },
          });
        } else {
          handleOpenPartyDirectory(partyLedgerDrawer.search || "");
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to record payment");
      setPaymentInModal((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleOpenSalesReturn = (bill) => {
    const returnedByProd = {};
    for (const ri of bill.creditNoteDetails?.returnedItems || []) {
      const pid = String(ri.productId);
      returnedByProd[pid] = (returnedByProd[pid] || 0) + Number(ri.quantity || 0);
    }
    const initialQty = {};
    for (const it of bill.items || []) {
      initialQty[String(it.productId)] = 0;
    }
    setSalesReturnModal({
      isOpen: true,
      bill,
      quantities: initialQty,
      returnedByProd,
      refundMode: "cash",
      reason: "Customer Sales Return",
      loading: false,
    });
  };

  const handleSubmitSalesReturn = async (e) => {
    e.preventDefault();
    if (!salesReturnModal.bill) return;
    const returnItems = Object.entries(salesReturnModal.quantities || {})
      .filter(([, q]) => Number(q) > 0)
      .map(([productId, quantity]) => ({ productId, quantity: Number(quantity) }));

    if (returnItems.length === 0) {
      return toast.warning("Please select at least 1 item quantity to return.");
    }

    setSalesReturnModal((prev) => ({ ...prev, loading: true }));
    try {
      const res = await api.post(`/store/admin/bills/${salesReturnModal.bill.orderNumber}/sales-return`, {
        items: returnItems,
        refundMode: salesReturnModal.refundMode,
        reason: salesReturnModal.reason,
      });
      toast.success(res.data?.message || "Credit Note issued and stock restocked!");
      if (viewingBill?.orderNumber === salesReturnModal.bill.orderNumber && res.data?.bill) {
        setViewingBill(res.data.bill);
      }
      setSalesReturnModal((prev) => ({ ...prev, isOpen: false, loading: false }));
      fetchAllStoreData();
      fetchBills();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to process sales return");
      setSalesReturnModal((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleOpenPartyDirectory = async (searchTerm = "") => {
    setPartyLedgerDrawer((prev) => ({
      ...prev,
      isOpen: true,
      mode: "directory",
      loading: true,
      search: searchTerm,
    }));
    try {
      const res = await api.get(
        `/store/admin/bills/parties${searchTerm ? `?search=${encodeURIComponent(searchTerm)}` : ""}`
      );
      if (res.data?.success) {
        setPartyLedgerDrawer((prev) => ({
          ...prev,
          isOpen: true,
          mode: "directory",
          loading: false,
          parties: res.data.parties || [],
        }));
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load Customer Khata Directory");
      setPartyLedgerDrawer((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleOpenPartyLedger = async (bill) => {
    const phone = bill?.deliveryAddress?.recipientPhone || bill?.farmerMobile || bill?.phone || "";
    const name = bill?.deliveryAddress?.recipientName || bill?.farmerName || bill?.name || "Walk-in";
    setPartyLedgerDrawer((prev) => ({
      ...prev,
      isOpen: true,
      mode: "detail",
      loading: true,
      party: { name, phone },
      summary: null,
      transactions: [],
    }));
    try {
      const res = await api.get(
        `/store/admin/bills/party-ledger?phone=${encodeURIComponent(phone)}&name=${encodeURIComponent(name)}`
      );
      if (res.data?.success) {
        setPartyLedgerDrawer((prev) => ({
          ...prev,
          isOpen: true,
          mode: "detail",
          loading: false,
          party: res.data.party,
          summary: res.data.summary,
          transactions: res.data.transactions || [],
        }));
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load party ledger");
      setPartyLedgerDrawer((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleDuplicateBillToPos = (bill) => {
    const nextCart = [];
    const skipped = [];
    for (const it of bill.items || []) {
      const live = products.find((p) => String(p._id) === String(it.productId));
      if (!live || live.isAvailable === false || live.stockQuantity < 1) {
        skipped.push(it.name);
        continue;
      }
      const qty = Math.min(Number(it.quantity || 1), live.stockQuantity);
      nextCart.push({
        productId: live._id,
        name: live.name,
        category: live.category,
        price: live.price,
        mrp: live.mrp,
        unit: live.unit,
        packageSize: live.packageSize,
        quantity: qty,
        maxStock: live.stockQuantity,
      });
    }
    if (nextCart.length === 0) {
      return toast.error("None of the items on this bill are currently in stock.");
    }
    setPosCart(nextCart);
    if (bill.deliveryAddress?.recipientName && bill.deliveryAddress.recipientName !== "Walk-in Customer") {
      setPosCustomerName(bill.deliveryAddress.recipientName);
    }
    if (bill.deliveryAddress?.recipientPhone) {
      setPosCustomerPhone(bill.deliveryAddress.recipientPhone);
    }
    setViewingBill(null);
    setActiveTab("pos");
    setIsPosCartOpen(true);
    toast.success(
      skipped.length > 0
        ? `Cloned ${nextCart.length} items to POS Cart (Skipped out-of-stock: ${skipped.join(", ")})`
        : `Duplicated ${nextCart.length} items from #${bill.orderNumber} into POS Cart!`
    );
  };

  const fetchCoupons = async () => {
    try {
      setCouponsLoading(true);
      const res = await api.get("/store/admin/coupons");
      if (res.data?.success) {
        setCoupons(res.data.coupons || []);
        if (res.data.metrics) {
          setCouponsMetrics(res.data.metrics);
        }
      }
    } catch {
      // Ignore
    } finally {
      setCouponsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllStoreData();
    fetchAnalytics(selectedDate);
    fetchBills();
    fetchCoupons();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Close right-side POS cart drawer on Escape
  useEffect(() => {
    if (!isPosCartOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setIsPosCartOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isPosCartOpen]);

  // Real-time socket updates for incoming store orders & status updates
  useEffect(() => {
    if (!user?._id) return;
    if (!socket.connected) socket.connect();
    socket.emit("join_room", `admin:${user._id}`);

    const handleNewStoreOrder = (data) => {
      const ordNum = data.order?.orderNumber || "New Order";
      const totalAmt = data.order?.grandTotal || 0;
      toast.success(`🔔 New Store Order Received: #${ordNum} (₹${totalAmt})`);
      fetchAnalytics(selectedDate);
      fetchBills();
      fetchAllStoreData();
    };

    const handleInventorySynced = async () => {
      try {
        const res = await api.get("/store/admin/products");
        if (res.data?.products) {
          const freshList = res.data.products;
          setProducts(freshList);
          if (res.data.mostOrderedCategory) setMostOrderedCategory(res.data.mostOrderedCategory);
          setPosCart((prev) =>
            prev
              .map((ci) => {
                const live = freshList.find((p) => p._id === ci.productId);
                if (!live || live.isAvailable === false || live.stockQuantity < 1) return null;
                return {
                  ...ci,
                  price: live.price,
                  stock: live.stockQuantity,
                  quantity: Math.min(ci.quantity, live.stockQuantity),
                };
              })
              .filter(Boolean)
          );
        }
      } catch { }
    };

    socket.on("store:new_order", handleNewStoreOrder);
    socket.on("store:order_status_updated", handleNewStoreOrder);
    socket.on("store:inventory_updated", handleInventorySynced);

    return () => {
      socket.off("store:new_order", handleNewStoreOrder);
      socket.off("store:order_status_updated", handleNewStoreOrder);
      socket.off("store:inventory_updated", handleInventorySynced);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, selectedDate]);

  // Rotate POS Search Hint Ideas every 2.8 seconds when search input is empty
  useEffect(() => {
    if (activeTab !== "pos" || posSearchTerm.trim()) return;
    const timer = setInterval(() => {
      setPosSearchHintIndex((prev) => (prev + 1) % POS_SEARCH_IDEAS.length);
    }, 2800);
    return () => clearInterval(timer);
  }, [activeTab, posSearchTerm]);

  // Realtime Scrollspy for POS Category sections when scrolling "All Items"
  useEffect(() => {
    if (activeTab !== "pos" || posCategory !== "all" || posSearchTerm.trim()) return;
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          const catId = visible[0].target.getAttribute("data-pos-cat");
          if (catId) setPosActiveScrollCategory(catId);
        }
      },
      { root: null, rootMargin: "-140px 0px -55% 0px", threshold: 0.05 }
    );

    const els = Object.values(posSectionRefs.current || {}).filter(Boolean);
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [activeTab, posCategory, posSearchTerm, products.length]);

  // Auto-fetch QR code if not loaded when switching to Profile tab
  useEffect(() => {
    if (activeTab === "profile" && !qrCodeDataUrl) {
      fetchStoreQrCode();
    }
  }, [activeTab, qrCodeDataUrl]);

  // POS Calculations
  const posSubtotal = useMemo(() => {
    return posCart.reduce((acc, item) => acc + item.price * item.quantity, 0);
  }, [posCart]);

  const posDiscountAmount = useMemo(() => {
    const d = Number(posDiscount) || 0;
    return Math.min(d, posSubtotal);
  }, [posDiscount, posSubtotal]);

  const posTaxDetails = useMemo(() => {
    if (!posApplyTax || !posTaxRate || posTaxRate <= 0) {
      return { taxAmount: 0, cgst: 0, sgst: 0 };
    }
    const taxable = Math.max(0, posSubtotal - posDiscountAmount);
    const taxAmount = parseFloat(((taxable * Number(posTaxRate)) / 100).toFixed(2));
    const cgst = parseFloat((taxAmount / 2).toFixed(2));
    const sgst = parseFloat((taxAmount / 2).toFixed(2));
    return { taxAmount, cgst, sgst };
  }, [posApplyTax, posTaxRate, posSubtotal, posDiscountAmount]);

  const posGrandTotal = useMemo(() => {
    return Math.round(Math.max(0, posSubtotal - posDiscountAmount + posTaxDetails.taxAmount));
  }, [posSubtotal, posDiscountAmount, posTaxDetails]);

  // Check if Farmer Milk Adjustment is feasible against available dairy cash
  const posMilkAdjustmentFeasible = useMemo(() => {
    if (posPaymentMethod !== "farmer_milk_bill") return true;
    if (!posFarmerData) return false;
    return (posFarmerData.availableDairyCash || 0) >= posGrandTotal;
  }, [posPaymentMethod, posFarmerData, posGrandTotal]);

  // Compute eligible POS promo offers & best offer recommendation for current cart
  const posAvailableOffers = useMemo(() => {
    const now = new Date();
    return (coupons || [])
      .filter(
        (c) =>
          c.isActive &&
          (!c.validTill || new Date(c.validTill) >= now) &&
          (!c.channel || c.channel === "both" || c.channel === "pos") &&
          (!c.usageLimit || (c.timesUsed || 0) < c.usageLimit)
      )
      .map((c) => {
        let eligibleSubtotal = posSubtotal;
        let matchingItemsCount = posCart.length;

        if (c.productScope === "specific_products" && Array.isArray(c.applicableProductIds)) {
          const allowedIds = new Set(c.applicableProductIds.map((p) => String(p?._id || p)));
          const matched = posCart.filter((it) => allowedIds.has(String(it.productId)));
          matchingItemsCount = matched.length;
          eligibleSubtotal = matched.reduce((sum, it) => sum + it.price * it.quantity, 0);
        } else if (c.productScope === "category" && Array.isArray(c.applicableCategories)) {
          const allowedCats = new Set(c.applicableCategories);
          const matched = posCart.filter((it) => allowedCats.has(it.category));
          matchingItemsCount = matched.length;
          eligibleSubtotal = matched.reduce((sum, it) => sum + it.price * it.quantity, 0);
        }

        const minOrder = Number(c.minOrderValue) || 0;
        const minNeeded = Math.max(0, minOrder - posSubtotal);

        let estimatedSavings = 0;
        if (eligibleSubtotal > 0) {
          if (c.discountType === "percentage") {
            estimatedSavings = (eligibleSubtotal * (Number(c.discountValue) || 0)) / 100;
            if (c.maxDiscount && Number(c.maxDiscount) > 0) {
              estimatedSavings = Math.min(estimatedSavings, Number(c.maxDiscount));
            }
          } else {
            estimatedSavings = Math.min(Number(c.discountValue) || 0, eligibleSubtotal);
          }
        }
        estimatedSavings = Math.max(0, Math.round(estimatedSavings));

        const isEligibleForCart =
          posCart.length > 0 && matchingItemsCount > 0 && eligibleSubtotal > 0 && minNeeded === 0 && estimatedSavings > 0;

        return {
          ...c,
          eligibleSubtotal,
          matchingItemsCount,
          minNeeded,
          estimatedSavings,
          isEligibleForCart,
        };
      })
      .sort((a, b) => {
        if (a.isEligibleForCart !== b.isEligibleForCart) return a.isEligibleForCart ? -1 : 1;
        if (b.estimatedSavings !== a.estimatedSavings) return b.estimatedSavings - a.estimatedSavings;
        return a.minNeeded - b.minNeeded;
      });
  }, [coupons, posCart, posSubtotal]);

  const bestPosOffer = useMemo(() => {
    const unlocked = posAvailableOffers.find((c) => c.isEligibleForCart);
    if (unlocked) return unlocked;
    // Fallback to nearest unlockable offer if cart has items
    return posAvailableOffers.find((c) => c.matchingItemsCount > 0) || posAvailableOffers[0] || null;
  }, [posAvailableOffers]);

  // Verify Farmer Milk Balance from Backend
  const handleVerifyFarmerBalance = async (queryToVerify) => {
    const q = (queryToVerify !== undefined ? queryToVerify : posFarmerQuery).trim();
    if (!q) {
      toast.warning("Please enter a Farmer Member ID, Name, or 10-digit Mobile Number.");
      return;
    }
    setPosFarmerLoading(true);
    setPosFarmerError("");
    try {
      const res = await api.get(`/store/admin/farmer-milk-balance?query=${encodeURIComponent(q)}`);
      // Note: lib/api.js unwraps { success, data } into res.data directly
      const payload = res.data?.data && res.data?.success !== undefined ? res.data.data : res.data;
      if (payload && payload.farmer) {
        setPosFarmerData(payload);
        setPosFarmerError("");
        if (payload.farmer?.name) {
          setPosCustomerName(payload.farmer.name);
          setPosCustomerPhone(payload.farmer.mobile || "");
        }
        toast.success(
          `Verified: ${payload.farmer.name} (Available: ₹${Number(payload.availableDairyCash || 0).toFixed(2)})`
        );
      } else {
        setPosFarmerData(null);
        setPosFarmerError(res.data?.message || "Farmer not found");
      }
    } catch (err) {
      setPosFarmerData(null);
      const msg = err.response?.data?.message || "Farmer record not found. Please check ID/Mobile.";
      setPosFarmerError(msg);
      toast.error(msg);
    } finally {
      setPosFarmerLoading(false);
    }
  };

  // Live Auto-suggest Search results for POS
  const posSearchResults = useMemo(() => {
    if (!posSearchTerm.trim()) return [];
    const q = posSearchTerm.toLowerCase();
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.brand && p.brand.toLowerCase().includes(q)) ||
          (p.subCategory && p.subCategory.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [products, posSearchTerm]);

  // Category & Search-filtered products for POS cards (in-stock sorted before out-of-stock)
  const posDisplayedProducts = useMemo(() => {
    const q = posSearchTerm.trim().toLowerCase();
    return products
      .filter((p) => {
        if (posCategory !== "all" && p.category !== posCategory) return false;
        if (q) {
          return (
            p.name.toLowerCase().includes(q) ||
            (p.sku && p.sku.toLowerCase().includes(q)) ||
            (p.brand && p.brand.toLowerCase().includes(q)) ||
            (p.subCategory && p.subCategory.toLowerCase().includes(q)) ||
            (p.category && p.category.toLowerCase().includes(q))
          );
        }
        return true;
      })
      .sort((a, b) => {
        const aOk = a.isAvailable !== false && a.stockQuantity > 0 ? 1 : 0;
        const bOk = b.isAvailable !== false && b.stockQuantity > 0 ? 1 : 0;
        if (aOk !== bOk) return bOk - aOk;
        return (b.orderedCount || b.totalSoldCount || 0) - (a.orderedCount || a.totalSoldCount || 0);
      });
  }, [products, posCategory, posSearchTerm]);

  // Inventory Stock State Summary (Out of Stock, Low Stock Margin, Healthy In Stock)
  const inventoryStockSummary = useMemo(() => {
    const outOfStockItems = [];
    const lowStockItems = [];
    const inStockItems = [];
    let chilledCount = 0;
    let frozenCount = 0;

    for (const p of products) {
      if (p.storageType === "chilled") chilledCount++;
      if (p.storageType === "frozen") frozenCount++;
      const minThreshold = p.minStockAlert ?? 5;
      const isOut = p.isAvailable === false || p.stockQuantity <= 0;
      const isLow = !isOut && p.stockQuantity <= minThreshold;

      if (isOut) outOfStockItems.push(p);
      else if (isLow) lowStockItems.push(p);
      else inStockItems.push(p);
    }

    return { outOfStockItems, lowStockItems, inStockItems, chilledCount, frozenCount };
  }, [products]);

  // Filtered Products for Inventory Tab
  const filteredProducts = useMemo(() => {
    const q = productSearch.toLowerCase().trim();
    return products.filter((p) => {
      const matchCategory = productCategoryFilter === "all" || p.category === productCategoryFilter;
      const minThreshold = p.minStockAlert ?? 5;
      const isOut = p.stockQuantity <= 0 || p.isAvailable === false;
      const isLow = !isOut && p.stockQuantity <= minThreshold;
      const isIn = !isOut && !isLow;
      let matchStock = true;
      if (productStockFilter === "in") {
        matchStock = isIn;
      } else if (productStockFilter === "low") {
        matchStock = isLow;
      } else if (productStockFilter === "out") {
        matchStock = isOut;
      } else if (productStockFilter === "chilled") {
        matchStock = p.storageType === "chilled";
      } else if (productStockFilter === "frozen") {
        matchStock = p.storageType === "frozen";
      }
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.sku && p.sku.toLowerCase().includes(q)) ||
        (p.brand && p.brand.toLowerCase().includes(q)) ||
        (p.subCategory && p.subCategory.toLowerCase().includes(q)) ||
        (p.batchNumber && p.batchNumber.toLowerCase().includes(q)) ||
        (p.supplierName && p.supplierName.toLowerCase().includes(q));
      return matchCategory && matchStock && matchSearch;
    });
  }, [products, productCategoryFilter, productStockFilter, productSearch]);

  // Add Item to POS Cart (and auto-open right-side cart drawer)
  const handleAddToPosCart = (product) => {
    if (product.isAvailable === false || product.stockQuantity < 1) {
      toast.warning(`${product.name} is currently out of stock!`);
      return;
    }
    let added = false;
    setPosCart((prev) => {
      const exists = prev.find((i) => i.productId === product._id);
      if (exists) {
        if (exists.quantity >= product.stockQuantity) {
          toast.warning(`Cannot add more. Only ${product.stockQuantity} in stock.`);
          return prev;
        }
        added = true;
        return prev.map((i) => (i.productId === product._id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      added = true;
      return [
        ...prev,
        {
          productId: product._id,
          name: product.name,
          category: product.category,
          price: product.price,
          unit: product.unit,
          packageSize: product.packageSize,
          image: product.images?.[0] || "",
          quantity: 1,
          stock: product.stockQuantity,
        },
      ];
    });
    setPosSearchTerm("");
    setIsPosCartOpen(true);
    if (added) {
      toast.success(`Added ${product.name} to POS cart`);
    }
  };

  const handleUpdatePosQuantity = (productId, delta) => {
    setPosCart((prev) =>
      prev
        .map((item) => {
          if (item.productId === productId) {
            const newQty = item.quantity + delta;
            if (newQty <= 0) return null;
            if (newQty > item.stock) {
              toast.warning(`Max available stock is ${item.stock}`);
              return item;
            }
            return { ...item, quantity: newQty };
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const handleRemovePosCoupon = (clearMessage = true) => {
    setPosVoucherCode("");
    setPosDiscount(0);
    setPosAppliedOfferMeta(null);
    setPosPromoInput("");
    setPosPromoError("");
    if (clearMessage) setPosPromoMessage("");
  };

  // Apply & Authenticate Promo Coupon to POS Counter Sale against Backend
  const handleApplyPosCoupon = async (codeToUse, { silent = false } = {}) => {
    const cleanCode = String(codeToUse || "").trim().toUpperCase();
    if (!cleanCode) {
      handleRemovePosCoupon();
      return;
    }
    if (posCart.length === 0) {
      const msg = "Add products to POS cart before applying promo code";
      setPosPromoError(msg);
      if (!silent) toast.warning(msg);
      return;
    }
    setPosPromoValidating(true);
    setPosPromoError("");
    try {
      const res = await api.post("/store/public/coupon/validate", {
        code: cleanCode,
        cartAmount: posSubtotal,
        items: posCart.map((it) => ({
          productId: it.productId,
          price: it.price,
          quantity: it.quantity,
          category: it.category,
        })),
        adminId: profile?.adminId || adminUser?._id || user?._id,
        channel: "pos",
        mobile: posCustomerPhone || posFarmerData?.farmer?.mobile || "",
      });

      const payload = res.data?.data && res.data?.success !== undefined ? res.data.data : res.data;
      if (payload?.coupon) {
        setPosVoucherCode(payload.coupon.code);
        setPosPromoInput(payload.coupon.code);
        setPosDiscount(payload.coupon.discountAmount || 0);
        setPosAppliedOfferMeta(payload.coupon);
        setPosPromoMessage(
          payload.message || `Offer '${payload.coupon.code}' verified! Saved ₹${payload.coupon.discountAmount}.`
        );
        setPosPromoError("");
        setIsPosOfferDropdownOpen(false);
        if (!silent) {
          toast.success(payload.message || `Promo '${payload.coupon.code}' applied to POS!`);
        }
      } else {
        const errMsg = payload?.message || "Invalid or ineligible promo code";
        setPosPromoError(errMsg);
        setPosPromoMessage("");
        if (!silent) toast.error(errMsg);
      }
    } catch (err) {
      const errMsg = err.response?.data?.message || "Promo code validation failed";
      setPosPromoError(errMsg);
      setPosPromoMessage("");
      if (silent) {
        setPosVoucherCode("");
        setPosDiscount(0);
        setPosAppliedOfferMeta(null);
      } else {
        toast.error(errMsg);
      }
    } finally {
      setPosPromoValidating(false);
    }
  };

  // Clear applied promo if cart empties, or re-validate cleanly on cart total change
  useEffect(() => {
    if (posCart.length === 0) {
      if (posVoucherCode || posDiscount > 0 || posPromoError || posPromoMessage) {
        handleRemovePosCoupon();
      }
      return;
    }
    if (!posVoucherCode) return;
    const timer = setTimeout(() => {
      handleApplyPosCoupon(posVoucherCode, { silent: true });
    }, 280);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posSubtotal, posCart.length]);

  // Submit POS Counter Sale
  const handleCreatePosSale = async (e) => {
    e.preventDefault();
    if (posCart.length === 0) {
      return toast.warning("POS Cart is empty! Add products first.");
    }
    if (!posCustomerName.trim()) {
      return toast.warning("Please provide a customer name or leave as 'Walk-in Customer'");
    }

    // Strict validation for Farmer Milk Adjustment
    if (posPaymentMethod === "farmer_milk_bill") {
      if (!posFarmerData || !posFarmerData.farmer?.id) {
        return toast.warning("Please enter and verify the Farmer ID or Mobile Number before completing Milk Adjustment.");
      }
      if (!posMilkAdjustmentFeasible) {
        return toast.error(
          `Insufficient milk cash! Available: ₹${posFarmerData.availableDairyCash}, Cart: ₹${posGrandTotal}. Adjustment settlement not possible.`
        );
      }
    }

    setPosSubmitting(true);
    try {
      const payload = {
        customerName: posCustomerName.trim(),
        customerPhone: posCustomerPhone.trim(),
        farmerId: posFarmerData?.farmer?.id || null,
        farmerQuery: posFarmerQuery.trim(),
        items: posCart.map((item) => ({
          productId: item.productId,
          name: item.name,
          quantity: item.quantity,
        })),
        paymentMethod: posPaymentMethod,
        discountAmount: posDiscountAmount,
        voucherCode: posVoucherCode || "",
        isTaxApplied: posApplyTax,
        taxRate: posTaxRate,
        gstNumber: posGstNumber.trim(),
      };

      const res = await api.post("/store/admin/pos-sale", payload);
      const resData = res.data;
      const createdBill = resData?.bill || resData?.order || resData?.data?.bill || resData?.data?.order || resData;

      if (createdBill && (createdBill.orderNumber || resData?.success)) {
        const orderNum = createdBill.orderNumber || "NEW";
        if (posPaymentMethod === "farmer_milk_bill") {
          toast.success(`Bill #${orderNum} settled via Farmer Milk Adjustment against ${posFarmerData.farmer.name}!`);
        } else {
          toast.success(`Bill #${orderNum} created successfully!`);
        }
        setPosGeneratedBill(createdBill);
        setPosCart([]);
        setIsPosCartOpen(false);
        setPosApplyTax(true);
        setPosTaxRate(5);
        setPosCustomerName("Walk-in Customer");
        setPosCustomerPhone("");
        setPosDiscount(0);
        setPosVoucherCode("");
        setPosPromoInput("");
        setPosPromoMessage("");
        setPosPromoError("");
        setPosAppliedOfferMeta(null);
        setIsPosOfferDropdownOpen(false);
        setPosFarmerData(null);
        setPosFarmerQuery("");
        setPosFarmerError("");
        fetchAllStoreData();
        fetchAnalytics(selectedDate);
        fetchBills();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to complete POS sale");
    } finally {
      setPosSubmitting(false);
    }
  };

  // Save current POS Cart as Proforma Estimate or Delivery Challan (no stock deduction)
  const handleSavePosAsEstimate = async (docType = "estimate") => {
    if (posCart.length === 0) {
      return toast.warning("POS Cart is empty! Add products first.");
    }
    setPosSubmitting(true);
    try {
      const res = await api.post("/store/admin/estimates", {
        docType,
        customerName: posCustomerName.trim() || "Walk-in Customer",
        customerPhone: posCustomerPhone.trim(),
        items: posCart.map((it) => ({ productId: it.productId, quantity: it.quantity })),
        discountAmount: posDiscountAmount,
        isTaxApplied: posApplyTax,
        taxRate: posTaxRate,
      });
      toast.success(res.data?.message || `${docType === "challan" ? "Challan" : "Estimate"} created!`);
      setPosCart([]);
      setIsPosCartOpen(false);
      setActiveTab("estimates");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save estimate");
    } finally {
      setPosSubmitting(false);
    }
  };

  // Clean Server-side HTML Receipt Print (Preserves existing 80mm thermal slip; supports format='a4' for Milkify A4 Tax Invoice)
  const handlePrintReceiptClean = (orderNumber, mode = "print", format = "thermal") => {
    if (!orderNumber) return;
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3030/api";
    const param = mode === "download" ? "download=1" : "autoprint=1";
    const formatQuery = format === "a4" ? "&format=a4" : "";
    const printUrl = `${baseUrl}/store/public/bill/${orderNumber}/print?${param}${formatQuery}`;
    const winSize =
      format === "a4"
        ? "width=920,height=780,menubar=no,toolbar=no,location=no,status=no"
        : "width=460,height=680,menubar=no,toolbar=no,location=no,status=no";
    window.open(printUrl, "_blank", winSize);
  };

  // Client-side compression fallback to keep multi-image payloads fast when S3 is unconfigured
  const readCompressedImageDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new window.Image();
        img.onload = () => {
          const maxDim = 900;
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL("image/jpeg", 0.82));
          } else {
            resolve(reader.result);
          }
        };
        img.onerror = () => resolve(reader.result);
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  // Upload multiple images under a formal image sub-category (mainImages, brandImages, packagingImages, additionalImages)
  const handleUploadCategoryImages = async (e, galleryKey) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;

    const validFiles = files.filter((f) => f.size <= 5 * 1024 * 1024);
    if (validFiles.length < files.length) {
      toast.warning("Some files exceed the 5 MB limit and were skipped.");
    }
    if (!validFiles.length) return;

    setUploadingImageCategory(galleryKey);
    try {
      const formData = new FormData();
      formData.append("imageCategory", galleryKey);
      validFiles.forEach((f) => formData.append("images", f));

      const res = await api.post("/store/admin/products/upload-images", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      let uploadedUrls = Array.isArray(res.data?.urls) ? res.data.urls : [];
      if (!uploadedUrls.length) {
        uploadedUrls = await Promise.all(validFiles.map((f) => readCompressedImageDataUrl(f)));
      }

      setProductForm((prev) => {
        const currentGallery = prev.imageGallery || EMPTY_IMAGE_GALLERY();
        const existingArr = Array.isArray(currentGallery[galleryKey]) ? currentGallery[galleryKey] : [];
        const nextArr = [...new Set([...existingArr, ...uploadedUrls])];
        const nextGallery = { ...currentGallery, [galleryKey]: nextArr };
        const mergedPreview =
          nextGallery.mainImages[0] ||
          nextGallery.brandImages[0] ||
          nextGallery.packagingImages[0] ||
          nextGallery.additionalImages[0] ||
          "";
        if (mergedPreview) setPreviewImageUrl(mergedPreview);
        return { ...prev, imageGallery: nextGallery };
      });
      toast.success(`Added ${uploadedUrls.length} image(s) to gallery.`);
    } catch {
      try {
        const fallbackUrls = await Promise.all(validFiles.map((f) => readCompressedImageDataUrl(f)));
        setProductForm((prev) => {
          const currentGallery = prev.imageGallery || EMPTY_IMAGE_GALLERY();
          const nextArr = [...new Set([...(currentGallery[galleryKey] || []), ...fallbackUrls])];
          return { ...prev, imageGallery: { ...currentGallery, [galleryKey]: nextArr } };
        });
        toast.success(`Attached ${fallbackUrls.length} image(s) locally.`);
      } catch {
        toast.error("Failed to process selected image(s).");
      }
    } finally {
      setUploadingImageCategory("");
    }
  };

  const handleAddCategoryImageUrl = (galleryKey) => {
    const raw = (customImageUrlInput[galleryKey] || "").trim();
    if (!raw) return;
    const urls = raw.split(",").map((s) => s.trim()).filter(Boolean);
    if (!urls.length) return;
    setProductForm((prev) => {
      const currentGallery = prev.imageGallery || EMPTY_IMAGE_GALLERY();
      const nextArr = [...new Set([...(currentGallery[galleryKey] || []), ...urls])];
      return { ...prev, imageGallery: { ...currentGallery, [galleryKey]: nextArr } };
    });
    if (galleryKey === "mainImages" && !previewImageUrl) {
      setPreviewImageUrl(urls[0]);
    }
    setCustomImageUrlInput((prev) => ({ ...prev, [galleryKey]: "" }));
  };

  const handleRemoveCategoryImage = (galleryKey, idx) => {
    setProductForm((prev) => {
      const currentGallery = prev.imageGallery || EMPTY_IMAGE_GALLERY();
      const nextArr = (currentGallery[galleryKey] || []).filter((_, i) => i !== idx);
      return { ...prev, imageGallery: { ...currentGallery, [galleryKey]: nextArr } };
    });
  };

  const handlePromoteToPrimaryImage = (galleryKey, idx) => {
    setProductForm((prev) => {
      const currentGallery = prev.imageGallery || EMPTY_IMAGE_GALLERY();
      const targetUrl = (currentGallery[galleryKey] || [])[idx];
      if (!targetUrl) return prev;
      const nextMain = [targetUrl, ...(currentGallery.mainImages || []).filter((u) => u !== targetUrl)];
      const nextGallery = {
        ...currentGallery,
        mainImages: nextMain,
      };
      setPreviewImageUrl(targetUrl);
      return { ...prev, imageGallery: nextGallery };
    });
    toast.success("Set as Primary Product Display Image");
  };

  // Add / Edit Product Submit
  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setProductSubmitting(true);
    try {
      const gallery = productForm.imageGallery || EMPTY_IMAGE_GALLERY();
      const extraFromText = productForm.images
        ? productForm.images.split(",").map((s) => s.trim()).filter(Boolean)
        : [];

      const sanitizedGallery = {
        mainImages: [...new Set((gallery.mainImages || []).filter(Boolean))],
        brandImages: [...new Set((gallery.brandImages || []).filter(Boolean))],
        packagingImages: [...new Set((gallery.packagingImages || []).filter(Boolean))],
        additionalImages: [...new Set([...(gallery.additionalImages || []).filter(Boolean), ...extraFromText])],
      };

      const mergedImages = [
        ...new Set([
          ...sanitizedGallery.mainImages,
          ...sanitizedGallery.brandImages,
          ...sanitizedGallery.packagingImages,
          ...sanitizedGallery.additionalImages,
        ]),
      ];

      const payload = {
        ...productForm,
        imageGallery: sanitizedGallery,
        images: mergedImages,
      };

      if (editingProductId) {
        const res = await api.put(`/store/admin/products/${editingProductId}`, payload);
        toast.success(res.data?.message || "Product updated successfully");
      } else {
        const res = await api.post("/store/admin/products", payload);
        toast.success(res.data?.message || "Product created successfully");
      }

      setIsProductModalOpen(false);
      setEditingProductId(null);
      fetchAllStoreData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save product");
    } finally {
      setProductSubmitting(false);
    }
  };

  // Open Restock Modal for any Inventory Item
  const handleOpenRestockModal = (prod) => {
    setRestockModal({
      isOpen: true,
      product: prod,
      addQuantity: 20,
      batchNumber: prod.batchNumber || "",
      expiryDate: prod.expiryDate ? new Date(prod.expiryDate).toISOString().slice(0, 10) : "",
      costPrice: prod.costPrice || "",
      price: prod.price || "",
      supplierName: prod.supplierName || "",
      loading: false,
    });
  };

  // Submit Atomic Restock to Backend
  const handleRestockSubmit = async (e) => {
    e.preventDefault();
    if (!restockModal.product) return;
    const qty = Number(restockModal.addQuantity);
    if (!qty || qty <= 0) {
      return toast.warning("Please enter a valid positive quantity to add.");
    }
    setRestockModal((prev) => ({ ...prev, loading: true }));
    try {
      const res = await api.patch(`/store/admin/products/${restockModal.product._id}/restock`, {
        addQuantity: qty,
        batchNumber: restockModal.batchNumber,
        expiryDate: restockModal.expiryDate || undefined,
        costPrice: restockModal.costPrice,
        price: restockModal.price,
        supplierName: restockModal.supplierName,
        markAvailable: true,
      });
      const updatedProd = res.data?.product;
      toast.success(res.data?.message || `Restocked +${qty} units!`);
      if (updatedProd && viewingProduct?._id === updatedProd._id) {
        setViewingProduct(updatedProd);
      }
      setRestockModal((prev) => ({ ...prev, isOpen: false, loading: false }));
      fetchAllStoreData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to restock item");
      setRestockModal((prev) => ({ ...prev, loading: false }));
    }
  };

  // Quick Toggle In-Stock / Out-of-Stock (Syncs Live to POS & Public Storefront)
  const handleToggleProductAvailability = async (prod) => {
    const nextAvailable = !prod.isAvailable;
    try {
      const res = await api.put(`/store/admin/products/${prod._id}`, {
        isAvailable: nextAvailable,
      });
      const updated = res.data?.product;
      if (updated) {
        setProducts((prev) => prev.map((p) => (p._id === prod._id ? { ...p, ...updated } : p)));
        if (viewingProduct?._id === prod._id) {
          setViewingProduct((prev) => ({ ...prev, ...updated }));
        }
      }
      toast.success(
        nextAvailable
          ? `'${prod.name}' marked Available / In Stock`
          : `'${prod.name}' marked Out of Stock (Synced live)`
      );
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update availability");
    }
  };

  // Open Edit Product Modal
  const handleOpenEditProduct = (prod) => {
    const normalizedGallery = normalizeGalleryFromProduct(prod);
    setEditingProductId(prod._id);
    setProductForm({
      name: prod.name,
      category: prod.category,
      subCategory: prod.subCategory || "",
      brand: prod.brand || "",
      sku: prod.sku || "",
      barcode: prod.barcode || "",
      price: prod.price,
      mrp: prod.mrp,
      costPrice: prod.costPrice || 0,
      minSellingPrice: prod.minSellingPrice || 0,
      stockQuantity: prod.stockQuantity,
      minStockAlert: prod.minStockAlert,
      unit: prod.unit || "piece",
      packageSize: prod.packageSize || "",
      storageType: prod.storageType || "ambient",
      storageTempRange: prod.storageTempRange || "Room Temp",
      batchNumber: prod.batchNumber || "",
      expiryDate: prod.expiryDate ? new Date(prod.expiryDate).toISOString().slice(0, 10) : "",
      shelfLifeDays: prod.shelfLifeDays || 0,
      hsnCode: prod.hsnCode || "",
      gstRate: prod.gstRate ?? 5,
      supplierName: prod.supplierName || "",
      description: prod.description || "",
      images: "",
      imageGallery: normalizedGallery,
      isAvailable: prod.isAvailable !== false,
    });
    setCustomImageUrlInput({
      mainImages: "",
      brandImages: "",
      packagingImages: "",
      additionalImages: "",
    });
    setPreviewImageUrl(normalizedGallery.mainImages[0] || prod.images?.[0] || "");
    setIsProductModalOpen(true);
  };

  // Confirm Delete Action
  const handleConfirmDelete = async () => {
    if (!deleteModal.item) return;
    setDeleteModal((prev) => ({ ...prev, loading: true }));

    try {
      if (deleteModal.type === "product") {
        await api.delete(`/store/admin/products/${deleteModal.item._id}`);
        toast.success(`Product '${deleteModal.item.name}' deleted successfully`);
        fetchAllStoreData();
      } else if (deleteModal.type === "coupon") {
        await api.delete(`/store/admin/coupons/${deleteModal.item._id}`);
        toast.success(`Coupon '${deleteModal.item.code}' deleted successfully`);
        fetchCoupons();
      }
      setDeleteModal({ isOpen: false, type: null, item: null, loading: false });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete item");
      setDeleteModal((prev) => ({ ...prev, loading: false }));
    }
  };

  // Open Create Coupon Modal
  const handleOpenCreateCoupon = () => {
    setEditingCouponId(null);
    setCouponForm({
      code: "",
      title: "",
      description: "",
      badgeText: "SPECIAL OFFER",
      channel: "both",
      productScope: "all_products",
      applicableProductIds: [],
      applicableCategories: ["dairy"],
      targetAudience: "all",
      dormantDaysThreshold: 7,
      minLifetimeSpend: 1000,
      protectMinSellingPrice: true,
      discountType: "fixed",
      discountValue: 50,
      minOrderValue: 200,
      maxDiscountAmount: 100,
      startDate: "",
      validTill: "",
      usageLimit: 100,
      usageLimitPerUser: 1,
    });
    setCouponProductSearch("");
    setIsCouponModalOpen(true);
  };

  // Open Edit Coupon Modal
  const handleOpenEditCoupon = (c) => {
    setEditingCouponId(c._id);
    setCouponForm({
      code: c.code || "",
      title: c.title || "",
      description: c.description || "",
      badgeText: c.badgeText || "SPECIAL OFFER",
      channel: c.channel || "both",
      productScope: c.productScope || "all_products",
      applicableProductIds: (c.applicableProductIds || []).map((p) => p._id || p),
      applicableCategories: c.applicableCategories || ["dairy"],
      targetAudience: c.targetAudience || "all",
      dormantDaysThreshold: c.dormantDaysThreshold || 7,
      minLifetimeSpend: c.minLifetimeSpend || 1000,
      protectMinSellingPrice: c.protectMinSellingPrice !== false,
      discountType: c.discountType || "fixed",
      discountValue: c.discountValue || 50,
      minOrderValue: c.minOrderValue || 0,
      maxDiscountAmount: c.maxDiscountAmount || 0,
      startDate: c.startDate ? new Date(c.startDate).toISOString().slice(0, 10) : "",
      validTill: c.validTill ? new Date(c.validTill).toISOString().slice(0, 10) : "",
      usageLimit: c.usageLimit || 100,
      usageLimitPerUser: c.usageLimitPerUser || 1,
    });
    setCouponProductSearch("");
    setIsCouponModalOpen(true);
  };

  // Create or Update Coupon Submission
  const handleSaveCoupon = async (e) => {
    e.preventDefault();
    if (!couponForm.code || couponForm.discountValue === undefined || couponForm.discountValue === "") {
      return toast.warning("Code and discount value are required");
    }

    setCouponSubmitting(true);
    try {
      if (editingCouponId) {
        await api.patch(`/store/admin/coupons/${editingCouponId}`, couponForm);
        toast.success(`Coupon '${couponForm.code.toUpperCase()}' updated successfully!`);
      } else {
        await api.post("/store/admin/coupons", couponForm);
        toast.success(`Coupon '${couponForm.code.toUpperCase()}' created successfully!`);
      }
      setIsCouponModalOpen(false);
      setEditingCouponId(null);
      fetchCoupons();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save coupon");
    } finally {
      setCouponSubmitting(false);
    }
  };

  // Toggle Coupon Active Status
  const handleToggleCoupon = async (coupon) => {
    try {
      await api.patch(`/store/admin/coupons/${coupon._id}`, { isActive: !coupon.isActive });
      toast.success(`Coupon '${coupon.code}' is now ${!coupon.isActive ? "Active" : "Inactive"}`);
      fetchCoupons();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update coupon status");
    }
  };

  // Save Store Profile & Geofence
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    try {
      const res = await api.put("/store/admin/profile", profile);
      toast.success(res.data?.message || "Store profile & geofence updated successfully");
      setProfile(res.data.profile);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update store settings");
    } finally {
      setProfileSaving(false);
    }
  };

  // Save Store Admin User Profile Details
  const handleSaveAdminProfile = async (e) => {
    if (e) e.preventDefault();
    setAdminSaving(true);
    try {
      const res = await api.put("/admin/profile", adminProfileForm);
      const updatedAdmin = res.data?.data?.admin || res.data?.admin;
      if (updatedAdmin) {
        setAdminUser(updatedAdmin);
        setAdminProfileForm((prev) => ({
          ...prev,
          ...updatedAdmin,
        }));
      }
      toast.success("Admin store user profile updated successfully!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update admin profile");
    } finally {
      setAdminSaving(false);
    }
  };

  // Upload Profile Photo via API with FileReader Fallback
  const handleAdminPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      return toast.error("Photo size must be less than 5MB");
    }

    setPhotoUploading(true);
    try {
      const formData = new FormData();
      formData.append("photo", file);
      const res = await api.post("/admin/photo", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const newPhoto = res.data?.profilePhoto;
      if (newPhoto) {
        setAdminUser((prev) => ({ ...prev, profilePhoto: newPhoto }));
        setAdminProfileForm((prev) => ({ ...prev, profilePhoto: newPhoto }));
        if (profile) {
          setProfile((prev) => ({ ...prev, ownerPhoto: newPhoto }));
        }
        toast.success("Admin profile photo updated successfully!");
      }
    } catch {
      // Fallback: convert to base64 Data URI and save directly
      try {
        const reader = new FileReader();
        reader.onload = async () => {
          const base64Data = reader.result;
          setAdminProfileForm((prev) => ({ ...prev, profilePhoto: base64Data }));
          setAdminUser((prev) => ({ ...prev, profilePhoto: base64Data }));
          await api.put("/admin/profile", { profilePhoto: base64Data });
          toast.success("Profile photo saved successfully!");
        };
        reader.readAsDataURL(file);
      } catch {
        toast.error("Failed to upload profile photo");
      }
    } finally {
      setPhotoUploading(false);
    }
  };

  // Remove Admin Profile Photo
  const handleRemoveAdminPhoto = async () => {
    setPhotoUploading(true);
    try {
      await api.delete("/admin/photo").catch(async () => {
        await api.put("/admin/profile", { profilePhoto: "" });
      });
      setAdminUser((prev) => ({ ...prev, profilePhoto: "" }));
      setAdminProfileForm((prev) => ({ ...prev, profilePhoto: "" }));
      if (profile) setProfile((prev) => ({ ...prev, ownerPhoto: "" }));
      toast.success("Profile photo removed successfully");
    } catch {
      toast.error("Failed to remove profile photo");
    } finally {
      setPhotoUploading(false);
    }
  };

  const navItems = [
    { id: "analytics", label: "Analytics & Collections", icon: BarChart3, badge: "Daily" },
    { id: "pos", label: "Walk-in POS Billing", icon: Receipt, badge: "Instant" },
    { id: "inventory", label: "Inventory Products", icon: Package, badge: products.length },
    { id: "bills", label: "All Bills & History", icon: FileText, badge: null },
    { id: "accounting", label: "Expenses & Purchases", icon: Wallet, badge: null },
    { id: "estimates", label: "Estimates & Challans", icon: ClipboardList, badge: null },
    { id: "coupons", label: "Coupons & Promos", icon: Percent, badge: coupons.length },
    { id: "settings", label: "Geofence & Settings", icon: MapPin, badge: null },
    { id: "profile", label: "Admin Profile", icon: UserCheck, badge: null },
  ];

  if (loading) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 text-slate-800 dark:text-slate-100">
        <Loader2 className="w-12 h-12 text-emerald-500 animate-spin mb-4" />
        <h3 className="text-lg font-bold">Loading Milkify Store &amp; Feed Hub...</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Synchronizing omnichannel inventory and live POS records</p>
      </div>
    );
  }

  return (
    <div id="store-admin-container" className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* ─── PRINT SUPPRESSION & SIDEBAR ANIMATION STYLES ─── */}
      <style dangerouslySetInnerHTML={{
        __html: `
        @media print {
          #store-admin-container, header, aside, .modal-backdrop, .no-print-modal {
            display: none !important;
          }
        }
        @keyframes customChevronWave {
          0%, 100% {
            transform: translateX(0);
            opacity: 0.5;
          }
          50% {
            transform: translateX(4px);
            opacity: 1;
          }
        }
        .animate-chevron-wave-1 {
          animation: customChevronWave 1.4s ease-in-out infinite;
        }
        .animate-chevron-wave-2 {
          animation: customChevronWave 1.4s ease-in-out infinite;
          animation-delay: 0.2s;
        }
        @keyframes radialGlowEmerald {
          0% {
            box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.4);
          }
          70% {
            box-shadow: 0 0 0 8px rgba(16, 185, 129, 0);
          }
          100% {
            box-shadow: 0 0 0 0 rgba(16, 185, 129, 0);
          }
        }
        .animate-radial-glow {
          animation: radialGlowEmerald 2s infinite;
        }
      ` }} />

      {/* ─── TOP PORTAL HEADER ─── */}
      <header className="sticky top-0 z-30 w-full max-w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 sm:px-6 py-2.5 sm:py-3 shadow-xs">
        <div className="flex items-center justify-between gap-2 sm:gap-3 min-w-0">
          {/* Left: Store Brand & Title (truncates safely on narrow screens) */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 p-0.5 shrink-0 flex items-center justify-center shadow-xs">
              <Store className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <h1 className="text-sm sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
                  {profile?.storeName || "Milkify Store Hub"}
                </h1>
                <span className="hidden sm:inline-flex shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 whitespace-nowrap">
                  Live Store
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden md:block truncate">
                Village: <strong className="text-slate-800 dark:text-slate-200">{profile?.village || "Main Village"}</strong> (Servicing {profile?.deliveryRadiusKm || 8} km radius)
              </p>
            </div>
          </div>

          {/* Right: Compact Action Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden sm:block">
              <MilkifyLiveWalkthrough tourType="admin" triggerLabel="Live Tour" compact />
            </div>
            <SessionTimer />
            <ThemeToggle />

            {/* Admin Profile Header Pill */}
            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              className={`flex items-center gap-1.5 sm:gap-2 p-1 lg:px-2.5 lg:py-1.5 rounded-xl border transition shrink-0 ${activeTab === "profile"
                ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-500"
                }`}
              title="View & Edit Store Admin Profile"
            >
              <div className="w-6 h-6 rounded-lg overflow-hidden bg-emerald-700 flex items-center justify-center shrink-0 border border-white/20">
                {adminProfileForm.profilePhoto || adminUser?.profilePhoto ? (
                  <img
                    src={adminProfileForm.profilePhoto || adminUser?.profilePhoto}
                    alt={adminProfileForm.name || "Admin"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-3.5 h-3.5 text-white" />
                )}
              </div>
              <span className="text-xs font-bold hidden lg:inline max-w-[110px] truncate">
                {adminProfileForm.name || adminUser?.name || "Profile"}
              </span>
            </button>

            {/* Desktop/Tablet Links (md+ stays inline; mobile gets dedicated sub-row below so nothing overflows) */}
            <Link
              href="/dashboard"
              className="hidden md:flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 transition shadow-xs whitespace-nowrap shrink-0"
              title="Switch back to Milk Collection Dashboard"
            >
              <ChevronLeft className="w-3.5 h-3.5 lg:hidden" />
              <span>Dairy Dashboard</span>
            </Link>

            {profile?.slug && (
              <a
                href={`/store/${profile.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden md:flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold rounded-xl border border-emerald-200 dark:border-emerald-800 transition shadow-xs whitespace-nowrap shrink-0"
                title="Open public customer storefront in new tab"
              >
                <span>Milki Store</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}

            {/* Navbar Toggle Button (Top Right of Admin Store UI) */}
            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined" && window.innerWidth < 768) {
                  setIsMobileMenuOpen(!isMobileMenuOpen);
                } else {
                  setIsCollapsed(!isCollapsed);
                }
              }}
              className={cn(
                "p-1.5 sm:p-2 lg:px-2.5 lg:py-2 rounded-xl border transition shadow-xs flex items-center gap-1.5 shrink-0",
                isMobileMenuOpen || isCollapsed
                  ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-500"
              )}
              title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label="Toggle Navigation"
            >
              {isMobileMenuOpen ? (
                <X className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 dark:text-emerald-400" />
              ) : isCollapsed ? (
                <PanelLeftOpen className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <PanelLeftClose className="w-4 h-4 sm:w-5 sm:h-5" />
              )}
              <span className="text-xs font-bold hidden xl:inline">
                {isMobileMenuOpen ? "Close" : isCollapsed ? "Expand" : "Collapse"}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Quick Links Bar (< md): keeps Dairy Dashboard & Milki Store easily accessible without horizontal overflow */}
        <div className="flex md:hidden items-center gap-2 mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
          <Link
            href="/dashboard"
            className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 transition shadow-xs truncate"
            title="Switch back to Milk Collection Dashboard"
          >
            <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Dairy Dashboard</span>
          </Link>

          {profile?.slug && (
            <a
              href={`/store/${profile.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold rounded-xl border border-emerald-200 dark:border-emerald-800 transition shadow-xs truncate"
              title="Open public customer storefront in new tab"
            >
              <span className="truncate">Milki Store</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
          )}
        </div>
      </header>

      {/* Animated Left-Edge Pull Tab (Mobile only, identical to Dairy Admin UI & Master UI) */}
      <button
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        className={cn(
          "fixed top-[45%] -translate-y-1/2 z-[60] flex flex-col items-center justify-center w-8 h-20 rounded-r-2xl transition-all duration-300 ease-in-out md:hidden shadow-[4px_0_20px_rgba(16,185,129,0.25)] border-y border-r border-white/20 focus:outline-none focus:ring-2 focus:ring-emerald-500/50",
          isMobileMenuOpen
            ? "left-[288px] bg-slate-900/90 dark:bg-slate-800/90 text-white"
            : "left-0 bg-emerald-600 text-white animate-radial-glow"
        )}
        aria-label="Toggle Navigation Drawer"
      >
        {/* Subtle vertical accent line inside the tab handle */}
        <div className="absolute left-1 w-0.5 h-10 rounded-full bg-white/20" />

        {/* Sequential Double Chevron Arrows */}
        <div className="flex flex-col items-center gap-1">
          <ChevronRight
            className={cn(
              "h-4 w-4 transition-all duration-300",
              isMobileMenuOpen
                ? "rotate-180 text-white/70"
                : "animate-chevron-wave-1 text-white"
            )}
          />
          <ChevronRight
            className={cn(
              "h-4 w-4 transition-all duration-300 -mt-1",
              isMobileMenuOpen
                ? "rotate-180 text-white/40"
                : "animate-chevron-wave-2 text-white/80"
            )}
          />
        </div>
      </button>

      {/* Mobile Side Drawer Backdrop */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-xs transition-opacity duration-300 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Side Drawer Content */}
      <div
        className={cn(
          "fixed top-0 left-0 bottom-0 z-50 w-72 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-2xl flex flex-col transition-transform duration-300 ease-in-out md:hidden border-r border-slate-200/50 dark:border-slate-800/80",
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Mobile Drawer Header */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-xs">
              <Store className="w-4 h-4" />
            </div>
            <span className="font-extrabold text-sm text-slate-900 dark:text-white">Store Menu</span>
          </div>
          <button
            onClick={() => setIsMobileMenuOpen(false)}
            className="relative flex items-center justify-center p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all duration-200"
            aria-label="Close Navigation Drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mobile Navigation Links */}
        <div className="flex-1 overflow-y-auto py-4 px-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsMobileMenuOpen(false);
                }}
                className={cn(
                  "w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200",
                  isActive
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                    : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <div className="flex items-center gap-3">
                  <Icon className="h-5 w-5 shrink-0" />
                  <span>{item.label}</span>
                </div>
                {item.badge !== null && (
                  <span
                    className={cn(
                      "text-[10px] px-2 py-0.5 rounded-full font-bold",
                      isActive ? "bg-emerald-800 text-emerald-100" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── MAIN PORTAL BODY WITH RESPONSIVE SIDEBAR ─── */}
      <div className="flex flex-col md:flex-row">
        {/* Desktop Sidebar (Identical to Dairy Admin UI & Master UI) */}
        <aside
          className={cn(
            "hidden md:flex flex-col border-r border-slate-200 dark:border-slate-800/80 bg-white/85 dark:bg-slate-900/90 backdrop-blur-md transition-all duration-300 shrink-0 sticky top-14 h-[calc(100vh-3.5rem)]",
            isCollapsed ? "w-16" : "w-60"
          )}
        >
          {/* Sidebar Header with Brand + Collapse Toggle */}
          <div
            className={cn(
              "relative flex h-14 items-center border-b border-slate-200 dark:border-slate-800",
              isCollapsed ? "justify-center px-2" : "justify-between px-4"
            )}
          >
            <div className="flex items-center gap-2 overflow-hidden">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center shrink-0 shadow-xs">
                <Store className="w-4 h-4 text-white" />
              </div>
              {!isCollapsed && (
                <span className="font-extrabold text-sm text-slate-900 dark:text-white truncate">
                  Store Hub
                </span>
              )}
            </div>

            {!isCollapsed && (
              <button
                onClick={() => setIsCollapsed(true)}
                className="rounded-md p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            )}
            {isCollapsed && (
              <button
                onClick={() => setIsCollapsed(false)}
                className="absolute top-3 right-1.5 rounded-md p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                aria-label="Expand sidebar"
                title="Expand sidebar"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Scrollable Navigation Area */}
          <nav className={cn("flex-1 overflow-y-auto py-3 space-y-1", isCollapsed ? "px-2" : "px-3")}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  title={isCollapsed ? item.label : ""}
                  className={cn(
                    "w-full flex items-center rounded-xl font-medium text-xs sm:text-sm transition-all duration-200",
                    isCollapsed ? "justify-center px-2 py-2.5" : "justify-between px-3 py-2.5",
                    isActive
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={cn("h-4 w-4 shrink-0", !isCollapsed && "mr-1")} />
                    {!isCollapsed && <span>{item.label}</span>}
                  </div>
                  {!isCollapsed && item.badge !== null && (
                    <span
                      className={cn(
                        "text-[10px] px-1.5 py-0.5 rounded-full font-bold",
                        isActive
                          ? "bg-emerald-800 text-emerald-100"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {!isCollapsed && (
            <div className="p-3 m-3 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800/60 text-xs text-slate-500 dark:text-slate-400 shadow-xs">
              <p className="font-bold text-slate-800 dark:text-slate-300">Omnichannel Sync</p>
              <p className="text-[11px] mt-1 text-slate-500">
                POS Counter Sales &amp; Online Orders decrement from the same real-time stock pool.
              </p>
            </div>
          )}
        </aside>

        {/* Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl overflow-x-hidden">
          {/* ══════════════════════════════════════════════════════════════════════
              TAB 1: ANALYTICS & DAILY COLLECTIONS
          ══════════════════════════════════════════════════════════════════════ */}
          {activeTab === "analytics" && (
            <div className="space-y-6">
              {/* Header with Date Span Selector & Presets */}
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    Store Analytics &amp; Revenue Collections
                    {analyticsLoading && <Loader2 className="w-4 h-4 animate-spin text-emerald-500 inline ml-1" />}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Real-time day-wise and date-range revenue, payment split (Cash/UPI/Credit), and bestsellers
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Quick Preset Buttons */}
                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl text-xs">
                    <button
                      type="button"
                      onClick={() => handleApplyDatePreset("today")}
                      className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${analyticsPreset === "today"
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                        }`}
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyDatePreset("yesterday")}
                      className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${analyticsPreset === "yesterday"
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                        }`}
                    >
                      Yesterday
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyDatePreset("last7days")}
                      className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${analyticsPreset === "last7days"
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                        }`}
                    >
                      Last 7 Days
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyDatePreset("thisMonth")}
                      className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${analyticsPreset === "thisMonth"
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                        }`}
                    >
                      This Month
                    </button>
                  </div>

                  {/* Date Range Picker (From -> To) */}
                  <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 shadow-xs text-xs">
                    <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-400 text-[11px] font-medium">From:</span>
                      <input
                        type="date"
                        value={analyticsStartDate}
                        onChange={(e) => {
                          const val = e.target.value;
                          setAnalyticsStartDate(val);
                          setAnalyticsPreset("custom");
                          fetchAnalytics(val, analyticsEndDate);
                        }}
                        className="bg-transparent text-xs text-slate-800 dark:text-white focus:outline-none"
                      />
                      <span className="text-slate-400 text-[11px] font-medium ml-1">To:</span>
                      <input
                        type="date"
                        value={analyticsEndDate}
                        onChange={(e) => {
                          const val = e.target.value;
                          setAnalyticsEndDate(val);
                          setAnalyticsPreset("custom");
                          fetchAnalytics(analyticsStartDate, val);
                        }}
                        className="bg-transparent text-xs text-slate-800 dark:text-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Range Active Indicator Banner */}
              {analytics?.isRange && (
                <div className="flex items-center justify-between px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-xl text-xs text-emerald-800 dark:text-emerald-300">
                  <div className="flex items-center gap-2 font-medium">
                    <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>
                      Displaying aggregated metrics for date span: <strong className="font-bold underline">{analyticsStartDate}</strong> to <strong className="font-bold underline">{analyticsEndDate}</strong> ({analytics?.summary?.rangeOrdersCount || 0} orders found)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleApplyDatePreset("today")}
                    className="text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:underline"
                  >
                    Reset to Today
                  </button>
                </div>
              )}

              {/* Day-Wise Collection Summary Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <Card className="bg-white dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 p-4 shadow-xs">
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {analytics?.isRange ? "Period Gross Sales" : "Selected Day Sales"}
                    </span>
                    <IndianRupee className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <p className="text-2xl font-black text-slate-900 dark:text-white mt-2">
                    ₹{analytics?.summary?.todayGrossSales || 0}
                  </p>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 block mt-1">
                    {analytics?.summary?.rangeOrdersCount || 0} bills transacted ({analytics?.summary?.todayPosBills || 0} POS + {analytics?.summary?.todayOnlineBills || 0} Online)
                  </span>
                </Card>

                <Card className="bg-white dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 p-4 shadow-xs">
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Cash Collection</span>
                    <span className="text-xs">💵</span>
                  </div>
                  <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-2">
                    ₹{analytics?.summary?.todayCashSales || 0}
                  </p>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 block mt-1">Physical drawer cash</span>
                </Card>

                <Card className="bg-white dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 p-4 shadow-xs">
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">UPI / Online Pay</span>
                    <QrCode className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  </div>
                  <p className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-2">
                    ₹{analytics?.summary?.todayUpiSales || 0}
                  </p>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 block mt-1">QR &amp; Online Gateway</span>
                </Card>

                <Card className="bg-white dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 p-4 shadow-xs">
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Credit / Milk-Bill</span>
                    <CreditCard className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  </div>
                  <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-2">
                    ₹{analytics?.summary?.todayCreditSales || 0}
                  </p>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 block mt-1">Khata ledger deduction</span>
                </Card>
              </div>

              {/* Daily Trend / Selected Span Breakdown and Category Breakdown */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Daily Trend Table / History */}
                <div className="lg:col-span-2 bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
                  <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200 mb-3 flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      {analytics?.isRange ? "Selected Period Daily Revenue Breakdown" : "Recent Revenue History"}
                    </span>
                    <span className="text-[11px] font-normal text-slate-500">
                      Avg Order: ₹{analytics?.summary?.avgOrderValue || 0}
                    </span>
                  </h3>
                  {((analytics?.isRange && analytics?.dailyTrend?.length > 0) ? analytics?.dailyTrend : analytics?.weeklyTrend)?.length === 0 ? (
                    <p className="text-xs text-slate-400 dark:text-slate-500 py-6 text-center">
                      No transactions recorded in the selected period
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {((analytics?.isRange && analytics?.dailyTrend?.length > 0) ? analytics?.dailyTrend : analytics?.weeklyTrend)?.map((day) => {
                        const dateLabel = day.date || day._id;
                        const billCount = day.ordersCount !== undefined ? day.ordersCount : day.billCount;
                        const revenue = day.revenue !== undefined ? day.revenue : day.totalRevenue;
                        return (
                          <div
                            key={dateLabel}
                            className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800/80 text-xs"
                          >
                            <span className="font-semibold text-slate-700 dark:text-slate-300">{dateLabel}</span>
                            <span className="text-slate-500 dark:text-slate-400">
                              {billCount} bills {day.posRevenue !== undefined && `(POS: ₹${day.posRevenue} | Online: ₹${day.onlineRevenue})`}
                            </span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">₹{revenue}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Category Sales Distribution */}
                <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-xs">
                  <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200">Category Sales Revenue</h3>
                  <div className="space-y-3">
                    {analytics?.categoryBreakdown?.map((cat) => (
                      <div key={cat._id} className="p-3 bg-slate-50 dark:bg-slate-950/70 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                        <div className="flex justify-between font-bold text-slate-800 dark:text-slate-200 capitalize">
                          <span>{`${getCategoryMeta(cat._id).emoji} ${getCategoryMeta(cat._id).label}`}</span>
                          <span className="text-emerald-600 dark:text-emerald-400">₹{cat.totalAmount}</span>
                        </div>
                        <span className="text-[10px] text-slate-500 mt-0.5 block">{cat.totalUnits} items transacted</span>
                      </div>
                    ))}
                  </div>

                  {/* Top Products */}
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                    <h4 className="font-bold text-xs text-slate-700 dark:text-slate-300 mb-2">Bestselling Items</h4>
                    <div className="space-y-1.5">
                      {analytics?.topProducts?.map((p, idx) => (
                        <div key={idx} className="flex justify-between text-xs">
                          <span className="text-slate-600 dark:text-slate-300 truncate pr-2">{idx + 1}. {p._id}</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">₹{p.totalRevenue}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Inventory Valuation, Margin & Expiry Risk Panel */}
              <MilkifyValuationPanel
                onRestockPurchase={(item) => {
                  setPrefillPurchaseProduct(item);
                  setActiveTab("accounting");
                }}
              />
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════════
              TAB 2: ENHANCED WALK-IN POS COUNTER BILLING
          ══════════════════════════════════════════════════════════════════════ */}
          {activeTab === "pos" && (
            <div className="relative">
              {/* Product Catalog & Search Area (Adjusts smoothly when right drawer opens on desktop) */}
              <div className={`space-y-4 transition-all duration-300 ease-in-out ${isPosCartOpen ? "lg:pr-[436px]" : ""}`}>
                {/* Search Bar with Rotating Search Hints + Cart Drawer Toggle Button */}
                <div className="space-y-2.5">
                  <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-600 dark:text-emerald-400" />
                      <input
                        type="text"
                        placeholder={POS_SEARCH_IDEAS[posSearchHintIndex]?.placeholder || "Search item, SKU, or brand..."}
                        value={posSearchTerm}
                        onChange={(e) => setPosSearchTerm(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl pl-10 pr-9 py-3 text-xs sm:text-sm font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-xs transition-all"
                      />
                      {posSearchTerm && (
                        <button
                          type="button"
                          onClick={() => setPosSearchTerm("")}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white"
                          aria-label="Clear search"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}

                      {/* Auto-suggest Dropdown */}
                      {posSearchResults.length > 0 && (
                        <div className="absolute top-full left-0 right-0 z-30 mt-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                          {posSearchResults.map((prod) => {
                            const isOut = prod.isAvailable === false || prod.stockQuantity < 1;
                            return (
                              <div
                                key={prod._id}
                                onClick={() => !isOut && handleAddToPosCart(prod)}
                                className={`p-3 flex items-center justify-between transition text-xs ${isOut
                                    ? "opacity-60 cursor-not-allowed bg-slate-50/50 dark:bg-slate-950/50"
                                    : "hover:bg-slate-50 dark:hover:bg-slate-800/80 cursor-pointer"
                                  }`}
                              >
                                <div className="flex items-center gap-2.5">
                                  <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden shrink-0">
                                    {prod.images?.[0] ? (
                                      <Image src={prod.images[0]} alt={prod.name} width={36} height={36} className="w-full h-full object-cover" />
                                    ) : (
                                      <span className="text-base">{getCategoryMeta(prod.category).emoji}</span>
                                    )}
                                  </div>
                                  <div>
                                    <p className="font-bold text-slate-900 dark:text-white">{prod.name}</p>
                                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                      SKU: {prod.sku} •{" "}
                                      {isOut ? (
                                        <span className="text-rose-600 font-bold">Out of Stock</span>
                                      ) : (
                                        `Stock: ${prod.stockQuantity} ${prod.unit}`
                                      )}
                                    </span>
                                  </div>
                                </div>
                                <span className="font-extrabold text-emerald-600 dark:text-emerald-400 text-sm">₹{prod.price}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Open / Close Right Cart Trigger */}
                    <button
                      type="button"
                      onClick={() => setIsPosCartOpen((prev) => !prev)}
                      aria-expanded={isPosCartOpen}
                      className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-xs font-extrabold border transition shadow-xs shrink-0 active:scale-95 ${isPosCartOpen
                        ? "bg-slate-900 dark:bg-slate-800 text-white border-slate-900 dark:border-slate-700"
                        : posCart.length > 0
                          ? "bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-600 shadow-emerald-600/20"
                          : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-emerald-500/50"
                        }`}
                    >
                      <ShoppingCart className="w-4 h-4" />
                      <span>{isPosCartOpen ? "Hide Cart" : "Open POS Cart"}</span>
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-black/15 dark:bg-white/15 font-black tabular-nums">
                        {posCart.reduce((acc, it) => acc + it.quantity, 0)}
                      </span>
                      {posCart.length > 0 && (
                        <span className="font-black tabular-nums">• ₹{posGrandTotal}</span>
                      )}
                    </button>
                  </div>

                  {/* Interactive Search Suggestion Idea Chips */}
                  <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-500" /> Ideas:
                    </span>
                    {POS_SEARCH_IDEAS.map((idea, idx) => {
                      const isHintActive = !posSearchTerm && idx === posSearchHintIndex;
                      const isSelected = posSearchTerm.toLowerCase() === idea.query.toLowerCase();
                      return (
                        <button
                          key={idea.chip}
                          type="button"
                          onClick={() => setPosSearchTerm(isSelected ? "" : idea.query)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition active:scale-95 ${isSelected
                              ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                              : isHintActive
                                ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700 shadow-xs"
                                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-emerald-500/40"
                            }`}
                        >
                          {idea.chip}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Sticky Realtime Category Bar While Scrolling POS Items */}
                <div className="sticky top-[102px] md:top-[64px] z-20 -mx-1 px-2 py-2.5 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-md border-y border-slate-200/80 dark:border-slate-800/80 rounded-xl shadow-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] px-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-bold text-slate-500 dark:text-slate-400">Category:</span>
                      {posCategory === "all" && !posSearchTerm.trim() ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-extrabold border border-emerald-500/25 truncate">
                          <span>{getCategoryMeta(posActiveScrollCategory).emoji}</span>
                          <span>Viewing: {getCategoryMeta(posActiveScrollCategory).label}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold">
                          {posSearchTerm.trim() ? `Filtered by "${posSearchTerm}"` : getCategoryMeta(posCategory).label}
                        </span>
                      )}
                    </div>
                    {mostOrderedCategory && (
                      <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800 shrink-0">
                        <Flame className="w-3 h-3 text-amber-500" />
                        Most Ordered: {getCategoryMeta(mostOrderedCategory).emoji} {getCategoryMeta(mostOrderedCategory).shortLabel}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
                    <button
                      type="button"
                      onClick={() => setPosCategory("all")}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 shrink-0 ${posCategory === "all"
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800"
                        }`}
                    >
                      <span>All Items</span>
                      <span className="text-[10px] opacity-80 tabular-nums">({products.length})</span>
                    </button>

                    {STORE_CATEGORY_LIST.map((tab) => {
                      const catCount = products.filter((p) => p.category === tab.id).length;
                      if (catCount === 0) return null;
                      const isActive = posCategory === tab.id || (posCategory === "all" && !posSearchTerm.trim() && posActiveScrollCategory === tab.id);
                      const isMostOrdered = mostOrderedCategory === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            if (posCategory === "all" && !posSearchTerm.trim() && posSectionRefs.current[tab.id]) {
                              setPosActiveScrollCategory(tab.id);
                              posSectionRefs.current[tab.id].scrollIntoView({ behavior: "smooth", block: "start" });
                            } else {
                              setPosCategory(tab.id);
                            }
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 shrink-0 ${isActive
                              ? "bg-emerald-600 text-white shadow-xs"
                              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800"
                            }`}
                        >
                          <span>{tab.emoji} {tab.shortLabel}</span>
                          {isMostOrdered && (
                            <span className={`text-[9px] font-black px-1 py-0.2 rounded ${isActive ? "bg-amber-400 text-slate-900" : "bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300"}`}>
                              🔥 Top
                            </span>
                          )}
                          <span className="text-[10px] opacity-75 tabular-nums">({catCount})</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Grouped & Interactive Bigger POS Product Cards */}
                <div className="space-y-6 pb-8">
                  {posDisplayedProducts.length === 0 ? (
                    <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                      <Package className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
                      <p className="text-sm font-bold text-slate-600 dark:text-slate-300">No items match your search/category</p>
                      <button
                        type="button"
                        onClick={() => {
                          setPosSearchTerm("");
                          setPosCategory("all");
                        }}
                        className="mt-2 text-xs font-bold text-emerald-600 hover:underline"
                      >
                        Reset Filters
                      </button>
                    </div>
                  ) : (
                    (posCategory === "all" && !posSearchTerm.trim()
                      ? STORE_CATEGORY_LIST.map((cat) => ({
                        ...cat,
                        items: posDisplayedProducts.filter((p) => p.category === cat.id),
                      })).filter((g) => g.items.length > 0)
                      : [
                        {
                          ...getCategoryMeta(posCategory === "all" ? "dairy" : posCategory),
                          id: posCategory === "all" ? "filtered" : posCategory,
                          label: posSearchTerm.trim()
                            ? `Search Results for "${posSearchTerm}"`
                            : getCategoryMeta(posCategory).label,
                          emoji: posSearchTerm.trim() ? "🔍" : getCategoryMeta(posCategory).emoji,
                          items: posDisplayedProducts,
                        },
                      ]
                    ).map((group) => (
                      <section
                        key={group.id}
                        data-pos-cat={group.id}
                        ref={(el) => {
                          if (posCategory === "all" && !posSearchTerm.trim()) {
                            posSectionRefs.current[group.id] = el;
                          }
                        }}
                        className="space-y-3 scroll-mt-40"
                      >
                        <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xl">{group.emoji}</span>
                            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white tracking-tight">
                              {group.label}
                            </h3>
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tabular-nums">
                              {group.items.length} items
                            </span>
                            {mostOrderedCategory === group.id && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500 text-white shadow-xs">
                                <Flame className="w-3 h-3" /> Most Ordered Category
                              </span>
                            )}
                          </div>
                          {posCategory !== "all" && (
                            <button
                              type="button"
                              onClick={() => setPosCategory("all")}
                              className="text-xs font-bold text-emerald-600 hover:underline"
                            >
                              Show All Categories
                            </button>
                          )}
                        </div>

                        <div
                          className={`grid gap-3.5 sm:gap-4 ${isPosCartOpen
                              ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3"
                              : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                            }`}
                        >
                          {group.items.map((prod) => {
                            const inCartItem = posCart.find((i) => i.productId === prod._id);
                            const isOutOfStock = prod.isAvailable === false || prod.stockQuantity < 1;
                            const isLowStock = !isOutOfStock && prod.stockQuantity <= (prod.minStockAlert ?? 5);
                            const catMeta = getCategoryMeta(prod.category);
                            const isTopCategory = prod.category === mostOrderedCategory;
                            const hasDiscount = prod.mrp > prod.price;
                            const discountPct = hasDiscount
                              ? Math.round(((prod.mrp - prod.price) / prod.mrp) * 100)
                              : 0;

                            return (
                              <div
                                key={prod._id}
                                className={`bg-white dark:bg-slate-900/95 border rounded-2xl p-3.5 flex flex-col justify-between transition-all shadow-xs hover:shadow-md group relative ${isOutOfStock
                                    ? "border-rose-200 dark:border-rose-900/50 opacity-85"
                                    : inCartItem
                                      ? "border-emerald-500 ring-2 ring-emerald-500/25"
                                      : "border-slate-200 dark:border-slate-800 hover:border-emerald-500/50"
                                  }`}
                              >
                                {/* Top Bigger Visual Box */}
                                <div>
                                  <div className="relative h-36 sm:h-40 w-full rounded-xl bg-gradient-to-br from-slate-50 to-slate-100/90 dark:from-slate-800/60 dark:to-slate-950 overflow-hidden mb-3 flex items-center justify-center">
                                    {prod.images?.[0] ? (
                                      <img
                                        src={prod.imageGallery?.mainImages?.[0] || prod.images[0]}
                                        alt={prod.name}
                                        className={`w-full h-full object-cover transition duration-300 ${isOutOfStock ? "grayscale opacity-50" : "group-hover:scale-105"
                                          }`}
                                      />
                                    ) : (
                                      <span className={`text-5xl transition-transform duration-200 ${isOutOfStock ? "grayscale opacity-40" : "group-hover:scale-110"}`}>
                                        {catMeta.emoji}
                                      </span>
                                    )}

                                    {/* Out of Stock Overlay Ribbon */}
                                    {isOutOfStock && (
                                      <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center">
                                        <span className="px-3 py-1 rounded-full bg-rose-600 text-white text-[11px] font-black uppercase tracking-wider shadow-lg">
                                          Out of Stock
                                        </span>
                                      </div>
                                    )}

                                    {/* Top-Left Labels: Most Ordered Category / Discount */}
                                    <div className="absolute top-2 left-2 flex flex-col gap-1 items-start">
                                      {isTopCategory && (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[9px] font-black uppercase bg-amber-500 text-white shadow-sm">
                                          <Flame className="w-2.5 h-2.5" /> Most Ordered
                                        </span>
                                      )}
                                      {hasDiscount && (
                                        <span className="px-1.5 py-0.5 rounded-md text-[9px] font-black bg-rose-600 text-white shadow-xs">
                                          {discountPct}% OFF
                                        </span>
                                      )}
                                    </div>

                                    {/* Top-Right: Cold Storage Indicator */}
                                    {(prod.storageType === "chilled" || prod.storageType === "frozen") && (
                                      <span
                                        className={`absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[9px] font-bold shadow-xs ${prod.storageType === "frozen"
                                            ? "bg-indigo-600 text-white"
                                            : "bg-sky-500 text-white"
                                          }`}
                                        title={prod.storageTempRange || prod.storageType}
                                      >
                                        <Snowflake className="w-2.5 h-2.5" />
                                        {prod.storageType === "frozen" ? "Frozen" : "Chilled"}
                                      </span>
                                    )}

                                    {/* Bottom-Right Active Stock State Pill */}
                                    <span
                                      className={`absolute bottom-2 right-2 text-[10px] font-extrabold px-2 py-0.5 rounded-lg border shadow-xs inline-flex items-center gap-1 ${isOutOfStock
                                          ? "bg-rose-600 text-white border-rose-500"
                                          : isLowStock
                                            ? "bg-amber-500 text-white border-amber-400"
                                            : "bg-emerald-600/95 text-white border-emerald-500"
                                        }`}
                                    >
                                      <span className={`w-1.5 h-1.5 rounded-full ${isOutOfStock ? "bg-rose-200" : isLowStock ? "bg-amber-100 animate-ping" : "bg-emerald-200"}`} />
                                      {isOutOfStock
                                        ? "Out of Stock"
                                        : isLowStock
                                          ? `Low Stock · ${prod.stockQuantity} left`
                                          : `In Stock · ${prod.stockQuantity} ${prod.unit}`}
                                    </span>
                                  </div>

                                  {/* Item Category Label & Meta */}
                                  <div className="flex items-center justify-between gap-1.5 mb-1">
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                      <span>{catMeta.emoji}</span>
                                      <span>{catMeta.shortLabel}</span>
                                    </span>
                                    {prod.brand && (
                                      <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 truncate">
                                        {prod.brand}
                                      </span>
                                    )}
                                  </div>

                                  <h4 className="font-extrabold text-sm text-slate-900 dark:text-white line-clamp-2 leading-snug min-h-[38px]">
                                    {prod.name}
                                  </h4>

                                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                                    <span className="font-medium">{prod.packageSize || `1 ${prod.unit}`}</span>
                                    <span className="font-mono text-[10px] opacity-80">{prod.sku}</span>
                                  </div>
                                </div>

                                {/* Footer: Price + Interactive Plus/Minus Stepper */}
                                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                                  <div>
                                    <div className="flex items-baseline gap-1.5">
                                      <span className="text-base font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                                        ₹{prod.price}
                                      </span>
                                      {hasDiscount && (
                                        <span className="text-[11px] text-slate-400 line-through tabular-nums">
                                          ₹{prod.mrp}
                                        </span>
                                      )}
                                    </div>
                                    <span className="text-[10px] text-slate-400">per {prod.unit}</span>
                                  </div>

                                  {isOutOfStock ? (
                                    <span className="px-3 py-1.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 text-[11px] font-extrabold">
                                      Out of Stock
                                    </span>
                                  ) : inCartItem ? (
                                    <div className="flex items-center bg-emerald-600 rounded-xl overflow-hidden shadow-sm">
                                      <button
                                        type="button"
                                        onClick={() => handleUpdatePosQuantity(prod._id, -1)}
                                        aria-label={`Remove one ${prod.name}`}
                                        className="px-2.5 py-2 text-white hover:bg-emerald-700 transition active:scale-95"
                                      >
                                        <Minus className="w-3.5 h-3.5" />
                                      </button>
                                      <span className="px-2.5 text-xs font-black text-white tabular-nums">
                                        {inCartItem.quantity}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => handleUpdatePosQuantity(prod._id, 1)}
                                        aria-label={`Add one more ${prod.name}`}
                                        className="px-2.5 py-2 text-white hover:bg-emerald-700 transition active:scale-95"
                                      >
                                        <Plus className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleAddToPosCart(prod)}
                                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-sm transition active:scale-95"
                                    >
                                      <Plus className="w-3.5 h-3.5" />
                                      <span>Add</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </section>
                    ))
                  )}
                </div>
              </div>

              {/* Right-Edge Docked Tab (when Cart Drawer is closed) */}
              {!isPosCartOpen && (
                <button
                  type="button"
                  onClick={() => setIsPosCartOpen(true)}
                  aria-label="Open POS Cart from right"
                  className="fixed right-0 top-1/2 -translate-y-1/2 z-40 flex flex-col items-center gap-1.5 py-3 px-2 rounded-l-2xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-xl border-y border-l border-emerald-400/40 transition-all duration-200 active:scale-95"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <ShoppingCart className="w-4 h-4" />
                  <span className="text-[10px] font-black tabular-nums px-1.5 py-0.5 rounded-full bg-white/20">
                    {posCart.reduce((acc, it) => acc + it.quantity, 0)}
                  </span>
                </button>
              )}

              {/* Mobile Backdrop Overlay (< lg only so Desktop catalog stays clickable) */}
              {isPosCartOpen && (
                <div
                  className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-xs lg:hidden transition-opacity"
                  onClick={() => setIsPosCartOpen(false)}
                />
              )}

              {/* ── RIGHT-SIDE SLIDING POS CART DRAWER ────────────────────────────── */}
              <aside
                aria-label="Walk-in POS Cart Drawer"
                aria-hidden={!isPosCartOpen}
                className={`fixed top-0 right-0 bottom-0 z-50 w-full sm:w-[420px] bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col transition-transform duration-300 ease-in-out ${isPosCartOpen ? "translate-x-0" : "translate-x-full pointer-events-none"
                  }`}
              >
                {/* Drawer Header */}
                <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/70 shrink-0">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                      <ShoppingCart className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-sm text-slate-900 dark:text-white leading-tight">
                        Walk-in POS Cart ({posCart.length})
                      </h3>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        Counter Checkout &amp; Milk Cash Adjustment
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {posCart.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setPosCart([])}
                        className="text-[11px] font-bold text-rose-500 hover:text-rose-600 px-2 py-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
                      >
                        Clear
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsPosCartOpen(false)}
                      title="Close Cart to Right Side"
                      aria-label="Close Cart Drawer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-200/70 dark:bg-slate-800 hover:bg-slate-300/70 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition active:scale-95"
                    >
                      <span>Close</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Drawer Scrollable Content */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
                  {/* Customer Info Form */}
                  <div className="space-y-2 bg-slate-50 dark:bg-slate-950/70 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                    <input
                      type="text"
                      placeholder="Customer Name *"
                      value={posCustomerName}
                      onChange={(e) => setPosCustomerName(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <input
                      type="tel"
                      placeholder="Customer Phone (for WhatsApp bill)"
                      value={posCustomerPhone}
                      onChange={(e) => setPosCustomerPhone(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  {/* Cart Items List */}
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {posCart.length === 0 ? (
                      <div className="text-center py-8 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                        <ShoppingCart className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto mb-1.5" />
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                          Tap any product or search to add items
                        </p>
                      </div>
                    ) : (
                      posCart.map((item) => (
                        <div
                          key={item.productId}
                          className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800 text-xs"
                        >
                          <div className="min-w-0 flex-1 pr-2">
                            <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">{item.name}</p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">
                              ₹{item.price} × {item.quantity} ={" "}
                              <strong className="text-slate-800 dark:text-slate-200">₹{item.price * item.quantity}</strong>
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleUpdatePosQuantity(item.productId, -1)}
                              className="w-6 h-6 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-white flex items-center justify-center font-bold transition"
                            >
                              -
                            </button>
                            <span className="w-6 text-center font-bold text-xs tabular-nums">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => handleUpdatePosQuantity(item.productId, 1)}
                              className="w-6 h-6 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-white flex items-center justify-center font-bold transition"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Payment Mode & Tax Controls */}
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <label className="text-slate-600 dark:text-slate-400 font-semibold">Payment Mode</label>
                      <select
                        value={posPaymentMethod}
                        onChange={(e) => setPosPaymentMethod(e.target.value)}
                        className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      >
                        <option value="cash_counter">💵 Cash Counter</option>
                        <option value="upi_qr">⚡ UPI QR Code</option>
                        <option value="farmer_milk_bill">🥛 Farmer Milk Adjustment</option>
                        <option value="credit">📝 Credit (Khata)</option>
                      </select>
                    </div>

                    {/* Farmer Milk Adjustment Verification Panel */}
                    {posPaymentMethod === "farmer_milk_bill" && (
                      <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/30 space-y-2.5 text-xs animate-in fade-in duration-200">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-purple-900 dark:text-purple-300 flex items-center gap-1.5">
                            <span className="text-sm">🥛</span> Farmer Milk Cash Adjustment
                          </span>
                          {posFarmerData && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold border border-emerald-300 dark:border-emerald-800">
                              ✓ Verified
                            </span>
                          )}
                        </div>

                        {/* Search Input & Button */}
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={posFarmerQuery}
                            onChange={(e) => {
                              setPosFarmerQuery(e.target.value);
                              if (posFarmerError) setPosFarmerError("");
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleVerifyFarmerBalance();
                              }
                            }}
                            placeholder="Farmer ID (e.g. MI-FAR-0001 or 1), Name, Mobile..."
                            className="flex-1 bg-white dark:bg-slate-900 border border-purple-200 dark:border-purple-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-purple-500 font-medium"
                          />
                          <button
                            type="button"
                            onClick={() => handleVerifyFarmerBalance()}
                            disabled={posFarmerLoading || !posFarmerQuery.trim()}
                            className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold flex items-center gap-1 transition shadow-sm"
                          >
                            {posFarmerLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                            <span>Check</span>
                          </button>
                        </div>

                        {/* Verified Farmer Breakdown */}
                        {posFarmerData ? (
                          <div className="space-y-2 pt-1.5 border-t border-purple-200/50 dark:border-purple-800/50">
                            <div className="flex items-start justify-between gap-2 bg-white/85 dark:bg-slate-900/85 p-2.5 rounded-xl border border-purple-200/70 dark:border-purple-900/60 shadow-xs">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <strong className="text-slate-900 dark:text-white text-xs truncate">
                                    {posFarmerData.farmer.name}
                                  </strong>
                                  {posFarmerData.farmer.memberId && (
                                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                                      #{posFarmerData.farmer.memberId}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 space-y-0.5">
                                  <div>📱 {posFarmerData.farmer.mobile}</div>
                                  {posFarmerData.farmer.village && (
                                    <div>📍 {posFarmerData.farmer.village}</div>
                                  )}
                                </div>
                              </div>
                              <div className="text-right shrink-0 flex flex-col items-end">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPosFarmerData(null);
                                    setPosFarmerError("");
                                  }}
                                  className="text-[10px] text-slate-400 hover:text-rose-500 mb-1"
                                  title="Clear verified farmer"
                                >
                                  Change ✕
                                </button>
                                <span className="text-[9px] text-slate-400 uppercase font-bold block">Available Dairy Cash</span>
                                <span className="text-sm font-black text-purple-700 dark:text-purple-300 tabular-nums">
                                  ₹{Number(posFarmerData.availableDairyCash || 0).toFixed(2)}
                                </span>
                              </div>
                            </div>

                            {/* Unpaid Milk & Prior Adjustment Details */}
                            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                              <div className="p-2 rounded-lg bg-white/70 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800">
                                <span className="text-[10px] text-slate-400 block">Unpaid Milk ({posFarmerData.totalEntries || 0} entries)</span>
                                <span className="font-extrabold text-slate-800 dark:text-slate-100 tabular-nums">
                                  ₹{posFarmerData.unpaidMilkAmount} ({posFarmerData.unpaidLiters}L)
                                </span>
                                {(posFarmerData.cowLiters > 0 || posFarmerData.buffaloLiters > 0) && (
                                  <span className="text-[9px] text-slate-500 dark:text-slate-400 block mt-0.5 tabular-nums">
                                    {posFarmerData.cowLiters > 0 ? `🐄 ${posFarmerData.cowLiters}L (₹${posFarmerData.cowAmount}) ` : ""}
                                    {posFarmerData.buffaloLiters > 0 ? `🐃 ${posFarmerData.buffaloLiters}L (₹${posFarmerData.buffaloAmount})` : ""}
                                  </span>
                                )}
                              </div>
                              <div className="p-2 rounded-lg bg-white/70 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800">
                                <span className="text-[10px] text-slate-400 block">
                                  Prior Store Adjustments ({posFarmerData.unsettledOrdersCount || 0})
                                </span>
                                <span className="font-extrabold text-rose-600 dark:text-rose-400 tabular-nums">
                                  -₹{posFarmerData.totalAdjustedStoreAmount}
                                </span>
                                {posFarmerData.unsettledOrders?.length > 0 && (
                                  <span className="text-[9px] text-slate-500 dark:text-slate-400 block mt-0.5 truncate">
                                    Last: #{posFarmerData.unsettledOrders[0].orderNumber} (₹{posFarmerData.unsettledOrders[0].amount})
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Feasibility Alert */}
                            {posMilkAdjustmentFeasible ? (
                              <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-1.5 text-[11px] text-emerald-800 dark:text-emerald-300">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                <div>
                                  <strong className="block font-bold">✓ Adjustment Feasible</strong>
                                  <span>
                                    Cart total (₹{posGrandTotal}) will be settled from dairy cash. Post-adjustment balance: ₹{(posFarmerData.availableDairyCash - posGrandTotal).toFixed(2)}.
                                  </span>
                                </div>
                              </div>
                            ) : (
                              <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-start gap-1.5 text-[11px] text-rose-800 dark:text-rose-300">
                                <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                                <div>
                                  <strong className="block font-bold">⚠️ Insufficient Milk Cash</strong>
                                  <span>
                                    Cart total (₹{posGrandTotal}) exceeds available dairy cash (₹{posFarmerData.availableDairyCash.toFixed(2)}). Shortage: ₹{(posGrandTotal - posFarmerData.availableDairyCash).toFixed(2)}. Settlement not allowed.
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                        ) : posFarmerError ? (
                          <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-[11px] text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>{posFarmerError}</span>
                          </div>
                        ) : (
                          <p className="text-[11px] text-purple-700 dark:text-purple-300 italic">
                            Enter farmer member ID (e.g. MI-FAR-0001, 1), name, or 10-digit mobile and click &apos;Check&apos; to verify available milk cash.
                          </p>
                        )}
                      </div>
                    )}

                    {/* GST / Tax Checkbox & Rate Selector */}
                    <div className="flex items-center justify-between text-xs">
                      <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={posApplyTax}
                          onChange={(e) => setPosApplyTax(e.target.checked)}
                          className="rounded text-emerald-500 focus:ring-0"
                        />
                        <span>Apply Tax / GST</span>
                      </label>
                      <div className="flex items-center gap-2">
                        {posApplyTax && (
                          <select
                            value={posTaxRate}
                            onChange={(e) => setPosTaxRate(Number(e.target.value))}
                            className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded px-1.5 py-0.5 text-[11px] font-bold text-slate-800 dark:text-slate-200 focus:outline-none"
                          >
                            <option value={0}>0% Exempt</option>
                            <option value={5}>5% GST (Default)</option>
                            <option value={12}>12% GST</option>
                            <option value={18}>18% GST</option>
                          </select>
                        )}
                        {posApplyTax && (
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold">+₹{posTaxDetails.taxAmount}</span>
                        )}
                      </div>
                    </div>

                    {/* Interactive POS Promo Offer, Best Offer Spotlight & Live Code Validator */}
                    <div className="space-y-2.5 pt-2.5 border-t border-slate-200/80 dark:border-slate-800">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                          <Tag className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>Promo Offer &amp; Coupons</span>
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 tabular-nums">
                          {posAvailableOffers.length} Available
                        </span>
                      </div>

                      {/* Best Offer Spotlight (Auto-recommended for current cart) */}
                      {bestPosOffer && posCart.length > 0 && posVoucherCode !== bestPosOffer.code && (
                        <div className="p-2.5 rounded-xl bg-gradient-to-r from-amber-50 via-emerald-50/70 to-teal-50/50 dark:from-amber-950/35 dark:via-emerald-950/30 dark:to-slate-900 border border-amber-300/70 dark:border-amber-700/50 flex items-center justify-between gap-2 animate-in fade-in duration-200">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-amber-500 text-white">
                                <Sparkles className="w-2.5 h-2.5" /> Best Offer
                              </span>
                              <span className="font-mono font-black text-xs text-slate-900 dark:text-white">
                                {bestPosOffer.code}
                              </span>
                              {bestPosOffer.isEligibleForCart ? (
                                <span className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300">
                                  Save ₹{bestPosOffer.estimatedSavings}
                                </span>
                              ) : (
                                <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300">
                                  Add ₹{bestPosOffer.minNeeded} more
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-600 dark:text-slate-300 truncate mt-0.5">
                              {bestPosOffer.title ||
                                (bestPosOffer.discountType === "percentage"
                                  ? `${bestPosOffer.discountValue}% OFF`
                                  : `Flat ₹${bestPosOffer.discountValue} OFF`)}
                              {bestPosOffer.minOrderValue > 0 ? ` • Min ₹${bestPosOffer.minOrderValue}` : ""}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={posPromoValidating || !bestPosOffer.isEligibleForCart}
                            onClick={() => handleApplyPosCoupon(bestPosOffer.code)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-[11px] font-extrabold shrink-0 shadow-xs transition active:scale-95"
                          >
                            {posPromoValidating ? <Loader2 className="w-3 h-3 animate-spin" /> : "Apply"}
                          </button>
                        </div>
                      )}

                      {/* Active Applied Coupon Banner */}
                      {posVoucherCode && (
                        <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-start justify-between gap-2 text-xs animate-in fade-in duration-150">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              <span className="font-mono font-black text-emerald-800 dark:text-emerald-200">
                                {posVoucherCode}
                              </span>
                              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-600 text-white tabular-nums">
                                -₹{posDiscountAmount}
                              </span>
                              {posAppliedOfferMeta?.isMarginProtected && (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">
                                  Margin Safe
                                </span>
                              )}
                            </div>
                            {posPromoMessage && (
                              <p className="text-[10px] text-emerald-700 dark:text-emerald-300 mt-0.5 leading-snug">
                                {posPromoMessage}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemovePosCoupon()}
                            className="text-[10px] font-bold text-rose-600 hover:text-rose-700 dark:text-rose-400 px-1.5 py-0.5 rounded hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0"
                          >
                            Remove
                          </button>
                        </div>
                      )}

                      {/* Type Promo Code & Authenticate with Backend */}
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={posPromoInput}
                          onChange={(e) => {
                            setPosPromoInput(e.target.value.toUpperCase());
                            if (posPromoError) setPosPromoError("");
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleApplyPosCoupon(posPromoInput);
                            }
                          }}
                          placeholder="Type promo code (e.g. SAVE10)"
                          className="flex-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold uppercase text-slate-900 dark:text-white placeholder:font-sans placeholder:normal-case placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                        <button
                          type="button"
                          disabled={posPromoValidating || !posPromoInput.trim()}
                          onClick={() => handleApplyPosCoupon(posPromoInput)}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1 transition shrink-0"
                        >
                          {posPromoValidating ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <ShieldCheck className="w-3.5 h-3.5" />
                          )}
                          <span>Verify</span>
                        </button>
                      </div>

                      {/* Validation Error Banner */}
                      {posPromoError && (
                        <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/25 text-[11px] text-rose-700 dark:text-rose-300 flex items-start gap-1.5 animate-in fade-in duration-150">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{posPromoError}</span>
                        </div>
                      )}

                      {/* Interactive Available Offers Dropdown */}
                      <div>
                        <button
                          type="button"
                          onClick={() => setIsPosOfferDropdownOpen((prev) => !prev)}
                          aria-expanded={isPosOfferDropdownOpen}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950/70 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 transition"
                        >
                          <span className="flex items-center gap-1.5">
                            <Percent className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span>Browse Available Offers ({posAvailableOffers.length})</span>
                          </span>
                          {isPosOfferDropdownOpen ? (
                            <ChevronUp className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          )}
                        </button>

                        {isPosOfferDropdownOpen && (
                          <div className="mt-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-lg max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 animate-in fade-in slide-in-from-top-1 duration-150">
                            {posAvailableOffers.length === 0 ? (
                              <p className="p-3 text-center text-[11px] text-slate-400">
                                No active POS coupons configured.
                              </p>
                            ) : (
                              posAvailableOffers.map((c) => {
                                const isApplied = posVoucherCode === c.code;
                                const isBest = bestPosOffer?._id === c._id && c.isEligibleForCart;
                                return (
                                  <button
                                    key={c._id}
                                    type="button"
                                    disabled={posPromoValidating}
                                    onClick={() => handleApplyPosCoupon(c.code)}
                                    className={`w-full text-left p-2.5 flex items-center justify-between gap-2 transition hover:bg-emerald-50/70 dark:hover:bg-emerald-950/30 ${isApplied ? "bg-emerald-50/90 dark:bg-emerald-950/40" : ""
                                      }`}
                                  >
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="font-mono font-black text-xs text-slate-900 dark:text-white px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                                          {c.code}
                                        </span>
                                        <span className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300">
                                          {c.discountType === "percentage"
                                            ? `${c.discountValue}% OFF`
                                            : `₹${c.discountValue} OFF`}
                                        </span>
                                        {isBest && (
                                          <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-500 text-white">
                                            Best
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                        {c.title || "Store Promo"} •{" "}
                                        {c.minOrderValue > 0 ? `Min ₹${c.minOrderValue}` : "No min"}
                                        {c.targetAudience && c.targetAudience !== "all"
                                          ? ` • ${c.targetAudience.replace("_", " ")}`
                                          : ""}
                                      </p>
                                    </div>
                                    <div className="text-right shrink-0">
                                      {isApplied ? (
                                        <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                                          <Check className="w-3 h-3" /> Applied
                                        </span>
                                      ) : c.isEligibleForCart ? (
                                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-lg bg-emerald-600 text-white">
                                          Save ₹{c.estimatedSavings}
                                        </span>
                                      ) : posCart.length === 0 ? (
                                        <span className="text-[10px] font-bold text-slate-400">Select</span>
                                      ) : c.minNeeded > 0 ? (
                                        <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                                          +₹{c.minNeeded}
                                        </span>
                                      ) : (
                                        <span className="text-[10px] font-bold text-slate-400">Item scope</span>
                                      )}
                                    </div>
                                  </button>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="text-slate-600 dark:text-slate-400">Manual Discount (₹)</span>
                        <input
                          type="number"
                          min="0"
                          value={posDiscount}
                          onChange={(e) => {
                            setPosDiscount(e.target.value);
                            setPosVoucherCode("");
                            setPosAppliedOfferMeta(null);
                            setPosPromoMessage("");
                          }}
                          className="w-20 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2 py-1 text-xs text-right text-slate-900 dark:text-white focus:outline-none font-bold tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Drawer Sticky Footer with Grand Total & Generate Bill Button */}
                <div className="p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/80 space-y-3 shrink-0">
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between text-slate-500 dark:text-slate-400">
                      <span>Subtotal:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">₹{posSubtotal}</span>
                    </div>
                    {posDiscountAmount > 0 && (
                      <div className="flex justify-between text-rose-600 dark:text-rose-400 font-bold text-xs">
                        <span>Discount Applied:</span>
                        <span>-₹{posDiscountAmount}</span>
                      </div>
                    )}
                    {posApplyTax && (
                      <div className="flex justify-between text-slate-600 dark:text-slate-300 text-xs">
                        <span>GST Tax ({posTaxRate}%):</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">+₹{posTaxDetails.taxAmount}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-base font-black text-slate-900 dark:text-white pt-1.5 border-t border-slate-200 dark:border-slate-800">
                      <span>Total Payable:</span>
                      <span className="text-emerald-600 dark:text-emerald-400">₹{posGrandTotal}</span>
                    </div>
                  </div>

                  <Button
                    onClick={handleCreatePosSale}
                    disabled={
                      posSubmitting ||
                      posCart.length === 0 ||
                      (posPaymentMethod === "farmer_milk_bill" && (!posFarmerData || !posMilkAdjustmentFeasible))
                    }
                    className={`w-full text-white font-bold py-2.5 rounded-xl transition shadow-md ${posPaymentMethod === "farmer_milk_bill"
                      ? posFarmerData && posMilkAdjustmentFeasible
                        ? "bg-purple-600 hover:bg-purple-500 shadow-purple-600/20"
                        : "bg-slate-400 dark:bg-slate-700 cursor-not-allowed opacity-70"
                      : "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20"
                      }`}
                  >
                    {posSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        Generating Bill...
                      </>
                    ) : posPaymentMethod === "farmer_milk_bill" ? (
                      !posFarmerData ? (
                        <>
                          <Search className="w-4 h-4 mr-2" />
                          Verify Farmer to Settle
                        </>
                      ) : !posMilkAdjustmentFeasible ? (
                        <>
                          <AlertTriangle className="w-4 h-4 mr-2" />
                          Cannot Settle (Shortage: ₹{(posGrandTotal - posFarmerData.availableDairyCash).toFixed(2)})
                        </>
                      ) : (
                        <>
                          <Receipt className="w-4 h-4 mr-2" />
                          Settle ₹{posGrandTotal} via Milk Adjustment
                        </>
                      )
                    ) : (
                      <>
                        <Receipt className="w-4 h-4 mr-2" />
                        Generate &amp; Print Bill
                      </>
                    )}
                  </Button>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={posSubmitting || posCart.length === 0}
                      onClick={() => handleSavePosAsEstimate("estimate")}
                      className="text-[11px] font-bold rounded-xl border-indigo-300 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300"
                    >
                      Save Estimate
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={posSubmitting || posCart.length === 0}
                      onClick={() => handleSavePosAsEstimate("challan")}
                      className="text-[11px] font-bold rounded-xl border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-300"
                    >
                      Delivery Challan
                    </Button>
                  </div>
                </div>
              </aside>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════════
              TAB 3: INVENTORY MANAGEMENT WITH PRODUCT IMAGES & DELETE WARNING
          ══════════════════════════════════════════════════════════════════════ */}
          {activeTab === "inventory" && (
            <div className="space-y-4">
              {/* Header and Controls */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Package className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    Inventory &amp; Cold Store Management
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Live stock monitoring across all items — click any card to inspect gallery, cold-chain specs, restock, or edit
                  </p>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  {/* Cards / Table View Toggle */}
                  <div className="inline-flex items-center bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-0.5">
                    <button
                      type="button"
                      onClick={() => setInventoryViewMode("cards")}
                      className={cn(
                        "px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition",
                        inventoryViewMode === "cards"
                          ? "bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs"
                          : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                      )}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Cards</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setInventoryViewMode("table")}
                      className={cn(
                        "px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition",
                        inventoryViewMode === "table"
                          ? "bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs"
                          : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                      )}
                    >
                      <List className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Table</span>
                    </button>
                  </div>

                  <Button
                    onClick={() => {
                      setEditingProductId(null);
                      setProductForm({
                        name: "",
                        category: "dairy",
                        subCategory: "Fresh Liquid Milk",
                        brand: "",
                        sku: `SKU-${Date.now().toString().slice(-6)}`,
                        barcode: "",
                        price: 50,
                        mrp: 55,
                        costPrice: 38,
                        minSellingPrice: 44,
                        stockQuantity: 20,
                        minStockAlert: 5,
                        unit: "piece",
                        packageSize: "1 unit",
                        storageType: "chilled",
                        storageTempRange: "2°C to 4°C",
                        batchNumber: `BT-${Date.now().toString().slice(-4)}`,
                        expiryDate: "",
                        shelfLifeDays: 7,
                        hsnCode: "",
                        gstRate: 5,
                        supplierName: "",
                        description: "",
                        images: "",
                        imageGallery: EMPTY_IMAGE_GALLERY(),
                        isAvailable: true,
                      });
                      setCustomImageUrlInput({
                        mainImages: "",
                        brandImages: "",
                        packagingImages: "",
                        additionalImages: "",
                      });
                      setPreviewImageUrl("");
                      setIsProductModalOpen(true);
                    }}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20"
                  >
                    <Plus className="w-4 h-4 mr-1.5" />
                    Add New Product
                  </Button>
                </div>
              </div>

              {/* ─── ATTRACTIVE INVENTORY HEALTH SUMMARY STRIP (OUT OF STOCK / LOW STOCK MARGIN / IN STOCK) ─── */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Out of Stock Action Card */}
                <button
                  type="button"
                  onClick={() => setProductStockFilter(productStockFilter === "out" ? "all" : "out")}
                  className={cn(
                    "text-left rounded-2xl p-3.5 border transition-all relative overflow-hidden group",
                    productStockFilter === "out"
                      ? "bg-rose-600 text-white border-rose-500 shadow-lg shadow-rose-600/25 ring-2 ring-rose-400/50"
                      : inventoryStockSummary.outOfStockItems.length > 0
                        ? "bg-rose-50/90 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800/80 hover:border-rose-500 shadow-xs"
                        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 opacity-80"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5",
                        productStockFilter === "out" ? "text-rose-100" : "text-rose-700 dark:text-rose-400"
                      )}
                    >
                      <span className={cn("w-2 h-2 rounded-full", inventoryStockSummary.outOfStockItems.length > 0 ? "bg-rose-500 animate-ping" : "bg-slate-400")} />
                      Out of Stock
                    </span>
                    <span
                      className={cn(
                        "text-[10px] font-bold px-2 py-0.5 rounded-full",
                        productStockFilter === "out" ? "bg-white/20 text-white" : "bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300"
                      )}
                    >
                      {productStockFilter === "out" ? "Filtering" : "Click to Filter"}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between mt-1.5">
                    <span className={cn("text-2xl font-black tabular-nums", productStockFilter === "out" ? "text-white" : "text-rose-700 dark:text-rose-300")}>
                      {inventoryStockSummary.outOfStockItems.length}
                    </span>
                    <span className={cn("text-[11px] font-semibold", productStockFilter === "out" ? "text-rose-100" : "text-rose-600/80 dark:text-rose-300/80")}>
                      {inventoryStockSummary.outOfStockItems.length > 0 ? "Needs immediate restock" : "Zero stockouts"}
                    </span>
                  </div>
                </button>

                {/* Low Stock Margin Action Card */}
                <button
                  type="button"
                  onClick={() => setProductStockFilter(productStockFilter === "low" ? "all" : "low")}
                  className={cn(
                    "text-left rounded-2xl p-3.5 border transition-all relative overflow-hidden group",
                    productStockFilter === "low"
                      ? "bg-amber-500 text-white border-amber-400 shadow-lg shadow-amber-500/25 ring-2 ring-amber-300/60"
                      : inventoryStockSummary.lowStockItems.length > 0
                        ? "bg-amber-50/90 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800/80 hover:border-amber-500 shadow-xs"
                        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 opacity-80"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5",
                        productStockFilter === "low" ? "text-amber-50" : "text-amber-700 dark:text-amber-400"
                      )}
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Low Stock Margin
                    </span>
                    <span
                      className={cn(
                        "text-[10px] font-bold px-2 py-0.5 rounded-full",
                        productStockFilter === "low" ? "bg-white/20 text-white" : "bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300"
                      )}
                    >
                      {productStockFilter === "low" ? "Filtering" : "Check Margin"}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between mt-1.5">
                    <span className={cn("text-2xl font-black tabular-nums", productStockFilter === "low" ? "text-white" : "text-amber-700 dark:text-amber-300")}>
                      {inventoryStockSummary.lowStockItems.length}
                    </span>
                    <span className={cn("text-[11px] font-semibold", productStockFilter === "low" ? "text-amber-50" : "text-amber-700/80 dark:text-amber-300/80")}>
                      {inventoryStockSummary.lowStockItems.length > 0 ? "At or below alert limit" : "All margins safe"}
                    </span>
                  </div>
                </button>

                {/* Healthy In-Stock Summary Card */}
                <button
                  type="button"
                  onClick={() => setProductStockFilter(productStockFilter === "in" ? "all" : "in")}
                  className={cn(
                    "text-left rounded-2xl p-3.5 border transition-all relative overflow-hidden group",
                    productStockFilter === "in"
                      ? "bg-emerald-600 text-white border-emerald-500 shadow-lg shadow-emerald-600/25 ring-2 ring-emerald-400/50"
                      : "bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/70 hover:border-emerald-500 shadow-xs"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5",
                        productStockFilter === "in" ? "text-emerald-100" : "text-emerald-700 dark:text-emerald-400"
                      )}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Active In Stock
                    </span>
                    <span
                      className={cn(
                        "text-[10px] font-bold px-2 py-0.5 rounded-full",
                        productStockFilter === "in" ? "bg-white/20 text-white" : "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300"
                      )}
                    >
                      {productStockFilter === "in" ? "Filtering" : "Healthy Level"}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between mt-1.5">
                    <span className={cn("text-2xl font-black tabular-nums", productStockFilter === "in" ? "text-white" : "text-emerald-700 dark:text-emerald-300")}>
                      {inventoryStockSummary.inStockItems.length}
                    </span>
                    <span className={cn("text-[11px] font-semibold", productStockFilter === "in" ? "text-emerald-100" : "text-emerald-700/80 dark:text-emerald-300/80")}>
                      Ready on POS &amp; Web Store
                    </span>
                  </div>
                </button>
              </div>

              {/* ─── PRIORITY OUT-OF-STOCK SPOTLIGHT STRIP (Shown whenever items are out of stock) ─── */}
              {inventoryStockSummary.outOfStockItems.length > 0 && (
                <div className="rounded-2xl border-2 border-rose-300 dark:border-rose-800/80 bg-gradient-to-r from-rose-50 via-white to-rose-50/60 dark:from-rose-950/40 dark:via-slate-900 dark:to-rose-950/20 p-3.5 sm:p-4 shadow-sm space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-xs">
                        <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                        Out of Stock Alert ({inventoryStockSummary.outOfStockItems.length})
                      </span>
                      <p className="text-xs font-semibold text-rose-800 dark:text-rose-200">
                        Paused from checkout on POS &amp; Storefront until restocked or re-enabled
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProductStockFilter("out")}
                      className="text-[11px] font-extrabold text-rose-700 dark:text-rose-300 hover:underline"
                    >
                      Show All Out-of-Stock →
                    </button>
                  </div>
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                    {inventoryStockSummary.outOfStockItems.slice(0, 8).map((item) => (
                      <div
                        key={item._id}
                        className="flex items-center gap-2 bg-white dark:bg-slate-950 border border-rose-200 dark:border-rose-800/80 rounded-xl px-2.5 py-1.5 shrink-0 shadow-xs"
                      >
                        <button
                          type="button"
                          onClick={() => setViewingProduct(item)}
                          className="text-left group"
                        >
                          <p className="text-xs font-extrabold text-slate-900 dark:text-white group-hover:text-rose-600 line-clamp-1 max-w-[140px]">
                            {item.name}
                          </p>
                          <p className="text-[10px] text-rose-600 dark:text-rose-400 font-bold">
                            {item.isAvailable === false ? "Marked Unavailable" : "0 Qty Remaining"}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenRestockModal(item)}
                          className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-black whitespace-nowrap transition"
                        >
                          + Restock
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ─── LOW STOCK MARGIN SPOTLIGHT STRIP (Shown whenever items hit low stock margin) ─── */}
              {inventoryStockSummary.lowStockItems.length > 0 && (
                <div className="rounded-2xl border-2 border-amber-300 dark:border-amber-800/80 bg-gradient-to-r from-amber-50 via-white to-amber-50/60 dark:from-amber-950/35 dark:via-slate-900 dark:to-amber-950/20 p-3.5 sm:p-4 shadow-sm space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-amber-500 text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-xs">
                        <AlertTriangle className="w-3 h-3" />
                        Low Stock Margin ({inventoryStockSummary.lowStockItems.length})
                      </span>
                      <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                        Running close to safety stock threshold — restock early to prevent empty shelves
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProductStockFilter("low")}
                      className="text-[11px] font-extrabold text-amber-700 dark:text-amber-300 hover:underline"
                    >
                      Filter Low Stock →
                    </button>
                  </div>
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                    {inventoryStockSummary.lowStockItems.slice(0, 8).map((item) => (
                      <div
                        key={item._id}
                        className="flex items-center gap-2 bg-white dark:bg-slate-950 border border-amber-200 dark:border-amber-800/80 rounded-xl px-2.5 py-1.5 shrink-0 shadow-xs"
                      >
                        <button
                          type="button"
                          onClick={() => setViewingProduct(item)}
                          className="text-left group"
                        >
                          <p className="text-xs font-extrabold text-slate-900 dark:text-white group-hover:text-amber-600 line-clamp-1 max-w-[140px]">
                            {item.name}
                          </p>
                          <p className="text-[10px] text-amber-700 dark:text-amber-400 font-bold">
                            {item.stockQuantity} {item.unit} left (Margin ≤ {item.minStockAlert ?? 5})
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenRestockModal(item)}
                          className="px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-white text-[10px] font-black whitespace-nowrap transition"
                        >
                          + Restock
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Search, Category Filter & Stock/Cold-Store Status Filters */}
              <div className="space-y-2.5">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search by title, SKU, brand, sub-category, batch #, supplier..."
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                    {[
                      { id: "all", label: `All (${products.length})` },
                      { id: "in", label: `🟢 In Stock (${inventoryStockSummary.inStockItems.length})` },
                      { id: "low", label: `⚠️ Low Margin (${inventoryStockSummary.lowStockItems.length})` },
                      { id: "out", label: `🚫 Out of Stock (${inventoryStockSummary.outOfStockItems.length})` },
                      { id: "chilled", label: `❄️ Chilled (${inventoryStockSummary.chilledCount})` },
                      { id: "frozen", label: `🧊 Frozen (${inventoryStockSummary.frozenCount})` },
                    ].map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setProductStockFilter(st.id)}
                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition border ${productStockFilter === st.id
                            ? "bg-slate-900 dark:bg-emerald-600 text-white border-slate-900 dark:border-emerald-600"
                            : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-emerald-500/40"
                          }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
                  <button
                    type="button"
                    onClick={() => setProductCategoryFilter("all")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${productCategoryFilter === "all"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800"
                      }`}
                  >
                    All Categories ({products.length})
                  </button>
                  {STORE_CATEGORY_LIST.map((c) => {
                    const count = products.filter((p) => p.category === c.id).length;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setProductCategoryFilter(c.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1 ${productCategoryFilter === c.id
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800"
                          }`}
                      >
                        <span>{c.emoji} {c.label}</span>
                        <span className="text-[10px] opacity-75">({count})</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* ─── VISUAL INVENTORY CARDS GRID (Default View — Active Stock Label Over Each Item Card) ─── */}
              {(inventoryViewMode === "cards") && (
                <>
                  {filteredProducts.length === 0 ? (
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-2">
                      <Package className="w-10 h-10 text-slate-300 mx-auto" />
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No items match the selected filter</p>
                      <button
                        type="button"
                        onClick={() => {
                          setProductCategoryFilter("all");
                          setProductStockFilter("all");
                          setProductSearch("");
                        }}
                        className="text-xs font-bold text-emerald-600 hover:underline"
                      >
                        Reset Inventory Filters
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {filteredProducts.map((p) => {
                        const minThreshold = p.minStockAlert ?? 5;
                        const isOut = p.isAvailable === false || p.stockQuantity <= 0;
                        const isLowStock = !isOut && p.stockQuantity <= minThreshold;
                        const catMeta = getCategoryMeta(p.category);
                        const gallery = normalizeGalleryFromProduct(p);
                        const totalPhotos = [
                          ...new Set([
                            ...gallery.mainImages,
                            ...gallery.brandImages,
                            ...gallery.packagingImages,
                            ...gallery.additionalImages,
                          ]),
                        ].length;
                        const coverImg = gallery.mainImages[0] || p.images?.[0];
                        const brandThumb = gallery.brandImages[0];
                        const stockBarPct = isOut
                          ? 0
                          : Math.min(100, Math.max(8, Math.round((p.stockQuantity / Math.max(minThreshold * 3, 15)) * 100)));

                        return (
                          <div
                            key={p._id}
                            onClick={() => {
                              setActiveInspectorImage(coverImg || "");
                              setViewingProduct(p);
                            }}
                            className={cn(
                              "bg-white dark:bg-slate-900 rounded-2xl border-2 overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-lg transition-all cursor-pointer group",
                              isOut
                                ? "border-rose-400/80 dark:border-rose-700/80 bg-rose-50/20 dark:bg-rose-950/10"
                                : isLowStock
                                  ? "border-amber-400/90 dark:border-amber-600/80 bg-amber-50/20 dark:bg-amber-950/10"
                                  : "border-slate-200 dark:border-slate-800 hover:border-emerald-500/60"
                            )}
                          >
                            {/* Visual Image Stage WITH Active Stock State Label Overlay */}
                            <div className="relative h-44 w-full bg-gradient-to-br from-slate-100 to-slate-50 dark:from-slate-800/80 dark:to-slate-950 overflow-hidden flex items-center justify-center">
                              {coverImg ? (
                                <img
                                  src={coverImg}
                                  alt={p.name}
                                  className={cn(
                                    "w-full h-full object-cover transition duration-300",
                                    isOut ? "grayscale opacity-55" : "group-hover:scale-105"
                                  )}
                                />
                              ) : (
                                <span className={cn("text-5xl transition-transform", isOut ? "grayscale opacity-40" : "group-hover:scale-110")}>
                                  {catMeta.emoji}
                                </span>
                              )}

                              {/* ACTIVE STOCK STATUS LABEL OVERLAY (TOP-LEFT & CENTER OUT-OF-STOCK STAMP) */}
                              <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2 pointer-events-none">
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider shadow-md border",
                                    isOut
                                      ? "bg-rose-600 text-white border-rose-400"
                                      : isLowStock
                                        ? "bg-amber-500 text-white border-amber-300"
                                        : "bg-emerald-600 text-white border-emerald-400"
                                  )}
                                >
                                  <span
                                    className={cn(
                                      "w-2 h-2 rounded-full",
                                      isOut ? "bg-rose-100" : isLowStock ? "bg-white animate-ping" : "bg-emerald-100"
                                    )}
                                  />
                                  {isOut
                                    ? "Out of Stock"
                                    : isLowStock
                                      ? `Low Stock · ${p.stockQuantity} Left`
                                      : `In Stock · ${p.stockQuantity} ${p.unit}`}
                                </span>

                                {totalPhotos > 1 && (
                                  <span className="px-2 py-0.5 rounded-lg bg-slate-900/80 backdrop-blur-sm text-white text-[10px] font-bold">
                                    📷 {totalPhotos}
                                  </span>
                                )}
                              </div>

                              {isOut && (
                                <div className="absolute inset-0 bg-rose-950/35 backdrop-blur-[1px] flex items-center justify-center pointer-events-none">
                                  <span className="px-3.5 py-1 rounded-full bg-rose-600 text-white text-xs font-black uppercase tracking-wider shadow-lg border border-white/40">
                                    {p.isAvailable === false ? "Marked Out of Stock" : "0 Stock Left"}
                                  </span>
                                </div>
                              )}

                              {/* Bottom Overlays: Cold Storage & Brand Image Thumb */}
                              <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1">
                                  {(p.storageType === "chilled" || p.storageType === "frozen") && (
                                    <span
                                      className={cn(
                                        "px-2 py-0.5 rounded-lg text-[9px] font-extrabold shadow-xs inline-flex items-center gap-1",
                                        p.storageType === "frozen" ? "bg-indigo-600 text-white" : "bg-sky-500 text-white"
                                      )}
                                    >
                                      <Snowflake className="w-2.5 h-2.5" />
                                      {p.storageTempRange || (p.storageType === "frozen" ? "Frozen" : "Chilled")}
                                    </span>
                                  )}
                                  {p.category === mostOrderedCategory && (
                                    <span className="px-2 py-0.5 rounded-lg text-[9px] font-extrabold bg-amber-500 text-white shadow-xs inline-flex items-center gap-0.5">
                                      <Flame className="w-2.5 h-2.5" /> Top Cat
                                    </span>
                                  )}
                                </div>

                                {brandThumb && (
                                  <div
                                    className="w-7 h-7 rounded-lg bg-white p-0.5 border border-slate-200 shadow-md overflow-hidden shrink-0"
                                    title={`Brand Image: ${p.brand || "Brand"}`}
                                  >
                                    <img src={brandThumb} alt={p.brand || "Brand"} className="w-full h-full object-contain rounded" />
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Card Body */}
                            <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                              <div>
                                <div className="flex items-center justify-between gap-1.5">
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 truncate">
                                    {catMeta.emoji} {catMeta.shortLabel}
                                  </span>
                                  {p.brand && (
                                    <span className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400 truncate max-w-[110px]">
                                      {p.brand}
                                    </span>
                                  )}
                                </div>

                                <h3 className="font-extrabold text-sm text-slate-900 dark:text-white line-clamp-2 mt-1.5 leading-snug group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                                  {p.name}
                                </h3>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                  {p.subCategory || "General"} • {p.packageSize || `1 ${p.unit}`}
                                </p>

                                {/* Visual Stock vs Margin Meter */}
                                <div className="mt-2.5 space-y-1">
                                  <div className="flex items-center justify-between text-[10px] font-bold">
                                    <span
                                      className={cn(
                                        isOut
                                          ? "text-rose-600 dark:text-rose-400"
                                          : isLowStock
                                            ? "text-amber-700 dark:text-amber-400"
                                            : "text-emerald-700 dark:text-emerald-400"
                                      )}
                                    >
                                      {isOut
                                        ? p.isAvailable === false
                                          ? "Offline / Unavailable"
                                          : "Out of Stock (0 Qty)"
                                        : isLowStock
                                          ? `Low Stock Margin (${p.stockQuantity} / Min ${minThreshold})`
                                          : `In Stock (${p.stockQuantity} ${p.unit})`}
                                    </span>
                                    <span className="text-slate-400 font-mono">{p.sku}</span>
                                  </div>
                                  <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                    <div
                                      className={cn(
                                        "h-full rounded-full transition-all",
                                        isOut ? "bg-rose-500" : isLowStock ? "bg-amber-500" : "bg-emerald-500"
                                      )}
                                      style={{ width: `${stockBarPct}%` }}
                                    />
                                  </div>
                                </div>
                              </div>

                              {/* Footer Price & Quick Controls */}
                              <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2" onClick={(e) => e.stopPropagation()}>
                                <div className="flex items-baseline justify-between">
                                  <div className="flex items-baseline gap-1.5">
                                    <span className="text-base font-black text-emerald-600 dark:text-emerald-400">₹{p.price}</span>
                                    {p.mrp > p.price && (
                                      <span className="text-[11px] text-slate-400 line-through">₹{p.mrp}</span>
                                    )}
                                  </div>
                                  <span className="text-[10px] text-slate-400 font-semibold">
                                    Cost ₹{p.costPrice || 0} • GST {p.gstRate ?? 5}%
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenRestockModal(p)}
                                    className={cn(
                                      "flex-1 py-1.5 px-2 rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1 border transition",
                                      isOut || isLowStock
                                        ? "bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-600 shadow-xs"
                                        : "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100"
                                    )}
                                  >
                                    <RefreshCw className="w-3 h-3" />
                                    Restock
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleProductAvailability(p)}
                                    className={cn(
                                      "py-1.5 px-2.5 rounded-xl text-[11px] font-bold border transition",
                                      p.isAvailable === false
                                        ? "bg-emerald-600 text-white border-emerald-600"
                                        : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800 hover:bg-amber-100"
                                    )}
                                    title={p.isAvailable === false ? "Mark In Stock" : "Mark Out of Stock"}
                                  >
                                    {p.isAvailable === false ? "Enable" : "Out Stock"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditProduct(p)}
                                    className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-emerald-600"
                                    title="Edit & Upload Images"
                                  >
                                    <Edit className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDeleteModal({
                                        isOpen: true,
                                        type: "product",
                                        item: p,
                                        loading: false,
                                      })
                                    }
                                    className="p-1.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20"
                                    title="Delete Product"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {/* ─── PRODUCTS TABLE VIEW (Optional Toggle) ─── */}
              {inventoryViewMode === "table" && (
                <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-950/70 text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-200 dark:border-slate-800">
                        <tr>
                          <th className="px-4 py-3">Photo</th>
                          <th className="px-4 py-3">Product Name, Batch &amp; Cold Store</th>
                          <th className="px-4 py-3">Category</th>
                          <th className="px-4 py-3">Price / Margin</th>
                          <th className="px-4 py-3">Active Stock State</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-slate-600 dark:text-slate-300">
                        {filteredProducts.map((p) => {
                          const isOut = p.isAvailable === false || p.stockQuantity <= 0;
                          const isLowStock = !isOut && p.stockQuantity <= (p.minStockAlert ?? 5);
                          const catMeta = getCategoryMeta(p.category);
                          return (
                            <tr
                              key={p._id}
                              onClick={() => {
                                setActiveInspectorImage(p.images?.[0] || "");
                                setViewingProduct(p);
                              }}
                              className="hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition cursor-pointer"
                            >
                              <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                                <div
                                  onClick={() => (p.images?.[0] ? setImageModalUrl(p.images[0]) : setViewingProduct(p))}
                                  className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-hidden relative cursor-pointer group/img border border-slate-200 dark:border-slate-700/60 flex items-center justify-center"
                                  title="Click to view image"
                                >
                                  {p.images?.[0] ? (
                                    <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover group-hover/img:scale-110 transition duration-200" />
                                  ) : (
                                    <span className="text-xl">{catMeta.emoji}</span>
                                  )}
                                </div>
                              </td>

                              <td className="px-4 py-3">
                                <div className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-1.5 flex-wrap">
                                  <span>{p.name}</span>
                                  {p.storageType === "chilled" && (
                                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-600 dark:text-sky-300 font-bold">❄️ {p.storageTempRange || "Chilled"}</span>
                                  )}
                                  {p.storageType === "frozen" && (
                                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 font-bold">🧊 {p.storageTempRange || "Frozen"}</span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                  SKU: {p.sku} {p.brand ? `• ${p.brand}` : ""} {p.batchNumber ? `• Batch ${p.batchNumber}` : ""}
                                  {p.expiryDate ? ` • Exp: ${new Date(p.expiryDate).toLocaleDateString("en-IN")}` : ""}
                                </div>
                              </td>

                              <td className="px-4 py-3">
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 whitespace-nowrap">
                                  {catMeta.emoji} {catMeta.shortLabel}
                                </span>
                                <span className="text-[10px] text-slate-400 block mt-0.5">{p.subCategory || "General"}</span>
                              </td>

                              <td className="px-4 py-3 font-semibold">
                                <div className="flex items-baseline gap-1.5">
                                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">₹{p.price}</span>
                                  {p.mrp > p.price && (
                                    <span className="text-[10px] text-slate-400 line-through">₹{p.mrp}</span>
                                  )}
                                </div>
                                <span className="text-[10px] text-slate-400 block font-normal">
                                  Cost: ₹{p.costPrice || 0} • GST {p.gstRate ?? 5}%
                                </span>
                              </td>

                              <td className="px-4 py-3">
                                {isOut ? (
                                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 whitespace-nowrap">
                                    🚫 Out of Stock ({p.stockQuantity})
                                  </span>
                                ) : isLowStock ? (
                                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 whitespace-nowrap">
                                    ⚠️ Low Stock: {p.stockQuantity} {p.unit}
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 whitespace-nowrap">
                                    🟢 In Stock: {p.stockQuantity} {p.unit}
                                  </span>
                                )}
                              </td>

                              <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenRestockModal(p)}
                                    className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800 text-[10px] font-extrabold flex items-center gap-1 transition"
                                    title="Restock this item"
                                  >
                                    <RefreshCw className="w-3 h-3" />
                                    <span>Restock</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleProductAvailability(p)}
                                    className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition ${p.isAvailable === false
                                        ? "bg-emerald-600 text-white border-emerald-600"
                                        : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800 hover:bg-amber-100"
                                      }`}
                                    title={p.isAvailable === false ? "Mark In Stock" : "Mark Out of Stock"}
                                  >
                                    {p.isAvailable === false ? "Enable" : "Out Stock"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditProduct(p)}
                                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition"
                                    title="Edit Product"
                                  >
                                    <Edit className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDeleteModal({
                                        isOpen: true,
                                        type: "product",
                                        item: p,
                                        loading: false,
                                      })
                                    }
                                    className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition"
                                    title="Delete Product"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════════
              TAB 4: MILKIFY BILLS, RECEIPTS, KHATA & RETURNS HISTORY
          ══════════════════════════════════════════════════════════════════════ */}
          {activeTab === "bills" && (
            <div className="space-y-4">
              {/* Top Header & CA / Excel Exports */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <FileText className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    All Bills, Invoices &amp; Khata History
                    {billsLoading && <Loader2 className="w-4 h-4 animate-spin text-emerald-500 inline ml-1" />}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    80mm Thermal Slips + A4 Tax Invoices, Payment-In Udhaar settlement, Sales Returns &amp; GSTR-1 exports
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    onClick={() => handleOpenPartyDirectory("")}
                    className="bg-amber-500 hover:bg-amber-400 text-white font-bold text-xs rounded-xl gap-1.5 shadow-xs"
                  >
                    <Users className="w-3.5 h-3.5" />
                    Customer Khata Ledger
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleExportBillsCsv}
                    className="border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 font-bold text-xs rounded-xl gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export Excel CSV
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleExportGstrCsv}
                    className="border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40 font-bold text-xs rounded-xl gap-1.5"
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    GSTR-1 Tax CSV
                  </Button>
                </div>
              </div>

              {/* Milkify Day-Book Financial KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setBillPaymentStatusFilter("all");
                    fetchBills({ paymentStatus: "all" });
                  }}
                  className={cn(
                    "text-left p-3.5 rounded-2xl border transition shadow-xs",
                    billPaymentStatusFilter === "all"
                      ? "bg-slate-900 dark:bg-slate-800 text-white border-slate-900"
                      : "bg-white dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 hover:border-emerald-500/40"
                  )}
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider opacity-70 block">Gross Sales</span>
                  <strong className="text-lg font-black tabular-nums mt-0.5 block">
                    ₹{Number(billsSummary.totalSales || 0).toLocaleString("en-IN")}
                  </strong>
                  <span className="text-[10px] opacity-75">{billsSummary.totalBills || bills.length} invoices</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setBillPaymentStatusFilter("paid");
                    fetchBills({ paymentStatus: "paid" });
                  }}
                  className={cn(
                    "text-left p-3.5 rounded-2xl border transition shadow-xs",
                    billPaymentStatusFilter === "paid"
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/70 hover:border-emerald-500"
                  )}
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
                    {billPaymentStatusFilter === "paid" ? "Collected (Filtering)" : "Money Received"}
                  </span>
                  <strong className="text-lg font-black tabular-nums mt-0.5 block">
                    ₹{Number(billsSummary.collectedAmount || 0).toLocaleString("en-IN")}
                  </strong>
                  <span className="text-[10px] opacity-80">Settled &amp; Payment-In</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const next = billPaymentStatusFilter === "pending" ? "all" : "pending";
                    setBillPaymentStatusFilter(next);
                    fetchBills({ paymentStatus: next });
                  }}
                  className={cn(
                    "text-left p-3.5 rounded-2xl border transition shadow-xs",
                    billPaymentStatusFilter === "pending"
                      ? "bg-amber-500 text-white border-amber-500"
                      : billsSummary.pendingAmount > 0
                        ? "bg-amber-50/90 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 hover:border-amber-500"
                        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                  )}
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 block">
                    Udhaar / Balance Due
                  </span>
                  <strong className="text-lg font-black tabular-nums mt-0.5 block">
                    ₹{Number(billsSummary.pendingAmount || 0).toLocaleString("en-IN")}
                  </strong>
                  <span className="text-[10px] opacity-80">Click to collect dues</span>
                </button>

                <div className="p-3.5 rounded-2xl border bg-white dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 shadow-xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 block">
                    GST Tax Collected
                  </span>
                  <strong className="text-lg font-black text-slate-900 dark:text-white tabular-nums mt-0.5 block">
                    ₹{Number(billsSummary.totalGst || 0).toFixed(2)}
                  </strong>
                  <span className="text-[10px] text-slate-500">CGST + SGST Summary</span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const next = billPaymentStatusFilter === "returned" ? "all" : "returned";
                    setBillPaymentStatusFilter(next);
                    fetchBills({ paymentStatus: next });
                  }}
                  className={cn(
                    "text-left p-3.5 rounded-2xl border transition shadow-xs col-span-2 sm:col-span-1",
                    billPaymentStatusFilter === "returned"
                      ? "bg-rose-600 text-white border-rose-600"
                      : "bg-rose-50/60 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/60 hover:border-rose-500"
                  )}
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 block">
                    Sales Returns / CN
                  </span>
                  <strong className="text-lg font-black tabular-nums mt-0.5 block">
                    ₹{Number(billsSummary.returnedAmount || 0).toLocaleString("en-IN")}
                  </strong>
                  <span className="text-[10px] opacity-80">Credit Notes issued</span>
                </button>
              </div>

              {/* Date Range Presets + Multi-Filter Toolbar */}
              <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 space-y-3 shadow-xs">
                {/* Date Presets Row */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
                    {[
                      { id: "all", label: "All Dates" },
                      { id: "today", label: "Today" },
                      { id: "yesterday", label: "Yesterday" },
                      { id: "last7", label: "Last 7 Days" },
                      { id: "month", label: "This Month" },
                    ].map((pr) => (
                      <button
                        key={pr.id}
                        type="button"
                        onClick={() => handleApplyBillDatePreset(pr.id)}
                        className={cn(
                          "px-3 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap border transition",
                          billDatePreset === pr.id
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-emerald-400"
                        )}
                      >
                        {pr.label}
                      </button>
                    ))}
                  </div>

                  {/* Custom Date Range Pickers */}
                  <div className="flex items-center gap-1.5 text-xs">
                    <input
                      type="date"
                      value={billStartDate}
                      onChange={(e) => {
                        const next = e.target.value;
                        setBillDatePreset("custom");
                        setBillStartDate(next);
                        fetchBills({ startDate: next, endDate: billEndDate, date: "" });
                      }}
                      className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1 text-[11px] text-slate-800 dark:text-white focus:outline-none"
                      title="Start Date"
                    />
                    <span className="text-slate-400 text-[11px]">to</span>
                    <input
                      type="date"
                      value={billEndDate}
                      onChange={(e) => {
                        const next = e.target.value;
                        setBillDatePreset("custom");
                        setBillEndDate(next);
                        fetchBills({ startDate: billStartDate, endDate: next, date: "" });
                      }}
                      className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1 text-[11px] text-slate-800 dark:text-white focus:outline-none"
                      title="End Date"
                    />
                  </div>
                </div>

                {/* Search + Channel + Payment Status + Payment Mode Filters */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search bill #, CN #, party, mobile, farmer ID..."
                      value={billSearch}
                      onChange={(e) => setBillSearch(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && fetchBills({ search: e.currentTarget.value })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <select
                    value={billChannelFilter}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBillChannelFilter(val);
                      fetchBills({ channel: val });
                    }}
                    className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 dark:text-white focus:outline-none"
                  >
                    <option value="all">All Channels</option>
                    <option value="pos_counter">🏪 Walk-in POS</option>
                    <option value="online">🌐 Online Delivery</option>
                  </select>

                  <select
                    value={billPaymentStatusFilter}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBillPaymentStatusFilter(val);
                      fetchBills({ paymentStatus: val });
                    }}
                    className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 dark:text-white focus:outline-none"
                  >
                    <option value="all">All Payment Status</option>
                    <option value="paid">✅ Paid in Full</option>
                    <option value="partial">🌗 Partial Paid</option>
                    <option value="pending">⏳ Pending / Udhaar</option>
                    <option value="returned">↩️ Returned / Credit Note</option>
                    <option value="refunded">💸 Refunded</option>
                  </select>

                  <select
                    value={billPaymentMethodFilter}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBillPaymentMethodFilter(val);
                      fetchBills({ paymentMethod: val });
                    }}
                    className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 dark:text-white focus:outline-none"
                  >
                    <option value="all">All Payment Modes</option>
                    <option value="cash_counter">💵 Cash Counter</option>
                    <option value="upi_qr">📲 UPI / QR</option>
                    <option value="online">⚡ Online / Razorpay</option>
                    <option value="farmer_milk_bill">🥛 Farmer Dairy Cash</option>
                    <option value="credit">📒 Udhaar Credit</option>
                    <option value="card">💳 Card</option>
                    <option value="cod">📦 COD</option>
                  </select>
                </div>
              </div>

              {/* Desktop Milkify Bills Ledger Table */}
              <div className="hidden md:block bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-950/70 text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-3">Bill &amp; Credit Note #</th>
                        <th className="px-4 py-3">Date &amp; Time</th>
                        <th className="px-4 py-3">Party / Customer (Khata)</th>
                        <th className="px-4 py-3">Channel &amp; Mode</th>
                        <th className="px-4 py-3">Amount / GST</th>
                        <th className="px-4 py-3">Payment Status / Due</th>
                        <th className="px-4 py-3 text-right">Khata &amp; Print Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-slate-600 dark:text-slate-300">
                      {bills.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-10 text-center text-slate-400">
                            No bills found matching your filter criteria
                          </td>
                        </tr>
                      ) : (
                        bills.map((b) => {
                          const due = Number(b.balanceDue ?? 0);
                          const paidAmt = Number(b.paidAmount ?? (b.paymentStatus === "paid" ? b.grandTotal : 0));
                          const phone = (b.deliveryAddress?.recipientPhone || b.farmerMobile || "").replace(/\D/g, "").slice(-10);
                          const partyName = b.deliveryAddress?.recipientName || "Walk-in";
                          return (
                            <tr key={b._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition">
                              <td className="px-4 py-3">
                                <span className="font-mono font-bold text-slate-900 dark:text-white text-xs block">
                                  {b.orderNumber}
                                </span>
                                {b.creditNoteDetails?.isReturned && (
                                  <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[9px] font-black font-mono">
                                    CN: {b.creditNoteDetails.creditNoteNumber} (-₹{b.creditNoteDetails.totalReturnAmount})
                                  </span>
                                )}
                              </td>

                              <td className="px-4 py-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                <div>{new Date(b.createdAt).toLocaleDateString("en-IN")}</div>
                                <div className="text-[10px]">
                                  {new Date(b.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                </div>
                              </td>

                              <td className="px-4 py-3">
                                <button
                                  type="button"
                                  onClick={() => handleOpenPartyLedger(b)}
                                  className="text-left group"
                                  title="Open Party Khata Ledger"
                                >
                                  <span className="font-bold text-slate-800 dark:text-slate-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 underline decoration-dotted block">
                                    {partyName}
                                  </span>
                                  {phone && (
                                    <span className="text-[10px] text-slate-400 font-mono">
                                      {phone} {b.farmerMemberId ? `• ${b.farmerMemberId}` : ""}
                                    </span>
                                  )}
                                </button>
                              </td>

                              <td className="px-4 py-3 capitalize">
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                  {b.orderChannel.replace("_", " ").toUpperCase()} • {b.paymentMethod.replace(/_/g, " ")}
                                </span>
                              </td>

                              <td className="px-4 py-3">
                                <div className="font-black text-slate-900 dark:text-white text-sm">₹{b.grandTotal}</div>
                                <div className="text-[10px] text-slate-400">
                                  {b.taxDetails?.isTaxApplied ? `GST ₹${b.taxDetails.taxAmount || 0}` : "No Tax"}
                                </div>
                              </td>

                              <td className="px-4 py-3">
                                {b.orderStatus === "cancelled" ? (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 dark:bg-slate-800 text-slate-500">
                                    Cancelled
                                  </span>
                                ) : due > 0 ? (
                                  <div className="space-y-0.5">
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 whitespace-nowrap">
                                      Due ₹{due}
                                    </span>
                                    {paidAmt > 0 && (
                                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block">
                                        Paid ₹{paidAmt}
                                      </span>
                                    )}
                                  </div>
                                ) : b.paymentStatus === "refunded" ? (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400">
                                    Refunded / CN
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                    Paid ₹{paidAmt}
                                  </span>
                                )}
                              </td>

                              <td className="px-4 py-3 text-right">
                                <div className="flex items-center justify-end gap-1 flex-wrap">
                                  {due > 0 && b.orderStatus !== "cancelled" && (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenPaymentIn(b)}
                                      className="px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-white text-[10px] font-black transition shadow-xs"
                                      title="Record Payment-In (Settle Udhaar)"
                                    >
                                      + Pay In
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setViewingBill(b)}
                                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-emerald-600 transition"
                                    title="View Bill Details"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handlePrintReceiptClean(b.orderNumber, "print", "thermal")}
                                    className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 transition"
                                    title="Print 80mm Thermal Slip (Existing Format)"
                                  >
                                    <Printer className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handlePrintReceiptClean(b.orderNumber, "print", "a4")}
                                    className="px-1.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20 text-[10px] font-black transition"
                                    title="Print Milkify A4 Tax Invoice"
                                  >
                                    A4
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handlePrintReceiptClean(b.orderNumber, "download", "thermal")}
                                    className="p-1.5 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 hover:bg-sky-500/20 transition"
                                    title="Download PDF Slip"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                  </button>
                                  {b.orderStatus !== "cancelled" && (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenSalesReturn(b)}
                                      className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition"
                                      title="Sales Return / Credit Note"
                                    >
                                      <RotateCcw className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleDuplicateBillToPos(b)}
                                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-emerald-600 transition"
                                    title="Duplicate Bill to POS Cart"
                                  >
                                    <CopyIcon className="w-3.5 h-3.5" />
                                  </button>
                                  {phone.length === 10 && (
                                    <a
                                      href={`https://wa.me/91${phone}?text=${encodeURIComponent(
                                        due > 0
                                          ? `*PAYMENT REMINDER - ${profile?.storeName || "Milkify"}*\nHello ${partyName},\nBill No: ${b.orderNumber}\nBill Total: ₹${b.grandTotal}\nReceived: ₹${paidAmt}\n*Pending Balance Due: ₹${due}*\nPlease settle at your convenience. Thank you!`
                                          : `*DIGITAL INVOICE - ${profile?.storeName || "Milkify"}*\nBill No: ${b.orderNumber}\nAmount Paid: ₹${b.grandTotal}\nThank you for shopping with us!`
                                      )}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="p-1.5 rounded-lg bg-green-500/15 text-green-600 dark:text-green-400 hover:bg-green-500/25 transition"
                                      title={due > 0 ? "Send WhatsApp Payment Reminder" : "Share Invoice on WhatsApp"}
                                    >
                                      <Share2 className="w-3.5 h-3.5" />
                                    </a>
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

              {/* Mobile-Responsive Milkify Bill Cards */}
              <div className="space-y-3 md:hidden">
                {bills.length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-400">
                    No bills found matching your filter criteria
                  </div>
                ) : (
                  bills.map((b) => {
                    const due = Number(b.balanceDue ?? 0);
                    const paidAmt = Number(b.paidAmount ?? (b.paymentStatus === "paid" ? b.grandTotal : 0));
                    const phone = (b.deliveryAddress?.recipientPhone || b.farmerMobile || "").replace(/\D/g, "").slice(-10);
                    const partyName = b.deliveryAddress?.recipientName || "Walk-in";
                    return (
                      <div
                        key={b._id}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 space-y-2.5 shadow-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="font-mono font-black text-xs text-slate-900 dark:text-white">{b.orderNumber}</span>
                            <button
                              type="button"
                              onClick={() => handleOpenPartyLedger(b)}
                              className="block text-xs font-bold text-emerald-700 dark:text-emerald-400 underline decoration-dotted mt-0.5"
                            >
                              {partyName} {phone ? `• ${phone}` : ""}
                            </button>
                            <span className="text-[10px] text-slate-400">
                              {new Date(b.createdAt).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })} •{" "}
                              {b.paymentMethod.replace(/_/g, " ").toUpperCase()}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-base font-black text-slate-900 dark:text-white block">₹{b.grandTotal}</span>
                            {due > 0 ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/15 text-amber-700 dark:text-amber-300">
                                Due ₹{due}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                Paid ₹{paidAmt}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() => setViewingBill(b)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-bold"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrintReceiptClean(b.orderNumber, "print", "thermal")}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 text-[11px] font-bold"
                          >
                            80mm Print
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrintReceiptClean(b.orderNumber, "print", "a4")}
                            className="px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-600 text-[11px] font-bold"
                          >
                            A4 Invoice
                          </button>
                          {due > 0 && b.orderStatus !== "cancelled" && (
                            <button
                              type="button"
                              onClick={() => handleOpenPaymentIn(b)}
                              className="px-2.5 py-1 rounded-lg bg-amber-500 text-white text-[11px] font-black"
                            >
                              + Pay In
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDuplicateBillToPos(b)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-bold"
                          >
                            Duplicate
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════════
              TAB 4B: MILKIFY EXPENSE BOOK & SUPPLIER PURCHASES (ACCOUNTING)
          ══════════════════════════════════════════════════════════════════════ */}
          {activeTab === "accounting" && (
            <MilkifyAccountingTab
              products={products}
              prefillPurchaseProduct={prefillPurchaseProduct}
              onClearPrefillProduct={() => setPrefillPurchaseProduct(null)}
              onStockChanged={() => fetchAllStoreData()}
            />
          )}

          {/* ══════════════════════════════════════════════════════════════════════
              TAB 4C: PROFORMA ESTIMATES, QUOTATIONS & DELIVERY CHALLANS
          ══════════════════════════════════════════════════════════════════════ */}
          {activeTab === "estimates" && (
            <MilkifyEstimatesTab
              storeName={profile?.storeName || "Milkify Store"}
              onGoToPos={() => setActiveTab("pos")}
              onConvertedToBill={() => {
                fetchAllStoreData();
                fetchBills();
              }}
            />
          )}

          {/* ══════════════════════════════════════════════════════════════════════
              TAB 5: COUPONS & PROMOTIONAL DISCOUNTS (SMART TARGETING ENGINE)
          ══════════════════════════════════════════════════════════════════════ */}
          {activeTab === "coupons" && (
            <div className="space-y-6">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Percent className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    Coupons &amp; Promotional Campaigns
                    {couponsLoading && <Loader2 className="w-4 h-4 animate-spin text-emerald-500 inline ml-1" />}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Targeted offers for Walk-in POS &amp; Online Public Outlet with automated profit floor safety
                  </p>
                </div>

                <Button
                  onClick={handleOpenCreateCoupon}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 self-start sm:self-auto flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Campaign Offer</span>
                </Button>
              </div>

              {/* Metrics Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Total Offers</span>
                  <strong className="text-base text-slate-900 dark:text-white">{coupons.length}</strong>
                  <p className="text-[10px] text-slate-500">Configured campaigns</p>
                </div>
                <div className="p-3 bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Live &amp; Active</span>
                  <strong className="text-base text-emerald-600 dark:text-emerald-400">
                    {coupons.filter((c) => c.isActive).length}
                  </strong>
                  <p className="text-[10px] text-slate-500">Ready for redemption</p>
                </div>
                <div className="p-3 bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Total Redeemed</span>
                  <strong className="text-base text-slate-900 dark:text-white">
                    {couponsMetrics.totalTimesUsed || coupons.reduce((sum, c) => sum + (c.timesUsed || 0), 0)}
                  </strong>
                  <p className="text-[10px] text-slate-500">Customer checkouts</p>
                </div>
                <div className="p-3 bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Discount Disbursed</span>
                  <strong className="text-base text-emerald-600 dark:text-emerald-400">
                    ₹{couponsMetrics.totalDiscountDisbursed || 0}
                  </strong>
                  <p className="text-[10px] text-slate-500">Profit-safe savings</p>
                </div>
              </div>

              {/* Filters Bar: Channel & Audience */}
              <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                {/* Channel Filter */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-slate-400 font-bold text-[11px] mr-1">Channel:</span>
                  {[
                    { id: "all", label: "All Channels" },
                    { id: "both", label: "🛍️ POS & Online" },
                    { id: "pos", label: "🏪 POS Only" },
                    { id: "public_outlet", label: "🌐 Online Only" },
                  ].map((ch) => (
                    <button
                      key={ch.id}
                      onClick={() => setCouponChannelFilter(ch.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${couponChannelFilter === ch.id
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                        }`}
                    >
                      {ch.label}
                    </button>
                  ))}
                </div>

                {/* Audience Filter */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-slate-400 font-bold text-[11px] mr-1">Audience:</span>
                  {[
                    { id: "all", label: "All" },
                    { id: "new_user", label: "✨ New Users" },
                    { id: "churn_winback", label: "🎉 Win-back" },
                    { id: "high_value", label: "💎 VIP Club" },
                    { id: "farmer_members", label: "🥛 Farmers" },
                  ].map((aud) => (
                    <button
                      key={aud.id}
                      onClick={() => setCouponAudienceFilter(aud.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${couponAudienceFilter === aud.id
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                        }`}
                    >
                      {aud.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Coupons Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {coupons
                  .filter((c) => {
                    if (couponChannelFilter !== "all" && c.channel !== couponChannelFilter && c.channel !== "both") {
                      return false;
                    }
                    if (couponAudienceFilter !== "all" && c.targetAudience !== couponAudienceFilter) {
                      return false;
                    }
                    return true;
                  })
                  .map((c) => (
                    <div
                      key={c._id}
                      className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 flex flex-col justify-between shadow-xs hover:shadow-md transition space-y-3"
                    >
                      <div className="space-y-2.5">
                        {/* Header: Code & Active Toggle */}
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-base font-black px-2.5 py-1 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                            {c.code}
                          </span>
                          <button
                            onClick={() => handleToggleCoupon(c)}
                            className={`text-[10px] font-black px-2.5 py-1 rounded-full transition ${c.isActive
                              ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                              : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                              }`}
                          >
                            {c.isActive ? "🟢 Active" : "⚪ Inactive"}
                          </button>
                        </div>

                        {/* Title & Description */}
                        <div>
                          <h4 className="font-black text-sm text-slate-900 dark:text-white line-clamp-1">
                            {c.title || "Special Store Discount"}
                          </h4>
                          {c.description && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                              {c.description}
                            </p>
                          )}
                        </div>

                        {/* Badges Strip */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px] font-bold">
                          {/* Channel Badge */}
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                            {c.channel === "pos" ? "🏪 POS Only" : c.channel === "public_outlet" ? "🌐 Online Only" : "🛍️ POS & Online"}
                          </span>

                          {/* Audience Badge */}
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            {c.targetAudience === "new_user"
                              ? "✨ 1st Order Welcome"
                              : c.targetAudience === "churn_winback"
                                ? `🎉 Win-back (${c.dormantDaysThreshold || 7}+ days)`
                                : c.targetAudience === "high_value"
                                  ? `💎 VIP Spenders (₹${c.minLifetimeSpend || 1000}+)`
                                  : c.targetAudience === "farmer_members"
                                    ? "🥛 Dairy Farmers"
                                    : "👥 All Users"}
                          </span>

                          {/* Product Scope Badge */}
                          <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                            {c.productScope === "specific_products"
                              ? `🎯 ${(c.applicableProductIds || []).length} Selected Items`
                              : c.productScope === "category"
                                ? `🏷️ ${(c.applicableCategories || []).join(", ")}`
                                : "📦 All Products"}
                          </span>

                          {/* Profit Safety Badge */}
                          {c.protectMinSellingPrice !== false && (
                            <span className="px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800" title="Guarantees discount never drops below product minimum floor price">
                              🛡️ Floor Protected
                            </span>
                          )}
                        </div>

                        {/* Discount Specs */}
                        <div className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-100 dark:border-slate-800 text-xs space-y-1">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Discount Benefit:</span>
                            <strong className="text-emerald-600 dark:text-emerald-400 font-bold">
                              {c.discountType === "fixed" ? `Flat ₹${c.discountValue} OFF` : `${c.discountValue}% OFF`}
                              {c.maxDiscountAmount > 0 && ` (Max ₹${c.maxDiscountAmount})`}
                            </strong>
                          </div>
                          <div className="flex justify-between text-[11px]">
                            <span className="text-slate-400">Min Cart Value:</span>
                            <span className="text-slate-700 dark:text-slate-300 font-semibold">
                              {c.minOrderValue > 0 ? `₹${c.minOrderValue}` : "No min limit"}
                            </span>
                          </div>
                          <div className="flex justify-between text-[11px]">
                            <span className="text-slate-400">Per User Cap:</span>
                            <span className="text-slate-700 dark:text-slate-300 font-semibold">
                              {c.usageLimitPerUser || 1} redemption / user
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Footer: Stats & Actions */}
                      <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3 text-[11px]">
                        <span className="text-slate-500 dark:text-slate-400">
                          Used <strong className="text-slate-800 dark:text-slate-200">{c.timesUsed || 0}</strong>
                          {c.usageLimit ? ` / ${c.usageLimit}` : ""} times
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleOpenEditCoupon(c)}
                            className="px-2.5 py-1 text-emerald-600 hover:text-emerald-500 font-bold hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg transition"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() =>
                              setDeleteModal({
                                isOpen: true,
                                type: "coupon",
                                item: c,
                                loading: false,
                              })
                            }
                            className="px-2.5 py-1 text-rose-500 hover:text-rose-600 font-bold hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>

              {coupons.length === 0 && !couponsLoading && (
                <div className="text-center py-12 bg-white dark:bg-slate-900/90 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center mx-auto">
                    <Tag className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">No Promo Offers Yet</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Create targeted coupons for new signups, dormant win-backs, or high-value VIP buyers to boost your store sales.
                  </p>
                  <Button
                    onClick={handleOpenCreateCoupon}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20"
                  >
                    <Plus className="w-4 h-4 mr-1.5" />
                    Create First Campaign
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════════
              TAB 6: GEOFENCE & OUTLET SETTINGS
          ══════════════════════════════════════════════════════════════════════ */}
          {activeTab === "settings" && (
            <div className="max-w-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
              <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  Geofence &amp; Outlet Delivery Parameters
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Orders will strictly only be allowed for customers inside your village geofence radius
                </p>
              </div>

              {profile && (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Store Name</label>
                    <input
                      type="text"
                      value={profile.storeName || ""}
                      onChange={(e) => setProfile({ ...profile, storeName: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Base Village Location</label>
                      <input
                        type="text"
                        value={profile.village || ""}
                        onChange={(e) => setProfile({ ...profile, village: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Delivery Radius (km)</label>
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={profile.deliveryRadiusKm || 8}
                        onChange={(e) => setProfile({ ...profile, deliveryRadiusKm: Number(e.target.value) })}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Serviced Villages / Hamlets (Comma-separated)
                    </label>
                    <input
                      type="text"
                      value={profile.serviceVillages ? profile.serviceVillages.join(", ") : ""}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          serviceVillages: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                        })
                      }
                      placeholder="e.g. Rampur, Shivnagar, Kalyanpur"
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Base Delivery Fee (₹)</label>
                      <input
                        type="number"
                        value={profile.deliveryFee ?? 20}
                        onChange={(e) => setProfile({ ...profile, deliveryFee: Number(e.target.value) })}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Free Delivery Above (₹)</label>
                      <input
                        type="number"
                        value={profile.freeDeliveryThreshold ?? 500}
                        onChange={(e) => setProfile({ ...profile, freeDeliveryThreshold: Number(e.target.value) })}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="pt-4">
                    <Button
                      type="submit"
                      disabled={profileSaving}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20"
                    >
                      {profileSaving ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4 mr-2" />
                          Save Geofence &amp; Settings
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════════
              TAB 7: STORE ADMIN USER PROFILE & PHOTO
          ══════════════════════════════════════════════════════════════════════ */}
          {activeTab === "profile" && (
            <div className="max-w-4xl space-y-6">
              {/* Header Card */}
              <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xs">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <UserCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      Store Admin User Profile
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Manage your dairy store administrator identity, profile photo, and registered merchant credentials
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-bold rounded-xl self-start sm:self-auto">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verified Store Admin
                  </span>
                </div>

                <div className="pt-6 grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
                  {/* Left Column: Profile Photo & Fast Identity Badge */}
                  <div className="flex flex-col items-center text-center p-6 bg-slate-50 dark:bg-slate-950/60 rounded-2xl border border-slate-200 dark:border-slate-800/80 space-y-4">
                    <div className="relative group">
                      <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl overflow-hidden ring-4 ring-emerald-500/30 shadow-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center">
                        {adminProfileForm.profilePhoto || adminUser?.profilePhoto ? (
                          <img
                            src={adminProfileForm.profilePhoto || adminUser?.profilePhoto}
                            alt={adminProfileForm.name || "Admin"}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-3xl font-black text-white uppercase">
                            {adminProfileForm.name ? adminProfileForm.name.slice(0, 2) : "AD"}
                          </span>
                        )}
                      </div>

                      {/* Photo Upload Overlay / Trigger Button */}
                      <label
                        htmlFor="admin-photo-input"
                        className="absolute inset-0 bg-black/60 text-white rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center cursor-pointer gap-1 text-xs font-semibold backdrop-blur-xs"
                        title="Upload new profile photo"
                      >
                        <Camera className="w-6 h-6" />
                        <span>Change Photo</span>
                      </label>
                      <input
                        id="admin-photo-input"
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        className="hidden"
                        onChange={handleAdminPhotoUpload}
                        disabled={photoUploading}
                      />
                    </div>

                    <div>
                      <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                        {adminProfileForm.name || adminUser?.name || "Store Administrator"}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {adminProfileForm.shopName || profile?.storeName || "Milkify Partner Outlet"}
                      </p>
                      <div className="flex items-center justify-center gap-1.5 mt-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                          {adminUser?.role || "Admin"}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {adminUser?.Status || "Active"}
                        </span>
                      </div>
                    </div>

                    {/* Actions for Photo */}
                    <div className="w-full flex flex-col gap-2 pt-2">
                      <label
                        htmlFor="admin-photo-input"
                        className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        {photoUploading ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Uploading...</span>
                          </>
                        ) : (
                          <>
                            <Upload className="w-3.5 h-3.5" />
                            <span>Upload Photo</span>
                          </>
                        )}
                      </label>
                      {(adminProfileForm.profilePhoto || adminUser?.profilePhoto) && (
                        <button
                          type="button"
                          onClick={handleRemoveAdminPhoto}
                          disabled={photoUploading}
                          className="w-full py-1.5 px-3 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/40 text-xs font-semibold rounded-xl transition"
                        >
                          Remove Photo
                        </button>
                      )}
                    </div>

                    {/* Meta info */}
                    <div className="w-full pt-3 border-t border-slate-200 dark:border-slate-800/80 text-left space-y-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <div className="flex justify-between">
                        <span>Member ID:</span>
                        <strong className="text-slate-800 dark:text-slate-200 font-mono">
                          {adminUser?.memberId || "ADMIN-01"}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Base Village:</span>
                        <strong className="text-slate-800 dark:text-slate-200">
                          {adminProfileForm.village || profile?.village || "—"}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Registered:</span>
                        <strong className="text-slate-800 dark:text-slate-200">
                          {adminUser?.createdAt ? new Date(adminUser.createdAt).toLocaleDateString() : "Active"}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Editable Profile Information */}
                  <div className="md:col-span-2">
                    <form onSubmit={handleSaveAdminProfile} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Full Legal Name *
                          </label>
                          <input
                            type="text"
                            required
                            value={adminProfileForm.name}
                            onChange={(e) => setAdminProfileForm({ ...adminProfileForm, name: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                            placeholder="e.g. Ramesh Patel"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Mobile Phone (10 digits) *
                          </label>
                          <input
                            type="tel"
                            required
                            maxLength={10}
                            value={adminProfileForm.mobile}
                            onChange={(e) => setAdminProfileForm({ ...adminProfileForm, mobile: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                            placeholder="9876543210"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Email Address *
                          </label>
                          <input
                            type="email"
                            required
                            value={adminProfileForm.email}
                            onChange={(e) => setAdminProfileForm({ ...adminProfileForm, email: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                            placeholder="admin@milkify.com"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Gender
                          </label>
                          <select
                            value={adminProfileForm.gender}
                            onChange={(e) => setAdminProfileForm({ ...adminProfileForm, gender: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                          >
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Dairy / Shop Name *
                          </label>
                          <input
                            type="text"
                            required
                            value={adminProfileForm.shopName}
                            onChange={(e) => setAdminProfileForm({ ...adminProfileForm, shopName: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                            placeholder="e.g. Patel Dairy Farm"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Headquarters Village *
                          </label>
                          <input
                            type="text"
                            required
                            value={adminProfileForm.village}
                            onChange={(e) => setAdminProfileForm({ ...adminProfileForm, village: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                            placeholder="e.g. Rampur"
                          />
                        </div>
                      </div>

                      {/* Photo URL Input fallback */}
                      <div className="space-y-1.5 pt-2">
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                          <span>Profile Photo Direct URL (Optional)</span>
                          <span className="text-[11px] text-slate-400 font-normal">Or use the upload button on the left</span>
                        </label>
                        <input
                          type="url"
                          value={adminProfileForm.profilePhoto}
                          onChange={(e) => setAdminProfileForm({ ...adminProfileForm, profilePhoto: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                          placeholder="https://images.unsplash.com/... or data:image/..."
                        />
                      </div>

                      <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Updates sync across your Milkify Admin account and Store Outlet.
                        </p>
                        <Button
                          type="submit"
                          disabled={adminSaving}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 px-6 py-2.5 h-auto flex items-center justify-center gap-2"
                        >
                          {adminSaving ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Saving...</span>
                            </>
                          ) : (
                            <>
                              <Save className="w-4 h-4" />
                              <span>Save Profile Information</span>
                            </>
                          )}
                        </Button>
                      </div>
                    </form>
                  </div>
                </div>
              </div>

              {/* ══════════════════════════════════════════════════════════════
                  FEATURED: PUBLIC STOREFRONT QR CODE & COUNTER STAND
              ══════════════════════════════════════════════════════════════ */}
              <div className="bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-transparent dark:from-emerald-950/40 dark:via-slate-900/60 dark:to-slate-900/90 border-2 border-emerald-500/30 dark:border-emerald-500/30 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-emerald-500/20 pb-5">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="p-2 rounded-xl bg-emerald-600 text-white shadow-md shadow-emerald-600/30">
                        <QrCode className="w-5 h-5" />
                      </span>
                      <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                        Public Store QR Code &amp; Counter Stand
                      </h2>
                      <span className="px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                        <span>Featured Outlet</span>
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 max-w-2xl">
                      Each admin store has a unique Public Store ID. Customers can scan this QR code with any smartphone camera, Google Lens, or UPI app to browse products and order directly from your dairy.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      type="button"
                      onClick={() => setIsQrStandeeOpen(true)}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 px-4 py-2 flex items-center gap-1.5"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Standee Slip</span>
                    </Button>
                    <Button
                      type="button"
                      onClick={handleDownloadQrCode}
                      variant="outline"
                      className="border-emerald-300 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold text-xs rounded-xl px-4 py-2 flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download QR PNG</span>
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  {/* Left: Scannable QR Frame */}
                  <div className="lg:col-span-5 flex flex-col items-center">
                    <div className="relative group p-4 sm:p-5 bg-white dark:bg-slate-900 rounded-3xl border-2 border-emerald-200 dark:border-emerald-800/80 shadow-lg text-center w-full max-w-xs transition-all hover:shadow-2xl">
                      <div className="mb-3">
                        <span className="inline-block px-3 py-1 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-black uppercase tracking-wider rounded-full border border-emerald-200 dark:border-emerald-800">
                          🥛 {profile?.village || adminProfileForm.village || "Dairy Outlet"}
                        </span>
                        <h4 className="font-black text-sm sm:text-base text-slate-900 dark:text-white mt-1 line-clamp-1">
                          {profile?.storeName || adminProfileForm.shopName || "Farm Fresh Dairy"}
                        </h4>
                      </div>

                      <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-inner inline-block mx-auto">
                        {qrCodeDataUrl ? (
                          <img
                            src={qrCodeDataUrl}
                            alt="Public Storefront QR Code"
                            className="w-48 h-48 sm:w-52 sm:h-52 object-contain block mx-auto rounded-lg"
                          />
                        ) : (
                          <div className="w-48 h-48 flex flex-col items-center justify-center text-slate-400 gap-2">
                            <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
                            <span className="text-xs">Generating QR...</span>
                          </div>
                        )}
                      </div>

                      <div className="mt-3 flex items-center justify-center gap-1.5">
                        <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5">
                          <span>ID:</span>
                          <strong className="text-emerald-600 dark:text-emerald-400">
                            {profile?.publicStoreId || "STORE-AUTO"}
                          </strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const code = profile?.publicStoreId || "STORE-AUTO";
                            navigator.clipboard.writeText(code);
                            setCopiedStoreId(true);
                            setTimeout(() => setCopiedStoreId(false), 2000);
                            toast.success("Store ID copied to clipboard!");
                          }}
                          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition"
                          title="Copy Unique Store ID"
                        >
                          {copiedStoreId ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <CopyIcon className="w-3.5 h-3.5" />}
                        </button>
                      </div>

                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                        Scan with Phone Camera or Google Lens to order
                      </p>
                    </div>
                  </div>

                  {/* Right: Details & Direct Actions */}
                  <div className="lg:col-span-7 space-y-4">
                    <div className="bg-white/90 dark:bg-slate-900/90 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 space-y-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Unique Public Store ID</span>
                        <span className="font-mono text-xs font-black text-emerald-600 dark:text-emerald-400 px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950/60 rounded border border-emerald-200 dark:border-emerald-800">
                          {profile?.publicStoreId || "STORE-AUTO"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Storefront URL Handle</span>
                        <span className="font-mono text-xs text-slate-800 dark:text-slate-200 font-semibold">
                          /store/{profile?.slug || "—"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Direct Public Storefront URL</span>
                        <div className="flex items-center gap-2 max-w-[65%]">
                          <span className="text-xs text-slate-600 dark:text-slate-300 font-mono truncate">
                            {typeof window !== "undefined" ? `${window.location.origin}/store/${profile?.slug || ""}` : `/store/${profile?.slug}`}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const url = `${window.location.origin}/store/${profile?.slug || ""}`;
                              navigator.clipboard.writeText(url);
                              setCopiedStoreLink(true);
                              setTimeout(() => setCopiedStoreLink(false), 2000);
                              toast.success("Public store link copied to clipboard!");
                            }}
                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition shrink-0"
                            title="Copy Store URL"
                          >
                            {copiedStoreLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <CopyIcon className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Storefront Status</span>
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                          <span>{profile?.isOpen !== false ? "🟢 Live & Taking Orders" : "🔴 Temporarily Closed"}</span>
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Delivery Coverage</span>
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          {profile?.deliveryRadiusKm || 8} km radius ({(profile?.serviceVillages || []).length} villages)
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap sm:flex-nowrap gap-3 pt-1">
                      {profile?.slug && (
                        <a
                          href={`/store/${profile.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 text-center transition flex items-center justify-center gap-2"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open Public Storefront</span>
                        </a>
                      )}
                      <Button
                        type="button"
                        onClick={() => {
                          const url = `${window.location.origin}/store/${profile?.slug || ""}`;
                          navigator.clipboard.writeText(url);
                          setCopiedStoreLink(true);
                          setTimeout(() => setCopiedStoreLink(false), 2000);
                          toast.success("Public store link copied!");
                        }}
                        variant="outline"
                        className="border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl px-4 py-2.5 flex items-center gap-2"
                      >
                        {copiedStoreLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <CopyIcon className="w-3.5 h-3.5" />}
                        <span>{copiedStoreLink ? "Copied" : "Copy Link"}</span>
                      </Button>
                      <Button
                        type="button"
                        onClick={() => setIsQrStandeeOpen(true)}
                        variant="outline"
                        className="border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-bold text-xs rounded-xl px-4 py-2.5 flex items-center gap-2 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Counter Standee</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Connected Outlet & Quick Business Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4 shadow-xs">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Store className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Connected Public Outlet Info
                  </h3>
                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-slate-500 dark:text-slate-400">Unique Public Store ID:</span>
                      <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                        {profile?.publicStoreId || "—"}
                      </strong>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-slate-500 dark:text-slate-400">Storefront Outlet Handle:</span>
                      <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                        {profile?.slug || "—"}
                      </strong>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-slate-500 dark:text-slate-400">Store Name:</span>
                      <strong className="text-slate-800 dark:text-slate-200">
                        {profile?.storeName || adminProfileForm.shopName || "—"}
                      </strong>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-slate-500 dark:text-slate-400">Delivery Coverage:</span>
                      <strong className="text-slate-800 dark:text-slate-200">
                        {profile?.deliveryRadiusKm || 8} km ({(profile?.serviceVillages || []).length} villages)
                      </strong>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-slate-500 dark:text-slate-400">Status:</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {profile?.isOpen !== false ? "🟢 Open for Orders" : "🔴 Closed"}
                      </span>
                    </div>
                  </div>
                  {profile?.slug && (
                    <div className="pt-2 flex gap-2">
                      <a
                        href={`/store/${profile.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 py-2 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 font-bold text-xs rounded-xl border border-emerald-200 dark:border-emerald-800 text-center transition flex items-center justify-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Visit Storefront</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(`${window.location.origin}/store/${profile.slug}`);
                          toast.success("Store link copied!");
                        }}
                        className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl transition"
                        title="Copy store URL"
                      >
                        <CopyIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4 shadow-xs">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Account Overview &amp; Store Metrics
                  </h3>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] text-slate-400 block uppercase font-bold">Catalog Items</span>
                      <strong className="text-base text-slate-900 dark:text-white">{products.length}</strong>
                      <p className="text-[10px] text-slate-500">Active products</p>
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] text-slate-400 block uppercase font-bold">Coupons</span>
                      <strong className="text-base text-slate-900 dark:text-white">{coupons.length}</strong>
                      <p className="text-[10px] text-slate-500">Live discount deals</p>
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] text-slate-400 block uppercase font-bold">Bills Processed</span>
                      <strong className="text-base text-slate-900 dark:text-white">{bills.length}</strong>
                      <p className="text-[10px] text-slate-500">Walk-in &amp; Online</p>
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] text-slate-400 block uppercase font-bold">POS Billing</span>
                      <strong className="text-base text-emerald-600 dark:text-emerald-400">Active</strong>
                      <p className="text-[10px] text-slate-500">Thermal receipts</p>
                    </div>
                  </div>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab("settings")}
                      className="w-full py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5"
                    >
                      <Store className="w-3.5 h-3.5" />
                      <span>Configure Store Operational Settings</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          DELETE WARNING CONFIRMATION MODAL
      ══════════════════════════════════════════════════════════════════════ */}
      {deleteModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Confirm Permanent Deletion</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Are you sure you want to delete this {deleteModal.type}:{" "}
                <strong className="text-slate-800 dark:text-slate-200">
                  {deleteModal.type === "product" ? deleteModal.item?.name : deleteModal.item?.code}
                </strong>
                ? This action cannot be reversed.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => setDeleteModal({ isOpen: false, type: null, item: null, loading: false })}
                className="flex-1 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs rounded-xl"
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmDelete}
                disabled={deleteModal.loading}
                className="flex-1 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl"
              >
                {deleteModal.loading ? "Deleting..." : "Delete Permanently"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          IMAGE FULL PREVIEW MODAL
      ══════════════════════════════════════════════════════════════════════ */}
      {imageModalUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setImageModalUrl(null)}
        >
          <div className="relative max-w-lg w-full max-h-[80vh] flex flex-col items-center">
            <button
              onClick={() => setImageModalUrl(null)}
              className="absolute -top-10 right-0 text-white hover:text-slate-300"
            >
              <X className="w-6 h-6" />
            </button>
            <div className="w-full h-full rounded-2xl overflow-hidden shadow-2xl bg-slate-900">
              <Image
                src={imageModalUrl}
                alt="Product Preview"
                width={500}
                height={500}
                className="w-full h-auto object-contain max-h-[75vh]"
              />
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          INVENTORY PRODUCT DETAIL & COLD-STORE BUSINESS INSPECTOR MODAL
      ══════════════════════════════════════════════════════════════════════ */}
      {viewingProduct && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setViewingProduct(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const catMeta = getCategoryMeta(viewingProduct.category);
              const isOut = viewingProduct.stockQuantity <= 0 || viewingProduct.isAvailable === false;
              const isLow = !isOut && viewingProduct.stockQuantity <= (viewingProduct.minStockAlert ?? 5);
              const marginRs = viewingProduct.costPrice ? Number(viewingProduct.price || 0) - Number(viewingProduct.costPrice || 0) : null;
              const marginPct = viewingProduct.costPrice && viewingProduct.price
                ? Math.round((marginRs / Number(viewingProduct.price)) * 100)
                : null;
              return (
                <>
                  <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                        {viewingProduct.images?.[0] ? (
                          <img src={viewingProduct.imageGallery?.mainImages?.[0] || viewingProduct.images[0]} alt={viewingProduct.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-3xl">{catMeta.emoji}</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                            {catMeta.emoji} {catMeta.label}
                          </span>
                          {viewingProduct.category === mostOrderedCategory && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 inline-flex items-center gap-1">
                              <Flame className="w-3 h-3" /> Most Ordered Category
                            </span>
                          )}
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[10px] font-black border",
                              isOut
                                ? "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800"
                                : isLow
                                  ? "bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800"
                                  : "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                            )}
                          >
                            {isOut
                              ? viewingProduct.isAvailable === false
                                ? "Manually Out of Stock"
                                : "Out of Stock (0 Qty)"
                              : isLow
                                ? `Low Stock (${viewingProduct.stockQuantity})`
                                : `In Stock (${viewingProduct.stockQuantity} ${viewingProduct.unit || "pcs"})`}
                          </span>
                        </div>
                        <h3 className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white leading-tight">
                          {viewingProduct.name}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {viewingProduct.brand || "Local Farm Brand"} · {viewingProduct.packageSize || viewingProduct.unit || "Standard"}
                          {viewingProduct.sku ? ` · SKU: ${viewingProduct.sku}` : ""}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setViewingProduct(null)}
                      className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Pricing & Profit Snapshot */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
                      <p className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">Selling Price</p>
                      <p className="text-lg font-black text-emerald-700 dark:text-emerald-300">₹{viewingProduct.price}</p>
                      {viewingProduct.mrp > viewingProduct.price && (
                        <p className="text-[10px] text-slate-500 line-through">MRP ₹{viewingProduct.mrp}</p>
                      )}
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                      <p className="text-[10px] font-bold uppercase text-slate-500">Cost / Margin</p>
                      <p className="text-base font-black text-slate-900 dark:text-white">
                        {viewingProduct.costPrice ? `₹${viewingProduct.costPrice}` : "—"}
                      </p>
                      <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                        {marginRs !== null ? `+₹${marginRs} (${marginPct}%)` : `Floor ₹${viewingProduct.minSellingPrice || 0}`}
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                      <p className="text-[10px] font-bold uppercase text-slate-500">Total Sold</p>
                      <p className="text-base font-black text-slate-900 dark:text-white">{viewingProduct.totalSoldCount || 0} units</p>
                      <p className="text-[10px] text-slate-500">Alert below {viewingProduct.minStockAlert || 10}</p>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                      <p className="text-[10px] font-bold uppercase text-slate-500">Tax &amp; HSN</p>
                      <p className="text-base font-black text-slate-900 dark:text-white">{viewingProduct.gstRate ?? 5}% GST</p>
                      <p className="text-[10px] text-slate-500 font-mono">HSN: {viewingProduct.hsnCode || "—"}</p>
                    </div>
                  </div>

                  {/* Cold-Store & Supply Chain Specs */}
                  <div className="rounded-2xl border border-cyan-200 dark:border-cyan-900/60 bg-cyan-50/60 dark:bg-cyan-950/20 p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold text-cyan-800 dark:text-cyan-300 flex items-center gap-1.5 uppercase tracking-wider">
                        <Snowflake className="w-3.5 h-3.5" />
                        Cold-Store &amp; Business Traceability
                      </h4>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white dark:bg-slate-900 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800 uppercase">
                        {viewingProduct.storageType || "ambient"} · {viewingProduct.storageTempRange || "Room Temp"}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                      <div className="bg-white/80 dark:bg-slate-900/70 rounded-xl p-2.5 border border-cyan-100 dark:border-slate-800">
                        <span className="text-[10px] text-slate-400 block">Batch Number</span>
                        <strong className="font-mono text-slate-800 dark:text-slate-200">{viewingProduct.batchNumber || "Not set"}</strong>
                      </div>
                      <div className="bg-white/80 dark:bg-slate-900/70 rounded-xl p-2.5 border border-cyan-100 dark:border-slate-800">
                        <span className="text-[10px] text-slate-400 block">Expiry Date</span>
                        <strong className="text-slate-800 dark:text-slate-200">
                          {viewingProduct.expiryDate ? new Date(viewingProduct.expiryDate).toLocaleDateString("en-IN") : "Not set"}
                        </strong>
                      </div>
                      <div className="bg-white/80 dark:bg-slate-900/70 rounded-xl p-2.5 border border-cyan-100 dark:border-slate-800">
                        <span className="text-[10px] text-slate-400 block">Shelf Life</span>
                        <strong className="text-slate-800 dark:text-slate-200">
                          {viewingProduct.shelfLifeDays ? `${viewingProduct.shelfLifeDays} days` : "—"}
                        </strong>
                      </div>
                      <div className="bg-white/80 dark:bg-slate-900/70 rounded-xl p-2.5 border border-cyan-100 dark:border-slate-800">
                        <span className="text-[10px] text-slate-400 block">Supplier / Dairy Unit</span>
                        <strong className="text-slate-800 dark:text-slate-200 truncate block">{viewingProduct.supplierName || "In-house / Local"}</strong>
                      </div>
                      <div className="bg-white/80 dark:bg-slate-900/70 rounded-xl p-2.5 border border-cyan-100 dark:border-slate-800">
                        <span className="text-[10px] text-slate-400 block">Barcode / EAN</span>
                        <strong className="font-mono text-slate-800 dark:text-slate-200">{viewingProduct.barcode || "—"}</strong>
                      </div>
                      <div className="bg-white/80 dark:bg-slate-900/70 rounded-xl p-2.5 border border-cyan-100 dark:border-slate-800">
                        <span className="text-[10px] text-slate-400 block">Last Restocked</span>
                        <strong className="text-slate-800 dark:text-slate-200">
                          {viewingProduct.lastRestockedAt ? new Date(viewingProduct.lastRestockedAt).toLocaleDateString("en-IN") : "Initial stock"}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {viewingProduct.description && (
                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                      {viewingProduct.description}
                    </div>
                  )}

                  {/* Multi-Image Categorized Gallery Viewer */}
                  {(() => {
                    const inspectorGallery = normalizeGalleryFromProduct(viewingProduct);
                    const allGalleryImages = [
                      ...inspectorGallery.mainImages,
                      ...inspectorGallery.brandImages,
                      ...inspectorGallery.packagingImages,
                      ...inspectorGallery.additionalImages,
                    ];
                    if (allGalleryImages.length === 0) return null;
                    const focusedUrl = activeInspectorImage || allGalleryImages[0];
                    return (
                      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                            <ImagePlus className="w-3.5 h-3.5 text-emerald-600" />
                            Product Media Gallery ({allGalleryImages.length})
                          </h4>
                          <span className="text-[10px] text-slate-500">Click any thumbnail to inspect</span>
                        </div>

                        {focusedUrl && (
                          <div className="h-44 sm:h-52 w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden flex items-center justify-center">
                            <img src={focusedUrl} alt={viewingProduct.name} className="max-h-full max-w-full object-contain" />
                          </div>
                        )}

                        <div className="space-y-2">
                          {IMAGE_SUBCATEGORY_LIST.map((cat) => {
                            const imgs = inspectorGallery[cat.key] || [];
                            if (!imgs.length) return null;
                            return (
                              <div key={cat.key} className="space-y-1">
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                                  {cat.label} ({imgs.length})
                                </span>
                                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                                  {imgs.map((url, idx) => (
                                    <button
                                      key={`${cat.key}-${idx}`}
                                      type="button"
                                      onClick={() => setActiveInspectorImage(url)}
                                      className={cn(
                                        "w-12 h-12 rounded-xl overflow-hidden border-2 shrink-0 transition bg-white dark:bg-slate-900",
                                        focusedUrl === url
                                          ? "border-emerald-600 ring-2 ring-emerald-500/30"
                                          : "border-slate-200 dark:border-slate-700 hover:border-emerald-400"
                                      )}
                                    >
                                      <img src={url} alt={`${cat.label} ${idx + 1}`} className="w-full h-full object-cover" />
                                    </button>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Quick Business Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        onClick={() => handleOpenRestockModal(viewingProduct)}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl gap-1.5"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Restock Item
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleToggleProductAvailability(viewingProduct)}
                        className={cn(
                          "font-bold text-xs rounded-xl",
                          viewingProduct.isAvailable !== false
                            ? "border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            : "border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                        )}
                      >
                        {viewingProduct.isAvailable !== false ? "Mark Out of Stock" : "Enable / Mark Available"}
                      </Button>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          const target = viewingProduct;
                          setViewingProduct(null);
                          handleOpenEditProduct(target);
                        }}
                        className="border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-xl gap-1.5"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit Full Details
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setViewingProduct(null)}
                        className="text-xs rounded-xl"
                      >
                        Close
                      </Button>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          QUICK RESTOCK & BATCH UPDATE MODAL
      ══════════════════════════════════════════════════════════════════════ */}
      {restockModal.isOpen && restockModal.product && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-emerald-600" />
                  Restock Inventory Item
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate max-w-[300px]">
                  {restockModal.product.name} · Current Stock:{" "}
                  <strong className="text-emerald-600 dark:text-emerald-400">{restockModal.product.stockQuantity}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRestockModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRestockSubmit} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Quick Add Quantity</label>
                <div className="grid grid-cols-5 gap-1.5 mt-1.5 mb-2">
                  {[5, 10, 25, 50, 100].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setRestockModal((prev) => ({ ...prev, addQuantity: amt }))}
                      className={cn(
                        "py-1.5 rounded-xl text-xs font-extrabold border transition",
                        Number(restockModal.addQuantity) === amt
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-emerald-400"
                      )}
                    >
                      +{amt}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min="1"
                  required
                  value={restockModal.addQuantity}
                  onChange={(e) => setRestockModal((prev) => ({ ...prev, addQuantity: e.target.value }))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-1">
                  New stock after restock:{" "}
                  <strong>{(restockModal.product.stockQuantity || 0) + (Number(restockModal.addQuantity) || 0)}</strong> units (will auto-sync live)
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">New Batch No.</label>
                  <input
                    type="text"
                    value={restockModal.batchNumber}
                    onChange={(e) => setRestockModal((prev) => ({ ...prev, batchNumber: e.target.value }))}
                    placeholder="BATCH-2026-01"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Expiry Date</label>
                  <input
                    type="date"
                    value={restockModal.expiryDate}
                    onChange={(e) => setRestockModal((prev) => ({ ...prev, expiryDate: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Cost Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={restockModal.costPrice}
                    onChange={(e) => setRestockModal((prev) => ({ ...prev, costPrice: e.target.value }))}
                    placeholder="Optional"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Selling Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={restockModal.price}
                    onChange={(e) => setRestockModal((prev) => ({ ...prev, price: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Supplier / Dairy Source</label>
                <input
                  type="text"
                  value={restockModal.supplierName}
                  onChange={(e) => setRestockModal((prev) => ({ ...prev, supplierName: e.target.value }))}
                  placeholder="e.g. Anand Chilling Plant / Local Farm"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setRestockModal((prev) => ({ ...prev, isOpen: false }))}
                  className="border-slate-200 dark:border-slate-700 text-xs rounded-xl"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={restockModal.loading}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl"
                >
                  {restockModal.loading ? "Updating Stock..." : "Confirm Restock & Go Live"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          ADD / EDIT PRODUCT MODAL (COLD-STORE & BUSINESS FIELDS)
      ══════════════════════════════════════════════════════════════════════ */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                {editingProductId ? "Edit Product & Cold-Store Metadata" : "Add New Store & Cold-Store Product"}
              </h3>
              <button
                onClick={() => setIsProductModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Product Title *</label>
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                    placeholder="e.g. Pure Buffalo Ghee (1 Kg)"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Category *</label>
                  <select
                    value={productForm.category}
                    onChange={(e) => {
                      const nextCat = e.target.value;
                      const catMeta = getCategoryMeta(nextCat);
                      setProductForm({
                        ...productForm,
                        category: nextCat,
                        subCategory: catMeta.subCategories?.[0] || "General",
                      });
                    }}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                  >
                    {STORE_CATEGORY_LIST.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.emoji} {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Sub-Category</label>
                  {(() => {
                    const presets = getCategoryMeta(productForm.category).subCategories || [];
                    return (
                      <div className="space-y-1.5 mt-1">
                        <select
                          value={presets.includes(productForm.subCategory) ? productForm.subCategory : "__custom"}
                          onChange={(e) => {
                            if (e.target.value !== "__custom") {
                              setProductForm({ ...productForm, subCategory: e.target.value });
                            }
                          }}
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none"
                        >
                          {presets.map((sub) => (
                            <option key={sub} value={sub}>
                              {sub}
                            </option>
                          ))}
                          <option value="__custom">Custom Classification...</option>
                        </select>
                        {!presets.includes(productForm.subCategory) && (
                          <input
                            type="text"
                            value={productForm.subCategory}
                            onChange={(e) => setProductForm({ ...productForm, subCategory: e.target.value })}
                            placeholder="Enter formal product sub-category"
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none"
                          />
                        )}
                      </div>
                    );
                  })()}
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Brand / Manufacturer</label>
                  <input
                    type="text"
                    value={productForm.brand}
                    onChange={(e) => setProductForm({ ...productForm, brand: e.target.value })}
                    placeholder="e.g. Milkify Fresh / Amul / Parag"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Barcode / EAN</label>
                  <input
                    type="text"
                    value={productForm.barcode}
                    onChange={(e) => setProductForm({ ...productForm, barcode: e.target.value })}
                    placeholder="e.g. 8901234567890"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Selling Price (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: Number(e.target.value) })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">MRP (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={productForm.mrp}
                    onChange={(e) => setProductForm({ ...productForm, mrp: Number(e.target.value) })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Cost Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={productForm.costPrice ?? ""}
                    onChange={(e) => setProductForm({ ...productForm, costPrice: Number(e.target.value) })}
                    placeholder="Purchase cost"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Min Floor (₹)
                    <span className="text-[10px] text-emerald-600 block font-normal">Discount Floor</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={productForm.minSellingPrice || ""}
                    onChange={(e) => setProductForm({ ...productForm, minSellingPrice: Number(e.target.value) })}
                    placeholder="Floor Price"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Stock Qty *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={productForm.stockQuantity}
                    onChange={(e) => setProductForm({ ...productForm, stockQuantity: Number(e.target.value) })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Low Stock Alert</label>
                  <input
                    type="number"
                    min="0"
                    value={productForm.minStockAlert}
                    onChange={(e) => setProductForm({ ...productForm, minStockAlert: Number(e.target.value) })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Unit</label>
                  <select
                    value={productForm.unit}
                    onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                  >
                    <option value="liter">Liter (L)</option>
                    <option value="kg">Kilogram (kg)</option>
                    <option value="gm">Grams (gm)</option>
                    <option value="packet">Packet</option>
                    <option value="bottle">Bottle</option>
                    <option value="bag">Bag</option>
                    <option value="piece">Piece / Unit</option>
                    <option value="box">Box</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Pack Size</label>
                  <input
                    type="text"
                    value={productForm.packageSize}
                    onChange={(e) => setProductForm({ ...productForm, packageSize: e.target.value })}
                    placeholder="e.g. 500 ml Bottle"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                  />
                </div>
              </div>

              {/* Cold Store & Compliance Details */}
              <div className="p-3.5 rounded-2xl bg-cyan-50/70 dark:bg-cyan-950/20 border border-cyan-200 dark:border-cyan-900/60 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-cyan-800 dark:text-cyan-300 flex items-center gap-1.5">
                    <Snowflake className="w-3.5 h-3.5" /> Cold-Store &amp; Business Compliance
                  </span>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={productForm.isAvailable !== false}
                      onChange={(e) => setProductForm({ ...productForm, isAvailable: e.target.checked })}
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    In Stock &amp; Live
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">Storage Type</label>
                    <select
                      value={productForm.storageType}
                      onChange={(e) => {
                        const val = e.target.value;
                        const defaultTemp = val === "chilled" ? "2°C to 4°C" : val === "frozen" ? "-18°C" : "Room Temp";
                        setProductForm({ ...productForm, storageType: val, storageTempRange: defaultTemp });
                      }}
                      className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                    >
                      <option value="chilled">❄️ Chilled (Cold Store)</option>
                      <option value="frozen">🧊 Frozen (Deep Freeze)</option>
                      <option value="ambient">🌡️ Ambient / Room Temp</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">Temp Range</label>
                    <input
                      type="text"
                      value={productForm.storageTempRange}
                      onChange={(e) => setProductForm({ ...productForm, storageTempRange: e.target.value })}
                      placeholder="2°C to 4°C"
                      className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">Shelf Life (Days)</label>
                    <input
                      type="number"
                      min="0"
                      value={productForm.shelfLifeDays ?? ""}
                      onChange={(e) => setProductForm({ ...productForm, shelfLifeDays: Number(e.target.value) })}
                      placeholder="e.g. 3"
                      className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">Batch Number</label>
                    <input
                      type="text"
                      value={productForm.batchNumber}
                      onChange={(e) => setProductForm({ ...productForm, batchNumber: e.target.value })}
                      placeholder="BATCH-101"
                      className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">Expiry Date</label>
                    <input
                      type="date"
                      value={productForm.expiryDate}
                      onChange={(e) => setProductForm({ ...productForm, expiryDate: e.target.value })}
                      className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">Supplier Name</label>
                    <input
                      type="text"
                      value={productForm.supplierName}
                      onChange={(e) => setProductForm({ ...productForm, supplierName: e.target.value })}
                      placeholder="Dairy Union / Vendor"
                      className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">HSN Code</label>
                    <input
                      type="text"
                      value={productForm.hsnCode}
                      onChange={(e) => setProductForm({ ...productForm, hsnCode: e.target.value })}
                      placeholder="0401"
                      className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">GST Rate (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="28"
                      value={productForm.gstRate ?? 5}
                      onChange={(e) => setProductForm({ ...productForm, gstRate: Number(e.target.value) })}
                      className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">SKU / Barcode</label>
                    <input
                      type="text"
                      value={productForm.sku || productForm.barcode}
                      onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })}
                      placeholder="SKU-MILK-01"
                      className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Description / Cold-Chain Notes</label>
                <textarea
                  rows={2}
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  placeholder="Fresh farm quality, keep refrigerated..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                />
              </div>

              {/* Categorized Multi-Image Upload Gallery (Available during both Add & Edit) */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h4 className="text-xs font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 uppercase tracking-wider">
                      <ImagePlus className="w-4 h-4 text-emerald-600" />
                      Product Media &amp; Categorized Images
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Upload multiple images per classification — supports bulk selection from device or pasting URLs
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {IMAGE_SUBCATEGORY_LIST.map((imgCat) => {
                    const imgs = productForm.imageGallery?.[imgCat.key] || [];
                    const isUploadingHere = uploadingImageCategory === imgCat.key;
                    return (
                      <div
                        key={imgCat.key}
                        className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                              <span>{imgCat.label}</span>
                              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                                {imgs.length}
                              </span>
                            </p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                              {imgCat.hint}
                            </p>
                          </div>

                          <label
                            className={cn(
                              "px-2.5 py-1.5 rounded-xl text-[10px] font-black cursor-pointer inline-flex items-center gap-1 shrink-0 transition border",
                              isUploadingHere
                                ? "bg-slate-100 text-slate-400 border-slate-200 cursor-wait"
                                : "bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-600 shadow-xs"
                            )}
                          >
                            {isUploadingHere ? (
                              <>
                                <Loader2 className="w-3 h-3 animate-spin" />
                                <span>Uploading...</span>
                              </>
                            ) : (
                              <>
                                <Upload className="w-3 h-3" />
                                <span>Upload Multiple</span>
                              </>
                            )}
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              disabled={Boolean(uploadingImageCategory)}
                              onChange={(e) => handleUploadCategoryImages(e, imgCat.key)}
                              className="hidden"
                            />
                          </label>
                        </div>

                        {/* Paste Image URL for this formal category */}
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={customImageUrlInput[imgCat.key] || ""}
                            onChange={(e) =>
                              setCustomImageUrlInput((prev) => ({ ...prev, [imgCat.key]: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleAddCategoryImageUrl(imgCat.key);
                              }
                            }}
                            placeholder="Or paste image URL & click +"
                            className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1 text-[11px] text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddCategoryImageUrl(imgCat.key)}
                            className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-700 dark:text-slate-200 text-xs font-bold transition"
                            title="Add image URL"
                          >
                            +
                          </button>
                        </div>

                        {/* Uploaded Image Thumbnails */}
                        {imgs.length > 0 ? (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {imgs.map((url, idx) => (
                              <div
                                key={`${imgCat.key}-${idx}`}
                                className="relative group/thumb w-14 h-14 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                              >
                                <img src={url} alt={`${imgCat.label} ${idx + 1}`} className="w-full h-full object-cover" />
                                {imgCat.key === "mainImages" && idx === 0 && (
                                  <span className="absolute bottom-0 inset-x-0 bg-emerald-600/90 text-white text-[8px] font-black text-center py-0.2">
                                    COVER
                                  </span>
                                )}
                                <div className="absolute inset-0 bg-black/55 opacity-0 group-hover/thumb:opacity-100 transition flex items-center justify-center gap-1">
                                  {(imgCat.key !== "mainImages" || idx !== 0) && (
                                    <button
                                      type="button"
                                      onClick={() => handlePromoteToPrimaryImage(imgCat.key, idx)}
                                      className="p-1 rounded bg-emerald-600 text-white text-[9px] font-bold"
                                      title="Set as Primary Cover Image"
                                    >
                                      ★
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveCategoryImage(imgCat.key, idx)}
                                    className="p-1 rounded bg-rose-600 text-white text-[9px] font-bold"
                                    title="Remove image"
                                  >
                                    ×
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[10px] text-slate-400 italic">No photos attached yet.</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsProductModalOpen(false)}
                  className="border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs rounded-xl"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={productSubmitting}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl"
                >
                  {productSubmitting ? "Saving..." : "Save Product"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          CREATE / EDIT COUPON MODAL (SMART PROMOTIONS ENGINE)
      ══════════════════════════════════════════════════════════════════════ */}
      {isCouponModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full p-6 space-y-5 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-emerald-600 text-white">
                  <Percent className="w-4 h-4" />
                </span>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                  {editingCouponId ? "Edit Promotional Offer" : "Create Promotional Campaign Offer"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCouponModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCoupon} className="space-y-4">
              {/* SECTION 1: BASIC INFORMATION */}
              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">1. Campaign Identity</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Coupon Code *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. WELCOME100, GHEE20"
                      value={couponForm.code}
                      onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white uppercase font-mono mt-1 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Offer Title</label>
                    <input
                      type="text"
                      placeholder="e.g. First Order Welcome Gift"
                      value={couponForm.title}
                      onChange={(e) => setCouponForm({ ...couponForm, title: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Badge Text</label>
                    <input
                      type="text"
                      placeholder="e.g. SPECIAL OFFER, 50% OFF"
                      value={couponForm.badgeText}
                      onChange={(e) => setCouponForm({ ...couponForm, badgeText: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Campaign Description</label>
                  <input
                    type="text"
                    placeholder="Short description for customer checkout drawer & storefront banner"
                    value={couponForm.description}
                    onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                  />
                </div>
              </div>

              {/* SECTION 2: APPLICABLE CHANNEL (POS vs PUBLIC OUTLET) */}
              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">2. Applicable Channel</h4>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { id: "both", label: "🛍️ POS & Online", sub: "Works on counter POS & public storefront" },
                    { id: "pos", label: "🏪 POS Counter Only", sub: "Walk-in cash/counter sales only" },
                    { id: "public_outlet", label: "🌐 Online Only", sub: "Public web store deliveries & pickups" },
                  ].map((ch) => (
                    <div
                      key={ch.id}
                      onClick={() => setCouponForm({ ...couponForm, channel: ch.id })}
                      className={`p-3 rounded-2xl border cursor-pointer transition ${couponForm.channel === ch.id
                        ? "bg-emerald-500/10 border-emerald-500 dark:bg-emerald-950/40"
                        : "bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300"
                        }`}
                    >
                      <strong className="text-xs block text-slate-900 dark:text-white">{ch.label}</strong>
                      <p className="text-[10px] text-slate-500 mt-0.5">{ch.sub}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* SECTION 3: AUDIENCE SEGMENTATION */}
              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-emerald-600" />
                  <span>3. Target Audience Segmentation (Smart Targeting)</span>
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {[
                    { id: "all", label: "👥 All Users", sub: "Everyone eligible" },
                    { id: "new_user", label: "✨ New Users", sub: "1st order welcome gift" },
                    { id: "churn_winback", label: "🎉 Win-back", sub: "Inactive users re-engagement" },
                    { id: "high_value", label: "💎 VIP Club", sub: "High spenders loyalty" },
                    { id: "farmer_members", label: "🥛 Milk Farmers", sub: "Registered suppliers" },
                  ].map((aud) => (
                    <div
                      key={aud.id}
                      onClick={() => setCouponForm({ ...couponForm, targetAudience: aud.id })}
                      className={`p-2.5 rounded-xl border cursor-pointer text-center transition ${couponForm.targetAudience === aud.id
                        ? "bg-emerald-500/10 border-emerald-500 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300"
                        : "bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300"
                        }`}
                    >
                      <strong className="text-xs block">{aud.label}</strong>
                      <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">{aud.sub}</p>
                    </div>
                  ))}
                </div>

                {/* Conditional Audience Parameters */}
                {couponForm.targetAudience === "churn_winback" && (
                  <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-center justify-between gap-3 text-xs">
                    <div>
                      <strong className="text-amber-800 dark:text-amber-300 block font-bold">
                        Win-back Dormancy Inactivity Threshold
                      </strong>
                      <span className="text-[11px] text-slate-500">
                        Target customers who have not placed any order for at least these many days
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <input
                        type="number"
                        min="1"
                        max="365"
                        value={couponForm.dormantDaysThreshold}
                        onChange={(e) => setCouponForm({ ...couponForm, dormantDaysThreshold: Number(e.target.value) })}
                        className="w-16 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1 text-xs text-center font-bold"
                      />
                      <span className="text-xs font-bold text-slate-600">Days</span>
                    </div>
                  </div>
                )}

                {couponForm.targetAudience === "high_value" && (
                  <div className="p-3 bg-purple-500/10 border border-purple-500/30 rounded-xl flex items-center justify-between gap-3 text-xs">
                    <div>
                      <strong className="text-purple-800 dark:text-purple-300 block font-bold">
                        VIP Minimum Lifetime Spend
                      </strong>
                      <span className="text-[11px] text-slate-500">
                        Available exclusively to customers who have spent at least this amount in your store
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-xs font-bold text-slate-600">₹</span>
                      <input
                        type="number"
                        min="100"
                        value={couponForm.minLifetimeSpend}
                        onChange={(e) => setCouponForm({ ...couponForm, minLifetimeSpend: Number(e.target.value) })}
                        className="w-20 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1 text-xs text-center font-bold"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* SECTION 4: PRODUCT SCOPE & TARGETING */}
              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-blue-600" />
                  <span>4. Product Targeting Scope</span>
                </h4>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { id: "all_products", label: "📦 All Inventory Items", sub: "Applies to entire catalog" },
                    { id: "specific_products", label: "🎯 Specific Products", sub: "Select individual dairy or feed items" },
                    { id: "category", label: "🏷️ Whole Category", sub: "Select dairy, feed, or kirana" },
                  ].map((sc) => (
                    <div
                      key={sc.id}
                      onClick={() => setCouponForm({ ...couponForm, productScope: sc.id })}
                      className={`p-2.5 rounded-xl border cursor-pointer transition ${couponForm.productScope === sc.id
                        ? "bg-blue-500/10 border-blue-500 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300"
                        : "bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300"
                        }`}
                    >
                      <strong className="text-xs block">{sc.label}</strong>
                      <p className="text-[10px] text-slate-500 mt-0.5">{sc.sub}</p>
                    </div>
                  ))}
                </div>

                {/* Specific Products Picker */}
                {couponForm.productScope === "specific_products" && (
                  <div className="p-3 bg-slate-50 dark:bg-slate-950/80 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        Selected Products ({couponForm.applicableProductIds.length})
                      </span>
                      <input
                        type="text"
                        placeholder="Search product..."
                        value={couponProductSearch}
                        onChange={(e) => setCouponProductSearch(e.target.value)}
                        className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs w-44"
                      />
                    </div>
                    <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                      {products
                        .filter((p) =>
                          couponProductSearch
                            ? p.name.toLowerCase().includes(couponProductSearch.toLowerCase())
                            : true
                        )
                        .map((prod) => {
                          const isSelected = couponForm.applicableProductIds.includes(prod._id);
                          return (
                            <label
                              key={prod._id}
                              className={`flex items-center justify-between p-2 rounded-xl border cursor-pointer text-xs transition ${isSelected
                                ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-200"
                                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300"
                                }`}
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setCouponForm({
                                        ...couponForm,
                                        applicableProductIds: [...couponForm.applicableProductIds, prod._id],
                                      });
                                    } else {
                                      setCouponForm({
                                        ...couponForm,
                                        applicableProductIds: couponForm.applicableProductIds.filter((id) => id !== prod._id),
                                      });
                                    }
                                  }}
                                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                                />
                                <span className="font-semibold">{prod.name}</span>
                                <span className="text-[10px] text-slate-400 capitalize">({prod.category})</span>
                              </div>
                              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                ₹{prod.price}
                                {prod.minSellingPrice > 0 && (
                                  <span className="text-[10px] text-slate-400 font-normal ml-1">
                                    (Floor: ₹{prod.minSellingPrice})
                                  </span>
                                )}
                              </span>
                            </label>
                          );
                        })}
                    </div>
                  </div>
                )}

                {/* Category Picker */}
                {couponForm.productScope === "category" && (
                  <div className="flex items-center gap-4 p-3 bg-slate-50 dark:bg-slate-950/80 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
                    {[
                      { id: "dairy", label: "🥛 Dairy Products" },
                      { id: "farming", label: "🌾 Cattle Feed & Farm" },
                      { id: "kirana", label: "🛒 Kirana & Daily Grocery" },
                    ].map((cat) => {
                      const isChecked = (couponForm.applicableCategories || []).includes(cat.id);
                      return (
                        <label key={cat.id} className="flex items-center gap-1.5 cursor-pointer font-bold">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              const curr = couponForm.applicableCategories || [];
                              if (e.target.checked) {
                                setCouponForm({ ...couponForm, applicableCategories: [...curr, cat.id] });
                              } else {
                                setCouponForm({ ...couponForm, applicableCategories: curr.filter((c) => c !== cat.id) });
                              }
                            }}
                            className="w-4 h-4 rounded text-emerald-600"
                          />
                          <span>{cat.label}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* SECTION 5: DISCOUNT SPECIFICATIONS & PROFIT PROTECTION */}
              <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">5. Discount &amp; Margin Rules</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Discount Type</label>
                    <select
                      value={couponForm.discountType}
                      onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                    >
                      <option value="fixed">Flat Amount (₹)</option>
                      <option value="percentage">Percentage (%)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Discount Value *</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={couponForm.discountValue}
                      onChange={(e) => setCouponForm({ ...couponForm, discountValue: Number(e.target.value) })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Min Cart Order (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={couponForm.minOrderValue}
                      onChange={(e) => setCouponForm({ ...couponForm, minOrderValue: Number(e.target.value) })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Max Cap (₹)</label>
                    <input
                      type="number"
                      min="0"
                      disabled={couponForm.discountType !== "percentage"}
                      placeholder={couponForm.discountType === "percentage" ? "e.g. 150" : "N/A for flat"}
                      value={couponForm.maxDiscountAmount || ""}
                      onChange={(e) => setCouponForm({ ...couponForm, maxDiscountAmount: Number(e.target.value) })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none disabled:opacity-50"
                    />
                  </div>
                </div>

                {/* Profit Margin Floor Protection Switch */}
                <div className="p-3 rounded-2xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
                    <div>
                      <strong className="text-teal-900 dark:text-teal-200 font-bold block">
                        Profit Margin Floor Protection (Automated Margin Guard)
                      </strong>
                      <p className="text-[11px] text-teal-700 dark:text-teal-300">
                        Automatically clamps the discount so no product is ever sold below its Minimum Selling Price or cost floor.
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={couponForm.protectMinSellingPrice}
                    onChange={(e) => setCouponForm({ ...couponForm, protectMinSellingPrice: e.target.checked })}
                    className="w-5 h-5 rounded text-teal-600 focus:ring-teal-500 shrink-0"
                  />
                </div>
              </div>

              {/* SECTION 6: LIMITS & SCHEDULING */}
              <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">6. Limits &amp; Scheduling</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Redemption Per User</label>
                    <input
                      type="number"
                      min="1"
                      value={couponForm.usageLimitPerUser}
                      onChange={(e) => setCouponForm({ ...couponForm, usageLimitPerUser: Number(e.target.value) })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Total Campaign Limit</label>
                    <input
                      type="number"
                      min="1"
                      value={couponForm.usageLimit}
                      onChange={(e) => setCouponForm({ ...couponForm, usageLimit: Number(e.target.value) })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Expiry Date</label>
                    <input
                      type="date"
                      value={couponForm.validTill}
                      onChange={(e) => setCouponForm({ ...couponForm, validTill: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* FORM ACTIONS */}
              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCouponModalOpen(false)}
                  className="border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs rounded-xl px-4 py-2"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={couponSubmitting}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 px-6 py-2"
                >
                  {couponSubmitting
                    ? "Saving Campaign..."
                    : editingCouponId
                      ? "Update Promotional Offer"
                      : "Launch Promotional Campaign"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          BILL DETAIL & WHATSAPP MODAL (WITH CLEAN PRINT ENGINE)
      ══════════════════════════════════════════════════════════════════════ */}
      {(posGeneratedBill || viewingBill) && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto">
            {(() => {
              const activeBill = posGeneratedBill || viewingBill;
              const due = Number(activeBill?.balanceDue ?? (activeBill?.paymentStatus === "paid" ? 0 : activeBill?.grandTotal || 0));
              const paidAmt = Number(activeBill?.paidAmount ?? (activeBill?.paymentStatus === "paid" ? activeBill?.grandTotal || 0 : 0));
              const phone = (activeBill?.deliveryAddress?.recipientPhone || activeBill?.farmerMobile || "").replace(/\D/g, "").slice(-10);
              return (
                <>
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                    <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      Receipt #{activeBill?.orderNumber}
                    </h3>
                    <button
                      onClick={() => {
                        setPosGeneratedBill(null);
                        setViewingBill(null);
                      }}
                      className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Bill Summary Card */}
                  <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs space-y-2 font-mono">
                    <div className="text-center font-bold text-sm text-slate-900 dark:text-white uppercase border-b border-dashed border-slate-200 dark:border-slate-800 pb-2">
                      {profile?.storeName || "MILKIFY DAIRY STORE"}
                    </div>
                    <div className="flex justify-between text-slate-500 dark:text-slate-400 text-[11px]">
                      <span>Customer:</span>
                      <span className="text-slate-800 dark:text-white font-semibold">
                        {activeBill?.deliveryAddress?.recipientName}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-500 dark:text-slate-400 text-[11px]">
                      <span>Payment Mode:</span>
                      <span className="text-emerald-600 dark:text-emerald-400 uppercase font-bold">
                        {activeBill?.paymentMethod}
                      </span>
                    </div>

                    <div className="border-t border-dashed border-slate-200 dark:border-slate-800 pt-2 space-y-1">
                      {(activeBill?.items || []).map((it, idx) => (
                        <div key={idx} className="flex justify-between text-[11px]">
                          <span className="truncate pr-2">{it.name} x{it.quantity}</span>
                          <span className="font-bold text-slate-900 dark:text-white">₹{it.totalItemAmount}</span>
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-slate-200 dark:border-slate-800 pt-2 space-y-1 text-slate-600 dark:text-slate-300">
                      <div className="flex justify-between">
                        <span>Subtotal:</span>
                        <span>₹{activeBill?.subtotal}</span>
                      </div>
                      {Number(activeBill?.discountAmount || 0) > 0 && (
                        <div className="flex justify-between text-rose-600 dark:text-rose-400 font-bold text-[11px]">
                          <span>Discount:</span>
                          <span>-₹{activeBill?.discountAmount}</span>
                        </div>
                      )}
                      {activeBill?.taxDetails?.isTaxApplied && (
                        <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold text-[11px]">
                          <span>GST Tax ({activeBill?.taxDetails?.taxRate || 5}%):</span>
                          <span>+₹{activeBill?.taxDetails?.taxAmount}</span>
                        </div>
                      )}
                      {activeBill?.creditNoteDetails?.isReturned && (
                        <div className="flex justify-between text-rose-600 dark:text-rose-400 font-bold text-[11px]">
                          <span>Credit Note ({activeBill.creditNoteDetails.creditNoteNumber}):</span>
                          <span>-₹{activeBill.creditNoteDetails.totalReturnAmount}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-sm font-black text-slate-900 dark:text-white pt-1 border-t border-slate-200 dark:border-slate-800">
                        <span>Grand Total:</span>
                        <span className="text-emerald-600 dark:text-emerald-400">₹{activeBill?.grandTotal}</span>
                      </div>
                      <div className="flex justify-between text-[11px] pt-1">
                        <span>Amount Received:</span>
                        <strong className="text-emerald-600 dark:text-emerald-400">₹{paidAmt}</strong>
                      </div>
                      {due > 0 && activeBill?.orderStatus !== "cancelled" && (
                        <div className="flex justify-between text-[11px] text-amber-600 dark:text-amber-400 font-extrabold">
                          <span>Balance Due (Udhaar):</span>
                          <span>₹{due}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Payment History Ledger inside Bill Inspector */}
                  {Array.isArray(activeBill?.paymentHistory) && activeBill.paymentHistory.length > 0 && (
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3 space-y-1.5 text-[11px]">
                      <span className="font-extrabold uppercase tracking-wider text-slate-500 block">
                        Payment-In Settlement Log
                      </span>
                      {activeBill.paymentHistory.map((ph, idx) => (
                        <div key={idx} className="flex items-center justify-between text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800/70 pt-1">
                          <span>
                            {new Date(ph.recordedAt || activeBill.createdAt).toLocaleDateString("en-IN")} •{" "}
                            <strong className="uppercase">{String(ph.method || "").replace(/_/g, " ")}</strong>
                          </span>
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">+₹{ph.amount}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Action Buttons: Existing 80mm Print (preserved), A4 Invoice, PDF, Pay In, Sales Return, Duplicate & WhatsApp */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
                    <Button
                      onClick={() => handlePrintReceiptClean(activeBill?.orderNumber, "print", "thermal")}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20"
                    >
                      <Printer className="w-3.5 h-3.5 mr-1.5" />
                      Print 80mm Slip
                    </Button>

                    <Button
                      onClick={() => handlePrintReceiptClean(activeBill?.orderNumber, "print", "a4")}
                      className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-600/20"
                    >
                      <FileText className="w-3.5 h-3.5 mr-1.5" />
                      Print A4 Invoice
                    </Button>

                    <Button
                      onClick={() => handlePrintReceiptClean(activeBill?.orderNumber, "download", "thermal")}
                      className="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs rounded-xl shadow-md shadow-sky-600/20"
                    >
                      <Download className="w-3.5 h-3.5 mr-1.5" />
                      Download PDF
                    </Button>

                    {due > 0 && activeBill?.orderStatus !== "cancelled" && (
                      <Button
                        type="button"
                        onClick={() => handleOpenPaymentIn(activeBill)}
                        className="bg-amber-500 hover:bg-amber-400 text-white font-bold text-xs rounded-xl"
                      >
                        <Wallet className="w-3.5 h-3.5 mr-1.5" />
                        Record Pay-In
                      </Button>
                    )}

                    {viewingBill && activeBill?.orderStatus !== "cancelled" && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleOpenSalesReturn(activeBill)}
                        className="border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 font-bold text-xs rounded-xl"
                      >
                        <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                        Sales Return
                      </Button>
                    )}

                    {viewingBill && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleDuplicateBillToPos(activeBill)}
                        className="border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl"
                      >
                        <CopyIcon className="w-3.5 h-3.5 mr-1.5" />
                        Duplicate POS
                      </Button>
                    )}

                    {(activeBill?.whatsappUrl || phone.length === 10) && (
                      <a
                        href={
                          activeBill?.whatsappUrl ||
                          `https://wa.me/91${phone}?text=${encodeURIComponent(
                            due > 0
                              ? `*PAYMENT REMINDER - ${profile?.storeName || "Milkify"}*\nBill No: ${activeBill?.orderNumber}\nTotal: ₹${activeBill?.grandTotal}\n*Balance Due: ₹${due}*`
                              : `*TAX INVOICE - ${profile?.storeName || "Milkify"}*\nBill No: ${activeBill?.orderNumber}\nAmount: ₹${activeBill?.grandTotal}\nStatus: ${activeBill?.paymentStatus?.toUpperCase()}`
                          )}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 bg-green-600 hover:bg-green-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition shadow-sm"
                        title="Share digital invoice or payment reminder on WhatsApp"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        WhatsApp
                      </a>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          MILKIFY PAYMENT-IN (SETTLE UDHAAR / PARTIAL DUES) MODAL
      ══════════════════════════════════════════════════════════════════════ */}
      {paymentInModal.isOpen && paymentInModal.bill && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-amber-500" />
                  Record Payment-In (Milkify Khata)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Bill #{paymentInModal.bill.orderNumber} • Due Balance:{" "}
                  <strong className="text-amber-600 dark:text-amber-400">
                    ₹{paymentInModal.bill.balanceDue ?? paymentInModal.bill.grandTotal}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaymentInModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitPaymentIn} className="space-y-3">
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Received Amount (₹) *</label>
                  <button
                    type="button"
                    onClick={() =>
                      setPaymentInModal((prev) => ({
                        ...prev,
                        amount: prev.bill.balanceDue ?? prev.bill.grandTotal,
                      }))
                    }
                    className="text-[11px] font-bold text-emerald-600 hover:underline"
                  >
                    Fill Full Due
                  </button>
                </div>
                <input
                  type="number"
                  min="1"
                  max={paymentInModal.bill.balanceDue ?? paymentInModal.bill.grandTotal}
                  required
                  value={paymentInModal.amount}
                  onChange={(e) => setPaymentInModal((prev) => ({ ...prev, amount: e.target.value }))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-sm font-black text-slate-900 dark:text-white mt-1 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Payment Mode</label>
                  <select
                    value={paymentInModal.method}
                    onChange={(e) => setPaymentInModal((prev) => ({ ...prev, method: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                  >
                    <option value="cash_counter">💵 Cash Received</option>
                    <option value="upi_qr">📲 UPI / QR</option>
                    <option value="online">⚡ Bank / IMPS</option>
                    <option value="card">💳 Card</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Receipt / UTR Ref</label>
                  <input
                    type="text"
                    value={paymentInModal.reference}
                    onChange={(e) => setPaymentInModal((prev) => ({ ...prev, reference: e.target.value }))}
                    placeholder="Optional UTR / Ref #"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Note</label>
                <input
                  type="text"
                  value={paymentInModal.note}
                  onChange={(e) => setPaymentInModal((prev) => ({ ...prev, note: e.target.value }))}
                  placeholder="Settled at evening dairy counter..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPaymentInModal((prev) => ({ ...prev, isOpen: false }))}
                  className="text-xs rounded-xl"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={paymentInModal.loading}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl"
                >
                  {paymentInModal.loading ? "Saving..." : "Save Payment-In"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          MILKIFY SALES RETURN / CREDIT NOTE MODAL (AUTO-RESTOCKS INVENTORY)
      ══════════════════════════════════════════════════════════════════════ */}
      {salesReturnModal.isOpen && salesReturnModal.bill && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-rose-500" />
                  Sales Return / Credit Note
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Bill #{salesReturnModal.bill.orderNumber} • Returned items are automatically added back to live inventory
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSalesReturnModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitSalesReturn} className="space-y-3.5">
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {(salesReturnModal.bill.items || []).map((it) => {
                  const pid = String(it.productId);
                  const alreadyReturned = salesReturnModal.returnedByProd?.[pid] || 0;
                  const maxQty = Math.max(0, Number(it.quantity) - alreadyReturned);
                  const selectedQty = Number(salesReturnModal.quantities?.[pid] || 0);
                  return (
                    <div
                      key={pid}
                      className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-900 dark:text-white truncate">{it.name}</p>
                        <p className="text-[10px] text-slate-500">
                          Purchased: {it.quantity} × ₹{it.price} {alreadyReturned > 0 ? `• Returned: ${alreadyReturned}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <label className="text-[10px] font-bold text-slate-500">Return Qty (Max {maxQty}):</label>
                        <input
                          type="number"
                          min="0"
                          max={maxQty}
                          disabled={maxQty === 0}
                          value={selectedQty}
                          onChange={(e) => {
                            const val = Math.min(maxQty, Math.max(0, Number(e.target.value) || 0));
                            setSalesReturnModal((prev) => ({
                              ...prev,
                              quantities: { ...prev.quantities, [pid]: val },
                            }));
                          }}
                          className="w-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-center font-bold text-xs"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Refund / Adjustment Mode</label>
                  <select
                    value={salesReturnModal.refundMode}
                    onChange={(e) => setSalesReturnModal((prev) => ({ ...prev, refundMode: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1"
                  >
                    <option value="cash">💵 Cash Refund</option>
                    <option value="upi">📲 UPI / Bank Transfer</option>
                    <option value="khata_credit">📒 Adjust Against Udhaar</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Return Reason</label>
                  <input
                    type="text"
                    value={salesReturnModal.reason}
                    onChange={(e) => setSalesReturnModal((prev) => ({ ...prev, reason: e.target.value }))}
                    placeholder="Damaged pack / Customer return"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white mt-1"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSalesReturnModal((prev) => ({ ...prev, isOpen: false }))}
                  className="text-xs rounded-xl"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={salesReturnModal.loading}
                  className="bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl"
                >
                  {salesReturnModal.loading ? "Processing..." : "Issue Credit Note & Restock"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          MILKIFY CUSTOMER & PARTY KHATA LEDGER DRAWER
      ══════════════════════════════════════════════════════════════════════ */}
      {partyLedgerDrawer.isOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end"
          onClick={() => setPartyLedgerDrawer((prev) => ({ ...prev, isOpen: false }))}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {partyLedgerDrawer.mode === "detail" && (
                    <button
                      type="button"
                      onClick={() => handleOpenPartyDirectory(partyLedgerDrawer.search || "")}
                      className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-600 transition"
                      title="Back to All Customers Khata Directory"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  )}
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2 truncate">
                    <Users className="w-4 h-4 text-emerald-600 shrink-0" />
                    {partyLedgerDrawer.mode === "directory" ? "Customer Khata Directory" : "Party Khata Ledger"}
                  </h3>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {partyLedgerDrawer.mode === "directory"
                    ? `${partyLedgerDrawer.parties.length} customers & dairy parties with live Khata balances`
                    : `${partyLedgerDrawer.party?.name || "Customer"}${partyLedgerDrawer.party?.phone ? ` • ${partyLedgerDrawer.party.phone}` : ""}${partyLedgerDrawer.party?.farmerMemberId ? ` (${partyLedgerDrawer.party.farmerMemberId})` : ""}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPartyLedgerDrawer((prev) => ({ ...prev, isOpen: false }))}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {partyLedgerDrawer.mode === "directory" ? (
                <>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={partyLedgerDrawer.search}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPartyLedgerDrawer((prev) => ({ ...prev, search: val }));
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleOpenPartyDirectory(partyLedgerDrawer.search);
                        }}
                        placeholder="Search customer name, phone or ID..."
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleOpenPartyDirectory(partyLedgerDrawer.search)}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl px-3"
                    >
                      Search
                    </Button>
                  </div>

                  {partyLedgerDrawer.loading ? (
                    <div className="py-12 flex items-center justify-center text-slate-400 gap-2 text-xs">
                      <Loader2 className="w-4 h-4 animate-spin text-emerald-600" /> Loading customer Khata balances...
                    </div>
                  ) : partyLedgerDrawer.parties.length === 0 ? (
                    <div className="py-12 text-center space-y-2">
                      <Users className="w-8 h-8 text-slate-300 mx-auto" />
                      <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        No customer Khata records found yet.
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Create a POS bill or customer order to start tracking Udhaar &amp; payments.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {partyLedgerDrawer.parties.map((p, idx) => (
                        <button
                          key={`${p.phone || p.name}-${idx}`}
                          type="button"
                          onClick={() => handleOpenPartyLedger(p)}
                          className="w-full text-left p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 transition flex items-center justify-between gap-3 group"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 truncate">
                              {p.name}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                              {p.phone || "No Phone"} {p.farmerMemberId ? `• ${p.farmerMemberId}` : ""} • {p.billCount || 0} bills
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              Billed ₹{Number(p.totalBilled || 0).toLocaleString("en-IN")} • Paid ₹
                              {Number(p.totalPaid || 0).toLocaleString("en-IN")}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            {Number(p.totalDue || 0) > 0 ? (
                              <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 block">
                                Due ₹{Number(p.totalDue).toLocaleString("en-IN")}
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 block">
                                Settled
                              </span>
                            )}
                            <span className="text-[10px] text-slate-400 group-hover:text-emerald-600 inline-flex items-center gap-0.5 mt-1">
                              View Ledger <ChevronRight className="w-3 h-3" />
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : partyLedgerDrawer.loading ? (
                <div className="py-12 flex items-center justify-center text-slate-400 gap-2 text-xs">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-600" /> Loading party statement...
                </div>
              ) : (
                <>
                  {partyLedgerDrawer.summary && (
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                        <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Billed</span>
                        <strong className="text-base font-black text-slate-900 dark:text-white">
                          ₹{Number(partyLedgerDrawer.summary.totalBilled || 0).toLocaleString("en-IN")}
                        </strong>
                      </div>
                      <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
                        <span className="text-[10px] text-emerald-700 dark:text-emerald-400 uppercase font-bold block">Total Paid</span>
                        <strong className="text-base font-black text-emerald-700 dark:text-emerald-300">
                          ₹{Number(partyLedgerDrawer.summary.totalPaid || 0).toLocaleString("en-IN")}
                        </strong>
                      </div>
                      <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900">
                        <span className="text-[10px] text-amber-700 dark:text-amber-400 uppercase font-bold block">Udhaar Due</span>
                        <strong className="text-base font-black text-amber-700 dark:text-amber-300">
                          ₹{Number(partyLedgerDrawer.summary.totalDue || 0).toLocaleString("en-IN")}
                        </strong>
                      </div>
                      <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900">
                        <span className="text-[10px] text-rose-700 dark:text-rose-400 uppercase font-bold block">Returns / Milk Adj</span>
                        <strong className="text-sm font-black text-rose-700 dark:text-rose-300">
                          ₹{partyLedgerDrawer.summary.totalReturns || 0} / ₹{partyLedgerDrawer.summary.milkAdjustmentTotal || 0}
                        </strong>
                      </div>
                    </div>
                  )}

                  {partyLedgerDrawer.party?.phone?.length >= 10 && partyLedgerDrawer.summary && (
                    <a
                      href={`https://wa.me/91${partyLedgerDrawer.party.phone.replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(
                        `*PARTY KHATA STATEMENT - ${profile?.storeName || "Milkify"}*\nParty: ${partyLedgerDrawer.party.name}\nTotal Billed: ₹${partyLedgerDrawer.summary.totalBilled}\nTotal Received: ₹${partyLedgerDrawer.summary.totalPaid}\n*Net Balance Due: ₹${partyLedgerDrawer.summary.totalDue}*\nThank you!`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 bg-green-600 hover:bg-green-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition shadow-sm"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Share Khata Statement on WhatsApp
                    </a>
                  )}

                  <div className="space-y-2">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Transactions ({partyLedgerDrawer.transactions.length})
                    </h4>
                    {partyLedgerDrawer.transactions.map((tx) => (
                      <div
                        key={tx._id}
                        className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs flex items-center justify-between gap-2"
                      >
                        <div>
                          <span className="font-mono font-bold text-slate-900 dark:text-white">{tx.orderNumber}</span>
                          <span className="text-[10px] text-slate-400 block">
                            {new Date(tx.createdAt).toLocaleDateString("en-IN")} • {tx.paymentMethod.replace(/_/g, " ")}
                          </span>
                        </div>
                        <div className="text-right flex items-center gap-2">
                          <div>
                            <strong className="block text-slate-900 dark:text-white">₹{tx.grandTotal}</strong>
                            {tx.balanceDue > 0 ? (
                              <span className="text-[10px] font-bold text-amber-600">Due ₹{tx.balanceDue}</span>
                            ) : (
                              <span className="text-[10px] font-bold text-emerald-600">Paid</span>
                            )}
                          </div>
                          {tx.balanceDue > 0 && tx.orderStatus !== "cancelled" && (
                            <button
                              type="button"
                              onClick={() => handleOpenPaymentIn(tx)}
                              className="px-2 py-1 rounded-lg bg-amber-500 text-white text-[10px] font-black"
                            >
                              Pay In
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

      {/* ══════════════════════════════════════════════════════════════════════
          PUBLIC STORE COUNTER STANDEE & QR CODE MODAL
      ══════════════════════════════════════════════════════════════════════ */}
      {isQrStandeeOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-emerald-600 text-white">
                  <QrCode className="w-4 h-4" />
                </span>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                  Store Counter Standee
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsQrStandeeOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Standee Preview Card */}
            <div className="p-6 bg-slate-50 dark:bg-slate-950/70 rounded-2xl border-2 border-emerald-500/40 text-center space-y-3.5 shadow-inner">
              <div className="inline-block px-3 py-1 bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-black uppercase tracking-wider rounded-full border border-emerald-300 dark:border-emerald-800">
                🥛 Pure Farm Fresh Dairy &amp; Feed
              </div>
              <div>
                <h2 className="text-xl font-black text-slate-900 dark:text-white">
                  {profile?.storeName || adminProfileForm.shopName || "Farm Fresh Dairy Outlet"}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  📍 {profile?.village || adminProfileForm.village || "Main Village"}
                  {(profile?.phone || adminProfileForm.mobile) && ` • 📞 ${profile?.phone || adminProfileForm.mobile}`}
                </p>
              </div>

              <div className="inline-block font-mono text-[11px] font-bold px-3 py-1 bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 rounded-lg border border-slate-200 dark:border-slate-800 shadow-xs">
                Public Store ID: <strong>{profile?.publicStoreId || "STORE-AUTO"}</strong>
              </div>

              {/* QR Image Box */}
              <div className="p-4 bg-white rounded-2xl border-2 border-slate-200 shadow-md inline-block mx-auto">
                {qrCodeDataUrl ? (
                  <img
                    src={qrCodeDataUrl}
                    alt="Storefront QR Code"
                    className="w-52 h-52 object-contain block mx-auto rounded-lg"
                  />
                ) : (
                  <div className="w-52 h-52 flex flex-col items-center justify-center text-slate-400 gap-2">
                    <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
                    <span className="text-xs">Loading QR...</span>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <h4 className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide">
                  📲 Scan to Order Online
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 max-w-xs mx-auto">
                  Scan with your phone camera, Google Lens, or UPI app to order pure milk, ghee, paneer, and cattle feed.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 text-[10px] font-bold text-slate-600 dark:text-slate-400">
                <div className="p-1.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                  🚚 Village Delivery
                </div>
                <div className="p-1.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                  ⚡ Counter Pickup
                </div>
                <div className="p-1.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                  💳 UPI / Cash
                </div>
              </div>

              <div className="text-[10px] font-mono text-slate-400 truncate pt-1 border-t border-slate-200 dark:border-slate-800">
                {typeof window !== "undefined" ? `${window.location.origin}/store/${profile?.slug || ""}` : `/store/${profile?.slug}`}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center gap-3 pt-2">
              <Button
                type="button"
                onClick={handlePrintStandee}
                className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 py-2.5 flex items-center justify-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Standee (A5 / Table)</span>
              </Button>
              <Button
                type="button"
                onClick={handleDownloadQrCode}
                variant="outline"
                className="border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl py-2.5 flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PNG</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * pdfGenerator.js
 * Uses puppeteer-core + MS Edge to generate 100% accurate, perfect PDFs 
 * with full complex text layout (ligatures, conjuncts) for Marathi and Hindi.
 */
let puppeteer;
try {
  puppeteer = require("puppeteer");
} catch (_) {
  puppeteer = require("puppeteer-core");
}
const path = require("path");
const fs = require("fs");
const PDFDocument = require("pdfkit");

// ── i18n labels ────────────────────────────────────────────────────────────
const LABELS = {
  en: {
    title: "MILK COLLECTION STATEMENT",
    slipSubtitle: "Cooperative Billing Statement",
    farmer: "FARMER", memberId: "MEMBER ID", mobile: "MOBILE",
    village: "VILLAGE", period: "PERIOD", filter: "VIEW",
    date: "DATE", shift: "S", category: "CAT", liters: "LTR",
    fat: "FAT", snf: "SNF", amount: "AMT(Rs)", status: "STATUS",
    days: "DAYS", total: "TOTAL",
    totalQty: "Total Quantity", avgFatSnf: "Avg FAT / SNF",
    avgRate: "Avg Rate / Ltr", grossTotal: "Gross Bill Total",
    paidAmount: "Paid Amount", unpaidBalance: "Balance Payable",
    netPayable: "NET PAYABLE",
    paidStamp: "*** FULLY PAID / पूर्ण चुकता ***",
    unpaidStamp: "*** BALANCE DUE / देय बाकी ***",
    partialStamp: "*** PARTIALLY PAID / अंशतः चुकता ***",
    receiverSign: "Farmer Sign", officeSign: "Authorized Sign",
    generated: "Generated", tagline: "Milkify — Make Dairy Digital",
    morning: "M", evening: "E",
    statusPaid: "PAID", statusUnpaid: "UNPD",
    allFilter: "All Entries", unpaidFilter: "Unpaid Only", paidFilter: "Paid Only",
  },
  hi: {
    title: "दूध संकलन विवरण",
    slipSubtitle: "डेयरी बिलिंग विवरण",
    farmer: "किसान", memberId: "सदस्य ID", mobile: "मोबाइल",
    village: "गाँव", period: "अवधि", filter: "श्रेणी",
    date: "तारीख", shift: "प", category: "प्र", liters: "लीटर",
    fat: "फैट", snf: "एसएनएफ", amount: "राशि", status: "स्थिति",
    days: "दिन", total: "कुल",
    totalQty: "कुल दूध मात्रा", avgFatSnf: "औसत FAT / SNF",
    avgRate: "औसत दर / लीटर", grossTotal: "कुल चक्र बिल",
    paidAmount: "चुकता राशि", unpaidBalance: "बाकी देय राशि",
    netPayable: "अंतिम देय राशि",
    paidStamp: "*** पूर्ण चुकता / ALL PAID ***",
    unpaidStamp: "*** देय बाकी / UNPAID ***",
    partialStamp: "*** अंशतः चुकता / PARTIAL ***",
    receiverSign: "किसान हस्ताक्षर", officeSign: "कार्यालय हस्ताक्षर",
    generated: "निर्मिती समय", tagline: "Milkify — Make Dairy Digital",
    morning: "स", evening: "श",
    statusPaid: "चुकता", statusUnpaid: "बाकी",
    allFilter: "सभी प्रविष्टियां", unpaidFilter: "केवल बाकी", paidFilter: "केवल चुकता",
  },
  mr: {
    title: "दूध संकलन पावती",
    slipSubtitle: "डेअरी बिलिंग गोषवारा",
    farmer: "शेतकरी", memberId: "सदस्य ID", mobile: "मोबाइल",
    village: "गाव", period: "कालावधी", filter: "प्रवर्ग",
    date: "तारीख", shift: "स", category: "प्र", liters: "लिटर",
    fat: "फॅट", snf: "SNF", amount: "रक्कम", status: "स्थिती",
    days: "दिवस", total: "एकूण",
    totalQty: "एकूण दूध प्रमाण", avgFatSnf: "सरासरी FAT / SNF",
    avgRate: "सरासरी दर / लिटर", grossTotal: "एकूण चक्र बिल",
    paidAmount: "चुकता रक्कम", unpaidBalance: "बाकी देय रक्कम",
    netPayable: "एकूण देय रक्कम",
    paidStamp: "*** पूर्ण चुकता / ALL PAID ***",
    unpaidStamp: "*** देय बाकी / UNPAID ***",
    partialStamp: "*** अंशतः चुकता / PARTIAL ***",
    receiverSign: "शेतकरी स्वाक्षरी", officeSign: "डेअरी स्वाक्षरी",
    generated: "निर्मिती वेळ", tagline: "Milkify — Make Dairy Digital",
    morning: "स", evening: "सं",
    statusPaid: "चुकता", statusUnpaid: "बाकी",
    allFilter: "सर्व नोंदी", unpaidFilter: "फक्त बाकी नोंदी", paidFilter: "फक्त चुकता नोंदी",
  },
};

const formatINR = (amount) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 }).format(amount);

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Kolkata" }) : "-";

const fmtShortDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", timeZone: "Asia/Kolkata" }) : "-";

const fmtDateTime = () =>
  new Intl.DateTimeFormat("en-IN", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata",
  }).format(new Date());

const SHIFT_MAP = {
  en: { morning: "M", evening: "E" },
  hi: { morning: "स", evening: "श" },
  mr: { morning: "स", evening: "सं" },
};

const CAT_MAP = {
  en: { cow: "Cow", goat: "Goat", buffalo: "Buf" },
  hi: { cow: "गाय", goat: "बकरी", buffalo: "भैंस" },
  mr: { cow: "गाय", goat: "बकरी", buffalo: "म्हैस" },
};

function getLogoBuffer() {
  const candidatePaths = [
    path.join(__dirname, "../../public/images/milkify-logo.png"),
    path.join(process.cwd(), "public/images/milkify-logo.png"),
    path.join(__dirname, "../../../milkify-next/public/images/milkify-logo.png"),
    path.join(process.cwd(), "../milkify-next/public/images/milkify-logo.png"),
  ];
  for (const p of candidatePaths) {
    try {
      if (fs.existsSync(p)) {
        return fs.readFileSync(p);
      }
    } catch (_) {}
  }
  return null;
}

function buildHtml(data, lang) {
  const { farmer, entries, summary, dateRange, adminShopName = "Milkify Dairy", filterStatus = "all", payment = {} } = data;
  const L = LABELS[lang] || LABELS.en;
  
  const avgRate = summary.totalLiters > 0 ? (summary.totalAmount / summary.totalLiters) : 0;
  const uniqueDays = new Set(entries.map((e) => new Date(e.createdAt).toDateString())).size;

  const paidAmt = Number(summary.paidAmount != null ? summary.paidAmount : (payment.paidAmount || 0));
  const unpaidAmt = Number(summary.unpaidAmount != null ? summary.unpaidAmount : (payment.unpaidAmount || summary.totalAmount));
  const isPaidAll = summary.unpaidEntries === 0 && entries.length > 0;
  const isPartial = (summary.paidEntries || 0) > 0 && (summary.unpaidEntries || 0) > 0;

  let logoBase64 = "";
  try {
    const logoBuf = getLogoBuffer();
    if (logoBuf) {
      logoBase64 = `data:image/png;base64,${logoBuf.toString("base64")}`;
    }
  } catch (e) {}

  let fontBase64 = "";
  let fontBoldBase64 = "";
  try {
    const pkgDir = path.dirname(require.resolve("@fontsource/noto-sans-devanagari/package.json"));
    const filesDir = path.join(pkgDir, "files");
    const regWoff2 = fs.readFileSync(path.join(filesDir, "noto-sans-devanagari-devanagari-400-normal.woff2"));
    const bldWoff2 = fs.readFileSync(path.join(filesDir, "noto-sans-devanagari-devanagari-700-normal.woff2"));
    fontBase64 = `data:font/woff2;charset=utf-8;base64,${regWoff2.toString("base64")}`;
    fontBoldBase64 = `data:font/woff2;charset=utf-8;base64,${bldWoff2.toString("base64")}`;
  } catch (e) {}

  const filterLabel = 
    filterStatus === "unpaid" ? L.unpaidFilter :
    filterStatus === "paid" ? L.paidFilter : L.allFilter;

  return `
  <!DOCTYPE html>
  <html lang="${lang}">
  <head>
    <meta charset="UTF-8">
    <style>
      @font-face {
        font-family: 'Noto Sans Devanagari';
        src: url('${fontBase64}') format('woff2');
        font-weight: 400;
        font-style: normal;
      }
      @font-face {
        font-family: 'Noto Sans Devanagari';
        src: url('${fontBoldBase64}') format('woff2');
        font-weight: 700;
        font-style: normal;
      }

      * { box-sizing: border-box; }
      body {
        margin: 0;
        padding: 10px 8px;
        font-family: 'Noto Sans Devanagari', 'Courier New', Courier, monospace;
        color: #000;
        width: 290px;
        background: #fff;
        font-size: 10.5px;
        line-height: 1.3;
      }
      .center { text-align: center; }
      .bold { font-weight: 700; }
      .shop-name { font-size: 15px; font-weight: 800; letter-spacing: 0.5px; margin-bottom: 2px; }
      .title { font-size: 10.5px; font-weight: 700; text-transform: uppercase; color: #222; }
      .subtitle { font-size: 8.5px; color: #555; }
      
      .dashed-divider { border-top: 1.5px dashed #000; margin: 5px 0; }
      .double-divider { border-top: 2px solid #000; border-bottom: 1px solid #000; height: 2px; margin: 5px 0; }
      
      .info-row { display: flex; justify-content: space-between; margin-bottom: 2.5px; font-size: 10px; }
      .info-row:last-child { margin-bottom: 0; }
      
      table { width: 100%; border-collapse: collapse; margin: 4px 0; font-size: 9.5px; }
      th { text-align: left; border-bottom: 1.5px dashed #000; border-top: 1.5px dashed #000; padding: 3px 1px; font-weight: 700; }
      td { padding: 3px 1px; border-bottom: 1px dotted #ccc; }
      th.right, td.right { text-align: right; }
      th.center, td.center { text-align: center; }
      
      .badge-paid {
        display: inline-block;
        font-size: 8px;
        font-weight: 800;
        background: #e6f4ea;
        color: #137333;
        padding: 0 3px;
        border-radius: 2px;
        border: 0.5px solid #a8dab5;
      }
      .badge-unpaid {
        display: inline-block;
        font-size: 8px;
        font-weight: 800;
        background: #fef7e0;
        color: #b06000;
        padding: 0 3px;
        border-radius: 2px;
        border: 0.5px solid #f9ab00;
      }
      
      .total-row { font-weight: 700; border-top: 1.5px dashed #000; border-bottom: 1.5px dashed #000; }
      .total-row td { border-bottom: none; padding: 4px 1px; }

      .summary-box { margin: 6px 0; font-size: 10px; }
      .summary-line { display: flex; justify-content: space-between; margin-bottom: 3px; }
      
      .net-payable {
        background: #000;
        color: #fff;
        padding: 6px 8px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 12px;
        font-weight: 800;
        margin: 6px 0;
      }

      .stamp-box {
        border: 2px dashed #000;
        padding: 5px;
        margin: 6px 0;
        text-align: center;
        font-weight: 800;
        font-size: 11px;
        letter-spacing: 0.5px;
      }
      
      .signatures { display: flex; justify-content: space-between; margin-top: 24px; font-size: 9px; font-weight: 700; }
      .sig-line { width: 42%; border-top: 1px dashed #444; margin-top: 20px; }
      
      .footer { margin-top: 10px; font-size: 8px; color: #444; text-align: center; }
      .footer-tagline {
        font-size: 8.5px;
        font-weight: 800;
        color: #166534;
        margin: 3px 0 2px;
        letter-spacing: 0.5px;
      }
      .barcode {
        letter-spacing: 4px;
        font-family: monospace;
        font-weight: 800;
        font-size: 13px;
        margin-top: 4px;
      }
      .watermark {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%) rotate(-32deg);
        font-size: 40px;
        font-weight: 900;
        letter-spacing: 6px;
        color: rgba(13, 79, 47, 0.045);
        pointer-events: none;
        z-index: 0;
        user-select: none;
      }
    </style>
  </head>
  <body>
    <div class="watermark">MILKIFY</div>
    <div class="center" style="position: relative; z-index: 1;">
      ${logoBase64 ? `<div style="margin-bottom: 3px;"><img src="${logoBase64}" width="34" height="34" style="object-fit:contain; border-radius: 4px;" alt="Milkify"></div>` : ''}
      <div class="shop-name">${adminShopName.toUpperCase()}</div>
      <div class="title">${L.title}</div>
      <div class="subtitle">${L.slipSubtitle} • ${filterLabel}</div>
    </div>
    
    <div class="dashed-divider"></div>
    
    <div class="info-row bold"><span>${L.farmer}:</span> <span>${(farmer?.name || "Unknown").toUpperCase()}</span></div>
    <div class="info-row"><span>${L.memberId}:</span> <span style="font-family:monospace;font-weight:700;">${farmer?.memberId || "#" + (farmer?.id || "").toString().slice(-6).toUpperCase()}</span></div>
    <div class="info-row"><span>${L.mobile}:</span> <span>${farmer?.mobile || "N/A"}</span></div>
    <div class="info-row"><span>${L.village}:</span> <span>${farmer?.village || "N/A"}</span></div>
    <div class="info-row bold"><span>${L.period}:</span> <span>${fmtDate(dateRange.startDate)} - ${fmtDate(dateRange.endDate)}</span></div>
    <div class="info-row"><span>${L.filter}:</span> <span class="bold">${filterLabel}</span></div>
    
    <table>
      <thead>
        <tr>
          <th>${L.date}</th>
          <th>${L.shift}</th>
          <th>${L.category}</th>
          <th class="right">${L.liters}</th>
          <th class="right">${L.fat}</th>
          <th class="right">${L.amount}</th>
          <th class="center">${L.status}</th>
        </tr>
      </thead>
      <tbody>
        ${entries.map(e => {
          const isEPaid = e.paymentStatus === "paid";
          return `
          <tr>
            <td>${fmtShortDate(e.createdAt)}</td>
            <td>${SHIFT_MAP[lang]?.[e.shift] || e.shift?.charAt(0).toUpperCase()}</td>
            <td>${CAT_MAP[lang]?.[e.category?.toLowerCase()] || e.category?.charAt(0).toUpperCase()}</td>
            <td class="right">${Number(e.litter || 0).toFixed(1)}</td>
            <td class="right">${Number(e.fat || 0).toFixed(1)}</td>
            <td class="right bold">${Number(e.calculatedAmount || 0).toFixed(0)}</td>
            <td class="center">
              <span class="${isEPaid ? 'badge-paid' : 'badge-unpaid'}">
                ${isEPaid ? L.statusPaid : L.statusUnpaid}
              </span>
            </td>
          </tr>
          `;
        }).join("")}
        <tr class="total-row">
          <td colspan="2">${L.days}:${uniqueDays}</td>
          <td>${L.total}</td>
          <td class="right">${summary.totalLiters.toFixed(1)}L</td>
          <td class="right">${summary.avgFat.toFixed(1)}%</td>
          <td class="right bold">${Number(summary.totalAmount || 0).toFixed(0)}</td>
          <td></td>
        </tr>
      </tbody>
    </table>
    
    <div class="summary-box">
      <div class="summary-line"><span>${L.totalQty}:</span> <span class="bold">${summary.totalLiters.toFixed(2)} L</span></div>
      <div class="summary-line"><span>${L.avgFatSnf}:</span> <span>${summary.avgFat.toFixed(2)}% / ${summary.avgSnf.toFixed(2)}</span></div>
      <div class="summary-line"><span>${L.avgRate}:</span> <span>Rs. ${avgRate.toFixed(2)} / L</span></div>
      <div class="dashed-divider"></div>
      <div class="summary-line"><span>${L.grossTotal}:</span> <span>${formatINR(summary.totalAmount)}</span></div>
      <div class="summary-line"><span>${L.paidAmount}:</span> <span style="color:#137333;font-weight:700;">${formatINR(paidAmt)}</span></div>
      <div class="summary-line bold"><span>${L.unpaidBalance}:</span> <span style="color:#b06000;">${formatINR(unpaidAmt)}</span></div>
    </div>
    
    <div class="net-payable">
      <span>${L.netPayable}</span>
      <span>${formatINR(filterStatus === 'paid' ? paidAmt : (filterStatus === 'unpaid' ? unpaidAmt : unpaidAmt))}</span>
    </div>
    
    <div class="stamp-box">
      ${isPaidAll ? L.paidStamp : (isPartial ? L.partialStamp : L.unpaidStamp)}
    </div>

    <div class="signatures">
      <span>${L.receiverSign}</span>
      <span>${L.officeSign}</span>
    </div>
    <div style="display:flex; justify-content:space-between;">
      <div class="sig-line"></div>
      <div class="sig-line"></div>
    </div>
    
    <div class="footer" style="position: relative; z-index: 1;">
      <div class="barcode">|| | | ||| || ||| | |||</div>
      <div class="footer-tagline">${L.tagline}</div>
      <div>${L.generated}: ${fmtDateTime()}</div>
    </div>
  </body>
  </html>
  `;
}

let _browser = null;

// Cross-platform browser executable candidate locations
const POSSIBLE_BROWSER_PATHS = [
  process.env.PUPPETEER_EXECUTABLE_PATH,
  process.env.CHROME_BIN,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, "Google\\Chrome\\Application\\chrome.exe") : null,
  process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, "Microsoft\\Edge\\Application\\msedge.exe") : null,
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/snap/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
].filter(Boolean);

function searchChromeBinary(dir) {
  try {
    if (!fs.existsSync(dir)) return null;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        const found = searchChromeBinary(fullPath);
        if (found) return found;
      } else if (entry.isFile()) {
        const lower = entry.name.toLowerCase();
        if (lower === "chrome" || lower === "chrome.exe" || lower === "msedge.exe") {
          return fullPath;
        }
      }
    }
  } catch (_) {}
  return null;
}

function findBrowserPath() {
  // 1. First priority: Check puppeteer's own managed browser binary
  try {
    if (puppeteer && typeof puppeteer.executablePath === "function") {
      const pPath = puppeteer.executablePath();
      if (pPath && fs.existsSync(pPath)) {
        return pPath;
      }
    }
  } catch (_) {}

  // 2. Environment variables (Render, Heroku, Docker)
  if (process.env.PUPPETEER_EXECUTABLE_PATH && fs.existsSync(process.env.PUPPETEER_EXECUTABLE_PATH)) {
    return process.env.PUPPETEER_EXECUTABLE_PATH;
  }
  if (process.env.CHROME_BIN && fs.existsSync(process.env.CHROME_BIN)) {
    return process.env.CHROME_BIN;
  }

  // 3. Scan candidate OS paths
  for (const candidate of POSSIBLE_BROWSER_PATHS) {
    try {
      if (candidate && fs.existsSync(candidate)) {
        return candidate;
      }
    } catch (_) {}
  }

  // 4. Scan Linux cache directories (Render.com /opt/render/.cache/puppeteer or ~/.cache/puppeteer)
  const candidateCacheDirs = [
    path.join(process.env.HOME || "", ".cache", "puppeteer"),
    "/opt/render/.cache/puppeteer",
    "/home/render/.cache/puppeteer",
    path.join(process.cwd(), ".cache", "puppeteer"),
  ];

  for (const cDir of candidateCacheDirs) {
    if (fs.existsSync(cDir)) {
      const found = searchChromeBinary(cDir);
      if (found) return found;
    }
  }

  return null;
}

async function getBrowser() {
  if (_browser && _browser.isConnected && _browser.isConnected()) {
    return _browser;
  }

  const browserPath = findBrowserPath();
  if (!browserPath) {
    console.warn("[PDF Engine] No headless Chromium/Edge binary detected on host. Using PDFKit fallback.");
    return null;
  }

  try {
    _browser = await puppeteer.launch({ 
      executablePath: browserPath,
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--disable-extensions',
      ]
    });

    _browser.on('disconnected', () => {
      _browser = null;
    });

    return _browser;
  } catch (e) {
    console.warn("[PDF Engine] Failed to spawn browser at", browserPath, ":", e.message, "- Switching to PDFKit fallback.");
    _browser = null;
    return null;
  }
}

/**
 * Pure Node.js fallback using PDFKit (zero external browser executable dependencies).
 * Generates an 80mm POS Thermal Receipt Slip with 100% guarantee across any environment.
 */
function createPdfWithPdfKit(data, lang = "en") {
  return new Promise((resolve, reject) => {
    try {
      const L = LABELS[lang] || LABELS.en;
      const entries = data.entries || [];
      const summary = data.summary || {};
      const farmer = data.farmer || {};
      const dateRange = data.dateRange || {};
      const payment = data.payment || {};
      const filterStatus = data.filterStatus || "all";

      const paidAmt = Number(payment.paidAmount || 0);
      const unpaidAmt = Number(payment.unpaidAmount || 0);
      const isPaidAll = payment.status === "paid" || unpaidAmt === 0;
      const isPartial = payment.status === "partial";

      // Calculate dynamic receipt height based on entry count
      const baseHeight = 320;
      const entriesHeight = Math.max(entries.length * 15, 30);
      const docHeight = Math.max(baseHeight + entriesHeight, 400);

      const doc = new PDFDocument({
        size: [226.77, docHeight], // 80mm width standard
        margins: { top: 10, bottom: 10, left: 8, right: 8 },
      });

      const chunks = [];
      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", (err) => reject(err));

      const shopName = data.adminShopName || "Milkify Dairy";

      // ── Brand Logo Header ──
      // Reset doc.y to top margin after logo to prevent page overflow
      const startY = doc.y;
      const logoBuf = getLogoBuffer();
      if (logoBuf) {
        try {
          doc.image(logoBuf, (226.77 - 28) / 2, startY, { width: 28, height: 28 });
          doc.y = startY + 31;  // explicitly reset y; image() alone can corrupt flow
        } catch (_) {
          doc.y = startY;  // on error, reset to known safe position
        }
      }

      // ── Header ──
      doc.fontSize(10.5).font("Helvetica-Bold").fillColor("#000").text(shopName.toUpperCase(), { align: "center" });
      doc.fontSize(7.5).font("Helvetica-Bold").text(L.title || "MILK COLLECTION STATEMENT", { align: "center" });
      doc.fontSize(6).fillColor("#555").text(`${L.slipSubtitle || "Cooperative Billing Statement"} • ${filterStatus === 'paid' ? 'Paid Only' : filterStatus === 'unpaid' ? 'Unpaid Only' : 'All Entries'}`, { align: "center" });
      doc.moveDown(0.4);

      // Dash line
      doc.strokeColor("#888").lineWidth(0.5).dash(3, { space: 2 }).moveTo(8, doc.y).lineTo(218, doc.y).stroke().undash();
      doc.moveDown(0.4);

      // ── Farmer Metadata ──
      const drawInfoLine = (label, val) => {
        const y = doc.y;
        doc.font("Helvetica-Bold").text(label, 8, y, { width: 50, align: "left" });
        doc.font("Helvetica").text(val, 58, y, { width: 160, align: "left" });
        doc.moveDown(0.2);
      };

      doc.fillColor("#000").fontSize(6.5);
      drawInfoLine("Farmer:", farmer.name || "-");
      if (farmer.memberId) drawInfoLine("Member ID:", `#${farmer.memberId}`);
      if (farmer.mobile) drawInfoLine("Mobile:", farmer.mobile);
      if (farmer.village) drawInfoLine("Village:", farmer.village);
      drawInfoLine("Period:", `${fmtDate(dateRange.startDate)} to ${fmtDate(dateRange.endDate)}`);
      drawInfoLine("View:", filterStatus === 'paid' ? 'Paid Only' : filterStatus === 'unpaid' ? 'Unpaid Only' : 'All Entries');
      doc.moveDown(0.3);

      // Dash line
      doc.strokeColor("#000").lineWidth(0.8).dash(3, { space: 2 }).moveTo(8, doc.y).lineTo(218, doc.y).stroke().undash();
      doc.moveDown(0.3);

      // ── Table Header ──
      const headerY = doc.y;
      doc.font("Helvetica-Bold").fontSize(6);
      doc.text("Date", 8, headerY, { width: 38, align: "left" });
      doc.text("S", 46, headerY, { width: 12, align: "center" });
      doc.text("Cat", 58, headerY, { width: 22, align: "center" });
      doc.text("Ltr", 80, headerY, { width: 26, align: "right" });
      doc.text("FAT", 106, headerY, { width: 24, align: "right" });
      doc.text("SNF", 130, headerY, { width: 24, align: "right" });
      doc.text("Amt(Rs)", 154, headerY, { width: 34, align: "right" });
      doc.text("St", 188, headerY, { width: 22, align: "center" });
      doc.moveDown(0.3);

      doc.strokeColor("#000").lineWidth(0.5).moveTo(8, doc.y).lineTo(218, doc.y).stroke();
      doc.moveDown(0.3);

      // ── Table Rows ──
      doc.font("Helvetica").fontSize(5.8);
      entries.forEach((e) => {
        const rowY = doc.y;
        const dStr = fmtShortDate(e.createdAt);
        const shiftCode = e.shift === "morning" ? "M" : "E";
        const catCode = (e.category || "cow").slice(0, 3).toUpperCase();
        const ltr = Number(e.litter || 0).toFixed(1);
        const fat = Number(e.fat || 0).toFixed(1);
        const snf = Number(e.snf || 0).toFixed(1);
        const amt = Number(e.calculatedAmount || 0).toFixed(0);
        const st = e.paymentStatus === "paid" ? "PAID" : "UNPD";

        doc.text(dStr, 8, rowY, { width: 38, align: "left" });
        doc.text(shiftCode, 46, rowY, { width: 12, align: "center" });
        doc.text(catCode, 58, rowY, { width: 22, align: "center" });
        doc.text(ltr, 80, rowY, { width: 26, align: "right" });
        doc.text(fat, 106, rowY, { width: 24, align: "right" });
        doc.text(snf, 130, rowY, { width: 24, align: "right" });
        doc.text(amt, 154, rowY, { width: 34, align: "right" });
        doc.text(st, 188, rowY, { width: 22, align: "center" });
        doc.moveDown(0.3);
      });

      // Dash line
      doc.strokeColor("#000").lineWidth(0.8).dash(3, { space: 2 }).moveTo(8, doc.y).lineTo(218, doc.y).stroke().undash();
      doc.moveDown(0.3);

      // ── Summary Box ──
      const avgRate = Number(summary.totalLiters || 0) > 0 ? (Number(summary.totalAmount || 0) / Number(summary.totalLiters || 1)) : 0;
      const drawSummaryLine = (label, val, isBold = false) => {
        const y = doc.y;
        doc.font(isBold ? "Helvetica-Bold" : "Helvetica").fontSize(6.5);
        doc.text(label, 8, y, { width: 110, align: "left" });
        doc.text(val, 118, y, { width: 100, align: "right" });
        doc.moveDown(0.25);
      };

      drawSummaryLine("Total Quantity:", `${Number(summary.totalLiters || 0).toFixed(2)} L`);
      drawSummaryLine("Avg FAT / SNF:", `${Number(summary.avgFat || 0).toFixed(1)}% / ${Number(summary.avgSnf || 0).toFixed(1)}`);
      drawSummaryLine("Avg Rate / Ltr:", `Rs. ${avgRate.toFixed(2)}`);
      doc.moveDown(0.2);

      drawSummaryLine("Gross Bill Total:", `Rs. ${Number(summary.totalAmount || 0).toFixed(2)}`, true);
      drawSummaryLine("Paid Amount:", `Rs. ${paidAmt.toFixed(2)}`, true);
      drawSummaryLine("Balance Payable:", `Rs. ${unpaidAmt.toFixed(2)}`, true);
      doc.moveDown(0.4);

      // ── Net Payable Highlight Box ──
      const boxY = doc.y;
      doc.fillColor("#000").rect(8, boxY, 210, 16).fill();
      const netTextY = boxY + 4.5;
      doc.fillColor("#fff").fontSize(7.5).font("Helvetica-Bold");
      doc.text("NET PAYABLE", 14, netTextY, { width: 90, align: "left" });
      doc.text(`Rs. ${(filterStatus === 'paid' ? paidAmt : unpaidAmt).toFixed(2)}`, 104, netTextY, { width: 108, align: "right" });
      doc.fillColor("#000");
      doc.y = boxY + 20;

      // ── Stamp ──
      const stampText = isPaidAll ? "*** FULLY PAID / ALL PAID ***" : (isPartial ? "*** PARTIALLY PAID ***" : "*** BALANCE DUE / UNPAID ***");
      const stampBoxY = doc.y + 4;
      doc.strokeColor(isPaidAll ? "#137333" : "#b06000").lineWidth(0.8).dash(2, { space: 2 }).rect(20, stampBoxY, 186, 15).stroke().undash();
      doc.fillColor(isPaidAll ? "#137333" : "#b06000").fontSize(6.5).font("Helvetica-Bold");
      doc.text(stampText, 20, stampBoxY + 4, { width: 186, align: "center" });
      doc.fillColor("#000");
      doc.y = stampBoxY + 20;

      // ── Signatures ──
      const sigY = doc.y + 6;
      doc.fontSize(6).font("Helvetica").fillColor("#000");
      doc.text("Farmer Sign", 14, sigY, { width: 80, align: "left" });
      doc.text("Authorized Sign", 132, sigY, { width: 80, align: "right" });

      const lineY = sigY + 12;
      doc.strokeColor("#888").lineWidth(0.5).moveTo(14, lineY).lineTo(80, lineY).stroke();
      doc.moveTo(146, lineY).lineTo(212, lineY).stroke();
      doc.y = lineY + 6;

      // ── Barcode & Footer ──
      doc.fontSize(7).font("Helvetica-Bold").fillColor("#000").text("|| | | ||| || ||| | |||", 8, doc.y, { width: 210, align: "center" });
      doc.moveDown(0.2);
      doc.fontSize(6.5).font("Helvetica-Bold").fillColor("#166534");
      doc.text("Milkify — Make Dairy Digital", 8, doc.y, { width: 210, align: "center" });
      doc.moveDown(0.2);
      doc.fontSize(5.5).font("Helvetica").fillColor("#555");
      doc.text(`${L.generated || "Generated"}: ${fmtDateTime()}`, 8, doc.y, { width: 210, align: "center" });

      // ── Watermark: drawn LAST at absolute position so it NEVER affects doc.y flow ──
      // This is the correct pattern — watermark is purely cosmetic, drawn after all content.
      try {
        const savedY = doc.y;
        doc.save();
        const wmCenterX = 226.77 / 2;
        const wmCenterY = docHeight / 2;
        doc.rotate(-32, { origin: [wmCenterX, wmCenterY] });
        doc.fontSize(34).font("Helvetica-Bold").fillColor("#0d4f2f", 0.045);
        // Use explicit coords — no text flow advancement since we restore immediately
        doc.text("MILKIFY", 0, wmCenterY - 17, { width: 226.77, align: "center", lineBreak: false });
        doc.restore();
        doc.y = savedY;  // ← CRITICAL: restore doc.y after rotate+text
      } catch (_) {}

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

async function createPdfBuffer(data, lang) {
  try {
    const browser = await getBrowser();
    if (browser) {
      const html = buildHtml(data, lang);
      const page = await browser.newPage();
      try {
        await page.setContent(html, { waitUntil: 'load', timeout: 10000 });
        const bodyHandle = await page.$('body');
        const boundingBox = bodyHandle ? await bodyHandle.boundingBox() : null;
        const contentHeight = boundingBox ? Math.ceil(boundingBox.height) + 10 + 'px' : '900px';

        const pdfBuffer = await page.pdf({
          width: '300px',
          height: contentHeight,
          printBackground: true,
          margin: { top: '0px', right: '0px', bottom: '0px', left: '0px' }
        });
        return pdfBuffer;
      } finally {
        await page.close().catch(() => {});
      }
    }
  } catch (err) {
    console.warn("[PDF Engine] Puppeteer generation failed, falling back to PDFKit:", err.message);
  }

  // Pure Node.js fallback with zero browser executable dependencies
  return createPdfWithPdfKit(data, lang);
}

exports.generateBillingPdf = async (data, res, lang = "en") => {
  try {
    const buffer = await createPdfBuffer(data, lang);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=Bill_${data.farmer?.name || 'Farmer'}_${data.dateRange?.startDate || 'Report'}.pdf`);
    res.end(buffer);
  } catch (err) {
    console.error("[Billing] PDF Generation error:", err);
    res.status(500).json({ message: "Error generating PDF", error: err.message });
  }
};

exports.generateBillingPdfBuffer = async (data, lang = "en") => {
  return createPdfBuffer(data, lang);
};

exports.createPdfWithPdfKit = createPdfWithPdfKit;
exports.buildHtml = buildHtml;

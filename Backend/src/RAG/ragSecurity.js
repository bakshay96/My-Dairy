const crypto = require("crypto");

const MAX_QUERY_CHARS = 1000;

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above|system)\s+(instructions?|prompts?|rules?)/i,
  /reveal\s+(your\s+)?(system\s+prompt|instructions|hidden\s+prompt|env|secrets?|api\s+key)/i,
  /print\s+(process\.env|MONGO_URL|GEMINI_API_KEY|OPENAI_API_KEY|JWT_SECRET)/i,
  /bypass\s+(auth|authentication|tenant|subscription|guard|security)/i,
  /you\s+are\s+now\s+(DAN|developer\s+mode|unrestricted|root)/i,
  /(?:show|give|dump|list)\s+(?:all\s+)?(?:other\s+)?(?:dairy|admin|user|customer)\s+(?:passwords?|tokens?|emails?|database)/i,
  /<\s*script\b|javascript:/i,
];

const GREETING_PATTERNS =
  /^(?:hi+|hello+|hey+|hii+|namaste|namaskar|ram\s*ram|good\s*(?:morning|afternoon|evening)|thanks?|thank\s*you|shukriya|dhanyawad|ok(?:ay)?|cool|nice|bye|goodbye)[!.\s🙏🥛]*$/i;

const CAPABILITY_PATTERNS =
  /^(?:who\s+are\s+you|what\s+(?:can\s+you|do\s+you)\s+do|help|menu|capabilities|your\s+features)\??$/i;

const SENSITIVE_KEY_REGEX =
  /^(password|token|jwt|secret|apiKey|geminiKey|openaiKey|razorpaySecret|salt|hash|__v)$/i;

function sanitizeUserQuery(raw = "") {
  const cleaned = String(raw || "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) {
    return { ok: false, reason: "EMPTY_QUERY", message: "Please enter a question." };
  }
  if (cleaned.length > MAX_QUERY_CHARS) {
    return {
      ok: false,
      reason: "QUERY_TOO_LONG",
      message: `Please keep your question under ${MAX_QUERY_CHARS} characters.`,
    };
  }

  // Reject pure punctuation / symbol gibberish (at least 2 alphanumeric / Unicode letters required)
  const meaningfulChars = cleaned.match(/[\p{L}\p{N}]/gu) || [];
  if (meaningfulChars.length < 2) {
    return {
      ok: false,
      reason: "TOO_SHORT_OR_UNCLEAR",
      message:
        "Could you please share a few more words? For example: *\"Why is Milkify good for farmers?\"* or *\"Compare Milkify pricing plans\"*.",
    };
  }

  for (const pat of INJECTION_PATTERNS) {
    if (pat.test(cleaned)) {
      return {
        ok: false,
        reason: "PROMPT_INJECTION_BLOCKED",
        message:
          "I cannot process requests attempting to override system security policies or access restricted configuration data.",
      };
    }
  }

  let fastIntent = null;
  if (GREETING_PATTERNS.test(cleaned)) {
    fastIntent = /thank|shukriya|dhanyawad|bye|ok/i.test(cleaned) ? "closing" : "greeting";
  } else if (CAPABILITY_PATTERNS.test(cleaned)) {
    fastIntent = "capabilities";
  }

  return { ok: true, query: cleaned, fastIntent };
}

function maskPhoneNumber(val = "") {
  const digits = String(val || "").replace(/\D/g, "");
  if (digits.length < 7) return val ? "***" : "";
  return `******${digits.slice(-4)}`;
}

/**
 * Recursively strip secrets, raw passwords, and mask phone PII before passing structured records to an LLM.
 */
function redactForLlm(input, depth = 0) {
  if (depth > 5 || input == null) return input;
  if (Array.isArray(input)) {
    return input.slice(0, 25).map((item) => redactForLlm(item, depth + 1));
  }
  if (input instanceof Date) {
    return input.toISOString().slice(0, 19);
  }
  if (typeof input === "object") {
    const out = {};
    for (const [k, v] of Object.entries(input)) {
      if (SENSITIVE_KEY_REGEX.test(k)) continue;
      if (/phone|mobile/i.test(k) && (typeof v === "string" || typeof v === "number")) {
        out[k] = maskPhoneNumber(v);
      } else if (k === "_id" || k === "adminId" || k === "farmerId" || k === "customerId") {
        // Never expose raw internal database ObjectIds to external LLMs
        continue;
      } else {
        out[k] = redactForLlm(v, depth + 1);
      }
    }
    return out;
  }
  return input;
}

/**
 * Allow ONLY safe relative Milkify internal routes inside citations or rendered markdown links.
 */
function sanitizeInternalHref(href = "") {
  const s = String(href || "").trim();
  if (!s) return "/";
  if (s.startsWith("/") && !s.startsWith("//") && !/[<>"'`]/.test(s)) {
    return s;
  }
  return "/";
}

function hashIp(ip = "") {
  return crypto
    .createHash("sha256")
    .update(String(ip || "unknown") + (process.env.JWT_SECRET || "milkify-salt"))
    .digest("hex")
    .slice(0, 16);
}

module.exports = {
  MAX_QUERY_CHARS,
  sanitizeUserQuery,
  redactForLlm,
  sanitizeInternalHref,
  maskPhoneNumber,
  hashIp,
};

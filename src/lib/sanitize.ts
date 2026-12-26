/**
 * Centralized input sanitization, URL validation, XSS protection,
 * JSON-LD safe serialization, and CSV formula-injection escaping.
 */

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * Strips control characters, HTML angle brackets, and normalizes single-line text.
 */
export function sanitizeText(input: unknown, maxLength = 200): string {
  if (typeof input !== "string") return "";
  return input
    .replace(CONTROL_CHARS_RE, "")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

/**
 * Sanitizes multi-line form messages/descriptions while preserving newlines.
 */
export function sanitizeMultilineText(input: unknown, maxLength = 3000): string {
  if (typeof input !== "string") return "";
  return input
    .replace(/\r\n/g, "\n")
    .replace(CONTROL_CHARS_RE, "")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, maxLength);
}

const EMAIL_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;

export function sanitizeEmail(input: unknown): string {
  if (typeof input !== "string") return "";
  const cleaned = input.replace(CONTROL_CHARS_RE, "").trim().toLowerCase().slice(0, 254);
  return EMAIL_RE.test(cleaned) ? cleaned : "";
}

export function sanitizePhone(input: unknown, maxLength = 20): string {
  if (typeof input !== "string") return "";
  return input
    .replace(CONTROL_CHARS_RE, "")
    .replace(/[^0-9+\-\s()]/g, "")
    .trim()
    .slice(0, maxLength);
}

/**
 * Allows only relative paths (/...) or http/https URLs; blocks javascript:, data:, vbscript:.
 */
export function sanitizeSafeUrl(input: unknown, fallback = ""): string {
  if (typeof input !== "string") return fallback;
  const trimmed = input.replace(CONTROL_CHARS_RE, "").trim().slice(0, 1000);
  if (!trimmed) return fallback;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

/**
 * Prevents </script> breakout inside JSON-LD script blocks.
 */
export function safeJsonLdStringify(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e");
}

/**
 * Escapes CSV cells and neutralizes spreadsheet formula injection (=, +, -, @, tab, CR).
 */
export function escapeCsvCell(val: unknown): string {
  let s = val === null || val === undefined ? "" : String(val);
  s = s.replace(CONTROL_CHARS_RE, "");
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

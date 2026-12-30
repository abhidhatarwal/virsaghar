import qrcode from "./upi-qr-engine.js";

/**
 * Validates whether a string is a syntactically valid UPI Virtual Payment Address (VPA).
 * Example: virsaghar@okaxis, 9876543210@ybl
 */
export function isValidUpiVpa(vpa?: string | null): boolean {
  if (!vpa || typeof vpa !== "string") return false;
  const clean = vpa.trim();
  if (!clean) return false;
  // Disallow obvious placeholder test handles in live storefront mode
  const lower = clean.toLowerCase();
  if (lower === "merchant@upi" || lower === "test@upi" || lower === "example@upi") {
    return false;
  }
  return /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z0-9.\-_]{2,64}$/.test(clean);
}

/**
 * Validates a 12-digit NPCI UPI Reference / UTR number (alphanumeric fallback 10–22 chars).
 */
export function isValidUpiUtr(utr?: string | null): boolean {
  if (!utr || typeof utr !== "string") return false;
  const clean = utr.trim().toUpperCase();
  return /^\d{12}$/.test(clean) || /^[A-Z0-9]{10,22}$/.test(clean);
}

export function buildUpiPaymentUri(options: {
  payeeVpa: string;
  payeeName: string;
  amountInr: number;
  transactionRef: string;
  transactionNote?: string;
}): string {
  const vpa = options.payeeVpa.trim();
  if (!/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z0-9.\-_]{2,64}$/.test(vpa)) {
    throw new Error(`Invalid payee UPI ID: ${vpa}`);
  }
  const amount = Math.max(1, Number(options.amountInr)).toFixed(2);
  const params = new URLSearchParams();
  params.set("pa", vpa);
  params.set("pn", (options.payeeName || "VIRSA GHAR").trim().slice(0, 50));
  params.set("tr", options.transactionRef.trim().slice(0, 35));
  params.set("tn", (options.transactionNote || `VIRSA GHAR ${options.transactionRef}`).trim().slice(0, 50));
  params.set("am", amount);
  params.set("cu", "INR");
  return `upi://pay?${params.toString()}`;
}

export function buildUpiAppLinks(upiUri: string): {
  generic: string;
  gpay: string;
  phonepe: string;
  paytm: string;
  bhim: string;
} {
  const query = upiUri.split("?")[1] || "";
  return {
    generic: upiUri,
    gpay: `tez://upi/pay?${query}`,
    phonepe: `phonepe://pay?${query}`,
    paytm: `paytmmp://pay?${query}`,
    bhim: `upi://pay?${query}`,
  };
}

export function generateUpiQrSvg(text: string, boxSize = 240): string {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const count = qr.getModuleCount();
  const quiet = 12;
  const drawArea = boxSize - quiet * 2;
  const moduleSize = drawArea / count;

  let rects = "";
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (qr.isDark(r, c)) {
        const x = (quiet + c * moduleSize).toFixed(2);
        const y = (quiet + r * moduleSize).toFixed(2);
        const s = (moduleSize + 0.06).toFixed(2);
        rects += `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#26231F" />`;
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${boxSize} ${boxSize}" width="${boxSize}" height="${boxSize}" shape-rendering="crispEdges"><rect width="${boxSize}" height="${boxSize}" fill="#FFFFFF" rx="10" />${rects}</svg>`;
}

export function generateUpiQrDataUri(text: string, boxSize = 240): string {
  const svg = generateUpiQrSvg(text, boxSize);
  return `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
}

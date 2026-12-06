import type {
  BillingCycle,
  LeadStatus,
  ProductStatus,
  SdrAgent,
  SubscriptionStatus,
} from "@/types/database";

export const DEFAULT_WHATSAPP_NUMBER = "51949174094";

export const PRODUCT_STATUS_PUBLIC: Record<
  ProductStatus,
  { label: string; badgeClass: string }
> = {
  ACTIVE: {
    label: "Disponible hoy",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
  },
  BETA: {
    label: "Piloto abierto",
    badgeClass: "bg-indigo-500/15 text-indigo-300 border-indigo-400/30",
  },
  IN_DEVELOPMENT: {
    label: "Próximamente",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-400/30",
  },
  ARCHIVED: {
    label: "Archivado",
    badgeClass: "bg-slate-500/15 text-slate-300 border-slate-400/30",
  },
};

export const BILLING_CYCLE_LABELS: Record<BillingCycle, string> = {
  MONTHLY: "mes",
  ANNUAL: "año",
  ONE_TIME: "pago único",
};

export const SUBSCRIPTION_STATUS_LABELS: Record<SubscriptionStatus, string> = {
  TRIAL: "Piloto",
  ACTIVE: "Activo",
  PAST_DUE: "Vencido",
  SUSPENDED: "Suspendido",
  CANCELLED: "Cancelado",
};

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: "Nuevo",
  CONTACTED: "Contactado",
  PROPOSAL_SENT: "Propuesta enviada",
  WON: "Ganado",
  LOST: "Perdido",
};

export const SDR_LABELS: Record<SdrAgent, string> = {
  SARA_REDESIGN_PE: "Sara (Rediseños PE)",
  SILVIA_NEW_PE: "Silvia (Nuevas Webs PE)",
  SOL_LATAM: "Sol (Latam USD)",
  DIRECT: "Directo",
};

export function formatMoney(
  amount: number,
  currency: "PEN" | "USD" = "PEN"
): string {
  const num = Number(amount) || 0;
  const symbol = currency === "USD" ? "$" : "S/";
  const formatted = Number.isInteger(num) ? String(num) : num.toFixed(2);
  return `${symbol} ${formatted}`;
}

/**
 * Genera un link seguro de WhatsApp.
 * - Si viene vacío o con solo espacios, usa el fallback (si useFallback = true) o retorna null.
 * - Si tiene 9 dígitos locales peruanos (empieza con 9), antepone 51.
 * - Si ya tiene código de país (51, 57, 52, 56, 54, 1, etc. con >= 10 dígitos), lo respeta tal cual.
 */
export function buildWhatsAppUrl(
  rawPhone: string | null | undefined,
  message?: string,
  useFallback = false
): string | null {
  const cleaned = (rawPhone || "").replace(/\D/g, "");
  let digits = cleaned;

  if (!digits) {
    if (!useFallback) return null;
    digits = DEFAULT_WHATSAPP_NUMBER;
  } else if (digits.length === 9 && digits.startsWith("9")) {
    digits = `51${digits}`;
  }

  if (digits.length < 8) {
    return useFallback
      ? `https://wa.me/${DEFAULT_WHATSAPP_NUMBER}${
          message ? `?text=${encodeURIComponent(message)}` : ""
        }`
      : null;
  }

  return `https://wa.me/${digits}${
    message ? `?text=${encodeURIComponent(message)}` : ""
  }`;
}

export function formatWhatsAppDisplay(
  rawPhone: string | null | undefined
): string {
  const cleaned = (rawPhone || "").replace(/\D/g, "");
  let digits = cleaned || DEFAULT_WHATSAPP_NUMBER;
  if (digits.length === 9 && digits.startsWith("9")) {
    digits = `51${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("51")) {
    return `+51 ${digits.slice(2, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`;
  }
  return `+${digits}`;
}

/**
 * Valida que una URL externa use estrictamente http: o https: (bloquea javascript:, data:, etc.).
 */
export function safeExternalUrl(
  raw: string | null | undefined
): string | null {
  const trimmed = (raw || "").trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export const PERU_TIMEZONE = "America/Lima";

export function toLocalDateInputValue(date: Date): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: PERU_TIMEZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  } catch {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
}

export function isoToLocalDateInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  return toLocalDateInputValue(dt);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AB";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function sanitizeSlug(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-PE", {
      timeZone: PERU_TIMEZONE,
      day: "2-digit",
      month: "short",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export function formatDateTimePeru(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-PE", {
      timeZone: PERU_TIMEZONE,
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB antes de comprimir

/**
 * Valida MIME (rechaza SVG y archivos no permitidos) y comprime a WebP en cliente.
 */
export async function validateAndCompressImage(
  file: File,
  maxWidth = 1280,
  quality = 0.82
): Promise<File> {
  if (!ALLOWED_IMAGE_MIMES.has(file.type)) {
    throw new Error("Solo se permiten imágenes JPG, PNG o WebP (no SVG).");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("La imagen supera los 5 MB. Elige un archivo más liviano.");
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    const tempUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(tempUrl);
      const scale = Math.min(1, maxWidth / (img.width || maxWidth));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const webpFile = new File(
            [blob],
            file.name.replace(/\.[^.]+$/, ".webp"),
            { type: "image/webp" }
          );
          resolve(webpFile);
        },
        "image/webp",
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(tempUrl);
      reject(new Error("No se pudo leer la imagen seleccionada."));
    };

    img.src = tempUrl;
  });
}

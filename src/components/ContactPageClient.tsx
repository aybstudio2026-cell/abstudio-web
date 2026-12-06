"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import SiteNavbar from "@/components/SiteNavbar";
import SiteFooter from "@/components/SiteFooter";
import FloatingWhatsApp from "@/components/FloatingWhatsApp";
import { buildWhatsAppUrl, formatWhatsAppDisplay } from "@/lib/format";
import type { CompanySettings, Product } from "@/types/database";

interface Props {
  settings: CompanySettings | null;
  products: Product[];
  hasPlans?: boolean;
}

interface FormProps {
  companyName: string;
  whatsappPhone?: string | null;
  products: Product[];
  initialProduct: string;
  initialPlan: string;
}

function ContactFormCard({
  companyName,
  whatsappPhone,
  products,
  initialProduct,
  initialPlan,
}: FormProps) {
  const [leadName, setLeadName] = useState("");
  const [leadBusiness, setLeadBusiness] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadCity, setLeadCity] = useState("");
  const [leadProduct, setLeadProduct] = useState(initialProduct);
  const [leadNotes, setLeadNotes] = useState(
    initialPlan ? `Interesado en: ${initialPlan}` : ""
  );
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  // Campo honeypot anti-bots
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [lastSubmittedSummary, setLastSubmittedSummary] = useState("");
  const [error, setError] = useState<string | null>(null);

  const selectedProductName = useMemo(() => {
    const found = products.find(
      (p) => p.code.toLowerCase() === leadProduct.toLowerCase()
    );
    if (found) return found.name;
    if (leadProduct === "web_medida") return "Web / Sistema a medida";
    return "";
  }, [products, leadProduct]);

  const postSubmitWaHref =
    buildWhatsAppUrl(
      whatsappPhone,
      lastSubmittedSummary ||
        `Hola ${companyName}, acabo de enviar mi solicitud de demo en la web.`,
      true
    ) || "https://wa.me/51949174094";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    if (honeypot.trim() !== "") return; // Bot detectado

    const cleanName = leadName.trim();
    const cleanPhone = leadPhone.trim();

    if (cleanName.length < 2) {
      setError("Ingresa tu nombre completo.");
      return;
    }
    if (cleanPhone.replace(/\D/g, "").length < 8) {
      setError("Ingresa un número de WhatsApp válido (mínimo 8 dígitos).");
      return;
    }
    if (!acceptedPrivacy) {
      setError(
        "Debes aceptar la Política de Privacidad para poder enviarnos tu solicitud."
      );
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const supabase = getSupabaseBrowserClient();
      const { error: insertError } = await supabase.from("leads").insert({
        full_name: cleanName.slice(0, 120),
        business_name: leadBusiness.trim().slice(0, 150) || null,
        city: leadCity.trim().slice(0, 100) || null,
        phone: cleanPhone.slice(0, 30),
        source_channel: "WEB",
        product_interest: leadProduct || null,
        estimated_value: 0,
        status: "NEW",
        notes: leadNotes.trim().slice(0, 1800) || null,
      });

      if (insertError) throw insertError;

      setLastSubmittedSummary(
        `Hola ${companyName}, soy ${cleanName}${
          leadBusiness.trim() ? ` de ${leadBusiness.trim()}` : ""
        }. Acabo de enviar mi solicitud${
          selectedProductName ? ` por ${selectedProductName}` : ""
        } en la web.`
      );
      setSent(true);
      setLeadName("");
      setLeadBusiness("");
      setLeadPhone("");
      setLeadCity("");
      setLeadProduct("");
      setLeadNotes("");
      setAcceptedPrivacy(false);
    } catch {
      setError("No se pudo enviar tu solicitud. Escríbenos directo por WhatsApp.");
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="py-8 text-center space-y-4"
      >
        <CheckCircle2 className="w-11 h-11 text-emerald-400 mx-auto" />
        <h2 className="text-xl font-extrabold text-white">
          ¡Solicitud recibida!
        </h2>
        <p className="text-sm text-slate-300 max-w-md mx-auto">
          Ya guardamos tus datos. Si prefieres atención inmediata ahora mismo,
          toca el botón de WhatsApp:
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <a
            href={postSubmitWaHref}
            target="_blank"
            rel="noreferrer"
            className="w-full sm:w-auto px-6 py-3 rounded-xl text-sm font-bold text-white btn-linear-primary inline-flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4" />
            Abrir WhatsApp ahora
          </a>
          <button
            type="button"
            onClick={() => setSent(false)}
            className="text-xs text-indigo-300 underline py-2"
          >
            Enviar otra consulta
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <h2 className="text-lg sm:text-xl font-bold text-white">
          Solicita tu demo gratuita
        </h2>
        <p className="text-xs text-slate-300 mt-0.5">
          Completa estos datos y te escribimos hoy mismo por WhatsApp.
        </p>
      </div>

      {/* Honeypot oculto para bots */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-website">Sitio web</label>
        <input
          id="contact-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label
            htmlFor="contact-name"
            className="block text-xs text-slate-300 mb-1"
          >
            Tu nombre *
          </label>
          <input
            id="contact-name"
            type="text"
            required
            autoComplete="name"
            placeholder="Ej. Carlos Mendoza"
            value={leadName}
            onChange={(e) => setLeadName(e.target.value)}
            className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-4 py-3 text-base sm:text-sm text-white focus:border-indigo-400"
          />
        </div>
        <div>
          <label
            htmlFor="contact-phone"
            className="block text-xs text-slate-300 mb-1"
          >
            Tu WhatsApp *
          </label>
          <input
            id="contact-phone"
            type="tel"
            required
            autoComplete="tel"
            placeholder="+51 999 888 777"
            value={leadPhone}
            onChange={(e) => setLeadPhone(e.target.value)}
            className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-4 py-3 text-base sm:text-sm text-white focus:border-indigo-400"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label
            htmlFor="contact-business"
            className="block text-xs text-slate-300 mb-1"
          >
            Nombre de tu negocio
          </label>
          <input
            id="contact-business"
            type="text"
            autoComplete="organization"
            placeholder="Ej. Restaurante, Bodega o Cancha"
            value={leadBusiness}
            onChange={(e) => setLeadBusiness(e.target.value)}
            className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-4 py-3 text-base sm:text-sm text-white focus:border-indigo-400"
          />
        </div>
        <div>
          <label
            htmlFor="contact-city"
            className="block text-xs text-slate-300 mb-1"
          >
            Ciudad / País
          </label>
          <input
            id="contact-city"
            type="text"
            autoComplete="address-level2"
            placeholder="Ej. Trujillo, Lima o Bogotá"
            value={leadCity}
            onChange={(e) => setLeadCity(e.target.value)}
            className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-4 py-3 text-base sm:text-sm text-white focus:border-indigo-400"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="contact-product"
          className="block text-xs text-slate-300 mb-1"
        >
          ¿Qué solución te interesa?
        </label>
        <select
          id="contact-product"
          value={leadProduct}
          onChange={(e) => setLeadProduct(e.target.value)}
          className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-4 py-3 text-base sm:text-sm text-white focus:border-indigo-400"
        >
          <option value="">Selecciona una opción</option>
          {products.map((p) => (
            <option key={p.id} value={p.code}>
              {p.name}
            </option>
          ))}
          <option value="web_medida">Página web / Sistema a medida</option>
        </select>
      </div>

      <div>
        <label
          htmlFor="contact-notes"
          className="block text-xs text-slate-300 mb-1"
        >
          ¿Qué problema quieres resolver primero?
        </label>
        <textarea
          id="contact-notes"
          rows={3}
          placeholder="Cuéntanos brevemente cómo trabajas hoy..."
          value={leadNotes}
          onChange={(e) => setLeadNotes(e.target.value)}
          className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-4 py-3 text-base sm:text-sm text-white focus:border-indigo-400"
        />
      </div>

      <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={acceptedPrivacy}
          onChange={(e) => setAcceptedPrivacy(e.target.checked)}
          className="mt-0.5 rounded border-white/25 bg-[#090d16] accent-indigo-500 shrink-0"
        />
        <span className="leading-relaxed">
          Acepto la{" "}
          <Link
            href="/privacidad"
            className="text-indigo-300 hover:text-indigo-200 underline"
          >
            Política de Privacidad
          </Link>{" "}
          y los{" "}
          <Link
            href="/terminos"
            className="text-indigo-300 hover:text-indigo-200 underline"
          >
            Términos y Condiciones
          </Link>{" "}
          para que {companyName} me contacte sobre esta solicitud (Ley N.°
          29733).
        </span>
      </label>

      {error && (
        <p
          role="alert"
          className="text-xs text-rose-300 bg-rose-950/50 border border-rose-800 rounded-xl px-3.5 py-2.5"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-3.5 rounded-xl text-sm font-bold text-white btn-linear-primary disabled:opacity-50 inline-flex items-center justify-center gap-2"
      >
        <Send className="w-4 h-4" />
        {submitting ? "Enviando..." : "Enviar solicitud"}
      </button>
    </form>
  );
}

export default function ContactPageClient({
  settings,
  products,
  hasPlans = true,
}: Props) {
  const searchParams = useSearchParams();
  const rawProductParam = (searchParams.get("producto") || "").toLowerCase();
  const rawPlanParam = searchParams.get("plan") || "";

  const resolvedProduct = useMemo(() => {
    if (rawProductParam === "web_medida") return "web_medida";
    const found = products.find(
      (p) => p.code.toLowerCase() === rawProductParam
    );
    return found ? found.code : "";
  }, [products, rawProductParam]);

  const companyName = settings?.company_name || "A&B Studio";
  const waDisplay = formatWhatsAppDisplay(settings?.whatsapp_phone);

  const selectedProductName = useMemo(() => {
    const found = products.find((p) => p.code === resolvedProduct);
    if (found) return found.name;
    if (resolvedProduct === "web_medida") return "Web / Sistema a medida";
    return "";
  }, [products, resolvedProduct]);

  const directWaMessage = selectedProductName
    ? `Hola ${companyName}, me interesa ${selectedProductName}${
        rawPlanParam ? ` (${rawPlanParam})` : ""
      } para mi negocio.`
    : `Hola ${companyName}, quiero agendar una demo gratuita de 15 minutos.`;

  const waHref =
    buildWhatsAppUrl(settings?.whatsapp_phone, directWaMessage, true) ||
    "https://wa.me/51949174094";

  return (
    <div className="relative min-h-screen bg-[#090d16] text-[#f1f5f9] flex flex-col overflow-x-clip">
      <div className="hero-glow-orb" />
      <div className="fixed inset-0 linear-grid pointer-events-none -z-10" />

      <SiteNavbar
        companyName={companyName}
        whatsappPhone={settings?.whatsapp_phone}
        hasPlans={hasPlans}
      />

      <main
        id="contenido-principal"
        className="flex-1 pt-28 sm:pt-32 pb-20 max-w-6xl w-full mx-auto px-4 sm:px-6"
      >
        {/* Encabezado H1 arriba siempre (jerarquía semántica correcta en móvil y desktop) */}
        <div className="max-w-3xl mb-8 sm:mb-10">
          <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-indigo-200 bg-indigo-500/15 border border-indigo-400/25 px-3 py-1 rounded-full mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            Contacto Directo
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
            Agenda una demo gratuita para tu negocio
          </h1>
          <p className="mt-3 text-sm text-slate-300 leading-relaxed">
            Te mostramos en 15 minutos cómo ordenar tus reservas, ventas o
            presencia digital desde tu celular, sin compromisos.
          </p>

          {/* Atajo inmediato por WhatsApp en móvil para dueños que no quieren llenar formulario */}
          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            className="mt-4 lg:hidden inline-flex items-center justify-center gap-2 w-full sm:w-auto px-5 py-3 rounded-xl text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-600 border border-emerald-400/40 transition"
          >
            <MessageCircle className="w-4 h-4" />
            ¿Prefieres no llenar formulario? Escribir al {waDisplay}
          </a>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Columna izquierda: información directa */}
          <div className="lg:col-span-5 space-y-3">
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="p-4 rounded-2xl bg-[#0f1624] border border-emerald-500/35 hover:border-emerald-400/70 flex items-center gap-3.5 transition"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-300 flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">
                  WhatsApp {waDisplay}
                </p>
                <p className="text-xs text-slate-300">
                  Atención L–D (incluye urgencias en horario punta)
                </p>
              </div>
            </a>

            <div className="p-4 rounded-2xl bg-[#0f1624] border border-white/[0.08] flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-300 flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">
                  Trujillo, La Libertad — Perú
                </p>
                <p className="text-xs text-slate-300">
                  Visitas presenciales en Trujillo y demos online a todo Perú y
                  Latam
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#0f1624] border border-white/[0.08] flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-300 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">
                  15 días de prueba gratis
                </p>
                <p className="text-xs text-slate-300">
                  Configuramos tu negocio por ti antes de decidir tu suscripción
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#0f1624] border border-white/[0.08] flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-300 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">
                  Sin permanencia ni cobros ocultos
                </p>
                <p className="text-xs text-slate-300">
                  Pagos en soles (Yape/Plin/transferencia) o USD según país
                </p>
              </div>
            </div>
          </div>

          {/* Columna derecha: formulario */}
          <div className="lg:col-span-7 linear-panel rounded-3xl p-5 sm:p-8">
            <ContactFormCard
              key={`${resolvedProduct}|${rawPlanParam}`}
              companyName={companyName}
              whatsappPhone={settings?.whatsapp_phone}
              products={products}
              initialProduct={resolvedProduct}
              initialPlan={rawPlanParam}
            />
          </div>
        </div>
      </main>

      <SiteFooter
        companyName={companyName}
        whatsappPhone={settings?.whatsapp_phone}
      />
      <FloatingWhatsApp
        companyName={companyName}
        whatsappPhone={settings?.whatsapp_phone}
      />
    </div>
  );
}

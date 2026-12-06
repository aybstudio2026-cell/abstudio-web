"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Calculator, MessageCircle, ArrowRight, CheckCircle2 } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/format";

interface Props {
  companyName: string;
  whatsappPhone?: string | null;
}

type SolutionType = "saas" | "web" | "custom";
type ScopeLevel = "basic" | "pro" | "advanced";
type Currency = "PEN" | "USD";

const SOLUTION_OPTIONS: {
  id: SolutionType;
  label: string;
  hint: string;
  cycle: string;
}[] = [
  {
    id: "saas",
    label: "Sistema listo (SaaS)",
    hint: "Reservas, menú QR o gestión",
    cycle: "/ mes",
  },
  {
    id: "web",
    label: "Página Web Comercial",
    hint: "Presencia en Google + WhatsApp",
    cycle: "pago único",
  },
  {
    id: "custom",
    label: "Tienda / Sistema a medida",
    hint: "Flujos propios e integraciones",
    cycle: "proyecto",
  },
];

const SCOPE_OPTIONS: { id: ScopeLevel; label: string; desc: string }[] = [
  {
    id: "basic",
    label: "Esencial",
    desc: "1 local o web de arranque rápido",
  },
  {
    id: "pro",
    label: "Profesional",
    desc: "Panel admin, catálogo o más funciones",
  },
  {
    id: "advanced",
    label: "Avanzado",
    desc: "Multi-sede, automatizaciones o bot",
  },
];

const RANGES: Record<
  SolutionType,
  Record<ScopeLevel, { PEN: [number, number]; USD: [number, number]; perks: string[] }>
> = {
  saas: {
    basic: {
      PEN: [69, 99],
      USD: [19, 29],
      perks: [
        "15 días de prueba piloto gratis",
        "Configuración inicial hecha por nosotros",
        "Soporte directo por WhatsApp L–D",
      ],
    },
    pro: {
      PEN: [119, 169],
      USD: [35, 49],
      perks: [
        "Todo lo del nivel Esencial",
        "Reportes de caja, Yape/efectivo y más usuarios",
        "Personalización con tu logo y colores",
      ],
    },
    advanced: {
      PEN: [199, 290],
      USD: [55, 79],
      perks: [
        "Varias sedes o módulos adicionales",
        "Automatizaciones y recordatorios",
        "Acompañamiento prioritario",
      ],
    },
  },
  web: {
    basic: {
      PEN: [450, 750],
      USD: [150, 240],
      perks: [
        "Diseño profesional adaptado a celular",
        "Botón de WhatsApp y formulario de clientes",
        "Optimizada para aparecer en Google",
      ],
    },
    pro: {
      PEN: [850, 1400],
      USD: [260, 420],
      perks: [
        "Varias páginas (Inicio, Servicios, Nosotros, Contacto)",
        "Panel editable para cambiar fotos y textos",
        "SEO técnico y carga ultrarrápida",
      ],
    },
    advanced: {
      PEN: [1500, 2400],
      USD: [450, 720],
      perks: [
        "Catálogo interactivo o reservas integradas",
        "Analítica y embudo de conversión",
        "Integración con CRM o automatizaciones",
      ],
    },
  },
  custom: {
    basic: {
      PEN: [1400, 2200],
      USD: [420, 650],
      perks: [
        "MVP funcional en 2 a 4 semanas",
        "Panel de administración a tu medida",
        "Capacitación por videollamada o presencial",
      ],
    },
    pro: {
      PEN: [2400, 3900],
      USD: [700, 1150],
      perks: [
        "Roles de usuario y base de datos segura",
        "Reportes, cobros o catálogo completo",
        "Soporte post-lanzamiento incluido",
      ],
    },
    advanced: {
      PEN: [4200, 6800],
      USD: [1200, 1950],
      perks: [
        "Arquitectura escalable multi-sucursal",
        "Integraciones con APIs, pagos o WhatsApp",
        "Plan de evolución continua",
      ],
    },
  },
};

export default function HomeQuoteCalculator({
  companyName,
  whatsappPhone,
}: Props) {
  const [solution, setSolution] = useState<SolutionType>("saas");
  const [scope, setScope] = useState<ScopeLevel>("pro");
  const [currency, setCurrency] = useState<Currency>("PEN");

  const currentSol = SOLUTION_OPTIONS.find((s) => s.id === solution)!;
  const currentScope = SCOPE_OPTIONS.find((s) => s.id === scope)!;
  const estimate = RANGES[solution][scope];
  const [minPrice, maxPrice] = estimate[currency];
  const symbol = currency === "PEN" ? "S/" : "$";

  const summaryText = `${currentSol.label} · Nivel ${currentScope.label} (${symbol} ${minPrice} - ${symbol} ${maxPrice} ${currentSol.cycle})`;

  const waHref = useMemo(() => {
    const msg = `Hola ${companyName}, usé el cotizador de la web y me interesa: ${summaryText}. ¿Podemos coordinar una demo?`;
    return (
      buildWhatsAppUrl(whatsappPhone, msg, true) || "https://wa.me/51949174094"
    );
  }, [companyName, whatsappPhone, summaryText]);

  const contactHref = `/contacto?producto=web_medida&plan=${encodeURIComponent(
    summaryText
  )}`;

  return (
    <section
      id="cotizador"
      className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16 border-t border-white/[0.07]"
    >
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="inline-flex items-center gap-1.5 text-xs font-mono text-indigo-300 uppercase tracking-wider mb-2">
          <Calculator className="w-3.5 h-3.5" />
          COTIZADOR RÁPIDO
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Calcula un estimado para tu negocio en segundos
        </h2>
        <p className="text-sm text-slate-300 mt-2">
          Elige el tipo de solución y obtén un rango referencial transparente
          antes de escribirnos.
        </p>
      </div>

      <div className="linear-panel rounded-3xl p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Controles izquierda */}
        <div className="lg:col-span-7 space-y-6">
          {/* Paso 1 */}
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-slate-300 mb-2.5">
              1. ¿Qué necesitas hoy?
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {SOLUTION_OPTIONS.map((opt) => {
                const active = solution === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSolution(opt.id)}
                    className={`p-3.5 rounded-2xl border text-left transition ${
                      active
                        ? "bg-indigo-500/20 border-indigo-400/60 text-white"
                        : "bg-[#090d16]/80 border-white/[0.08] text-slate-300 hover:border-white/25"
                    }`}
                  >
                    <p className="text-xs font-bold text-white">{opt.label}</p>
                    <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                      {opt.hint}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Paso 2 */}
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-slate-300 mb-2.5">
              2. Nivel de alcance
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {SCOPE_OPTIONS.map((opt) => {
                const active = scope === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setScope(opt.id)}
                    className={`p-3.5 rounded-2xl border text-left transition ${
                      active
                        ? "bg-emerald-500/15 border-emerald-400/60 text-white"
                        : "bg-[#090d16]/80 border-white/[0.08] text-slate-300 hover:border-white/25"
                    }`}
                  >
                    <p className="text-xs font-bold text-white">{opt.label}</p>
                    <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Paso 3: Moneda */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs font-mono uppercase tracking-wider text-slate-300">
              3. Moneda de referencia
            </span>
            <div className="inline-flex rounded-xl bg-[#090d16] border border-white/[0.1] p-1">
              {(["PEN", "USD"] as const).map((cur) => (
                <button
                  key={cur}
                  type="button"
                  aria-pressed={currency === cur}
                  onClick={() => setCurrency(cur)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                    currency === cur
                      ? "bg-indigo-600 text-white"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {cur === "PEN" ? "Soles (S/ · Perú)" : "Dólares (USD · Latam)"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Resultado derecha */}
        <div className="lg:col-span-5 rounded-2xl bg-[#090d16]/90 border border-indigo-400/30 p-5 sm:p-6 space-y-5">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-300">
              Estimado referencial
            </span>
            <p className="mt-1.5 text-3xl sm:text-4xl font-black text-white tabular-nums tracking-tight">
              {symbol} {minPrice} – {symbol} {maxPrice}
            </p>
            <p className="text-xs text-slate-300 mt-1">
              {currentSol.cycle} · {currentSol.label} ({currentScope.label})
            </p>
          </div>

          <ul className="space-y-2 text-xs text-slate-200 border-t border-white/[0.08] pt-4">
            {estimate.perks.map((perk, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{perk}</span>
              </li>
            ))}
          </ul>

          <div className="space-y-2.5 pt-1">
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="w-full py-3 rounded-xl text-xs font-bold text-white btn-linear-primary inline-flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              Enviar esta cotización por WhatsApp
            </a>
            <Link
              href={contactHref}
              className="w-full py-2.5 rounded-xl text-xs font-semibold text-slate-200 btn-linear-secondary inline-flex items-center justify-center gap-1.5"
            >
              Pedir propuesta formal
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed">
            * Rango referencial sin compromiso. El precio final se confirma tras
            una conversación de 15 minutos según tus necesidades reales.
          </p>
        </div>
      </div>
    </section>
  );
}

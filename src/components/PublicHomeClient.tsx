"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ExternalLink,
  Layers,
  MessageCircle,
  Smartphone,
  Wallet,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Globe,
  FileSpreadsheet,
  HeartHandshake,
  Image as ImageIcon,
} from "lucide-react";
import SiteNavbar from "@/components/SiteNavbar";
import SiteFooter from "@/components/SiteFooter";
import FloatingWhatsApp from "@/components/FloatingWhatsApp";
import {
  BILLING_CYCLE_LABELS,
  buildWhatsAppUrl,
  formatMoney,
  PRODUCT_STATUS_PUBLIC,
  safeExternalUrl,
} from "@/lib/format";
import type { CompanySettings, Plan, Product } from "@/types/database";

interface Props {
  settings: CompanySettings | null;
  products: Product[];
  plans: Plan[];
}

function ProductGalleryCard({
  product,
  whatsappPhone,
}: {
  product: Product;
  whatsappPhone?: string | null;
}) {
  const images = useMemo(() => {
    const list = (product.gallery_urls || [])
      .map((u) => safeExternalUrl(u))
      .filter((u): u is string => Boolean(u));
    if (list.length > 0) return list.slice(0, 3);
    const thumb = safeExternalUrl(product.thumbnail_url);
    if (thumb) return [thumb];
    return [];
  }, [product.gallery_urls, product.thumbnail_url]);

  const safeDemoOrAppUrl = safeExternalUrl(product.demo_url || product.app_url);

  const [activeImg, setActiveImg] = useState(0);
  const safeIdx = activeImg < images.length ? activeImg : 0;
  const statusMeta = PRODUCT_STATUS_PUBLIC[product.status];

  const waProductHref = buildWhatsAppUrl(
    whatsappPhone,
    `Hola, me interesa conocer más sobre ${product.name} para mi negocio.`,
    true
  );

  return (
    <article className="linear-panel rounded-2xl overflow-hidden flex flex-col justify-between hover:border-indigo-400/40 transition relative group">
      <div
        className="absolute top-0 inset-x-0 h-[2px] z-10"
        style={{
          background: `linear-gradient(90deg, transparent, ${
            product.brand_color || "#6366f1"
          }, transparent)`,
        }}
      />

      {/* Galería de hasta 3 imágenes */}
      <div className="bg-[#0b101b] border-b border-white/[0.07]">
        {images.length > 0 ? (
          <div className="space-y-2 p-3">
            <div className="aspect-[16/10] w-full rounded-xl overflow-hidden bg-slate-900 border border-white/[0.06]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={images[safeIdx]}
                alt={`${product.name} vista ${safeIdx + 1}`}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </div>
            {images.length > 1 && (
              <div className="grid grid-cols-3 gap-1.5">
                {images.map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-pressed={safeIdx === idx}
                    aria-label={`Ver imagen ${idx + 1} de ${product.name}`}
                    onClick={() => setActiveImg(idx)}
                    className={`aspect-[16/10] rounded-lg overflow-hidden border transition ${
                      safeIdx === idx
                        ? "border-indigo-400 ring-1 ring-indigo-400/60"
                        : "border-white/[0.08] opacity-65 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`${product.name} miniatura ${idx + 1}`}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="aspect-[16/10] w-full flex flex-col items-center justify-center gap-2 text-slate-400">
            <ImageIcon className="w-7 h-7 opacity-60" />
            <span className="text-xs font-mono">Vista previa pronto</span>
          </div>
        )}
      </div>

      {/* Info del producto (sin jerga ni códigos internos) */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
            </span>
          </div>
          <h3 className="text-xl font-extrabold text-white">{product.name}</h3>
          {product.tagline && (
            <p className="text-xs text-indigo-300 mt-1 font-medium">
              {product.tagline}
            </p>
          )}
          {product.description && (
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              {product.description}
            </p>
          )}
        </div>

        <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center gap-2">
          {safeDemoOrAppUrl && (
            <a
              href={safeDemoOrAppUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-white bg-white/[0.07] hover:bg-white/[0.14] border border-white/[0.12] px-3 py-2 rounded-xl inline-flex items-center gap-1.5 transition"
            >
              Ver Demo
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
          {waProductHref && (
            <a
              href={waProductHref}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-emerald-300 hover:text-emerald-200 bg-emerald-500/10 border border-emerald-500/25 px-3 py-2 rounded-xl inline-flex items-center gap-1.5 transition"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp
            </a>
          )}
          <Link
            href={`/contacto?producto=${encodeURIComponent(product.code)}`}
            className="text-xs font-semibold text-indigo-300 hover:text-indigo-200 ml-auto"
          >
            Solicitar →
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function PublicHomeClient({
  settings,
  products,
  plans,
}: Props) {
  const companyName = settings?.company_name || "A&B Studio";
  const [selectedPlanProductId, setSelectedPlanProductId] =
    useState<string>("ALL");

  const filteredPlans = useMemo(() => {
    if (selectedPlanProductId === "ALL") return plans;
    return plans.filter((pl) => pl.product_id === selectedPlanProductId);
  }, [plans, selectedPlanProductId]);

  const productById = useMemo(() => {
    const map = new Map<string, Product>();
    products.forEach((p) => map.set(p.id, p));
    return map;
  }, [products]);

  const productsWithPlans = useMemo(() => {
    const ids = new Set(plans.map((pl) => pl.product_id));
    return products.filter((p) => ids.has(p.id));
  }, [products, plans]);

  const waHeroHref =
    buildWhatsAppUrl(
      settings?.whatsapp_phone,
      `Hola ${companyName}, quiero probar gratis una solución en mi negocio.`,
      true
    ) || "https://wa.me/51949174094";

  const productsGridCols =
    products.length === 1
      ? "max-w-md mx-auto grid-cols-1"
      : products.length === 2
      ? "max-w-4xl mx-auto grid-cols-1 md:grid-cols-2"
      : "grid-cols-1 md:grid-cols-3";

  const plansGridCols =
    filteredPlans.length === 1
      ? "max-w-md mx-auto grid-cols-1"
      : filteredPlans.length === 2
      ? "max-w-4xl mx-auto grid-cols-1 md:grid-cols-2"
      : "grid-cols-1 md:grid-cols-3";

  return (
    <div className="relative min-h-screen bg-[#090d16] text-[#f1f5f9] flex flex-col overflow-x-clip">
      <div className="hero-glow-orb" />
      <div className="fixed inset-0 linear-grid pointer-events-none -z-10" />

      <SiteNavbar
        companyName={companyName}
        whatsappPhone={settings?.whatsapp_phone}
        hasPlans={plans.length > 0}
      />

      {settings?.maintenance_mode && (
        <div className="relative z-40 mt-16 bg-amber-500/15 border-b border-amber-400/30 text-amber-200 text-xs text-center px-4 py-2 font-medium">
          Estamos actualizando algunas mejoras en la plataforma. Para atención
          inmediata escríbenos por WhatsApp.
        </div>
      )}

      <main id="contenido-principal" className="flex-1">
        {/* HERO */}
        <section className="relative pt-28 pb-16 sm:pt-36 sm:pb-24">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center relative z-10">
            <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-400/25 text-xs text-slate-200 mb-7 max-w-full">
              <span className="shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-500/25 text-indigo-200">
                TRUJILLO, PERÚ
              </span>
              <span>Herramientas simples para negocios peruanos</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.08] mb-5">
              Software simple para <br className="hidden sm:inline" />
              <span className="bg-gradient-to-r from-indigo-300 via-sky-200 to-emerald-300 bg-clip-text text-transparent">
                que te dediques a atender y vender.
              </span>
            </h1>

            <p className="text-sm sm:text-lg text-slate-300 leading-relaxed max-w-2xl mx-auto mb-9">
              Apps y sistemas que se usan desde el celular, sin complicaciones,
              con precios claros en soles (Yape/Plin) y soporte humano real por
              WhatsApp.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-12">
              <a
                href={waHeroHref}
                target="_blank"
                rel="noreferrer"
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl text-sm font-bold text-white btn-linear-primary inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                Probar 15 días gratis por WhatsApp
              </a>
              <Link
                href="/contacto"
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl text-sm font-semibold text-slate-100 btn-linear-secondary inline-flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-indigo-300" />
                Agendar demo de 15 min
              </Link>
            </div>

            {/* Bento Showcase limpio y 100% responsive */}
            <div className="linear-panel rounded-3xl p-4 sm:p-6 max-w-4xl mx-auto text-left relative overflow-hidden">
              <div className="top-light-ray mb-4" />
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 mb-4 border-b border-white/[0.08]">
                <span className="text-xs font-medium text-slate-300 truncate">
                  Pensado para dueños de negocio en todo el Perú
                </span>
                <span className="shrink-0 text-[11px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/25 px-2.5 py-0.5 rounded-full">
                  Soporte en vivo
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 sm:p-4 rounded-2xl bg-[#090d16]/90 border border-white/[0.08]">
                  <Smartphone className="w-4 h-4 text-indigo-300 mb-2" />
                  <p className="text-base sm:text-lg font-extrabold text-white">
                    100% móvil
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Funciona directo en tu celular
                  </p>
                </div>
                <div className="p-3.5 sm:p-4 rounded-2xl bg-[#090d16]/90 border border-white/[0.08]">
                  <Wallet className="w-4 h-4 text-emerald-300 mb-2" />
                  <p className="text-base sm:text-lg font-extrabold text-white">
                    En Soles
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Paga fácil con Yape o Plin
                  </p>
                </div>
                <div className="p-3.5 sm:p-4 rounded-2xl bg-[#090d16]/90 border border-white/[0.08]">
                  <MessageCircle className="w-4 h-4 text-sky-300 mb-2" />
                  <p className="text-base sm:text-lg font-extrabold text-white">
                    Trato real
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Te ayudamos por WhatsApp
                  </p>
                </div>
                <div className="p-3.5 sm:p-4 rounded-2xl bg-[#090d16]/90 border border-white/[0.08]">
                  <Layers className="w-4 h-4 text-amber-300 mb-2" />
                  <p className="text-base sm:text-lg font-extrabold text-white">
                    15 días
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Prueba gratis sin contratos
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* EL PROBLEMA */}
        <section
          id="problema"
          className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16 border-t border-white/[0.07]"
        >
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-mono text-indigo-300 uppercase tracking-wider block mb-2">
              POR QUÉ EXISTIMOS
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              El fin del cuaderno, el Excel y la memoria
            </h2>
            <p className="text-sm text-slate-300 mt-2">
              Resolvemos los 4 dolores que frenan el crecimiento de los negocios
              locales:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-[#0f1624] border border-white/[0.08]">
              <div className="w-9 h-9 rounded-lg bg-rose-500/15 text-rose-300 flex items-center justify-center mb-3">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-white mb-1">
                Desorden y Pérdidas
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Reservas que no llegan, productos vencidos o caja diaria que
                nunca cuadra entre Yape y efectivo.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#0f1624] border border-white/[0.08]">
              <div className="w-9 h-9 rounded-lg bg-amber-500/15 text-amber-300 flex items-center justify-center mb-3">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-white mb-1">
                Procesos Manuales
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Responder 40 veces lo mismo por WhatsApp o tachar precios con
                lapicero en cartas y cuadernos.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#0f1624] border border-white/[0.08]">
              <div className="w-9 h-9 rounded-lg bg-indigo-500/15 text-indigo-300 flex items-center justify-center mb-3">
                <Globe className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-white mb-1">
                Sin Presencia Digital
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Perder clientes frente a competidores visibles en Google que
                permiten reservar o pedir en segundos.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#0f1624] border border-white/[0.08]">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/15 text-emerald-300 flex items-center justify-center mb-3">
                <HeartHandshake className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-white mb-1">
                Miedo a lo Complicado
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Sistemas caros, complejos y sin soporte. Creamos herramientas
                simples, accesibles y con acompañamiento real.
              </p>
            </div>
          </div>
        </section>

        {/* PRODUCTOS CON GALERÍA DE 3 IMÁGENES */}
        <section
          id="productos"
          className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16 border-t border-white/[0.07]"
        >
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-mono text-sky-300 uppercase tracking-wider block mb-2">
              NUESTRAS SOLUCIONES
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Productos listos para tu negocio
            </h2>
            <p className="text-sm text-slate-300 mt-2">
              Mira cómo funciona cada herramienta antes de probarla gratis.
            </p>
          </div>

          {products.length === 0 ? (
            <div className="linear-panel rounded-2xl p-8 sm:p-10 text-center max-w-xl mx-auto">
              <div className="top-light-ray mb-6" />
              <ShieldCheck className="w-8 h-8 text-indigo-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-white">
                Catálogo en preparación
              </h3>
              <p className="text-xs text-slate-300 mt-1.5 max-w-md mx-auto leading-relaxed">
                Muy pronto publicaremos aquí nuestras aplicaciones y demos. Si
                necesitas una solución para tu negocio hoy,{" "}
                <Link href="/contacto" className="text-indigo-300 underline">
                  conversemos
                </Link>
                .
              </p>
            </div>
          ) : (
            <div className={`grid gap-6 ${productsGridCols}`}>
              {products.map((p) => (
                <ProductGalleryCard
                  key={p.id}
                  product={p}
                  whatsappPhone={settings?.whatsapp_phone}
                />
              ))}
            </div>
          )}
        </section>

        {/* PLANES */}
        {plans.length > 0 && (
          <section
            id="planes"
            className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16 border-t border-white/[0.07]"
          >
            <div className="text-center max-w-2xl mx-auto mb-8">
              <span className="text-xs font-mono text-emerald-300 uppercase tracking-wider block mb-2">
                PRECIOS CLAROS EN SOLES
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                Planes simples, paga con Yape o Plin
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-2">
                Sin contratos eternos ni costos ocultos. Te dejamos todo
                configurado.
              </p>
            </div>

            {productsWithPlans.length > 1 && (
              <div className="flex items-center justify-center gap-2 mb-8 flex-wrap">
                <button
                  type="button"
                  aria-pressed={selectedPlanProductId === "ALL"}
                  onClick={() => setSelectedPlanProductId("ALL")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                    selectedPlanProductId === "ALL"
                      ? "bg-indigo-500/20 text-indigo-200 border-indigo-400/40"
                      : "bg-white/[0.04] text-slate-300 border-white/[0.1]"
                  }`}
                >
                  Todos
                </button>
                {productsWithPlans.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={selectedPlanProductId === p.id}
                    onClick={() => setSelectedPlanProductId(p.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                      selectedPlanProductId === p.id
                        ? "bg-indigo-500/20 text-indigo-200 border-indigo-400/40"
                        : "bg-white/[0.04] text-slate-300 border-white/[0.1]"
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            )}

            <div className={`grid gap-5 ${plansGridCols}`}>
              {filteredPlans.map((plan) => {
                const parentProduct = productById.get(plan.product_id);
                const query = new URLSearchParams();
                if (parentProduct) query.set("producto", parentProduct.code);
                query.set("plan", plan.name);

                return (
                  <div
                    key={plan.id}
                    className={`rounded-2xl p-6 border flex flex-col justify-between ${
                      plan.is_featured
                        ? "bg-[#11192e] border-indigo-400/50 shadow-xl shadow-indigo-500/15"
                        : "bg-[#0f1624] border-white/[0.08]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono text-indigo-300 uppercase">
                          {parentProduct?.name || "Plan"}
                        </span>
                        {plan.is_featured && (
                          <span className="text-[10px] font-mono font-bold bg-amber-500/15 text-amber-200 border border-amber-400/30 px-2 py-0.5 rounded-full">
                            RECOMENDADO
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-lg text-white mt-1">
                        {plan.name}
                      </h3>
                      <p className="mt-3 text-3xl font-black text-white tabular-nums">
                        {formatMoney(plan.price, plan.currency)}
                        <span className="text-xs font-normal text-slate-300">
                          {" "}
                          / {BILLING_CYCLE_LABELS[plan.billing_cycle]}
                        </span>
                      </p>
                      <ul className="mt-5 space-y-2 text-xs text-slate-200">
                        {(plan.features || []).map((f, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <Link
                      href={`/contacto?${query.toString()}`}
                      className={`mt-6 w-full py-2.5 rounded-xl text-xs font-bold text-center text-white ${
                        plan.is_featured
                          ? "btn-linear-primary"
                          : "btn-linear-secondary"
                      }`}
                    >
                      Empezar con {plan.name}
                    </Link>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* CÓMO TRABAJAMOS EN 3 PASOS */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16 border-t border-white/[0.07]">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-mono text-amber-300 uppercase tracking-wider block mb-2">
              PROCESO SIMPLE
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              De cero a operar en digital en 3 pasos
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-6 rounded-2xl bg-[#0f1624] border border-white/[0.08] space-y-2.5">
              <span className="font-mono text-xs font-bold text-indigo-200 bg-indigo-500/20 px-2.5 py-1 rounded-full">
                PASO 01
              </span>
              <h3 className="text-base font-bold text-white pt-1">
                Conversamos 15 minutos
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Escuchamos cómo trabajas hoy (WhatsApp, cuaderno o Excel) y te
                recomendamos solo lo que realmente mueve tus ventas.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-[#0f1624] border border-white/[0.08] space-y-2.5">
              <span className="font-mono text-xs font-bold text-sky-200 bg-sky-500/20 px-2.5 py-1 rounded-full">
                PASO 02
              </span>
              <h3 className="text-base font-bold text-white pt-1">
                Piloto gratuito en tu negocio
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Configuramos tus canchas, productos o carta por ti y lo pruebas
                en campo real sin compromiso antes de pagar.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-[#0f1624] border border-white/[0.08] space-y-2.5">
              <span className="font-mono text-xs font-bold text-emerald-200 bg-emerald-500/20 px-2.5 py-1 rounded-full">
                PASO 03
              </span>
              <h3 className="text-base font-bold text-white pt-1">
                Soporte real cuando tu negocio atiende
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Atención directa por WhatsApp de lunes a domingo, incluyendo
                urgencias en horario nocturno o fin de semana, con personas
                reales en Trujillo.
              </p>
            </div>
          </div>

          {/* Garantía y transparencia */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-[#0b101b] border border-white/[0.07] flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold text-white">Sin letra chica ni contratos</p>
                <p className="text-slate-300 mt-0.5 leading-relaxed">
                  15 días gratis, instalación incluida y cancelas cuando quieras
                  sin penalidades.
                </p>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[#0b101b] border border-white/[0.07] flex items-start gap-3">
              <Wallet className="w-4 h-4 text-indigo-300 shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold text-white">Pagos simples y transparentes</p>
                <p className="text-slate-300 mt-0.5 leading-relaxed">
                  Aceptamos Yape, Plin y transferencia en soles (o USD en
                  proyectos fuera de Perú).
                </p>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[#0b101b] border border-white/[0.07] flex items-start gap-3">
              <HeartHandshake className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold text-white">Trato presencial y online</p>
                <p className="text-slate-300 mt-0.5 leading-relaxed">
                  Visitas en persona en Trujillo y demos online rápidas para
                  todo Perú y Latinoamérica.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* BANNER CTA FINAL */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="linear-panel rounded-3xl p-7 sm:p-12 text-center relative overflow-hidden">
            <div className="top-light-ray mb-7" />
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              ¿Listo para ordenar tu negocio sin complicaciones?
            </h2>
            <p className="text-sm text-slate-300 mt-3 max-w-xl mx-auto">
              Conoce al equipo detrás de {companyName} o escríbenos hoy por
              WhatsApp para tu prueba gratuita de 15 días.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
              <a
                href={waHeroHref}
                target="_blank"
                rel="noreferrer"
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl text-sm font-bold text-white btn-linear-primary inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                Escribir por WhatsApp
              </a>
              <Link
                href="/nosotros"
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl text-sm font-semibold text-slate-100 btn-linear-secondary inline-flex items-center justify-center gap-1.5"
              >
                Conoce a Nosotros
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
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

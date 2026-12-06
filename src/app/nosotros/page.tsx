import { Suspense } from "react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { ArrowRight, Compass, Eye, Heart, Sparkles } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import SiteNavbar from "@/components/SiteNavbar";
import SiteFooter from "@/components/SiteFooter";
import FloatingWhatsApp from "@/components/FloatingWhatsApp";
import { getInitials, safeExternalUrl } from "@/lib/format";
import type { CompanySettings, TeamMember } from "@/types/database";

export const metadata: Metadata = {
  title: "Nosotros y Equipo",
  description:
    "Conoce la misión, visión, valores y al equipo detrás de A&B Studio en Trujillo, Perú.",
  alternates: { canonical: "/nosotros" },
  openGraph: {
    title: "Nosotros y Equipo | A&B Studio",
    description:
      "Conoce la misión, visión, valores y al equipo detrás de A&B Studio en Trujillo, Perú.",
    url: "/nosotros",
  },
};

const DEFAULT_VALUES = [
  {
    title: "Simplicidad",
    description:
      "Si un dueño sin conocimientos técnicos no lo entiende en minutos, no está terminado.",
  },
  {
    title: "Cercanía",
    description:
      "Soporte real por WhatsApp, trato humano y respuesta rápida. Conocemos tu negocio.",
  },
  {
    title: "Confianza",
    description:
      "Datos seguros, respaldos, precios claros en soles y promesas que cumplimos.",
  },
  {
    title: "Honestidad",
    description:
      "Decimos con transparencia qué hace cada herramienta y qué no, sin vender humo.",
  },
  {
    title: "Practicidad",
    description:
      "Lanzamos rápido lo que genera valor inmediato y mejoramos escuchando a cada negocio.",
  },
  {
    title: "Calidad con sentido",
    description:
      "Cuidamos cada pantalla que usas todos los días sin cobrar por adornos innecesarios.",
  },
];

async function NosotrosContent() {
  "use cache";
  cacheLife("minutes");
  const supabase = createSupabaseServerClient();
  const [{ data: settingsData }, { data: teamData }, { count: plansCount }] =
    await Promise.all([
      supabase
        .from("company_settings")
        .select(
          "id, company_name, mission, vision, purpose, values_json, whatsapp_phone"
        )
        .eq("id", 1)
        .maybeSingle(),
      supabase
        .from("team_members")
        .select("id, name, role, area, description, avatar_url, sort_order")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("plans")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true),
    ]);

  const settings = (settingsData as CompanySettings) ?? null;
  const team = (teamData ?? []) as TeamMember[];
  const companyName = settings?.company_name?.trim() || "A&B Studio";
  const values =
    settings?.values_json && settings.values_json.length > 0
      ? settings.values_json
      : DEFAULT_VALUES;

  const missionText =
    settings?.mission?.trim() ||
    "Impulsar la transformación digital de las pymes peruanas con herramientas tecnológicas simples, accesibles y con soporte cercano.";
  const visionText =
    settings?.vision?.trim() ||
    "Ser un estudio referente en Latinoamérica en herramientas digitales prácticas que simplifican la operación diaria de las pymes.";
  const purposeText =
    settings?.purpose?.trim() ||
    "Que la tecnología deje de ser una amenaza para el pequeño comerciante y se convierta en su aliada diaria.";

  return (
    <div className="relative min-h-screen bg-[#090d16] text-[#f1f5f9] flex flex-col overflow-x-clip">
      <div className="hero-glow-orb" />
      <div className="fixed inset-0 linear-grid pointer-events-none -z-10" />

      <SiteNavbar
        companyName={companyName}
        whatsappPhone={settings?.whatsapp_phone}
        hasPlans={(plansCount ?? 0) > 0}
      />

      <main id="contenido-principal" className="flex-1 pt-28 sm:pt-32 pb-20">
        {/* Hero Nosotros */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-indigo-200 bg-indigo-500/15 border border-indigo-400/25 px-3 py-1 rounded-full mb-5">
            <Sparkles className="w-3.5 h-3.5" />
            Sobre Nosotros
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
            Construimos software simple y cercano desde Trujillo para pymes de
            todo el Perú.
          </h1>
          <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
            {companyName} nace con la convicción de que la tecnología no debe
            ser un lujo ni un dolor de cabeza, sino la herramienta diaria que te
            permite crecer con orden.
          </p>
        </section>

        {/* Misión, Visión y Propósito */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 mt-14 grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="linear-panel rounded-2xl p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-300 flex items-center justify-center">
              <Compass className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-extrabold text-white">Misión</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              {missionText}
            </p>
          </div>

          <div className="linear-panel rounded-2xl p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-300 flex items-center justify-center">
              <Eye className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-extrabold text-white">Visión</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              {visionText}
            </p>
          </div>

          <div className="linear-panel rounded-2xl p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-300 flex items-center justify-center">
              <Heart className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-extrabold text-white">Propósito</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              {purposeText}
            </p>
          </div>
        </section>

        {/* Valores */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 mt-16 sm:mt-20">
          <div className="text-center max-w-xl mx-auto mb-10">
            <span className="text-xs font-mono text-amber-300 uppercase tracking-wider">
              CÓMO TRABAJAMOS
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              Nuestros Valores
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {values.map((v, i) => (
              <div
                key={i}
                className="p-5 rounded-2xl bg-[#0f1624] border border-white/[0.08] hover:border-indigo-400/35 transition"
              >
                <span className="font-mono text-xs text-indigo-300">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="font-bold text-base text-white mt-1">
                  {v.title}
                </h3>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  {v.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Equipo */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 mt-16 sm:mt-20">
          <div className="text-center max-w-xl mx-auto mb-10">
            <span className="text-xs font-mono text-emerald-300 uppercase tracking-wider">
              EL EQUIPO
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              Personas detrás de {companyName}
            </h2>
          </div>

          {team.length === 0 ? (
            <div className="linear-panel rounded-2xl p-8 text-center max-w-lg mx-auto text-xs text-slate-300">
              Pronto presentaremos aquí a cada integrante de nuestro equipo.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5">
              {team.map((m) => {
                const avatarSrc = safeExternalUrl(m.avatar_url);
                return (
                  <div
                    key={m.id}
                    className="p-6 rounded-2xl bg-[#0f1624] border border-white/[0.08] text-center hover:border-indigo-400/35 transition"
                  >
                    {avatarSrc ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={avatarSrc}
                        alt={m.name}
                        width={56}
                        height={56}
                        loading="lazy"
                        className="w-14 h-14 rounded-2xl object-cover border border-white/15 mx-auto mb-3.5"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500/25 to-emerald-500/25 border border-white/15 text-white font-black text-base flex items-center justify-center mx-auto mb-3.5">
                        {getInitials(m.name)}
                      </div>
                    )}
                    <h3 className="font-bold text-base text-white">{m.name}</h3>
                    <p className="text-xs text-indigo-300 font-medium mt-0.5">
                      {m.role}
                    </p>
                    <p className="text-[11px] font-mono text-slate-400 mt-1">
                      {m.area}
                    </p>
                    {m.description && (
                      <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                        {m.description}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-14 text-center">
            <Link
              href="/contacto"
              className="px-7 py-3.5 rounded-xl text-sm font-bold text-white btn-linear-primary inline-flex items-center gap-2"
            >
              Conversa con nuestro equipo
              <ArrowRight className="w-4 h-4" />
            </Link>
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

export default function NosotrosPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#090d16] text-slate-400 flex items-center justify-center text-sm font-mono">
          Cargando...
        </div>
      }
    >
      <NosotrosContent />
    </Suspense>
  );
}

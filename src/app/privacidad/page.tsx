import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import SiteNavbar from "@/components/SiteNavbar";
import SiteFooter from "@/components/SiteFooter";
import FloatingWhatsApp from "@/components/FloatingWhatsApp";

export const metadata: Metadata = {
  title: "Política de Privacidad",
  description:
    "Política de Privacidad y Protección de Datos Personales de A&B Studio conforme a la Ley N.° 29733 (Perú).",
  alternates: { canonical: "/privacidad" },
  openGraph: {
    title: "Política de Privacidad | A&B Studio",
    description:
      "Cómo protegemos tus datos personales en A&B Studio conforme a la Ley N.° 29733.",
    url: "/privacidad",
  },
};

export default function PrivacidadPage() {
  return (
    <div className="relative min-h-screen bg-[#090d16] text-[#f1f5f9] flex flex-col overflow-x-clip">
      <div className="hero-glow-orb" />
      <div className="fixed inset-0 linear-grid pointer-events-none -z-10" />

      <SiteNavbar />

      <main
        id="contenido-principal"
        className="flex-1 pt-28 sm:pt-32 pb-20 max-w-3xl w-full mx-auto px-4 sm:px-6"
      >
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver al inicio
        </Link>

        <article className="linear-panel rounded-3xl p-6 sm:p-10 space-y-6">
          <header className="space-y-2 border-b border-white/[0.08] pb-5">
            <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-indigo-300">
              <ShieldCheck className="w-4 h-4" />
              Ley N.° 29733 · Perú
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Política de Privacidad
            </h1>
            <p className="text-xs text-slate-400">
              Última actualización: diciembre 2026 · A&amp;B Studio (Trujillo,
              La Libertad — Perú)
            </p>
          </header>

          <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-white">
              1. Responsable del tratamiento
            </h2>
            <p>
              <strong>A&amp;B Studio</strong>, con sede en Trujillo, La Libertad,
              Perú, es responsable del tratamiento de los datos personales que
              nos proporcionas voluntariamente a través de este sitio web,
              formularios de demostración y canales de WhatsApp, en cumplimiento
              de la Ley N.° 29733 (Ley de Protección de Datos Personales) y su
              Reglamento.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-white">
              2. Datos que recopilamos y finalidad
            </h2>
            <p>
              Al completar el formulario de contacto o escribirnos por WhatsApp,
              recopilamos únicamente los datos necesarios para atender tu
              solicitud: nombre, número de WhatsApp, nombre de tu negocio,
              ciudad y descripción de tu consulta.
            </p>
            <p>
              Usamos esta información exclusivamente para: (a) responder tus
              consultas y coordinar demostraciones o pruebas piloto de 15 días,
              (b) elaborar propuestas comerciales solicitadas por ti y (c)
              brindarte soporte técnico en caso decidas trabajar con nosotros.{" "}
              <strong>Nunca vendemos ni cedemos tus datos a terceros</strong>{" "}
              para fines publicitarios.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-white">
              3. Almacenamiento y flujo transfronterizo
            </h2>
            <p>
              Para operar nuestra plataforma con altos estándares de
              disponibilidad y cifrado, utilizamos infraestructura en la nube de
              proveedores internacionales confiables (Vercel y Supabase), por lo
              que tus datos pueden alojarse en servidores seguros fuera del
              Perú bajo controles técnicos de acceso restringido y cifrado en
              tránsito (HTTPS/TLS).
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-white">
              4. Plazo de conservación
            </h2>
            <p>
              Conservamos tus datos solo durante el tiempo necesario para
              atender tu solicitud, gestionar la relación comercial o cumplir
              obligaciones legales vigentes, o hasta que nos solicites su
              eliminación.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-white">
              5. Tus derechos ARCO
            </h2>
            <p>
              Puedes ejercer en cualquier momento tus derechos de{" "}
              <strong>Acceso, Rectificación, Cancelación y Oposición</strong>{" "}
              (derechos ARCO), así como revocar tu consentimiento, escribiéndonos
              directamente a través de nuestra página de{" "}
              <Link href="/contacto" className="text-indigo-300 underline">
                Contacto
              </Link>{" "}
              o por nuestro canal oficial de WhatsApp indicando tu nombre y
              número registrado. Atenderemos tu solicitud dentro de los plazos
              establecidos por la normativa peruana.
            </p>
          </section>
        </article>
      </main>

      <SiteFooter />
      <FloatingWhatsApp />
    </div>
  );
}

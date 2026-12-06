import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import SiteNavbar from "@/components/SiteNavbar";
import SiteFooter from "@/components/SiteFooter";
import FloatingWhatsApp from "@/components/FloatingWhatsApp";

export const metadata: Metadata = {
  title: "Términos y Condiciones",
  description:
    "Términos y Condiciones de uso, pruebas piloto, suscripciones y desarrollo web de A&B Studio.",
  alternates: { canonical: "/terminos" },
  openGraph: {
    title: "Términos y Condiciones | A&B Studio",
    description:
      "Condiciones claras sobre nuestras pruebas piloto de 15 días, suscripciones y desarrollo web.",
    url: "/terminos",
  },
};

export default function TerminosPage() {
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
            <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-emerald-300">
              <FileText className="w-4 h-4" />
              Condiciones de Servicio
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Términos y Condiciones
            </h1>
            <p className="text-xs text-slate-400">
              Última actualización: diciembre 2026 · A&amp;B Studio (Trujillo,
              La Libertad — Perú)
            </p>
          </header>

          <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-white">
              1. Alcance de los servicios
            </h2>
            <p>
              A&amp;B Studio ofrece herramientas digitales bajo modalidad de
              suscripción (SaaS) y servicios de diseño y desarrollo de páginas
              web o sistemas a medida. Toda información publicada en este sitio,
              incluyendo los rangos del cotizador rápido, tiene carácter
              informativo y referencial hasta la aprobación de una propuesta
              específica.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-white">
              2. Prueba piloto gratuita de 15 días
            </h2>
            <p>
              La prueba gratuita de 15 días aplica a nuestros sistemas SaaS
              elegibles y no requiere tarjeta de crédito ni contrato de
              permanencia. Al finalizar el periodo piloto, el cliente decide
              libremente si continúa con un plan de pago o detiene el uso sin
              ningún cobro automático.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-white">
              3. Precios, pagos y cancelación
            </h2>
            <p>
              Los precios de cada plan o proyecto se confirman por escrito antes
              de iniciar, detallando moneda (Soles peruanos o Dólares USD),
              medios de pago habilitados (Yape, Plin, transferencia bancaria o
              medios internacionales) y condiciones tributarias/comprobante
              correspondientes. En suscripciones mensuales no existe permanencia
              mínima: puedes cancelar antes de tu siguiente fecha de renovación
              avisándonos por WhatsApp.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-white">
              4. Soporte y disponibilidad
            </h2>
            <p>
              Brindamos soporte directo por WhatsApp de lunes a domingo,
              priorizando incidencias operativas en horarios de alta demanda.
              Aunque mantenemos infraestructura moderna en la nube, no podemos
              garantizar disponibilidad ininterrumpida ante fallas de conexión
              del proveedor de internet del usuario o eventos de fuerza mayor.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-white">
              5. Propiedad intelectual y datos del cliente
            </h2>
            <p>
              El código fuente, diseño base y marca de las plataformas SaaS
              pertenecen a A&amp;B Studio. Toda la información comercial,
              catálogos, reservas y registros cargados por cada negocio son de
              propiedad exclusiva del cliente. En proyectos web a medida, los
              alcances de entrega y titularidad se especifican en la propuesta
              aprobada.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-base font-bold text-white">
              6. Atención de consultas, reclamos y jurisdicción
            </h2>
            <p>
              Para cualquier consulta, observación o reclamo sobre nuestros
              servicios, puedes escribirnos en{" "}
              <Link href="/contacto" className="text-indigo-300 underline">
                /contacto
              </Link>{" "}
              o directamente por nuestro WhatsApp oficial. Estos términos se
              rigen por las leyes de la República del Perú y cualquier
              controversia se somete a los jueces y tribunales de Trujillo, La
              Libertad.
            </p>
          </section>
        </article>
      </main>

      <SiteFooter />
      <FloatingWhatsApp />
    </div>
  );
}

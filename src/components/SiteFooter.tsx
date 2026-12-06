import Link from "next/link";
import { buildWhatsAppUrl, formatWhatsAppDisplay } from "@/lib/format";

interface Props {
  companyName?: string;
  whatsappPhone?: string | null;
}

export default function SiteFooter({
  companyName = "A&B Studio",
  whatsappPhone,
}: Props) {
  const waHref = buildWhatsAppUrl(
    whatsappPhone,
    `Hola ${companyName}, quiero información sobre sus sistemas.`,
    true
  );
  const waDisplay = formatWhatsAppDisplay(whatsappPhone);

  return (
    <footer className="border-t border-white/[0.08] bg-[#070a12]/90 mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-4 gap-8 text-xs">
        <div className="sm:col-span-2 space-y-3">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/abstudio-logo.jpg"
              alt={companyName}
              width={28}
              height={28}
              loading="lazy"
              className="w-7 h-7 rounded-lg object-cover border border-white/10"
            />
            <span className="font-bold text-sm text-white">{companyName}</span>
          </div>
          <p className="text-slate-300 max-w-sm leading-relaxed">
            Estudio de software en Trujillo, Perú. Creamos herramientas
            digitales simples, móviles y en soles para impulsar a las pymes.
          </p>
        </div>

        <div className="space-y-2.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-indigo-300">
            Navegación
          </p>
          <ul className="space-y-2 text-slate-300">
            <li>
              <Link href="/" className="hover:text-white transition">
                Inicio
              </Link>
            </li>
            <li>
              <Link href="/#productos" className="hover:text-white transition">
                Productos
              </Link>
            </li>
            <li>
              <Link href="/nosotros" className="hover:text-white transition">
                Nosotros &amp; Equipo
              </Link>
            </li>
            <li>
              <Link href="/contacto" className="hover:text-white transition">
                Contacto
              </Link>
            </li>
            <li>
              <Link href="/privacidad" className="hover:text-white transition">
                Política de Privacidad
              </Link>
            </li>
            <li>
              <Link href="/terminos" className="hover:text-white transition">
                Términos y Condiciones
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-emerald-300">
            Atención
          </p>
          <p className="text-slate-300">Trujillo, La Libertad — Perú</p>
          {waHref && (
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="inline-block text-emerald-400 hover:text-emerald-300 font-semibold"
            >
              WhatsApp {waDisplay} →
            </a>
          )}
          <p className="text-slate-400">
            Soporte L–D (incluye urgencias en horario punta). Pagos en soles
            (Yape, Plin, transferencia) o USD según país.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-20 sm:pb-6 sm:pr-36 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
        <span>© 2026 {companyName}. Todos los derechos reservados.</span>
        <span>Hecho en Trujillo, Perú</span>
      </div>
    </footer>
  );
}

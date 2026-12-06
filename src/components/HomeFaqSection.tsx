"use client";

import { useState } from "react";
import { ChevronDown, HelpCircle, MessageCircle } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/format";

interface Props {
  companyName: string;
  whatsappPhone?: string | null;
}

const FAQS = [
  {
    q: "¿Cómo funciona la prueba gratuita de 15 días?",
    a: "Conversamos 15 minutos, configuramos tus canchas, productos o carta por ti y usas el sistema en tu negocio real durante 15 días sin tarjeta ni contratos. Si ves que te ahorra tiempo y ordena tus ventas, recién eliges tu plan.",
  },
  {
    q: "¿Qué pasa si algo falla un sábado a las 8 pm o un domingo?",
    a: "Sabemos que canchas, restaurantes y tiendas venden más en las noches y fines de semana. Brindamos atención directa por WhatsApp de lunes a domingo, incluyendo urgencias en horario punta, con personas reales de nuestro equipo.",
  },
  {
    q: "¿Necesito una computadora cara o instalar programas pesados?",
    a: "No. Todas nuestras herramientas funcionan directo desde el navegador de tu celular, tablet o PC sin descargas complicadas, y están optimizadas para cargar rápido incluso con señal móvil.",
  },
  {
    q: "¿Cómo se paga y emiten comprobante?",
    a: "En Perú puedes pagar en soles con Yape, Plin o transferencia bancaria; para proyectos en otros países de Latinoamérica aceptamos pagos en USD. Antes de iniciar te detallamos el monto exacto, moneda y comprobante correspondiente.",
  },
  {
    q: "¿Hay contratos de permanencia o cobros ocultos?",
    a: "Ninguno. En nuestras suscripciones mensuales puedes pausar o cancelar antes de tu siguiente renovación sin penalidades, y tus datos siempre son tuyos.",
  },
  {
    q: "¿Solo hacen sistemas para Trujillo o también webs y proyectos a medida?",
    a: "Hacemos visitas presenciales en Trujillo y demos online a todo el Perú y Latinoamérica. Además de nuestros sistemas listos para pymes, desarrollamos páginas web comerciales y herramientas a medida.",
  },
];

export default function HomeFaqSection({ companyName, whatsappPhone }: Props) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const waHref =
    buildWhatsAppUrl(
      whatsappPhone,
      `Hola ${companyName}, tengo una consulta rápida sobre sus soluciones.`,
      true
    ) || "https://wa.me/51949174094";

  return (
    <section
      id="preguntas-frecuentes"
      className="scroll-mt-20 max-w-4xl mx-auto px-4 sm:px-6 py-14 sm:py-16 border-t border-white/[0.07]"
    >
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-300 uppercase tracking-wider mb-2">
          <HelpCircle className="w-3.5 h-3.5" />
          PREGUNTAS FRECUENTES
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Respuestas claras antes de empezar
        </h2>
        <p className="text-sm text-slate-300 mt-2">
          Todo lo que suelen preguntarnos los dueños de negocio antes de probar{" "}
          {companyName}.
        </p>
      </div>

      <div className="space-y-3">
        {FAQS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={idx}
              className={`rounded-2xl border transition ${
                isOpen
                  ? "bg-[#0f1624] border-indigo-400/40"
                  : "bg-[#0b101b]/90 border-white/[0.08] hover:border-white/20"
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left"
              >
                <span className="text-sm font-bold text-white">{item.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-indigo-300 shrink-0 transition-transform duration-200 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-5 pb-4 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-white/[0.06] pt-3">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-8 text-center">
        <p className="text-xs text-slate-400 mb-3">
          ¿Te quedó alguna otra duda puntual sobre tu negocio?
        </p>
        <a
          href={waHref}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white btn-linear-primary"
        >
          <MessageCircle className="w-4 h-4" />
          Pregúntanos directo por WhatsApp
        </a>
      </div>
    </section>
  );
}

"use client";

import { MessageCircle } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/format";

interface Props {
  whatsappPhone?: string | null;
  companyName?: string;
}

export default function FloatingWhatsApp({
  whatsappPhone,
  companyName = "A&B Studio",
}: Props) {
  const href =
    buildWhatsAppUrl(
      whatsappPhone,
      `Hola ${companyName}, quiero información sobre sus sistemas para mi negocio.`,
      true
    ) || "https://wa.me/51949174094";

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Escribir por WhatsApp"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs shadow-xl shadow-emerald-950/60 border border-emerald-400/40 transition active:scale-95"
    >
      <MessageCircle className="w-5 h-5" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}

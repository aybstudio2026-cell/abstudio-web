"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Menu, MessageCircle, X } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/format";

interface Props {
  companyName?: string;
  whatsappPhone?: string | null;
  hasPlans?: boolean;
}

export default function SiteNavbar({
  companyName = "A&B Studio",
  whatsappPhone,
  hasPlans = true,
}: Props) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const waHref =
    buildWhatsAppUrl(
      whatsappPhone,
      `Hola ${companyName}, quiero conocer sus soluciones digitales.`,
      true
    ) || "https://wa.me/51949174094";

  const links = [
    { href: "/", label: "Inicio" },
    { href: "/#productos", label: "Productos" },
    ...(hasPlans ? [{ href: "/#planes", label: "Planes" }] : []),
    { href: "/nosotros", label: "Nosotros" },
    { href: "/contacto", label: "Contacto" },
  ];

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled || mobileOpen
          ? "bg-[#0b101b]/90 backdrop-blur-xl border-b border-white/[0.08] shadow-lg shadow-slate-950/50"
          : "bg-transparent border-b border-transparent"
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 group min-w-0"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/abstudio-logo.jpg"
            alt={companyName}
            width={32}
            height={32}
            className="w-8 h-8 rounded-lg object-cover border border-white/15 group-hover:border-indigo-400/60 transition-colors shrink-0"
          />
          <div className="flex items-center gap-2 truncate">
            <span className="font-bold text-sm tracking-tight text-white group-hover:text-indigo-300 transition-colors">
              {companyName}
            </span>
            <span className="text-xs text-slate-400 hidden sm:inline">/</span>
            <span className="text-xs text-slate-400 hidden sm:inline">
              Trujillo, Perú
            </span>
          </div>
        </Link>

        {/* Desktop links */}
        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-7 text-xs font-medium"
        >
          {links.map((item) => {
            const isExactRoute =
              !item.href.includes("#") &&
              (item.href === pathname ||
                (item.href !== "/" && pathname.startsWith(item.href)));
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isExactRoute ? "page" : undefined}
                className={`transition-colors ${
                  isExactRoute
                    ? "text-white font-semibold"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {/* Siempre visible en móvil y desktop */}
          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold text-white btn-linear-primary"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Hablemos</span>
            <ChevronRight className="w-3.5 h-3.5 opacity-80 hidden sm:inline" />
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
            aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
            className="md:hidden p-2 rounded-xl text-slate-200 hover:text-white hover:bg-white/[0.08]"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Menú móvil */}
      {mobileOpen && (
        <nav
          id="mobile-nav-menu"
          aria-label="Menú móvil"
          className="md:hidden px-4 pb-5 pt-2 border-t border-white/[0.08] space-y-1 bg-[#0b101b]"
        >
          {links.map((item) => {
            const active =
              !item.href.includes("#") &&
              (item.href === pathname ||
                (item.href !== "/" && pathname.startsWith(item.href)));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`block px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? "bg-indigo-500/20 text-white font-semibold"
                    : "text-slate-200 hover:bg-white/[0.06]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}

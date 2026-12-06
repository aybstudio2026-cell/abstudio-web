import { Suspense } from "react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import ContactPageClient from "@/components/ContactPageClient";
import type { CompanySettings, Product } from "@/types/database";

export const metadata: Metadata = {
  title: "Contacto y Demo Gratuita",
  description:
    "Solicita una demostración gratuita de 15 minutos o prueba piloto para tu negocio con A&B Studio.",
  alternates: { canonical: "/contacto" },
  openGraph: {
    title: "Contacto y Demo Gratuita | A&B Studio",
    description:
      "Solicita una demostración gratuita de 15 minutos o prueba piloto para tu negocio con A&B Studio.",
    url: "/contacto",
  },
};

async function getContactData() {
  "use cache";
  cacheLife("minutes");
  const supabase = createSupabaseServerClient();
  const [{ data: settings }, { data: products }, { count: plansCount }] =
    await Promise.all([
      supabase
        .from("company_settings")
        .select("id, company_name, whatsapp_phone")
        .eq("id", 1)
        .maybeSingle(),
      supabase
        .from("products")
        .select("id, code, name")
        .eq("is_published", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("plans")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true),
    ]);

  return {
    settings: (settings as CompanySettings) ?? null,
    products: (products ?? []) as Product[],
    hasPlans: (plansCount ?? 0) > 0,
  };
}

async function ContactContent() {
  const { settings, products, hasPlans } = await getContactData();

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#090d16] text-slate-400 flex items-center justify-center text-sm font-mono">
          Cargando contacto...
        </div>
      }
    >
      <ContactPageClient
        settings={settings}
        products={products}
        hasPlans={hasPlans}
      />
    </Suspense>
  );
}

export default function ContactoPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#090d16] text-slate-400 flex items-center justify-center text-sm font-mono">
          Cargando contacto...
        </div>
      }
    >
      <ContactContent />
    </Suspense>
  );
}

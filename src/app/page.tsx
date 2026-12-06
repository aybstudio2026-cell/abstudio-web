import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import PublicHomeClient from "@/components/PublicHomeClient";
import type { CompanySettings, Plan, Product } from "@/types/database";

// Solo columnas públicas (nunca exponer schema_name ni resend_from_email al público)
const PUBLIC_PRODUCT_COLUMNS =
  "id, code, slug, name, tagline, description, status, tech_stack, demo_url, app_url, thumbnail_url, gallery_urls, brand_color, is_published, sort_order";

async function PublicHomeContent() {
  "use cache";
  cacheLife("minutes");
  const supabase = createSupabaseServerClient();

  const [{ data: settings }, { data: productsData }, { data: plansData }] =
    await Promise.all([
      supabase
        .from("company_settings")
        .select(
          "id, company_name, mission, vision, purpose, values_json, whatsapp_phone, primary_color, logo_url, social_links, maintenance_mode"
        )
        .eq("id", 1)
        .maybeSingle(),
      supabase
        .from("products")
        .select(PUBLIC_PRODUCT_COLUMNS)
        .eq("is_published", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("plans")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
    ]);

  const products = (productsData ?? []) as Product[];
  const publishedIds = new Set(products.map((p) => p.id));
  const plans = ((plansData ?? []) as Plan[]).filter((pl) =>
    publishedIds.has(pl.product_id)
  );

  return (
    <PublicHomeClient
      settings={(settings as CompanySettings) ?? null}
      products={products}
      plans={plans}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#090d16] text-slate-400 flex items-center justify-center text-sm font-mono">
          Cargando A&amp;B Studio...
        </div>
      }
    >
      <PublicHomeContent />
    </Suspense>
  );
}

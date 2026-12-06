import { Suspense } from "react";
import type { Metadata } from "next";
import AdminDashboardClient from "@/components/admin/AdminDashboardClient";

export const metadata: Metadata = {
  title: "Panel Central",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#090d16] text-slate-300 flex items-center justify-center text-sm font-mono">
          Cargando panel...
        </div>
      }
    >
      <AdminDashboardClient />
    </Suspense>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Página no encontrada",
};

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#090d16] text-white flex items-center justify-center px-4">
      <div className="linear-panel max-w-md w-full rounded-3xl p-8 text-center space-y-4">
        <p className="font-mono text-xs text-indigo-400">ERROR 404</p>
        <h1 className="text-2xl font-extrabold">Página no encontrada</h1>
        <p className="text-sm text-slate-400">
          El enlace que abriste no existe o cambió de ubicación.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-bold text-white btn-linear-primary"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}

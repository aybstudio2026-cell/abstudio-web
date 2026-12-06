"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";

export default function GlobalError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <main className="min-h-screen bg-[#090d16] text-white flex items-center justify-center px-4">
      <div className="linear-panel max-w-md w-full rounded-3xl p-8 text-center space-y-4">
        <p className="font-mono text-xs text-rose-400">ERROR INESPERADO</p>
        <h1 className="text-xl font-extrabold">Algo salió mal al cargar</h1>
        <p className="text-xs text-slate-400">
          Hubo un inconveniente temporal de conexión. Intenta recargar la página.
        </p>
        <div className="flex flex-wrap justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white btn-linear-primary"
          >
            <RefreshCw className="w-4 h-4" />
            Reintentar
          </button>
          <Link
            href="/"
            className="px-5 py-2.5 rounded-xl text-xs font-semibold text-slate-200 btn-linear-secondary"
          >
            Ir al inicio
          </Link>
        </div>
      </div>
    </main>
  );
}

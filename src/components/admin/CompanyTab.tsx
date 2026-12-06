"use client";

import { useState } from "react";
import { ShieldCheck, Save, Plus, Trash2 } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { CompanySettings } from "@/types/database";

interface Props {
  company: CompanySettings | null;
  onRefresh: () => Promise<void>;
  notify: (type: "success" | "error", text: string) => void;
}

export default function CompanyTab({ company, onRefresh, notify }: Props) {
  const [companyName, setCompanyName] = useState(
    company?.company_name || "A&B Studio"
  );
  const [mission, setMission] = useState(company?.mission || "");
  const [vision, setVision] = useState(company?.vision || "");
  const [purpose, setPurpose] = useState(company?.purpose || "");
  const [whatsapp, setWhatsapp] = useState(company?.whatsapp_phone || "");
  const [maintenanceMode, setMaintenanceMode] = useState(
    Boolean(company?.maintenance_mode)
  );
  const [values, setValues] = useState<{ title: string; description: string }[]>(
    Array.isArray(company?.values_json) ? company.values_json : []
  );
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    const cleanPhone = whatsapp.replace(/\D/g, "");
    if (cleanPhone && cleanPhone.length < 8) {
      notify(
        "error",
        "Ingresa un número de WhatsApp válido (mínimo 8 dígitos, ej. 51949174094)."
      );
      return;
    }
    setSaving(true);
    try {
      const cleanValues = values
        .map((v) => ({
          title: v.title.trim(),
          description: v.description.trim(),
        }))
        .filter((v) => v.title.length > 0);

      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase
        .from("company_settings")
        .upsert(
          {
            id: 1,
            company_name: companyName.trim() || "A&B Studio",
            mission: mission.trim() || null,
            vision: vision.trim() || null,
            purpose: purpose.trim() || null,
            whatsapp_phone: cleanPhone || null,
            maintenance_mode: maintenanceMode,
            values_json: cleanValues,
          },
          { onConflict: "id" }
        );

      if (error) throw error;
      await onRefresh();
      notify("success", "Datos de empresa guardados correctamente.");
    } catch (err) {
      notify(
        "error",
        err instanceof Error
          ? err.message
          : "No se pudo guardar la configuración."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl font-extrabold text-white flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-indigo-400" />
          Empresa (Misión, Visión, Valores &amp; Contacto)
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Alimenta automáticamente <code>/nosotros</code>, el botón de WhatsApp
          y el banner de mantenimiento.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-4 p-5 sm:p-6 rounded-2xl bg-[#0e131f] border border-white/[0.08]"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="comp-name"
              className="block text-xs text-slate-300 mb-1"
            >
              Nombre comercial
            </label>
            <input
              id="comp-name"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="comp-wa"
              className="block text-xs text-slate-300 mb-1"
            >
              WhatsApp comercial (con código 51)
            </label>
            <input
              id="comp-wa"
              type="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="51949174094"
              className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-sm"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="comp-mission"
            className="block text-xs text-slate-300 mb-1"
          >
            Misión
          </label>
          <textarea
            id="comp-mission"
            rows={3}
            value={mission}
            onChange={(e) => setMission(e.target.value)}
            className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2 text-base sm:text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="comp-vision"
            className="block text-xs text-slate-300 mb-1"
          >
            Visión
          </label>
          <textarea
            id="comp-vision"
            rows={3}
            value={vision}
            onChange={(e) => setVision(e.target.value)}
            className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2 text-base sm:text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="comp-purpose"
            className="block text-xs text-slate-300 mb-1"
          >
            Propósito
          </label>
          <textarea
            id="comp-purpose"
            rows={3}
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2 text-base sm:text-sm"
          />
        </div>

        {/* Valores dinámicos (values_json) */}
        <div className="space-y-2.5 pt-2 border-t border-white/[0.08]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-200">
              Valores personalizados ({values.length}/8)
            </span>
            {values.length < 8 && (
              <button
                type="button"
                onClick={() =>
                  setValues((prev) => [...prev, { title: "", description: "" }])
                }
                className="text-xs text-indigo-300 hover:text-indigo-200 inline-flex items-center gap-1 font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                Agregar valor
              </button>
            )}
          </div>
          {values.length === 0 ? (
            <p className="text-[11px] text-slate-400">
              Si lo dejas vacío, `/nosotros` mostrará los 6 valores oficiales de
              A&amp;B Studio por defecto.
            </p>
          ) : (
            <div className="space-y-2">
              {values.map((val, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start bg-[#090d16] p-2.5 rounded-xl border border-white/[0.08]"
                >
                  <input
                    type="text"
                    aria-label={`Título del valor ${idx + 1}`}
                    placeholder="Título (ej. Simplicidad)"
                    value={val.title}
                    onChange={(e) =>
                      setValues((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, title: e.target.value } : item
                        )
                      )
                    }
                    className="sm:col-span-4 rounded-lg bg-[#0e131f] border border-white/[0.1] px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    aria-label={`Descripción del valor ${idx + 1}`}
                    placeholder="Descripción breve"
                    value={val.description}
                    onChange={(e) =>
                      setValues((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, description: e.target.value }
                            : item
                        )
                      )
                    }
                    className="sm:col-span-7 rounded-lg bg-[#0e131f] border border-white/[0.1] px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    aria-label={`Eliminar valor ${idx + 1}`}
                    onClick={() =>
                      setValues((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="sm:col-span-1 p-1.5 rounded-lg bg-rose-950/40 text-rose-400 justify-self-end"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <label className="flex items-center gap-2.5 text-xs text-slate-200 pt-2 border-t border-white/[0.08]">
          <input
            type="checkbox"
            checked={maintenanceMode}
            onChange={(e) => setMaintenanceMode(e.target.checked)}
          />
          Activar banner de mantenimiento en la web pública
        </label>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl text-xs font-bold text-white btn-linear-primary disabled:opacity-50 inline-flex items-center gap-1.5"
        >
          <Save className="w-4 h-4" />
          {saving ? "Guardando..." : "Guardar cambios"}
        </button>
      </form>
    </div>
  );
}

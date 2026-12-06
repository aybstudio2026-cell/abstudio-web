"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2, Target, Edit3, ExternalLink } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import AdminModal from "@/components/admin/AdminModal";
import ConfirmModal from "@/components/admin/ConfirmModal";
import { formatMoney, LEAD_STATUS_LABELS, SDR_LABELS } from "@/lib/format";
import type { LeadStatus, SdrAgent, SdrPipelineItem } from "@/types/database";

interface Props {
  sdrItems: SdrPipelineItem[];
  onRefresh: () => Promise<void>;
  notify: (type: "success" | "error", text: string) => void;
}

export default function SdrTab({ sdrItems, onRefresh, notify }: Props) {
  const [sdrFilter, setSdrFilter] = useState<SdrAgent | "ALL">("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<SdrPipelineItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SdrPipelineItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [agent, setAgent] = useState<SdrAgent>("SARA_REDESIGN_PE");
  const [business, setBusiness] = useState("");
  const [city, setCity] = useState("Trujillo");
  const [country, setCountry] = useState("Perú");
  const [web, setWeb] = useState("");
  const [pain, setPain] = useState("");
  const [value, setValue] = useState("500");
  const [currency, setCurrency] = useState<"PEN" | "USD">("PEN");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredSdr = useMemo(() => {
    if (sdrFilter === "ALL") return sdrItems;
    return sdrItems.filter((item) => item.sdr_agent === sdrFilter);
  }, [sdrItems, sdrFilter]);

  const pipelineTotals = useMemo(() => {
    let pen = 0;
    let usd = 0;
    for (const item of filteredSdr) {
      if (item.status === "LOST") continue;
      if (item.currency === "USD") usd += Number(item.estimated_value);
      else pen += Number(item.estimated_value);
    }
    return { pen, usd };
  }, [filteredSdr]);

  function openCreate() {
    setEditingItem(null);
    setAgent("SARA_REDESIGN_PE");
    setBusiness("");
    setCity("Trujillo");
    setCountry("Perú");
    setWeb("");
    setPain("");
    setValue("500");
    setCurrency("PEN");
    setModalOpen(true);
  }

  function openEdit(item: SdrPipelineItem) {
    setEditingItem(item);
    setAgent(item.sdr_agent);
    setBusiness(item.business_name);
    setCity(item.city || "");
    setCountry(item.country || "Perú");
    setWeb(item.current_website || "");
    setPain(item.detected_pain || "");
    setValue(String(item.estimated_value || 0));
    setCurrency(item.currency || "PEN");
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    const cleanBusiness = business.trim();
    if (!cleanBusiness) {
      notify("error", "Ingresa el nombre del negocio.");
      return;
    }

    // Alerta anti-colisión básica al crear
    if (
      !editingItem &&
      sdrItems.some(
        (it) => it.business_name.toLowerCase() === cleanBusiness.toLowerCase()
      )
    ) {
      notify(
        "error",
        `El negocio "${cleanBusiness}" ya está registrado en el pipeline SDR.`
      );
      return;
    }

    setSaving(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const payload = {
        sdr_agent: agent,
        business_name: cleanBusiness,
        city: city.trim() || null,
        country: country.trim() || "Perú",
        current_website: web.trim() || null,
        detected_pain: pain.trim() || null,
        estimated_value: Math.max(0, Number(value) || 0),
        currency,
      };

      if (editingItem) {
        const { error } = await supabase
          .from("sdr_pipeline")
          .update(payload)
          .eq("id", editingItem.id);
        if (error) throw error;
        notify("success", `Cuenta "${cleanBusiness}" actualizada.`);
      } else {
        const { error } = await supabase
          .from("sdr_pipeline")
          .insert({ ...payload, status: "NEW" });
        if (error) throw error;
        notify("success", `Cuenta "${cleanBusiness}" registrada.`);
      }

      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      notify(
        "error",
        err instanceof Error ? err.message : "No se pudo guardar la cuenta SDR."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateStatus(id: string, status: LeadStatus) {
    setBusyId(id);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase
        .from("sdr_pipeline")
        .update({ status })
        .eq("id", id);
      if (error) throw error;
      notify("success", `Estado SDR actualizado a ${LEAD_STATUS_LABELS[status]}.`);
      await onRefresh();
    } catch (err) {
      notify(
        "error",
        err instanceof Error ? err.message : "No se pudo actualizar estado."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase
        .from("sdr_pipeline")
        .delete()
        .eq("id", deleteTarget.id);
      if (error) throw error;
      notify("success", `Cuenta "${deleteTarget.business_name}" eliminada.`);
      setDeleteTarget(null);
      await onRefresh();
    } catch (err) {
      notify(
        "error",
        err instanceof Error ? err.message : "No se pudo eliminar."
      );
    } finally {
      setDeleting(false);
    }
  }

  function safeWebsiteHref(url: string | null): string | null {
    if (!url) return null;
    const trimmed = url.trim();
    if (!trimmed) return null;
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-white">Pipeline SDR</h1>
          <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
            Valor en pipeline:{" "}
            <strong className="text-emerald-400">
              {formatMoney(pipelineTotals.pen, "PEN")}
            </strong>
            {pipelineTotals.usd > 0 && (
              <>
                {" "}
                ·{" "}
                <strong className="text-sky-300">
                  {formatMoney(pipelineTotals.usd, "USD")}
                </strong>
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2.5 rounded-xl text-xs font-bold text-white btn-linear-primary inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Nueva cuenta SDR
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(
          ["ALL", "SARA_REDESIGN_PE", "SILVIA_NEW_PE", "SOL_LATAM", "DIRECT"] as const
        ).map((ag) => (
          <button
            key={ag}
            type="button"
            aria-pressed={sdrFilter === ag}
            onClick={() => setSdrFilter(ag)}
            className={`px-3 py-1 rounded-full text-xs font-semibold border ${
              sdrFilter === ag
                ? "bg-indigo-500/20 text-indigo-200 border-indigo-400/40"
                : "bg-white/[0.04] text-slate-300 border-white/[0.1]"
            }`}
          >
            {ag === "ALL" ? `Todas (${sdrItems.length})` : SDR_LABELS[ag]}
          </button>
        ))}
      </div>

      {filteredSdr.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#0e131f] border border-white/[0.08] text-center space-y-2">
          <Target className="w-8 h-8 text-indigo-400 mx-auto" />
          <p className="text-sm font-bold text-white">
            Sin cuentas registradas en este filtro
          </p>
          <p className="text-xs text-slate-400">
            Presiona &ldquo;Nueva cuenta SDR&rdquo; para cargar prospectos.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredSdr.map((item) => {
            const siteHref = safeWebsiteHref(item.current_website);
            return (
              <div
                key={item.id}
                className="p-4 rounded-2xl bg-[#0e131f] border border-white/[0.08] flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-mono bg-indigo-500/15 text-indigo-200 border border-indigo-400/25 px-2 py-0.5 rounded">
                      {SDR_LABELS[item.sdr_agent]}
                    </span>
                    <p className="font-bold text-sm text-white">
                      {item.business_name}
                    </p>
                    {siteHref && (
                      <a
                        href={siteHref}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-sky-300 hover:underline"
                      >
                        Web
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    {item.city ? `${item.city}, ` : ""}
                    {item.country} ·{" "}
                    {item.detected_pain || "Sin dolor registrado"}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-xs font-bold text-emerald-400 mr-1 tabular-nums">
                    {formatMoney(item.estimated_value, item.currency)}
                  </span>
                  <select
                    aria-label={`Estado SDR de ${item.business_name}`}
                    disabled={busyId === item.id}
                    value={item.status}
                    onChange={(e) =>
                      handleUpdateStatus(item.id, e.target.value as LeadStatus)
                    }
                    className="rounded-lg bg-[#090d16] border border-white/[0.14] px-2.5 py-1.5 text-xs"
                  >
                    {(Object.keys(LEAD_STATUS_LABELS) as LeadStatus[]).map(
                      (st) => (
                        <option key={st} value={st}>
                          {LEAD_STATUS_LABELS[st]}
                        </option>
                      )
                    )}
                  </select>
                  <button
                    type="button"
                    aria-label={`Editar ${item.business_name}`}
                    onClick={() => openEdit(item)}
                    className="p-1.5 rounded-lg bg-white/[0.06] text-slate-200 hover:bg-white/[0.12]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Eliminar ${item.business_name}`}
                    onClick={() => setDeleteTarget(item)}
                    className="p-1.5 rounded-lg bg-rose-950/40 text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AdminModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        busy={saving}
        title={editingItem ? "Editar Cuenta SDR" : "Nueva Cuenta SDR"}
        subtitle="Asigna el prospecto a Sara, Silvia o Sol (anti-colisión)."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="sdr-agent"
                className="block text-xs text-slate-300 mb-1"
              >
                SDR responsable
              </label>
              <select
                id="sdr-agent"
                value={agent}
                onChange={(e) => setAgent(e.target.value as SdrAgent)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              >
                {(Object.keys(SDR_LABELS) as SdrAgent[]).map((ag) => (
                  <option key={ag} value={ag}>
                    {SDR_LABELS[ag]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="sdr-business"
                className="block text-xs text-slate-300 mb-1"
              >
                Negocio *
              </label>
              <input
                id="sdr-business"
                type="text"
                required
                value={business}
                onChange={(e) => setBusiness(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="sdr-city"
                className="block text-xs text-slate-300 mb-1"
              >
                Ciudad
              </label>
              <input
                id="sdr-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="sdr-country"
                className="block text-xs text-slate-300 mb-1"
              >
                País
              </label>
              <input
                id="sdr-country"
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="sdr-web"
                className="block text-xs text-slate-300 mb-1"
              >
                Web actual
              </label>
              <input
                id="sdr-web"
                type="text"
                placeholder="https://..."
                value={web}
                onChange={(e) => setWeb(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="sdr-value"
                className="block text-xs text-slate-300 mb-1"
              >
                Valor estimado
              </label>
              <div className="flex gap-1.5">
                <input
                  id="sdr-value"
                  type="number"
                  min="0"
                  step="0.01"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
                />
                <select
                  aria-label="Moneda SDR"
                  value={currency}
                  onChange={(e) =>
                    setCurrency(e.target.value as "PEN" | "USD")
                  }
                  className="rounded-xl bg-[#090d16] border border-white/[0.14] px-2 py-2.5 text-base sm:text-xs"
                >
                  <option value="PEN">PEN</option>
                  <option value="USD">USD</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="sdr-pain"
              className="block text-xs text-slate-300 mb-1"
            >
              Dolor detectado
            </label>
            <textarea
              id="sdr-pain"
              rows={2}
              value={pain}
              onChange={(e) => setPain(e.target.value)}
              className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2 text-base sm:text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              disabled={saving}
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs bg-white/[0.06] text-slate-200"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white btn-linear-primary disabled:opacity-50"
            >
              {saving ? "Guardando..." : "Guardar cuenta"}
            </button>
          </div>
        </form>
      </AdminModal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        busy={deleting}
        title={`Eliminar "${deleteTarget?.business_name || ""}"`}
        description="Se eliminará esta cuenta del pipeline SDR."
        confirmLabel="Sí, eliminar"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

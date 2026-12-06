"use client";

import { useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  Edit3,
  MessageCircle,
  Inbox,
  Search,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import AdminModal from "@/components/admin/AdminModal";
import ConfirmModal from "@/components/admin/ConfirmModal";
import {
  buildWhatsAppUrl,
  formatDateTimePeru,
  formatMoney,
  LEAD_STATUS_LABELS,
} from "@/lib/format";
import type { Lead, LeadStatus, Product } from "@/types/database";

interface Props {
  leads: Lead[];
  products: Product[];
  onRefresh: () => Promise<void>;
  notify: (type: "success" | "error", text: string) => void;
}

export default function LeadsTab({
  leads,
  products,
  onRefresh,
  notify,
}: Props) {
  const [statusFilter, setStatusFilter] = useState<LeadStatus | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [fullName, setFullName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Trujillo");
  const [channel, setChannel] = useState("WHATSAPP");
  const [productInterest, setProductInterest] = useState("");
  const [estimatedValue, setEstimatedValue] = useState("0");
  const [currency, setCurrency] = useState<"PEN" | "USD">("PEN");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((l) => {
      if (statusFilter !== "ALL" && l.status !== statusFilter) return false;
      if (!q) return true;
      return (
        l.full_name.toLowerCase().includes(q) ||
        (l.business_name || "").toLowerCase().includes(q) ||
        (l.phone || "").toLowerCase().includes(q) ||
        (l.product_interest || "").toLowerCase().includes(q)
      );
    });
  }, [leads, statusFilter, searchQuery]);

  function openCreate() {
    setEditingLead(null);
    setFullName("");
    setBusinessName("");
    setPhone("");
    setCity("Trujillo");
    setChannel("WHATSAPP");
    setProductInterest("");
    setEstimatedValue("0");
    setCurrency("PEN");
    setNotes("");
    setModalOpen(true);
  }

  function openEdit(l: Lead) {
    setEditingLead(l);
    setFullName(l.full_name);
    setBusinessName(l.business_name || "");
    setPhone(l.phone || "");
    setCity(l.city || "Trujillo");
    setChannel(l.source_channel || "WHATSAPP");
    setProductInterest(l.product_interest || "");
    setEstimatedValue(String(l.estimated_value || 0));
    setCurrency(l.currency || "PEN");
    setNotes(l.notes || "");
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    const cleanName = fullName.trim();
    if (!cleanName) {
      notify("error", "Ingresa el nombre del contacto.");
      return;
    }

    setSaving(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const payload = {
        full_name: cleanName,
        business_name: businessName.trim() || null,
        phone: phone.trim() || null,
        city: city.trim() || "Trujillo",
        source_channel: channel,
        product_interest: productInterest || null,
        estimated_value: Math.max(0, Number(estimatedValue) || 0),
        currency,
        notes: notes.trim() || null,
      };

      if (editingLead) {
        const { error } = await supabase
          .from("leads")
          .update(payload)
          .eq("id", editingLead.id);
        if (error) throw error;
        notify("success", `Lead "${cleanName}" actualizado.`);
      } else {
        const { error } = await supabase
          .from("leads")
          .insert({ ...payload, status: "NEW" });
        if (error) throw error;
        notify("success", `Lead "${cleanName}" registrado.`);
      }

      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      notify(
        "error",
        err instanceof Error ? err.message : "No se pudo guardar el lead."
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
        .from("leads")
        .update({ status })
        .eq("id", id);
      if (error) throw error;
      notify("success", `Estado actualizado a ${LEAD_STATUS_LABELS[status]}.`);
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
        .from("leads")
        .delete()
        .eq("id", deleteTarget.id);
      if (error) throw error;
      notify("success", `Lead "${deleteTarget.full_name}" eliminado.`);
      setDeleteTarget(null);
      await onRefresh();
    } catch (err) {
      notify(
        "error",
        err instanceof Error ? err.message : "No se pudo eliminar el lead."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-white">Leads (CRM)</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Consultas recibidas desde la web, WhatsApp, Instagram o visitas.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2.5 rounded-xl text-xs font-bold text-white btn-linear-primary inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Nuevo lead
        </button>
      </div>

      {/* Búsqueda + Filtros por estado */}
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            aria-label="Buscar leads"
            placeholder="Buscar por nombre, negocio o teléfono..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl bg-[#0e131f] border border-white/[0.12] pl-9 pr-3 py-2 text-base sm:text-xs text-white"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["ALL", "NEW", "CONTACTED", "PROPOSAL_SENT", "WON", "LOST"] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                aria-pressed={statusFilter === st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                  statusFilter === st
                    ? "bg-indigo-500/20 text-indigo-200 border-indigo-400/40"
                    : "bg-white/[0.04] text-slate-300 border-white/[0.1]"
                }`}
              >
                {st === "ALL" ? `Todos (${leads.length})` : LEAD_STATUS_LABELS[st]}
              </button>
            )
          )}
        </div>
      </div>

      {filteredLeads.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#0e131f] border border-white/[0.08] text-center space-y-2">
          <Inbox className="w-8 h-8 text-indigo-400 mx-auto" />
          <p className="text-sm font-bold text-white">
            No hay leads en este filtro
          </p>
          <p className="text-xs text-slate-400">
            Presiona &ldquo;Nuevo lead&rdquo; para registrar un prospecto
            manualmente.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredLeads.map((l) => {
            const waUrl = buildWhatsAppUrl(
              l.phone,
              `Hola ${l.full_name}, te escribo de A&B Studio sobre tu consulta.`,
              false
            );

            return (
              <div
                key={l.id}
                className="p-4 rounded-2xl bg-[#0e131f] border border-white/[0.08] flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-sm text-white">
                      {l.full_name}
                      {l.business_name ? ` — ${l.business_name}` : ""}
                    </p>
                    <span className="text-[10px] font-mono bg-white/[0.06] text-slate-300 px-2 py-0.5 rounded">
                      {l.source_channel || "WEB"}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {formatDateTimePeru(l.created_at)}
                    </span>
                    {Number(l.estimated_value) > 0 && (
                      <span className="text-[11px] font-mono font-bold text-emerald-400 tabular-nums">
                        {formatMoney(l.estimated_value, l.currency)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {l.phone || "Sin teléfono"} · {l.city || "Trujillo"} ·
                    Interés: {l.product_interest || "General"}
                  </p>
                  {l.notes && (
                    <p className="text-xs text-slate-300 mt-1">{l.notes}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Escribir a ${l.full_name} por WhatsApp`}
                      className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                  )}
                  <select
                    aria-label={`Estado del lead ${l.full_name}`}
                    disabled={busyId === l.id}
                    value={l.status}
                    onChange={(e) =>
                      handleUpdateStatus(l.id, e.target.value as LeadStatus)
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
                    aria-label={`Editar lead ${l.full_name}`}
                    onClick={() => openEdit(l)}
                    className="p-1.5 rounded-lg bg-white/[0.06] text-slate-200 hover:bg-white/[0.12]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Eliminar lead ${l.full_name}`}
                    onClick={() => setDeleteTarget(l)}
                    className="p-1.5 rounded-lg bg-rose-950/40 text-rose-400 hover:bg-rose-900/50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL CREAR / EDITAR LEAD */}
      <AdminModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        busy={saving}
        title={editingLead ? "Editar Lead" : "Nuevo Lead"}
        subtitle="Registra prospectos de WhatsApp, Instagram, web o visitas."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="lead-name"
                className="block text-xs text-slate-300 mb-1"
              >
                Nombre contacto *
              </label>
              <input
                id="lead-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="lead-business"
                className="block text-xs text-slate-300 mb-1"
              >
                Negocio
              </label>
              <input
                id="lead-business"
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="lead-phone"
                className="block text-xs text-slate-300 mb-1"
              >
                WhatsApp (con código país si es Latam)
              </label>
              <input
                id="lead-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="lead-city"
                className="block text-xs text-slate-300 mb-1"
              >
                Ciudad
              </label>
              <input
                id="lead-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="lead-channel"
                className="block text-xs text-slate-300 mb-1"
              >
                Canal
              </label>
              <select
                id="lead-channel"
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              >
                <option value="WHATSAPP">WhatsApp</option>
                <option value="INSTAGRAM">Instagram</option>
                <option value="WEB">Web</option>
                <option value="VISITA">Visita en campo</option>
                <option value="REFERIDO">Referido</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="lead-product"
                className="block text-xs text-slate-300 mb-1"
              >
                Producto
              </label>
              <select
                id="lead-product"
                value={productInterest}
                onChange={(e) => setProductInterest(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              >
                <option value="">General</option>
                {products.map((p) => (
                  <option key={p.id} value={p.code}>
                    {p.name}
                  </option>
                ))}
                <option value="web_medida">Web / Sistema a medida</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="lead-value"
                className="block text-xs text-slate-300 mb-1"
              >
                Valor estimado
              </label>
              <div className="flex gap-1.5">
                <input
                  id="lead-value"
                  type="number"
                  min="0"
                  step="0.01"
                  value={estimatedValue}
                  onChange={(e) => setEstimatedValue(e.target.value)}
                  className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
                />
                <select
                  aria-label="Moneda del lead"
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
              htmlFor="lead-notes"
              className="block text-xs text-slate-300 mb-1"
            >
              Notas / dolor detectado
            </label>
            <textarea
              id="lead-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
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
              {saving ? "Guardando..." : "Guardar lead"}
            </button>
          </div>
        </form>
      </AdminModal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        busy={deleting}
        title={`Eliminar lead "${deleteTarget?.full_name || ""}"`}
        description="Esta acción eliminará el contacto permanentemente del CRM."
        confirmLabel="Sí, eliminar"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

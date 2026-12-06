"use client";

import { useState } from "react";
import {
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  CreditCard,
  Power,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import AdminModal from "@/components/admin/AdminModal";
import ConfirmModal from "@/components/admin/ConfirmModal";
import { BILLING_CYCLE_LABELS, formatMoney, sanitizeSlug } from "@/lib/format";
import type { BillingCycle, Plan, Product } from "@/types/database";

interface Props {
  products: Product[];
  plans: Plan[];
  onRefresh: () => Promise<void>;
  notify: (type: "success" | "error", text: string) => void;
}

export default function PlansTab({
  products,
  plans,
  onRefresh,
  notify,
}: Props) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Plan | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [filterProductId, setFilterProductId] = useState<string>("ALL");

  const [productId, setProductId] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("99");
  const [currency, setCurrency] = useState<"PEN" | "USD">("PEN");
  const [cycle, setCycle] = useState<BillingCycle>("MONTHLY");
  const [featuresText, setFeaturesText] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Evita filtro huérfano si se borró el producto seleccionado (derivado sin useEffect)
  const effectiveFilterProductId =
    filterProductId === "ALL" || products.some((p) => p.id === filterProductId)
      ? filterProductId
      : "ALL";

  const visiblePlans =
    effectiveFilterProductId === "ALL"
      ? plans
      : plans.filter((pl) => pl.product_id === effectiveFilterProductId);

  function openCreate() {
    setEditingPlan(null);
    setProductId(products[0]?.id || "");
    setCode("");
    setName("");
    setPrice("99");
    setCurrency("PEN");
    setCycle("MONTHLY");
    setFeaturesText("");
    setIsFeatured(false);
    setModalOpen(true);
  }

  function openEdit(pl: Plan) {
    setEditingPlan(pl);
    setProductId(pl.product_id);
    setCode(pl.code);
    setName(pl.name);
    setPrice(String(pl.price));
    setCurrency(pl.currency);
    setCycle(pl.billing_cycle);
    setFeaturesText((pl.features || []).join("\n"));
    setIsFeatured(pl.is_featured);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    const cleanCode = sanitizeSlug(code).toUpperCase().replace(/-/g, "_");
    const cleanName = name.trim();
    if (!productId || !cleanName || !cleanCode) {
      notify("error", "Completa producto, código y nombre del plan.");
      return;
    }

    const duplicate = plans.some(
      (pl) =>
        pl.product_id === productId &&
        pl.code.toUpperCase() === cleanCode &&
        pl.id !== editingPlan?.id
    );
    if (duplicate) {
      notify("error", `Ya existe el plan "${cleanCode}" en este producto.`);
      return;
    }

    setSaving(true);
    try {
      const features = featuresText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      const supabase = getSupabaseBrowserClient();

      if (editingPlan) {
        const { error } = await supabase
          .from("plans")
          .update({
            product_id: productId,
            code: cleanCode,
            name: cleanName,
            price: Number(price) || 0,
            currency,
            billing_cycle: cycle,
            features,
            is_featured: isFeatured,
          })
          .eq("id", editingPlan.id);

        if (error) throw error;
        notify("success", `Plan "${cleanName}" actualizado.`);
      } else {
        const nextOrder =
          plans.reduce((max, pl) => Math.max(max, pl.sort_order || 0), 0) + 1;
        const { error } = await supabase.from("plans").insert({
          product_id: productId,
          code: cleanCode,
          name: cleanName,
          price: Number(price) || 0,
          currency,
          billing_cycle: cycle,
          features,
          is_featured: isFeatured,
          is_active: true,
          sort_order: nextOrder,
        });

        if (error) throw error;
        notify("success", `Plan "${cleanName}" creado.`);
      }

      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      notify(
        "error",
        err instanceof Error ? err.message : "No se pudo guardar el plan."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(pl: Plan) {
    setBusyId(pl.id);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase
        .from("plans")
        .update({ is_active: !pl.is_active })
        .eq("id", pl.id);
      if (error) throw error;
      notify(
        "success",
        !pl.is_active ? `Plan "${pl.name}" activado.` : `Plan "${pl.name}" desactivado.`
      );
      await onRefresh();
    } catch (err) {
      notify(
        "error",
        err instanceof Error ? err.message : "No se pudo actualizar el estado."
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
        .from("plans")
        .delete()
        .eq("id", deleteTarget.id);
      if (error) throw error;
      notify("success", `Plan "${deleteTarget.name}" eliminado.`);
      setDeleteTarget(null);
      await onRefresh();
    } catch (err) {
      notify(
        "error",
        err instanceof Error
          ? err.message
          : "No se pudo eliminar el plan (puede estar vinculado a una suscripción)."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-white">
            Planes Comerciales
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Gestiona precios en Soles/USD, beneficios y visibilidad sin borrar.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={products.length === 0}
          className="px-4 py-2.5 rounded-xl text-xs font-bold text-white btn-linear-primary disabled:opacity-40 inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Nuevo plan
        </button>
      </div>

      {products.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            aria-pressed={effectiveFilterProductId === "ALL"}
            onClick={() => setFilterProductId("ALL")}
            className={`px-3 py-1 rounded-full text-xs font-semibold border ${
              effectiveFilterProductId === "ALL"
                ? "bg-indigo-500/20 text-indigo-200 border-indigo-400/40"
                : "bg-white/[0.04] text-slate-300 border-white/[0.1]"
            }`}
          >
            Todos ({plans.length})
          </button>
          {products.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={effectiveFilterProductId === p.id}
              onClick={() => setFilterProductId(p.id)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                effectiveFilterProductId === p.id
                  ? "bg-indigo-500/20 text-indigo-200 border-indigo-400/40"
                  : "bg-white/[0.04] text-slate-300 border-white/[0.1]"
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}

      {visiblePlans.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#0e131f] border border-white/[0.08] text-center space-y-2">
          <CreditCard className="w-8 h-8 text-indigo-400 mx-auto" />
          <p className="text-sm font-bold text-white">
            No hay planes en esta vista
          </p>
          <p className="text-xs text-slate-400">
            {products.length === 0
              ? "Primero registra un producto en la pestaña Productos."
              : "Presiona 'Nuevo plan' para agregar tus precios."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visiblePlans.map((pl) => {
            const prod = products.find((p) => p.id === pl.product_id);
            return (
              <div
                key={pl.id}
                className={`p-5 rounded-2xl border flex flex-col justify-between gap-4 ${
                  !pl.is_active
                    ? "bg-[#0b101b] border-white/[0.06] opacity-65"
                    : pl.is_featured
                    ? "bg-[#11192e] border-indigo-400/45"
                    : "bg-[#0e131f] border-white/[0.08]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-indigo-300">
                    <span>{prod?.name || pl.code}</span>
                    {pl.is_featured && (
                      <span className="text-amber-300">★ DESTACADO</span>
                    )}
                  </div>
                  <h3 className="font-bold text-base text-white mt-1">
                    {pl.name}
                  </h3>
                  <p className="font-mono text-2xl font-black text-white mt-2 tabular-nums">
                    {formatMoney(pl.price, pl.currency)}{" "}
                    <span className="text-xs font-normal text-slate-300">
                      / {BILLING_CYCLE_LABELS[pl.billing_cycle]}
                    </span>
                  </p>
                  {(pl.features || []).length > 0 && (
                    <ul className="mt-3 space-y-1.5 text-xs text-slate-300">
                      {pl.features.map((f, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={busyId === pl.id}
                    onClick={() => handleToggleActive(pl)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border disabled:opacity-50 ${
                      pl.is_active
                        ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                        : "bg-white/[0.05] text-slate-300 border-white/[0.1]"
                    }`}
                  >
                    <Power className="w-3 h-3" />
                    {pl.is_active ? "Activo" : "Inactivo"}
                  </button>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(pl)}
                      className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-semibold text-slate-200 inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Editar
                    </button>
                    <button
                      type="button"
                      aria-label={`Eliminar plan ${pl.name}`}
                      onClick={() => setDeleteTarget(pl)}
                      className="p-1.5 rounded-lg bg-rose-950/40 text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL CREAR / EDITAR PLAN */}
      <AdminModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        busy={saving}
        title={editingPlan ? `Editar ${editingPlan.name}` : "Nuevo Plan"}
        subtitle="Define el precio, ciclo de cobro y beneficios incluidos."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="plan-product"
                className="block text-xs text-slate-300 mb-1"
              >
                Producto *
              </label>
              <select
                id="plan-product"
                required
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              >
                <option value="">Selecciona producto</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="plan-code"
                className="block text-xs text-slate-300 mb-1"
              >
                Código *
              </label>
              <input
                id="plan-code"
                type="text"
                required
                placeholder="BASE, PRO, PILOTO"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="plan-name"
                className="block text-xs text-slate-300 mb-1"
              >
                Nombre del plan *
              </label>
              <input
                id="plan-name"
                type="text"
                required
                placeholder="Plan Base"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="plan-price"
                className="block text-xs text-slate-300 mb-1"
              >
                Precio *
              </label>
              <div className="flex gap-1.5">
                <input
                  id="plan-price"
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
                />
                <select
                  aria-label="Moneda del plan"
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
            <div>
              <label
                htmlFor="plan-cycle"
                className="block text-xs text-slate-300 mb-1"
              >
                Ciclo
              </label>
              <select
                id="plan-cycle"
                value={cycle}
                onChange={(e) => setCycle(e.target.value as BillingCycle)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              >
                <option value="MONTHLY">Mensual</option>
                <option value="ANNUAL">Anual</option>
                <option value="ONE_TIME">Pago único</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="plan-features"
              className="block text-xs text-slate-300 mb-1"
            >
              Beneficios (uno por línea)
            </label>
            <textarea
              id="plan-features"
              rows={4}
              placeholder={"Link público 24/7\nValidación Yape/Plin\nCierre de caja diario"}
              value={featuresText}
              onChange={(e) => setFeaturesText(e.target.value)}
              className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2 text-base sm:text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
            <label className="inline-flex items-center gap-2 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              Marcar como recomendado
            </label>
            <div className="flex gap-2">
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
                {saving ? "Guardando..." : "Guardar plan"}
              </button>
            </div>
          </div>
        </form>
      </AdminModal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        busy={deleting}
        title={`Eliminar "${deleteTarget?.name || ""}"`}
        description="Si prefieres conservar el historial de precios, puedes simplemente desactivarlo."
        confirmLabel="Sí, eliminar"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { Plus, Power, Receipt, Building2, Edit3 } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import AdminModal from "@/components/admin/AdminModal";
import {
  formatDateTimePeru,
  formatMoney,
  formatShortDate,
  isoToLocalDateInput,
  sanitizeSlug,
  SUBSCRIPTION_STATUS_LABELS,
  toLocalDateInputValue,
} from "@/lib/format";
import type {
  BillingPayment,
  Product,
  Subscription,
  SubscriptionStatus,
  Tenant,
} from "@/types/database";

interface Props {
  products: Product[];
  tenants: Tenant[];
  subscriptions: Subscription[];
  payments: BillingPayment[];
  currentUserId: string | null;
  isSuperAdmin: boolean;
  onRefresh: () => Promise<void>;
  notify: (type: "success" | "error", text: string) => void;
}

export default function TenantsBillingTab({
  products,
  tenants,
  subscriptions,
  payments,
  currentUserId,
  isSuperAdmin,
  onRefresh,
  notify,
}: Props) {
  const [tenantModalOpen, setTenantModalOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);

  const [tProduct, setTProduct] = useState("");
  const [tName, setTName] = useState("");
  const [tSlug, setTSlug] = useState("");
  const [tCity, setTCity] = useState("Trujillo");
  const [tPhone, setTPhone] = useState("");
  const [tAmount, setTAmount] = useState("99");
  const [tCurrency, setTCurrency] = useState<"PEN" | "USD">("PEN");
  const [tPeriodEnd, setTPeriodEnd] = useState("");
  const [savingTenant, setSavingTenant] = useState(false);

  const [paySub, setPaySub] = useState<Subscription | null>(null);
  const [payTenant, setPayTenant] = useState<Tenant | null>(null);
  const [payAmount, setPayAmount] = useState("99");
  const [payCurrency, setPayCurrency] = useState<"PEN" | "USD">("PEN");
  const [payMethod, setPayMethod] = useState<
    "YAPE" | "PLIN" | "TRANSFERENCIA" | "EFECTIVO"
  >("YAPE");
  const [payOpCode, setPayOpCode] = useState("");
  const [savingPay, setSavingPay] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  function openCreateTenant() {
    setEditingTenant(null);
    setEditingSub(null);
    setTProduct(products[0]?.code || "");
    setTName("");
    setTSlug("");
    setTCity("Trujillo");
    setTPhone("");
    setTAmount("99");
    setTCurrency("PEN");
    // Por defecto +15 días (piloto) en fecha local sin corrimiento UTC
    const dt = new Date();
    dt.setDate(dt.getDate() + 15);
    setTPeriodEnd(toLocalDateInputValue(dt));
    setTenantModalOpen(true);
  }

  function openEditTenant(t: Tenant, sub: Subscription | undefined) {
    setEditingTenant(t);
    setEditingSub(sub || null);
    setTProduct(t.product_code);
    setTName(t.business_name);
    setTSlug(t.slug);
    setTCity(t.city || "Trujillo");
    setTPhone(t.phone || "");
    setTAmount(String(sub?.monthly_amount ?? 0));
    setTCurrency(sub?.currency || "PEN");
    setTPeriodEnd(isoToLocalDateInput(sub?.current_period_end));
    setTenantModalOpen(true);
  }

  function openPaymentModal(t: Tenant, sub: Subscription) {
    setPayTenant(t);
    setPaySub(sub);
    setPayAmount(String(sub.monthly_amount || 99));
    setPayCurrency(sub.currency || "PEN");
    setPayMethod("YAPE");
    setPayOpCode("");
  }

  function closePaymentModal() {
    if (savingPay) return;
    setPaySub(null);
    setPayTenant(null);
    setPayOpCode("");
  }

  async function handleSubmitTenant(e: React.FormEvent) {
    e.preventDefault();
    if (savingTenant) return;
    const cleanName = tName.trim();
    const cleanSlug = sanitizeSlug(tSlug);
    if (!tProduct || !cleanName || !cleanSlug) {
      notify("error", "Completa producto, nombre del negocio y slug válido.");
      return;
    }

    if (
      tenants.some(
        (t) =>
          t.product_code === tProduct &&
          t.slug === cleanSlug &&
          t.id !== editingTenant?.id
      )
    ) {
      notify(
        "error",
        `Ya existe el slug "/${cleanSlug}" en el producto ${tProduct}.`
      );
      return;
    }

    setSavingTenant(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const endIso = tPeriodEnd
        ? new Date(`${tPeriodEnd}T23:59:59-05:00`).toISOString()
        : null;

      if (editingTenant) {
        const { error: tenErr } = await supabase
          .from("tenants")
          .update({
            business_name: cleanName,
            slug: cleanSlug,
            city: tCity.trim() || "Trujillo",
            phone: tPhone.trim() || null,
          })
          .eq("id", editingTenant.id);
        if (tenErr) throw tenErr;

        if (editingSub) {
          const { error: subErr } = await supabase
            .from("subscriptions")
            .update({
              monthly_amount: Number(tAmount) || 0,
              currency: tCurrency,
              current_period_end: endIso,
            })
            .eq("id", editingSub.id);
          if (subErr) throw subErr;
        }
        notify("success", `Cliente "${cleanName}" actualizado.`);
      } else {
        const { data: createdTenant, error: tenErr } = await supabase
          .from("tenants")
          .insert({
            product_code: tProduct,
            business_name: cleanName,
            slug: cleanSlug,
            city: tCity.trim() || "Trujillo",
            phone: tPhone.trim() || null,
            is_active: true,
          })
          .select("*")
          .single();

        if (tenErr || !createdTenant) {
          throw tenErr || new Error("No se pudo crear el cliente.");
        }

        const isPaid = Number(tAmount) > 0;
        const { error: subErr } = await supabase.from("subscriptions").insert({
          tenant_id: createdTenant.id,
          product_code: tProduct,
          status: isPaid ? "ACTIVE" : "TRIAL",
          monthly_amount: Number(tAmount) || 0,
          currency: tCurrency,
          trial_ends_at: !isPaid ? endIso : null,
          current_period_end: endIso,
        });

        if (subErr) {
          // Intentar rollback si falló la suscripción
          const { error: rollbackErr } = await supabase
            .from("tenants")
            .delete()
            .eq("id", createdTenant.id);
          if (rollbackErr) {
            throw new Error(
              `Se creó el cliente pero falló la suscripción (${subErr.message}). Revisa el registro manualmente.`
            );
          }
          throw subErr;
        }
        notify("success", `Cliente "${cleanName}" registrado.`);
      }

      setTenantModalOpen(false);
      await onRefresh();
    } catch (err) {
      notify(
        "error",
        err instanceof Error ? err.message : "No se pudo guardar el cliente."
      );
    } finally {
      setSavingTenant(false);
    }
  }

  async function handleToggleTenantActive(t: Tenant) {
    setBusyId(t.id);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase
        .from("tenants")
        .update({ is_active: !t.is_active })
        .eq("id", t.id);
      if (error) throw error;
      notify(
        "success",
        !t.is_active
          ? `"${t.business_name}" reactivado.`
          : `"${t.business_name}" suspendido.`
      );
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

  async function handleUpdateSubStatus(
    subId: string,
    status: SubscriptionStatus
  ) {
    setBusyId(subId);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase
        .from("subscriptions")
        .update({ status })
        .eq("id", subId);
      if (error) throw error;
      notify("success", `Suscripción actualizada a ${SUBSCRIPTION_STATUS_LABELS[status]}.`);
      await onRefresh();
    } catch (err) {
      notify(
        "error",
        err instanceof Error ? err.message : "No se pudo cambiar suscripción."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!paySub || !payTenant || savingPay) return;

    const amountNum = Number(payAmount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      notify("error", "Ingresa un monto mayor a 0.");
      return;
    }

    setSavingPay(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.from("billing_payments").insert({
        subscription_id: paySub.id,
        tenant_id: payTenant.id,
        amount: amountNum,
        currency: payCurrency,
        payment_method: payMethod,
        operation_code: payOpCode.trim() || null,
        recorded_by: currentUserId,
      });

      if (error) throw error;

      // Activa la suscripción y extiende +30 días automáticamente
      const baseDate =
        paySub.current_period_end &&
        new Date(paySub.current_period_end).getTime() > Date.now()
          ? new Date(paySub.current_period_end)
          : new Date();
      baseDate.setDate(baseDate.getDate() + 30);

      const { error: subUpdateErr } = await supabase
        .from("subscriptions")
        .update({
          status: "ACTIVE",
          current_period_end: baseDate.toISOString(),
        })
        .eq("id", paySub.id);

      if (subUpdateErr) {
        notify(
          "error",
          `El cobro se guardó, pero falló la renovación automática (${subUpdateErr.message}). Actualiza el estado manualmente.`
        );
        await onRefresh();
        return;
      }

      notify(
        "success",
        `Cobro de ${formatMoney(amountNum, payCurrency)} registrado (+30 días).`
      );
      setPaySub(null);
      setPayTenant(null);
      setPayOpCode("");
      await onRefresh();
    } catch (err) {
      notify(
        "error",
        err instanceof Error ? err.message : "No se pudo registrar el cobro."
      );
    } finally {
      setSavingPay(false);
    }
  }

  const collectedTotals = useMemo(() => {
    let pen = 0;
    let usd = 0;
    for (const p of payments) {
      if (p.currency === "USD") usd += Number(p.amount);
      else pen += Number(p.amount);
    }
    return { pen, usd };
  }, [payments]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-white">
            Clientes (Tenants) &amp; Cobros
          </h1>
          {isSuperAdmin && (
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              Cobrado histórico:{" "}
              <strong className="text-emerald-400">
                {formatMoney(collectedTotals.pen, "PEN")}
              </strong>
              {collectedTotals.usd > 0 && (
                <>
                  {" "}
                  ·{" "}
                  <strong className="text-sky-300">
                    {formatMoney(collectedTotals.usd, "USD")}
                  </strong>
                </>
              )}
            </p>
          )}
        </div>
        <button
          type="button"
          disabled={products.length === 0}
          onClick={openCreateTenant}
          className="px-4 py-2.5 rounded-xl text-xs font-bold text-white btn-linear-primary disabled:opacity-40 inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Nuevo cliente
        </button>
      </div>

      {tenants.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#0e131f] border border-white/[0.08] text-center space-y-2">
          <Building2 className="w-8 h-8 text-indigo-400 mx-auto" />
          <p className="text-sm font-bold text-white">
            Aún no hay clientes registrados
          </p>
          <p className="text-xs text-slate-400">
            Registra negocios piloto o de pago para medir tu MRR real.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {tenants.map((t) => {
            const sub = subscriptions.find((s) => s.tenant_id === t.id);
            return (
              <div
                key={t.id}
                className="p-4 rounded-2xl bg-[#0e131f] border border-white/[0.08] flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        t.is_active ? "bg-emerald-400" : "bg-rose-500"
                      }`}
                    />
                    <p className="font-bold text-sm text-white">
                      {t.business_name}{" "}
                      <span className="font-mono text-xs text-slate-400">
                        /{t.slug}
                      </span>
                    </p>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Producto: <strong>{t.product_code}</strong> · {t.city || "—"}
                    {t.phone ? ` · ${t.phone}` : ""}
                    {sub?.current_period_end
                      ? ` · Vence: ${formatShortDate(sub.current_period_end)}`
                      : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {sub && (
                    <>
                      <span className="font-mono text-sm font-bold text-emerald-400 mr-1 tabular-nums">
                        {formatMoney(sub.monthly_amount, sub.currency)}/mes
                      </span>
                      <select
                        aria-label={`Estado de suscripción de ${t.business_name}`}
                        disabled={busyId === sub.id}
                        value={sub.status}
                        onChange={(e) =>
                          handleUpdateSubStatus(
                            sub.id,
                            e.target.value as SubscriptionStatus
                          )
                        }
                        className="rounded-lg bg-[#090d16] border border-white/[0.14] px-2.5 py-1.5 text-xs"
                      >
                        {(
                          Object.keys(
                            SUBSCRIPTION_STATUS_LABELS
                          ) as SubscriptionStatus[]
                        ).map((st) => (
                          <option key={st} value={st}>
                            {SUBSCRIPTION_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={() => openPaymentModal(t, sub)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          Cobro
                        </button>
                      )}
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => openEditTenant(t, sub)}
                    aria-label={`Editar cliente ${t.business_name}`}
                    className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-slate-200"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={busyId === t.id}
                    onClick={() => handleToggleTenantActive(t)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 border disabled:opacity-50 ${
                      t.is_active
                        ? "bg-white/[0.05] text-slate-200 border-white/[0.1]"
                        : "bg-rose-950/50 text-rose-300 border-rose-800"
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    {t.is_active ? "Activo" : "Suspendido"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {isSuperAdmin && payments.length > 0 && (
        <div className="pt-4 border-t border-white/[0.08] space-y-2">
          <h2 className="text-sm font-bold text-white">
            Últimos cobros ({payments.length})
          </h2>
          {payments.slice(0, 10).map((pay) => {
            const tenant = tenants.find((t) => t.id === pay.tenant_id);
            return (
              <div
                key={pay.id}
                className="px-4 py-2.5 rounded-xl bg-[#0e131f] border border-white/[0.06] flex items-center justify-between text-xs gap-2"
              >
                <div className="truncate">
                  <span className="font-bold text-white">
                    {tenant?.business_name || "Cliente"}
                  </span>{" "}
                  <span className="text-slate-400">
                    · {pay.payment_method}
                    {pay.operation_code ? ` · Op: ${pay.operation_code}` : ""} ·{" "}
                    {formatDateTimePeru(pay.paid_at)}
                  </span>
                </div>
                <span className="font-mono font-bold text-emerald-400 shrink-0 tabular-nums">
                  + {formatMoney(pay.amount, pay.currency)}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL NUEVO / EDITAR CLIENTE */}
      <AdminModal
        open={tenantModalOpen}
        onClose={() => setTenantModalOpen(false)}
        busy={savingTenant}
        title={
          editingTenant
            ? `Editar ${editingTenant.business_name}`
            : "Nuevo Cliente (Tenant)"
        }
        subtitle="Registra o edita el negocio, su ciudad y fecha de vencimiento."
      >
        <form onSubmit={handleSubmitTenant} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="tenant-product"
                className="block text-xs text-slate-300 mb-1"
              >
                Producto *
              </label>
              <select
                id="tenant-product"
                required
                disabled={Boolean(editingTenant)}
                value={tProduct}
                onChange={(e) => setTProduct(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs disabled:opacity-50"
              >
                <option value="">Selecciona producto</option>
                {products.map((p) => (
                  <option key={p.id} value={p.code}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="tenant-name"
                className="block text-xs text-slate-300 mb-1"
              >
                Nombre del negocio *
              </label>
              <input
                id="tenant-name"
                type="text"
                required
                placeholder="Complejo El Gol"
                value={tName}
                onChange={(e) => setTName(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="tenant-slug"
                className="block text-xs text-slate-300 mb-1"
              >
                Slug *
              </label>
              <input
                id="tenant-slug"
                type="text"
                required
                placeholder="el-gol"
                value={tSlug}
                onChange={(e) => setTSlug(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="tenant-city"
                className="block text-xs text-slate-300 mb-1"
              >
                Ciudad
              </label>
              <input
                id="tenant-city"
                type="text"
                placeholder="Trujillo"
                value={tCity}
                onChange={(e) => setTCity(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="tenant-phone"
                className="block text-xs text-slate-300 mb-1"
              >
                WhatsApp
              </label>
              <input
                id="tenant-phone"
                type="tel"
                value={tPhone}
                onChange={(e) => setTPhone(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="tenant-amount"
                className="block text-xs text-slate-300 mb-1"
              >
                Mensualidad
              </label>
              <div className="flex gap-1.5">
                <input
                  id="tenant-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={tAmount}
                  onChange={(e) => setTAmount(e.target.value)}
                  className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
                />
                <select
                  aria-label="Moneda de suscripción"
                  value={tCurrency}
                  onChange={(e) =>
                    setTCurrency(e.target.value as "PEN" | "USD")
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
                htmlFor="tenant-end"
                className="block text-xs text-slate-300 mb-1"
              >
                Fecha vencimiento (piloto/mes)
              </label>
              <input
                id="tenant-end"
                type="date"
                value={tPeriodEnd}
                onChange={(e) => setTPeriodEnd(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              disabled={savingTenant}
              onClick={() => setTenantModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs bg-white/[0.06] text-slate-200"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingTenant}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white btn-linear-primary disabled:opacity-50"
            >
              {savingTenant ? "Guardando..." : "Guardar cliente"}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* MODAL REGISTRAR COBRO */}
      <AdminModal
        open={Boolean(paySub)}
        onClose={closePaymentModal}
        busy={savingPay}
        title={`Registrar Cobro — ${payTenant?.business_name || ""}`}
        subtitle="Guarda el pago y renueva automáticamente +30 días."
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="pay-amount"
                className="block text-xs text-slate-300 mb-1"
              >
                Monto
              </label>
              <div className="flex gap-1.5">
                <input
                  id="pay-amount"
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
                />
                <select
                  aria-label="Moneda del cobro"
                  value={payCurrency}
                  onChange={(e) =>
                    setPayCurrency(e.target.value as "PEN" | "USD")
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
                htmlFor="pay-method"
                className="block text-xs text-slate-300 mb-1"
              >
                Método
              </label>
              <select
                id="pay-method"
                value={payMethod}
                onChange={(e) =>
                  setPayMethod(
                    e.target.value as
                      | "YAPE"
                      | "PLIN"
                      | "TRANSFERENCIA"
                      | "EFECTIVO"
                  )
                }
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              >
                <option value="YAPE">Yape</option>
                <option value="PLIN">Plin</option>
                <option value="TRANSFERENCIA">Transferencia</option>
                <option value="EFECTIVO">Efectivo</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="pay-op"
              className="block text-xs text-slate-300 mb-1"
            >
              Número de operación (opcional)
            </label>
            <input
              id="pay-op"
              type="text"
              value={payOpCode}
              onChange={(e) => setPayOpCode(e.target.value)}
              className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              disabled={savingPay}
              onClick={closePaymentModal}
              className="px-4 py-2 rounded-xl text-xs bg-white/[0.06] text-slate-200"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingPay}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white btn-linear-primary disabled:opacity-50"
            >
              {savingPay ? "Guardando..." : "Guardar cobro"}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}

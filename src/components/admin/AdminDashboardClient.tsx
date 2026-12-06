"use client";

import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Boxes,
  CreditCard,
  ShieldCheck,
  Building2,
  Inbox,
  Target,
  Settings,
  Users,
  LogOut,
  ExternalLink,
  RefreshCw,
  Lock,
  Check,
  ArrowUpRight,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { checkStudioStaffAccess } from "@/lib/supabase/auth";
import AdminToastStack, {
  type ToastMessage,
} from "@/components/admin/AdminToast";
import ProductsTab from "@/components/admin/ProductsTab";
import PlansTab from "@/components/admin/PlansTab";
import TenantsBillingTab from "@/components/admin/TenantsBillingTab";
import LeadsTab from "@/components/admin/LeadsTab";
import SdrTab from "@/components/admin/SdrTab";
import CompanyTab from "@/components/admin/CompanyTab";
import TeamTab from "@/components/admin/TeamTab";
import {
  formatDateTimePeru,
  formatMoney,
  formatShortDate,
  LEAD_STATUS_LABELS,
} from "@/lib/format";
import type {
  BillingPayment,
  CompanySettings,
  Lead,
  Plan,
  Product,
  Profile,
  SdrPipelineItem,
  Subscription,
  TeamMember,
  Tenant,
  UserProductAccess,
} from "@/types/database";

type AdminSection =
  | "dashboard"
  | "products"
  | "plans"
  | "users"
  | "tenants"
  | "leads"
  | "sdr"
  | "company"
  | "team";

const VALID_SECTIONS = new Set<AdminSection>([
  "dashboard",
  "products",
  "plans",
  "users",
  "tenants",
  "leads",
  "sdr",
  "company",
  "team",
]);

export default function AdminDashboardClient() {
  const router = useRouter();
  const [authStatus, setAuthStatus] = useState<
    "checking" | "unauthenticated" | "unauthorized" | "authorized"
  >("checking");
  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null);

  const [section, setSection] = useState<AdminSection>("dashboard");
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastIdRef = useRef(0);
  const toastTimersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(
    new Map()
  );
  const [busyAccessKey, setBusyAccessKey] = useState<string | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [accesses, setAccesses] = useState<UserProductAccess[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [payments, setPayments] = useState<BillingPayment[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [sdrItems, setSdrItems] = useState<SdrPipelineItem[]>([]);
  const [company, setCompany] = useState<CompanySettings | null>(null);
  const [team, setTeam] = useState<TeamMember[]>([]);

  const isSuperAdmin = currentProfile?.global_role === "SUPER_ADMIN";
  const activeSection: AdminSection =
    section === "users" && !isSuperAdmin ? "dashboard" : section;

  const dismissToast = useCallback((id: number) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((type: "success" | "error", text: string) => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    const timer = setTimeout(() => {
      toastTimersRef.current.delete(id);
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
    toastTimersRef.current.set(id, timer);
  }, []);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  function changeSection(next: AdminSection) {
    const safeNext = next === "users" && !isSuperAdmin ? "dashboard" : next;
    setSection(safeNext);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", safeNext);
    window.history.replaceState({}, "", url.toString());
  }

  // Verificar acceso + restaurar pestaña + escuchar cierre de sesión
  useEffect(() => {
    let active = true;

    checkStudioStaffAccess()
      .then((res) => {
        if (!active) return;
        setAuthStatus(res.status);
        setCurrentProfile(res.profile);
        setNowMs(Date.now());
        const params = new URLSearchParams(window.location.search);
        const tab = params.get("tab") as AdminSection | null;
        if (tab && VALID_SECTIONS.has(tab)) {
          const allowed =
            tab === "users" && res.profile?.global_role !== "SUPER_ADMIN"
              ? "dashboard"
              : tab;
          setSection(allowed);
        }
      })
      .catch(() => {
        if (!active) return;
        setAuthStatus("unauthenticated");
        setCurrentProfile(null);
      });

    const supabase = getSupabaseBrowserClient();
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setAuthStatus("unauthenticated");
        setCurrentProfile(null);
        setProducts([]);
        setPlans([]);
        setProfiles([]);
        setAccesses([]);
        setTenants([]);
        setSubscriptions([]);
        setPayments([]);
        setLeads([]);
        setSdrItems([]);
        setCompany(null);
        setTeam([]);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Loaders granulares por dominio (evita traer 11 tablas en cada clic)
  const refreshProducts = useCallback(async () => {
    const { data, error } = await getSupabaseBrowserClient()
      .from("products")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) {
      notify("error", "No se pudieron cargar los productos.");
      return;
    }
    setProducts((data ?? []) as Product[]);
  }, [notify]);

  const refreshPlans = useCallback(async () => {
    const { data, error } = await getSupabaseBrowserClient()
      .from("plans")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) {
      notify("error", "No se pudieron cargar los planes.");
      return;
    }
    setPlans((data ?? []) as Plan[]);
  }, [notify]);

  const refreshUsers = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    const [{ data: profData, error: e1 }, { data: accData, error: e2 }] =
      await Promise.all([
        supabase
          .from("profiles")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase.from("user_product_access").select("*"),
      ]);
    if (e1 || e2) {
      notify("error", "No se pudieron cargar los usuarios y accesos.");
      return;
    }
    setProfiles((profData ?? []) as Profile[]);
    setAccesses((accData ?? []) as UserProductAccess[]);
  }, [notify]);

  const refreshTenantsBilling = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    const [tenRes, subRes, payRes] = await Promise.all([
      supabase
        .from("tenants")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("subscriptions")
        .select("*")
        .order("created_at", { ascending: false }),
      isSuperAdmin
        ? supabase
            .from("billing_payments")
            .select("*")
            .order("paid_at", { ascending: false })
        : Promise.resolve({ data: null, error: null }),
    ]);

    if (tenRes.error || subRes.error) {
      notify("error", "No se pudieron cargar clientes y suscripciones.");
      return;
    }
    setTenants((tenRes.data ?? []) as Tenant[]);
    setSubscriptions((subRes.data ?? []) as Subscription[]);

    if (isSuperAdmin) {
      if (payRes.error) {
        notify("error", "No se pudo actualizar el historial de cobros.");
        return;
      }
      setPayments((payRes.data ?? []) as BillingPayment[]);
    }
  }, [isSuperAdmin, notify]);

  const refreshLeads = useCallback(async () => {
    const { data, error } = await getSupabaseBrowserClient()
      .from("leads")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      notify("error", "No se pudieron cargar los leads.");
      return;
    }
    setLeads((data ?? []) as Lead[]);
  }, [notify]);

  const refreshSdr = useCallback(async () => {
    const { data, error } = await getSupabaseBrowserClient()
      .from("sdr_pipeline")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      notify("error", "No se pudo cargar el pipeline SDR.");
      return;
    }
    setSdrItems((data ?? []) as SdrPipelineItem[]);
  }, [notify]);

  const refreshCompany = useCallback(async () => {
    const { data, error } = await getSupabaseBrowserClient()
      .from("company_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();
    if (error) {
      notify("error", "No se pudo cargar la configuración de empresa.");
      return;
    }
    setCompany((data as CompanySettings) ?? null);
  }, [notify]);

  const refreshTeam = useCallback(async () => {
    const { data, error } = await getSupabaseBrowserClient()
      .from("team_members")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) {
      notify("error", "No se pudo cargar el equipo.");
      return;
    }
    setTeam((data ?? []) as TeamMember[]);
  }, [notify]);

  const refreshProductsAndPlans = useCallback(async () => {
    await Promise.all([refreshProducts(), refreshPlans()]);
  }, [refreshProducts, refreshPlans]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      await Promise.all([
        refreshProducts(),
        refreshPlans(),
        ...(isSuperAdmin ? [refreshUsers()] : []),
        refreshTenantsBilling(),
        refreshLeads(),
        refreshSdr(),
        refreshCompany(),
        refreshTeam(),
      ]);
    } finally {
      setLoading(false);
    }
  }, [
    isSuperAdmin,
    refreshProducts,
    refreshPlans,
    refreshUsers,
    refreshTenantsBilling,
    refreshLeads,
    refreshSdr,
    refreshCompany,
    refreshTeam,
  ]);

  useEffect(() => {
    if (authStatus !== "authorized") return;
    const timer = setTimeout(() => {
      void loadAll();
    }, 0);
    return () => clearTimeout(timer);
  }, [authStatus, loadAll]);

  const metrics = useMemo(() => {
    let mrrPen = 0;
    let mrrUsd = 0;
    for (const s of subscriptions) {
      if (s.status !== "ACTIVE") continue;
      if (s.currency === "USD") mrrUsd += Number(s.monthly_amount);
      else mrrPen += Number(s.monthly_amount);
    }
    const activeTenants = tenants.filter((t) => t.is_active).length;
    const newLeads = leads.filter((l) => l.status === "NEW").length;
    const totalCollectedPen = payments
      .filter((p) => p.currency !== "USD")
      .reduce((sum, p) => sum + Number(p.amount), 0);

    // Suscripciones/pilotos que vencen en <= 3 días o ya vencidos
    const expiringSoon =
      nowMs === null
        ? []
        : subscriptions.filter(
            (s) =>
              (s.status === "TRIAL" ||
                s.status === "ACTIVE" ||
                s.status === "PAST_DUE") &&
              s.current_period_end &&
              new Date(s.current_period_end).getTime() <=
                nowMs + 3 * 24 * 60 * 60 * 1000
          );

    return {
      mrrPen,
      mrrUsd,
      activeTenants,
      newLeads,
      totalCollectedPen,
      expiringSoon,
    };
  }, [subscriptions, tenants, leads, payments, nowMs]);

  async function handleToggleProductAccess(
    userId: string,
    productCode: string
  ) {
    if (!isSuperAdmin) {
      notify("error", "Solo SUPER_ADMIN puede modificar accesos por producto.");
      return;
    }

    const key = `${userId}_${productCode}`;
    if (busyAccessKey === key) return;
    setBusyAccessKey(key);

    try {
      const supabase = getSupabaseBrowserClient();
      const existing = accesses.find(
        (a) => a.user_id === userId && a.product_code === productCode
      );

      if (existing) {
        const { error } = await supabase
          .from("user_product_access")
          .update({ is_active: !existing.is_active })
          .eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("user_product_access").insert({
          user_id: userId,
          product_code: productCode,
          role_in_product: "OWNER",
          is_active: true,
          granted_by: currentProfile?.user_id || null,
        });
        if (error) throw error;
      }

      notify("success", `Acceso a "${productCode}" actualizado.`);
      await refreshUsers();
    } catch (err) {
      notify(
        "error",
        err instanceof Error ? err.message : "No se pudo cambiar el acceso."
      );
    } finally {
      setBusyAccessKey(null);
    }
  }

  async function handleSignOut() {
    await getSupabaseBrowserClient().auth.signOut();
    setCurrentProfile(null);
    router.push("/login");
    router.refresh();
  }

  if (authStatus === "checking") {
    return (
      <div className="min-h-screen bg-[#090d16] text-slate-300 flex items-center justify-center text-sm font-mono">
        Verificando acceso...
      </div>
    );
  }

  if (authStatus !== "authorized") {
    return (
      <main
        id="contenido-principal"
        className="min-h-screen bg-[#090d16] text-white flex items-center justify-center px-4"
      >
        <div className="linear-panel max-w-sm w-full rounded-3xl p-6 text-center space-y-4">
          <Lock className="w-8 h-8 text-indigo-400 mx-auto" />
          <h1 className="text-lg font-extrabold">Acceso restringido</h1>
          <p className="text-xs text-slate-300">
            Inicia sesión con una cuenta autorizada del equipo interno para
            continuar.
          </p>
          <Link
            href="/login"
            className="block w-full py-3 rounded-xl text-sm font-bold text-white btn-linear-primary"
          >
            Iniciar sesión
          </Link>
        </div>
      </main>
    );
  }

  const displayName =
    currentProfile?.full_name?.trim() ||
    currentProfile?.email?.split("@")[0] ||
    "Equipo";

  const navGroups: {
    group: string;
    items: {
      id: AdminSection;
      label: string;
      badge?: number;
      icon: React.ReactNode;
    }[];
  }[] = [
    {
      group: "General",
      items: [
        {
          id: "dashboard",
          label: "Dashboard",
          icon: <LayoutDashboard className="w-4 h-4" />,
        },
      ],
    },
    {
      group: "Catálogo",
      items: [
        {
          id: "products",
          label: "Productos",
          badge: products.length,
          icon: <Boxes className="w-4 h-4" />,
        },
        {
          id: "plans",
          label: "Planes",
          badge: plans.length,
          icon: <CreditCard className="w-4 h-4" />,
        },
      ],
    },
    {
      group: "Operación",
      items: [
        ...(isSuperAdmin
          ? [
              {
                id: "users" as const,
                label: "Usuarios & Candado",
                badge: profiles.length,
                icon: <ShieldCheck className="w-4 h-4" />,
              },
            ]
          : []),
        {
          id: "tenants",
          label: isSuperAdmin ? "Clientes & Cobros" : "Clientes",
          badge: tenants.length,
          icon: <Building2 className="w-4 h-4" />,
        },
      ],
    },
    {
      group: "Comercial",
      items: [
        {
          id: "leads",
          label: "Leads (CRM)",
          badge: leads.length,
          icon: <Inbox className="w-4 h-4" />,
        },
        {
          id: "sdr",
          label: "Pipeline SDR",
          badge: sdrItems.length,
          icon: <Target className="w-4 h-4" />,
        },
      ],
    },
    {
      group: "Corporativo",
      items: [
        {
          id: "company",
          label: "Empresa",
          icon: <Settings className="w-4 h-4" />,
        },
        {
          id: "team",
          label: "Equipo",
          badge: team.length,
          icon: <Users className="w-4 h-4" />,
        },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-[#090d16] text-[#f1f5f9] flex flex-col md:flex-row overflow-x-clip">
      {/* Sidebar sticky en desktop + barra superior completa en móvil */}
      <aside className="w-full md:w-64 md:sticky md:top-0 md:h-screen bg-[#0c111d] border-b md:border-b-0 md:border-r border-white/[0.08] p-4 flex flex-col justify-between gap-4 shrink-0">
        <div className="space-y-4 overflow-y-auto">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2.5 min-w-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/assets/abstudio-logo.jpg"
                alt="A&B Studio"
                width={32}
                height={32}
                className="w-8 h-8 rounded-lg object-cover border border-white/10 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-white leading-none truncate">
                  A&amp;B Studio
                </p>
                <p className="text-[10px] font-mono text-indigo-300 mt-0.5">
                  {isSuperAdmin ? "Super-Admin" : "Equipo"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={loading}
                onClick={loadAll}
                aria-label="Actualizar datos"
                className="p-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] disabled:opacity-50 text-slate-200"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
                />
              </button>
              {/* Accesos visibles en MÓVIL (antes ocultos!) */}
              <Link
                href="/"
                aria-label="Ver sitio público"
                className="md:hidden p-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-slate-200"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Cerrar sesión"
                className="md:hidden p-2 rounded-lg bg-rose-950/50 hover:bg-rose-900/60 text-rose-300"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <nav
            aria-label="Secciones del panel"
            className="flex md:flex-col gap-2 md:gap-3 overflow-x-auto pb-1 md:pb-0"
          >
            {navGroups.map((g) => (
              <div key={g.group} className="flex md:flex-col gap-1 shrink-0">
                <span className="hidden md:block px-2.5 pb-1 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  {g.group}
                </span>
                {g.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={activeSection === item.id ? "page" : undefined}
                    onClick={() => changeSection(item.id)}
                    className={`shrink-0 flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition ${
                      activeSection === item.id
                        ? "bg-indigo-500/20 text-indigo-200 border border-indigo-400/35"
                        : "text-slate-300 hover:text-white hover:bg-white/[0.05] border border-transparent"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badge === "number" && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.08] text-slate-200 tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            ))}
          </nav>
        </div>

        <div className="hidden md:flex flex-col gap-1.5 pt-4 border-t border-white/[0.08]">
          <Link
            href="/"
            className="flex items-center justify-between px-3 py-2 rounded-xl text-xs text-slate-300 hover:text-white hover:bg-white/[0.05]"
          >
            <span>Ver sitio público</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-rose-300 hover:bg-rose-950/40"
          >
            <LogOut className="w-3.5 h-3.5" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main
        id="contenido-principal"
        className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto"
      >
        {activeSection === "dashboard" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-mono text-indigo-300 uppercase">
                  Centro de Control
                </p>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-0.5">
                  Hola, {displayName}
                </h1>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => changeSection("products")}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-white btn-linear-primary"
                >
                  Gestionar Productos
                </button>
                <button
                  type="button"
                  onClick={() => changeSection("leads")}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-100 btn-linear-secondary"
                >
                  Ver Leads ({metrics.newLeads} nuevos)
                </button>
              </div>
            </div>

            {/* Alertas de vencimientos (pilotos / suscripciones <= 3 días) */}
            {metrics.expiringSoon.length > 0 && (
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-400/35 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-bold text-amber-200">
                      {metrics.expiringSoon.length}{" "}
                      {metrics.expiringSoon.length === 1
                        ? "cliente vence"
                        : "clientes vencen"}{" "}
                      pronto o están vencidos
                    </p>
                    <p className="text-amber-100/80 mt-0.5">
                      {metrics.expiringSoon
                        .slice(0, 3)
                        .map((s) => {
                          const t = tenants.find((x) => x.id === s.tenant_id);
                          return `${t?.business_name || s.product_code} (${
                            s.current_period_end
                              ? formatShortDate(s.current_period_end)
                              : ""
                          })`;
                        })
                        .join(" · ")}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => changeSection("tenants")}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 text-xs font-bold"
                >
                  Revisar clientes
                </button>
              </div>
            )}

            {/* KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="p-4 sm:p-5 rounded-2xl bg-[#0e131f] border border-emerald-500/30">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>MRR Activo</span>
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                </div>
                <p className="text-xl sm:text-2xl font-black text-emerald-400 mt-2 tabular-nums">
                  {formatMoney(metrics.mrrPen, "PEN")}
                </p>
                {metrics.mrrUsd > 0 && (
                  <p className="text-[11px] font-mono text-sky-300 mt-0.5 tabular-nums">
                    + {formatMoney(metrics.mrrUsd, "USD")}
                  </p>
                )}
              </div>

              {isSuperAdmin ? (
                <div className="p-4 sm:p-5 rounded-2xl bg-[#0e131f] border border-indigo-400/25">
                  <p className="text-xs text-slate-300">Cobrado (PEN)</p>
                  <p className="text-xl sm:text-2xl font-black text-white mt-2 tabular-nums">
                    {formatMoney(metrics.totalCollectedPen, "PEN")}
                  </p>
                </div>
              ) : (
                <div className="p-4 sm:p-5 rounded-2xl bg-[#0e131f] border border-indigo-400/25">
                  <p className="text-xs text-slate-300">Productos</p>
                  <p className="text-xl sm:text-2xl font-black text-white mt-2 tabular-nums">
                    {products.length}
                  </p>
                </div>
              )}

              <div className="p-4 sm:p-5 rounded-2xl bg-[#0e131f] border border-white/[0.08]">
                <p className="text-xs text-slate-300">Clientes activos</p>
                <p className="text-xl sm:text-2xl font-black text-white mt-2 tabular-nums">
                  {metrics.activeTenants}
                </p>
              </div>
              <div className="p-4 sm:p-5 rounded-2xl bg-[#0e131f] border border-amber-400/25">
                <p className="text-xs text-slate-300">Leads nuevos</p>
                <p className="text-xl sm:text-2xl font-black text-amber-300 mt-2 tabular-nums">
                  {metrics.newLeads}
                </p>
              </div>
            </div>

            {/* Resumen operativo en 2 columnas */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="p-5 rounded-2xl bg-[#0e131f] border border-white/[0.08] space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-white">
                    Últimos Leads recibidos
                  </h2>
                  <button
                    type="button"
                    onClick={() => changeSection("leads")}
                    className="text-xs text-indigo-300 hover:text-indigo-200 inline-flex items-center gap-1"
                  >
                    Ver todos
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                {leads.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4">
                    Aún no han llegado leads desde la web.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {leads.slice(0, 5).map((l) => (
                      <div
                        key={l.id}
                        className="px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-white/[0.06] flex items-center justify-between text-xs gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">
                            {l.full_name}
                            {l.business_name ? ` · ${l.business_name}` : ""}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {l.product_interest || "General"} · {l.phone || "—"} ·{" "}
                            {formatDateTimePeru(l.created_at)}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-200">
                          {LEAD_STATUS_LABELS[l.status]}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-5 rounded-2xl bg-[#0e131f] border border-white/[0.08] space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-white">
                    Estado de Productos ({products.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => changeSection("products")}
                    className="text-xs text-indigo-300 hover:text-indigo-200 inline-flex items-center gap-1"
                  >
                    Gestionar
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                {products.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4">
                    Aún no registraste productos en tu catálogo.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {products.map((p) => {
                      const tCount = tenants.filter(
                        (t) => t.product_code === p.code && t.is_active
                      ).length;
                      return (
                        <div
                          key={p.id}
                          className="px-3.5 py-2.5 rounded-xl bg-[#090d16] border border-white/[0.06] flex items-center justify-between text-xs gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{
                                backgroundColor: p.brand_color || "#6366f1",
                              }}
                            />
                            <span className="font-semibold text-white truncate">
                              {p.name}
                            </span>
                            <span className="text-[11px] text-slate-400 shrink-0">
                              ({tCount} clientes)
                            </span>
                          </div>
                          <span className="font-mono text-[10px] text-emerald-400 shrink-0">
                            {p.is_published ? "Publicado" : "Borrador"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeSection === "products" && (
          <ProductsTab
            products={products}
            isSuperAdmin={isSuperAdmin}
            onRefresh={refreshProductsAndPlans}
            notify={notify}
          />
        )}

        {activeSection === "plans" && (
          <PlansTab
            products={products}
            plans={plans}
            onRefresh={refreshPlans}
            notify={notify}
          />
        )}

        {activeSection === "users" && isSuperAdmin && (
          <div className="space-y-5">
            <div>
              <h1 className="text-xl font-extrabold text-white">
                Usuarios &amp; Candado por Producto
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Controla exactamente a qué producto puede ingresar cada cuenta (
                <code>public.user_product_access</code>).
              </p>
            </div>

            <div className="space-y-3">
              {profiles.map((u) => (
                <div
                  key={u.user_id}
                  className="p-4 rounded-2xl bg-[#0e131f] border border-white/[0.08] space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-sm text-white">
                      {u.full_name || "Sin nombre"}{" "}
                      <span className="text-xs font-normal text-slate-400">
                        · {u.email}
                      </span>
                    </p>
                    <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-200 border border-indigo-400/25">
                      {u.global_role}
                    </span>
                  </div>

                  {products.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.06]">
                      <span className="text-xs text-slate-400 mr-1">
                        Acceso a productos:
                      </span>
                      {products.map((p) => {
                        const has = accesses.some(
                          (a) =>
                            a.user_id === u.user_id &&
                            a.product_code === p.code &&
                            a.is_active
                        );
                        const busy =
                          busyAccessKey === `${u.user_id}_${p.code}`;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            disabled={busy}
                            aria-pressed={has}
                            onClick={() =>
                              handleToggleProductAccess(u.user_id, p.code)
                            }
                            className={`px-3 py-1 rounded-full text-xs font-semibold border transition inline-flex items-center gap-1 disabled:opacity-50 ${
                              has
                                ? "bg-emerald-500/20 text-emerald-200 border-emerald-500/40"
                                : "bg-white/[0.04] text-slate-300 border-white/[0.1] hover:border-white/25"
                            }`}
                          >
                            {has && <Check className="w-3 h-3" />}
                            {p.name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeSection === "tenants" && (
          <TenantsBillingTab
            products={products}
            tenants={tenants}
            subscriptions={subscriptions}
            payments={payments}
            currentUserId={currentProfile?.user_id || null}
            isSuperAdmin={isSuperAdmin}
            onRefresh={refreshTenantsBilling}
            notify={notify}
          />
        )}

        {activeSection === "leads" && (
          <LeadsTab
            leads={leads}
            products={products}
            onRefresh={refreshLeads}
            notify={notify}
          />
        )}

        {activeSection === "sdr" && (
          <SdrTab
            sdrItems={sdrItems}
            onRefresh={refreshSdr}
            notify={notify}
          />
        )}

        {activeSection === "company" && (
          <CompanyTab
            key={company?.updated_at ?? company?.id ?? "empty"}
            company={company}
            onRefresh={refreshCompany}
            notify={notify}
          />
        )}

        {activeSection === "team" && (
          <TeamTab team={team} onRefresh={refreshTeam} notify={notify} />
        )}
      </main>

      <AdminToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

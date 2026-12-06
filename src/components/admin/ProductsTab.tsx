"use client";

import { useEffect, useRef, useState } from "react";
import {
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Edit3,
  Upload,
  X,
  Image as ImageIcon,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import AdminModal from "@/components/admin/AdminModal";
import ConfirmModal from "@/components/admin/ConfirmModal";
import {
  PRODUCT_STATUS_PUBLIC,
  safeExternalUrl,
  sanitizeSlug,
  validateAndCompressImage,
} from "@/lib/format";
import type { Product, ProductStatus } from "@/types/database";

interface Props {
  products: Product[];
  isSuperAdmin: boolean;
  onRefresh: () => Promise<void>;
  notify: (type: "success" | "error", text: string) => void;
}

export default function ProductsTab({
  products,
  isSuperAdmin,
  onRefresh,
  notify,
}: Props) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [schemaName, setSchemaName] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [appUrl, setAppUrl] = useState("");
  const [brandColor, setBrandColor] = useState("#6366f1");
  const [fromName, setFromName] = useState("");
  const [fromEmail, setFromEmail] = useState("");
  const [status, setStatus] = useState<ProductStatus>("IN_DEVELOPMENT");
  const [isPublished, setIsPublished] = useState(true);
  const [images, setImages] = useState<[string, string, string]>(["", "", ""]);
  const [localPreviews, setLocalPreviews] = useState<[string, string, string]>([
    "",
    "",
    "",
  ]);
  const [uploadingSlots, setUploadingSlots] = useState<Record<number, boolean>>(
    {}
  );
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Evita contaminar estado si se cierra/cambia de producto durante una subida
  const sessionRef = useRef(0);
  const previewsRef = useRef<[string, string, string]>(["", "", ""]);

  useEffect(() => {
    previewsRef.current = localPreviews;
  }, [localPreviews]);

  function revokeAllPreviews() {
    previewsRef.current.forEach((url) => {
      if (url.startsWith("blob:")) URL.revokeObjectURL(url);
    });
    setLocalPreviews(["", "", ""]);
  }

  useEffect(() => {
    return () => {
      previewsRef.current.forEach((url) => {
        if (url.startsWith("blob:")) URL.revokeObjectURL(url);
      });
    };
  }, []);

  const anyUploading = Object.values(uploadingSlots).some(Boolean);

  function closeModal() {
    if (saving || anyUploading) return;
    sessionRef.current++;
    revokeAllPreviews();
    setModalOpen(false);
  }

  function openCreate() {
    sessionRef.current++;
    revokeAllPreviews();
    setUploadingSlots({});
    setEditingProduct(null);
    setCode("");
    setName("");
    setTagline("");
    setDescription("");
    setSchemaName("");
    setDemoUrl("");
    setAppUrl("");
    setBrandColor("#6366f1");
    setFromName("");
    setFromEmail("");
    setStatus("IN_DEVELOPMENT");
    setIsPublished(true);
    setImages(["", "", ""]);
    setModalOpen(true);
  }

  function openEdit(p: Product) {
    sessionRef.current++;
    revokeAllPreviews();
    setUploadingSlots({});
    setEditingProduct(p);
    setCode(p.code);
    setName(p.name);
    setTagline(p.tagline || "");
    setDescription(p.description || "");
    setSchemaName(p.schema_name || "");
    setDemoUrl(p.demo_url || "");
    setAppUrl(p.app_url || "");
    setBrandColor(p.brand_color || "#6366f1");
    setFromName(p.resend_from_name || "");
    setFromEmail(p.resend_from_email || "");
    setStatus(p.status);
    setIsPublished(p.is_published);
    const existing = p.gallery_urls || [];
    setImages([
      existing[0] || p.thumbnail_url || "",
      existing[1] || "",
      existing[2] || "",
    ]);
    setModalOpen(true);
  }

  async function handleImageUpload(slotIndex: 0 | 1 | 2, file: File) {
    if (uploadingSlots[slotIndex]) return;
    const activeSession = sessionRef.current;
    setUploadingSlots((prev) => ({ ...prev, [slotIndex]: true }));

    try {
      const compressed = await validateAndCompressImage(file);
      if (sessionRef.current !== activeSession) return;

      const localUrl = URL.createObjectURL(compressed);
      setLocalPreviews((prev) => {
        if (prev[slotIndex]?.startsWith("blob:")) {
          URL.revokeObjectURL(prev[slotIndex]);
        }
        const next: [string, string, string] = [...prev];
        next[slotIndex] = localUrl;
        return next;
      });

      const supabase = getSupabaseBrowserClient();
      const uniqueId =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const extMap: Record<string, string> = {
        "image/webp": "webp",
        "image/jpeg": "jpg",
        "image/png": "png",
      };
      const ext = extMap[compressed.type] || "webp";
      const filePath = `products/${uniqueId}.${ext}`;

      const { error } = await supabase.storage
        .from("product-images")
        .upload(filePath, compressed, {
          contentType: compressed.type || "image/webp",
          cacheControl: "31536000",
          upsert: false,
        });

      if (sessionRef.current !== activeSession) return;

      if (error) {
        throw new Error(
          `Error subiendo a Storage (${error.message}). Verifica el bucket 'product-images'.`
        );
      }

      const { data } = supabase.storage
        .from("product-images")
        .getPublicUrl(filePath);

      setImages((prev) => {
        const next: [string, string, string] = [...prev];
        next[slotIndex] = data.publicUrl;
        return next;
      });
      // Limpia el blob preview una vez que tenemos la URL pública
      setLocalPreviews((prev) => {
        if (prev[slotIndex]?.startsWith("blob:")) {
          URL.revokeObjectURL(prev[slotIndex]);
        }
        const next: [string, string, string] = [...prev];
        next[slotIndex] = "";
        return next;
      });
      notify("success", `Foto ${slotIndex + 1} subida correctamente.`);
    } catch (err) {
      if (sessionRef.current === activeSession) {
        // Limpia preview fantasma si falló la subida a Storage
        setLocalPreviews((prev) => {
          if (prev[slotIndex]?.startsWith("blob:")) {
            URL.revokeObjectURL(prev[slotIndex]);
          }
          const next: [string, string, string] = [...prev];
          next[slotIndex] = "";
          return next;
        });
        notify(
          "error",
          err instanceof Error ? err.message : "No se pudo subir la imagen."
        );
      }
    } finally {
      if (sessionRef.current === activeSession) {
        setUploadingSlots((prev) => ({ ...prev, [slotIndex]: false }));
      }
    }
  }

  function clearSlot(slotIndex: 0 | 1 | 2) {
    setImages((prev) => {
      const next: [string, string, string] = [...prev];
      next[slotIndex] = "";
      return next;
    });
    setLocalPreviews((prev) => {
      if (prev[slotIndex]?.startsWith("blob:")) {
        URL.revokeObjectURL(prev[slotIndex]);
      }
      const next: [string, string, string] = [...prev];
      next[slotIndex] = "";
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving || anyUploading) return;
    const cleanCode = sanitizeSlug(code);
    const cleanName = name.trim();

    if (!cleanCode) {
      notify("error", "Ingresa un código válido (solo letras y números).");
      return;
    }
    if (!cleanName) {
      notify("error", "Ingresa el nombre del producto.");
      return;
    }
    if (
      !editingProduct &&
      products.some((p) => p.code.toLowerCase() === cleanCode)
    ) {
      notify("error", `Ya existe un producto con el código "${cleanCode}".`);
      return;
    }

    const safeDemo = demoUrl.trim() ? safeExternalUrl(demoUrl) : null;
    if (demoUrl.trim() && !safeDemo) {
      notify("error", "La URL Demo debe empezar con https:// o http://");
      return;
    }
    const safeApp = appUrl.trim() ? safeExternalUrl(appUrl) : null;
    if (appUrl.trim() && !safeApp) {
      notify("error", "La URL App debe empezar con https:// o http://");
      return;
    }
    const rawGallery = images.map((u) => u.trim()).filter(Boolean);
    const cleanGallery: string[] = [];
    for (const u of rawGallery) {
      const valid = safeExternalUrl(u);
      if (!valid) {
        notify("error", "Todas las URLs de imágenes deben empezar con https:// o http://");
        return;
      }
      cleanGallery.push(valid);
    }

    setSaving(true);
    try {
      const supabase = getSupabaseBrowserClient();

      if (editingProduct) {
        const { error } = await supabase
          .from("products")
          .update({
            name: cleanName,
            tagline: tagline.trim() || null,
            description: description.trim() || null,
            schema_name: schemaName.trim() || null,
            demo_url: safeDemo,
            app_url: safeApp,
            thumbnail_url: cleanGallery[0] || null,
            gallery_urls: cleanGallery,
            brand_color: brandColor,
            resend_from_name: fromName.trim() || cleanName,
            resend_from_email: fromEmail.trim() || null,
            status,
            is_published: isPublished,
          })
          .eq("id", editingProduct.id);

        if (error) throw error;
        notify("success", `Producto "${cleanName}" actualizado.`);
      } else {
        const nextOrder =
          products.reduce((max, p) => Math.max(max, p.sort_order || 0), 0) + 1;
        const { error } = await supabase.from("products").insert({
          code: cleanCode,
          slug: cleanCode,
          name: cleanName,
          tagline: tagline.trim() || null,
          description: description.trim() || null,
          schema_name: schemaName.trim() || null,
          demo_url: safeDemo,
          app_url: safeApp,
          thumbnail_url: cleanGallery[0] || null,
          gallery_urls: cleanGallery,
          brand_color: brandColor,
          resend_from_name: fromName.trim() || cleanName,
          resend_from_email: fromEmail.trim() || null,
          status,
          is_published: isPublished,
          sort_order: nextOrder,
        });

        if (error) throw error;
        notify("success", `Producto "${cleanName}" creado.`);
      }

      revokeAllPreviews();
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      notify(
        "error",
        err instanceof Error ? err.message : "No se pudo guardar el producto."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(p: Product) {
    setBusyId(p.id);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase
        .from("products")
        .update({ is_published: !p.is_published })
        .eq("id", p.id);
      if (error) throw error;
      notify(
        "success",
        !p.is_published
          ? `"${p.name}" publicado en la web.`
          : `"${p.name}" ocultado de la web.`
      );
      await onRefresh();
    } catch (err) {
      notify(
        "error",
        err instanceof Error ? err.message : "No se pudo cambiar visibilidad."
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
        .from("products")
        .delete()
        .eq("id", deleteTarget.id);
      if (error) {
        if (error.code === "23503") {
          throw new Error(
            "Este producto tiene clientes o suscripciones activas. Suspéndelo u ocúltalo en lugar de borrarlo."
          );
        }
        throw error;
      }
      notify("success", `Producto "${deleteTarget.name}" eliminado.`);
      setDeleteTarget(null);
      await onRefresh();
    } catch (err) {
      notify(
        "error",
        err instanceof Error ? err.message : "No se pudo eliminar el producto."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-white">Productos</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Catálogo maestro de soluciones digitales, schemas y galería WebP
            (hasta 3 fotos).
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2.5 rounded-xl text-xs font-bold text-white btn-linear-primary inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Nuevo producto
        </button>
      </div>

      {products.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#0e131f] border border-white/[0.08] text-center space-y-3">
          <ImageIcon className="w-8 h-8 text-indigo-400 mx-auto" />
          <p className="text-sm font-bold text-white">
            Aún no hay productos registrados
          </p>
          <p className="text-xs text-slate-400">
            Presiona &ldquo;Nuevo producto&rdquo; para registrar Kancha, Mozu o
            cualquier solución nueva.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {products.map((p) => {
            const imgs = (p.gallery_urls || []).filter(Boolean);
            const statusMeta = PRODUCT_STATUS_PUBLIC[p.status];
            return (
              <div
                key={p.id}
                className="p-4 rounded-2xl bg-[#0e131f] border border-white/[0.08] flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{
                            backgroundColor: p.brand_color || "#6366f1",
                          }}
                        />
                        <h2 className="font-bold text-base text-white truncate">
                          {p.name}
                        </h2>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Código: <code>{p.code}</code> · Schema:{" "}
                        <code>{p.schema_name || "—"}</code>
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => handleTogglePublish(p)}
                      aria-label={
                        p.is_published
                          ? `Ocultar ${p.name}`
                          : `Publicar ${p.name}`
                      }
                      className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border disabled:opacity-50 ${
                        p.is_published
                          ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                          : "bg-white/[0.04] text-slate-300 border-white/[0.1]"
                      }`}
                    >
                      {p.is_published ? (
                        <Eye className="w-3 h-3" />
                      ) : (
                        <EyeOff className="w-3 h-3" />
                      )}
                      {p.is_published ? "Visible" : "Oculto"}
                    </button>
                  </div>

                  {imgs.length > 0 && (
                    <div className="grid grid-cols-3 gap-2">
                      {imgs.slice(0, 3).map((url, idx) => (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          key={idx}
                          src={url}
                          alt={`${p.name} ${idx + 1}`}
                          loading="lazy"
                          className="aspect-[16/10] w-full object-cover rounded-lg border border-white/[0.08]"
                        />
                      ))}
                    </div>
                  )}

                  {p.tagline && (
                    <p className="text-xs text-slate-300">{p.tagline}</p>
                  )}
                </div>

                <div className="pt-3 border-t border-white/[0.06] flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Editar
                  </button>
                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      aria-label={`Eliminar ${p.name}`}
                      className="p-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/50 text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL CREAR / EDITAR PRODUCTO */}
      <AdminModal
        open={modalOpen}
        onClose={closeModal}
        busy={saving || anyUploading}
        title={
          editingProduct ? `Editar ${editingProduct.name}` : "Nuevo Producto"
        }
        subtitle="Configura datos, enlaces y hasta 3 imágenes (optimizadas automáticamente a WebP)."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="prod-code"
                className="block text-xs text-slate-300 mb-1"
              >
                Código único *
              </label>
              <input
                id="prod-code"
                type="text"
                required
                disabled={Boolean(editingProduct)}
                placeholder="kancha"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs disabled:opacity-50"
              />
            </div>
            <div>
              <label
                htmlFor="prod-name"
                className="block text-xs text-slate-300 mb-1"
              >
                Nombre *
              </label>
              <input
                id="prod-name"
                type="text"
                required
                placeholder="Kancha"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="prod-schema"
                className="block text-xs text-slate-300 mb-1"
              >
                Schema BD
              </label>
              <input
                id="prod-schema"
                type="text"
                placeholder="reservas_canchas"
                value={schemaName}
                onChange={(e) => setSchemaName(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="prod-tagline"
                className="block text-xs text-slate-300 mb-1"
              >
                Tagline comercial
              </label>
              <input
                id="prod-tagline"
                type="text"
                placeholder="Reservas deportivas en 3 toques"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="prod-demo"
                className="block text-xs text-slate-300 mb-1"
              >
                URL Demo
              </label>
              <input
                id="prod-demo"
                type="url"
                placeholder="https://kancha.vercel.app"
                value={demoUrl}
                onChange={(e) => setDemoUrl(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="prod-app"
                className="block text-xs text-slate-300 mb-1"
              >
                URL App / Producción
              </label>
              <input
                id="prod-app"
                type="url"
                placeholder="https://app.kancha.pe"
                value={appUrl}
                onChange={(e) => setAppUrl(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="prod-desc"
              className="block text-xs text-slate-300 mb-1"
            >
              Descripción para la web
            </label>
            <textarea
              id="prod-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2 text-base sm:text-xs"
            />
          </div>

          {/* 3 slots de imágenes con compresión WebP + preview */}
          <div className="space-y-2">
            <span className="block text-xs font-mono text-indigo-300">
              Galería del producto (hasta 3 fotos JPG/PNG/WebP, máx. 5MB)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {([0, 1, 2] as const).map((idx) => {
                const preview = localPreviews[idx] || images[idx];
                const isUp = Boolean(uploadingSlots[idx]);
                return (
                  <div
                    key={idx}
                    className="p-2 rounded-xl bg-[#090d16] border border-white/[0.1] space-y-2"
                  >
                    <div className="relative aspect-[16/10] w-full rounded-lg overflow-hidden bg-[#111827] border border-white/[0.08] flex items-center justify-center">
                      {preview ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={preview}
                            alt={`Preview ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => clearSlot(idx)}
                            aria-label={`Quitar foto ${idx + 1}`}
                            className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/80 hover:bg-rose-600 text-white"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </>
                      ) : (
                        <span className="text-[11px] text-slate-400 font-mono">
                          Foto {idx + 1}
                        </span>
                      )}
                      {isUp && (
                        <div className="absolute inset-0 bg-black/75 flex items-center justify-center text-[11px] font-bold text-indigo-300">
                          Optimizando...
                        </div>
                      )}
                    </div>
                    <label
                      className={`w-full py-1.5 rounded-lg bg-indigo-500/15 border border-indigo-400/30 text-xs font-semibold text-indigo-200 flex items-center justify-center gap-1 ${
                        isUp
                          ? "opacity-50 cursor-not-allowed"
                          : "cursor-pointer hover:bg-indigo-500/25"
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {isUp ? "Subiendo..." : `Subir foto ${idx + 1}`}
                      <input
                        type="file"
                        disabled={isUp}
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = "";
                          if (f) handleImageUpload(idx, f);
                        }}
                      />
                    </label>
                    <input
                      type="url"
                      aria-label={`URL de imagen ${idx + 1}`}
                      placeholder={`O pega URL ${idx + 1}`}
                      value={images[idx]}
                      onChange={(e) => {
                        const val = e.target.value;
                        setImages((prev) => {
                          const next: [string, string, string] = [...prev];
                          next[idx] = val;
                          return next;
                        });
                        setLocalPreviews((prev) => {
                          if (prev[idx]?.startsWith("blob:")) {
                            URL.revokeObjectURL(prev[idx]);
                          }
                          const next: [string, string, string] = [...prev];
                          next[idx] = "";
                          return next;
                        });
                      }}
                      className="w-full rounded-lg bg-[#0e131f] border border-white/[0.1] px-2 py-1.5 text-xs"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="prod-status"
                className="block text-xs text-slate-300 mb-1"
              >
                Estado
              </label>
              <select
                id="prod-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductStatus)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              >
                <option value="IN_DEVELOPMENT">Próximamente</option>
                <option value="BETA">Piloto abierto</option>
                <option value="ACTIVE">Disponible hoy</option>
                <option value="ARCHIVED">Archivado</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="prod-from-name"
                className="block text-xs text-slate-300 mb-1"
              >
                Remitente Resend
              </label>
              <input
                id="prod-from-name"
                type="text"
                placeholder="Kancha Reservas"
                value={fromName}
                onChange={(e) => setFromName(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="prod-from-email"
                className="block text-xs text-slate-300 mb-1"
              >
                Correo Resend
              </label>
              <input
                id="prod-from-email"
                type="email"
                placeholder="hola@kancha.pe"
                value={fromEmail}
                onChange={(e) => setFromEmail(e.target.value)}
                className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.08]">
            <div className="flex items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-2">
                <span className="text-slate-300">Color:</span>
                <input
                  type="color"
                  aria-label="Color de marca"
                  value={brandColor}
                  onChange={(e) => setBrandColor(e.target.value)}
                  className="w-7 h-7 rounded bg-transparent cursor-pointer"
                />
              </label>
              <label className="inline-flex items-center gap-2 text-slate-200">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                />
                Publicado en web
              </label>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={saving || anyUploading}
                onClick={closeModal}
                className="px-4 py-2 rounded-xl text-xs bg-white/[0.06] text-slate-200 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving || anyUploading}
                className="px-5 py-2 rounded-xl text-xs font-bold text-white btn-linear-primary disabled:opacity-50"
              >
                {saving
                  ? "Guardando..."
                  : anyUploading
                  ? "Subiendo fotos..."
                  : "Guardar producto"}
              </button>
            </div>
          </div>
        </form>
      </AdminModal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        busy={deleting}
        title={`Eliminar "${deleteTarget?.name || ""}"`}
        description="Esta acción eliminará el producto y sus planes asociados. Si tiene clientes registrados, la base de datos protegerá el borrado."
        confirmLabel="Sí, eliminar"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

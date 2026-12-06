"use client";

import { useState } from "react";
import { Plus, Trash2, Edit3, Users } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import AdminModal from "@/components/admin/AdminModal";
import ConfirmModal from "@/components/admin/ConfirmModal";
import { getInitials } from "@/lib/format";
import type { TeamMember } from "@/types/database";

interface Props {
  team: TeamMember[];
  onRefresh: () => Promise<void>;
  notify: (type: "success" | "error", text: string) => void;
}

export default function TeamTab({ team, onRefresh, notify }: Props) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TeamMember | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TeamMember | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [area, setArea] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setEditing(null);
    setName("");
    setRole("");
    setArea("");
    setDescription("");
    setModalOpen(true);
  }

  function openEdit(m: TeamMember) {
    setEditing(m);
    setName(m.name);
    setRole(m.role);
    setArea(m.area);
    setDescription(m.description || "");
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    const cleanName = name.trim();
    const cleanRole = role.trim();
    const cleanArea = area.trim();
    if (!cleanName || !cleanRole || !cleanArea) {
      notify("error", "Completa nombre, rol y área.");
      return;
    }

    setSaving(true);
    try {
      const supabase = getSupabaseBrowserClient();
      if (editing) {
        const { error } = await supabase
          .from("team_members")
          .update({
            name: cleanName,
            role: cleanRole,
            area: cleanArea,
            description: description.trim() || null,
          })
          .eq("id", editing.id);
        if (error) throw error;
        notify("success", `Integrante "${cleanName}" actualizado.`);
      } else {
        const nextOrder =
          team.reduce((max, m) => Math.max(max, m.sort_order || 0), 0) + 1;
        const { error } = await supabase.from("team_members").insert({
          name: cleanName,
          role: cleanRole,
          area: cleanArea,
          description: description.trim() || null,
          sort_order: nextOrder,
          is_active: true,
        });
        if (error) throw error;
        notify("success", `Integrante "${cleanName}" agregado.`);
      }

      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      notify(
        "error",
        err instanceof Error ? err.message : "No se pudo guardar el integrante."
      );
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase
        .from("team_members")
        .delete()
        .eq("id", deleteTarget.id);
      if (error) throw error;
      notify("success", `Integrante "${deleteTarget.name}" eliminado.`);
      setDeleteTarget(null);
      await onRefresh();
    } catch (err) {
      notify(
        "error",
        err instanceof Error ? err.message : "No se pudo eliminar el integrante."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-white">Equipo</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Integrantes visibles en la página pública <code>/nosotros</code>.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2.5 rounded-xl text-xs font-bold text-white btn-linear-primary inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Nuevo integrante
        </button>
      </div>

      {team.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#0e131f] border border-white/[0.08] text-center space-y-2">
          <Users className="w-8 h-8 text-indigo-400 mx-auto" />
          <p className="text-sm font-bold text-white">
            Aún no hay integrantes registrados
          </p>
          <p className="text-xs text-slate-400">
            Presiona &ldquo;Nuevo integrante&rdquo; para mostrar a tu equipo en{" "}
            <code>/nosotros</code>.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {team.map((m) => (
            <div
              key={m.id}
              className="p-4 rounded-2xl bg-[#0e131f] border border-white/[0.08] flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 font-bold text-xs flex items-center justify-center shrink-0">
                  {getInitials(m.name)}
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm text-white truncate">
                    {m.name}
                  </p>
                  <p className="text-xs text-indigo-300 truncate">{m.role}</p>
                  <p className="text-[11px] text-slate-400 truncate">{m.area}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  aria-label={`Editar a ${m.name}`}
                  onClick={() => openEdit(m)}
                  className="p-1.5 rounded-lg bg-white/[0.06] text-slate-200 hover:bg-white/[0.12]"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Eliminar a ${m.name}`}
                  onClick={() => setDeleteTarget(m)}
                  className="p-1.5 rounded-lg bg-rose-950/40 text-rose-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <AdminModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        busy={saving}
        title={editing ? "Editar Integrante" : "Nuevo Integrante"}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="team-name"
              className="block text-xs text-slate-300 mb-1"
            >
              Nombre *
            </label>
            <input
              id="team-name"
              type="text"
              required
              placeholder="Ej. Abraham Bravo"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
            />
          </div>
          <div>
            <label
              htmlFor="team-role"
              className="block text-xs text-slate-300 mb-1"
            >
              Rol *
            </label>
            <input
              id="team-role"
              type="text"
              required
              placeholder="Ej. Fundador & Ingeniero de Sistemas"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
            />
          </div>
          <div>
            <label
              htmlFor="team-area"
              className="block text-xs text-slate-300 mb-1"
            >
              Área *
            </label>
            <input
              id="team-area"
              type="text"
              required
              placeholder="Ej. Tecnología y Producto"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="w-full rounded-xl bg-[#090d16] border border-white/[0.14] px-3 py-2.5 text-base sm:text-xs"
            />
          </div>
          <div>
            <label
              htmlFor="team-desc"
              className="block text-xs text-slate-300 mb-1"
            >
              Bio breve (opcional)
            </label>
            <textarea
              id="team-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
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
              {saving ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </form>
      </AdminModal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        busy={deleting}
        title={`Eliminar a "${deleteTarget?.name || ""}"`}
        description="Dejará de aparecer en la página pública /nosotros."
        confirmLabel="Sí, eliminar"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

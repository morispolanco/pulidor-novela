"use client";

import { useState } from "react";
import { Save, X } from "lucide-react";

interface SaveVersionModalProps {
  open: boolean;
  busy?: boolean;
  onClose: () => void;
  onSave: (note: string) => Promise<void>;
}

export function SaveVersionModal({
  open,
  busy = false,
  onClose,
  onSave,
}: SaveVersionModalProps) {
  const [note, setNote] = useState("");

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSave(note.trim() || "Punto de control editorial");
    setNote("");
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-tinta/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-version-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-piedra bg-hoja p-6 shadow-flotante">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Save className="h-4 w-4 text-violeta" />
            <h2
              id="save-version-title"
              className="text-base font-semibold text-tinta"
            >
              Guardar versión en el historial
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-tinta/50 hover:bg-pergamino hover:text-tinta"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-1.5 text-xs text-tinta/65">
          Se conservará una copia íntegra del título y los párrafos actuales en
          PostgreSQL para poder restaurarla en cualquier momento.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="version-note"
              className="mb-1 block text-xs font-medium text-tinta"
            >
              Nota de esta versión
            </label>
            <input
              id="version-note"
              type="text"
              autoFocus
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ej.: Depuración léxica y diálogos del primer capítulo"
              className="w-full rounded-xl border border-piedra bg-white px-3.5 py-2 text-sm text-tinta outline-none focus:border-violeta focus:ring-2 focus:ring-violeta/20"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-piedra bg-hoja px-4 py-2 text-xs font-medium text-tinta hover:bg-pergamino"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-violeta px-4 py-2 text-xs font-medium text-white hover:bg-violeta/90 disabled:opacity-60"
            >
              {busy ? "Guardando…" : "Guardar versión"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

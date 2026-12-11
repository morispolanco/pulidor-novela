"use client";

import { useState } from "react";
import { ClipboardPaste, X } from "lucide-react";

interface PasteModalProps {
  open: boolean;
  onClose: () => void;
  onApplyText: (rawText: string, mode: "replace" | "append") => void;
}

export function PasteModal({ open, onClose, onApplyText }: PasteModalProps) {
  const [text, setText] = useState("");
  const [mode, setMode] = useState<"replace" | "append">("replace");

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    onApplyText(text, mode);
    setText("");
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-tinta/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="paste-modal-title"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-piedra bg-hoja p-6 shadow-flotante">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardPaste className="h-4 w-4 text-violeta" />
            <h2
              id="paste-modal-title"
              className="text-base font-semibold text-tinta"
            >
              Pegar manuscrito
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
          Separa los párrafos con una línea en blanco. Puedes sustituir el
          manuscrito abierto o añadir los párrafos al final.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <textarea
            rows={10}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Pega aquí tu capítulo o escena…"
            className="manuscript-serif w-full rounded-xl border border-piedra bg-white p-3.5 text-sm leading-relaxed text-tinta outline-none focus:border-violeta focus:ring-2 focus:ring-violeta/20"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs text-tinta">
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="radio"
                  name="paste-mode"
                  checked={mode === "replace"}
                  onChange={() => setMode("replace")}
                  className="accent-violeta"
                />
                Reemplazar texto actual
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="radio"
                  name="paste-mode"
                  checked={mode === "append"}
                  onChange={() => setMode("append")}
                  className="accent-violeta"
                />
                Añadir al final
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-piedra bg-hoja px-4 py-2 text-xs font-medium text-tinta hover:bg-pergamino"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!text.trim()}
                className="rounded-xl bg-violeta px-4 py-2 text-xs font-medium text-white hover:bg-violeta/90 disabled:opacity-50"
              >
                Aplicar texto
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

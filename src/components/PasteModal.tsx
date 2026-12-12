"use client";

import { useMemo, useRef, useState } from "react";
import { BookOpen, ClipboardPaste, FileText, X } from "lucide-react";
import {
  extractChaptersFromParagraphs,
  splitNovelIntoParagraphsPreservingChapters,
} from "@/lib/chapter-utils";

interface PasteModalProps {
  open: boolean;
  onClose: () => void;
  onApplyText: (
    rawText: string,
    mode: "replace" | "append",
    detectedTitle?: string
  ) => void;
}

export function PasteModal({ open, onClose, onApplyText }: PasteModalProps) {
  const [text, setText] = useState("");
  const [mode, setMode] = useState<"replace" | "append">("replace");
  const [filenameTitle, setFilenameTitle] = useState<string | undefined>(
    undefined
  );
  const fileRef = useRef<HTMLInputElement | null>(null);

  const preview = useMemo(() => {
    if (!text.trim()) return { chapters: [], detectedTitle: undefined };
    const { paragraphs, detectedNovelTitle } =
      splitNovelIntoParagraphsPreservingChapters(text);
    const chapters = extractChaptersFromParagraphs(paragraphs);
    return {
      chapters,
      detectedTitle: detectedNovelTitle || filenameTitle,
    };
  }, [text, filenameTitle]);

  if (!open) return null;

  async function handleSelectFile(file: File) {
    const content = await file.text();
    setText(content);
    const cleanName = file.name.replace(/\.(txt|md|markdown)$/i, "").trim();
    if (cleanName) setFilenameTitle(cleanName);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    onApplyText(text, mode, preview.detectedTitle);
    setText("");
    setFilenameTitle(undefined);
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
              Pegar o cargar manuscrito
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

        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-tinta/65">
            Si tu novela incluye encabezados de capítulo (por ejemplo,{" "}
            <em>Capítulo 1</em>, <em>II.</em>, <em>Prólogo</em> o{" "}
            <code>## Título</code>), se separarán automáticamente.
          </p>
          <input
            ref={fileRef}
            type="file"
            accept=".txt,.md,.markdown,text/plain,text/markdown"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleSelectFile(file);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-piedra bg-white px-2.5 py-1.5 text-xs font-medium text-tinta hover:bg-pergamino"
          >
            <FileText className="h-3.5 w-3.5 text-violeta" />
            Cargar .txt / .md
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <textarea
            rows={11}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              "Pega aquí tu novela completa o capítulo…\n\nCapítulo 1. El comienzo\nPrimer párrafo…\n\nCapítulo 2. El regreso\nSegundo párrafo…"
            }
            className="manuscript-serif w-full rounded-xl border border-piedra bg-white p-3.5 text-sm leading-relaxed text-tinta outline-none focus:border-violeta focus:ring-2 focus:ring-violeta/20"
          />

          {preview.chapters.length > 1 && (
            <div className="rounded-xl border border-violeta/30 bg-violeta/[0.06] px-3.5 py-2.5 text-xs text-tinta">
              <div className="flex items-center gap-1.5 font-semibold text-violeta">
                <BookOpen className="h-3.5 w-3.5" />
                <span>
                  Se detectaron {preview.chapters.length} capítulos (se mostrarán
                  por separado)
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {preview.chapters.slice(0, 8).map((ch) => (
                  <span
                    key={ch.index}
                    className="rounded-md border border-violeta/20 bg-white px-2 py-0.5 text-[11px] text-tinta/80"
                  >
                    {ch.number}. {ch.title}
                  </span>
                ))}
                {preview.chapters.length > 8 && (
                  <span className="px-1 py-0.5 text-[11px] text-tinta/60">
                    +{preview.chapters.length - 8} más…
                  </span>
                )}
              </div>
            </div>
          )}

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
                Reemplazar manuscrito actual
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
                {preview.chapters.length > 1
                  ? `Cargar ${preview.chapters.length} capítulos`
                  : "Aplicar texto"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

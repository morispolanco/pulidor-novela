"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  Copy,
  Download,
  FileCode2,
  FileJson,
  FileText,
  FileType,
  X,
} from "lucide-react";
import type { DetectedChapter } from "@/lib/chapter-utils";

interface ExportModalProps {
  open: boolean;
  chapters: DetectedChapter[];
  initialScope?: "full" | "chapter";
  initialChapterIndex?: number;
  onClose: () => void;
  onExportTxt: () => void;
  onExportMd: () => void;
  onExportJson: () => void;
  onExportPdf: () => void;
  onExportChapterTxt: (chapter: DetectedChapter) => void;
  onExportChapterMd: (chapter: DetectedChapter) => void;
  onExportChapterPdf: (chapter: DetectedChapter) => void;
  onCopyChapter: (chapter: DetectedChapter) => void;
}

export function ExportModal({
  open,
  chapters,
  initialScope = "full",
  initialChapterIndex = 0,
  onClose,
  onExportTxt,
  onExportMd,
  onExportJson,
  onExportPdf,
  onExportChapterTxt,
  onExportChapterMd,
  onExportChapterPdf,
  onCopyChapter,
}: ExportModalProps) {
  const hasMultipleChapters = chapters.length > 1;
  const [scope, setScope] = useState<"full" | "chapter">(initialScope);
  const [selectedChapterIdx, setSelectedChapterIdx] =
    useState<number>(initialChapterIndex);

  useEffect(() => {
    if (open) {
      setScope(hasMultipleChapters ? initialScope : "full");
      setSelectedChapterIdx(
        Math.max(0, Math.min(initialChapterIndex, Math.max(0, chapters.length - 1)))
      );
    }
  }, [open, initialScope, initialChapterIndex, hasMultipleChapters, chapters.length]);

  if (!open) return null;

  const activeChapter =
    chapters[
      Math.max(0, Math.min(selectedChapterIdx, Math.max(0, chapters.length - 1)))
    ] ?? null;

  const fullOptions = [
    {
      title: "Texto plano (.txt)",
      desc: "Manuscrito completo en UTF-8 con separación de párrafos.",
      icon: FileText,
      action: onExportTxt,
    },
    {
      title: "Markdown (.md)",
      desc: "Título en formato de oración y párrafos listos para edición.",
      icon: FileCode2,
      action: onExportMd,
    },
    {
      title: "Respaldo completo (.json)",
      desc: "Incluye manuscrito, subrayados, historial de versiones y pruebas de cierre.",
      icon: FileJson,
      action: onExportJson,
    },
    {
      title: "PDF vectorial (.pdf)",
      desc: "Tamaño Carta (612 × 792 pt), tipografía Times, márgenes de 72 pt y numeración de páginas.",
      icon: FileType,
      action: onExportPdf,
    },
  ];

  const chapterOptions = activeChapter
    ? [
        {
          title: "Capítulo en texto plano (.txt)",
          desc: `Descarga únicamente «${activeChapter.title}» (${activeChapter.wordCount} palabras).`,
          icon: FileText,
          action: () => onExportChapterTxt(activeChapter),
        },
        {
          title: "Capítulo en Markdown (.md)",
          desc: `Encabezado y párrafos de «${activeChapter.title}» listos para edición.`,
          icon: FileCode2,
          action: () => onExportChapterMd(activeChapter),
        },
        {
          title: "Capítulo en PDF vectorial (.pdf)",
          desc: `PDF individual en tamaño Carta (Times, márgenes de 72 pt) solo con este capítulo.`,
          icon: FileType,
          action: () => onExportChapterPdf(activeChapter),
        },
        {
          title: "Copiar capítulo al portapapeles",
          desc: `Copia el texto completo de «${activeChapter.title}» para pegarlo en otro editor.`,
          icon: Copy,
          action: () => onCopyChapter(activeChapter),
        },
      ]
    : [];

  const options = scope === "chapter" && activeChapter ? chapterOptions : fullOptions;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-tinta/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-piedra bg-hoja p-6 shadow-flotante">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Download className="h-4 w-4 text-violeta" />
            <h2
              id="export-modal-title"
              className="text-base font-semibold text-tinta"
            >
              {scope === "chapter" ? "Exportar capítulo por separado" : "Exportar manuscrito"}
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

        {hasMultipleChapters && (
          <div className="mt-4 space-y-2.5 rounded-xl border border-piedra bg-pergamino/45 p-3">
            <div className="inline-flex w-full rounded-lg border border-piedra bg-white p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setScope("chapter")}
                className={`flex-1 rounded-md px-3 py-1.5 font-medium transition ${
                  scope === "chapter"
                    ? "bg-violeta text-white shadow-sm"
                    : "text-tinta/70 hover:text-tinta"
                }`}
              >
                Capítulo individual
              </button>
              <button
                type="button"
                onClick={() => setScope("full")}
                className={`flex-1 rounded-md px-3 py-1.5 font-medium transition ${
                  scope === "full"
                    ? "bg-violeta text-white shadow-sm"
                    : "text-tinta/70 hover:text-tinta"
                }`}
              >
                Novela completa ({chapters.length} cap.)
              </button>
            </div>

            {scope === "chapter" && (
              <div>
                <label
                  htmlFor="export-chapter-select"
                  className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-tinta/70"
                >
                  <BookOpen className="h-3.5 w-3.5 text-violeta" />
                  Capítulo a exportar:
                </label>
                <select
                  id="export-chapter-select"
                  value={selectedChapterIdx}
                  onChange={(e) => setSelectedChapterIdx(Number(e.target.value))}
                  className="w-full rounded-lg border border-piedra bg-white px-3 py-2 text-xs text-tinta outline-none focus:border-violeta"
                >
                  {chapters.map((ch) => (
                    <option key={ch.index} value={ch.index}>
                      {ch.number}. {ch.title} ({ch.wordCount} palabras)
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        <div className="mt-4 space-y-2.5">
          {options.map((opt) => {
            const Icon = opt.icon;
            return (
              <button
                key={opt.title}
                type="button"
                onClick={() => {
                  opt.action();
                  onClose();
                }}
                className="flex w-full items-start gap-3 rounded-xl border border-piedra bg-white p-3.5 text-left transition hover:border-violeta/50 hover:bg-pergamino/40"
              >
                <div className="mt-0.5 rounded-lg bg-violeta/10 p-2 text-violeta">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-tinta">{opt.title}</p>
                  <p className="mt-0.5 text-xs text-tinta/65">{opt.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

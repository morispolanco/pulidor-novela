"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BookCheck,
  CheckSquare,
  Copy,
  Download,
  FileCode2,
  FileText,
  FileType,
  Save,
  Square,
  X,
} from "lucide-react";
import {
  buildIntegratedManuscript,
  type DetectedChapter,
  type IntegratedExportOptions,
} from "@/lib/chapter-utils";

interface IntegrateNovelModalProps {
  open: boolean;
  title: string;
  paragraphs: string[];
  chapters: DetectedChapter[];
  onCopyIntegrated: (text: string) => void;
  onDownloadIntegratedTxt: (text: string) => void;
  onDownloadIntegratedMd: (text: string) => void;
  onExportIntegratedPdf: (integratedParagraphs: string[]) => void;
  onApplyReorderedChapters: (newParagraphs: string[]) => void;
  onClose: () => void;
}

export function IntegrateNovelModal({
  open,
  title,
  paragraphs,
  chapters,
  onCopyIntegrated,
  onDownloadIntegratedTxt,
  onDownloadIntegratedMd,
  onExportIntegratedPdf,
  onApplyReorderedChapters,
  onClose,
}: IntegrateNovelModalProps) {
  const [ordered, setOrdered] = useState<DetectedChapter[]>(chapters);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(
    () => new Set(chapters.map((c) => c.index))
  );
  const [includeNovelTitle, setIncludeNovelTitle] = useState(true);
  const [separator, setSeparator] =
    useState<IntegratedExportOptions["separator"]>("blank");
  const [orderChanged, setOrderChanged] = useState(false);

  useEffect(() => {
    if (open) {
      setOrdered(chapters);
      setSelectedIndices(new Set(chapters.map((c) => c.index)));
      setOrderChanged(false);
    }
  }, [open, chapters]);

  const included = useMemo(
    () => ordered.filter((c) => selectedIndices.has(c.index)),
    [ordered, selectedIndices]
  );

  const integratedTxt = useMemo(
    () =>
      buildIntegratedManuscript(title, paragraphs, included, {
        format: "txt",
        includeNovelTitle,
        separator,
      }),
    [title, paragraphs, included, includeNovelTitle, separator]
  );

  const integratedMd = useMemo(
    () =>
      buildIntegratedManuscript(title, paragraphs, included, {
        format: "md",
        includeNovelTitle,
        separator,
      }),
    [title, paragraphs, included, includeNovelTitle, separator]
  );

  const totalWords = useMemo(
    () => included.reduce((acc, c) => acc + c.wordCount, 0),
    [included]
  );

  if (!open) return null;

  function toggleChapter(originalIdx: number) {
    setSelectedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(originalIdx)) next.delete(originalIdx);
      else next.add(originalIdx);
      return next;
    });
  }

  function moveChapter(pos: number, direction: -1 | 1) {
    const target = pos + direction;
    if (target < 0 || target >= ordered.length) return;
    setOrdered((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(pos, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
    setOrderChanged(true);
  }

  function handleSaveOrder() {
    const rebuilt: string[] = [];
    for (const ch of ordered) {
      rebuilt.push(...paragraphs.slice(ch.startParagraph, ch.endParagraph));
    }
    onApplyReorderedChapters(rebuilt);
    setOrderChanged(false);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-tinta/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="integrate-novel-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-piedra bg-hoja shadow-flotante">
        <div className="flex items-center justify-between border-b border-piedra px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violeta/12 text-violeta">
              <BookCheck className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="integrate-novel-modal-title"
                className="text-base font-semibold text-tinta"
              >
                Integrar capítulos en novela completa
              </h2>
              <p className="text-xs text-tinta/60">
                Ensambla todos los capítulos pulidos en un solo manuscrito
                continuo para revisar, copiar o exportar.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-tinta/50 hover:bg-pergamino hover:text-tinta"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-6 lg:grid-cols-12">
          {/* Selección y orden de capítulos */}
          <div className="flex flex-col space-y-3 lg:col-span-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-tinta">
                Capítulos ({included.length}/{ordered.length})
              </span>
              <button
                type="button"
                onClick={() => {
                  if (selectedIndices.size === ordered.length) {
                    setSelectedIndices(new Set());
                  } else {
                    setSelectedIndices(new Set(ordered.map((c) => c.index)));
                  }
                }}
                className="text-[11px] font-medium text-violeta hover:underline"
              >
                {selectedIndices.size === ordered.length
                  ? "Deseleccionar todos"
                  : "Seleccionar todos"}
              </button>
            </div>

            <div className="max-h-[290px] space-y-1.5 overflow-y-auto pr-1">
              {ordered.map((ch, pos) => {
                const checked = selectedIndices.has(ch.index);
                return (
                  <div
                    key={`${ch.index}-${ch.startParagraph}`}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-xs transition ${
                      checked
                        ? "border-violeta/45 bg-violeta/5"
                        : "border-piedra bg-white opacity-60"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleChapter(ch.index)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      {checked ? (
                        <CheckSquare className="h-4 w-4 shrink-0 text-violeta" />
                      ) : (
                        <Square className="h-4 w-4 shrink-0 text-tinta/40" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-medium text-tinta">
                          {pos + 1}. {ch.title}
                        </p>
                        <p className="text-[10px] text-tinta/55">
                          {ch.wordCount.toLocaleString("es-GT")} pal. ·{" "}
                          {ch.paragraphCount} párr.
                        </p>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        disabled={pos === 0}
                        onClick={() => moveChapter(pos, -1)}
                        className="rounded p-1 text-tinta/55 hover:bg-pergamino hover:text-tinta disabled:opacity-30"
                        title="Subir capítulo"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={pos === ordered.length - 1}
                        onClick={() => moveChapter(pos, 1)}
                        className="rounded p-1 text-tinta/55 hover:bg-pergamino hover:text-tinta disabled:opacity-30"
                        title="Bajar capítulo"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {orderChanged && (
              <button
                type="button"
                onClick={handleSaveOrder}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-violeta/40 bg-violeta/8 px-3 py-2 text-xs font-medium text-violeta hover:bg-violeta/15"
              >
                <Save className="h-3.5 w-3.5" />
                Aplicar nuevo orden al manuscrito
              </button>
            )}

            <div className="space-y-2 rounded-xl border border-piedra bg-pergamino/45 p-3 text-xs">
              <p className="font-semibold text-tinta">Formato integrado</p>
              <label className="flex cursor-pointer items-center gap-2 text-tinta/85">
                <input
                  type="checkbox"
                  checked={includeNovelTitle}
                  onChange={(e) => setIncludeNovelTitle(e.target.checked)}
                  className="accent-violeta"
                />
                Incluir título de la novela al inicio
              </label>
              <div>
                <label className="block text-[11px] text-tinta/70">
                  Separador entre capítulos
                </label>
                <select
                  value={separator}
                  onChange={(e) =>
                    setSeparator(
                      e.target.value as IntegratedExportOptions["separator"]
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-piedra bg-white px-2.5 py-1.5 text-xs text-tinta outline-none focus:border-violeta"
                >
                  <option value="blank">Doble salto de párrafo</option>
                  <option value="asterisms">Asterismo (* * *)</option>
                  <option value="rule">Línea separadora (---)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Vista integrada continua */}
          <div className="flex flex-col rounded-xl border border-piedra bg-white lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-piedra bg-pergamino/35 px-4 py-2.5 text-xs">
              <span className="font-semibold text-tinta">
                Novela integrada · {included.length} capítulo
                {included.length === 1 ? "" : "s"} ·{" "}
                {totalWords.toLocaleString("es-GT")} palabras
              </span>
              <button
                type="button"
                disabled={included.length === 0}
                onClick={() => onCopyIntegrated(integratedTxt.text)}
                className="inline-flex items-center gap-1 rounded-lg border border-piedra bg-white px-2.5 py-1 text-[11px] font-medium text-tinta hover:bg-pergamino disabled:opacity-45"
              >
                <Copy className="h-3 w-3 text-violeta" />
                Copiar novela integrada
              </button>
            </div>

            <div className="manuscript-serif max-h-[430px] flex-1 overflow-y-auto whitespace-pre-wrap p-5 text-[15px] leading-[1.8] text-tinta">
              {included.length === 0 ? (
                <p className="text-center text-sm italic text-tinta/50">
                  Selecciona al menos un capítulo para previsualizar la novela
                  integrada.
                </p>
              ) : (
                integratedTxt.text
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-piedra bg-pergamino/40 px-6 py-3.5">
          <span className="inline-flex items-center gap-1.5 text-xs text-tinta/65">
            <Download className="h-3.5 w-3.5 text-violeta" />
            Exportar novela integrada:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={included.length === 0}
              onClick={() => onDownloadIntegratedTxt(integratedTxt.text)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-piedra bg-white px-3.5 py-2 text-xs font-medium text-tinta hover:bg-pergamino disabled:opacity-45"
            >
              <FileText className="h-3.5 w-3.5 text-violeta" />
              Descargar .txt
            </button>
            <button
              type="button"
              disabled={included.length === 0}
              onClick={() => onDownloadIntegratedMd(integratedMd.text)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-piedra bg-white px-3.5 py-2 text-xs font-medium text-tinta hover:bg-pergamino disabled:opacity-45"
            >
              <FileCode2 className="h-3.5 w-3.5 text-violeta" />
              Descargar .md
            </button>
            <button
              type="button"
              disabled={included.length === 0}
              onClick={() => onExportIntegratedPdf(integratedTxt.paragraphs)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-violeta px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-violeta/90 disabled:opacity-45"
            >
              <FileType className="h-3.5 w-3.5" />
              PDF vectorial (.pdf)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

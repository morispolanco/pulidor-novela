"use client";

import { useEffect, useRef, useState } from "react";
import {
  Undo2,
  Redo2,
  Highlighter,
  FileEdit,
  Sparkles,
  Plus,
  Trash2,
  CheckSquare,
  Square,
  Layers,
  X,
  BookOpen,
  BookCheck,
  ChevronLeft,
  ChevronRight,
  List,
  Download,
} from "lucide-react";
import type { HighlightItem } from "@/types/editorial";
import {
  isChapterHeadingLine,
  type DetectedChapter,
} from "@/lib/chapter-utils";
import { FloatingToolbar, type FloatingAction } from "@/components/FloatingToolbar";

interface PendingSelection {
  paragraphIndex: number;
  start: number;
  end: number;
  text: string;
  top: number;
  left: number;
}

interface PendingMultiParagraphSelection {
  firstIndex: number;
  secondIndex: number;
  top: number;
  left: number;
}

interface ManuscriptColumnProps {
  title: string;
  paragraphs: string[];
  highlights: HighlightItem[];
  activeHighlightId: string | null;
  lastParagraphIndex: number;
  selectedParagraphIndices: number[];
  wordCount: number;
  appliedCount: number;
  undoCount: number;
  redoCount: number;
  lastUndoLabel?: string;
  lastRedoLabel?: string;
  editorMode: "highlight" | "edit";
  chapters: DetectedChapter[];
  chapterViewMode: "chapters" | "integrated";
  activeChapterIndex: number;
  onChangeChapterViewMode: (mode: "chapters" | "integrated") => void;
  onSelectChapterIndex: (index: number) => void;
  onOpenIntegrateModal: () => void;
  onOpenExportChapter: (chapterIndex: number) => void;
  onChangeTitle: (nextTitle: string) => void;
  onChangeEditorMode: (mode: "highlight" | "edit") => void;
  onUndo: () => void;
  onRedo: () => void;
  onLoadSample: () => void;
  onSelectHighlight: (highlight: HighlightItem) => void;
  onSelectionAction: (
    selection: { paragraphIndex: number; start: number; end: number; text: string },
    action: FloatingAction
  ) => void;
  onToggleSelectParagraph: (index: number) => void;
  onClearSelectedParagraphs: () => void;
  onProposeSceneBetween: (firstIndex: number, secondIndex: number) => void;
  onUpdateParagraph: (index: number, nextText: string) => void;
  onAddParagraph: () => void;
  onDeleteParagraph: (index: number) => void;
  onFocusParagraph: (index: number) => void;
}

interface TextSegment {
  text: string;
  highlight?: HighlightItem;
}

function buildParagraphSegments(
  paragraphText: string,
  paragraphHighlights: HighlightItem[]
): TextSegment[] {
  if (paragraphHighlights.length === 0) {
    return [{ text: paragraphText }];
  }

  const sorted = [...paragraphHighlights]
    .filter((h) => h.end > h.start && h.start < paragraphText.length)
    .sort((a, b) => a.start - b.start || b.end - a.end);

  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const h of sorted) {
    const start = Math.max(0, Math.min(h.start, paragraphText.length));
    const end = Math.max(start, Math.min(h.end, paragraphText.length));
    if (start < cursor) continue;

    if (start > cursor) {
      segments.push({ text: paragraphText.slice(cursor, start) });
    }
    segments.push({
      text: paragraphText.slice(start, end),
      highlight: h,
    });
    cursor = end;
  }

  if (cursor < paragraphText.length) {
    segments.push({ text: paragraphText.slice(cursor) });
  }

  return segments;
}

function getCharacterOffsetWithin(
  container: Node,
  targetNode: Node,
  offset: number
): number {
  const range = document.createRange();
  range.selectNodeContents(container);
  range.setEnd(targetNode, offset);
  return range.toString().length;
}

export function ManuscriptColumn({
  title,
  paragraphs,
  highlights,
  activeHighlightId,
  lastParagraphIndex,
  selectedParagraphIndices,
  wordCount,
  appliedCount,
  undoCount,
  redoCount,
  lastUndoLabel,
  lastRedoLabel,
  editorMode,
  chapters,
  chapterViewMode,
  activeChapterIndex,
  onChangeChapterViewMode,
  onSelectChapterIndex,
  onOpenIntegrateModal,
  onOpenExportChapter,
  onChangeTitle,
  onChangeEditorMode,
  onUndo,
  onRedo,
  onLoadSample,
  onSelectHighlight,
  onSelectionAction,
  onToggleSelectParagraph,
  onClearSelectedParagraphs,
  onProposeSceneBetween,
  onUpdateParagraph,
  onAddParagraph,
  onDeleteParagraph,
  onFocusParagraph,
}: ManuscriptColumnProps) {
  const [showChapterIndex, setShowChapterIndex] = useState(false);
  const [pendingSelection, setPendingSelection] =
    useState<PendingSelection | null>(null);
  const [pendingMultiSelection, setPendingMultiSelection] =
    useState<PendingMultiParagraphSelection | null>(null);
  const paragraphRefs = useRef<Map<number, HTMLElement>>(new Map());
  const didInitialScrollRef = useRef(false);

  useEffect(() => {
    if (didInitialScrollRef.current) return;
    if (lastParagraphIndex > 0) {
      const el = paragraphRefs.current.get(lastParagraphIndex);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        didInitialScrollRef.current = true;
      }
    }
  }, [lastParagraphIndex, paragraphs.length]);

  useEffect(() => {
    function handleClear() {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) {
        setPendingSelection(null);
        setPendingMultiSelection(null);
      }
    }
    document.addEventListener("selectionchange", handleClear);
    return () => document.removeEventListener("selectionchange", handleClear);
  }, []);

  function findParagraphIndexForNode(node: Node): number | null {
    for (const [idx, el] of paragraphRefs.current.entries()) {
      if (el === node || el.contains(node)) {
        return idx;
      }
    }
    return null;
  }

  function handleManuscriptMouseUp() {
    if (editorMode !== "highlight") return;

    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      setPendingSelection(null);
      setPendingMultiSelection(null);
      return;
    }

    const range = sel.getRangeAt(0);
    const startIdx = findParagraphIndexForNode(range.startContainer);
    const endIdx = findParagraphIndexForNode(range.endContainer);

    if (startIdx === null || endIdx === null) {
      setPendingSelection(null);
      setPendingMultiSelection(null);
      return;
    }

    const rect = range.getBoundingClientRect();
    const clampedLeft = Math.max(
      170,
      Math.min(window.innerWidth - 170, rect.left + rect.width / 2)
    );
    const clampedTop = Math.max(64, rect.top - 10);

    // Selección que cruza dos párrafos -> proponer escena intermedia
    if (startIdx !== endIdx) {
      const firstIndex = Math.min(startIdx, endIdx);
      const secondIndex = Math.max(startIdx, endIdx);
      setPendingSelection(null);
      setPendingMultiSelection({
        firstIndex,
        secondIndex,
        top: clampedTop,
        left: clampedLeft,
      });
      onFocusParagraph(firstIndex);
      return;
    }

    // Selección dentro de un solo párrafo
    const container = paragraphRefs.current.get(startIdx);
    if (!container) return;

    const rawStart = getCharacterOffsetWithin(
      container,
      range.startContainer,
      range.startOffset
    );
    const rawEnd = getCharacterOffsetWithin(
      container,
      range.endContainer,
      range.endOffset
    );

    const paragraphText = paragraphs[startIdx] ?? "";
    let start = Math.max(0, Math.min(rawStart, rawEnd));
    let end = Math.min(paragraphText.length, Math.max(rawStart, rawEnd));

    while (start < end && /\s/.test(paragraphText[start])) start++;
    while (end > start && /\s/.test(paragraphText[end - 1])) end--;

    const selectedText = paragraphText.slice(start, end);
    if (selectedText.length < 2) {
      setPendingSelection(null);
      setPendingMultiSelection(null);
      return;
    }

    setPendingMultiSelection(null);
    onFocusParagraph(startIdx);
    setPendingSelection({
      paragraphIndex: startIdx,
      start,
      end,
      text: selectedText,
      top: clampedTop,
      left: clampedLeft,
    });
  }

  function handleToolbarAction(action: FloatingAction) {
    if (!pendingSelection) return;
    const { paragraphIndex, start, end, text } = pendingSelection;
    window.getSelection()?.removeAllRanges();
    setPendingSelection(null);
    onSelectionAction({ paragraphIndex, start, end, text }, action);
  }

  const sortedSelectedPair =
    selectedParagraphIndices.length === 2
      ? [...selectedParagraphIndices].sort((a, b) => a - b)
      : null;

  const hasMultipleChapters = chapters.length > 1;
  const safeChapterIdx = Math.max(
    0,
    Math.min(activeChapterIndex, Math.max(0, chapters.length - 1))
  );
  const activeChapter = hasMultipleChapters ? chapters[safeChapterIdx] : null;
  const visibleEntries =
    hasMultipleChapters && chapterViewMode === "chapters" && activeChapter
      ? paragraphs
          .slice(activeChapter.startParagraph, activeChapter.endParagraph)
          .map((paragraph, offset) => ({
            paragraph,
            idx: activeChapter.startParagraph + offset,
          }))
      : paragraphs.map((paragraph, idx) => ({ paragraph, idx }));

  return (
    <section className="lg:col-span-7">
      <div className="rounded-2xl border border-piedra bg-hoja shadow-hoja">
        {/* Cabecera del manuscrito */}
        <div className="border-b border-piedra px-5 py-4 sm:px-7">
          <input
            type="text"
            value={title}
            onChange={(e) => onChangeTitle(e.target.value)}
            aria-label="Título del manuscrito"
            placeholder="Título del manuscrito…"
            className="manuscript-serif w-full bg-transparent text-xl font-semibold tracking-tight text-tinta outline-none placeholder:text-tinta/35 sm:text-2xl"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-tinta/65">
              <span className="rounded-full border border-piedra bg-pergamino/70 px-2.5 py-0.5 font-medium text-tinta">
                {wordCount} palabras
              </span>
              <span className="rounded-full border border-piedra bg-pergamino/70 px-2.5 py-0.5">
                {paragraphs.length} párrafos
              </span>
              <span className="rounded-full border border-emerald-200 bg-salvia/75 px-2.5 py-0.5 font-medium text-emerald-900">
                {appliedCount} mejoras aplicadas
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <div className="inline-flex items-center rounded-lg border border-piedra bg-white">
                <button
                  type="button"
                  onClick={onUndo}
                  disabled={undoCount === 0}
                  className="inline-flex items-center gap-1 rounded-l-lg px-2.5 py-1.5 text-xs font-medium text-tinta transition hover:bg-pergamino disabled:cursor-not-allowed disabled:opacity-45"
                  title={
                    lastUndoLabel
                      ? `Deshacer: ${lastUndoLabel} (Ctrl+Z)`
                      : "Deshacer último cambio (Ctrl+Z)"
                  }
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  <span>Deshacer</span>
                  {undoCount > 0 && (
                    <span className="text-[10px] text-tinta/55">({undoCount})</span>
                  )}
                </button>
                <span className="h-4 w-px bg-piedra" aria-hidden="true" />
                <button
                  type="button"
                  onClick={onRedo}
                  disabled={redoCount === 0}
                  className="inline-flex items-center gap-1 rounded-r-lg px-2 py-1.5 text-xs font-medium text-tinta transition hover:bg-pergamino disabled:cursor-not-allowed disabled:opacity-45"
                  title={
                    lastRedoLabel
                      ? `Rehacer: ${lastRedoLabel} (Ctrl+Y)`
                      : "Rehacer cambio (Ctrl+Y)"
                  }
                  aria-label="Rehacer cambio"
                >
                  <Redo2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Rehacer</span>
                  {redoCount > 0 && (
                    <span className="text-[10px] text-tinta/55">({redoCount})</span>
                  )}
                </button>
              </div>

              <div className="inline-flex rounded-lg border border-piedra bg-pergamino p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setPendingSelection(null);
                    setPendingMultiSelection(null);
                    onChangeEditorMode("highlight");
                  }}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    editorMode === "highlight"
                      ? "bg-hoja text-tinta shadow-sm"
                      : "text-tinta/65 hover:text-tinta"
                  }`}
                >
                  <Highlighter className="h-3.5 w-3.5 text-violeta" />
                  Subrayar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPendingSelection(null);
                    setPendingMultiSelection(null);
                    onChangeEditorMode("edit");
                  }}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    editorMode === "edit"
                      ? "bg-hoja text-tinta shadow-sm"
                      : "text-tinta/65 hover:text-tinta"
                  }`}
                >
                  <FileEdit className="h-3.5 w-3.5 text-violeta" />
                  Editar texto
                </button>
              </div>

              <button
                type="button"
                onClick={onLoadSample}
                className="inline-flex items-center gap-1 rounded-lg border border-violeta/30 bg-violeta/10 px-2.5 py-1.5 text-xs font-medium text-violeta transition hover:bg-violeta/15"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Probar ejemplo
              </button>
            </div>
          </div>
        </div>

        {/* Barra de capítulos cuando la novela tiene 2 o más capítulos */}
        {hasMultipleChapters && (
          <div className="border-b border-piedra bg-pergamino/55 px-5 py-3 sm:px-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex rounded-lg border border-piedra bg-hoja p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => onChangeChapterViewMode("chapters")}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
                      chapterViewMode === "chapters"
                        ? "bg-violeta text-white shadow-sm"
                        : "text-tinta/70 hover:text-tinta"
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Por capítulos ({chapters.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowChapterIndex(false);
                      onChangeChapterViewMode("integrated");
                    }}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
                      chapterViewMode === "integrated"
                        ? "bg-violeta text-white shadow-sm"
                        : "text-tinta/70 hover:text-tinta"
                    }`}
                  >
                    <BookCheck className="h-3.5 w-3.5" />
                    Vista integrada
                  </button>
                </div>

                {chapterViewMode === "chapters" && (
                  <button
                    type="button"
                    onClick={() => setShowChapterIndex((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                      showChapterIndex
                        ? "border-violeta bg-violeta/12 text-violeta"
                        : "border-piedra bg-white text-tinta/75 hover:bg-hoja hover:text-tinta"
                    }`}
                  >
                    <List className="h-3.5 w-3.5" />
                    Índice
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {chapterViewMode === "chapters" && (
                  <div className="inline-flex items-center rounded-lg border border-piedra bg-white">
                    <button
                      type="button"
                      disabled={safeChapterIdx <= 0}
                      onClick={() => onSelectChapterIndex(safeChapterIdx - 1)}
                      className="rounded-l-lg p-1.5 text-tinta/65 hover:bg-pergamino hover:text-tinta disabled:opacity-30"
                      title="Capítulo anterior"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <span className="px-2 text-[11px] font-medium text-tinta/75">
                      {safeChapterIdx + 1} / {chapters.length}
                    </span>
                    <button
                      type="button"
                      disabled={safeChapterIdx >= chapters.length - 1}
                      onClick={() => onSelectChapterIndex(safeChapterIdx + 1)}
                      className="rounded-r-lg p-1.5 text-tinta/65 hover:bg-pergamino hover:text-tinta disabled:opacity-30"
                      title="Capítulo siguiente"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {chapterViewMode === "chapters" && (
                  <button
                    type="button"
                    onClick={() => onOpenExportChapter(safeChapterIdx)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-piedra bg-white px-2.5 py-1.5 text-xs font-medium text-tinta transition hover:border-violeta/45 hover:bg-pergamino"
                    title="Exportar únicamente este capítulo (.txt, .md o .pdf)"
                  >
                    <Download className="h-3.5 w-3.5 text-violeta" />
                    Exportar capítulo
                  </button>
                )}

                <button
                  type="button"
                  onClick={onOpenIntegrateModal}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-violeta px-3 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-violeta/90"
                  title="Ensamblar, reordenar, copiar o exportar todos los capítulos como novela completa"
                >
                  <BookCheck className="h-3.5 w-3.5" />
                  Integrar novela
                </button>
              </div>
            </div>

            {chapterViewMode === "chapters" && (
              <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {chapters.map((ch) => {
                  const isCurrent = ch.index === safeChapterIdx;
                  const chApplied = highlights.filter(
                    (h) =>
                      h.status === "applied" &&
                      h.paragraphIndex >= ch.startParagraph &&
                      h.paragraphIndex < ch.endParagraph
                  ).length;
                  return (
                    <button
                      key={`${ch.index}-${ch.startParagraph}`}
                      type="button"
                      onClick={() => {
                        onSelectChapterIndex(ch.index);
                        setShowChapterIndex(false);
                      }}
                      title={`${ch.title} — ${ch.wordCount} palabras`}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                        isCurrent
                          ? "border-violeta bg-violeta text-white shadow-sm"
                          : "border-piedra bg-white text-tinta/75 hover:bg-hoja hover:text-tinta"
                      }`}
                    >
                      <span className="max-w-[175px] truncate">{ch.title}</span>
                      {chApplied > 0 && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                            isCurrent
                              ? "bg-white/20 text-white"
                              : "bg-salvia text-emerald-900"
                          }`}
                        >
                          {chApplied}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {chapterViewMode === "chapters" && showChapterIndex && (
              <div className="mt-2.5 grid max-h-[240px] grid-cols-1 gap-2 overflow-y-auto rounded-xl border border-piedra bg-hoja p-3 sm:grid-cols-2">
                {chapters.map((ch) => {
                  const isCurrent = ch.index === safeChapterIdx;
                  const chHighlights = highlights.filter(
                    (h) =>
                      h.paragraphIndex >= ch.startParagraph &&
                      h.paragraphIndex < ch.endParagraph
                  );
                  return (
                    <div
                      key={`idx-${ch.index}-${ch.startParagraph}`}
                      className={`flex items-start justify-between gap-2 rounded-xl border p-2.5 text-xs transition ${
                        isCurrent
                          ? "border-violeta bg-violeta/[0.06]"
                          : "border-piedra bg-white hover:border-violeta/40"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectChapterIndex(ch.index);
                          setShowChapterIndex(false);
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-semibold text-tinta">
                            {ch.number}. {ch.title}
                          </span>
                          <span className="shrink-0 text-[10px] text-tinta/55">
                            {ch.wordCount} pal.
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-tinta/60">
                          {ch.paragraphCount} párrafo(s) · {chHighlights.length}{" "}
                          subrayado(s)
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenExportChapter(ch.index)}
                        className="shrink-0 rounded-lg p-1.5 text-tinta/50 transition hover:bg-pergamino hover:text-violeta"
                        title={`Exportar «${ch.title}» por separado`}
                        aria-label={`Exportar ${ch.title}`}
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Ayuda contextual */}
        <div className="border-b border-piedra/70 bg-pergamino/45 px-5 py-2 text-[11px] text-tinta/65 sm:px-7">
          {editorMode === "highlight"
            ? "Modo subrayar: arrastra sobre una frase para abrir la barra editorial, o selecciona dos párrafos (arrastrando o marcando sus casillas) para proponer una escena intermedia."
            : "Modo editar texto: modifica libremente cada párrafo en serifa; los cambios se sincronizan automáticamente."}
        </div>

        {/* Barra contextual cuando hay 2 párrafos seleccionados */}
        {editorMode === "highlight" && sortedSelectedPair && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-violeta/25 bg-violeta/[0.06] px-5 py-2.5 sm:px-7">
            <div className="flex items-center gap-2 text-xs text-tinta">
              <Layers className="h-4 w-4 text-violeta" />
              <span>
                Seleccionados{" "}
                <strong>Párrafo {sortedSelectedPair[0] + 1}</strong> y{" "}
                <strong>Párrafo {sortedSelectedPair[1] + 1}</strong> para
                insertar una escena intermedia.
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onProposeSceneBetween(
                    sortedSelectedPair[0],
                    sortedSelectedPair[1]
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-violeta px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-violeta/90"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Proponer escena entre párrafos
              </button>
              <button
                type="button"
                onClick={onClearSelectedParagraphs}
                className="inline-flex items-center gap-1 rounded-lg border border-piedra bg-hoja px-2.5 py-1.5 text-xs font-medium text-tinta hover:bg-pergamino"
              >
                <X className="h-3.5 w-3.5" />
                Limpiar
              </button>
            </div>
          </div>
        )}

        {/* Cuerpo de párrafos */}
        <div
          onMouseUp={handleManuscriptMouseUp}
          className="space-y-5 px-5 py-6 sm:px-8 sm:py-7"
        >
          {visibleEntries.map(({ paragraph, idx }) => {
            const isHeading = isChapterHeadingLine(paragraph);
            const pHighlights = highlights.filter(
              (h) => h.paragraphIndex === idx
            );
            const isLastConsulted = idx === lastParagraphIndex;
            const isSelectedForBridge = selectedParagraphIndices.includes(idx);

            if (editorMode === "edit") {
              return (
                <div
                  key={idx}
                  className="group relative rounded-xl border border-piedra bg-white p-3 transition focus-within:border-violeta/60"
                >
                  <div className="mb-1.5 flex items-center justify-between text-[11px] text-tinta/45">
                    <span>Párrafo {idx + 1}</span>
                    {paragraphs.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteParagraph(idx)}
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-tinta/45 hover:bg-red-50 hover:text-red-700"
                        title="Eliminar párrafo"
                      >
                        <Trash2 className="h-3 w-3" />
                        Quitar
                      </button>
                    )}
                  </div>
                  <textarea
                    rows={Math.max(3, Math.ceil(paragraph.length / 85))}
                    value={paragraph}
                    onFocus={() => onFocusParagraph(idx)}
                    onChange={(e) => onUpdateParagraph(idx, e.target.value)}
                    placeholder="Escribe el párrafo aquí…"
                    className="manuscript-serif w-full resize-y bg-transparent text-[17px] leading-[1.8] text-tinta outline-none"
                  />
                </div>
              );
            }

            const segments = buildParagraphSegments(paragraph, pHighlights);

            return (
              <div
                key={idx}
                className={`group relative rounded-xl border px-4 py-3 transition ${
                  isSelectedForBridge
                    ? "border-violeta/55 bg-violeta/[0.04]"
                    : isLastConsulted
                      ? "border-violeta/25 bg-white/80"
                      : "border-transparent hover:border-piedra/80 hover:bg-white/50"
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="font-sans text-[10px] font-medium uppercase tracking-wider text-tinta/45">
                    Párrafo {idx + 1}
                  </span>
                  {paragraphs.length >= 2 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSelectParagraph(idx);
                      }}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-sans text-[10px] font-medium transition ${
                        isSelectedForBridge
                          ? "bg-violeta/15 text-violeta"
                          : "text-tinta/45 opacity-80 hover:bg-pergamino hover:text-tinta group-hover:opacity-100"
                      }`}
                      title="Selecciona dos párrafos para proponer una escena intermedia"
                    >
                      {isSelectedForBridge ? (
                        <CheckSquare className="h-3 w-3" />
                      ) : (
                        <Square className="h-3 w-3" />
                      )}
                      {isSelectedForBridge ? "Seleccionado" : "Seleccionar"}
                    </button>
                  )}
                </div>

                <p
                  ref={(el) => {
                    if (el) paragraphRefs.current.set(idx, el);
                    else paragraphRefs.current.delete(idx);
                  }}
                  onClick={() => onFocusParagraph(idx)}
                                    className={`manuscript-serif whitespace-pre-wrap text-tinta ${
                    isHeading
                      ? "text-xl font-semibold tracking-tight leading-snug pt-1"
                      : "text-[17px] leading-[1.85]"
                  }`}
                >
                  {segments.map((seg, sIdx) => {
                    if (!seg.highlight) {
                      return <span key={sIdx}>{seg.text}</span>;
                    }
                    const h = seg.highlight;
                    const isActive = h.id === activeHighlightId;
                    const colorClass =
                      h.status === "applied"
                        ? "bg-salvia text-tinta"
                        : "bg-ambar text-tinta";
                    return (
                      <mark
                        key={h.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          onFocusParagraph(idx);
                          onSelectHighlight(h);
                        }}
                        className={`cursor-pointer rounded px-0.5 py-0.5 transition ${colorClass} ${
                          isActive
                            ? "ring-2 ring-violeta ring-offset-1 ring-offset-hoja"
                            : "hover:brightness-95"
                        }`}
                        title={
                          h.status === "applied"
                            ? "Mejora aplicada — clic para inspeccionar"
                            : "Pasaje pendiente — clic para consultar o editar"
                        }
                      >
                        {seg.text}
                      </mark>
                    );
                  })}
                </p>
              </div>
            );
          })}

          {editorMode === "edit" && (
            <button
              type="button"
              onClick={onAddParagraph}
              className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-piedra px-4 py-2 text-xs font-medium text-tinta/70 transition hover:border-violeta hover:text-violeta"
            >
              <Plus className="h-3.5 w-3.5" />
              Añadir párrafo
            </button>
          )}
        </div>
      </div>

      {/* Barra flotante para un solo párrafo */}
      <FloatingToolbar
        visible={Boolean(pendingSelection)}
        top={pendingSelection?.top ?? 0}
        left={pendingSelection?.left ?? 0}
        onAction={handleToolbarAction}
      />

      {/* Barra flotante cuando el usuario arrastra sobre dos párrafos */}
      {pendingMultiSelection && (
        <div
          style={{
            top: pendingMultiSelection.top,
            left: pendingMultiSelection.left,
          }}
          onMouseDown={(e) => e.preventDefault()}
          className="fixed z-40 flex -translate-x-1/2 -translate-y-full items-center gap-1.5 rounded-xl border border-tinta/15 bg-tinta px-2 py-1.5 text-white shadow-flotante"
          role="toolbar"
          aria-label="Acción para dos párrafos seleccionados"
        >
          <span className="px-1.5 text-[11px] text-white/75">
            Párrafos {pendingMultiSelection.firstIndex + 1} y{" "}
            {pendingMultiSelection.secondIndex + 1}
          </span>
          <button
            type="button"
            onClick={() => {
              const { firstIndex, secondIndex } = pendingMultiSelection;
              window.getSelection()?.removeAllRanges();
              setPendingMultiSelection(null);
              onProposeSceneBetween(firstIndex, secondIndex);
            }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-violeta px-3 py-1.5 text-xs font-medium text-white transition hover:bg-violeta/90"
          >
            <Layers className="h-3.5 w-3.5" />
            Proponer escena entre párrafos
          </button>
        </div>
      )}
    </section>
  );
}

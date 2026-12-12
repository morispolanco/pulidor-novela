"use client";

import { useEffect, useState } from "react";
import {
  Sparkles,
  Highlighter,
  History,
  Pencil,
  Check,
  X,
  Copy,
  ArrowRightCircle,
  Trash2,
  RotateCcw,
  Loader2,
  Activity,
  Cpu,
  AlertCircle,
  Layers,
  PlusCircle,
} from "lucide-react";
import {
  FOCUS_CHIPS,
  NARRATIVE_VOICES,
  type AnalysisMode,
  type AnalysisResponse,
  type FocusChipId,
  type HighlightItem,
  type NarrativeVoice,
  type NovelVersionRecord,
  type SceneBridgeContext,
} from "@/types/editorial";
import { formatRelativeDate } from "@/lib/text-utils";

export type WorkshopTab = "consulta" | "subrayados" | "versiones";

interface SideWorkshopProps {
  activeTab: WorkshopTab;
  onChangeTab: (tab: WorkshopTab) => void;
  highlights: HighlightItem[];
  activeHighlight: HighlightItem | null;
  sceneBridge: SceneBridgeContext | null;
  onClearSceneBridge: () => void;
  onSelectHighlight: (h: HighlightItem) => void;
  onDeleteHighlight: (id: string) => void;
  inlineEditOpen: boolean;
  onSetInlineEditOpen: (open: boolean) => void;
  onApplyDirectEdit: (highlightId: string, editedText: string) => void;
  analysisMode: AnalysisMode;
  onChangeAnalysisMode: (mode: AnalysisMode) => void;
  focusChips: FocusChipId[];
  onToggleFocusChip: (id: FocusChipId) => void;
  voice: NarrativeVoice;
  onChangeVoice: (voice: NarrativeVoice) => void;
  instruction: string;
  onChangeInstruction: (val: string) => void;
  analyzing: boolean;
  analysisResult: AnalysisResponse | null;
  onRunAnalysis: () => void;
  onApplyProposal: (proposalText: string) => void;
  onInsertSceneBetween: (sceneText: string) => void;
  onCopyText: (text: string) => void;
  versions: NovelVersionRecord[];
  onRestoreVersion: (version: NovelVersionRecord) => void;
  onRequestDeleteVersion: (version: NovelVersionRecord) => void;
  onOpenSaveVersion: () => void;
}

const MODE_OPTIONS: Array<{ id: AnalysisMode; label: string }> = [
  { id: "estilo", label: "Estilo" },
  { id: "lexico", label: "Léxico" },
  { id: "parafrasis", label: "Paráfrasis" },
  { id: "ampliacion", label: "Ampliación" },
  { id: "reduccion", label: "Reducción" },
  { id: "aclaracion", label: "Aclaración" },
];

function getInstructionPlaceholder(mode: AnalysisMode): string {
  switch (mode) {
    case "escena":
      return "Ej.: Inserta una pausa tensa con un gesto físico antes de la réplica…";
    case "parafrasis":
      return "Ej.: Conserva el sentido exacto con una sintaxis más sobria…";
    case "ampliacion":
      return "Ej.: Añade un gesto físico o detalle espacial sin adjetivación vacía…";
    case "reduccion":
      return "Ej.: Condensa la frase a la mitad manteniendo la tensión…";
    case "aclaracion":
      return "Ej.: ¿Conviene cortar esta oración antes del diálogo?";
    case "lexico":
      return "Ej.: Sustituye los calcos y evita repeticiones en el párrafo…";
    default:
      return "Ej.: Mantén un tono seco y sin adjetivos emocionales…";
  }
}

export function SideWorkshop({
  activeTab,
  onChangeTab,
  highlights,
  activeHighlight,
  sceneBridge,
  onClearSceneBridge,
  onSelectHighlight,
  onDeleteHighlight,
  inlineEditOpen,
  onSetInlineEditOpen,
  onApplyDirectEdit,
  analysisMode,
  onChangeAnalysisMode,
  focusChips,
  onToggleFocusChip,
  voice,
  onChangeVoice,
  instruction,
  onChangeInstruction,
  analyzing,
  analysisResult,
  onRunAnalysis,
  onApplyProposal,
  onInsertSceneBetween,
  onCopyText,
  versions,
  onRestoreVersion,
  onRequestDeleteVersion,
  onOpenSaveVersion,
}: SideWorkshopProps) {
  const [highlightFilter, setHighlightFilter] = useState<
    "all" | "pending" | "applied"
  >("all");
  const [directDraft, setDirectDraft] = useState("");
  const [proposalDrafts, setProposalDrafts] = useState<Record<string, string>>(
    {}
  );

  useEffect(() => {
    if (activeHighlight) {
      setDirectDraft(activeHighlight.text);
    } else {
      setDirectDraft("");
    }
  }, [activeHighlight]);

  useEffect(() => {
    if (!analysisResult) {
      setProposalDrafts({});
      return;
    }
    const next: Record<string, string> = {};
    for (const p of analysisResult.proposals) {
      next[p.id] = p.text;
    }
    setProposalDrafts(next);
  }, [analysisResult]);

  const pendingCount = highlights.filter((h) => h.status === "pending").length;
  const appliedCount = highlights.filter((h) => h.status === "applied").length;

  const filteredHighlights = highlights.filter((h) => {
    if (highlightFilter === "pending") return h.status === "pending";
    if (highlightFilter === "applied") return h.status === "applied";
    return true;
  });

  function commitDirectEdit() {
    if (!activeHighlight) return;
    const clean = directDraft.trim();
    if (!clean) return;
    onApplyDirectEdit(activeHighlight.id, clean);
    onSetInlineEditOpen(false);
  }

  const isSceneMode = Boolean(sceneBridge && analysisMode === "escena");
  const canRunQuery = Boolean(activeHighlight || isSceneMode);

  return (
    <aside className="lg:col-span-5">
      <div className="sticky top-[68px] flex max-h-[calc(100vh-88px)] flex-col overflow-hidden rounded-2xl border border-piedra bg-hoja shadow-hoja">
        {/* Pestañas del taller lateral */}
        <div className="grid grid-cols-3 border-b border-piedra bg-pergamino/60 p-1.5">
          {[
            { id: "consulta" as const, label: "Consulta", icon: Sparkles },
            {
              id: "subrayados" as const,
              label: `Subrayados (${highlights.length})`,
              icon: Highlighter,
            },
            {
              id: "versiones" as const,
              label: `Versiones (${versions.length})`,
              icon: History,
            },
          ].map((tabItem) => {
            const Icon = tabItem.icon;
            const active = activeTab === tabItem.id;
            return (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => onChangeTab(tabItem.id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium transition ${
                  active
                    ? "bg-hoja text-tinta shadow-sm"
                    : "text-tinta/65 hover:text-tinta"
                }`}
              >
                <Icon className="h-3.5 w-3.5 text-violeta" />
                <span className="truncate">{tabItem.label}</span>
              </button>
            );
          })}
        </div>

        {/* Contenido con scroll independiente */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {activeTab === "consulta" && (
            <div className="space-y-4">
              {/* Tarjeta contextual: Escena entre párrafos O Pasaje subrayado */}
              {isSceneMode && sceneBridge ? (
                <div className="rounded-xl border border-violeta/35 bg-violeta/[0.04] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Layers className="h-4 w-4 text-violeta" />
                      <span className="text-xs font-semibold text-tinta">
                        Escena entre párrafos {sceneBridge.firstIndex + 1} y{" "}
                        {sceneBridge.secondIndex + 1}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={onClearSceneBridge}
                      className="inline-flex items-center gap-1 rounded-lg border border-piedra bg-hoja px-2 py-0.5 text-[11px] font-medium text-tinta hover:bg-pergamino"
                    >
                      <X className="h-3 w-3" />
                      Salir
                    </button>
                  </div>

                  <div className="mt-2.5 space-y-2">
                    <div className="rounded-lg border border-piedra/80 bg-white p-2">
                      <span className="block text-[10px] font-semibold uppercase tracking-wide text-tinta/50">
                        Párrafo {sceneBridge.firstIndex + 1} (anterior)
                      </span>
                      <p className="manuscript-serif mt-0.5 line-clamp-2 text-xs text-tinta/85">
                        «{sceneBridge.firstParagraph}»
                      </p>
                    </div>

                    <div className="text-center text-[11px] font-semibold text-violeta">
                      ↓ Aquí se insertará la escena propuesta ↓
                    </div>

                    <div className="rounded-lg border border-piedra/80 bg-white p-2">
                      <span className="block text-[10px] font-semibold uppercase tracking-wide text-tinta/50">
                        Párrafo {sceneBridge.secondIndex + 1} (siguiente)
                      </span>
                      <p className="manuscript-serif mt-0.5 line-clamp-2 text-xs text-tinta/85">
                        «{sceneBridge.secondParagraph}»
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-piedra bg-white p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-tinta">
                        Pasaje subrayado
                      </span>
                      {activeHighlight && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            activeHighlight.status === "applied"
                              ? "bg-salvia text-emerald-900"
                              : "bg-ambar text-tinta"
                          }`}
                        >
                          {activeHighlight.status === "applied"
                            ? "Aplicado"
                            : "Pendiente"}
                        </span>
                      )}
                    </div>

                    {activeHighlight && !inlineEditOpen && (
                      <button
                        type="button"
                        onClick={() => {
                          setDirectDraft(activeHighlight.text);
                          onSetInlineEditOpen(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-piedra bg-hoja px-2 py-1 text-[11px] font-medium text-tinta transition hover:bg-pergamino"
                      >
                        <Pencil className="h-3 w-3 text-violeta" />
                        Editar
                      </button>
                    )}
                  </div>

                  {!activeHighlight ? (
                    <p className="mt-2 text-xs leading-relaxed text-tinta/60">
                      Subraya un fragmento para pulir estilo, léxico, paráfrasis,
                      ampliación o reducción, o selecciona dos párrafos para
                      proponer e insertar una escena intermedia.
                    </p>
                  ) : inlineEditOpen ? (
                    <div className="mt-2.5 space-y-2">
                      <textarea
                        rows={4}
                        autoFocus
                        value={directDraft}
                        onChange={(e) => setDirectDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                            e.preventDefault();
                            commitDirectEdit();
                          } else if (e.key === "Escape") {
                            onSetInlineEditOpen(false);
                          }
                        }}
                        className="manuscript-serif w-full rounded-lg border border-violeta bg-hoja p-2.5 text-sm leading-relaxed text-tinta outline-none focus:ring-2 focus:ring-violeta/20"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-tinta/50">
                          Atajo: Ctrl+Enter para aplicar
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSetInlineEditOpen(false)}
                            className="inline-flex items-center gap-1 rounded-lg border border-piedra bg-hoja px-2.5 py-1 text-xs font-medium text-tinta hover:bg-pergamino"
                          >
                            <X className="h-3 w-3" />
                            Cancelar
                          </button>
                          <button
                            type="button"
                            onClick={commitDirectEdit}
                            className="inline-flex items-center gap-1 rounded-lg bg-violeta px-2.5 py-1 text-xs font-medium text-white hover:bg-violeta/90"
                          >
                            <Check className="h-3 w-3" />
                            Aplicar edición
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setDirectDraft(activeHighlight.text);
                        onSetInlineEditOpen(true);
                      }}
                      className="manuscript-serif mt-2 block w-full rounded-lg border border-piedra/70 bg-pergamino/45 p-2.5 text-left text-sm leading-relaxed text-tinta transition hover:border-violeta/40"
                      title="Haz clic para editar directamente este pasaje"
                    >
                      «{activeHighlight.text}»
                      <span className="mt-1 block font-sans text-[10px] text-tinta/50">
                        Párrafo {activeHighlight.paragraphIndex + 1} · Clic para
                        editar frase inline
                      </span>
                    </button>
                  )}
                </div>
              )}

              {/* Controles de análisis */}
              <div className="space-y-3 rounded-xl border border-piedra bg-white p-3.5">
                {!isSceneMode && (
                  <div>
                    <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-tinta/55">
                      Tipo de consulta
                    </span>
                    <div className="grid grid-cols-3 gap-1 rounded-lg border border-piedra bg-pergamino p-1">
                      {MODE_OPTIONS.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => onChangeAnalysisMode(m.id)}
                          className={`rounded-md py-1.5 text-xs font-medium transition ${
                            analysisMode === m.id
                              ? "bg-hoja text-violeta shadow-sm"
                              : "text-tinta/65 hover:text-tinta"
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="voice-selector"
                    className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-tinta/55"
                  >
                    Perspectiva narrativa
                  </label>
                  <select
                    id="voice-selector"
                    value={voice}
                    onChange={(e) =>
                      onChangeVoice(e.target.value as NarrativeVoice)
                    }
                    className="w-full rounded-lg border border-piedra bg-hoja px-2.5 py-1.5 text-xs font-medium text-tinta outline-none focus:border-violeta"
                  >
                    {NARRATIVE_VOICES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-tinta/55">
                    Enfoque del manual
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {FOCUS_CHIPS.map((chip) => {
                      const active = focusChips.includes(chip.id);
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          onClick={() => onToggleFocusChip(chip.id)}
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                            active
                              ? "border-violeta bg-violeta/12 text-violeta"
                              : "border-piedra bg-hoja text-tinta/70 hover:border-tinta/30"
                          }`}
                        >
                          {chip.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="extra-instruction"
                    className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-tinta/55"
                  >
                    Instrucción adicional (opcional)
                  </label>
                  <input
                    id="extra-instruction"
                    type="text"
                    value={instruction}
                    onChange={(e) => onChangeInstruction(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !analyzing && canRunQuery) {
                        e.preventDefault();
                        onRunAnalysis();
                      }
                    }}
                    placeholder={getInstructionPlaceholder(analysisMode)}
                    className="w-full rounded-lg border border-piedra bg-hoja px-3 py-2 text-xs text-tinta outline-none focus:border-violeta"
                  />
                </div>

                <button
                  type="button"
                  disabled={analyzing || !canRunQuery}
                  onClick={onRunAnalysis}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-violeta px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-violeta/90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      {isSceneMode
                        ? "Redactando escena intermedia…"
                        : "Analizando según el Manual v1.8…"}
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      {isSceneMode
                        ? "Proponer escena intermedia"
                        : "Consultar pasaje"}
                    </>
                  )}
                </button>
              </div>

              {/* Resultados del análisis */}
              {analysisResult && (
                <div className="space-y-3">
                  <div className="rounded-xl border border-piedra bg-white p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-tinta">
                        Diagnóstico editorial
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-piedra bg-pergamino px-2 py-0.5 text-[10px] font-medium text-tinta/75">
                        <Cpu className="h-3 w-3 text-violeta" />
                        {analysisResult.source === "openrouter"
                          ? analysisResult.model
                          : "Motor local v1.8"}
                      </span>
                    </div>

                    {analysisResult.fallbackReason && (
                      <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-amber-200 bg-ambar/45 px-2.5 py-1.5 text-[11px] text-tinta/80">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                        <span>{analysisResult.fallbackReason}</span>
                      </div>
                    )}

                    <p className="mt-2 text-xs leading-relaxed text-tinta/85">
                      {analysisResult.diagnosis}
                    </p>

                    {analysisResult.answer && (
                      <div className="mt-2.5 whitespace-pre-line rounded-lg border border-violeta/20 bg-violeta/[0.04] p-2.5 text-xs leading-relaxed text-tinta">
                        {analysisResult.answer}
                      </div>
                    )}

                    <div className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-pergamino/65 px-2.5 py-1.5 text-[11px] text-tinta/75">
                      <Activity className="h-3.5 w-3.5 shrink-0 text-violeta" />
                      <span>{analysisResult.rhythm.bandSummary}</span>
                    </div>
                  </div>

                  {analysisResult.findings.length > 0 &&
                    analysisResult.mode !== "escena" && (
                      <div className="rounded-xl border border-piedra bg-white p-3.5">
                        <h3 className="text-xs font-semibold text-tinta">
                          Hallazgos del manual ({analysisResult.findings.length})
                        </h3>
                        <ul className="mt-2 space-y-2">
                          {analysisResult.findings.map((f, idx) => (
                            <li
                              key={`${f.category}-${idx}`}
                              className="rounded-lg border border-piedra/75 bg-hoja p-2.5 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-tinta">
                                  {f.category}
                                </span>
                                <span className="rounded bg-violeta/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-violeta">
                                  {f.section}
                                </span>
                              </div>
                              {f.excerpt && (
                                <p className="mt-1 font-medium text-tinta/80">
                                  Detectado: «{f.excerpt}»
                                </p>
                              )}
                              <p className="mt-1 leading-relaxed text-tinta/70">
                                {f.explanation}
                              </p>
                              {f.suggestion && (
                                <p className="mt-1 text-[11px] font-medium text-emerald-800">
                                  Sugerencia: {f.suggestion}
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                  {analysisResult.proposals.length > 0 && (
                    <div className="space-y-2.5">
                      <h3 className="px-0.5 text-xs font-semibold text-tinta">
                        {isSceneMode
                          ? "Escenas propuestas (editables antes de insertar)"
                          : "Propuestas de reescritura (editables antes de aplicar)"}
                      </h3>
                      {analysisResult.proposals.map((prop) => {
                        const draftValue =
                          proposalDrafts[prop.id] ?? prop.text;
                        return (
                          <div
                            key={prop.id}
                            className="rounded-xl border border-piedra bg-white p-3.5"
                          >
                            <p className="text-xs font-semibold text-violeta">
                              {prop.label}
                            </p>
                            <textarea
                              rows={Math.max(
                                isSceneMode ? 5 : 3,
                                Math.ceil(draftValue.length / 55)
                              )}
                              value={draftValue}
                              onChange={(e) =>
                                setProposalDrafts((prev) => ({
                                  ...prev,
                                  [prop.id]: e.target.value,
                                }))
                              }
                              className="manuscript-serif mt-2 w-full rounded-lg border border-piedra bg-hoja p-2.5 text-sm leading-relaxed text-tinta outline-none focus:border-violeta"
                            />
                            {prop.rationale && (
                              <p className="mt-1.5 text-[11px] leading-relaxed text-tinta/65">
                                {prop.rationale}
                              </p>
                            )}
                            <div className="mt-2.5 flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => onCopyText(draftValue)}
                                className="inline-flex items-center gap-1 rounded-lg border border-piedra bg-hoja px-2.5 py-1.5 text-xs font-medium text-tinta hover:bg-pergamino"
                              >
                                <Copy className="h-3.5 w-3.5" />
                                Copiar
                              </button>
                              {isSceneMode && sceneBridge ? (
                                <button
                                  type="button"
                                  disabled={!draftValue.trim()}
                                  onClick={() =>
                                    onInsertSceneBetween(draftValue)
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-violeta px-3 py-1.5 text-xs font-medium text-white hover:bg-violeta/90 disabled:opacity-50"
                                >
                                  <PlusCircle className="h-3.5 w-3.5" />
                                  Insertar entre párrafos
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={
                                    !activeHighlight || !draftValue.trim()
                                  }
                                  onClick={() => onApplyProposal(draftValue)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-violeta px-3 py-1.5 text-xs font-medium text-white hover:bg-violeta/90 disabled:opacity-50"
                                >
                                  <ArrowRightCircle className="h-3.5 w-3.5" />
                                  Aplicar al texto
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === "subrayados" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: "all" as const, label: `Todos (${highlights.length})` },
                  {
                    id: "pending" as const,
                    label: `Pendientes (${pendingCount})`,
                  },
                  {
                    id: "applied" as const,
                    label: `Aplicados (${appliedCount})`,
                  },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setHighlightFilter(f.id)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                      highlightFilter === f.id
                        ? "border-violeta bg-violeta text-white"
                        : "border-piedra bg-white text-tinta/70 hover:bg-pergamino"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {filteredHighlights.length === 0 ? (
                <div className="rounded-xl border border-dashed border-piedra bg-white/60 p-6 text-center text-xs text-tinta/60">
                  No hay subrayados en esta vista. Selecciona cualquier fragmento
                  en el manuscrito para marcarlo.
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredHighlights.map((h) => {
                    const isActive = h.id === activeHighlight?.id;
                    return (
                      <div
                        key={h.id}
                        className={`rounded-xl border p-3 transition ${
                          isActive
                            ? "border-violeta bg-violeta/[0.04]"
                            : "border-piedra bg-white hover:border-tinta/25"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectHighlight(h);
                              onChangeTab("consulta");
                            }}
                            className="flex-1 text-left"
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                  h.status === "applied"
                                    ? "bg-salvia text-emerald-900"
                                    : "bg-ambar text-tinta"
                                }`}
                              >
                                {h.status === "applied"
                                  ? "Aplicado"
                                  : "Pendiente"}
                              </span>
                              <span className="text-[11px] text-tinta/55">
                                Párrafo {h.paragraphIndex + 1}
                              </span>
                            </div>
                            <p className="manuscript-serif mt-1.5 line-clamp-3 text-xs leading-relaxed text-tinta">
                              «{h.text}»
                            </p>
                          </button>

                          <button
                            type="button"
                            onClick={() => onDeleteHighlight(h.id)}
                            className="rounded-lg p-1 text-tinta/45 transition hover:bg-red-50 hover:text-red-700"
                            title="Quitar subrayado"
                            aria-label="Quitar subrayado"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === "versiones" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-tinta/65">
                  Historial persistente en PostgreSQL para esta novela.
                </p>
                <button
                  type="button"
                  onClick={onOpenSaveVersion}
                  className="rounded-lg bg-violeta px-3 py-1.5 text-xs font-medium text-white hover:bg-violeta/90"
                >
                  Guardar ahora
                </button>
              </div>

              {versions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-piedra bg-white/60 p-6 text-center text-xs text-tinta/60">
                  Aún no has guardado versiones de este manuscrito.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {versions.map((v) => (
                    <div
                      key={v.id}
                      className="rounded-xl border border-piedra bg-white p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-tinta">
                            {v.note || "Punto de control editorial"}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-tinta/65">
                            {v.title}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-tinta/55">
                            <span>{formatRelativeDate(v.created_at)}</span>
                            <span>·</span>
                            <span>{v.word_count} palabras</span>
                            <span>·</span>
                            <span>{v.applied_count} mejoras</span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onRestoreVersion(v)}
                            className="inline-flex items-center gap-1 rounded-lg border border-piedra bg-hoja px-2.5 py-1.5 text-xs font-medium text-tinta hover:bg-pergamino"
                            title="Restaurar esta versión sin perder las demás"
                          >
                            <RotateCcw className="h-3.5 w-3.5 text-violeta" />
                            Restaurar
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDeleteVersion(v)}
                            className="rounded-lg p-1.5 text-tinta/45 transition hover:bg-red-50 hover:text-red-700"
                            title="Eliminar versión"
                            aria-label="Eliminar versión"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { AuthScreen } from "@/components/AuthScreen";
import { TopBar } from "@/components/TopBar";
import { ManuscriptColumn } from "@/components/ManuscriptColumn";
import { SideWorkshop, type WorkshopTab } from "@/components/SideWorkshop";
import { NovelsModal } from "@/components/NovelsModal";
import { ManualModal } from "@/components/ManualModal";
import { PasteModal } from "@/components/PasteModal";
import { IntegrateNovelModal } from "@/components/IntegrateNovelModal";
import {
  cleanChapterHeading,
  extractChaptersFromParagraphs,
  isChapterHeadingLine,
  splitNovelIntoParagraphsPreservingChapters,
  type DetectedChapter,
} from "@/lib/chapter-utils";
import { SaveVersionModal } from "@/components/SaveVersionModal";
import { ExportModal } from "@/components/ExportModal";
import { ConfirmModal } from "@/components/ConfirmModal";
import { ToastContainer } from "@/components/ToastContainer";
import type { FloatingAction } from "@/components/FloatingToolbar";
import {
  AI_MODELS,
  type AnalysisMode,
  type AnalysisResponse,
  type ClosureChecks,
  type FocusChipId,
  type HighlightItem,
  type NarrativeVoice,
  type NovelRecord,
  type NovelSummary,
  type NovelVersionRecord,
  type SceneBridgeContext,
  type ToastItem,
  type UndoSnapshot,
  type UserProfile,
} from "@/types/editorial";
import {
  applySurgicalReplacement,
  countWords,
  sanitizeFilename,
  splitTextIntoParagraphs,
} from "@/lib/text-utils";
import { buildSampleNovelPayload } from "@/lib/sample-novel";
import { exportManuscriptToVectorPdf } from "@/lib/pdf-export";

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function downloadBlob(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

interface ConfirmDialogState {
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => Promise<void> | void;
}

export function WorkspaceApp() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [openrouterConfigured, setOpenrouterConfigured] = useState(false);

  // Biblioteca y novela activa
  const [novels, setNovels] = useState<NovelSummary[]>([]);
  const [currentNovelId, setCurrentNovelId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [paragraphs, setParagraphs] = useState<string[]>([""]);
  const [highlights, setHighlights] = useState<HighlightItem[]>([]);
  const [closureChecks, setClosureChecks] = useState<ClosureChecks>({});
  const [activeHighlightId, setActiveHighlightId] = useState<string | null>(null);
  const [lastParagraphIndex, setLastParagraphIndex] = useState<number>(0);
  const [appliedCount, setAppliedCount] = useState<number>(0);
  const [versions, setVersions] = useState<NovelVersionRecord[]>([]);

  // Selección de dos párrafos para proponer escena intermedia
  const [selectedParagraphIndices, setSelectedParagraphIndices] = useState<
    number[]
  >([]);
  const [sceneBridge, setSceneBridge] = useState<SceneBridgeContext | null>(
    null
  );

  // Estado editorial
  const [editorMode, setEditorMode] = useState<"highlight" | "edit">("highlight");
  const [workshopTab, setWorkshopTab] = useState<WorkshopTab>("consulta");
  const [inlineEditOpen, setInlineEditOpen] = useState(false);
  const [undoStack, setUndoStack] = useState<UndoSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<UndoSnapshot[]>([]);
  const [saveStatus, setSaveStatus] = useState<
    "saved" | "saving" | "dirty" | "error"
  >("saved");

  // Consulta IA / motor local
  const [selectedModel, setSelectedModel] = useState<string>(AI_MODELS[0].id);
  const [voice, setVoice] = useState<NarrativeVoice>("tercera_estrecha");
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>("estilo");
  const [focusChips, setFocusChips] = useState<FocusChipId[]>([
    "deslinde",
    "norma_rae",
  ]);
  const [instruction, setInstruction] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResponse | null>(
    null
  );

  // Modales y notificaciones
  const [novelsModalOpen, setNovelsModalOpen] = useState(false);
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [integrateModalOpen, setIntegrateModalOpen] = useState(false);
  const [chapterViewMode, setChapterViewMode] = useState<
    "chapters" | "integrated"
  >("chapters");
  const [activeChapterIndex, setActiveChapterIndex] = useState(0);
  const [saveVersionModalOpen, setSaveVersionModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportScope, setExportScope] = useState<"full" | "chapter">("full");
  const [exportChapterIndex, setExportChapterIndex] = useState(0);
  const [savingVersion, setSavingVersion] = useState(false);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(
    null
  );
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const hydratedNovelIdRef = useRef<string | null>(null);
  const skipNextSaveRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastManualEditRef = useRef<{ key: string; at: number }>({
    key: "",
    at: 0,
  });
  const undoHandlerRef = useRef<() => void>(() => {});
  const redoHandlerRef = useRef<() => void>(() => {});

  const wordCount = useMemo(() => countWords(paragraphs), [paragraphs]);
  const detectedChapters = useMemo(
    () => extractChaptersFromParagraphs(paragraphs),
    [paragraphs]
  );

  function focusChapterContainingParagraph(paragraphIdx: number) {
    const found = detectedChapters.find(
      (c) => paragraphIdx >= c.startParagraph && paragraphIdx < c.endParagraph
    );
    if (found) setActiveChapterIndex(found.index);
  }

  const activeHighlight = useMemo(
    () => highlights.find((h) => h.id === activeHighlightId) ?? null,
    [highlights, activeHighlightId]
  );

  const pushToast = useCallback(
    (
      message: string,
      tone: ToastItem["tone"] = "info",
      action?: { label: string; onClick: () => void }
    ) => {
      const id = makeId("toast");
      setToasts((prev) => [
        ...prev.slice(-3),
        {
          id,
          message,
          tone,
          actionLabel: action?.label,
          onAction: action?.onClick,
        },
      ]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, action ? 6000 : 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshNovelList = useCallback(async (): Promise<NovelSummary[]> => {
    const res = await fetch("/api/novels");
    if (!res.ok) return [];
    const data = (await res.json()) as { novels?: NovelSummary[] };
    const list = data.novels ?? [];
    setNovels(list);
    return list;
  }, []);

  const loadVersions = useCallback(async (novelId: string) => {
    const res = await fetch(`/api/novels/${novelId}/versions`);
    if (!res.ok) {
      setVersions([]);
      return;
    }
    const data = (await res.json()) as { versions?: NovelVersionRecord[] };
    setVersions(data.versions ?? []);
  }, []);

  const hydrateNovel = useCallback(
    (novel: NovelRecord) => {
      skipNextSaveRef.current = true;
      hydratedNovelIdRef.current = novel.id;
      setCurrentNovelId(novel.id);
      setTitle(novel.title);
      setParagraphs(
        Array.isArray(novel.paragraphs_json) && novel.paragraphs_json.length > 0
          ? novel.paragraphs_json
          : [""]
      );
      setHighlights(
        Array.isArray(novel.highlights_json) ? novel.highlights_json : []
      );
      setClosureChecks(
        novel.closure_checks_json &&
          typeof novel.closure_checks_json === "object"
          ? novel.closure_checks_json
          : {}
      );
      setActiveHighlightId(novel.active_highlight_id ?? null);
      setLastParagraphIndex(novel.last_paragraph_index ?? 0);
      setAppliedCount(novel.applied_count ?? 0);
      setSelectedParagraphIndices([]);
      setSceneBridge(null);
      setUndoStack([]);
      setRedoStack([]);
      lastManualEditRef.current = { key: "", at: 0 };
      setAnalysisResult(null);
      setInlineEditOpen(false);
      setSaveStatus("saved");
      void loadVersions(novel.id);
    },
    [loadVersions]
  );

  const openNovelById = useCallback(
    async (novelId: string) => {
      const res = await fetch(`/api/novels/${novelId}`);
      if (!res.ok) {
        pushToast("No se pudo abrir la novela seleccionada.", "error");
        return;
      }
      const data = (await res.json()) as { novel?: NovelRecord };
      if (data.novel) {
        hydrateNovel(data.novel);
      }
    },
    [hydrateNovel, pushToast]
  );

  const loadUserWorkspace = useCallback(
    async (profile: UserProfile) => {
      setSelectedModel(profile.preferred_model || AI_MODELS[0].id);
      setVoice(profile.preferred_voice || "tercera_estrecha");

      const list = await refreshNovelList();
      const targetId =
        profile.last_novel_id && list.some((n) => n.id === profile.last_novel_id)
          ? profile.last_novel_id
          : list[0]?.id;

      if (targetId) {
        await openNovelById(targetId);
      } else {
        const sample = buildSampleNovelPayload();
        const res = await fetch("/api/novels", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: sample.title,
            paragraphs: sample.paragraphs,
          }),
        });
        if (res.ok) {
          const created = (await res.json()) as { novel: NovelRecord };
          await refreshNovelList();
          hydrateNovel(created.novel);
        }
      }
    },
    [hydrateNovel, openNovelById, refreshNovelList]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const data = (await res.json()) as {
            user: UserProfile | null;
            openrouterConfigured?: boolean;
          };
          if (active && data.user) {
            setUser(data.user);
            setOpenrouterConfigured(Boolean(data.openrouterConfigured));
            await loadUserWorkspace(data.user);
          }
        }
      } finally {
        if (active) setBooting(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadUserWorkspace]);

  // Sincronización automática con PostgreSQL (debounce 650 ms)
  useEffect(() => {
    if (!user || !currentNovelId) return;
    if (hydratedNovelIdRef.current !== currentNovelId) return;

    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }

    setSaveStatus("dirty");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);

    saveTimerRef.current = setTimeout(async () => {
      setSaveStatus("saving");
      try {
        const res = await fetch(`/api/novels/${currentNovelId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title,
            paragraphs_json: paragraphs,
            highlights_json: highlights,
            closure_checks_json: closureChecks,
            active_highlight_id: activeHighlightId,
            last_paragraph_index: lastParagraphIndex,
            applied_count: appliedCount,
            word_count: wordCount,
          }),
        });
        if (!res.ok) {
          setSaveStatus("error");
          return;
        }
        setSaveStatus("saved");
        void refreshNovelList();
      } catch {
        setSaveStatus("error");
      }
    }, 650);

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [
    user,
    currentNovelId,
    title,
    paragraphs,
    highlights,
    closureChecks,
    activeHighlightId,
    lastParagraphIndex,
    appliedCount,
    wordCount,
    refreshNovelList,
  ]);

  const runAnalysisForHighlight = useCallback(
    async (
      targetHighlight: HighlightItem,
      modeOverride?: AnalysisMode,
      instructionOverride?: string
    ) => {
      const modeToUse = modeOverride ?? analysisMode;
      const paragraphText =
        paragraphs[targetHighlight.paragraphIndex] ?? targetHighlight.text;

      setAnalyzing(true);
      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            passage: targetHighlight.text,
            paragraph: paragraphText,
            mode: modeToUse,
            focusChips,
            voice,
            model: selectedModel,
            instruction:
              instructionOverride !== undefined
                ? instructionOverride
                : instruction,
          }),
        });

        const data = (await res.json()) as AnalysisResponse & {
          error?: string;
        };

        if (!res.ok) {
          pushToast(
            data.error ?? "No se pudo ejecutar la consulta editorial.",
            "error"
          );
          return;
        }

        setAnalysisResult(data);
      } catch {
        pushToast("Error de red al consultar el motor editorial.", "error");
      } finally {
        setAnalyzing(false);
      }
    },
    [
      analysisMode,
      focusChips,
      instruction,
      paragraphs,
      pushToast,
      selectedModel,
      voice,
    ]
  );

  const runAnalysisForSceneBridge = useCallback(
    async (bridge: SceneBridgeContext, instructionOverride?: string) => {
      setAnalyzing(true);
      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            passage: `${bridge.firstParagraph}\n\n${bridge.secondParagraph}`,
            paragraph: bridge.firstParagraph,
            secondParagraph: bridge.secondParagraph,
            mode: "escena",
            focusChips,
            voice,
            model: selectedModel,
            instruction:
              instructionOverride !== undefined
                ? instructionOverride
                : instruction,
          }),
        });

        const data = (await res.json()) as AnalysisResponse & {
          error?: string;
        };

        if (!res.ok) {
          pushToast(
            data.error ?? "No se pudo proponer la escena intermedia.",
            "error"
          );
          return;
        }

        setAnalysisResult(data);
      } catch {
        pushToast("Error de red al proponer la escena intermedia.", "error");
      } finally {
        setAnalyzing(false);
      }
    },
    [focusChips, instruction, pushToast, selectedModel, voice]
  );

  function handleProposeSceneBetween(firstIndex: number, secondIndex: number) {
    const a = Math.min(firstIndex, secondIndex);
    const b = Math.max(firstIndex, secondIndex);
    const firstParagraph = paragraphs[a] ?? "";
    const secondParagraph = paragraphs[b] ?? "";
    if (!firstParagraph.trim() && !secondParagraph.trim()) return;

    const bridge: SceneBridgeContext = {
      firstIndex: a,
      secondIndex: b,
      firstParagraph,
      secondParagraph,
    };

    setSelectedParagraphIndices([a, b]);
    setSceneBridge(bridge);
    setAnalysisMode("escena");
    setWorkshopTab("consulta");
    setInlineEditOpen(false);
    setLastParagraphIndex(a);
    void runAnalysisForSceneBridge(bridge);
  }

  function handleInsertSceneBetween(sceneText: string) {
    if (!sceneBridge) return;
    const newParagraphs = splitTextIntoParagraphs(sceneText).filter(Boolean);
    if (newParagraphs.length === 0) return;

    const insertAt = sceneBridge.firstIndex + 1;

    pushUndoSnapshot("Inserción de escena intermedia");

    const nextParagraphs = [
      ...paragraphs.slice(0, insertAt),
      ...newParagraphs,
      ...paragraphs.slice(insertAt),
    ];

    // Desplazar índices de subrayados posteriores para no desalinearlos
    const nextHighlights = highlights.map((h) =>
      h.paragraphIndex >= insertAt
        ? { ...h, paragraphIndex: h.paragraphIndex + newParagraphs.length }
        : h
    );

    setParagraphs(nextParagraphs);
    setHighlights(nextHighlights);
    setAppliedCount((prev) => prev + 1);
    setLastParagraphIndex(insertAt);
    setSceneBridge(null);
    setSelectedParagraphIndices([]);
    setAnalysisMode("estilo");
    setAnalysisResult(null);
    pushToast(
      `Escena insertada entre los párrafos ${sceneBridge.firstIndex + 1} y ${sceneBridge.secondIndex + 1}.`,
      "success",
      { label: "Deshacer", onClick: () => undoHandlerRef.current() }
    );
  }

  function handleToggleSelectParagraph(idx: number) {
    setSelectedParagraphIndices((prev) => {
      if (prev.includes(idx)) {
        const next = prev.filter((i) => i !== idx);
        if (next.length < 2) setSceneBridge(null);
        return next;
      }
      if (prev.length >= 2) {
        return [prev[1], idx];
      }
      return [...prev, idx];
    });
  }

  function handleSelectionAction(
    selection: {
      paragraphIndex: number;
      start: number;
      end: number;
      text: string;
    },
    action: FloatingAction
  ) {
    setSceneBridge(null);
    setSelectedParagraphIndices([]);

    const nowIso = new Date().toISOString();
    const mappedMode: AnalysisMode =
      action === "lexico" ||
      action === "parafrasis" ||
      action === "ampliacion" ||
      action === "reduccion" ||
      action === "aclaracion"
        ? action
        : "estilo";

    const existing = highlights.find(
      (h) =>
        h.paragraphIndex === selection.paragraphIndex &&
        h.start === selection.start &&
        h.end === selection.end
    );

    const target: HighlightItem = existing
      ? { ...existing, mode: mappedMode, updatedAt: nowIso }
      : {
          id: makeId("hl"),
          paragraphIndex: selection.paragraphIndex,
          start: selection.start,
          end: selection.end,
          text: selection.text,
          originalText: selection.text,
          status: "pending",
          mode: mappedMode,
          createdAt: nowIso,
          updatedAt: nowIso,
        };

    if (!existing) {
      setHighlights((prev) => [target, ...prev]);
    }

    setActiveHighlightId(target.id);
    setLastParagraphIndex(selection.paragraphIndex);
    setWorkshopTab("consulta");

    if (action === "subrayar") {
      setInlineEditOpen(false);
      pushToast("Pasaje subrayado para revisar después.", "info");
      return;
    }

    if (action === "editar") {
      setInlineEditOpen(true);
      return;
    }

    setInlineEditOpen(false);
    setAnalysisMode(mappedMode);
    void runAnalysisForHighlight(target, mappedMode);
  }

  function pushUndoSnapshot(label: string) {
    lastManualEditRef.current = { key: "", at: 0 };
    setUndoStack((prev) => [
      ...prev.slice(-49),
      {
        title,
        paragraphs: [...paragraphs],
        highlights: [...highlights],
        appliedCount,
        activeHighlightId,
        label,
      },
    ]);
    setRedoStack([]);
  }

  function pushDebouncedUndoSnapshot(burstKey: string, label: string) {
    const now = Date.now();
    const last = lastManualEditRef.current;
    if (last.key !== burstKey || now - last.at > 1200) {
      setUndoStack((prev) => [
        ...prev.slice(-49),
        {
          title,
          paragraphs: [...paragraphs],
          highlights: [...highlights],
          appliedCount,
          activeHighlightId,
          label,
        },
      ]);
      setRedoStack([]);
    }
    lastManualEditRef.current = { key: burstKey, at: now };
  }

  function applySurgicalEdit(
    highlightId: string,
    replacementText: string,
    label: string
  ) {
    const result = applySurgicalReplacement(
      paragraphs,
      highlights,
      highlightId,
      replacementText
    );
    if (!result.changed) return;

    pushUndoSnapshot(label);

    setParagraphs(result.nextParagraphs);
    setHighlights(result.nextHighlights);
    setAppliedCount((prev) => prev + 1);
    pushToast(label, "success", {
      label: "Deshacer",
      onClick: () => undoHandlerRef.current(),
    });
  }

  function handleUndo() {
    if (undoStack.length === 0) return;
    const last = undoStack[undoStack.length - 1];
    lastManualEditRef.current = { key: "", at: 0 };
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [
      ...prev.slice(-49),
      {
        title,
        paragraphs: [...paragraphs],
        highlights: [...highlights],
        appliedCount,
        activeHighlightId,
        label: last.label,
      },
    ]);
    setTitle(last.title);
    setParagraphs(last.paragraphs);
    setHighlights(last.highlights);
    setAppliedCount(last.appliedCount);
    setActiveHighlightId(last.activeHighlightId);
    setSceneBridge(null);
    setSelectedParagraphIndices([]);
    setInlineEditOpen(false);
    pushToast(`Se deshizo: ${last.label}`, "info", {
      label: "Rehacer",
      onClick: () => redoHandlerRef.current(),
    });
  }

  function handleRedo() {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    lastManualEditRef.current = { key: "", at: 0 };
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [
      ...prev.slice(-49),
      {
        title,
        paragraphs: [...paragraphs],
        highlights: [...highlights],
        appliedCount,
        activeHighlightId,
        label: next.label,
      },
    ]);
    setTitle(next.title);
    setParagraphs(next.paragraphs);
    setHighlights(next.highlights);
    setAppliedCount(next.appliedCount);
    setActiveHighlightId(next.activeHighlightId);
    setSceneBridge(null);
    setSelectedParagraphIndices([]);
    setInlineEditOpen(false);
    pushToast(`Se rehizo: ${next.label}`, "info", {
      label: "Deshacer",
      onClick: () => undoHandlerRef.current(),
    });
  }

  undoHandlerRef.current = handleUndo;
  redoHandlerRef.current = handleRedo;

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey)) return;
      const target = e.target as HTMLElement | null;
      const isTextInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (isTextInput) return;

      const key = e.key.toLowerCase();
      if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        undoHandlerRef.current();
      } else if (key === "y" || (key === "z" && e.shiftKey)) {
        e.preventDefault();
        redoHandlerRef.current();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  async function handleChangeModel(modelId: string) {
    setSelectedModel(modelId);
    await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preferred_model: modelId }),
    }).catch(() => {});
  }

  async function handleChangeVoice(nextVoice: NarrativeVoice) {
    setVoice(nextVoice);
    await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preferred_voice: nextVoice }),
    }).catch(() => {});
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setCurrentNovelId(null);
    setNovels([]);
    setVersions([]);
    setAnalysisResult(null);
    setSceneBridge(null);
    setSelectedParagraphIndices([]);
  }

  async function handleCreateNovel(newTitle: string) {
    const res = await fetch("/api/novels", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newTitle,
        paragraphs: [
          "Escribe o pega aquí el primer párrafo de tu manuscrito. Luego cambia al modo Subrayar para auditar estilo, léxico y cadencia.",
        ],
      }),
    });
    if (!res.ok) {
      pushToast("No se pudo crear la novela.", "error");
      return;
    }
    const data = (await res.json()) as { novel: NovelRecord };
    await refreshNovelList();
    hydrateNovel(data.novel);
    setNovelsModalOpen(false);
    pushToast(`Novela «${data.novel.title}» creada.`, "success");
  }

  async function handleDuplicateNovel(id: string) {
    const res = await fetch(`/api/novels/${id}`);
    if (!res.ok) return;
    const { novel } = (await res.json()) as { novel: NovelRecord };
    const createRes = await fetch("/api/novels", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `${novel.title} (copia)`,
        paragraphs: novel.paragraphs_json,
        highlights: novel.highlights_json,
        closure_checks: novel.closure_checks_json,
        applied_count: novel.applied_count,
      }),
    });
    if (createRes.ok) {
      await refreshNovelList();
      pushToast("Novela duplicada en tu biblioteca.", "success");
    }
  }

  async function handleRenameNovel(id: string, newTitle: string) {
    const res = await fetch(`/api/novels/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newTitle }),
    });
    if (res.ok) {
      if (id === currentNovelId) {
        setTitle(newTitle);
      }
      await refreshNovelList();
      pushToast("Título actualizado.", "success");
    }
  }

  function requestDeleteNovel(novel: NovelSummary) {
    setConfirmState({
      title: "Eliminar novela",
      description: `Se eliminará «${novel.title}» junto con sus subrayados y todo su historial de versiones en PostgreSQL. Esta acción no se puede deshacer.`,
      confirmLabel: "Eliminar novela",
      danger: true,
      onConfirm: async () => {
        const res = await fetch(`/api/novels/${novel.id}`, {
          method: "DELETE",
        });
        if (!res.ok) {
          pushToast("No se pudo eliminar la novela.", "error");
          return;
        }
        const data = (await res.json()) as {
          next_last_novel_id: string | null;
        };
        const list = await refreshNovelList();
        if (novel.id === currentNovelId) {
          if (data.next_last_novel_id) {
            await openNovelById(data.next_last_novel_id);
          } else if (list[0]) {
            await openNovelById(list[0].id);
          } else {
            await handleCreateNovel("Capítulo 1. Nuevo manuscrito");
          }
        }
        pushToast("Novela eliminada.", "info");
      },
    });
  }

  async function handleImportJsonBackup(file: File) {
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw) as {
        title?: string;
        paragraphs?: string[];
        paragraphs_json?: string[];
        highlights?: HighlightItem[];
        highlights_json?: HighlightItem[];
        closure_checks?: ClosureChecks;
        closure_checks_json?: ClosureChecks;
        applied_count?: number;
        versions?: Array<{
          note?: string;
          title?: string;
          paragraphs_json?: string[];
          word_count?: number;
          applied_count?: number;
        }>;
      };

      const importedParagraphs =
        parsed.paragraphs ?? parsed.paragraphs_json ?? [];
      if (!Array.isArray(importedParagraphs) || importedParagraphs.length === 0) {
        pushToast(
          "El archivo .json no contiene un respaldo válido de Pulidor de novela.",
          "error"
        );
        return;
      }

      const res = await fetch("/api/novels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: parsed.title || file.name.replace(/\.json$/i, ""),
          paragraphs: importedParagraphs,
          highlights: parsed.highlights ?? parsed.highlights_json ?? [],
          closure_checks:
            parsed.closure_checks ?? parsed.closure_checks_json ?? {},
          applied_count: parsed.applied_count ?? 0,
          versions: parsed.versions ?? [],
        }),
      });

      if (!res.ok) {
        pushToast("No se pudo importar el respaldo .json.", "error");
        return;
      }

      const { novel } = (await res.json()) as { novel: NovelRecord };
      await refreshNovelList();
      hydrateNovel(novel);
      setNovelsModalOpen(false);
      pushToast(`Respaldo «${novel.title}» importado correctamente.`, "success");
    } catch {
      pushToast("Error al leer el archivo .json.", "error");
    }
  }

  async function handleUploadFile(file: File) {
    if (file.name.toLowerCase().endsWith(".json")) {
      await handleImportJsonBackup(file);
      return;
    }

    try {
      const raw = await file.text();
      const cleanName = file.name.replace(/\.(txt|md|markdown)$/i, "").trim();
      const { paragraphs: parsedParagraphs, detectedNovelTitle } =
        splitNovelIntoParagraphsPreservingChapters(raw);
      const chaptersFound = extractChaptersFromParagraphs(parsedParagraphs);
      pushUndoSnapshot("Carga de archivo");
      if (detectedNovelTitle || cleanName) {
        setTitle(detectedNovelTitle || cleanName);
      }
      setParagraphs(parsedParagraphs);
      setHighlights([]);
      setActiveHighlightId(null);
      setLastParagraphIndex(0);
      setSceneBridge(null);
      setSelectedParagraphIndices([]);
      setAnalysisResult(null);
      setActiveChapterIndex(0);
      if (chaptersFound.length > 1) {
        setChapterViewMode("chapters");
        pushToast(
          `Novela «${file.name}» cargada en ${chaptersFound.length} capítulos por separado (${parsedParagraphs.length} párrafos).`,
          "success"
        );
      } else {
        pushToast(
          `Archivo «${file.name}» cargado (${parsedParagraphs.length} párrafos).`,
          "success"
        );
      }
    } catch {
      pushToast("No se pudo leer el archivo seleccionado.", "error");
    }
  }

  function handlePasteText(
    rawText: string,
    mode: "replace" | "append",
    detectedTitle?: string
  ) {
    const { paragraphs: incoming, detectedNovelTitle } =
      splitNovelIntoParagraphsPreservingChapters(rawText);
    pushUndoSnapshot("Pegado de texto");

    if (mode === "replace") {
      const chaptersFound = extractChaptersFromParagraphs(incoming);
      if (detectedTitle || detectedNovelTitle) {
        setTitle(detectedTitle || detectedNovelTitle || title);
      }
      setParagraphs(incoming);
      setHighlights([]);
      setActiveHighlightId(null);
      setLastParagraphIndex(0);
      setSceneBridge(null);
      setSelectedParagraphIndices([]);
      setAnalysisResult(null);
      setActiveChapterIndex(0);
      if (chaptersFound.length > 1) {
        setChapterViewMode("chapters");
        pushToast(
          `Novela cargada en ${chaptersFound.length} capítulos por separado (${incoming.length} párrafos).`,
          "success"
        );
      } else {
        pushToast(`Texto reemplazado (${incoming.length} párrafos).`, "success");
      }
    } else {
      const combined = [...paragraphs, ...incoming];
      const chaptersFound = extractChaptersFromParagraphs(combined);
      setParagraphs(combined);
      if (chaptersFound.length > 1) {
        setChapterViewMode("chapters");
        pushToast(
          `Se añadieron ${incoming.length} párrafos (${chaptersFound.length} capítulos en total).`,
          "success"
        );
      } else {
        pushToast(`Se añadieron ${incoming.length} párrafos al final.`, "success");
      }
    }
  }

  function handleLoadSample() {
    setConfirmState({
      title: "Cargar novela de muestra",
      description:
        "Se cargarán los tres párrafos de «Capítulo 1. El expediente incompleto» en el manuscrito abierto. Podrás deshacer el cambio si lo necesitas.",
      confirmLabel: "Cargar ejemplo",
      onConfirm: () => {
        const sample = buildSampleNovelPayload();
        pushUndoSnapshot("Carga de novela de muestra");
        setTitle(sample.title);
        setParagraphs(sample.paragraphs);
        setHighlights([]);
        setActiveHighlightId(null);
        setLastParagraphIndex(0);
        setSceneBridge(null);
        setSelectedParagraphIndices([]);
        setAnalysisResult(null);
        setEditorMode("highlight");
        pushToast(
          "Novela de muestra cargada. Subraya cualquier frase para empezar.",
          "success"
        );
      },
    });
  }

  async function handleSaveVersion(note: string) {
    if (!currentNovelId) return;
    setSavingVersion(true);
    try {
      const res = await fetch(`/api/novels/${currentNovelId}/versions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          note,
          title,
          paragraphs_json: paragraphs,
          word_count: wordCount,
          applied_count: appliedCount,
        }),
      });
      if (!res.ok) {
        pushToast("No se pudo guardar la versión.", "error");
        return;
      }
      await loadVersions(currentNovelId);
      setWorkshopTab("versiones");
      pushToast("Versión guardada en el historial.", "success");
    } finally {
      setSavingVersion(false);
    }
  }

  function handleRestoreVersion(version: NovelVersionRecord) {
    setConfirmState({
      title: "Restaurar versión previa",
      description: `Se restaurará «${version.note || version.title}» (${version.word_count} palabras). Ninguna otra versión del historial se eliminará y podrás deshacer este cambio.`,
      confirmLabel: "Restaurar versión",
      onConfirm: () => {
        pushUndoSnapshot("Restauración de versión");
        setTitle(version.title);
        setParagraphs(
          Array.isArray(version.paragraphs_json) &&
            version.paragraphs_json.length > 0
            ? version.paragraphs_json
            : [""]
        );
        setHighlights([]);
        setActiveHighlightId(null);
        setLastParagraphIndex(0);
        setSceneBridge(null);
        setSelectedParagraphIndices([]);
        setAnalysisResult(null);
        pushToast("Versión restaurada en el manuscrito.", "success");
      },
    });
  }

  function requestDeleteVersion(version: NovelVersionRecord) {
    if (!currentNovelId) return;
    setConfirmState({
      title: "Eliminar versión del historial",
      description: `Se eliminará permanentemente la versión «${version.note || version.title}».`,
      confirmLabel: "Eliminar versión",
      danger: true,
      onConfirm: async () => {
        const res = await fetch(
          `/api/novels/${currentNovelId}/versions/${version.id}`,
          { method: "DELETE" }
        );
        if (res.ok) {
          await loadVersions(currentNovelId);
          pushToast("Versión eliminada del historial.", "info");
        } else {
          pushToast("No se pudo eliminar la versión.", "error");
        }
      },
    });
  }

  function handleExportTxt() {
    const content = `${title}\n\n${paragraphs.join("\n\n")}\n`;
    downloadBlob(
      content,
      `${sanitizeFilename(title)}.txt`,
      "text/plain;charset=utf-8"
    );
    pushToast("Archivo .txt exportado.", "success");
  }

  function handleExportMd() {
    const content = `# ${title}\n\n${paragraphs.join("\n\n")}\n`;
    downloadBlob(
      content,
      `${sanitizeFilename(title)}.md`,
      "text/markdown;charset=utf-8"
    );
    pushToast("Archivo .md exportado.", "success");
  }

  function handleExportJson() {
    const payload = {
      app: "Pulidor de novela",
      manualVersion: "v1.9 · La escritura que conmueve",
      exportedAt: new Date().toISOString(),
      title,
      paragraphs,
      highlights,
      closure_checks: closureChecks,
      applied_count: appliedCount,
      word_count: wordCount,
      versions,
    };
    downloadBlob(
      JSON.stringify(payload, null, 2),
      `${sanitizeFilename(title)}-respaldo.json`,
      "application/json;charset=utf-8"
    );
    pushToast("Respaldo completo .json exportado.", "success");
  }

  function handleExportPdf() {
    exportManuscriptToVectorPdf(title, paragraphs, user?.name);
    pushToast("PDF vectorial (Carta, Times, 72 pt) generado.", "success");
  }

  if (booting) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-pergamino text-tinta">
        <div className="flex items-center gap-2.5 rounded-2xl border border-piedra bg-hoja px-5 py-3.5 text-sm shadow-hoja">
          <Loader2 className="h-4 w-4 animate-spin text-violeta" />
          <span>Cargando taller editorial…</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        onAuthenticated={async (authenticatedUser, hasOpenRouter) => {
          setUser(authenticatedUser);
          setOpenrouterConfigured(hasOpenRouter);
          await loadUserWorkspace(authenticatedUser);
          pushToast(`Bienvenido de nuevo, ${authenticatedUser.name}.`, "success");
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-pergamino text-tinta">
      <TopBar
        user={user}
        saveStatus={saveStatus}
        selectedModel={selectedModel}
        openrouterConfigured={openrouterConfigured}
        onChangeModel={(m) => void handleChangeModel(m)}
        onOpenNovels={() => setNovelsModalOpen(true)}
        onOpenManual={() => setManualModalOpen(true)}
        onUploadFile={(file) => void handleUploadFile(file)}
        onOpenPaste={() => setPasteModalOpen(true)}
        onOpenSaveVersion={() => setSaveVersionModalOpen(true)}
        onOpenExport={() => {
          setExportScope(
            detectedChapters.length > 1 && chapterViewMode === "chapters"
              ? "chapter"
              : "full"
          );
          setExportChapterIndex(activeChapterIndex);
          setExportModalOpen(true);
        }}
        onLogout={() => void handleLogout()}
      />

      <main className="mx-auto grid max-w-[1480px] grid-cols-1 gap-5 px-3 py-5 sm:px-5 lg:grid-cols-12">
        <ManuscriptColumn
          title={title}
          paragraphs={paragraphs}
          highlights={highlights}
          activeHighlightId={activeHighlightId}
          lastParagraphIndex={lastParagraphIndex}
          selectedParagraphIndices={selectedParagraphIndices}
          wordCount={wordCount}
          appliedCount={appliedCount}
          undoCount={undoStack.length}
          redoCount={redoStack.length}
          lastUndoLabel={undoStack[undoStack.length - 1]?.label}
          lastRedoLabel={redoStack[redoStack.length - 1]?.label}
          editorMode={editorMode}
          chapters={detectedChapters}
          chapterViewMode={chapterViewMode}
          activeChapterIndex={activeChapterIndex}
          onChangeChapterViewMode={(nextMode) => {
            setChapterViewMode(nextMode);
            setSelectedParagraphIndices([]);
            setSceneBridge(null);
          }}
          onSelectChapterIndex={(nextIdx) => {
            setActiveChapterIndex(nextIdx);
            setSelectedParagraphIndices([]);
            setSceneBridge(null);
            const target = detectedChapters[nextIdx];
            if (target) setLastParagraphIndex(target.startParagraph);
          }}
          onOpenIntegrateModal={() => setIntegrateModalOpen(true)}
          onOpenExportChapter={(chIdx) => {
            setExportScope("chapter");
            setExportChapterIndex(chIdx);
            setExportModalOpen(true);
          }}
          onChangeTitle={(nextTitle) => {
            pushDebouncedUndoSnapshot("title", "Edición del título");
            setTitle(nextTitle);
          }}
          onChangeEditorMode={setEditorMode}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onLoadSample={handleLoadSample}
          onSelectHighlight={(h) => {
            setSceneBridge(null);
            setSelectedParagraphIndices([]);
            setActiveHighlightId(h.id);
            if (detectedChapters.length > 1 && chapterViewMode === "chapters") {
              focusChapterContainingParagraph(h.paragraphIndex);
            }
            setLastParagraphIndex(h.paragraphIndex);
            setWorkshopTab("consulta");
            setInlineEditOpen(false);
          }}
          onSelectionAction={handleSelectionAction}
          onToggleSelectParagraph={handleToggleSelectParagraph}
          onClearSelectedParagraphs={() => {
            setSelectedParagraphIndices([]);
            setSceneBridge(null);
            if (analysisMode === "escena") setAnalysisMode("estilo");
          }}
          onProposeSceneBetween={handleProposeSceneBetween}
          onUpdateParagraph={(idx, nextText) => {
            pushDebouncedUndoSnapshot(
              `para-${idx}`,
              `Edición del párrafo ${idx + 1}`
            );
            setParagraphs((prev) => {
              const next = [...prev];
              next[idx] = nextText;
              return next;
            });
            setHighlights((prev) =>
              prev.filter((h) => h.paragraphIndex !== idx)
            );
          }}
          onAddParagraph={() => {
            pushUndoSnapshot("Nuevo párrafo añadido");
            if (
              detectedChapters.length > 1 &&
              chapterViewMode === "chapters"
            ) {
              const ch =
                detectedChapters[
                  Math.min(activeChapterIndex, detectedChapters.length - 1)
                ];
              const insertAt = ch ? ch.endParagraph : paragraphs.length;
              setParagraphs((prev) => [
                ...prev.slice(0, insertAt),
                "",
                ...prev.slice(insertAt),
              ]);
              setHighlights((prev) =>
                prev.map((h) =>
                  h.paragraphIndex >= insertAt
                    ? { ...h, paragraphIndex: h.paragraphIndex + 1 }
                    : h
                )
              );
            } else {
              setParagraphs((prev) => [...prev, ""]);
            }
          }}
          onDeleteParagraph={(idx) => {
            pushUndoSnapshot(`Eliminación del párrafo ${idx + 1}`);
            setParagraphs((prev) => prev.filter((_, i) => i !== idx));
            setHighlights((prev) =>
              prev
                .filter((h) => h.paragraphIndex !== idx)
                .map((h) =>
                  h.paragraphIndex > idx
                    ? { ...h, paragraphIndex: h.paragraphIndex - 1 }
                    : h
                )
            );
            pushToast(`Párrafo ${idx + 1} eliminado.`, "info", {
              label: "Deshacer",
              onClick: () => undoHandlerRef.current(),
            });
          }}
          onFocusParagraph={(idx) => setLastParagraphIndex(idx)}
        />

        <SideWorkshop
          activeTab={workshopTab}
          onChangeTab={setWorkshopTab}
          highlights={highlights}
          activeHighlight={activeHighlight}
          sceneBridge={sceneBridge}
          onClearSceneBridge={() => {
            setSceneBridge(null);
            setSelectedParagraphIndices([]);
            setAnalysisMode("estilo");
            setAnalysisResult(null);
          }}
          onSelectHighlight={(h) => {
            setSceneBridge(null);
            setSelectedParagraphIndices([]);
            setActiveHighlightId(h.id);
            setLastParagraphIndex(h.paragraphIndex);
            setInlineEditOpen(false);
          }}
          onDeleteHighlight={(id) => {
            pushUndoSnapshot("Eliminación de subrayado");
            setHighlights((prev) => prev.filter((h) => h.id !== id));
            if (activeHighlightId === id) {
              setActiveHighlightId(null);
              setAnalysisResult(null);
            }
            pushToast("Subrayado eliminado.", "info", {
              label: "Deshacer",
              onClick: () => undoHandlerRef.current(),
            });
          }}
          inlineEditOpen={inlineEditOpen}
          onSetInlineEditOpen={setInlineEditOpen}
          onApplyDirectEdit={(highlightId, editedText) =>
            applySurgicalEdit(
              highlightId,
              editedText,
              "Edición directa aplicada al manuscrito."
            )
          }
          analysisMode={analysisMode}
          onChangeAnalysisMode={setAnalysisMode}
          focusChips={focusChips}
          onToggleFocusChip={(chipId) =>
            setFocusChips((prev) =>
              prev.includes(chipId)
                ? prev.filter((id) => id !== chipId)
                : [...prev, chipId]
            )
          }
          voice={voice}
          onChangeVoice={(v) => void handleChangeVoice(v)}
          instruction={instruction}
          onChangeInstruction={setInstruction}
          analyzing={analyzing}
          analysisResult={analysisResult}
          onRunAnalysis={() => {
            if (sceneBridge && analysisMode === "escena") {
              void runAnalysisForSceneBridge(sceneBridge);
              return;
            }
            if (!activeHighlight) return;
            void runAnalysisForHighlight(activeHighlight);
          }}
          onApplyProposal={(proposalText) => {
            if (!activeHighlight) return;
            applySurgicalEdit(
              activeHighlight.id,
              proposalText,
              "Propuesta aplicada al manuscrito."
            );
          }}
          onInsertSceneBetween={handleInsertSceneBetween}
          onCopyText={(text) => {
            void navigator.clipboard.writeText(text);
            pushToast("Texto copiado al portapapeles.", "info");
          }}
          versions={versions}
          onRestoreVersion={handleRestoreVersion}
          onRequestDeleteVersion={requestDeleteVersion}
          onOpenSaveVersion={() => setSaveVersionModalOpen(true)}
        />
      </main>

      <NovelsModal
        open={novelsModalOpen}
        novels={novels}
        currentNovelId={currentNovelId}
        onClose={() => setNovelsModalOpen(false)}
        onSelectNovel={(id) => void openNovelById(id)}
        onCreateNovel={handleCreateNovel}
        onDuplicateNovel={handleDuplicateNovel}
        onRenameNovel={handleRenameNovel}
        onRequestDeleteNovel={requestDeleteNovel}
        onImportJsonBackup={handleImportJsonBackup}
      />

      <ManualModal
        open={manualModalOpen}
        closureChecks={closureChecks}
        onToggleClosureCheck={(id) =>
          setClosureChecks((prev) => ({ ...prev, [id]: !prev[id] }))
        }
        onClose={() => setManualModalOpen(false)}
      />

      <PasteModal
        open={pasteModalOpen}
        onClose={() => setPasteModalOpen(false)}
        onApplyText={handlePasteText}
      />

      <IntegrateNovelModal
        open={integrateModalOpen}
        title={title}
        paragraphs={paragraphs}
        chapters={detectedChapters}
        onCopyIntegrated={(txt) => {
          void navigator.clipboard
            .writeText(txt)
            .then(() =>
              pushToast("Novela integrada copiada al portapapeles.", "success")
            )
            .catch(() =>
              pushToast("No se pudo copiar automáticamente.", "warning")
            );
        }}
        onDownloadIntegratedTxt={(txt) => {
          const blob = new Blob([txt], { type: "text/plain;charset=utf-8" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `${sanitizeFilename(title)}-integrada.txt`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          pushToast("Novela integrada (.txt) descargada.", "success");
        }}
        onDownloadIntegratedMd={(md) => {
          const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `${sanitizeFilename(title)}-integrada.md`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          pushToast("Novela integrada (.md) descargada.", "success");
        }}
        onExportIntegratedPdf={(integratedParagraphs) => {
          exportManuscriptToVectorPdf(title, integratedParagraphs, user?.name);
          pushToast("PDF vectorial de la novela integrada generado.", "success");
        }}
        onApplyReorderedChapters={(newParagraphs) => {
          pushUndoSnapshot("Reordenación de capítulos");
          setParagraphs(newParagraphs);
          setHighlights([]);
          setActiveHighlightId(null);
          setActiveChapterIndex(0);
          pushToast("Nuevo orden de capítulos aplicado al manuscrito.", "success", {
            label: "Deshacer",
            onClick: () => undoHandlerRef.current(),
          });
        }}
        onClose={() => setIntegrateModalOpen(false)}
      />

      <SaveVersionModal
        open={saveVersionModalOpen}
        busy={savingVersion}
        onClose={() => setSaveVersionModalOpen(false)}
        onSave={handleSaveVersion}
      />

      <ExportModal
        open={exportModalOpen}
        chapters={detectedChapters}
        initialScope={exportScope}
        initialChapterIndex={exportChapterIndex}
        onClose={() => setExportModalOpen(false)}
        onExportTxt={handleExportTxt}
        onExportMd={handleExportMd}
        onExportJson={handleExportJson}
        onExportPdf={handleExportPdf}
        onExportChapterTxt={(chapter: DetectedChapter) => {
          const slice = paragraphs.slice(
            chapter.startParagraph,
            chapter.endParagraph
          );
          const content = `${slice.join("\n\n")}\n`;
          const base = `${sanitizeFilename(title)}-cap-${chapter.number}-${sanitizeFilename(chapter.title)}`;
          const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `${base}.txt`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          pushToast(`Capítulo «${chapter.title}» exportado en .txt.`, "success");
        }}
        onExportChapterMd={(chapter: DetectedChapter) => {
          const slice = paragraphs.slice(
            chapter.startParagraph,
            chapter.endParagraph
          );
          const lines = slice.map((p, idx) =>
            idx === 0 && isChapterHeadingLine(p)
              ? `# ${cleanChapterHeading(p)}`
              : p
          );
          const content = `${lines.join("\n\n")}\n`;
          const base = `${sanitizeFilename(title)}-cap-${chapter.number}-${sanitizeFilename(chapter.title)}`;
          const blob = new Blob([content], {
            type: "text/markdown;charset=utf-8",
          });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `${base}.md`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          pushToast(`Capítulo «${chapter.title}» exportado en .md.`, "success");
        }}
        onExportChapterPdf={(chapter: DetectedChapter) => {
          const slice = paragraphs.slice(
            chapter.startParagraph,
            chapter.endParagraph
          );
          const bodyParagraphs =
            slice.length > 0 && isChapterHeadingLine(slice[0])
              ? slice.slice(1)
              : slice;
          exportManuscriptToVectorPdf(
            `${title.trim() || "Novela"} — ${chapter.title}`,
            bodyParagraphs.length > 0 ? bodyParagraphs : slice,
            user?.name
          );
          pushToast(
            `PDF vectorial del capítulo «${chapter.title}» generado.`,
            "success"
          );
        }}
        onCopyChapter={(chapter: DetectedChapter) => {
          const slice = paragraphs.slice(
            chapter.startParagraph,
            chapter.endParagraph
          );
          void navigator.clipboard
            .writeText(slice.join("\n\n"))
            .then(() =>
              pushToast(
                `Capítulo «${chapter.title}» copiado al portapapeles.`,
                "success"
              )
            )
            .catch(() =>
              pushToast("No se pudo copiar automáticamente.", "warning")
            );
        }}
      />

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ""}
        description={confirmState?.description ?? ""}
        confirmLabel={confirmState?.confirmLabel}
        danger={confirmState?.danger}
        busy={confirmBusy}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          if (!confirmState) return;
          setConfirmBusy(true);
          try {
            await confirmState.onConfirm();
            setConfirmState(null);
          } finally {
            setConfirmBusy(false);
          }
        }}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

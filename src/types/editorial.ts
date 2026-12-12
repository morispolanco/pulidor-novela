export type AnalysisMode =
  | "estilo"
  | "lexico"
  | "parafrasis"
  | "ampliacion"
  | "reduccion"
  | "escena"
  | "aclaracion";

export interface SceneBridgeContext {
  firstIndex: number;
  secondIndex: number;
  firstParagraph: string;
  secondParagraph: string;
}

export type NarrativeVoice =
  | "tercera_estrecha"
  | "primera_contenida"
  | "cronica_memoria";

export type FocusChipId =
  | "deslinde"
  | "sustraccion"
  | "ritmo"
  | "dialogo"
  | "norma_rae";

export type HighlightStatus = "pending" | "applied";

export interface HighlightItem {
  id: string;
  paragraphIndex: number;
  start: number;
  end: number;
  text: string;
  originalText: string;
  status: HighlightStatus;
  mode: AnalysisMode;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClosureChecks {
  [key: string]: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  preferred_model: string;
  preferred_voice: NarrativeVoice;
  last_novel_id: string | null;
  created_at: string;
}

export interface NovelSummary {
  id: string;
  title: string;
  word_count: number;
  applied_count: number;
  paragraph_count: number;
  pending_highlights: number;
  updated_at: string;
  created_at: string;
}

export interface NovelRecord {
  id: string;
  user_id: string;
  title: string;
  paragraphs_json: string[];
  highlights_json: HighlightItem[];
  closure_checks_json: ClosureChecks;
  active_highlight_id: string | null;
  last_paragraph_index: number;
  applied_count: number;
  word_count: number;
  updated_at: string;
  created_at: string;
}

export interface NovelVersionRecord {
  id: string;
  novel_id: string;
  user_id: string;
  note: string;
  title: string;
  paragraphs_json: string[];
  word_count: number;
  applied_count: number;
  created_at: string;
}

export interface AnalysisFinding {
  category: string;
  section: string;
  excerpt: string;
  explanation: string;
  suggestion?: string;
}

export interface RewriteProposal {
  id: string;
  label: string;
  text: string;
  rationale: string;
}

export interface RhythmBandMetrics {
  sentenceCount: number;
  averageWords: number;
  shortCount: number; // 8-15
  mediumCount: number; // 15-24
  longCount: number; // 25-35
  tooShortCount: number; // <8
  tooLongCount: number; // >35
  bandSummary: string;
}

export interface AnalysisResponse {
  source: "openrouter" | "local";
  model: string;
  fallbackReason?: string;
  mode: AnalysisMode;
  diagnosis: string;
  findings: AnalysisFinding[];
  proposals: RewriteProposal[];
  rhythm: RhythmBandMetrics;
  answer?: string;
}

export interface UndoSnapshot {
  title: string;
  paragraphs: string[];
  highlights: HighlightItem[];
  appliedCount: number;
  activeHighlightId: string | null;
  label: string;
}

export interface ToastItem {
  id: string;
  message: string;
  tone: "info" | "success" | "warning" | "error";
  actionLabel?: string;
  onAction?: () => void;
}

export const AI_MODELS = [
  {
    id: "nvidia/nemotron-3.5-super-vl:free",
    label: "Nemotron 3.5 Super (gratuito)",
    shortLabel: "Nemotron 3.5",
  },
  {
    id: "google/gemma-4-31b-it:free",
    label: "Gemma 4 31B (gratuito)",
    shortLabel: "Gemma 4 31B",
  },
  {
    id: "upstage/solar-mini-4-5",
    label: "Solar Mini 4.5",
    shortLabel: "Solar Mini 4.5",
  },
] as const;

export const NARRATIVE_VOICES: { id: NarrativeVoice; label: string; hint: string }[] = [
  {
    id: "tercera_estrecha",
    label: "Tercera persona estrecha",
    hint: "Foco pegado a la percepción de un personaje, sin omnisciencia sentenciosa.",
  },
  {
    id: "primera_contenida",
    label: "Primera persona contenida",
    hint: "Voz sobria que registra hechos y omite el comentario emocional explícito.",
  },
  {
    id: "cronica_memoria",
    label: "Crónica o memoria literaria",
    hint: "Cadencia reflexiva y precisa, con rigor léxico y distancia serena.",
  },
];

export const FOCUS_CHIPS: { id: FocusChipId; label: string }[] = [
  { id: "deslinde", label: "Voz y deslinde" },
  { id: "sustraccion", label: "Emoción y contención (E-1–E-30)" },
  { id: "ritmo", label: "Ritmo y 7 pasadas" },
  { id: "dialogo", label: "Español de Guatemala (G-1–G-10)" },
  { id: "norma_rae", label: "Norma RAE y calcos" },
];

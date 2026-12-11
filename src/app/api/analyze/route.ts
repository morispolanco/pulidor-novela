import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { analyzeWithOpenRouterOrLocal } from "@/lib/openrouter";
import type {
  AnalysisMode,
  FocusChipId,
  NarrativeVoice,
} from "@/types/editorial";

export const maxDuration = 60;

const VALID_MODES = new Set<AnalysisMode>([
  "estilo",
  "lexico",
  "parafrasis",
  "ampliacion",
  "reduccion",
  "escena",
  "aclaracion",
]);

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Sesión no iniciada." }, { status: 401 });
    }

    const body = (await request.json()) as {
      passage?: string;
      paragraph?: string;
      secondParagraph?: string;
      mode?: AnalysisMode;
      focusChips?: FocusChipId[];
      voice?: NarrativeVoice;
      model?: string;
      instruction?: string;
    };

    const passage = (body.passage ?? "").trim();
    const paragraph = (body.paragraph ?? passage).trim();
    const secondParagraph = (body.secondParagraph ?? "").trim();

    if (!passage && !paragraph) {
      return NextResponse.json(
        { error: "Subraya un fragmento o selecciona dos párrafos antes de consultar." },
        { status: 400 }
      );
    }

    const mode: AnalysisMode =
      body.mode && VALID_MODES.has(body.mode) ? body.mode : "estilo";

    const focusChips = Array.isArray(body.focusChips) ? body.focusChips : [];
    const voice: NarrativeVoice =
      body.voice === "primera_contenida" || body.voice === "cronica_memoria"
        ? body.voice
        : "tercera_estrecha";
    const model = body.model ?? user.preferred_model;

    const result = await analyzeWithOpenRouterOrLocal({
      passage: passage || paragraph,
      paragraph,
      secondParagraph: secondParagraph || undefined,
      mode,
      focusChips,
      voice,
      model,
      instruction: body.instruction,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error en POST /api/analyze:", error);
    return NextResponse.json(
      { error: "No se pudo completar el análisis editorial." },
      { status: 500 }
    );
  }
}

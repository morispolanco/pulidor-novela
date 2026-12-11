import {
  AI_MODELS,
  FOCUS_CHIPS,
  NARRATIVE_VOICES,
  type AnalysisFinding,
  type AnalysisMode,
  type AnalysisResponse,
  type FocusChipId,
  type NarrativeVoice,
  type RewriteProposal,
} from "@/types/editorial";
import { analyzeLocally, computeRhythmMetrics } from "@/lib/local-engine";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const ALLOWED_MODEL_IDS = new Set<string>(AI_MODELS.map((m) => m.id));

const SYSTEM_PROMPT_MANUAL_V1 = `Eres un editor literario de alta precisión adscrito al «Manual de estilo literario (v1.0 · Estética de la narrativa de deslinde)» — Instrucción base (§11).

Principios rectores obligatorios:
1. Narrativa de deslinde (§1): preserva la voz del autor y la verdad escénica; prohíbe moralejas, explicaciones psicológicas obvias y comentarios sentenciosos del narrador.
2. Emoción por sustracción (§2): muestra mediante gestos, objetos y silencios; evita nombrar la emoción con adjetivos o clichés («silencio ensordecedor», «nudo en la garganta», «voz quebrada»).
3. Léxico propio (§3): prefiere «honradez/honrado» a «honestidad/honesto», «suponer» a «asumir», «pero» a «no obstante/sin embargo», «porque» a «dado que/puesto que/debido a que»; suprime posesivos redundantes en partes del cuerpo o prendas propias («la mano», no «su mano») y muletillas de narrador («en realidad», «por supuesto», «cabe señalar»).
4. Diálogos y verbos de habla (§4 y §6): emplea raya larga («—») pegada al parlamento o al inciso, comillas angulares («») y verbos de habla sobrios («dijo», «preguntó», o gesto físico) en vez de verbos teatrales («musitó», «espetó», «inquirió»).
5. Prosa limpia y sintaxis (§5–§6): erradica gerundios adjetivos o de posterioridad («carpeta conteniendo informes» -> «carpeta con informes»), adverbios innecesarios en -mente y prosa de plástico.
6. Norma RAE/ASALE y DPD (§7–§8): aplica tildes vigentes de 2010 («solo», «guion», demostrativos sin tilde) y corrige falsos cognados del inglés («eventualmente» -> «con el tiempo/al final», «librería» -> «biblioteca», «en base a» -> «según»).
7. Bandas rítmicas (§9): cuida el contraste entre oraciones breves (8–15 palabras), medias (15–24) y largas (25–35).

Responde SIEMPRE en español culto panhispánico con ortotipografía de la RAE (comillas angulares «», rayas largas — y títulos en formato de oración).
Devuelve ÚNICAMENTE un objeto JSON válido (sin texto adicional fuera del JSON) con esta estructura exacta:
{
  "diagnosis": "Diagnóstico conciso y preciso del pasaje (2-4 frases).",
  "answer": "Opcional: respuesta directa cuando el modo es aclaracion.",
  "findings": [
    {
      "category": "Nombre breve del hallazgo",
      "section": "§3",
      "excerpt": "fragmento exacto",
      "explanation": "Explicación editorial breve",
      "suggestion": "Alternativa sugerida"
    }
  ],
  "proposals": [
    {
      "id": "prop-1",
      "label": "Nombre breve de la propuesta",
      "text": "Reescritura quirúrgica lista para sustituir exactamente el pasaje subrayado",
      "rationale": "Por qué funciona mejor según el Manual v1.0"
    }
  ]
}`;

export interface OpenRouterAnalyzeParams {
  passage: string;
  paragraph: string;
  mode: AnalysisMode;
  focusChips: FocusChipId[];
  voice: NarrativeVoice;
  model: string;
  instruction?: string;
}

function buildUserPrompt(params: OpenRouterAnalyzeParams): string {
  const voiceObj =
    NARRATIVE_VOICES.find((v) => v.id === params.voice) ?? NARRATIVE_VOICES[0];
  const focusLabels = params.focusChips
    .map((id) => FOCUS_CHIPS.find((c) => c.id === id)?.label ?? id)
    .join(", ");

  const modeLabel =
    params.mode === "estilo"
      ? "Mejorar estilo (diagnóstico estilístico y 2 o 3 propuestas de reescritura quirúrgica)"
      : params.mode === "lexico"
        ? "Mejora léxica (auditoría de calcos, precisión léxica, ortotipografía RAE y 2 propuestas)"
        : "Pedir aclaración (responder la consulta editorial en 'answer' y ofrecer al menos 1 propuesta si procede)";

  return [
    `Modo de consulta: ${modeLabel}`,
    `Perspectiva narrativa: ${voiceObj.label} (${voiceObj.hint})`,
    focusLabels ? `Enfoques seleccionados: ${focusLabels}` : "",
    params.instruction?.trim()
      ? `Instrucción adicional del autor: ${params.instruction.trim()}`
      : "",
    "",
    `Párrafo completo de contexto:`,
    `«${params.paragraph}»`,
    "",
    `Pasaje exacto a intervenir (tus propuestas en "proposals[].text" deben poder reemplazar EXACTAMENTE este fragmento dentro del párrafo):`,
    `«${params.passage}»`,
  ]
    .filter(Boolean)
    .join("\n");
}

interface RawCompletionResult {
  content: string;
  reasoning: string;
  finishReason: string | null;
}

async function consumeOpenRouterResponse(
  res: Response
): Promise<RawCompletionResult> {
  const contentType = res.headers.get("content-type") ?? "";

  if (contentType.includes("text/event-stream") && res.body) {
    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    let content = "";
    let reasoning = "";
    let finishReason: string | null = null;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.startsWith(":")) continue;
        if (!line.startsWith("data:")) continue;
        const dataStr = line.slice(5).trim();
        if (dataStr === "[DONE]") continue;

        try {
          const parsed = JSON.parse(dataStr);
          const choice = parsed?.choices?.[0];
          if (!choice) continue;
          const delta = choice.delta ?? choice.message ?? {};
          if (typeof delta.content === "string") {
            content += delta.content;
          }
          if (typeof delta.reasoning === "string") {
            reasoning += delta.reasoning;
          } else if (typeof delta.reasoning_content === "string") {
            reasoning += delta.reasoning_content;
          }
          if (typeof choice.finish_reason === "string") {
            finishReason = choice.finish_reason;
          }
        } catch {
          // Ignorar fragmentos SSE incompletos o comentarios del proveedor
        }
      }
    }

    return { content: content.trim(), reasoning: reasoning.trim(), finishReason };
  }

  // Respaldo JSON estándar
  const json = await res.json();
  const choice = json?.choices?.[0];
  const msg = choice?.message ?? {};
  const content = typeof msg.content === "string" ? msg.content.trim() : "";
  const reasoning =
    typeof msg.reasoning === "string"
      ? msg.reasoning.trim()
      : typeof msg.reasoning_content === "string"
        ? msg.reasoning_content.trim()
        : "";
  const finishReason =
    typeof choice?.finish_reason === "string" ? choice.finish_reason : null;

  return { content, reasoning, finishReason };
}

function extractJsonObject(raw: string): Record<string, unknown> | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as Record<
          string,
          unknown
        >;
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function callOpenRouterOnce(
  apiKey: string,
  model: string,
  userPrompt: string,
  maxTokens: number
): Promise<RawCompletionResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45_000);

  try {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        // Encabezados estrictamente ASCII/ISO-8859-1
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://pulidor-de-novela.vercel.app",
        "X-Title": "Pulidor de novela - Narrativa de deslinde",
      },
      body: JSON.stringify({
        model,
        stream: true,
        temperature: 0.35,
        max_tokens: maxTokens,
        messages: [
          { role: "system", content: SYSTEM_PROMPT_MANUAL_V1 },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      throw new Error(`OpenRouter HTTP ${response.status}: ${errText.slice(0, 180)}`);
    }

    return await consumeOpenRouterResponse(response);
  } finally {
    clearTimeout(timeout);
  }
}

export async function analyzeWithOpenRouterOrLocal(
  params: OpenRouterAnalyzeParams
): Promise<AnalysisResponse> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  const safeModel = ALLOWED_MODEL_IDS.has(params.model)
    ? params.model
    : AI_MODELS[0].id;

  if (!apiKey) {
    return analyzeLocally({
      passage: params.passage,
      paragraph: params.paragraph,
      mode: params.mode,
      focusChips: params.focusChips,
      voice: params.voice,
      instruction: params.instruction,
      fallbackReason:
        "OPENROUTER_API_KEY no está configurada en el servidor; se empleó el motor local del Manual v1.0.",
    });
  }

  const userPrompt = buildUserPrompt(params);

  try {
    let raw = await callOpenRouterOnce(apiKey, safeModel, userPrompt, 1600);

    // Reintento con mayor max_tokens si un modelo de razonamiento agotó el presupuesto antes de emitir JSON
    if ((!raw.content || raw.finishReason === "length") && raw.reasoning) {
      raw = await callOpenRouterOnce(apiKey, safeModel, userPrompt, 3200);
    }

    const parsed =
      extractJsonObject(raw.content) ?? extractJsonObject(raw.reasoning);

    if (!parsed) {
      throw new Error("El modelo no devolvió un bloque JSON interpretable.");
    }

    const findingsRaw = Array.isArray(parsed.findings) ? parsed.findings : [];
    const findings: AnalysisFinding[] = findingsRaw
      .filter((f): f is Record<string, unknown> => Boolean(f && typeof f === "object"))
      .map((f) => ({
        category: String(f.category ?? "Observación editorial"),
        section: String(f.section ?? "§11"),
        excerpt: String(f.excerpt ?? ""),
        explanation: String(f.explanation ?? ""),
        suggestion: f.suggestion ? String(f.suggestion) : undefined,
      }));

    const proposalsRaw = Array.isArray(parsed.proposals) ? parsed.proposals : [];
    const proposals: RewriteProposal[] = proposalsRaw
      .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === "object"))
      .map((p, idx) => ({
        id: String(p.id ?? `or-prop-${idx + 1}`),
        label: String(p.label ?? `Propuesta ${idx + 1}`),
        text: String(p.text ?? "").trim(),
        rationale: String(p.rationale ?? ""),
      }))
      .filter((p) => p.text.length > 0);

    const localBaseline = analyzeLocally({
      passage: params.passage,
      paragraph: params.paragraph,
      mode: params.mode,
      focusChips: params.focusChips,
      voice: params.voice,
      instruction: params.instruction,
    });

    return {
      source: "openrouter",
      model: safeModel,
      mode: params.mode,
      diagnosis:
        typeof parsed.diagnosis === "string" && parsed.diagnosis.trim()
          ? parsed.diagnosis.trim()
          : localBaseline.diagnosis,
      findings: findings.length > 0 ? findings : localBaseline.findings,
      proposals: proposals.length > 0 ? proposals : localBaseline.proposals,
      rhythm: computeRhythmMetrics(params.passage || params.paragraph),
      answer:
        typeof parsed.answer === "string" && parsed.answer.trim()
          ? parsed.answer.trim()
          : undefined,
    };
  } catch (error) {
    const reason =
      error instanceof Error
        ? `OpenRouter no respondió con éxito (${error.message}). Se aplicó el motor local automáticamente.`
        : "Error de red con OpenRouter. Se aplicó el motor local automáticamente.";

    return analyzeLocally({
      passage: params.passage,
      paragraph: params.paragraph,
      mode: params.mode,
      focusChips: params.focusChips,
      voice: params.voice,
      instruction: params.instruction,
      fallbackReason: reason,
    });
  }
}

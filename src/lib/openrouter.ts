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
Regla técnica crítica: devuelve ÚNICAMENTE un objeto JSON válido, sin bloques markdown ni texto fuera del JSON. Nunca uses comillas dobles rectas sin escapar dentro de los valores de texto; emplea comillas angulares «» en su lugar.

Estructura JSON exacta:
{
  "diagnosis": "Diagnóstico conciso y preciso del pasaje (2-3 frases).",
  "answer": "Respuesta directa si el modo es aclaracion; cadena vacía si no aplica.",
  "findings": [
    {
      "category": "Nombre breve del hallazgo",
      "section": "§3",
      "excerpt": "fragmento detectado",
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
      ? "Mejorar estilo (diagnóstico estilístico y 2 propuestas de reescritura quirúrgica)"
      : params.mode === "lexico"
        ? "Mejora léxica (auditoría de calcos, precisión léxica, ortotipografía RAE y 2 propuestas)"
        : "Pedir aclaración (responder la consulta editorial en 'answer' y ofrecer 1 propuesta si procede)";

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
    `Pasaje exacto a intervenir (tus propuestas en proposals[].text deben poder reemplazar exactamente este fragmento):`,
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

function extractReasoningDetails(details: unknown): string {
  if (!Array.isArray(details)) return "";
  let out = "";
  for (const item of details) {
    if (item && typeof item === "object") {
      const rec = item as Record<string, unknown>;
      if (typeof rec.text === "string") out += rec.text;
      else if (typeof rec.summary === "string") out += rec.summary;
    }
  }
  return out;
}

function parseSseLine(
  rawLine: string,
  acc: { content: string; reasoning: string; finishReason: string | null }
): void {
  const line = rawLine.trim();
  if (!line || line.startsWith(":") || !line.startsWith("data:")) return;
  const dataStr = line.slice(5).trim();
  if (!dataStr || dataStr === "[DONE]") return;

  try {
    const parsed = JSON.parse(dataStr);
    const choice = parsed?.choices?.[0];
    if (!choice) return;
    const delta = choice.delta ?? choice.message ?? {};
    if (typeof delta.content === "string") {
      acc.content += delta.content;
    }
    if (typeof delta.reasoning === "string") {
      acc.reasoning += delta.reasoning;
    } else if (typeof delta.reasoning_content === "string") {
      acc.reasoning += delta.reasoning_content;
    } else if (Array.isArray(delta.reasoning_details)) {
      acc.reasoning += extractReasoningDetails(delta.reasoning_details);
    }
    if (typeof choice.finish_reason === "string") {
      acc.finishReason = choice.finish_reason;
    }
  } catch {
    // Ignorar fragmentos SSE incompletos o latidos del proveedor
  }
}

async function consumeOpenRouterResponse(
  res: Response
): Promise<RawCompletionResult> {
  const contentType = res.headers.get("content-type") ?? "";

  if (contentType.includes("text/event-stream") && res.body) {
    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    const acc = {
      content: "",
      reasoning: "",
      finishReason: null as string | null,
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const rawLine of lines) {
        parseSseLine(rawLine, acc);
      }
    }

    // Procesar cualquier línea residual al cerrar el stream
    if (buffer.trim()) {
      parseSseLine(buffer, acc);
    }

    return {
      content: acc.content.trim(),
      reasoning: acc.reasoning.trim(),
      finishReason: acc.finishReason,
    };
  }

  // Respaldo JSON estándar
  const textBody = await res.text();
  if (!textBody.trim()) {
    return { content: "", reasoning: "", finishReason: null };
  }

  // Algunos proveedores devuelven líneas SSE aunque el Content-Type no lo indique
  if (textBody.includes("data: {")) {
    const acc = {
      content: "",
      reasoning: "",
      finishReason: null as string | null,
    };
    for (const line of textBody.split("\n")) {
      parseSseLine(line, acc);
    }
    return {
      content: acc.content.trim(),
      reasoning: acc.reasoning.trim(),
      finishReason: acc.finishReason,
    };
  }

  const json = JSON.parse(textBody);
  const choice = json?.choices?.[0];
  const msg = choice?.message ?? {};
  const content = typeof msg.content === "string" ? msg.content.trim() : "";
  const reasoning =
    typeof msg.reasoning === "string"
      ? msg.reasoning.trim()
      : typeof msg.reasoning_content === "string"
        ? msg.reasoning_content.trim()
        : extractReasoningDetails(msg.reasoning_details).trim();
  const finishReason =
    typeof choice?.finish_reason === "string" ? choice.finish_reason : null;

  return { content, reasoning, finishReason };
}

function stripThinkBlocks(raw: string): string {
  return raw
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<reasoning>[\s\S]*?<\/reasoning>/gi, "")
    .trim();
}

function repairCommonJsonIssues(candidate: string): string {
  let s = candidate.trim();
  // Quitar comas colgantes antes de } o ]
  s = s.replace(/,\s*([}\]])/g, "$1");
  // Reemplazar saltos de línea literales dentro de cadenas por espacios
  let inString = false;
  let escaped = false;
  let result = "";
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (escaped) {
      result += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      result += ch;
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      result += ch;
      continue;
    }
    if (inString && (ch === "\n" || ch === "\r")) {
      result += "\\n";
      continue;
    }
    result += ch;
  }
  return result;
}

function tryParseJson(candidate: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(candidate);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Intentar reparación de comas colgantes y saltos de línea literales
    try {
      const repaired = repairCommonJsonIssues(candidate);
      const parsed = JSON.parse(repaired);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Extrae el primer objeto JSON válido desde una respuesta que puede contener
 * bloques <think>, cercas markdown ```json, texto previo/posterior o llaves en razonamiento.
 */
export function extractJsonObject(raw: string): Record<string, unknown> | null {
  if (!raw) return null;
  const cleaned = stripThinkBlocks(raw);

  // 1. Buscar bloques ```json ... ``` o ``` ... ```
  const fenceRegex = /```(?:json)?\s*([\s\S]*?)```/gi;
  let fenceMatch: RegExpExecArray | null;
  while ((fenceMatch = fenceRegex.exec(cleaned)) !== null) {
    const parsed = tryParseJson(fenceMatch[1].trim());
    if (parsed) return parsed;
  }

  // 2. Intento directo sobre la cadena limpia
  const direct = tryParseJson(cleaned);
  if (direct) return direct;

  // 3. Escaneo de objetos balanceados { ... } (empezando desde los más externos)
  const candidates: string[] = [];
  let depth = 0;
  let startIdx = -1;
  let inString = false;
  let escaped = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === "\\" && inString) {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;

    if (ch === "{") {
      if (depth === 0) startIdx = i;
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0 && startIdx !== -1) {
        candidates.push(cleaned.slice(startIdx, i + 1));
        startIdx = -1;
      }
    }
  }

  // Preferir el candidato más largo o que contenga "diagnosis" / "proposals"
  candidates.sort((a, b) => {
    const scoreA =
      (a.includes("proposals") ? 2 : 0) + (a.includes("diagnosis") ? 1 : 0);
    const scoreB =
      (b.includes("proposals") ? 2 : 0) + (b.includes("diagnosis") ? 1 : 0);
    if (scoreB !== scoreA) return scoreB - scoreA;
    return b.length - a.length;
  });

  for (const cand of candidates) {
    const parsed = tryParseJson(cand);
    if (parsed) return parsed;
  }

  // 4. Último recurso: primer '{' hasta último '}'
  const first = cleaned.indexOf("{");
  const last = cleaned.lastIndexOf("}");
  if (first !== -1 && last > first) {
    const parsed = tryParseJson(cleaned.slice(first, last + 1));
    if (parsed) return parsed;
  }

  return null;
}

async function callOpenRouterOnce(
  apiKey: string,
  model: string,
  userPrompt: string,
  maxTokens: number,
  stream: boolean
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
        stream,
        temperature: 0.3,
        max_tokens: maxTokens,
        messages: [
          { role: "system", content: SYSTEM_PROMPT_MANUAL_V1 },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      throw new Error(
        `OpenRouter HTTP ${response.status}: ${errText.slice(0, 180)}`
      );
    }

    return await consumeOpenRouterResponse(response);
  } finally {
    clearTimeout(timeout);
  }
}

function buildResponseFromProse(
  rawText: string,
  safeModel: string,
  params: OpenRouterAnalyzeParams,
  localBaseline: AnalysisResponse
): AnalysisResponse | null {
  const cleaned = stripThinkBlocks(rawText)
    .replace(/^```[a-z]*\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  if (cleaned.length < 30) return null;

  // Extraer una posible propuesta entre comillas angulares si es suficientemente larga
  const angularMatches = Array.from(cleaned.matchAll(/«([^»]{20,})»/g)).map(
    (m) => m[1].trim()
  );

  const proposals: RewriteProposal[] =
    angularMatches.length > 0
      ? angularMatches.slice(0, 2).map((txt, idx) => ({
          id: `or-prose-${idx + 1}`,
          label: `Propuesta editorial ${idx + 1}`,
          text: txt,
          rationale:
            "Sugerencia extraída de la respuesta editorial del modelo conforme al Manual v1.0.",
        }))
      : localBaseline.proposals;

  return {
    source: "openrouter",
    model: safeModel,
    mode: params.mode,
    diagnosis: cleaned.slice(0, 900),
    findings: localBaseline.findings,
    proposals,
    rhythm: computeRhythmMetrics(params.passage || params.paragraph),
    answer: params.mode === "aclaracion" ? cleaned : undefined,
  };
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
  const localBaseline = analyzeLocally({
    passage: params.passage,
    paragraph: params.paragraph,
    mode: params.mode,
    focusChips: params.focusChips,
    voice: params.voice,
    instruction: params.instruction,
  });

  try {
    // 1. Primer intento en streaming SSE con presupuesto holgado para modelos de razonamiento
    let raw = await callOpenRouterOnce(apiKey, safeModel, userPrompt, 2400, true);
    let parsed =
      extractJsonObject(raw.content) ?? extractJsonObject(raw.reasoning);

    // 2. Reintento sin streaming y con mayor max_tokens si el razonamiento truncó o no emitió JSON válido
    if (!parsed) {
      const retryPrompt = `${userPrompt}\n\nDevuelve únicamente el objeto JSON válido (sin texto adicional ni cercas markdown).`;
      const retryRaw = await callOpenRouterOnce(
        apiKey,
        safeModel,
        retryPrompt,
        4096,
        false
      );
      const retryParsed =
        extractJsonObject(retryRaw.content) ??
        extractJsonObject(retryRaw.reasoning);

      if (retryParsed) {
        parsed = retryParsed;
        raw = retryRaw;
      } else if (retryRaw.content.length > raw.content.length) {
        raw = retryRaw;
      }
    }

    if (!parsed) {
      // 3. Si el modelo respondió en español útil (aunque sin JSON estricto), aprovechar su respuesta
      const proseFallback = buildResponseFromProse(
        raw.content,
        safeModel,
        params,
        localBaseline
      );
      if (proseFallback) {
        return proseFallback;
      }
      throw new Error("El modelo no devolvió contenido editorial interpretable.");
    }

    const findingsRaw = Array.isArray(parsed.findings) ? parsed.findings : [];
    const findings: AnalysisFinding[] = findingsRaw
      .filter((f): f is Record<string, unknown> =>
        Boolean(f && typeof f === "object")
      )
      .map((f) => ({
        category: String(f.category ?? "Observación editorial"),
        section: String(f.section ?? "§11"),
        excerpt: String(f.excerpt ?? ""),
        explanation: String(f.explanation ?? ""),
        suggestion: f.suggestion ? String(f.suggestion) : undefined,
      }));

    const proposalsRaw = Array.isArray(parsed.proposals) ? parsed.proposals : [];
    const proposals: RewriteProposal[] = proposalsRaw
      .filter((p): p is Record<string, unknown> =>
        Boolean(p && typeof p === "object")
      )
      .map((p, idx) => ({
        id: String(p.id ?? `or-prop-${idx + 1}`),
        label: String(p.label ?? `Propuesta ${idx + 1}`),
        text: String(p.text ?? "").trim(),
        rationale: String(p.rationale ?? ""),
      }))
      .filter((p) => p.text.length > 0);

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

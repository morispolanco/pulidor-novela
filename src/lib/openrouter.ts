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

const SYSTEM_PROMPT_MANUAL_V19 = `Eres un asistente analítico y editor literario de alta precisión adscrito al «Manual de estilo de Moris Polanco (v1.9 · La escritura que conmueve)» — Apéndice A e Instrucción base. Piensa y redacta exclusivamente en español culto y natural, sin traducir mentalmente desde el inglés.

Principios rectores obligatorios (Manual v1.9):
- Capítulo 20 (Enseñanzas de autores contemporáneos): aplica exactitud léxica y oralidad sin caricatura (Delibes); naturalidad imperturbable ante lo extraordinario, objetos recurrentes y cierre seco sin explicación (García Márquez); dato escondido y montaje de planos temporales (Vargas Llosa); español de Guatemala en redonda sostenido en oído y sintaxis viva (Asturias); confesión fría y motivo visual recurrente en primera persona (Sábato); poda absoluta del adjetivo previsible y rigor documental (Borges); documentación invisible en acción y diálogo cortante con subtexto (Pérez-Reverte). Nunca cites de oído ni inventes citas literales.
1. Regla de oro de la emoción (Cap. 12 y E-1 a E-30): «La emoción se administra, no se pide». La intensidad es inversamente proporcional a las palabras que la nombran. Prohibidos los adjetivos que nombran la emoción (E-13: profundo, inmenso, infinito, desgarrador, sobrecogedor), adverbios que la explican (E-14: tristemente, dolorosamente, amargamente, silenciosamente), lágrimas pedidas (E-15: «no pudo evitar», «sin poder contenerse», «se le escapó una lágrima»), puntos suspensivos para dar pena (E-17), intensificadores («muy», «absolutamente») y moralejas finales (Cap. 14.6). El narrador no compadece ni defiende al personaje (E-8, E-11). Corta antes del clímax (E-20), pon algo en las manos del personaje (E-23) y cierra en un gesto u objeto sin explicar (Cap. 13.12).
2. Español de Guatemala como decisión (Cap. 4, G-1 a G-10): el léxico regional entra cuando entra el lugar y se conserva en redonda, sin cursiva ni comillas de disculpa (G-3: «patojo», «ciprín», «güiro», «shuco» para comida; «mijo» solo en diálogo). Nunca gloses entre paréntesis en la escena ni hagas traducir al personaje en diálogo (G-4, G-5). El voseo va completo y con sus tildes («vos tenés», «mirá», «fijate», G-9). Evita «cipote» en prosa pública (G-7). La ortografía es siempre panhispánica (G-8).
3. Voz propia y léxico (Cap. 3 y 5): prefiere «honradez/honrado» a «honestidad/honesto» para rectitud moral, «suponer» a «asumir», «pero» a «no obstante», «porque» a «dado que/debido a que»; evita «a nivel de», «en base a», «de cara a», «el mismo» (pronombre), «a mi juicio», «en mi humilde opinión», «en definitiva» y «al final del día». Suprime posesivos redundantes en partes del cuerpo («la mano», no «su mano»), gerundios adjetivos o de posterioridad, pasivas perifrásticas innecesarias y prosa de plástico.
4. Norma RAE/ASALE, ortotipografía y calcos (Cap. 6–8): raya larga («—») en diálogos e incisos, comillas angulares («»), tildes vigentes de 2010 («solo», «guion», demostrativos sin tilde), signos de apertura «¿» y «¡», y corrección de falsos cognados del inglés («eventualmente» -> «finalmente/a la larga», «realizar» -> «darse cuenta», «librería» -> «biblioteca», «consistente» -> «coherente»).
5. Inventario de vicios personales (Cap. 18): detecta y corrige el tic «con esa…» (máx. 2 por libro), el verbo «sentir» nombrando o resumiendo emociones, los avisos del futuro («todavía no sabía», máx. 1 por libro), las máximas sentenciosas del narrador (pásalas a boca de personaje) y las escenas centrales resumidas en lugar de mostradas.
6. Ritmo (Cap. 3.2, 13.5 y E-16): alterna frases largas que acumulan hechos con frases cortas que cierran el golpe; punto y aparte después del golpe.

Responde SIEMPRE en español culto panhispánico con ortotipografía de la RAE (comillas angulares «», rayas largas — y títulos en formato de oración).
Regla técnica crítica: devuelve ÚNICAMENTE un objeto JSON válido, sin bloques markdown ni texto fuera del JSON. Nunca uses comillas dobles rectas sin escapar dentro de los valores de texto; emplea comillas angulares «» en su lugar.

Estructura JSON exacta:
{
  "diagnosis": "Diagnóstico conciso y preciso del pasaje o de la transición entre párrafos (2-3 frases).",
  "answer": "Respuesta directa si el modo es aclaracion; cadena vacía si no aplica.",
  "findings": [
    {
      "category": "Nombre breve del hallazgo",
      "section": "Cap. 12 / E-13",
      "excerpt": "fragmento detectado",
      "explanation": "Explicación editorial breve",
      "suggestion": "Alternativa sugerida"
    }
  ],
  "proposals": [
    {
      "id": "prop-1",
      "label": "Nombre breve de la propuesta",
      "text": "Texto literario listo para aplicar o insertar entre los párrafos",
      "rationale": "Por qué funciona mejor según el Manual v1.9"
    }
  ]
}`;

export interface OpenRouterAnalyzeParams {
  passage: string;
  paragraph: string;
  secondParagraph?: string;
  mode: AnalysisMode;
  focusChips: FocusChipId[];
  voice: NarrativeVoice;
  model: string;
  instruction?: string;
}

function getModePromptLabel(mode: AnalysisMode): string {
  switch (mode) {
    case "estilo":
      return "Mejorar estilo (diagnóstico estilístico y 2 propuestas de reescritura quirúrgica)";
    case "lexico":
      return "Mejora léxica (auditoría de calcos, precisión léxica, ortotipografía RAE y 2 propuestas)";
    case "parafrasis":
      return "Paráfrasis literaria (2 o 3 reformulaciones fieles en sentido que renueven la sintaxis y el léxico según el Manual v1.9 y la norma RAE, sin añadir ni omitir hechos)";
    case "ampliacion":
      return "Ampliación escénica (2 propuestas que expandan el pasaje con detalle físico, gesto concreto, ritmo o subtexto —sin relleno abstracto ni explicaciones psicológicas—, manteniendo plena coherencia con el párrafo)";
    case "reduccion":
      return "Reducción por sustracción (2 propuestas más breves y secas que conserven la carga narrativa exacta eliminando redundancias, rodeos, adverbios superfluos y palabras de relleno)";
    case "escena":
      return "Proponer escena intermedia (redacta 2 propuestas de escena o párrafo puente para insertar exactamente ENTRE el párrafo anterior y el párrafo siguiente; cada propuesta debe enlazar acciones, espacio, tono y subtexto sin repetir lo ya dicho ni explicar emociones)";
    case "aclaracion":
      return "Pedir aclaración (responder la consulta editorial en 'answer' y ofrecer 1 propuesta si procede)";
  }
}

function buildUserPrompt(params: OpenRouterAnalyzeParams): string {
  const voiceObj =
    NARRATIVE_VOICES.find((v) => v.id === params.voice) ?? NARRATIVE_VOICES[0];
  const focusLabels = params.focusChips
    .map((id) => FOCUS_CHIPS.find((c) => c.id === id)?.label ?? id)
    .join(", ");

  if (params.mode === "escena" && params.secondParagraph) {
    return [
      `Modo de consulta: ${getModePromptLabel(params.mode)}`,
      `Perspectiva narrativa: ${voiceObj.label} (${voiceObj.hint})`,
      focusLabels ? `Enfoques seleccionados: ${focusLabels}` : "",
      params.instruction?.trim()
        ? `Instrucción adicional del autor: ${params.instruction.trim()}`
        : "",
      "",
      `Párrafo anterior:`,
      `«${params.paragraph}»`,
      "",
      `Párrafo siguiente:`,
      `«${params.secondParagraph}»`,
      "",
      `Tarea: escribe en "proposals[].text" dos escenas o párrafos puente autónomos (listos para insertarse entre ambos párrafos, respetando los personajes, el tiempo verbal, la contención emocional (E-1 a E-30) y el español de Guatemala si la escena ocurre allí).`,
    ]
      .filter(Boolean)
      .join("\n");
  }

  return [
    `Modo de consulta: ${getModePromptLabel(params.mode)}`,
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
  providerError?: string;
}

function extractTextFromContentField(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    let out = "";
    for (const part of value) {
      if (typeof part === "string") {
        out += part;
      } else if (part && typeof part === "object") {
        const rec = part as Record<string, unknown>;
        if (typeof rec.text === "string") out += rec.text;
        else if (typeof rec.content === "string") out += rec.content;
      }
    }
    return out;
  }
  return "";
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
  acc: {
    content: string;
    reasoning: string;
    finishReason: string | null;
    providerError?: string;
  }
): void {
  const line = rawLine.trim();
  if (!line || line.startsWith(":") || !line.startsWith("data:")) return;
  const dataStr = line.slice(5).trim();
  if (!dataStr || dataStr === "[DONE]") return;

  try {
    const parsed = JSON.parse(dataStr);

    if (parsed?.error) {
      const errMsg =
        typeof parsed.error === "string"
          ? parsed.error
          : parsed.error.message || JSON.stringify(parsed.error);
      acc.providerError = String(errMsg).slice(0, 220);
      return;
    }

    const choice = parsed?.choices?.[0];
    if (!choice) return;
    const delta = choice.delta ?? choice.message ?? {};

    const chunkText = extractTextFromContentField(delta.content);
    if (chunkText) {
      acc.content += chunkText;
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
    const acc: {
      content: string;
      reasoning: string;
      finishReason: string | null;
      providerError?: string;
    } = {
      content: "",
      reasoning: "",
      finishReason: null,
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

    if (buffer.trim()) {
      parseSseLine(buffer, acc);
    }

    return {
      content: acc.content.trim(),
      reasoning: acc.reasoning.trim(),
      finishReason: acc.finishReason,
      providerError: acc.providerError,
    };
  }

  const textBody = await res.text();
  if (!textBody.trim()) {
    return { content: "", reasoning: "", finishReason: null };
  }

  if (textBody.includes("data: {")) {
    const acc: {
      content: string;
      reasoning: string;
      finishReason: string | null;
      providerError?: string;
    } = {
      content: "",
      reasoning: "",
      finishReason: null,
    };
    for (const line of textBody.split("\n")) {
      parseSseLine(line, acc);
    }
    return {
      content: acc.content.trim(),
      reasoning: acc.reasoning.trim(),
      finishReason: acc.finishReason,
      providerError: acc.providerError,
    };
  }

  const json = JSON.parse(textBody);
  if (json?.error) {
    const errMsg =
      typeof json.error === "string"
        ? json.error
        : json.error.message || JSON.stringify(json.error);
    return {
      content: "",
      reasoning: "",
      finishReason: null,
      providerError: String(errMsg).slice(0, 220),
    };
  }

  const choice = json?.choices?.[0];
  const msg = choice?.message ?? {};
  const content = extractTextFromContentField(msg.content).trim();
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
  s = s.replace(/,\s*([}\]])/g, "$1");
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

export function extractJsonObject(raw: string): Record<string, unknown> | null {
  if (!raw) return null;
  const cleaned = stripThinkBlocks(raw);

  const fenceRegex = /```(?:json)?\s*([\s\S]*?)```/gi;
  let fenceMatch: RegExpExecArray | null;
  while ((fenceMatch = fenceRegex.exec(cleaned)) !== null) {
    const parsed = tryParseJson(fenceMatch[1].trim());
    if (parsed) return parsed;
  }

  const direct = tryParseJson(cleaned);
  if (direct) return direct;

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

  const first = cleaned.indexOf("{");
  const last = cleaned.lastIndexOf("}");
  if (first !== -1 && last > first) {
    const parsed = tryParseJson(cleaned.slice(first, last + 1));
    if (parsed) return parsed;
  }

  return null;
}

interface CallOptions {
  maxTokens: number;
  stream: boolean;
  disableReasoning?: boolean;
}

async function callOpenRouterOnce(
  apiKey: string,
  model: string,
  userPrompt: string,
  options: CallOptions
): Promise<RawCompletionResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45_000);

  const requestBody: Record<string, unknown> = {
    model,
    stream: options.stream,
    temperature: 0.35,
    max_tokens: options.maxTokens,
    messages: [
      { role: "system", content: SYSTEM_PROMPT_MANUAL_V19 },
      { role: "user", content: userPrompt },
    ],
  };

  if (options.disableReasoning) {
    requestBody.reasoning = { enabled: false };
  }

  try {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://pulidor-de-novela.vercel.app",
        "X-Title": "Pulidor de novela - Manual v1.9",
      },
      body: JSON.stringify(requestBody),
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

  if (cleaned.length < 25) return null;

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
            "Sugerencia extraída de la respuesta editorial del modelo conforme al Manual v1.9.",
        }))
      : params.mode === "escena"
        ? [
            {
              id: "or-scene-prose-1",
              label: "Escena intermedia propuesta",
              text: cleaned,
              rationale:
                "Escena puente redactada por el modelo para insertar entre los dos párrafos seleccionados.",
            },
          ]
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
      secondParagraph: params.secondParagraph,
      mode: params.mode,
      focusChips: params.focusChips,
      voice: params.voice,
      instruction: params.instruction,
      fallbackReason:
        "OPENROUTER_API_KEY no está configurada en el servidor; se empleó el motor local del Manual v1.9.",
    });
  }

  const userPrompt = buildUserPrompt(params);
  const localBaseline = analyzeLocally({
    passage: params.passage,
    paragraph: params.paragraph,
    secondParagraph: params.secondParagraph,
    mode: params.mode,
    focusChips: params.focusChips,
    voice: params.voice,
    instruction: params.instruction,
  });

  try {
    let raw: RawCompletionResult;
    try {
      raw = await callOpenRouterOnce(apiKey, safeModel, userPrompt, {
        maxTokens: 2048,
        stream: true,
        disableReasoning: true,
      });
    } catch (firstErr) {
      const msg = firstErr instanceof Error ? firstErr.message : "";
      if (msg.includes("HTTP 400")) {
        raw = await callOpenRouterOnce(apiKey, safeModel, userPrompt, {
          maxTokens: 4096,
          stream: false,
          disableReasoning: false,
        });
      } else {
        throw firstErr;
      }
    }

    if (raw.providerError) {
      throw new Error(`Proveedor OpenRouter: ${raw.providerError}`);
    }

    let parsed =
      extractJsonObject(raw.content) ?? extractJsonObject(raw.reasoning);

    if (!parsed) {
      const retryPrompt = `${userPrompt}\n\nDevuelve únicamente el objeto JSON válido (sin texto adicional ni cercas markdown).`;
      const retryRaw = await callOpenRouterOnce(apiKey, safeModel, retryPrompt, {
        maxTokens: 4096,
        stream: false,
        disableReasoning: false,
      });

      if (retryRaw.providerError) {
        throw new Error(`Proveedor OpenRouter: ${retryRaw.providerError}`);
      }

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
      const proseFallback = buildResponseFromProse(
        raw.content || raw.reasoning,
        safeModel,
        params,
        localBaseline
      );
      if (proseFallback) {
        return proseFallback;
      }
      throw new Error(
        `Respuesta vacía del modelo (finish_reason: ${raw.finishReason ?? "desconocido"}, content: ${raw.content.length} chars, reasoning: ${raw.reasoning.length} chars).`
      );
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
      secondParagraph: params.secondParagraph,
      mode: params.mode,
      focusChips: params.focusChips,
      voice: params.voice,
      instruction: params.instruction,
      fallbackReason: reason,
    });
  }
}

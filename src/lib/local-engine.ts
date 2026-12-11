import type {
  AnalysisFinding,
  AnalysisMode,
  AnalysisResponse,
  FocusChipId,
  NarrativeVoice,
  RewriteProposal,
  RhythmBandMetrics,
} from "@/types/editorial";

const STOPWORDS = new Set([
  "para",
  "como",
  "pero",
  "sobre",
  "entre",
  "desde",
  "hasta",
  "hacia",
  "cuando",
  "donde",
  "porque",
  "aunque",
  "mientras",
  "después",
  "antes",
  "también",
  "todo",
  "toda",
  "todos",
  "todas",
  "este",
  "esta",
  "estos",
  "estas",
  "aquel",
  "aquella",
  "había",
  "tenía",
  "estaba",
  "eran",
  "fueron",
  "sido",
  "siempre",
  "nunca",
  "nada",
  "nadie",
  "algo",
  "alguien",
  "ellos",
  "ellas",
  "nosotros",
  "ustedes",
  "quien",
  "quienes",
  "cual",
  "cuales",
  "cada",
  "otro",
  "otra",
  "otros",
  "otras",
  "mismo",
  "misma",
  "solo",
  "sólo",
  "más",
  "menos",
  "muy",
  "bien",
  "aquí",
  "allí",
  "entonces",
  "luego",
  "ahora",
  "pues",
]);

interface PatternRule {
  regex: RegExp;
  category: string;
  section: string;
  explanation: string;
  suggestion: string;
  replaceWith?: string | ((match: string, ...args: string[]) => string);
}

const LEXICAL_AND_STYLE_RULES: PatternRule[] = [
  // §3 Preferencias léxicas
  {
    regex: /\bhonestidad\b/gi,
    category: "Preferencia léxica",
    section: "§3",
    explanation:
      "En español literario tradicional, «honestidad» tiende al calco semántico del inglés (honesty). Conviene reservarla al pudor o la decencia y usar «honradez» o «franqueza».",
    suggestion: "honradez",
    replaceWith: (m) => (m[0] === "H" ? "Honradez" : "honradez"),
  },
  {
    regex: /\bhonest(o|a|os|as)\b/gi,
    category: "Preferencia léxica",
    section: "§3",
    explanation:
      "Evita el calco «honesto» cuando equivale a recto o sincero; prefiere «honrado» o «franco».",
    suggestion: "honrado / sincero",
    replaceWith: (m, ending) =>
      (m[0] === "H" ? "Honrad" : "honrad") + ending.toLowerCase(),
  },
  {
    regex: /\basumi(ó|o|r|a|ía|eron|endo)\b/gi,
    category: "Preferencia léxica",
    section: "§3",
    explanation:
      "«Asumir» con el sentido de dar por hecho es anglicismo (to assume). En español corresponde «suponer» o «dar por sentado».",
    suggestion: "supuso / suponer",
    replaceWith: (m, ending) => {
      const cap = m[0] === "A";
      const map: Record<string, string> = {
        ó: "supuso",
        o: "supuso",
        r: "suponer",
        ía: "suponía",
        a: "suponía",
        eron: "supusieron",
        endo: "suponiendo",
      };
      const word = map[ending.toLowerCase()] ?? "supuso";
      return cap ? word[0].toUpperCase() + word.slice(1) : word;
    },
  },
  {
    regex: /\bno obstante\b/gi,
    category: "Fórmula burocrática",
    section: "§3",
    explanation:
      "«No obstante» introduce tono administrativo en la narración. El conector limpio de la narrativa de deslinde es «pero».",
    suggestion: "pero",
    replaceWith: (m) => (m[0] === "N" ? "Pero" : "pero"),
  },
  {
    regex: /\b(dado que|puesto que|debido a que)\b/gi,
    category: "Fórmula burocrática",
    section: "§3",
    explanation:
      "Locución causal propia de informes o ensayos. En ficción resulta más natural y directa la conjunción «porque».",
    suggestion: "porque",
    replaceWith: (m) => (m[0] === m[0].toUpperCase() ? "Porque" : "porque"),
  },
  // §3 Fórmulas prohibidas en narrador
  {
    regex:
      /\b(en realidad|por supuesto|cabe señalar|sin lugar a dudas|a fin de cuentas|dicho esto|como es sabido|de alguna manera|en cierto modo)\b/gi,
    category: "Fórmula prohibida en narrador",
    section: "§3",
    explanation:
      "Muletilla explicativa o ensayística que rompe la inmersión escénica. Muestra el hecho sin apostillarlo.",
    suggestion: "Suprimir la muletilla y dejar el hecho desnudo",
  },
  // §3 Posesivos redundantes
  {
    regex:
      /\bsu\s+(mano|cabeza|bolsillo|rostro|cara|espalda|pecho|garganta|hombro|frente|abrigo|chaqueta|cuello|brazo)\b/gi,
    category: "Posesivo redundante",
    section: "§3",
    explanation:
      "En español no se usa posesivo ante partes del cuerpo o prendas propias cuando el sujeto está claro; basta el artículo determinado.",
    suggestion: "Sustituir «su» por «el» o «la»",
    replaceWith: (m, noun) => {
      const feminine = new Set([
        "mano",
        "cabeza",
        "cara",
        "espalda",
        "garganta",
        "frente",
        "chaqueta",
      ]);
      const art = feminine.has(noun.toLowerCase()) ? "la" : "el";
      const lead = m[0] === "S" ? art[0].toUpperCase() + art.slice(1) : art;
      return `${lead} ${noun}`;
    },
  },
  {
    regex: /\bsus\s+(ojos|manos|bolsillos|labios|hombros|brazos|dedos|pies)\b/gi,
    category: "Posesivo redundante",
    section: "§3",
    explanation:
      "Posesivo redundante en partes del cuerpo o prendas del propio sujeto. Emplea el artículo determinado («los» / «las»).",
    suggestion: "Sustituir «sus» por «los» o «las»",
    replaceWith: (m, noun) => {
      const feminine = new Set(["manos"]);
      const art = feminine.has(noun.toLowerCase()) ? "las" : "los";
      const lead = m[0] === "S" ? art[0].toUpperCase() + art.slice(1) : art;
      return `${lead} ${noun}`;
    },
  },
  // §4 Verbos teatrales de habla
  {
    regex:
      /\b(musitó|espetó|inquirió|farfulló|bramó|exclamó|masculló|vociferó|profirió|balbuceó|sentenció)\b/gi,
    category: "Verbo teatral de habla",
    section: "§4",
    explanation:
      "Los verbos de habla efectistas recargan el diálogo y duplican el matiz. Prefiere «dijo», «preguntó» o un gesto físico breve.",
    suggestion: "dijo",
    replaceWith: (m) => (m[0] === m[0].toUpperCase() ? "Dijo" : "dijo"),
  },
  // §5 Clichés
  {
    regex:
      /\b(un silencio ensordecedor|silencio ensordecedor|un escalofrío le recorrió la espalda|corazón latía a mil|nudo en la garganta|lágrimas rodaron por sus mejillas|tiempo pareció detenerse|mirada perdida en el horizonte|un mar de dudas|con voz quebrada)\b/gi,
    category: "Cliché o prosa de plástico",
    section: "§5",
    explanation:
      "Fórmula desgastada que adormece la percepción del lector. Sustitúyela por un detalle sensorial preciso o elimínala por sustracción.",
    suggestion: "Reemplazar por una observación física sobria y concreta",
    replaceWith: (m) => {
      const lower = m.toLowerCase();
      if (lower.includes("silencio ensordecedor")) {
        return lower.startsWith("un ") ? "un silencio espeso" : "silencio espeso";
      }
      if (lower.includes("con voz quebrada")) {
        return "en voz baja";
      }
      return m;
    },
  },
  // §5-§6 Gerundios adjetivos
  {
    regex:
      /\b(conteniendo|siendo|incluyendo|mostrando|indicando|presentando)\b/gi,
    category: "Gerundio adjetivo o impropio",
    section: "§5–§6",
    explanation:
      "El gerundio con función adjetiva (p. ej., «carpeta conteniendo informes») es impropio en español culto. Cámbialo por «con» o una oración de relativo («que contenía»).",
    suggestion: "con / que contenía",
    replaceWith: (m) => {
      const lower = m.toLowerCase();
      if (lower === "conteniendo") return "con";
      if (lower === "incluyendo") return "con";
      if (lower === "mostrando") return "que mostraba";
      if (lower === "indicando") return "que indicaba";
      return m;
    },
  },
  // §7 Tildes obsoletas RAE 2010
  {
    regex: /\bsólo\b/gi,
    category: "Ortotipografía y tildes RAE",
    section: "§7",
    explanation:
      "Según la Ortografía de la lengua española (RAE/ASALE, 2010), «solo» se escribe sin tilde también en función adverbial.",
    suggestion: "solo",
    replaceWith: (m) => (m[0] === "S" ? "Solo" : "solo"),
  },
  {
    regex: /\bguión\b/gi,
    category: "Ortotipografía y tildes RAE",
    section: "§7",
    explanation:
      "«Guion» es monosílabo a efectos ortográficos y se escribe sin tilde desde la reforma de 2010.",
    suggestion: "guion",
    replaceWith: (m) => (m[0] === "G" ? "Guion" : "guion"),
  },
  {
    regex: /\b(éste|ésta|éstos|éstas|ése|ésa|ésos|ésas|aquél|aquélla|aquéllos|aquéllas)\b/gi,
    category: "Ortotipografía y tildes RAE",
    section: "§7",
    explanation:
      "Los demostrativos pronominales no llevan tilde según la norma panhispánica vigente.",
    suggestion: "Suprimir la tilde del demostrativo",
    replaceWith: (m) =>
      m
        .replace(/é/g, "e")
        .replace(/É/g, "E")
        .replace(/á/g, "a")
        .replace(/Á/g, "A"),
  },
  // §8 Calcos DPD y falsos cognados del inglés
  {
    regex: /\beventualmente\b/gi,
    category: "Falso cognado (DPD)",
    section: "§8",
    explanation:
      "En español «eventualmente» significa «quizá» o «por si acaso», no «al final» (inglés eventually). Usa «con el tiempo» o «al final».",
    suggestion: "con el tiempo / al final",
    replaceWith: (m) => (m[0] === "E" ? "Con el tiempo" : "con el tiempo"),
  },
  {
    regex: /\blibrería\b/gi,
    category: "Falso cognado (DPD)",
    section: "§8",
    explanation:
      "Si el lugar guarda expedientes, archivos o libros de consulta (no una tienda de libros), «librería» es calco de library; corresponde «biblioteca».",
    suggestion: "biblioteca",
    replaceWith: (m) => (m[0] === "L" ? "Biblioteca" : "biblioteca"),
  },
  {
    regex: /\b(en base a|a nivel de|en orden a|aplicar para)\b/gi,
    category: "Calco sintáctico (DPD)",
    section: "§8",
    explanation:
      "Giro burocrático o calco del inglés desaconsejado por el Diccionario panhispánico de dudas.",
    suggestion: "con base en / según / para / solicitar",
    replaceWith: (m) => {
      const l = m.toLowerCase();
      if (l === "en base a") return "según";
      if (l === "a nivel de") return "en cuanto a";
      if (l === "en orden a") return "para";
      if (l === "aplicar para") return "solicitar";
      return m;
    },
  },
];

export function computeRhythmMetrics(text: string): RhythmBandMetrics {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) {
    return {
      sentenceCount: 0,
      averageWords: 0,
      shortCount: 0,
      mediumCount: 0,
      longCount: 0,
      tooShortCount: 0,
      tooLongCount: 0,
      bandSummary: "Sin oraciones para medir.",
    };
  }

  const sentences = cleaned
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  let totalWords = 0;
  let shortCount = 0;
  let mediumCount = 0;
  let longCount = 0;
  let tooShortCount = 0;
  let tooLongCount = 0;

  for (const s of sentences) {
    const words = s.split(/\s+/).filter(Boolean).length;
    totalWords += words;
    if (words < 8) tooShortCount++;
    else if (words <= 15) shortCount++;
    else if (words <= 24) mediumCount++;
    else if (words <= 35) longCount++;
    else tooLongCount++;
  }

  const sentenceCount = sentences.length;
  const averageWords =
    sentenceCount > 0 ? Math.round((totalWords / sentenceCount) * 10) / 10 : 0;

  const parts: string[] = [];
  if (tooShortCount) parts.push(`${tooShortCount} telegráfica(s) (<8)`);
  if (shortCount) parts.push(`${shortCount} breve(s) (8–15)`);
  if (mediumCount) parts.push(`${mediumCount} media(s) (15–24)`);
  if (longCount) parts.push(`${longCount} larga(s) (25–35)`);
  if (tooLongCount) parts.push(`${tooLongCount} sobrecargada(s) (>35)`);

  return {
    sentenceCount,
    averageWords,
    shortCount,
    mediumCount,
    longCount,
    tooShortCount,
    tooLongCount,
    bandSummary:
      parts.length > 0
        ? `${sentenceCount} oración(es), media de ${averageWords} palabras: ${parts.join(", ")}.`
        : "Sin datos suficientes.",
  };
}

function detectOrthotypography(text: string): AnalysisFinding[] {
  const findings: AnalysisFinding[] = [];

  // Guion corto en diálogos
  if (/(^|\s)-[A-ZÁÉÍÓÚÑa-záéíóúñ¡¿]/.test(text)) {
    findings.push({
      category: "Ortotipografía de diálogo RAE",
      section: "§6",
      excerpt: "Guion corto (-) en intervención o inciso de diálogo",
      explanation:
        "Los diálogos en español emplean siempre raya larga («—»), pegada al parlamento o al inciso del narrador, nunca guion corto.",
      suggestion: "Sustituir «-» por raya larga «—»",
    });
  }

  // Comillas inglesas o rectas
  if (/"[^"]+"|“[^”]+”/.test(text)) {
    const match = text.match(/"[^"]+"|“[^”]+”/);
    findings.push({
      category: "Comillas angulares RAE",
      section: "§6",
      excerpt: match ? match[0] : 'Comillas rectas ("...")',
      explanation:
        "La norma panhispánica recomienda las comillas angulares o españolas («») en primer nivel para citas, rótulos y énfasis.",
      suggestion: "Reemplazar por comillas angulares «…»",
    });
  }

  return findings;
}

function detectAdverbsMente(text: string): AnalysisFinding[] {
  const matches = text.match(/\b[a-záéíóúñ]{4,}mente\b/gi) ?? [];
  const nonEventualmente = matches.filter(
    (w) => w.toLowerCase() !== "eventualmente"
  );
  if (nonEventualmente.length === 0) return [];

  return [
    {
      category: "Adverbio en -mente",
      section: "§5",
      excerpt: nonEventualmente.join(", "),
      explanation:
        "Los adverbios en -mente lastran el ritmo y suelen delatar un verbo débil. Valora sustituirlos por un verbo más preciso o una locución breve.",
      suggestion: "Sustituir por verbo preciso o suprimir",
    },
  ];
}

function detectRepetitions(paragraph: string): AnalysisFinding[] {
  const words = paragraph
    .toLowerCase()
    .replace(/[^a-záéíóúüñ\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOPWORDS.has(w));

  const counts = new Map<string, number>();
  for (const w of words) {
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }

  const repeated = Array.from(counts.entries())
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  if (repeated.length === 0) return [];

  return [
    {
      category: "Repetición léxica en el párrafo",
      section: "§3",
      excerpt: repeated.map(([w, c]) => `«${w}» (${c}×)`).join(", "),
      explanation:
        "La proximidad de voces plenas repetidas genera eco involuntario. Salvo anáfora deliberada, conviene variar o podar.",
      suggestion: "Variar el término o elidir la repetición",
    },
  ];
}

function detectFillerVerbs(text: string): AnalysisFinding[] {
  const matches =
    text.match(
      /\b(hacer|hizo|hacía|tener|tuvo|tenía|poner|puso|ponía|dar|dio|daba|haber|había)\b/gi
    ) ?? [];
  if (matches.length < 3) return [];

  return [
    {
      category: "Verbos comodín",
      section: "§4",
      excerpt: matches.slice(0, 5).join(", "),
      explanation:
        "Concentración de verbos comodín (hacer, tener, poner, dar, haber). Sustituir al menos uno por un verbo de acción concreta afila la escena.",
      suggestion: "Elegir verbos específicos de acción o percepción",
    },
  ];
}

function applyDeterministicCleanup(text: string): string {
  let out = text;

  // 1. Comillas rectas o inglesas -> angulares
  out = out.replace(/"([^"]+)"/g, "«$1»").replace(/“([^”]+)”/g, "«$1»");

  // 2. Guion corto de diálogo -> raya larga
  out = out.replace(/^-\s*/g, "—");
  out = out.replace(/\s+-([a-záéíóúñA-ZÁÉÍÓÚÑ])/g, " —$1");

  // 3. Reglas léxicas y ortotipográficas
  for (const rule of LEXICAL_AND_STYLE_RULES) {
    if (!rule.replaceWith) continue;
    if (typeof rule.replaceWith === "string") {
      out = out.replace(rule.regex, rule.replaceWith);
    } else {
      out = out.replace(rule.regex, rule.replaceWith);
    }
  }

  // Limpiar espacios sobrantes
  out = out.replace(/\s{2,}/g, " ").replace(/\s+([,.;:!?])/g, "$1").trim();
  return out;
}

function applySubtractionCut(cleaned: string): string {
  let out = cleaned;
  // Quitar muletillas narrativas
  out = out.replace(
    /\b(en realidad|por supuesto|cabe señalar que|sin lugar a dudas|a fin de cuentas|dicho esto|como es sabido|de alguna manera|en cierto modo),?\s*/gi,
    ""
  );
  // Simplificar «mientras cerraba los ojos» o construcciones recargadas
  out = out.replace(/,\s*con el tiempo,\s*/gi, " al final ");
  out = out.replace(/\ben voz baja mientras\b/gi, "y");
  out = out.replace(/\s{2,}/g, " ").replace(/\s+([,.;:!?])/g, "$1").trim();
  if (out.length > 0 && cleaned.length > 0 && cleaned[0] === cleaned[0].toUpperCase()) {
    out = out[0].toUpperCase() + out.slice(1);
  }
  return out;
}

export interface LocalAnalysisInput {
  passage: string;
  paragraph: string;
  mode: AnalysisMode;
  focusChips: FocusChipId[];
  voice: NarrativeVoice;
  instruction?: string;
  fallbackReason?: string;
}

export function analyzeLocally(input: LocalAnalysisInput): AnalysisResponse {
  const { passage, paragraph, mode, focusChips, instruction, fallbackReason } =
    input;
  const target = passage.trim() || paragraph.trim();
  const findings: AnalysisFinding[] = [];

  for (const rule of LEXICAL_AND_STYLE_RULES) {
    const match = target.match(rule.regex);
    if (match) {
      findings.push({
        category: rule.category,
        section: rule.section,
        excerpt: match[0],
        explanation: rule.explanation,
        suggestion: rule.suggestion,
      });
    }
  }

  findings.push(...detectOrthotypography(target));
  findings.push(...detectAdverbsMente(target));
  findings.push(...detectRepetitions(paragraph || target));
  findings.push(...detectFillerVerbs(target));

  const rhythm = computeRhythmMetrics(target);
  if (rhythm.tooLongCount > 0) {
    findings.push({
      category: "Banda rítmica sobrecargada",
      section: "§9",
      excerpt: `${rhythm.tooLongCount} oración(es) de más de 35 palabras`,
      explanation:
        "El período supera la banda larga recomendada (25–35 palabras). Conviene partirlo en un corte seco para devolver aire a la lectura.",
      suggestion: "Dividir con punto y seguido en dos unidades rítmicas",
    });
  }

  const cleaned = applyDeterministicCleanup(target);
  const subtracted = applySubtractionCut(cleaned);

  const proposals: RewriteProposal[] = [];

  if (cleaned !== target) {
    proposals.push({
      id: "local-manual-v1",
      label:
        mode === "lexico"
          ? "Depuración léxica y ortotipografía RAE"
          : "Pulido fiel al Manual v1.0",
      text: cleaned,
      rationale:
        "Corrige calcos, preferencias léxicas (§3 y §8), posesivos redundantes y signos ortotipográficos de la RAE (§6–§7) preservando la cadencia original.",
    });
  }

  if (subtracted !== cleaned && subtracted !== target) {
    proposals.push({
      id: "local-sustraccion",
      label: "Corte sobrio por sustracción",
      text: subtracted,
      rationale:
        "Aplica la economía de la narrativa de deslinde (§1–§2): elimina incisos explicativos y aligera el ritmo sin alterar el sentido.",
    });
  }

  if (proposals.length === 0) {
    proposals.push({
      id: "local-conservador",
      label: "Versión revisada (sin vicios automáticos detectados)",
      text: target,
      rationale:
        "El motor local no halló calcos ni faltas ortotipográficas evidentes en este fragmento. Puedes editarlo directamente o afinar la cadencia según tu intención escénica.",
    });
  }

  const focusNote =
    focusChips.length > 0
      ? ` Enfoque priorizado: ${focusChips.join(", ")}.`
      : "";

  const diagnosis =
    findings.length > 0
      ? `El análisis local identificó ${findings.length} hallazgo(s) conforme al Manual de estilo literario (v1.0). ${rhythm.bandSummary}${focusNote}`
      : `El pasaje presenta buena limpieza normativa y léxica según las reglas automáticas del Manual v1.0. ${rhythm.bandSummary}${focusNote}`;

  let answer: string | undefined;
  if (mode === "aclaracion") {
    const q = instruction?.trim();
    const summaryPoints =
      findings.length > 0
        ? findings
            .slice(0, 4)
            .map((f) => `• ${f.category} (${f.section}): ${f.explanation}`)
            .join("\n")
        : "• No se detectaron infracciones normativas ni calcos obvios en el fragmento.";
    answer = `${
      q ? `Respecto a tu consulta («${q}»):\n\n` : ""
    }Desde la estética de la narrativa de deslinde, conviene revisar primero qué sostiene la escena sin subrayados emocionales:\n${summaryPoints}\n\nPulso rítmico: ${rhythm.bandSummary}`;
  }

  return {
    source: "local",
    model: "motor-local-v1",
    fallbackReason,
    mode,
    diagnosis,
    findings,
    proposals,
    rhythm,
    answer,
  };
}

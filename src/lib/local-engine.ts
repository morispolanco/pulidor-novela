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
  {
    regex: /\b(desgarrador|desgarradora|sobrecogedor|sobrecogedora|conmovedor|conmovedora|infinit(o|a)|inmens(o|a))\b/gi,
    category: "Adjetivo que nombra la emoción (E-13)",
    section: "Cap. 14.4 / E-13",
    explanation:
      "La regla E-13 prohíbe adjetivos que nombran o encarecen la emoción: sustituyen el hecho por su etiqueta. Bórralo y escribe el hecho físico que lo justificaba.",
    suggestion: "Suprimir el adjetivo y mostrar un detalle verificable",
  },
  {
    regex: /\b(tristemente|dolorosamente|amargamente|silenciosamente|lamentablemente|profundamente|absolutamente|increíblemente)\b/gi,
    category: "Adverbio emocional o intensificador (E-14)",
    section: "Cap. 14.4–14.5 / E-14",
    explanation:
      "Los adverbios que explican la emoción o intensifican en vacío debilitan la escena y delatan al narrador compadeciendo (E-8, E-14).",
    suggestion: "Eliminar el adverbio y dejar el gesto o el hecho",
  },
  {
    regex: /\b(no pudo evitar|sin poder contenerse|no pudo contener las lágrimas|se le escapó una lágrima|rompió en sollozos|se le partió el alma)\b/gi,
    category: "Lágrima pedida (E-15)",
    section: "Cap. 14.3 / E-15",
    explanation:
      "El llanto del personaje sustituye al del lector (Cap. 12.2). Reemplázalo por una acción menor con las manos (E-23) o por contención.",
    suggestion: "Sustituir por un gesto físico contenido",
  },
  {
    regex: /\b(y así comprendió que|fue entonces cuando|desde entonces supo que|al final lo único que importa|en definitiva|al final del día|lo cierto es que)\b/gi,
    category: "Subrayado, moraleja o muletilla de cierre",
    section: "Cap. 3.3 y 14.6",
    explanation:
      "La moraleja o la muletilla de cierre explica lo que la escena ya hizo (Cap. 13.12). Si el párrafo necesita que le avisen de que termina, aún no terminó.",
    suggestion: "Cortar la explicación y cerrar en un gesto o un objeto",
  },
  {
    regex: /\b(a nivel de|en base a|de cara a|en lo que respecta a|a mi juicio|en mi humilde opinión)\b/gi,
    category: "Expresión que conviene evitar",
    section: "Cap. 3.2–3.3",
    explanation:
      "Fórmula descartada en la voz del Manual v1.8. Prefiere preposiciones limpias («en», «con base en», «ante») o verbos en primera persona sobrios («creo», «me parece»).",
    suggestion: "Sustituir por una fórmula directa y concreta",
  },
  {
    regex: /\bcon esa\s+[a-záéíóúñ]+/gi,
    category: "Tic personal: comparación con «esa»",
    section: "Cap. 18.1",
    explanation:
      "Construcción de inventario personal (Cap. 18.1): no conviene pasar de dos por libro, y solo cuando añada un conocimiento que la escena no muestre por sí sola.",
    suggestion: "Mostrar el rasgo en la escena sin clasificarlo por analogía",
  },
  {
    regex: /\b(se\s+)?sinti[oó]\b/gi,
    category: "Verbo «sentir» nombrando emoción",
    section: "Cap. 18.2",
    explanation:
      "Comprueba que «sintió» no nombre ni resuma la emoción del personaje (Cap. 18.2). En la mitad de los casos funciona mejor lo que hace el cuerpo.",
    suggestion: "Reemplazar por una reacción física o una acción de las manos",
  },
  {
    regex: /\btodavía no sabía\b/gi,
    category: "Aviso del futuro",
    section: "Cap. 18.3 / E-9",
    explanation:
      "Los avisos anticipatorios del narrador se anulan si se repiten (máx. uno por libro, Cap. 18.3). Cuenta lo que hizo el personaje en vez de anunciar lo que vendrá.",
    suggestion: "Suprimir el aviso y dejar que los hechos actúen",
  },
  {
    regex: /\bcipotes?\b/gi,
    category: "Léxico regional con riesgo fuera de contexto (G-7)",
    section: "Cap. 4.2–4.3 / G-7",
    explanation:
      "El diccionario registra primero «cipote» como voz malsonante. En prosa pública conviene evitarla para no desviar la lectura fuera de Guatemala.",
    suggestion: "patojo / muchacho",
  },
  {
    regex: /(?:\.\.\.|…)/g,
    category: "Puntos suspensivos (E-17)",
    section: "Cap. 14.11 / E-17",
    explanation:
      "Regla E-17: nada de puntos suspensivos para dar pena o pedir emoción en el hueco. Si hace falta el silencio, usa punto o punto y aparte.",
    suggestion: "Sustituir por punto seguido o punto y aparte",
  },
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
      "«No obstante» introduce tono administrativo en la narración. El conector limpio en narración viva es «pero» (Cap. 3 y Apéndice C).",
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
  {
    regex:
      /\b(en realidad|por supuesto|cabe señalar|sin lugar a dudas|a fin de cuentas|dicho esto|como es sabido|de alguna manera|en cierto modo)\b/gi,
    category: "Fórmula prohibida en narrador",
    section: "§3",
    explanation:
      "Muletilla explicativa o ensayística que rompe la inmersión escénica. Muestra el hecho sin apostillarlo.",
    suggestion: "Suprimir la muletilla y dejar el hecho desnudo",
  },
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
  out = out.replace(/"([^"]+)"/g, "«$1»").replace(/“([^”]+)”/g, "«$1»");
  out = out.replace(/^-\s*/g, "—");
  out = out.replace(/\s+-([a-záéíóúñA-ZÁÉÍÓÚÑ])/g, " —$1");

  for (const rule of LEXICAL_AND_STYLE_RULES) {
    if (!rule.replaceWith) continue;
    if (typeof rule.replaceWith === "string") {
      out = out.replace(rule.regex, rule.replaceWith);
    } else {
      out = out.replace(rule.regex, rule.replaceWith);
    }
  }

  out = out.replace(/\s{2,}/g, " ").replace(/\s+([,.;:!?])/g, "$1").trim();
  return out;
}

function applySubtractionCut(cleaned: string): string {
  let out = cleaned;
  out = out.replace(
    /\b(en realidad|por supuesto|cabe señalar que|sin lugar a dudas|a fin de cuentas|dicho esto|como es sabido|de alguna manera|en cierto modo),?\s*/gi,
    ""
  );
  out = out.replace(/,\s*con el tiempo,\s*/gi, " al final ");
  out = out.replace(/\ben voz baja mientras\b/gi, "y");
  out = out.replace(/\s{2,}/g, " ").replace(/\s+([,.;:!?])/g, "$1").trim();
  if (out.length > 0 && cleaned.length > 0 && cleaned[0] === cleaned[0].toUpperCase()) {
    out = out[0].toUpperCase() + out.slice(1);
  }
  return out;
}

function applyTightReduction(cleaned: string): string {
  let out = applySubtractionCut(cleaned);
  out = out.replace(
    /\b(simplemente|realmente|prácticamente|básicamente|finalmente|lentamente|rápidamente)\b\s*/gi,
    ""
  );
  out = out.replace(/;\s*pero\b/gi, ". Pero");
  out = out.replace(/,\s*mientras\s+[^.,;]+/gi, "");
  out = out.replace(/\s{2,}/g, " ").replace(/\s+([,.;:!?])/g, "$1").trim();
  if (out.length > 0 && cleaned[0] === cleaned[0].toUpperCase()) {
    out = out[0].toUpperCase() + out.slice(1);
  }
  return out;
}

function applyParaphraseVariant(cleaned: string): string {
  let out = cleaned;
  out = out
    .replace(/\bpero\b/gi, (m) => (m[0] === "P" ? "Aunque" : "aunque"))
    .replace(/\bporque\b/gi, (m) => (m[0] === "P" ? "Ya que" : "ya que"))
    .replace(/\bnotó que\b/gi, "advirtió que")
    .replace(/\baseguró que\b/gi, "afirmó que")
    .replace(/\bdejó sobre\b/gi, "apoyó en")
    .replace(/\bguardó\b/gi, "metió")
    .replace(/\bsalió a\b/gi, "salió hacia");

  if (out.includes("; ")) {
    const [first, ...rest] = out.split("; ");
    if (first && rest.length === 1) {
      const second = rest[0].trim();
      out = `${first.trim()}. ${second[0]?.toUpperCase() ?? ""}${second.slice(1)}`;
    }
  }
  return out.trim();
}

function applyScenicExpansion(cleaned: string): string {
  const trimmed = cleaned.trim();
  if (!trimmed) return trimmed;
  const endsWithPunct = /[.!?…]$/.test(trimmed);
  const base = endsWithPunct ? trimmed : `${trimmed}.`;
  return `${base} Nadie en la sala se movió durante unos segundos; solo se oyó el roce del papel contra la madera.`;
}

function buildLocalBridgeScenes(
  firstParagraph: string,
  secondParagraph: string,
  voice: NarrativeVoice
): RewriteProposal[] {
  const firstPerson = voice === "primera_contenida";

  const sceneOne = firstPerson
    ? "Dejé los papeles alineados al borde de la mesa y esperé a que el reloj de pared marcara el siguiente minuto. La luz gris de la ventana cortaba el cuarto en dos; nadie se adelantó a romper la pausa."
    : "Hubo una pausa breve en la que solo se oyó el golpeteo irregular de la lluvia contra el vidrio. Los papeles quedaron quietos sobre la madera, como si bastara mirarlos un instante más para que cedieran el dato que faltaba.";

  const sceneTwo = firstPerson
    ? "Antes de responder, recorrí con la vista las estanterías del fondo. La tinta reciente en los lomos desmentía cualquier descuido, pero preferí no señalarlo todavía."
    : "Una silla crujió al fondo del cuarto y alguien apartó la vista hacia el pasillo. Ninguno de los dos dio un paso, aunque el cambio en el aire ya había fijado el límite de la conversación.";

  // Evitar advertencia de variables no usadas y aprovechar longitud para la explicación
  const combinedWords =
    firstParagraph.split(/\s+/).filter(Boolean).length +
    secondParagraph.split(/\s+/).filter(Boolean).length;

  return [
    {
      id: "local-escena-1",
      label: "Escena puente por sustracción (pausa física)",
      text: sceneOne,
      rationale: `Introduce un respiro sensorial entre ambos párrafos (${combinedWords} palabras en contexto) sin nombrar emociones ni adelantar conclusiones.`,
    },
    {
      id: "local-escena-2",
      label: "Escena puente de tensión y subtexto",
      text: sceneTwo,
      rationale:
        "Refuerza la transición mediante gestos observables y distancia narrativa conforme al Manual v1.8.",
    },
  ];
}

export interface LocalAnalysisInput {
  passage: string;
  paragraph: string;
  secondParagraph?: string;
  mode: AnalysisMode;
  focusChips: FocusChipId[];
  voice: NarrativeVoice;
  instruction?: string;
  fallbackReason?: string;
}

export function analyzeLocally(input: LocalAnalysisInput): AnalysisResponse {
  const {
    passage,
    paragraph,
    secondParagraph,
    mode,
    focusChips,
    voice,
    instruction,
    fallbackReason,
  } = input;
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

  if (mode === "escena") {
    proposals.push(
      ...buildLocalBridgeScenes(
        paragraph || target,
        secondParagraph || "",
        voice
      )
    );
  } else if (mode === "parafrasis") {
    const para = applyParaphraseVariant(cleaned);
    proposals.push({
      id: "local-parafrasis-1",
      label: "Paráfrasis fiel al Manual v1.8",
      text: para !== target ? para : cleaned,
      rationale:
        "Reformula la sintaxis y renueva piezas léxicas conservando intactos los hechos y la norma RAE.",
    });
    if (cleaned !== para) {
      proposals.push({
        id: "local-parafrasis-2",
        label: "Paráfrasis directa depurada",
        text: cleaned,
        rationale:
          "Mantiene el orden lógico original aplicando la economía verbal y la contención del Manual v1.8.",
      });
    }
  } else if (mode === "ampliacion") {
    proposals.push({
      id: "local-ampliacion-1",
      label: "Ampliación escénica contenida",
      text: applyScenicExpansion(cleaned),
      rationale:
        "Expande el pasaje mediante un apunte físico y sonoro observable, evitando adjetivación emocional o explicaciones.",
    });
    if (cleaned !== target) {
      proposals.push({
        id: "local-ampliacion-base",
        label: "Base depurada lista para expandir",
        text: cleaned,
        rationale:
          "Limpia primero el pasaje de calcos y signos impropios para que puedas sumar el detalle exacto de tu escena.",
      });
    }
  } else if (mode === "reduccion") {
    const tight = applyTightReduction(cleaned);
    proposals.push({
      id: "local-reduccion-1",
      label: "Reducción seca por sustracción",
      text: tight,
      rationale:
        "Poda incisos prescindibles, adverbios y redundancias manteniendo el núcleo narrativo del pasaje.",
    });
    if (subtracted !== tight) {
      proposals.push({
        id: "local-reduccion-2",
        label: "Recorte moderado",
        text: subtracted,
        rationale:
          "Aligera la frase sin eliminar cláusulas subordinadas que puedan aportar ritmo a la escena.",
      });
    }
  } else {
    if (cleaned !== target) {
      proposals.push({
        id: "local-manual-v1",
        label:
          mode === "lexico"
            ? "Depuración léxica y ortotipografía RAE"
            : "Pulido fiel al Manual v1.8",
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
          "Aplica la prueba de la tijera (Cap. 5.1) y la regla E-30: elimina incisos explicativos y deja sitio a la emoción sin alterar el sentido.",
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
  }

  const focusNote =
    focusChips.length > 0
      ? ` Enfoque priorizado: ${focusChips.join(", ")}.`
      : "";

  const modeLead: Record<AnalysisMode, string> = {
    estilo: "Diagnóstico estilístico local.",
    lexico: "Auditoría léxica local.",
    parafrasis: "Propuesta de paráfrasis local bajo la norma RAE.",
    ampliacion: "Propuesta de ampliación escénica local.",
    reduccion: "Propuesta de reducción por sustracción local.",
    escena: "Propuestas locales de escena intermedia para enlazar los dos párrafos seleccionados.",
    aclaracion: "Aclaración editorial local.",
  };

  const diagnosis =
    mode === "escena"
      ? `${modeLead[mode]} Puedes editar cualquiera de los borradores antes de insertarlo entre ambos párrafos.${focusNote}`
      : findings.length > 0
        ? `${modeLead[mode]} Se identificaron ${findings.length} hallazgo(s) conforme al Manual de estilo de Moris Polanco (v1.8). ${rhythm.bandSummary}${focusNote}`
        : `${modeLead[mode]} El pasaje presenta buena limpieza normativa según las reglas automáticas del Manual v1.8. ${rhythm.bandSummary}${focusNote}`;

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
    }Desde el Manual v1.8 (La escritura que conmueve), conviene revisar primero qué sostiene la escena sin subrayados ni explicaciones:\n${summaryPoints}\n\nPulso rítmico: ${rhythm.bandSummary}`;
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

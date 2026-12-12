export interface DetectedChapter {
  index: number;
  number: number;
  title: string;
  startParagraph: number; // inclusivo en paragraphs[]
  endParagraph: number;   // exclusivo en paragraphs[]
  wordCount: number;
  paragraphCount: number;
}

const CHAPTER_HEADING_RE =
  /^(?:#{1,3}\s+)?(?:CAP[IÍ]TULO|Cap[ií]tulo|CAP\.|Cap\.|PARTE|Parte|LIBRO|Libro)\s+(?:[0-9]{1,3}|[IVXLCDM]{1,8}|[A-ZÁÉÍÓÚÑa-záéíóúñ]+)(?:\s*[:.\-–—]\s*.*)?$/;

const SPECIAL_SECTION_RE =
  /^(?:#{1,3}\s+)?(?:PR[OÓ]LOGO|Pr[oó]logo|EP[IÍ]LOGO|Ep[ií]logo|PREFACIO|Prefacio|INTRODUCCI[OÓ]N|Introducci[oó]n|INTERLUDIO|Interludio|NOTA\s+DEL\s+AUTOR|Nota\s+del\s+autor)(?:\s*[:.\-–—]\s*.*)?$/;

const MARKDOWN_HEADING_RE = /^#{1,3}\s+(.+)$/;

const ROMAN_HEADING_RE =
  /^(?:[IVXLCDM]{1,7})(?:\s*[:.\-–—]\s*.{1,85})?$/;

const NUMBERED_CHAPTER_RE =
  /^(?:[0-9]{1,3})\s*[:.\-–—]\s*[A-ZÁÉÍÓÚÑ«¿¡].{1,85}$/;

export function isChapterHeadingLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 110) return false;
  if (CHAPTER_HEADING_RE.test(trimmed)) return true;
  if (SPECIAL_SECTION_RE.test(trimmed)) return true;
  if (MARKDOWN_HEADING_RE.test(trimmed)) return true;
  if (ROMAN_HEADING_RE.test(trimmed) && trimmed !== "I") return true;
  if (NUMBERED_CHAPTER_RE.test(trimmed)) return true;
  return false;
}

export function cleanChapterHeading(line: string): string {
  return line.replace(/^#{1,6}\s+/, "").trim();
}

function countParagraphWords(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).filter(Boolean).length : 0;
}

/**
 * Divide un texto completo en párrafos preservando los encabezados de capítulo
 * como párrafos independientes, incluso cuando no hay una línea en blanco
 * inmediatamente después del título del capítulo.
 */
export function splitNovelIntoParagraphsPreservingChapters(
  rawText: string
): { paragraphs: string[]; detectedNovelTitle?: string } {
  const normalized = rawText.replace(/\r\n/g, "\n").trim();
  if (!normalized) return { paragraphs: [""] };

  const lines = normalized.split("\n");
  let startIdx = 0;
  while (startIdx < lines.length && !lines[startIdx].trim()) startIdx++;

  // Si la primera línea es un título general en Markdown (# Título) y luego hay otros encabezados
  let detectedNovelTitle: string | undefined;
  const firstMd = lines[startIdx]?.trim().match(/^#\s+(.+)$/);
  if (firstMd) {
    const restHasHeadings = lines
      .slice(startIdx + 1)
      .some((ln) => isChapterHeadingLine(ln));
    if (restHasHeadings) {
      detectedNovelTitle = firstMd[1].trim();
      startIdx++;
    }
  }

  const paragraphs: string[] = [];
  let buffer: string[] = [];

  const flushBuffer = () => {
    const joined = buffer
      .map((l) => l.trim())
      .filter(Boolean)
      .join(" ")
      .replace(/\s{2,}/g, " ")
      .trim();
    if (joined) paragraphs.push(joined);
    buffer = [];
  };

  for (let i = startIdx; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      flushBuffer();
      continue;
    }

    if (isChapterHeadingLine(trimmed)) {
      flushBuffer();
      paragraphs.push(cleanChapterHeading(trimmed));
      continue;
    }

    buffer.push(line);
  }
  flushBuffer();

  return {
    paragraphs: paragraphs.length > 0 ? paragraphs : [""],
    detectedNovelTitle,
  };
}

/**
 * Detecta los capítulos presentes en un arreglo plano de párrafos.
 * Si no hay encabezados de capítulo o solo hay uno al inicio, devuelve 1 capítulo.
 */
export function extractChaptersFromParagraphs(
  paragraphs: string[]
): DetectedChapter[] {
  if (paragraphs.length === 0) return [];

  const headingIndices: number[] = [];
  for (let i = 0; i < paragraphs.length; i++) {
    if (isChapterHeadingLine(paragraphs[i])) {
      headingIndices.push(i);
    }
  }

  if (headingIndices.length === 0) {
    const wc = paragraphs.reduce((acc, p) => acc + countParagraphWords(p), 0);
    return [
      {
        index: 0,
        number: 1,
        title: "Capítulo 1",
        startParagraph: 0,
        endParagraph: paragraphs.length,
        wordCount: wc,
        paragraphCount: paragraphs.length,
      },
    ];
  }

  const ranges: { title: string; start: number; end: number }[] = [];

  // Si hay texto antes del primer encabezado de capítulo, agruparlo como apertura/prólogo
  if (headingIndices[0] > 0) {
    ranges.push({
      title: "Apertura / Prólogo",
      start: 0,
      end: headingIndices[0],
    });
  }

  for (let h = 0; h < headingIndices.length; h++) {
    const start = headingIndices[h];
    const end =
      h < headingIndices.length - 1
        ? headingIndices[h + 1]
        : paragraphs.length;
    ranges.push({
      title: cleanChapterHeading(paragraphs[start]) || `Capítulo ${h + 1}`,
      start,
      end,
    });
  }

  return ranges.map((r, idx) => {
    const slice = paragraphs.slice(r.start, r.end);
    const wc = slice.reduce((acc, p) => acc + countParagraphWords(p), 0);
    return {
      index: idx,
      number: idx + 1,
      title: r.title,
      startParagraph: r.start,
      endParagraph: r.end,
      wordCount: wc,
      paragraphCount: slice.length,
    };
  });
}

export interface IntegratedExportOptions {
  format: "txt" | "md";
  includeNovelTitle: boolean;
  separator: "blank" | "asterisms" | "rule";
}

/**
 * Integra los capítulos seleccionados y ordenados en un único texto continuo.
 */
export function buildIntegratedManuscript(
  novelTitle: string,
  paragraphs: string[],
  orderedChapters: DetectedChapter[],
  options: IntegratedExportOptions
): { text: string; paragraphs: string[] } {
  const cleanTitle = novelTitle.trim() || "Manuscrito sin título";
  const divider =
    options.separator === "asterisms"
      ? "\n\n* * *\n\n"
      : options.separator === "rule"
        ? "\n\n---\n\n"
        : "\n\n\n";

  const combinedParagraphs: string[] = [];
  const chapterBlocks: string[] = [];

  for (const ch of orderedChapters) {
    const slice = paragraphs.slice(ch.startParagraph, ch.endParagraph);
    combinedParagraphs.push(...slice);

    if (options.format === "md") {
      const rendered = slice.map((p, idx) =>
        idx === 0 && isChapterHeadingLine(p) ? `## ${cleanChapterHeading(p)}` : p
      );
      chapterBlocks.push(rendered.join("\n\n"));
    } else {
      chapterBlocks.push(slice.join("\n\n"));
    }
  }

  const header = options.includeNovelTitle
    ? options.format === "md"
      ? `# ${cleanTitle}\n\n`
      : `${cleanTitle.toUpperCase()}\n\n`
    : "";

  return {
    text: `${header}${chapterBlocks.join(divider)}\n`,
    paragraphs: combinedParagraphs,
  };
}

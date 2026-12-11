import type { HighlightItem } from "@/types/editorial";

export function countWords(paragraphs: string[]): number {
  let total = 0;
  for (const p of paragraphs) {
    const trimmed = p.trim();
    if (!trimmed) continue;
    total += trimmed.split(/\s+/).filter(Boolean).length;
  }
  return total;
}

export function splitTextIntoParagraphs(rawText: string): string[] {
  const normalized = rawText.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [""];

  const blocks = normalized
    .split(/\n\s*\n+/)
    .map((b) => b.replace(/\n+/g, " ").replace(/\s{2,}/g, " ").trim())
    .filter(Boolean);

  if (blocks.length > 0) return blocks;

  return normalized
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

/**
 * Reemplaza el rango [start, end] de un párrafo y reajusta los índices
 * de los demás subrayados pertenecientes al mismo párrafo.
 */
export function applySurgicalReplacement(
  paragraphs: string[],
  highlights: HighlightItem[],
  targetHighlightId: string,
  replacementText: string
): {
  nextParagraphs: string[];
  nextHighlights: HighlightItem[];
  changed: boolean;
} {
  const target = highlights.find((h) => h.id === targetHighlightId);
  if (!target) {
    return { nextParagraphs: paragraphs, nextHighlights: highlights, changed: false };
  }

  const pIdx = target.paragraphIndex;
  const paragraph = paragraphs[pIdx];
  if (typeof paragraph !== "string") {
    return { nextParagraphs: paragraphs, nextHighlights: highlights, changed: false };
  }

  // Asegurar que el rango siga alineado con el texto del párrafo
  let start = Math.max(0, Math.min(target.start, paragraph.length));
  let end = Math.max(start, Math.min(target.end, paragraph.length));

  if (paragraph.slice(start, end) !== target.text) {
    const foundIdx = paragraph.indexOf(target.text);
    if (foundIdx !== -1) {
      start = foundIdx;
      end = foundIdx + target.text.length;
    }
  }

  const cleanReplacement = replacementText.replace(/\r?\n/g, " ");
  const updatedParagraph =
    paragraph.slice(0, start) + cleanReplacement + paragraph.slice(end);
  const delta = cleanReplacement.length - (end - start);

  const nextParagraphs = [...paragraphs];
  nextParagraphs[pIdx] = updatedParagraph;

  const nowIso = new Date().toISOString();
  const nextHighlights: HighlightItem[] = [];

  for (const h of highlights) {
    if (h.id === targetHighlightId) {
      nextHighlights.push({
        ...h,
        start,
        end: start + cleanReplacement.length,
        text: cleanReplacement,
        status: "applied",
        updatedAt: nowIso,
      });
      continue;
    }

    if (h.paragraphIndex !== pIdx) {
      nextHighlights.push(h);
      continue;
    }

    // Otro subrayado en el mismo párrafo
    if (h.end <= start) {
      nextHighlights.push(h);
    } else if (h.start >= end) {
      const newStart = Math.max(0, h.start + delta);
      const newEnd = Math.max(newStart, h.end + delta);
      nextHighlights.push({
        ...h,
        start: newStart,
        end: newEnd,
        text: updatedParagraph.slice(newStart, newEnd),
      });
    } else {
      // Se solapaba parcialmente con el fragmento reemplazado: reajustar al borde seguro
      const newStart = Math.min(h.start, start);
      const newEnd = Math.max(start + cleanReplacement.length, h.end + delta);
      const clampedEnd = Math.min(updatedParagraph.length, newEnd);
      if (clampedEnd > newStart) {
        nextHighlights.push({
          ...h,
          start: newStart,
          end: clampedEnd,
          text: updatedParagraph.slice(newStart, clampedEnd),
        });
      }
    }
  }

  return { nextParagraphs, nextHighlights, changed: true };
}

export function formatRelativeDate(isoDate: string): string {
  try {
    const date = new Date(isoDate);
    return new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return isoDate;
  }
}

export function sanitizeFilename(title: string): string {
  const base = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9\s-_]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .toLowerCase();
  return base || "manuscrito";
}

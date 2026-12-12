import { jsPDF } from "jspdf";
import { sanitizeFilename } from "@/lib/text-utils";

/**
 * Genera un PDF vectorial en el cliente con jsPDF:
 * - Tamaño Carta: 612 × 792 pt
 * - Tipografía: Times
 * - Márgenes: 72 pt en los cuatro lados
 * - Numeración de páginas centrada en el pie
 * Nunca utiliza html2canvas.
 */
export function exportManuscriptToVectorPdf(
  title: string,
  paragraphs: string[],
  authorName?: string
): void {
  const PAGE_WIDTH = 612;
  const PAGE_HEIGHT = 792;
  const MARGIN = 72;
  const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2; // 468 pt
  const BOTTOM_LIMIT = PAGE_HEIGHT - MARGIN - 18;
  const LINE_HEIGHT = 18;
  const PARAGRAPH_GAP = 10;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: [PAGE_WIDTH, PAGE_HEIGHT],
    compress: true,
  });

  let y = MARGIN + 8;

  // Encabezado del manuscrito
  doc.setFont("times", "bold");
  doc.setFontSize(17);
  const titleLines: string[] = doc.splitTextToSize(
    title.trim() || "Manuscrito sin título",
    CONTENT_WIDTH
  );
  for (const line of titleLines) {
    doc.text(line, MARGIN, y);
    y += 22;
  }

  doc.setFont("times", "italic");
  doc.setFontSize(10.5);
  const metaParts = [
    authorName ? `Autor: ${authorName}` : null,
    "Pulidor de novela · Manual de estilo de Moris Polanco (v1.8)",
  ].filter(Boolean);
  doc.text(metaParts.join(" — "), MARGIN, y);
  y += 14;

  // Regla fina separadora
  doc.setDrawColor(180, 173, 162);
  doc.setLineWidth(0.6);
  doc.line(MARGIN, y, PAGE_WIDTH - MARGIN, y);
  y += 26;

  // Cuerpo del manuscrito en Times 12 pt
  doc.setFont("times", "normal");
  doc.setFontSize(12);

  for (const rawParagraph of paragraphs) {
    const text = rawParagraph.trim();
    if (!text) continue;

    const lines: string[] = doc.splitTextToSize(text, CONTENT_WIDTH);
    for (let i = 0; i < lines.length; i++) {
      if (y + LINE_HEIGHT > BOTTOM_LIMIT) {
        doc.addPage([PAGE_WIDTH, PAGE_HEIGHT], "portrait");
        y = MARGIN + 6;
        doc.setFont("times", "normal");
        doc.setFontSize(12);
      }
      doc.text(lines[i], MARGIN, y);
      y += LINE_HEIGHT;
    }
    y += PARAGRAPH_GAP;
  }

  // Numeración de páginas
  const totalPages = doc.getNumberOfPages();
  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page);
    doc.setFont("times", "normal");
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(
      `Página ${page} de ${totalPages}`,
      PAGE_WIDTH / 2,
      PAGE_HEIGHT - MARGIN / 2,
      { align: "center" }
    );
  }

  const filename = `${sanitizeFilename(title)}.pdf`;
  doc.save(filename);
}

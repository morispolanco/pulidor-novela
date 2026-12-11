import { countWords } from "@/lib/text-utils";

export const SAMPLE_NOVEL_TITLE = "Capítulo 1. El expediente incompleto";

export const SAMPLE_NOVEL_PARAGRAPHS: string[] = [
  "Anselmo sacó su mano de su bolsillo y dejó sobre la mesa de la librería una carpeta conteniendo informes antiguos del registro civil. Asumió que la honestidad del archivero bastaría para despejar el malentendido; no obstante, al revisar los folios notó que faltaban tres actas firmadas en noviembre.",
  "-Esto no tiene sentido, sólo quedaron las copias rotas -musitó con voz quebrada mientras cerraba sus ojos. En el despacho cayó un silencio ensordecedor, dado que nadie en la oficina quería recordar el traslado de los libros.",
  "El secretario ajustó el rótulo que decía \"Archivo reservado\" y aseguró que, eventualmente, aparecerían las hojas extraviadas si revisaban el sótano con paciencia. Anselmo guardó el sobre en su abrigo y salió a la llovizna sin responder.",
];

export function buildSampleNovelPayload() {
  const paragraphs = [...SAMPLE_NOVEL_PARAGRAPHS];
  return {
    title: SAMPLE_NOVEL_TITLE,
    paragraphs,
    wordCount: countWords(paragraphs),
  };
}

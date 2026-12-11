import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { countWords } from "@/lib/text-utils";
import type { NovelVersionRecord } from "@/types/editorial";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: { id: string } }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Sesión no iniciada." }, { status: 401 });
    }

    const { id } = context.params;
    if (!UUID_REGEX.test(id)) {
      return NextResponse.json(
        { error: "Identificador de novela no válido." },
        { status: 400 }
      );
    }

    const versionsRes = await query<NovelVersionRecord>(
      `SELECT *
       FROM novel_versions
       WHERE novel_id = $1 AND user_id = $2
       ORDER BY created_at DESC`,
      [id, user.id]
    );

    return NextResponse.json({ versions: versionsRes.rows });
  } catch (error) {
    console.error("Error en GET /api/novels/[id]/versions:", error);
    return NextResponse.json(
      { error: "No se pudo consultar el historial de versiones." },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  context: { params: { id: string } }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Sesión no iniciada." }, { status: 401 });
    }

    const { id } = context.params;
    if (!UUID_REGEX.test(id)) {
      return NextResponse.json(
        { error: "Identificador de novela no válido." },
        { status: 400 }
      );
    }

    const ownsRes = await query<{
      id: string;
      title: string;
      paragraphs_json: string[];
      word_count: number;
      applied_count: number;
    }>(
      `SELECT id, title, paragraphs_json, word_count, applied_count
       FROM novels
       WHERE id = $1 AND user_id = $2`,
      [id, user.id]
    );

    const novel = ownsRes.rows[0];
    if (!novel) {
      return NextResponse.json(
        { error: "No se encontró la novela." },
        { status: 404 }
      );
    }

    const body = (await request.json()) as {
      note?: string;
      title?: string;
      paragraphs_json?: string[];
      word_count?: number;
      applied_count?: number;
    };

    const note = (body.note ?? "").trim() || "Punto de control editorial";
    const title = (body.title ?? novel.title).trim() || novel.title;
    const paragraphs = Array.isArray(body.paragraphs_json)
      ? body.paragraphs_json.map(String)
      : novel.paragraphs_json;
    const wordCount =
      typeof body.word_count === "number"
        ? body.word_count
        : countWords(paragraphs);
    const appliedCount =
      typeof body.applied_count === "number"
        ? body.applied_count
        : novel.applied_count;

    const inserted = await query<NovelVersionRecord>(
      `INSERT INTO novel_versions (novel_id, user_id, note, title, paragraphs_json, word_count, applied_count)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7)
       RETURNING *`,
      [
        novel.id,
        user.id,
        note,
        title,
        JSON.stringify(paragraphs),
        wordCount,
        appliedCount,
      ]
    );

    return NextResponse.json({ version: inserted.rows[0] }, { status: 201 });
  } catch (error) {
    console.error("Error en POST /api/novels/[id]/versions:", error);
    return NextResponse.json(
      { error: "No se pudo guardar la versión." },
      { status: 500 }
    );
  }
}

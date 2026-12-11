import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { countWords } from "@/lib/text-utils";
import type {
  ClosureChecks,
  HighlightItem,
  NovelRecord,
} from "@/types/editorial";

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

    const res = await query<NovelRecord>(
      `SELECT * FROM novels WHERE id = $1 AND user_id = $2`,
      [id, user.id]
    );

    const novel = res.rows[0];
    if (!novel) {
      return NextResponse.json(
        { error: "No se encontró la novela solicitada." },
        { status: 404 }
      );
    }

    await query(`UPDATE users SET last_novel_id = $1 WHERE id = $2`, [
      novel.id,
      user.id,
    ]);

    return NextResponse.json({ novel });
  } catch (error) {
    console.error("Error en GET /api/novels/[id]:", error);
    return NextResponse.json(
      { error: "No se pudo abrir la novela." },
      { status: 500 }
    );
  }
}

export async function PATCH(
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

    const existingRes = await query<NovelRecord>(
      `SELECT * FROM novels WHERE id = $1 AND user_id = $2`,
      [id, user.id]
    );
    const existing = existingRes.rows[0];
    if (!existing) {
      return NextResponse.json(
        { error: "No se encontró la novela solicitada." },
        { status: 404 }
      );
    }

    const body = (await request.json()) as {
      title?: string;
      paragraphs_json?: string[];
      highlights_json?: HighlightItem[];
      closure_checks_json?: ClosureChecks;
      active_highlight_id?: string | null;
      last_paragraph_index?: number;
      applied_count?: number;
      word_count?: number;
    };

    const nextTitle =
      typeof body.title === "string" && body.title.trim()
        ? body.title.trim()
        : existing.title;
    const nextParagraphs = Array.isArray(body.paragraphs_json)
      ? body.paragraphs_json.map(String)
      : existing.paragraphs_json;
    const nextHighlights = Array.isArray(body.highlights_json)
      ? body.highlights_json
      : existing.highlights_json;
    const nextClosureChecks =
      body.closure_checks_json && typeof body.closure_checks_json === "object"
        ? body.closure_checks_json
        : existing.closure_checks_json;
    const nextActiveHighlightId =
      body.active_highlight_id !== undefined
        ? body.active_highlight_id
        : existing.active_highlight_id;
    const nextLastParagraphIndex =
      typeof body.last_paragraph_index === "number"
        ? Math.max(0, Math.min(body.last_paragraph_index, Math.max(0, nextParagraphs.length - 1)))
        : existing.last_paragraph_index;
    const nextAppliedCount =
      typeof body.applied_count === "number"
        ? Math.max(0, body.applied_count)
        : existing.applied_count;
    const nextWordCount =
      typeof body.word_count === "number"
        ? Math.max(0, body.word_count)
        : countWords(nextParagraphs);

    const updatedRes = await query<NovelRecord>(
      `UPDATE novels
       SET title = $1,
           paragraphs_json = $2::jsonb,
           highlights_json = $3::jsonb,
           closure_checks_json = $4::jsonb,
           active_highlight_id = $5,
           last_paragraph_index = $6,
           applied_count = $7,
           word_count = $8,
           updated_at = NOW()
       WHERE id = $9 AND user_id = $10
       RETURNING *`,
      [
        nextTitle,
        JSON.stringify(nextParagraphs),
        JSON.stringify(nextHighlights),
        JSON.stringify(nextClosureChecks),
        nextActiveHighlightId,
        nextLastParagraphIndex,
        nextAppliedCount,
        nextWordCount,
        id,
        user.id,
      ]
    );

    await query(`UPDATE users SET last_novel_id = $1 WHERE id = $2`, [
      id,
      user.id,
    ]);

    return NextResponse.json({ novel: updatedRes.rows[0] });
  } catch (error) {
    console.error("Error en PATCH /api/novels/[id]:", error);
    return NextResponse.json(
      { error: "No se pudieron guardar los cambios de la novela." },
      { status: 500 }
    );
  }
}

export async function DELETE(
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

    const deleted = await query<{ id: string }>(
      `DELETE FROM novels WHERE id = $1 AND user_id = $2 RETURNING id`,
      [id, user.id]
    );

    if (deleted.rows.length === 0) {
      return NextResponse.json(
        { error: "No se encontró la novela a eliminar." },
        { status: 404 }
      );
    }

    const fallbackRes = await query<{ id: string }>(
      `SELECT id FROM novels WHERE user_id = $1 ORDER BY updated_at DESC LIMIT 1`,
      [user.id]
    );
    const nextLastId = fallbackRes.rows[0]?.id ?? null;

    await query(`UPDATE users SET last_novel_id = $1 WHERE id = $2`, [
      nextLastId,
      user.id,
    ]);

    return NextResponse.json({ ok: true, next_last_novel_id: nextLastId });
  } catch (error) {
    console.error("Error en DELETE /api/novels/[id]:", error);
    return NextResponse.json(
      { error: "No se pudo eliminar la novela." },
      { status: 500 }
    );
  }
}

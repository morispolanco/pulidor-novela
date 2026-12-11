import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { countWords } from "@/lib/text-utils";
import type {
  ClosureChecks,
  HighlightItem,
  NovelRecord,
  NovelSummary,
} from "@/types/editorial";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Sesión no iniciada." }, { status: 401 });
    }

    const res = await query<{
      id: string;
      title: string;
      word_count: number;
      applied_count: number;
      paragraphs_json: string[];
      highlights_json: HighlightItem[];
      updated_at: string;
      created_at: string;
    }>(
      `SELECT id, title, word_count, applied_count, paragraphs_json, highlights_json, updated_at, created_at
       FROM novels
       WHERE user_id = $1
       ORDER BY updated_at DESC`,
      [user.id]
    );

    const novels: NovelSummary[] = res.rows.map((row) => {
      const paragraphs = Array.isArray(row.paragraphs_json)
        ? row.paragraphs_json
        : [];
      const highlights = Array.isArray(row.highlights_json)
        ? row.highlights_json
        : [];
      return {
        id: row.id,
        title: row.title,
        word_count: row.word_count,
        applied_count: row.applied_count,
        paragraph_count: paragraphs.length,
        pending_highlights: highlights.filter((h) => h.status === "pending")
          .length,
        updated_at: row.updated_at,
        created_at: row.created_at,
      };
    });

    return NextResponse.json({ novels });
  } catch (error) {
    console.error("Error en GET /api/novels:", error);
    return NextResponse.json(
      { error: "No se pudo cargar la biblioteca de novelas." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Sesión no iniciada." }, { status: 401 });
    }

    const body = (await request.json()) as {
      title?: string;
      paragraphs?: string[];
      highlights?: HighlightItem[];
      closure_checks?: ClosureChecks;
      active_highlight_id?: string | null;
      last_paragraph_index?: number;
      applied_count?: number;
      versions?: Array<{
        note?: string;
        title?: string;
        paragraphs_json?: string[];
        word_count?: number;
        applied_count?: number;
      }>;
    };

    const title = (body.title ?? "Manuscrito sin título").trim() || "Manuscrito sin título";
    const paragraphs =
      Array.isArray(body.paragraphs) && body.paragraphs.length > 0
        ? body.paragraphs.map((p) => String(p))
        : [""];
    const highlights = Array.isArray(body.highlights) ? body.highlights : [];
    const closureChecks =
      body.closure_checks && typeof body.closure_checks === "object"
        ? body.closure_checks
        : {};
    const wordCount = countWords(paragraphs);
    const appliedCount =
      typeof body.applied_count === "number" ? body.applied_count : 0;
    const lastParagraphIndex =
      typeof body.last_paragraph_index === "number"
        ? Math.max(0, Math.min(body.last_paragraph_index, paragraphs.length - 1))
        : 0;

    const inserted = await query<NovelRecord>(
      `INSERT INTO novels (
         user_id, title, paragraphs_json, highlights_json, closure_checks_json,
         active_highlight_id, last_paragraph_index, applied_count, word_count
       )
       VALUES ($1, $2, $3::jsonb, $4::jsonb, $5::jsonb, $6, $7, $8, $9)
       RETURNING *`,
      [
        user.id,
        title,
        JSON.stringify(paragraphs),
        JSON.stringify(highlights),
        JSON.stringify(closureChecks),
        body.active_highlight_id ?? null,
        lastParagraphIndex,
        appliedCount,
        wordCount,
      ]
    );

    const novel = inserted.rows[0];

    // Si viene de un respaldo .json con versiones, importarlas
    if (Array.isArray(body.versions) && body.versions.length > 0) {
      for (const v of body.versions.slice(0, 50)) {
        const vParagraphs = Array.isArray(v.paragraphs_json)
          ? v.paragraphs_json.map(String)
          : paragraphs;
        await query(
          `INSERT INTO novel_versions (novel_id, user_id, note, title, paragraphs_json, word_count, applied_count)
           VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7)`,
          [
            novel.id,
            user.id,
            String(v.note ?? "Versión importada"),
            String(v.title ?? title),
            JSON.stringify(vParagraphs),
            typeof v.word_count === "number"
              ? v.word_count
              : countWords(vParagraphs),
            typeof v.applied_count === "number" ? v.applied_count : 0,
          ]
        );
      }
    }

    await query(`UPDATE users SET last_novel_id = $1 WHERE id = $2`, [
      novel.id,
      user.id,
    ]);

    return NextResponse.json({ novel }, { status: 201 });
  } catch (error) {
    console.error("Error en POST /api/novels:", error);
    return NextResponse.json(
      { error: "No se pudo crear la novela." },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { buildSampleNovelPayload } from "@/lib/sample-novel";
import type { UserProfile } from "@/types/editorial";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      password?: string;
    };

    const name = (body.name ?? "").trim();
    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Escribe un nombre de autor de al menos dos caracteres." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Introduce un correo electrónico válido." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "La contraseña debe tener al menos seis caracteres." },
        { status: 400 }
      );
    }

    const existing = await query<{ id: string }>(
      `SELECT id FROM users WHERE email = $1`,
      [email]
    );
    if (existing.rows.length > 0) {
      return NextResponse.json(
        { error: "Ya existe una cuenta registrada con ese correo electrónico." },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);

    const userRes = await query<UserProfile>(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, preferred_model, preferred_voice, last_novel_id, created_at`,
      [name, email, passwordHash]
    );
    const user = userRes.rows[0];

    // Precargar la novela de muestra de tres párrafos
    const sample = buildSampleNovelPayload();
    const novelRes = await query<{ id: string }>(
      `INSERT INTO novels (
         user_id, title, paragraphs_json, highlights_json, closure_checks_json,
         active_highlight_id, last_paragraph_index, applied_count, word_count
       )
       VALUES ($1, $2, $3::jsonb, '[]'::jsonb, '{}'::jsonb, NULL, 0, 0, $4)
       RETURNING id`,
      [user.id, sample.title, JSON.stringify(sample.paragraphs), sample.wordCount]
    );
    const novelId = novelRes.rows[0].id;

    // Guardar versión inicial de referencia
    await query(
      `INSERT INTO novel_versions (novel_id, user_id, note, title, paragraphs_json, word_count, applied_count)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6, 0)`,
      [
        novelId,
        user.id,
        "Manuscrito inicial de muestra (Manual v1.8)",
        sample.title,
        JSON.stringify(sample.paragraphs),
        sample.wordCount,
      ]
    );

    await query(`UPDATE users SET last_novel_id = $1 WHERE id = $2`, [
      novelId,
      user.id,
    ]);

    setSessionCookie(user.id);

    return NextResponse.json(
      {
        user: { ...user, last_novel_id: novelId },
        openrouterConfigured: Boolean(process.env.OPENROUTER_API_KEY?.trim()),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error en /api/auth/register:", error);
    return NextResponse.json(
      { error: "No fue posible crear la cuenta. Revisa la conexión con PostgreSQL." },
      { status: 500 }
    );
  }
}

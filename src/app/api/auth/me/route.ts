import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { AI_MODELS, NARRATIVE_VOICES, type UserProfile } from "@/types/editorial";

const ALLOWED_MODELS = new Set<string>(AI_MODELS.map((m) => m.id));
const ALLOWED_VOICES = new Set<string>(NARRATIVE_VOICES.map((v) => v.id));

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ user: null }, { status: 401 });
    }
    return NextResponse.json({
      user,
      openrouterConfigured: Boolean(process.env.OPENROUTER_API_KEY?.trim()),
    });
  } catch (error) {
    console.error("Error en GET /api/auth/me:", error);
    return NextResponse.json(
      { error: "No se pudo verificar la sesión." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Sesión no iniciada." }, { status: 401 });
    }

    const body = (await request.json()) as {
      preferred_model?: string;
      preferred_voice?: string;
      last_novel_id?: string | null;
    };

    const nextModel =
      body.preferred_model && ALLOWED_MODELS.has(body.preferred_model)
        ? body.preferred_model
        : user.preferred_model;

    const nextVoice =
      body.preferred_voice && ALLOWED_VOICES.has(body.preferred_voice)
        ? body.preferred_voice
        : user.preferred_voice;

    const nextLastNovelId =
      body.last_novel_id !== undefined ? body.last_novel_id : user.last_novel_id;

    const updated = await query<UserProfile>(
      `UPDATE users
       SET preferred_model = $1, preferred_voice = $2, last_novel_id = $3
       WHERE id = $4
       RETURNING id, name, email, preferred_model, preferred_voice, last_novel_id, created_at`,
      [nextModel, nextVoice, nextLastNovelId, user.id]
    );

    return NextResponse.json({
      user: updated.rows[0],
      openrouterConfigured: Boolean(process.env.OPENROUTER_API_KEY?.trim()),
    });
  } catch (error) {
    console.error("Error en PATCH /api/auth/me:", error);
    return NextResponse.json(
      { error: "No se pudieron actualizar las preferencias del autor." },
      { status: 500 }
    );
  }
}

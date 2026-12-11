import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import type { UserProfile } from "@/types/editorial";

interface UserWithPassword extends UserProfile {
  password_hash: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };

    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Introduce tu correo electrónico y tu contraseña." },
        { status: 400 }
      );
    }

    const res = await query<UserWithPassword>(
      `SELECT id, name, email, password_hash, preferred_model, preferred_voice, last_novel_id, created_at
       FROM users
       WHERE email = $1`,
      [email]
    );

    const row = res.rows[0];
    if (!row || !verifyPassword(password, row.password_hash)) {
      return NextResponse.json(
        { error: "El correo electrónico o la contraseña no son correctos." },
        { status: 401 }
      );
    }

    setSessionCookie(row.id);

    const { password_hash: _ignored, ...user } = row;
    void _ignored;

    return NextResponse.json({
      user,
      openrouterConfigured: Boolean(process.env.OPENROUTER_API_KEY?.trim()),
    });
  } catch (error) {
    console.error("Error en /api/auth/login:", error);
    return NextResponse.json(
      { error: "No fue posible iniciar sesión. Verifica la base de datos." },
      { status: 500 }
    );
  }
}

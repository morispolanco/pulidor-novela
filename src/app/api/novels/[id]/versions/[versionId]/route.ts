import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { query } from "@/lib/db";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function DELETE(
  _request: Request,
  context: { params: { id: string; versionId: string } }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Sesión no iniciada." }, { status: 401 });
    }

    const { id, versionId } = context.params;
    if (!UUID_REGEX.test(id) || !UUID_REGEX.test(versionId)) {
      return NextResponse.json(
        { error: "Identificador no válido." },
        { status: 400 }
      );
    }

    const deleted = await query<{ id: string }>(
      `DELETE FROM novel_versions
       WHERE id = $1 AND novel_id = $2 AND user_id = $3
       RETURNING id`,
      [versionId, id, user.id]
    );

    if (deleted.rows.length === 0) {
      return NextResponse.json(
        { error: "No se encontró la versión solicitada." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error en DELETE /api/novels/[id]/versions/[versionId]:", error);
    return NextResponse.json(
      { error: "No se pudo eliminar la versión." },
      { status: 500 }
    );
  }
}

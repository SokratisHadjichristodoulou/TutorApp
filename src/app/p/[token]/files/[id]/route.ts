import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { materials, students } from "@/lib/db/schema";
import { signDownload } from "@/lib/storage";

const INLINE = /^(application\/pdf|image\/(png|jpe?g|gif|webp))$/;

/** A family opens a shared file. The secret in the link is the permission. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ token: string; id: string }> },
) {
  const { token, id } = await params;
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token) || !/^[0-9a-f-]{36}$/i.test(id))
    return new Response("Not found", { status: 404 });

  const [row] = await db
    .select({ file: materials, archivedAt: students.archivedAt })
    .from(materials)
    .innerJoin(students, eq(materials.studentId, students.id))
    .where(and(eq(materials.id, id), eq(students.portalToken, token), eq(materials.shared, true)))
    .limit(1);
  if (!row?.file.storageKey || row.archivedAt) return new Response("Not found", { status: 404 });

  const download = new URL(request.url).searchParams.has("download");
  const inline = !download && INLINE.test(row.file.mimeType ?? "");
  const url = await signDownload(row.file.storageKey, row.file.fileName ?? row.file.title, inline);
  return Response.redirect(url, 302);
}

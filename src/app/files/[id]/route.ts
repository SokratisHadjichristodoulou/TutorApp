import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { materials } from "@/lib/db/schema";
import { requireTutor } from "@/lib/session";
import { signDownload } from "@/lib/storage";

const INLINE = /^(application\/pdf|image\/(png|jpe?g|gif|webp))$/;

/** Sends the signed-in tutor to a short-lived download link for one of their files. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const [tutor, { id }] = await Promise.all([requireTutor(), params]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });

  const [file] = await db
    .select()
    .from(materials)
    .where(and(eq(materials.id, id), eq(materials.tutorId, tutor.userId)))
    .limit(1);
  if (!file?.storageKey) return new Response("Not found", { status: 404 });

  const download = new URL(request.url).searchParams.has("download");
  const inline = !download && INLINE.test(file.mimeType ?? "");
  const url = await signDownload(file.storageKey, file.fileName ?? file.title, inline);
  return Response.redirect(url, 302);
}

import { signDownload } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import { maybe } from "@/lib/supabase/must";
import { isToken, isUuid } from "@/lib/tokens";

const INLINE = /^(application\/pdf|image\/(png|jpe?g|gif|webp))$/;

/** A student opens a shared file. The secret in the link is the permission. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ token: string; id: string }> },
) {
  const { token, id } = await params;
  if (!isToken(token) || !isUuid(id)) return new Response("Not found", { status: 404 });

  const admin = createAdminClient();
  const student = maybe(
    await admin.from("students").select("id, archived_at").eq("student_token", token).maybeSingle(),
  );
  if (!student || student.archived_at) return new Response("Not found", { status: 404 });

  // Only this student's files, and only the ones the tutor shares.
  const file = maybe(
    await admin
      .from("materials")
      .select("storage_key, file_name, title, mime_type")
      .eq("id", id)
      .eq("student_id", student.id)
      .eq("shared", true)
      .maybeSingle(),
  );
  if (!file?.storage_key) return new Response("Not found", { status: 404 });

  const download = new URL(request.url).searchParams.has("download");
  const inline = !download && INLINE.test(file.mime_type ?? "");
  const url = await signDownload(file.storage_key, file.file_name ?? file.title, inline);
  return Response.redirect(url, 302);
}

import { requireTutor } from "@/lib/session";
import { signDownload } from "@/lib/storage";
import { maybe } from "@/lib/supabase/must";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/tokens";

const INLINE = /^(application\/pdf|image\/(png|jpe?g|gif|webp))$/;

/** Sends the signed-in tutor to a short-lived download link for one of their files. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const [tutor, { id }] = await Promise.all([requireTutor(), params]);
  if (!isUuid(id)) return new Response("Not found", { status: 404 });

  const supabase = await createClient();
  const file = maybe(
    await supabase
      .from("materials")
      .select("storage_key, file_name, title, mime_type")
      .eq("id", id)
      .eq("tutor_id", tutor.userId)
      .maybeSingle(),
  );
  if (!file?.storage_key) return new Response("Not found", { status: 404 });

  const download = new URL(request.url).searchParams.has("download");
  const inline = !download && INLINE.test(file.mime_type ?? "");
  const url = await signDownload(file.storage_key, file.file_name ?? file.title, inline);
  return Response.redirect(url, 302);
}

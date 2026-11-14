/** Sends a file straight to storage with a signed URL, reporting progress from 0 to 1. */
export function putWithProgress(
  url: string,
  file: File,
  contentType: string,
  onProgress: (fraction: number) => void,
): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", contentType);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (${xhr.status})`));
    xhr.onerror = () => reject(new Error("Upload failed"));
    xhr.onabort = () => reject(new Error("Upload cancelled"));
    xhr.send(file);
  });
}

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export function readableSize(bytes: number | null | undefined): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** "PDF", "DOCX", "Image": a short word for what a file is. */
export function fileKind(fileName: string | null | undefined, mimeType: string | null | undefined): string {
  if (mimeType?.startsWith("image/")) return "Image";
  if (mimeType?.startsWith("video/")) return "Video";
  if (mimeType?.startsWith("audio/")) return "Audio";
  const ext = fileName?.includes(".") ? fileName.split(".").pop()! : "";
  return ext && ext.length <= 5 ? ext.toUpperCase() : "File";
}

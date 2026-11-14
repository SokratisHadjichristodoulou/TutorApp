"use client";

import { Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MAX_UPLOAD_BYTES, putWithProgress } from "@/components/upload";
import { finishFamilyUpload, startFamilyUpload } from "@/lib/actions/materials";

/** Lets the family send a file (finished homework, a photo of a worksheet) to the tutor. */
export function FamilyUpload({ token, tutorFirstName }: { token: string; tutorFirstName: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ name: string; fraction: number } | null>(null);

  async function upload(files: File[]) {
    for (const file of files) {
      if (file.size > MAX_UPLOAD_BYTES) {
        toast.error(`${file.name} is larger than 25 MB.`);
        continue;
      }
      if (file.size === 0) {
        toast.error(`${file.name} is empty.`);
        continue;
      }
      setProgress({ name: file.name, fraction: 0 });
      try {
        const started = await startFamilyUpload({
          token,
          fileName: file.name,
          size: file.size,
          contentType: file.type,
        });
        if (!started.ok) throw new Error(started.error);
        await putWithProgress(started.data.url, file, started.data.contentType, (fraction) =>
          setProgress({ name: file.name, fraction }),
        );
        const finished = await finishFamilyUpload({
          token,
          key: started.data.key,
          fileName: file.name,
          contentType: started.data.contentType,
        });
        if (!finished.ok) throw new Error(finished.error);
        toast.success(`Sent to ${tutorFirstName}`);
      } catch (error) {
        toast.error(
          error instanceof Error && error.message
            ? error.message
            : `${file.name} didn't upload. Try again.`,
        );
      } finally {
        setProgress(null);
      }
    }
  }

  return (
    <div>
      <Button
        variant="secondary"
        loading={progress !== null}
        icon={<Upload className="size-4" aria-hidden="true" />}
        onClick={() => input.current?.click()}
      >
        {progress ? `Sending ${Math.round(progress.fraction * 100)}%` : `Send a file to ${tutorFirstName}`}
      </Button>
      <input
        ref={input}
        type="file"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          if (files.length > 0) void upload(files);
        }}
      />
      {progress ? (
        <div
          role="progressbar"
          aria-label={`Sending ${progress.name}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress.fraction * 100)}
          className="mt-2 h-1.5 max-w-xs overflow-hidden rounded-full bg-sunken"
        >
          <div
            className="h-full origin-left rounded-full bg-primary transition-[scale] duration-200 ease-linear"
            style={{ scale: `${Math.max(progress.fraction, 0.03)} 1` }}
          />
        </div>
      ) : null}
    </div>
  );
}

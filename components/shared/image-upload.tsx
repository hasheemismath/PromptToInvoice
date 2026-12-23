"use client";

import { useId, useRef, useState } from "react";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import { readImageAsDataUrl } from "@/lib/utils/files";

interface ImageUploadProps {
  label: string;
  hint?: string;
  value: string | null;
  onChange: (dataUrl: string | null) => void;
  /** Tailwind classes for the preview box (controls aspect/size). */
  previewClassName?: string;
}

/** Picks a raster image, validates it client-side and returns a data: URL. */
export function ImageUpload({ label, hint = "PNG, JPEG, WebP or GIF · max 1 MB", value, onChange, previewClassName }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    try {
      setError(null);
      onChange(await readImageAsDataUrl(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read the file.");
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <div
        className={cn(
          "relative flex items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-border bg-surface-muted/50",
          "h-32",
          previewClassName
        )}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void handleFile(e.dataTransfer.files[0]);
        }}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element -- user-provided data: URL
          <img src={value} alt={`${label} preview`} className="max-h-full max-w-full object-contain p-2" />
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground hover:text-foreground"
          >
            <ImagePlus className="size-6" />
            <span className="text-xs">Click or drop an image</span>
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="sr-only"
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />
      <div className="flex items-center justify-between gap-2">
        <p className={cn("text-xs", error ? "text-danger" : "text-muted-foreground")}>{error ?? hint}</p>
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" leftIcon={<Upload />} onClick={() => inputRef.current?.click()}>
            {value ? "Replace" : "Upload"}
          </Button>
          {value && (
            <Button size="sm" variant="danger-ghost" leftIcon={<Trash2 />} onClick={() => onChange(null)}>
              Remove
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

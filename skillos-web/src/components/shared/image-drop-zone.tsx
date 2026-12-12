"use client";

import { useId, useState } from "react";
import { ImagePlus, Trash2, UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ImageCropDialog, type ImageCropSource, type ImageCropDialogProps } from "./image-crop-dialog";
import { useImageUpload } from "./use-image-upload";

export { ImageCropDialog, type ImageCropSource, type ImageCropDialogProps };

const DEFAULT_ACCEPT = "image/jpeg,image/png,image/webp";
const TYPE_LABEL = "JPG, PNG, WebP";

export interface ImageDropZoneProps {
  /** The current image's URL, or "" when there is none. */
  value: string;
  onChange: (url: string) => void;
  /** Uploads the file and resolves to its public URL. */
  upload: (file: File) => Promise<string>;
  /** Reports uploads in flight, so the form can hold its Save button until they land. */
  onBusyChange?: (busy: boolean) => void;
  maxBytes?: number;
  accept?: string;
  /** "stack": the zone becomes the preview once filled. "split": zone on the left, "Current Image" on the right. */
  layout?: "stack" | "split";
  hint?: string;
  ariaLabel: string;
  /** Alt text for the preview image. */
  alt?: string;
  cropAspect?: number;
  objectFit?: "cover" | "contain";
  /** "sm" renders a compact thumbnail preview (e.g. for avatars) instead of a full-width card. */
  previewSize?: "default" | "sm";
  className?: string;
}

/**
 * Click-or-drag image upload with a preview. It validates type and size *before* sending — the server checks
 * again, but a 30 MB file should not be uploaded just to be refused — and shows the server's message if the
 * upload itself fails.
 */
export function ImageDropZone({
  value,
  onChange,
  upload,
  onBusyChange,
  maxBytes = 2 * 1024 * 1024,
  accept = DEFAULT_ACCEPT,
  layout = "stack",
  hint = "Recommended size: 1200 × 630 px",
  ariaLabel,
  alt = "",
  cropAspect,
  objectFit = "cover",
  previewSize = "default",
  className,
}: ImageDropZoneProps) {
  const inputId = useId();
  const [dragging, setDragging] = useState(false);
  const aspect = cropAspect ?? 1200 / 630;
  const maxMb = Math.round(maxBytes / (1024 * 1024));
  const allowsSvg = accept.includes("svg");
  const typeLabel = allowsSvg ? "JPG, PNG, WebP, SVG" : TYPE_LABEL;

  const {
    inputRef,
    busy,
    error,
    onFileSelected,
    cropDialog,
  } = useImageUpload({
    upload,
    onChange,
    onBusyChange,
    maxBytes,
    accept,
    cropAspect: aspect,
  });

  const zone = (
    <label
      htmlFor={inputId}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        void onFileSelected(event.dataTransfer.files[0]);
      }}
      className={cn(
        "flex min-h-36 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors",
        dragging ? "border-primary bg-primary/5" : "border-primary/40 bg-primary/[0.02] hover:bg-primary/5",
        busy && "pointer-events-none opacity-60",
      )}
    >
      <UploadCloud className="size-7 text-primary" aria-hidden="true" />
      <span className="text-sm">
        <span className="font-medium text-primary">{busy ? "Uploading…" : "Click to upload"}</span>
        {!busy && " or drag and drop"}
      </span>
      <span className="text-xs text-muted-foreground">
        {typeLabel} (Max {maxMb}MB)
      </span>
      <span className="text-xs text-muted-foreground">{hint}</span>
    </label>
  );

  const preview = value ? (
    previewSize === "sm" ? (
      <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-2.5">
        <div className="relative size-28 shrink-0 overflow-hidden rounded-xl border border-border bg-muted">
          {/* A plain <img>: admin-uploaded blob hosts are not allow-listed in next.config for next/image. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value}
            alt={alt}
            className="size-full object-cover"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="text-primary"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            <ImagePlus aria-hidden="true" />
            Change Image
          </Button>
          <Button
            type="button"
            size="sm"
            variant="destructive"
            disabled={busy}
            onClick={() => onChange("")}
          >
            <Trash2 aria-hidden="true" />
            Remove
          </Button>
        </div>
      </div>
    ) : (
      <div className="space-y-2">
      <div
        className={cn(
          "relative overflow-hidden rounded-xl border border-border",
          objectFit === "contain" && "bg-white flex items-center justify-center p-3",
        )}
      >
        {/* A plain <img>: admin-uploaded blob hosts are not allow-listed in next.config for next/image. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={value}
          alt={alt}
          className={cn(
            "w-full",
            objectFit === "contain" ? "max-h-56 w-auto object-contain" : "object-cover",
          )}
          style={{ aspectRatio: aspect }}
        />
        <button
          type="button"
          aria-label="Remove image"
          onClick={() => onChange("")}
          className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          className="flex-1 text-primary"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          <ImagePlus aria-hidden="true" />
          Change Image
        </Button>
        <Button
          type="button"
          variant="destructive"
          className="flex-1"
          disabled={busy}
          onClick={() => onChange("")}
        >
          <Trash2 aria-hidden="true" />
          Remove
        </Button>
      </div>
    </div>
    )
  ) : null;

  return (
    <div className={cn("space-y-2", className)}>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        aria-label={ariaLabel}
        className="sr-only"
        onChange={onFileSelected}
      />
      {layout === "split" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {zone}
          <div>
            <p className="mb-2 text-sm font-medium">Current Image</p>
            {preview ?? <p className="text-sm text-muted-foreground">No image yet.</p>}
          </div>
        </div>
      ) : (
        preview ?? zone
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {cropDialog}
    </div>
  );
}

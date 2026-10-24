"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Loader2, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useImageUpload } from "./use-image-upload";

export interface ImageUploadInputProps {
  id?: string;
  value: string;
  onChange: (url: string) => void;
  upload: (file: File) => Promise<string>;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  aspect?: "square" | "video";
  cropAspect?: number;
  maxBytes?: number;
  accept?: string;
  fallbackLabel?: string;
  fallbackIcon?: ReactNode;
  cropTitle?: string;
  cropHint?: string;
  onBusyChange?: (busy: boolean) => void;
  className?: string;
}

export function ImageUploadInput({
  id,
  value,
  onChange,
  upload,
  placeholder = "https://...",
  disabled = false,
  invalid = false,
  describedBy,
  aspect = "square",
  cropAspect,
  maxBytes = 2 * 1024 * 1024,
  accept = "image/png,image/jpeg,image/webp,image/svg+xml",
  fallbackLabel,
  fallbackIcon,
  cropTitle,
  cropHint,
  onBusyChange,
  className,
}: ImageUploadInputProps) {
  const [imageLoadError, setImageLoadError] = useState(false);

  const isSquare = aspect === "square";
  const effectiveCropAspect = cropAspect ?? (isSquare ? 1 : 16 / 9);

  const [prevValue, setPrevValue] = useState(value);
  if (prevValue !== value) {
    setPrevValue(value);
    setImageLoadError(false);
  }

  const {
    inputRef,
    busy: isUploading,
    onFileSelected,
    cropDialog,
  } = useImageUpload({
    upload,
    onChange,
    onBusyChange,
    maxBytes,
    accept,
    cropAspect: effectiveCropAspect,
    cropTitle: cropTitle ?? (isSquare ? "Crop square image" : "Crop banner image"),
    cropHint:
      cropHint ??
      (isSquare
        ? "Drag the corners or edges to resize the square crop area."
        : "Drag the corners or edges to resize the 16:9 banner crop area."),
    toastOnError: true,
    toastOnSuccess: true,
  });

  const isBusy = disabled || isUploading;

  return (
    <div className={cn("space-y-2.5", className)}>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <input
            id={id}
            type="url"
            maxLength={1000}
            value={value}
            disabled={isBusy}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            placeholder={placeholder}
            className={cn(
              "h-11 w-full rounded-xl border border-input bg-card px-3 pr-24 text-sm text-foreground outline-none transition-colors",
              "placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
              invalid && "border-destructive focus-visible:ring-destructive/30",
            )}
            onChange={(e) => onChange(e.target.value)}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={isBusy}
            className="absolute right-2 top-2 h-7 px-2.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-medium text-foreground flex items-center gap-1 transition-colors cursor-pointer"
          >
            {isUploading ? (
              <Loader2 className="size-3 animate-spin" />
            ) : (
              <Upload className="size-3" />
            )}
            <span>{value ? "Change" : "Upload"}</span>
          </button>
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            className="hidden"
            onChange={onFileSelected}
          />
        </div>

        {/* Thumbnail Preview Box */}
        <div
          className={cn(
            "relative rounded-xl border border-border shrink-0 overflow-hidden shadow-2xs group flex items-center justify-center",
            isSquare
              ? "size-14 sm:size-16 bg-white p-1.5"
              : "w-28 sm:w-32 aspect-[16/9] bg-muted",
          )}
        >
          {value && !imageLoadError ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={value}
                alt="Preview"
                className={cn(
                  "size-full",
                  isSquare ? "object-contain max-h-full max-w-full" : "object-cover",
                )}
                onError={() => setImageLoadError(true)}
              />
              <button
                type="button"
                aria-label="Remove image"
                title="Remove image"
                onClick={() => onChange("")}
                className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors cursor-pointer"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </>
          ) : fallbackIcon ? (
            <div className="flex flex-col items-center justify-center gap-0.5 text-muted-foreground">
              {fallbackIcon}
            </div>
          ) : fallbackLabel ? (
            <div className="text-[10px] font-bold text-center leading-tight text-primary px-1">
              {fallbackLabel}
            </div>
          ) : (
            <div className="text-[10px] font-bold text-center leading-tight text-primary px-1">
              IMAGE
            </div>
          )}
        </div>
      </div>

      {/* Crop Dialog */}
      {cropDialog}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import ReactCrop, { centerCrop, convertToPixelCrop, makeAspectCrop, type Crop, type PixelCrop } from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getErrorMessage } from "@/services/errors";

const MAX_OUTPUT_DIMENSION = 1280;

function centeredCrop(width: number, height: number, aspect: number): Crop {
  const cropWidth = width / height > aspect ? ((height * 0.9 * aspect) / width) * 100 : 90;
  return centerCrop(
    makeAspectCrop({ unit: "%", width: Math.min(cropWidth, 90) }, aspect, width, height),
    width,
    height,
  );
}

async function croppedFile(image: HTMLImageElement, crop: PixelCrop, name: string): Promise<File> {
  const scaleX = image.naturalWidth / image.width;
  const scaleY = image.naturalHeight / image.height;
  const sourceWidth = crop.width * scaleX;
  const sourceHeight = crop.height * scaleY;
  const outputScale = Math.min(1, MAX_OUTPUT_DIMENSION / Math.max(sourceWidth, sourceHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(sourceWidth * outputScale));
  canvas.height = Math.max(1, Math.floor(sourceHeight * outputScale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not prepare the cropped image.");
  context.imageSmoothingQuality = "high";
  context.drawImage(image, crop.x * scaleX, crop.y * scaleY, sourceWidth, sourceHeight, 0, 0, canvas.width, canvas.height);
  const isPng = /\.png$/i.test(name) || /\.svg$/i.test(name);
  const isWebp = /\.webp$/i.test(name);
  const mimeType = isPng ? "image/png" : isWebp ? "image/webp" : "image/jpeg";
  const ext = /\.svg$/i.test(name) ? "png" : isPng ? "png" : isWebp ? "webp" : "jpg";
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error("Could not generate the cropped image."))),
      mimeType,
      isPng ? undefined : 0.92,
    );
  });
  return new File([blob], `${name.replace(/\.[^.]+$/, "")}.${ext}`, { type: mimeType });
}

export interface ImageCropSource {
  url: string;
  name: string;
}

export interface ImageCropDialogProps {
  source: ImageCropSource | null;
  aspect?: number;
  maxBytes?: number;
  title?: string;
  hint?: string;
  onClose: () => void;
  onApply: (file: File) => Promise<void> | void;
}

/**
 * Shared modal for interactive image cropping with aspect-ratio constraint and canvas export.
 */
export function ImageCropDialog({
  source,
  aspect = 1,
  maxBytes = 2 * 1024 * 1024,
  title = "Crop image",
  hint = aspect === 1
    ? "Drag the corners or edges to resize the square crop area."
    : "Drag the corners or edges to resize the crop area.",
  onClose,
  onApply,
}: ImageCropDialogProps) {
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const maxMb = Math.round(maxBytes / (1024 * 1024));

  const [prevSource, setPrevSource] = useState(source);
  if (prevSource !== source) {
    setPrevSource(source);
    if (!source) {
      setCrop(undefined);
      setCompletedCrop(undefined);
      setError(null);
      setApplying(false);
    }
  }

  const handleApply = async () => {
    if (applying || !imageRef.current || !completedCrop?.width || !completedCrop.height || !source) return;
    setApplying(true);
    setError(null);
    let file: File;
    try {
      file = await croppedFile(imageRef.current, completedCrop, source.name);
    } catch (cause) {
      setError(getErrorMessage(cause, "Could not crop the image."));
      setApplying(false);
      return;
    }

    if (file.size > maxBytes) {
      setError(`The cropped image exceeds the ${maxMb}MB limit. Select a smaller area.`);
      setApplying(false);
      return;
    }

    try {
      await onApply(file);
      onClose();
    } catch (cause) {
      setError(getErrorMessage(cause, "Failed to apply cropped image."));
    } finally {
      setApplying(false);
    }
  };

  return (
    <Dialog
      open={!!source}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="w-full sm:max-w-3xl" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="flex h-[min(60vh,460px)] items-center justify-center overflow-auto rounded-lg bg-muted p-4">
          {source && (
            <ReactCrop
              crop={crop}
              onChange={(_, percentCrop) => setCrop(percentCrop)}
              onComplete={setCompletedCrop}
              aspect={aspect}
              keepSelection
              minWidth={60}
              minHeight={60}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                ref={imageRef}
                src={source.url}
                alt="Crop source"
                className="max-h-[420px] w-auto object-contain"
                onLoad={(event) => {
                  const { width, height } = event.currentTarget;
                  const initialCrop = centeredCrop(width, height, aspect);
                  setCrop(initialCrop);
                  setCompletedCrop(convertToPixelCrop(initialCrop, width, height));
                }}
              />
            </ReactCrop>
          )}
        </div>
        <p className="text-center text-sm text-muted-foreground">{hint}</p>
        {error && (
          <p role="alert" className="text-center text-sm text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={applying}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={applying || !completedCrop?.width || !completedCrop?.height}
            onClick={() => void handleApply()}
          >
            {applying ? "Applying…" : "Apply Crop"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

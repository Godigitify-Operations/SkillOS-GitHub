"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { ImageCropDialog, type ImageCropSource } from "./image-crop-dialog";
import { getErrorMessage } from "@/services/errors";

const DEFAULT_ACCEPT = "image/jpeg,image/png,image/webp";
const DEFAULT_MAX_BYTES = 2 * 1024 * 1024;

export interface UseImageUploadOptions {
  upload: (file: File) => Promise<string>;
  onChange: (url: string) => void;
  onBusyChange?: (busy: boolean) => void;
  maxBytes?: number;
  accept?: string;
  cropAspect?: number;
  cropTitle?: string;
  cropHint?: string;
  toastOnError?: boolean;
  toastOnSuccess?: boolean;
  successMessage?: string;
  onError?: (message: string) => void;
  onSuccess?: (url: string) => void;
}

export interface UseImageUploadReturn {
  inputRef: React.RefObject<HTMLInputElement | null>;
  busy: boolean;
  isBusy: boolean;
  error: string | null;
  cropSource: ImageCropSource | null;
  onFileSelected: (
    fileOrEvent: File | React.ChangeEvent<HTMLInputElement> | undefined | null,
  ) => Promise<void>;
  handleFileSelect: (
    fileOrEvent: File | React.ChangeEvent<HTMLInputElement> | undefined | null,
  ) => Promise<void>;
  onCropApply: (croppedFile: File) => Promise<void>;
  handleCropApply: (croppedFile: File) => Promise<void>;
  closeCrop: () => void;
  clearError: () => void;
  cropDialog: ReactNode;
}

/**
 * Shared hook encapsulating image upload validation, SVG vector bypass,
 * temporary object URL lifecycle, crop modal state, and upload in-flight tracking.
 */
export function useImageUpload({
  upload,
  onChange,
  onBusyChange,
  maxBytes = DEFAULT_MAX_BYTES,
  accept = DEFAULT_ACCEPT,
  cropAspect,
  cropTitle,
  cropHint,
  toastOnError = false,
  toastOnSuccess = false,
  successMessage = "Image uploaded successfully.",
  onError,
  onSuccess,
}: UseImageUploadOptions): UseImageUploadReturn {
  const inputRef = useRef<HTMLInputElement>(null);
  const sourceUrl = useRef<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cropSource, setCropSource] = useState<ImageCropSource | null>(null);

  const allowsSvg = accept.includes("svg");
  const maxMb = Math.round(maxBytes / (1024 * 1024));

  const reportError = useCallback(
    (message: string) => {
      setError(message);
      if (toastOnError) toast.error(message);
      onError?.(message);
    },
    [toastOnError, onError],
  );

  const closeCrop = useCallback(() => {
    setCropSource(null);
    if (sourceUrl.current) {
      URL.revokeObjectURL(sourceUrl.current);
      sourceUrl.current = null;
    }
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  useEffect(() => {
    return () => {
      if (sourceUrl.current) {
        URL.revokeObjectURL(sourceUrl.current);
        sourceUrl.current = null;
      }
    };
  }, []);

  const onCropApply = useCallback(
    async (croppedFile: File) => {
      setBusy(true);
      onBusyChange?.(true);
      try {
        const uploadedUrl = await upload(croppedFile);
        if (!uploadedUrl) throw new Error("Upload did not return a valid URL.");
        onChange(uploadedUrl);
        if (toastOnSuccess) toast.success(successMessage);
        onSuccess?.(uploadedUrl);
        closeCrop();
      } catch (err) {
        const message = getErrorMessage(err, "Failed to upload image.");
        reportError(message);
      } finally {
        setBusy(false);
        onBusyChange?.(false);
        if (inputRef.current) inputRef.current.value = "";
      }
    },
    [upload, onChange, onBusyChange, toastOnSuccess, successMessage, onSuccess, closeCrop, reportError],
  );

  const onFileSelected = useCallback(
    async (fileOrEvent: File | React.ChangeEvent<HTMLInputElement> | undefined | null) => {
      let file: File | undefined;
      if (fileOrEvent && "target" in fileOrEvent) {
        file = fileOrEvent.target.files?.[0];
      } else if (fileOrEvent instanceof File) {
        file = fileOrEvent;
      }

      if (!file) return;

      setError(null);
      const acceptedTypes = accept.split(",").map((s) => s.trim().toLowerCase());
      const isSvg = file.type === "image/svg+xml" || /\.svg$/i.test(file.name);
      const isAccepted = acceptedTypes.includes(file.type.toLowerCase()) || (isSvg && allowsSvg);

      if (!isAccepted) {
        const message = allowsSvg
          ? "Please upload a PNG, JPG, WebP, or SVG file."
          : "Please upload a PNG, JPG, or WebP file.";
        reportError(message);
        return;
      }

      if (file.size > maxBytes) {
        const message = `Image file size must be under ${maxMb}MB.`;
        reportError(message);
        return;
      }

      // Direct upload for SVG files to preserve vector markup without raster canvas crop
      if (isSvg) {
        closeCrop();
        setBusy(true);
        onBusyChange?.(true);
        try {
          const uploadedUrl = await upload(file);
          if (!uploadedUrl) throw new Error("Upload did not return a valid URL.");
          onChange(uploadedUrl);
          if (toastOnSuccess) toast.success(successMessage);
          onSuccess?.(uploadedUrl);
        } catch (err) {
          const message = getErrorMessage(err, "Failed to upload image.");
          reportError(message);
        } finally {
          setBusy(false);
          onBusyChange?.(false);
          if (inputRef.current) inputRef.current.value = "";
        }
        return;
      }

      closeCrop();
      const url = URL.createObjectURL(file);
      sourceUrl.current = url;
      setCropSource({ url, name: file.name });
    },
    [accept, allowsSvg, maxBytes, maxMb, reportError, closeCrop, onBusyChange, upload, onChange, toastOnSuccess, successMessage, onSuccess],
  );

  const cropDialog = (
    <ImageCropDialog
      source={cropSource}
      aspect={cropAspect}
      maxBytes={maxBytes}
      title={cropTitle}
      hint={cropHint}
      onClose={closeCrop}
      onApply={onCropApply}
    />
  );

  return {
    inputRef,
    busy,
    isBusy: busy,
    error,
    cropSource,
    onFileSelected,
    handleFileSelect: onFileSelected,
    onCropApply,
    handleCropApply: onCropApply,
    closeCrop,
    clearError,
    cropDialog,
  };
}

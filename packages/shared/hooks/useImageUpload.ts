"use client";

import { useCallback } from "react";
import { useFileUpload } from "./useFileUpload";
import type { UseFileUploadOptions, UseFileUploadResult } from "./useFileUpload";

export interface ImageResizeOptions {
  maxWidthPx?: number;
  maxHeightPx?: number;
  /** 0-1, JPEG/WebP quality. Default `0.8`. */
  quality?: number;
  /** Output MIME type. Default keeps the original file's own type. */
  outputType?: string;
}

/**
 * Downscales `file` to fit within `maxWidthPx`/`maxHeightPx` via `createImageBitmap` +
 * `<canvas>` - both real, standard browser APIs, no image-processing dependency.
 * Fails OPEN (returns the original `file` untouched) whenever resizing isn't possible
 * or isn't needed: no `maxWidthPx`/`maxHeightPx` given, no `createImageBitmap`/canvas
 * support (SSR, an old browser), or the image is already within bounds - resizing is
 * an optimization, never a correctness requirement, so a failure here must never block
 * the upload itself.
 */
export async function resizeImage(file: File, options: ImageResizeOptions): Promise<File> {
  const { maxWidthPx, maxHeightPx, quality = 0.8, outputType } = options;

  if (!maxWidthPx && !maxHeightPx) return file;
  if (typeof document === "undefined" || typeof createImageBitmap === "undefined") return file;

  const bitmap = await createImageBitmap(file);

  const scale = Math.min(
    1,
    maxWidthPx ? maxWidthPx / bitmap.width : 1,
    maxHeightPx ? maxHeightPx / bitmap.height : 1,
  );

  if (scale >= 1) {
    bitmap.close?.();
    return file;
  }

  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close?.();
    return file;
  }

  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  const type = outputType ?? file.type ?? "image/jpeg";
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

  return blob ? new File([blob], file.name, { type }) : file;
}

export interface UseImageUploadOptions extends UseFileUploadOptions, ImageResizeOptions {}

/**
 * `useFileUpload`, specialized for images: defaults `allowedMimeTypes` to `["image/"]`
 * and resizes the file client-side (optimizing upload time/bandwidth, never a security
 * boundary) before handing it to the caller's own `upload` function.
 *
 * STATUS (2026-12-07): 0 real consumer in apps/ yet - only this file's own test. See
 * usePagination.ts's own doc comment for the full rationale behind this round of
 * common hooks. TRIGGER to wire up a real consumer: either app ships a real
 * image-upload UI (an avatar, an attachment picker) - none exists today.
 */
export function useImageUpload({
  maxWidthPx,
  maxHeightPx,
  quality,
  outputType,
  upload,
  allowedMimeTypes = ["image/"],
  ...rest
}: UseImageUploadOptions): UseFileUploadResult {
  const resizingUpload = useCallback(
    async (file: File, onProgress: (percent: number) => void, signal: AbortSignal) => {
      const resized = await resizeImage(file, { maxWidthPx, maxHeightPx, quality, outputType });
      return upload(resized, onProgress, signal);
    },
    [upload, maxWidthPx, maxHeightPx, quality, outputType],
  );

  return useFileUpload({ ...rest, allowedMimeTypes, upload: resizingUpload });
}

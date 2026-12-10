"use client";

import { useCallback } from "react";
import { useFileUpload } from "./useFileUpload";
import type { UseFileUploadOptions, UseFileUploadResult } from "./useFileUpload";

/** Raster formats only: SVG can carry script, so it must be opted into explicitly. */
export const DEFAULT_IMAGE_MIME_TYPES: readonly string[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

export const DEFAULT_IMAGE_EXTENSIONS: readonly string[] = ["jpg", "jpeg", "png", "webp", "gif"];

const DEFAULT_QUALITY = 0.8;

const EXTENSION_BY_IMAGE_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export interface ImageResizeOptions {
  maxWidthPx?: number;
  maxHeightPx?: number;
  /** 0-1, JPEG/WebP quality. Default `0.8`. */
  quality?: number;
  /** Output MIME type. Defaults to the original file's type. */
  outputType?: string;
}

function isPositive(value: number | undefined): value is number {
  return value !== undefined && Number.isFinite(value) && value > 0;
}

/** Keeps the extension in step with the encoded type, so the server's checks agree. */
function renameForType(fileName: string, type: string): string {
  const extension = EXTENSION_BY_IMAGE_TYPE[type];
  if (!extension) return fileName;

  const dot = fileName.lastIndexOf(".");
  const base = dot > 0 ? fileName.slice(0, dot) : fileName;
  return `${base}.${extension}`;
}

/**
 * Downscales `file` to fit `maxWidthPx`/`maxHeightPx` via `createImageBitmap` + canvas.
 * Fails open (returns `file` unchanged) when no valid bounds are given, the APIs are
 * missing, decoding fails, or it already fits: resizing is an optimization and must
 * never block the upload.
 */
export async function resizeImage(file: File, options: ImageResizeOptions): Promise<File> {
  const { quality = DEFAULT_QUALITY, outputType } = options;
  const maxWidthPx = isPositive(options.maxWidthPx) ? options.maxWidthPx : undefined;
  const maxHeightPx = isPositive(options.maxHeightPx) ? options.maxHeightPx : undefined;

  if (!maxWidthPx && !maxHeightPx) return file;
  if (typeof document === "undefined" || typeof createImageBitmap === "undefined") return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch (err) {
    console.error(err);
    return file;
  }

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

  const requestedType = outputType ?? (file.type || "image/jpeg");
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, requestedType, quality),
  );
  if (!blob) return file;

  // Browsers fall back to PNG for a type they can't encode.
  const type = blob.type || requestedType;
  const name = type === file.type ? file.name : renameForType(file.name, type);
  return new File([blob], name, { type });
}

export interface UseImageUploadOptions extends UseFileUploadOptions, ImageResizeOptions {}

/**
 * `useFileUpload` for images: defaults to raster MIME types and extensions (no SVG) and
 * resizes client-side first (a bandwidth optimization, not a security boundary).
 *
 * No consumer yet (rule-of-2 interim): remove if still unused by 2027-02-28.
 */
export function useImageUpload({
  maxWidthPx,
  maxHeightPx,
  quality,
  outputType,
  upload,
  allowedMimeTypes = DEFAULT_IMAGE_MIME_TYPES,
  allowedExtensions = DEFAULT_IMAGE_EXTENSIONS,
  ...rest
}: UseImageUploadOptions): UseFileUploadResult {
  const resizingUpload = useCallback(
    async (file: File, onProgress: (percent: number) => void, signal: AbortSignal) => {
      const resized = await resizeImage(file, { maxWidthPx, maxHeightPx, quality, outputType });
      if (signal.aborted) throw new DOMException("Aborted", "AbortError");
      return upload(resized, onProgress, signal);
    },
    [upload, maxWidthPx, maxHeightPx, quality, outputType],
  );

  return useFileUpload({ ...rest, allowedMimeTypes, allowedExtensions, upload: resizingUpload });
}

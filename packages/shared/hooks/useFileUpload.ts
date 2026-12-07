"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type UploadStatus = "idle" | "uploading" | "success" | "error";

export interface FileValidationOptions {
  /** Extensions WITHOUT the leading dot (e.g. `["pdf", "docx"]`). Omit to allow any -
   * mirrors the real backend's own `FileType::allowedExtensions()` allow-list shape,
   * which this hook's check is a client-side PRE-check for, never a replacement of
   * (the server re-validates regardless, including size via its own
   * `UploadLimitService`). */
  allowedExtensions?: string[];
  /** MIME types, or a type PREFIX ending in `/` (e.g. `"image/"` matches any image
   * subtype). Omit to allow any. */
  allowedMimeTypes?: string[];
  maxSizeBytes?: number;
}

/** Returns a human-readable error message, or `null` if `file` passes every check. */
export function validateFile(file: File, options: FileValidationOptions): string | null {
  if (options.maxSizeBytes !== undefined && file.size > options.maxSizeBytes) {
    return `File is too large (max ${options.maxSizeBytes} bytes).`;
  }

  if (options.allowedExtensions && options.allowedExtensions.length > 0) {
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    const allowed = options.allowedExtensions.map((ext) => ext.toLowerCase());

    if (!allowed.includes(extension)) {
      return `File type ".${extension}" is not allowed.`;
    }
  }

  if (options.allowedMimeTypes && options.allowedMimeTypes.length > 0) {
    const matches = options.allowedMimeTypes.some((pattern) =>
      pattern.endsWith("/") ? file.type.startsWith(pattern) : file.type === pattern,
    );

    if (!matches) {
      return `File type "${file.type || "unknown"}" is not allowed.`;
    }
  }

  return null;
}

export interface UseFileUploadOptions extends FileValidationOptions {
  /**
   * The real network call - entirely the caller's own (an `XMLHttpRequest` for
   * progress events, since plain `fetch` has no upload-progress API; or an RTK Query
   * mutation without progress). This hook never calls an API itself - see
   * `.claude/rules/components-and-hooks.md` Hooks #5 - it only orchestrates
   * validation/state/progress/cancellation around whatever function does the real
   * upload, so it works with ANY transport the caller already has.
   */
  upload: (
    file: File,
    onProgress: (percent: number) => void,
    signal: AbortSignal,
  ) => Promise<unknown>;
  onSuccess?: (result: unknown) => void;
  onError?: (error: Error) => void;
}

export interface UseFileUploadResult {
  status: UploadStatus;
  /** 0-100. */
  progress: number;
  error: Error | null;
  file: File | null;
  /** Validates synchronously, then starts the upload. Returns `false` immediately
   * (without ever calling `upload`) when validation fails. */
  selectFile: (file: File) => boolean;
  cancel: () => void;
  reset: () => void;
}

/**
 * Single-file upload orchestration: client-side pre-validation (size/extension/MIME -
 * a UX nicety mirroring the real server-side checks, never a replacement of them),
 * status/progress/error state, and cancellation via `AbortController` - all
 * transport-agnostic, so it works whether the caller's `upload` function is a raw
 * `XMLHttpRequest`, `fetch`, or an RTK Query mutation trigger.
 *
 * STATUS (2026-12-07): 0 real consumer in apps/ yet - only this file's own test. See
 * usePagination.ts's own doc comment for the full rationale behind this round of
 * common hooks; this one was checked against the real backend's upload contract
 * (`BaseChunkUploadController`, `UploadLimitService`, `FileType::allowedExtensions()`
 * in archetype-intranet-new) before being built. TRIGGER to wire up a real consumer:
 * either app ships a real file-upload UI (none exists today).
 */
export function useFileUpload({
  upload,
  onSuccess,
  onError,
  allowedExtensions,
  allowedMimeTypes,
  maxSizeBytes,
}: UseFileUploadOptions): UseFileUploadResult {
  const [status, setStatus] = useState<UploadStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<Error | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const reset = useCallback(() => {
    abortControllerRef.current?.abort();
    setStatus("idle");
    setProgress(0);
    setError(null);
    setFile(null);
  }, []);

  const cancel = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  const selectFile = useCallback(
    (nextFile: File): boolean => {
      setFile(nextFile);

      const validationError = validateFile(nextFile, {
        allowedExtensions,
        allowedMimeTypes,
        maxSizeBytes,
      });

      if (validationError) {
        setStatus("error");
        setError(new Error(validationError));
        return false;
      }

      setStatus("uploading");
      setProgress(0);
      setError(null);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      upload(nextFile, setProgress, controller.signal)
        .then((result) => {
          if (controller.signal.aborted) return;
          setStatus("success");
          setProgress(100);
          onSuccess?.(result);
        })
        .catch((reason: unknown) => {
          if (controller.signal.aborted) {
            setStatus("idle");
            return;
          }

          const normalized = reason instanceof Error ? reason : new Error(String(reason));
          setStatus("error");
          setError(normalized);
          onError?.(normalized);
        });

      return true;
    },
    [upload, onSuccess, onError, allowedExtensions, allowedMimeTypes, maxSizeBytes],
  );

  useEffect(() => () => abortControllerRef.current?.abort(), []);

  return { status, progress, error, file, selectFile, cancel, reset };
}

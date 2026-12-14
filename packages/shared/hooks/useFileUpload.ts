"use client";

import { useCallback, useState } from "react";
import { useUploadTask } from "./useUploadTask";
import type { UploadStatus } from "./useUploadTask";

export type { UploadStatus } from "./useUploadTask";

export interface FileValidationOptions {
  /** Extensions without the dot (e.g. `["pdf", "docx"]`). Omit to allow any. A UX
   * pre-check only; the server re-validates. */
  allowedExtensions?: readonly string[];
  /** MIME types, or a prefix ending in `/` (`"image/"` = any image). Omit to allow any.
   * The browser guesses the type from the extension, so pair it with
   * `allowedExtensions`. */
  allowedMimeTypes?: readonly string[];
  /** An invalid value (NaN, negative) rejects every file instead of disabling the check. */
  maxSizeBytes?: number;
}

/** Map each code to a translated message in the caller; never show the file name raw. */
export type FileValidationErrorCode = "too-large" | "extension-not-allowed" | "type-not-allowed";

/** The `error` state after a failed validation; `code` says which check failed. */
export class FileValidationError extends Error {
  readonly code: FileValidationErrorCode;

  constructor(code: FileValidationErrorCode) {
    super(`File rejected: ${code}`);
    this.name = "FileValidationError";
    this.code = code;
  }
}

/** `"archive.tar.gz"` -> `"gz"`; no extension (`"README"`, `".env"`) -> `""`. */
function getExtension(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot > 0 ? fileName.slice(dot + 1).toLowerCase() : "";
}

/** Returns the first failed check, or `null` if `file` passes every check. */
export function validateFile(
  file: File,
  options: FileValidationOptions,
): FileValidationErrorCode | null {
  // `!(a <= b)` rather than `a > b`: a NaN limit must reject, not pass.
  if (options.maxSizeBytes !== undefined && !(file.size <= options.maxSizeBytes)) {
    return "too-large";
  }

  if (options.allowedExtensions && options.allowedExtensions.length > 0) {
    const extension = getExtension(file.name);
    const allowed = options.allowedExtensions.map((ext) => ext.toLowerCase());

    if (extension === "" || !allowed.includes(extension)) return "extension-not-allowed";
  }

  if (options.allowedMimeTypes && options.allowedMimeTypes.length > 0) {
    const type = file.type.toLowerCase();
    const matches = options.allowedMimeTypes.some((rawPattern) => {
      const pattern = rawPattern.toLowerCase();
      return pattern.endsWith("/") ? type.startsWith(pattern) : type === pattern;
    });

    if (!matches) return "type-not-allowed";
  }

  return null;
}

export interface UseFileUploadOptions extends FileValidationOptions {
  /**
   * The caller's network call. Use `XMLHttpRequest` for progress (`fetch` has no upload
   * progress), or an RTK Query mutation without it. Must honor `signal`.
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
  /** A `FileValidationError` when validation failed, otherwise the upload's error. */
  error: Error | null;
  file: File | null;
  /** Validates, then uploads, aborting any upload still running. Returns `false` without
   * calling `upload` if invalid. */
  selectFile: (file: File) => boolean;
  cancel: () => void;
  reset: () => void;
}

/**
 * Single-file upload: client-side pre-validation (UX only, never a substitute for the
 * server's checks), status/progress/error state and `AbortController` cancel.
 * Transport-agnostic.
 *
 * No consumer yet (rule-of-2 interim): remove if still unused by 2027-02-28.
 */
export function useFileUpload({
  upload,
  onSuccess,
  onError,
  allowedExtensions,
  allowedMimeTypes,
  maxSizeBytes,
}: UseFileUploadOptions): UseFileUploadResult {
  const { status, progress, error, run, fail, cancel, reset: resetTask } = useUploadTask();
  const [file, setFile] = useState<File | null>(null);

  const reset = useCallback(() => {
    resetTask();
    setFile(null);
  }, [resetTask, setFile]);

  const selectFile = useCallback(
    (nextFile: File): boolean => {
      setFile(nextFile);

      const code = validateFile(nextFile, { allowedExtensions, allowedMimeTypes, maxSizeBytes });

      if (code) {
        fail(new FileValidationError(code));
        return false;
      }

      run((signal, reportProgress) => upload(nextFile, reportProgress, signal), {
        onSuccess,
        onError,
      });
      return true;
    },
    [
      upload,
      onSuccess,
      onError,
      allowedExtensions,
      allowedMimeTypes,
      maxSizeBytes,
      fail,
      run,
      setFile,
    ],
  );

  return { status, progress, error, file, selectFile, cancel, reset };
}

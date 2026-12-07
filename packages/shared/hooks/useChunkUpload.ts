"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { UploadStatus } from "./useFileUpload";

export interface ChunkUploadInitResult {
  /** Opaque upload id - the real backend returns `{uuid}` from `POST
   * /api/chunk-upload/init` (`BaseChunkUploadController::initUpload`). */
  uploadId: string;
}

export interface ChunkUploadProgressEvent {
  chunkIndex: number;
  totalChunks: number;
  /** Chunks received so far, including this one. */
  received: number;
  complete: boolean;
}

export interface UseChunkUploadOptions {
  /** Bytes per chunk. Default 5 MiB - a reasonable client-side default, NOT the real
   * backend's own configured ceiling (`UploadLimitService.getLimits().chunk_bytes`,
   * which can be smaller and is PHP-ini-aware) - pass that real value when the caller
   * knows it, this default is only a fallback. */
  chunkSizeBytes?: number;
  /** Starts the upload server-side - matches `POST /api/chunk-upload/init`'s real
   * shape (verified against the backend repo directly). This hook never calls an API
   * itself (see `.claude/rules/components-and-hooks.md` Hooks #5), it only sequences
   * calls to functions the caller supplies. */
  init: (file: File, signal: AbortSignal) => Promise<ChunkUploadInitResult>;
  /** Sends ONE chunk - matches `POST /api/chunk-upload/{uuid}/chunk`'s real multipart
   * shape (`chunk_index` + `chunk` file) -> `{received, total, complete}`. */
  uploadChunk: (
    args: { uploadId: string; chunkIndex: number; chunk: Blob; totalChunks: number },
    signal: AbortSignal,
  ) => Promise<{ complete: boolean }>;
  onProgress?: (event: ChunkUploadProgressEvent) => void;
  onSuccess?: (uploadId: string) => void;
  onError?: (error: Error) => void;
}

export interface UseChunkUploadResult {
  status: UploadStatus;
  /** 0-100, by chunk count (not by byte - every chunk counts equally toward progress,
   * including a possibly-smaller final one). */
  progress: number;
  error: Error | null;
  start: (file: File) => void;
  cancel: () => void;
  reset: () => void;
}

/**
 * Chunked upload orchestration matching the REAL backend protocol shape (`init` once,
 * then one `uploadChunk` call per slice, sequential - matching a stateful per-upload
 * "received" counter the server tracks, not assumed to tolerate out-of-order or
 * parallel chunks) - verified against `BaseChunkUploadController` in the backend repo
 * directly, not guessed. Transport-agnostic like `useFileUpload`: the caller supplies
 * `init`/`uploadChunk`, this hook only slices the file (`File.prototype.slice`, zero
 * copy until actually read) and sequences/tracks/cancels the calls.
 *
 * STATUS (2026-12-07): 0 real consumer in apps/ yet - only this file's own test. See
 * usePagination.ts's own doc comment for the full rationale behind this round of
 * common hooks. TRIGGER to wire up a real consumer: either app ships a real
 * large-file-upload UI - none exists today.
 */
export function useChunkUpload({
  chunkSizeBytes = 5 * 1024 * 1024,
  init,
  uploadChunk,
  onProgress,
  onSuccess,
  onError,
}: UseChunkUploadOptions): UseChunkUploadResult {
  const [status, setStatus] = useState<UploadStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<Error | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const reset = useCallback(() => {
    abortControllerRef.current?.abort();
    setStatus("idle");
    setProgress(0);
    setError(null);
  }, []);

  const cancel = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  const start = useCallback(
    (file: File) => {
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setStatus("uploading");
      setProgress(0);
      setError(null);

      const run = async () => {
        const totalChunks = Math.max(1, Math.ceil(file.size / chunkSizeBytes));
        const { uploadId } = await init(file, controller.signal);

        for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex += 1) {
          // Throws (funneling into the single `.catch()` below, the ONE place that
          // sets `status` on exit) rather than a bare `return` - a silent early return
          // here would leave `status` stuck at "uploading" forever on a mid-sequence
          // cancel, since the "aborted -> idle" transition only lives in that `.catch()`.
          if (controller.signal.aborted) throw new DOMException("Aborted", "AbortError");

          const byteStart = chunkIndex * chunkSizeBytes;
          const chunk = file.slice(byteStart, byteStart + chunkSizeBytes);

          const result = await uploadChunk(
            { uploadId, chunkIndex, chunk, totalChunks },
            controller.signal,
          );

          if (controller.signal.aborted) throw new DOMException("Aborted", "AbortError");

          setProgress(Math.round(((chunkIndex + 1) / totalChunks) * 100));
          onProgress?.({
            chunkIndex,
            totalChunks,
            received: chunkIndex + 1,
            complete: result.complete,
          });
        }

        setStatus("success");
        onSuccess?.(uploadId);
      };

      run().catch((reason: unknown) => {
        if (controller.signal.aborted) {
          setStatus("idle");
          return;
        }

        const normalized = reason instanceof Error ? reason : new Error(String(reason));
        setStatus("error");
        setError(normalized);
        onError?.(normalized);
      });
    },
    [chunkSizeBytes, init, uploadChunk, onProgress, onSuccess, onError],
  );

  useEffect(() => () => abortControllerRef.current?.abort(), []);

  return { status, progress, error, start, cancel, reset };
}

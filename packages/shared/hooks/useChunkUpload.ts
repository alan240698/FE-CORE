"use client";

import { useCallback } from "react";
import { useUploadTask } from "./useUploadTask";
import type { UploadStatus } from "./useUploadTask";

/** 5 MiB. */
const DEFAULT_CHUNK_SIZE_BYTES = 5 * 1024 * 1024;

export interface ChunkUploadInitResult {
  /** Opaque upload id (`{uuid}` from `POST /api/chunk-upload/init`). */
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
  /** Bytes per chunk, a positive integer. Default 5 MiB; pass the server's real limit
   * when known (it may be smaller). */
  chunkSizeBytes?: number;
  /** Starts the upload server-side (`POST /api/chunk-upload/init`). */
  init: (file: File, signal: AbortSignal) => Promise<ChunkUploadInitResult>;
  /** Sends one chunk (`POST /api/chunk-upload/{uuid}/chunk`, multipart `chunk_index` +
   * `chunk`) -> `{received, total, complete}`. */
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
  /** 0-100, by chunk count, not bytes. */
  progress: number;
  error: Error | null;
  /** Starts an upload, aborting any upload still running. */
  start: (file: File) => void;
  cancel: () => void;
  reset: () => void;
}

function throwIfAborted(signal: AbortSignal) {
  if (signal.aborted) throw new DOMException("Aborted", "AbortError");
}

/**
 * Chunked upload: `init` once, then one `uploadChunk` per slice, strictly sequential
 * (the server counts received chunks; no out-of-order or parallel sends). The caller
 * supplies the transport; this hook slices (zero-copy), sequences, tracks and cancels.
 * Fails unless the server reports `complete` on the last chunk.
 *
 * No consumer yet (rule-of-2 interim): remove if still unused by 2027-02-28.
 */
export function useChunkUpload({
  chunkSizeBytes = DEFAULT_CHUNK_SIZE_BYTES,
  init,
  uploadChunk,
  onProgress,
  onSuccess,
  onError,
}: UseChunkUploadOptions): UseChunkUploadResult {
  const { status, progress, error, run, fail, cancel, reset } = useUploadTask();

  const start = useCallback(
    (file: File) => {
      // 0 or NaN would loop forever or send nothing.
      if (!Number.isSafeInteger(chunkSizeBytes) || chunkSizeBytes <= 0) {
        const rangeError = new RangeError(`Invalid chunkSizeBytes: ${chunkSizeBytes}`);
        fail(rangeError);
        onError?.(rangeError);
        return;
      }

      run(
        async (signal, reportProgress) => {
          const totalChunks = Math.max(1, Math.ceil(file.size / chunkSizeBytes));
          const { uploadId } = await init(file, signal);
          let complete = false;

          for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex += 1) {
            throwIfAborted(signal);

            const byteStart = chunkIndex * chunkSizeBytes;
            const chunk = file.slice(byteStart, byteStart + chunkSizeBytes);
            const result = await uploadChunk({ uploadId, chunkIndex, chunk, totalChunks }, signal);

            throwIfAborted(signal);

            complete = result.complete;
            reportProgress(Math.round(((chunkIndex + 1) / totalChunks) * 100));
            onProgress?.({ chunkIndex, totalChunks, received: chunkIndex + 1, complete });
          }

          if (!complete) throw new Error("Server did not confirm the upload as complete.");
          return uploadId;
        },
        { onSuccess, onError },
      );
    },
    [chunkSizeBytes, init, uploadChunk, onProgress, onSuccess, onError, run, fail],
  );

  return { status, progress, error, start, cancel, reset };
}

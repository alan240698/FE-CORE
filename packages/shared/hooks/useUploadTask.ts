"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type UploadStatus = "idle" | "uploading" | "success" | "error";

type UploadTask<T> = (signal: AbortSignal, reportProgress: (percent: number) => void) => Promise<T>;

interface UploadTaskCallbacks<T> {
  onSuccess?: (result: T) => void;
  onError?: (error: Error) => void;
}

function toError(reason: unknown): Error {
  return reason instanceof Error ? reason : new Error(String(reason));
}

/** Clamps to 0-100; NaN becomes 0. */
function clampPercent(percent: number): number {
  if (Number.isNaN(percent)) return 0;
  return Math.min(100, Math.max(0, percent));
}

/**
 * Status/progress/error state and cancellation shared by `useFileUpload` and
 * `useChunkUpload`. Only the latest task may write state: a new `run`, `cancel`, `reset`
 * or unmount aborts the previous one and drops its late results.
 */
export function useUploadTask() {
  const [status, setStatus] = useState<UploadStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<Error | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const abortCurrent = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
  }, []);

  const reset = useCallback(() => {
    abortCurrent();
    setStatus("idle");
    setProgress(0);
    setError(null);
  }, [abortCurrent]);

  // Resets even if the task ignores its signal and never settles.
  const cancel = useCallback(() => {
    if (controllerRef.current) reset();
  }, [reset]);

  const fail = useCallback(
    (nextError: Error) => {
      abortCurrent();
      setStatus("error");
      setProgress(0);
      setError(nextError);
    },
    [abortCurrent],
  );

  const run = useCallback(
    <T>(task: UploadTask<T>, { onSuccess, onError }: UploadTaskCallbacks<T> = {}) => {
      abortCurrent();
      const controller = new AbortController();
      controllerRef.current = controller;
      const isCurrent = () => controllerRef.current === controller;

      setStatus("uploading");
      setProgress(0);
      setError(null);

      const reportProgress = (percent: number) => {
        if (isCurrent()) setProgress(clampPercent(percent));
      };

      // A synchronous throw from `task` takes the same path as a rejection.
      let pending: Promise<T>;
      try {
        pending = task(controller.signal, reportProgress);
      } catch (reason) {
        pending = Promise.reject(reason);
      }

      pending.then(
        (result) => {
          if (!isCurrent()) return;
          controllerRef.current = null;
          setStatus("success");
          setProgress(100);
          onSuccess?.(result);
        },
        (reason: unknown) => {
          if (!isCurrent()) return;
          controllerRef.current = null;
          const normalized = toError(reason);
          setStatus("error");
          setError(normalized);
          onError?.(normalized);
        },
      );
    },
    [abortCurrent],
  );

  useEffect(() => abortCurrent, [abortCurrent]);

  return { status, progress, error, run, fail, cancel, reset };
}

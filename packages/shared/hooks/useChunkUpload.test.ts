import { describe, it, expect, vi } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useChunkUpload } from "./useChunkUpload";

interface ChunkArgs {
  uploadId: string;
  chunkIndex: number;
  chunk: Blob;
  totalChunks: number;
}

function makeFile(size: number): File {
  return new File([new Uint8Array(size)], "big.bin");
}

describe("useChunkUpload", () => {
  it("inits once then uploads each chunk in order with the right indices/sizes", async () => {
    const init = vi.fn(async () => ({ uploadId: "upload-1" }));
    const seen: { chunkIndex: number; totalChunks: number; size: number }[] = [];
    const uploadChunk = vi.fn(async ({ chunkIndex, totalChunks, chunk }: ChunkArgs) => {
      seen.push({ chunkIndex, totalChunks, size: chunk.size });
      return { complete: chunkIndex === totalChunks - 1 };
    });

    const { result } = renderHook(() => useChunkUpload({ chunkSizeBytes: 10, init, uploadChunk }));

    act(() => result.current.start(makeFile(15)));

    await waitFor(() => expect(result.current.status).toBe("success"));

    expect(init).toHaveBeenCalledTimes(1);
    expect(seen).toEqual([
      { chunkIndex: 0, totalChunks: 2, size: 10 },
      { chunkIndex: 1, totalChunks: 2, size: 5 },
    ]);
  });

  it("reports progress after each chunk and calls onSuccess with the upload id", async () => {
    const init = vi.fn(async () => ({ uploadId: "upload-1" }));
    const uploadChunk = vi.fn(async ({ chunkIndex, totalChunks }: ChunkArgs) => ({
      complete: chunkIndex === totalChunks - 1,
    }));
    const onSuccess = vi.fn();
    const onProgress = vi.fn();

    const { result } = renderHook(() =>
      useChunkUpload({ chunkSizeBytes: 10, init, uploadChunk, onSuccess, onProgress }),
    );

    act(() => result.current.start(makeFile(20)));

    await waitFor(() => expect(result.current.status).toBe("success"));

    expect(onSuccess).toHaveBeenCalledWith("upload-1");
    expect(onProgress).toHaveBeenNthCalledWith(1, {
      chunkIndex: 0,
      totalChunks: 2,
      received: 1,
      complete: false,
    });
    expect(onProgress).toHaveBeenNthCalledWith(2, {
      chunkIndex: 1,
      totalChunks: 2,
      received: 2,
      complete: true,
    });
    expect(result.current.progress).toBe(100);
  });

  it("reports an error when a chunk upload rejects", async () => {
    const init = vi.fn(async () => ({ uploadId: "upload-1" }));
    const uploadChunk = vi.fn(async () => {
      throw new Error("chunk failed");
    });
    const onError = vi.fn();

    const { result } = renderHook(() =>
      useChunkUpload({ chunkSizeBytes: 10, init, uploadChunk, onError }),
    );

    act(() => result.current.start(makeFile(15)));

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.error?.message).toBe("chunk failed");
    expect(onError).toHaveBeenCalled();
  });

  it("cancel() stops mid-sequence without any further chunk calls", async () => {
    const init = vi.fn(async () => ({ uploadId: "upload-1" }));
    let releaseFirstChunk!: () => void;
    const uploadChunk = vi.fn((args: ChunkArgs): Promise<{ complete: boolean }> => {
      if (args.chunkIndex === 0) {
        return new Promise((resolve) => {
          releaseFirstChunk = () => resolve({ complete: false });
        });
      }
      return Promise.resolve({ complete: true });
    });

    const { result } = renderHook(() => useChunkUpload({ chunkSizeBytes: 10, init, uploadChunk }));

    act(() => result.current.start(makeFile(30)));

    await waitFor(() => expect(uploadChunk).toHaveBeenCalledTimes(1));

    act(() => result.current.cancel());
    act(() => releaseFirstChunk());

    await waitFor(() => expect(result.current.status).toBe("idle"));
    expect(uploadChunk).toHaveBeenCalledTimes(1);
  });

  it("reset() clears status/progress/error", async () => {
    const init = vi.fn(async () => ({ uploadId: "x" }));
    const uploadChunk = vi.fn(async () => {
      throw new Error("boom");
    });

    const { result } = renderHook(() => useChunkUpload({ chunkSizeBytes: 10, init, uploadChunk }));

    act(() => result.current.start(makeFile(10)));
    await waitFor(() => expect(result.current.status).toBe("error"));

    act(() => result.current.reset());

    expect(result.current.status).toBe("idle");
    expect(result.current.error).toBeNull();
    expect(result.current.progress).toBe(0);
  });

  it.each([0, -1, Number.NaN, 1.5])(
    "fails fast without calling init for chunkSizeBytes=%s",
    (chunkSizeBytes) => {
      const init = vi.fn(async () => ({ uploadId: "x" }));
      const uploadChunk = vi.fn(async () => ({ complete: true }));
      const onError = vi.fn();

      const { result } = renderHook(() =>
        useChunkUpload({ chunkSizeBytes, init, uploadChunk, onError }),
      );

      act(() => result.current.start(makeFile(10)));

      expect(result.current.status).toBe("error");
      expect(result.current.error).toBeInstanceOf(RangeError);
      expect(onError).toHaveBeenCalledTimes(1);
      expect(init).not.toHaveBeenCalled();
    },
  );

  it("fails when the server never confirms the upload as complete", async () => {
    const init = vi.fn(async () => ({ uploadId: "upload-1" }));
    const uploadChunk = vi.fn(async () => ({ complete: false }));
    const onSuccess = vi.fn();

    const { result } = renderHook(() =>
      useChunkUpload({ chunkSizeBytes: 10, init, uploadChunk, onSuccess }),
    );

    act(() => result.current.start(makeFile(20)));

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("a second start() aborts the first upload and ignores its late result", async () => {
    const initSignals: AbortSignal[] = [];
    const initResolvers: ((value: { uploadId: string }) => void)[] = [];
    const init = vi.fn(
      (_file: File, signal: AbortSignal) =>
        new Promise<{ uploadId: string }>((resolve) => {
          initSignals.push(signal);
          initResolvers.push(resolve);
        }),
    );
    const uploadChunk = vi.fn(async () => ({ complete: true }));
    const onSuccess = vi.fn();

    const { result } = renderHook(() =>
      useChunkUpload({ chunkSizeBytes: 10, init, uploadChunk, onSuccess }),
    );

    act(() => result.current.start(makeFile(10)));
    act(() => result.current.start(makeFile(10)));

    expect(initSignals[0]?.aborted).toBe(true);

    await act(async () => initResolvers[0]?.({ uploadId: "stale" }));
    expect(result.current.status).toBe("uploading");

    await act(async () => initResolvers[1]?.({ uploadId: "fresh" }));

    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(onSuccess).toHaveBeenCalledExactlyOnceWith("fresh");
    expect(uploadChunk).toHaveBeenCalledTimes(1);
  });

  it("cancel() returns to idle at once, even while init ignores the signal", () => {
    const init = vi.fn(() => new Promise<{ uploadId: string }>(() => {}));
    const uploadChunk = vi.fn(async () => ({ complete: true }));

    const { result } = renderHook(() => useChunkUpload({ chunkSizeBytes: 10, init, uploadChunk }));

    act(() => result.current.start(makeFile(10)));
    act(() => result.current.cancel());

    expect(result.current.status).toBe("idle");
  });
});

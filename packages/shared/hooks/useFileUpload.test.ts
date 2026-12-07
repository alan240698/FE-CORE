import { describe, it, expect, vi } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useFileUpload, validateFile } from "./useFileUpload";

function makeFile(name: string, size: number, type = "text/plain"): File {
  return new File([new Uint8Array(size)], name, { type });
}

describe("validateFile", () => {
  it("rejects a file over maxSizeBytes", () => {
    expect(validateFile(makeFile("a.txt", 2000), { maxSizeBytes: 1000 })).toMatch(/too large/);
  });

  it("rejects a disallowed extension", () => {
    expect(validateFile(makeFile("a.exe", 10), { allowedExtensions: ["pdf"] })).toMatch(
      /not allowed/,
    );
  });

  it("rejects a disallowed MIME prefix", () => {
    expect(
      validateFile(makeFile("a.txt", 10, "text/plain"), { allowedMimeTypes: ["image/"] }),
    ).toMatch(/not allowed/);
  });

  it("passes a file meeting every constraint", () => {
    const file = makeFile("a.pdf", 10, "application/pdf");

    expect(
      validateFile(file, {
        allowedExtensions: ["pdf"],
        allowedMimeTypes: ["application/pdf"],
        maxSizeBytes: 1000,
      }),
    ).toBeNull();
  });
});

describe("useFileUpload", () => {
  it("rejects an invalid file without ever calling upload", () => {
    const upload = vi.fn();
    const { result } = renderHook(() => useFileUpload({ upload, allowedExtensions: ["pdf"] }));

    act(() => {
      expect(result.current.selectFile(makeFile("a.exe", 10))).toBe(false);
    });

    expect(result.current.status).toBe("error");
    expect(upload).not.toHaveBeenCalled();
  });

  it("uploads a valid file, tracks progress, and reports success", async () => {
    let resolveUpload!: (value: unknown) => void;
    const upload = vi.fn((_file: File, onProgress: (percent: number) => void) => {
      onProgress(50);
      return new Promise((resolve) => {
        resolveUpload = resolve;
      });
    });
    const onSuccess = vi.fn();
    const { result } = renderHook(() => useFileUpload({ upload, onSuccess }));

    act(() => {
      result.current.selectFile(makeFile("a.txt", 10));
    });

    expect(result.current.status).toBe("uploading");
    expect(result.current.progress).toBe(50);

    act(() => resolveUpload("ok"));

    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current.progress).toBe(100);
    expect(onSuccess).toHaveBeenCalledWith("ok");
  });

  it("reports an error when upload rejects", async () => {
    const upload = vi.fn(() => Promise.reject(new Error("network down")));
    const onError = vi.fn();
    const { result } = renderHook(() => useFileUpload({ upload, onError }));

    act(() => {
      result.current.selectFile(makeFile("a.txt", 10));
    });

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.error?.message).toBe("network down");
    expect(onError).toHaveBeenCalled();
  });

  it("cancel() aborts the in-flight upload without setting an error", async () => {
    const upload = vi.fn(
      (_file: File, _onProgress: (percent: number) => void, signal: AbortSignal) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
        }),
    );
    const { result } = renderHook(() => useFileUpload({ upload }));

    act(() => {
      result.current.selectFile(makeFile("a.txt", 10));
    });
    expect(result.current.status).toBe("uploading");

    act(() => result.current.cancel());

    await waitFor(() => expect(result.current.status).toBe("idle"));
    expect(result.current.error).toBeNull();
  });

  it("reset() clears file/status/progress/error", () => {
    const upload = vi.fn();
    const { result } = renderHook(() => useFileUpload({ upload, allowedExtensions: ["pdf"] }));

    act(() => {
      result.current.selectFile(makeFile("a.exe", 10));
    });
    expect(result.current.status).toBe("error");

    act(() => result.current.reset());

    expect(result.current.status).toBe("idle");
    expect(result.current.error).toBeNull();
    expect(result.current.file).toBeNull();
  });
});

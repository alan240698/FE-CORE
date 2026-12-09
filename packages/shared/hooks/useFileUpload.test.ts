import { describe, it, expect, vi } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { FileValidationError, useFileUpload, validateFile } from "./useFileUpload";

function makeFile(name: string, size: number, type = "text/plain"): File {
  return new File([new Uint8Array(size)], name, { type });
}

describe("validateFile", () => {
  it("rejects a file over maxSizeBytes", () => {
    expect(validateFile(makeFile("a.txt", 2000), { maxSizeBytes: 1000 })).toBe("too-large");
  });

  it("rejects every file when maxSizeBytes is invalid, instead of skipping the check", () => {
    expect(validateFile(makeFile("a.txt", 1), { maxSizeBytes: Number.NaN })).toBe("too-large");
    expect(validateFile(makeFile("a.txt", 1), { maxSizeBytes: -1 })).toBe("too-large");
  });

  it("rejects a disallowed extension", () => {
    expect(validateFile(makeFile("a.exe", 10), { allowedExtensions: ["pdf"] })).toBe(
      "extension-not-allowed",
    );
  });

  it("does not read a name without a dot as its own extension", () => {
    expect(validateFile(makeFile("pdf", 10), { allowedExtensions: ["pdf"] })).toBe(
      "extension-not-allowed",
    );
    expect(validateFile(makeFile(".pdf", 10), { allowedExtensions: ["pdf"] })).toBe(
      "extension-not-allowed",
    );
  });

  it("checks only the last extension", () => {
    expect(validateFile(makeFile("a.pdf.exe", 10), { allowedExtensions: ["pdf"] })).toBe(
      "extension-not-allowed",
    );
    expect(validateFile(makeFile("A.PDF", 10), { allowedExtensions: ["pdf"] })).toBeNull();
  });

  it("rejects a disallowed MIME prefix", () => {
    expect(
      validateFile(makeFile("a.txt", 10, "text/plain"), { allowedMimeTypes: ["image/"] }),
    ).toBe("type-not-allowed");
  });

  it("rejects an empty MIME type when a MIME allow-list is set", () => {
    expect(validateFile(makeFile("a.png", 10, ""), { allowedMimeTypes: ["image/"] })).toBe(
      "type-not-allowed",
    );
  });

  it("requires both the extension and the MIME type to pass", () => {
    const options = { allowedExtensions: ["png"], allowedMimeTypes: ["image/png"] };

    expect(validateFile(makeFile("a.png", 10, "text/html"), options)).toBe("type-not-allowed");
    expect(validateFile(makeFile("a.html", 10, "image/png"), options)).toBe(
      "extension-not-allowed",
    );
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
    expect(result.current.error).toBeInstanceOf(FileValidationError);
    expect((result.current.error as FileValidationError).code).toBe("extension-not-allowed");
    // The message is for developers; it never carries the file name.
    expect(result.current.error?.message).not.toContain("a.exe");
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

  it("aborts the previous upload when a new file is selected, ignoring its late result", async () => {
    const resolvers: ((value: unknown) => void)[] = [];
    const signals: AbortSignal[] = [];
    // Ignores the signal on purpose: a late result must still be dropped.
    const upload = vi.fn(
      (_file: File, _onProgress: (percent: number) => void, signal: AbortSignal) => {
        signals.push(signal);
        return new Promise((resolve) => resolvers.push(resolve));
      },
    );
    const onSuccess = vi.fn();
    const { result } = renderHook(() => useFileUpload({ upload, onSuccess }));

    act(() => {
      result.current.selectFile(makeFile("first.txt", 10));
    });
    act(() => {
      result.current.selectFile(makeFile("second.txt", 10));
    });

    expect(signals[0]?.aborted).toBe(true);
    expect(signals[1]?.aborted).toBe(false);

    await act(async () => resolvers[0]?.("first"));

    expect(result.current.status).toBe("uploading");
    expect(result.current.file?.name).toBe("second.txt");
    expect(onSuccess).not.toHaveBeenCalled();

    await act(async () => resolvers[1]?.("second"));

    expect(result.current.status).toBe("success");
    expect(onSuccess).toHaveBeenCalledExactlyOnceWith("second");
  });

  it("cancel() returns to idle even when upload ignores the signal", async () => {
    let resolveUpload!: (value: unknown) => void;
    const upload = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveUpload = resolve;
        }),
    );
    const onSuccess = vi.fn();
    const { result } = renderHook(() => useFileUpload({ upload, onSuccess }));

    act(() => {
      result.current.selectFile(makeFile("a.txt", 10));
    });
    act(() => result.current.cancel());

    expect(result.current.status).toBe("idle");

    await act(async () => resolveUpload("late"));

    expect(result.current.status).toBe("idle");
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("cancel() leaves a finished upload's state alone", async () => {
    const upload = vi.fn(() => Promise.resolve("ok"));
    const { result } = renderHook(() => useFileUpload({ upload }));

    act(() => {
      result.current.selectFile(makeFile("a.txt", 10));
    });
    await waitFor(() => expect(result.current.status).toBe("success"));

    act(() => result.current.cancel());

    expect(result.current.status).toBe("success");
  });

  it("clamps reported progress to 0-100", () => {
    let report!: (percent: number) => void;
    const upload = vi.fn((_file: File, onProgress: (percent: number) => void) => {
      report = onProgress;
      return new Promise(() => {});
    });
    const { result } = renderHook(() => useFileUpload({ upload }));

    act(() => {
      result.current.selectFile(makeFile("a.txt", 10));
    });

    act(() => report(150));
    expect(result.current.progress).toBe(100);

    act(() => report(Number.NaN));
    expect(result.current.progress).toBe(0);

    act(() => report(-5));
    expect(result.current.progress).toBe(0);
  });

  it("reports a synchronous throw from upload as an error", async () => {
    const upload = vi.fn(() => {
      throw new Error("bad config");
    });
    const { result } = renderHook(() => useFileUpload({ upload }));

    act(() => {
      result.current.selectFile(makeFile("a.txt", 10));
    });

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.error?.message).toBe("bad config");
  });

  it("aborts the in-flight upload on unmount", () => {
    let uploadSignal: AbortSignal | undefined;
    const upload = vi.fn(
      (_file: File, _onProgress: (percent: number) => void, signal: AbortSignal) => {
        uploadSignal = signal;
        return new Promise(() => {});
      },
    );
    const { result, unmount } = renderHook(() => useFileUpload({ upload }));

    act(() => {
      result.current.selectFile(makeFile("a.txt", 10));
    });
    unmount();

    expect(uploadSignal?.aborted).toBe(true);
  });
});

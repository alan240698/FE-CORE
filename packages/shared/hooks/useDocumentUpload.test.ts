import { describe, it, expect, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useDocumentUpload, DEFAULT_DOCUMENT_EXTENSIONS } from "./useDocumentUpload";

function makeFile(name: string): File {
  return new File([new Uint8Array(10)], name);
}

describe("useDocumentUpload", () => {
  it("accepts every default document extension", () => {
    for (const extension of DEFAULT_DOCUMENT_EXTENSIONS) {
      const upload = vi.fn(() => new Promise(() => {}));
      const { result } = renderHook(() => useDocumentUpload({ upload }));

      act(() => {
        expect(result.current.selectFile(makeFile(`report.${extension}`))).toBe(true);
      });
    }
  });

  it("rejects an extension outside the default allow-list", () => {
    const upload = vi.fn();
    const { result } = renderHook(() => useDocumentUpload({ upload }));

    act(() => {
      expect(result.current.selectFile(makeFile("script.exe"))).toBe(false);
    });

    expect(result.current.status).toBe("error");
    expect(upload).not.toHaveBeenCalled();
  });

  it("lets the caller override the default allow-list", () => {
    const upload = vi.fn(() => new Promise(() => {}));
    const { result } = renderHook(() => useDocumentUpload({ upload, allowedExtensions: ["md"] }));

    act(() => {
      expect(result.current.selectFile(makeFile("report.pdf"))).toBe(false);
      expect(result.current.selectFile(makeFile("notes.md"))).toBe(true);
    });
  });
});

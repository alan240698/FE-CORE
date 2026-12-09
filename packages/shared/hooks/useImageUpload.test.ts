import { describe, it, expect, vi, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { resizeImage, useImageUpload } from "./useImageUpload";

function makeImageFile(name = "a.png", type = "image/png"): File {
  return new File([new Uint8Array(10)], name, { type });
}

function stubCanvas(toBlobResult: Blob | null) {
  const drawImage = vi.fn();
  const getContext = vi.fn(() => ({ drawImage }));
  const toBlob = vi.fn((callback: (blob: Blob | null) => void) => callback(toBlobResult));
  const fakeCanvas = {
    width: 0,
    height: 0,
    getContext,
    toBlob,
  } as unknown as HTMLCanvasElement;

  const originalCreateElement = document.createElement.bind(document);
  vi.spyOn(document, "createElement").mockImplementation((tag: string) =>
    tag === "canvas" ? fakeCanvas : originalCreateElement(tag),
  );

  return { fakeCanvas, drawImage, getContext, toBlob };
}

function stubImageBitmap(width: number, height: number) {
  const close = vi.fn();
  vi.stubGlobal(
    "createImageBitmap",
    vi.fn(async () => ({ width, height, close })),
  );
  return { close };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("resizeImage", () => {
  it("returns the original file when neither maxWidthPx nor maxHeightPx is given", async () => {
    const file = makeImageFile();

    expect(await resizeImage(file, {})).toBe(file);
  });

  it("returns the original file when createImageBitmap is unavailable", async () => {
    vi.stubGlobal("createImageBitmap", undefined);
    const file = makeImageFile();

    expect(await resizeImage(file, { maxWidthPx: 100 })).toBe(file);
  });

  it("returns the original file when the image already fits within bounds", async () => {
    stubImageBitmap(400, 300);
    const { drawImage } = stubCanvas(new Blob(["x"]));
    const file = makeImageFile();

    const output = await resizeImage(file, { maxWidthPx: 1000, maxHeightPx: 1000 });

    expect(output).toBe(file);
    expect(drawImage).not.toHaveBeenCalled();
  });

  it("downscales and returns a NEW file when the image exceeds the bounds", async () => {
    stubImageBitmap(2000, 1000);
    const resizedBlob = new Blob(["resized-bytes"], { type: "image/png" });
    const { fakeCanvas, drawImage } = stubCanvas(resizedBlob);
    const file = makeImageFile("photo.png");

    const output = await resizeImage(file, { maxWidthPx: 1000 });

    // 1000 / 2000 = 0.5 scale -> 1000x500
    expect(fakeCanvas.width).toBe(1000);
    expect(fakeCanvas.height).toBe(500);
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 1000, 500);
    expect(output).not.toBe(file);
    expect(output.name).toBe("photo.png");
  });
});

describe("resizeImage input handling", () => {
  it.each([0, -100, Number.NaN, Number.POSITIVE_INFINITY])(
    "treats maxWidthPx=%s as no bound and returns the original file",
    async (maxWidthPx) => {
      const { close } = stubImageBitmap(2000, 1000);
      const { drawImage } = stubCanvas(new Blob(["x"]));
      const file = makeImageFile();

      expect(await resizeImage(file, { maxWidthPx })).toBe(file);
      expect(drawImage).not.toHaveBeenCalled();
      expect(close).not.toHaveBeenCalled();
    },
  );

  it("fails open when the image can't be decoded", async () => {
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(async () => {
        throw new DOMException("bad image", "InvalidStateError");
      }),
    );
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const file = makeImageFile();

    expect(await resizeImage(file, { maxWidthPx: 100 })).toBe(file);
    expect(consoleError).toHaveBeenCalled();
  });

  it("renames the extension to match a changed output type", async () => {
    stubImageBitmap(2000, 1000);
    stubCanvas(new Blob(["x"], { type: "image/jpeg" }));
    const file = makeImageFile("photo.png");

    const output = await resizeImage(file, { maxWidthPx: 1000, outputType: "image/jpeg" });

    expect(output.type).toBe("image/jpeg");
    expect(output.name).toBe("photo.jpg");
  });
});

describe("useImageUpload", () => {
  it("rejects SVG by default, even with an image MIME type", () => {
    const upload = vi.fn();
    const { result } = renderHook(() => useImageUpload({ upload }));

    act(() => {
      result.current.selectFile(new File(["<svg/>"], "logo.svg", { type: "image/svg+xml" }));
    });

    expect(result.current.status).toBe("error");
    expect(upload).not.toHaveBeenCalled();
  });

  it("checks the extension by default, not only the client-reported type", () => {
    const upload = vi.fn();
    const { result } = renderHook(() => useImageUpload({ upload }));

    act(() => {
      result.current.selectFile(makeImageFile("page.html", "image/png"));
    });

    expect(result.current.status).toBe("error");
    expect(upload).not.toHaveBeenCalled();
  });

  it("does not upload when cancelled during the resize", async () => {
    let releaseBitmap!: () => void;
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(
        () =>
          new Promise((resolve) => {
            releaseBitmap = () => resolve({ width: 10, height: 10, close: vi.fn() });
          }),
      ),
    );
    const upload = vi.fn(() => new Promise(() => {}));
    const { result } = renderHook(() => useImageUpload({ upload, maxWidthPx: 100 }));

    act(() => {
      result.current.selectFile(makeImageFile());
    });
    act(() => result.current.cancel());
    await act(async () => releaseBitmap());

    expect(upload).not.toHaveBeenCalled();
    expect(result.current.status).toBe("idle");
  });

  it("defaults allowedMimeTypes to images and rejects a non-image file", () => {
    const upload = vi.fn();
    const { result } = renderHook(() => useImageUpload({ upload }));

    act(() => {
      result.current.selectFile(new File(["x"], "doc.pdf", { type: "application/pdf" }));
    });

    expect(result.current.status).toBe("error");
    expect(upload).not.toHaveBeenCalled();
  });

  it("passes the (possibly resized) file through to the caller's upload function", async () => {
    stubImageBitmap(100, 100);
    const upload = vi.fn(() => new Promise(() => {}));
    const { result } = renderHook(() => useImageUpload({ upload }));

    await act(async () => {
      result.current.selectFile(makeImageFile());
    });

    expect(upload).toHaveBeenCalledTimes(1);
  });
});

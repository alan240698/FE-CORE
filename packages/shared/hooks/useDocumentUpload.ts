"use client";

import { useFileUpload } from "./useFileUpload";
import type { UseFileUploadOptions, UseFileUploadResult } from "./useFileUpload";

/** A reasonable default allow-list for "a document" - office formats + PDF + plain
 * text. The real backend's own allow-list (`FileType::allowedExtensions()`) is the
 * actual source of truth and may differ per module; pass `allowedExtensions` to
 * override this default when it does. */
export const DEFAULT_DOCUMENT_EXTENSIONS = [
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "txt",
];

export type UseDocumentUploadOptions = UseFileUploadOptions;

/**
 * `useFileUpload`, specialized for documents: defaults `allowedExtensions` to the
 * common office/PDF/text set above. No client-side transformation (unlike
 * `useImageUpload`'s resize) - a document's bytes must reach the server unmodified.
 *
 * STATUS (2026-12-07): 0 real consumer in apps/ yet - only this file's own test. See
 * usePagination.ts's own doc comment for the full rationale behind this round of
 * common hooks. TRIGGER to wire up a real consumer: either app ships a real
 * document-upload UI - none exists today.
 */
export function useDocumentUpload({
  allowedExtensions = DEFAULT_DOCUMENT_EXTENSIONS,
  ...rest
}: UseDocumentUploadOptions): UseFileUploadResult {
  return useFileUpload({ ...rest, allowedExtensions });
}

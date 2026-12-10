"use client";

import { useFileUpload } from "./useFileUpload";
import type { UseFileUploadOptions, UseFileUploadResult } from "./useFileUpload";

/** Default document allow-list: office formats, PDF, plain text. The server's list is
 * authoritative and may differ per module; override via `allowedExtensions`.
 *
 * No default MIME list: browsers report office types from the OS registry, often `""`
 * on machines without Office, so a MIME check would reject valid files. */
export const DEFAULT_DOCUMENT_EXTENSIONS: readonly string[] = [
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
 * `useFileUpload` for documents, with the allow-list above. No client-side transform:
 * a document's bytes must reach the server unmodified.
 *
 * No consumer yet (rule-of-2 interim): remove if still unused by 2027-02-28.
 */
export function useDocumentUpload({
  allowedExtensions = DEFAULT_DOCUMENT_EXTENSIONS,
  ...rest
}: UseDocumentUploadOptions): UseFileUploadResult {
  return useFileUpload({ ...rest, allowedExtensions });
}

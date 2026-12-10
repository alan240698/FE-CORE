"use client";

import { useCallback } from "react";
import DOMPurify from "dompurify";

// Never allowed, even if the caller lists them: they run script, load or submit
// content, or restyle the page.
const FORBIDDEN_TAGS = [
  "script",
  "style",
  "iframe",
  "frame",
  "frameset",
  "object",
  "embed",
  "applet",
  "base",
  "link",
  "meta",
  "form",
  "input",
  "button",
  "textarea",
  "select",
  "option",
  "template",
  "noscript",
  "svg",
  "math",
];

const FORBIDDEN_ATTRIBUTES = ["style", "srcdoc", "action", "formaction", "xlink:href"];

// DOMPurify validates every allowed attribute's value as a URL, and `alert(1)` passes
// as a relative one, so an allowed `on*` name would keep the handler.
const EVENT_HANDLER_ATTRIBUTE = /^on/i;

// http(s), mailto, tel and relative URLs only (DOMPurify's default also allows ftp, sms,
// xmpp, ...). `data:` stays allowed on `<img src>` only, where it can't run script.
const ALLOWED_URI = /^(?:(?:https?|mailto|tel):|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i;

const NO_NAMES: readonly string[] = [];

export interface UseInputSanitizerOptions {
  /** Allowed HTML tags. Default `[]` strips all tags (plain text, the safest default);
   * allow tags (e.g. `["b", "i", "a"]`) only for real rich-text fields. */
  allowedTags?: readonly string[];
  /** Allowed attributes. `on*` handlers and `style` are always removed. */
  allowedAttributes?: readonly string[];
}

export interface UseInputSanitizerResult {
  /**
   * Strips disallowed tags/attributes and unsafe URLs (React escapes text, not
   * attribute URLs). Non-string input: numbers and booleans are stringified, anything
   * else becomes `""`. Returns `""` where DOMPurify can't run (server render): it fails
   * closed rather than passing input through.
   *
   * Call at the sink (before an API call or `dangerouslySetInnerHTML`), not per
   * keystroke: sanitizing while typing rewrites half-typed input such as a lone `<`.
   */
  sanitize: (value: unknown) => string;
}

function toText(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return "";
}

/**
 * Thin wrapper over DOMPurify. Never replace it with a hand-rolled regex: sanitizing
 * is security-critical.
 *
 * No consumer yet (rule-of-2 interim): remove if still unused by 2027-02-28.
 */
export function useInputSanitizer({
  allowedTags = NO_NAMES,
  allowedAttributes = NO_NAMES,
}: UseInputSanitizerOptions = {}): UseInputSanitizerResult {
  const sanitize = useCallback(
    (value: unknown) => {
      if (!DOMPurify.isSupported || typeof DOMPurify.sanitize !== "function") return "";

      const text = toText(value);
      if (text === "") return "";

      return DOMPurify.sanitize(text, {
        ALLOWED_TAGS: [...allowedTags],
        ALLOWED_ATTR: allowedAttributes.filter((name) => !EVENT_HANDLER_ATTRIBUTE.test(name)),
        FORBID_TAGS: FORBIDDEN_TAGS,
        FORBID_ATTR: FORBIDDEN_ATTRIBUTES,
        ALLOWED_URI_REGEXP: ALLOWED_URI,
        ALLOW_DATA_ATTR: false,
        RETURN_TRUSTED_TYPE: false,
      });
    },
    [allowedTags, allowedAttributes],
  );

  return { sanitize };
}

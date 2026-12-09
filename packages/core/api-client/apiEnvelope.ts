import { z } from "zod";

/** Laravel's `apiSuccess()` / `apiError()` response envelopes. */

/** `apiSuccess()`: payload under `data`, `errors` null. */
export function apiSuccessEnvelope<T extends z.ZodTypeAny>(dataSchema: T) {
  return z.object({
    data: dataSchema,
    request_id: z.string(),
    errors: z.null(),
  });
}

const ApiErrorItemSchema = z.object({
  code: z.string(),
  field: z.string().nullable().optional(),
  message: z.string(),
});

/**
 * `apiError()`. Parsing strips undeclared keys, so stack traces, paths or SQL in a
 * backend error never reach the browser.
 */
export const ApiErrorEnvelopeSchema = z.object({
  data: z.null(),
  request_id: z.string(),
  errors: z.array(ApiErrorItemSchema),
});

export type ApiErrorEnvelope = z.infer<typeof ApiErrorEnvelopeSchema>;

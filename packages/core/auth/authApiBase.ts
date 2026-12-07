/**
 * UNCONFIRMED path - see `docs/tasks/IAM/002-cors-csrf-confirmation-cho-fe-cookie-auth.md`
 * in the backend repo (`archetype-intranet-new`) - Status: Todo as of 2026-12-07,
 * its own "Quyết định đã chốt" ("decision made") section is still empty.
 *
 * The backend's ONLY real, WORKING implementation of this token shape today lives
 * under `api/dml/auth/*` (`DigitalMediaLibrary` module), confirmed directly against
 * the backend repo via `php artisan route:list` - there is no generic/shared route
 * for `archetype-frontend` yet, despite that being the ORIGINAL design intent
 * (`docs/dml/jwt-auth-design.md`: "The JWT and refresh-token mechanisms are shared
 * across all modules, not hardcoded to DML... each module registers its own front-end
 * domain" - a promise that was never actually implemented).
 *
 * `/api/auth` below is this frontend's own BEST-GUESS at what that generic route
 * SHOULD be named, modeled byte-for-byte on DML's real request/response shape (see
 * `tokenResponseSchema.ts`) - not invented independently of it. This is a deliberate,
 * documented exception to the normal rule (`.claude/rules/api-and-security.md` #5:
 * "Never guess-fix a backend route mismatch from the frontend") - IAM/002 has been
 * updated with a note that the frontend has implemented against this assumed path for
 * backend review, not silently changed with no paper trail. Do not trust this path is
 * actually live without checking IAM/002's "Quyết định đã chốt" section first.
 */
export const AUTH_API_BASE = "/api/auth";

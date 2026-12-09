/**
 * Unconfirmed path: the backend only has this token API under `api/dml/auth/*` today.
 * Best guess at the generic route, modeled on DML's shape; check backend ticket IAM/002
 * before trusting it is live.
 */
export const AUTH_API_BASE = "/api/auth";

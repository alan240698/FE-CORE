import { http, HttpResponse } from "msw";

// MSW handlers live in mocks/, never inline in tests.
export const handlers = [
  http.get("*/me/menu", () =>
    HttpResponse.json([
      { label: "IT Ticket", path: "/it-ticket" },
      { label: "HRM", path: "/hrm" },
    ]),
  ),
];

/** The only password the mock accepts; others get the backend's 422
 * "invalid credentials" response. */
export const MOCK_VALID_PASSWORD = "correct-password";
/** The only SSO code the mocked exchange accepts. */
export const MOCK_VALID_SSO_CODE = "valid-sso-code";

const MOCK_SESSION = {
  accessToken: "access-token-1",
  user: {
    id: "1",
    email: "a@archetype-group.com",
    displayName: "Nguyen Van A",
    avatarUrl: null,
    timeZone: null,
  },
  permissions: [],
  role: "staff",
};

function rejected(code: string, status: number) {
  return HttpResponse.json(
    { data: null, request_id: "req-1", errors: [{ code, field: null, message: code }] },
    { status },
  );
}

/** Same-origin `/api/session/*` routes; shapes from `packages/core/auth/sessionContract.ts`. */
export const sessionHandlers = [
  http.post("*/api/session/login", async ({ request }) => {
    const body = (await request.json()) as { password?: string };
    return body.password === MOCK_VALID_PASSWORD
      ? HttpResponse.json({ ...MOCK_SESSION, loginMethod: "password" })
      : rejected("invalid_credentials", 422);
  }),
  http.post("*/api/session/sso-exchange", async ({ request }) => {
    const body = (await request.json()) as { code?: string };
    return body.code === MOCK_VALID_SSO_CODE
      ? HttpResponse.json({ ...MOCK_SESSION, loginMethod: "sso" })
      : rejected("invalid_code", 401);
  }),
];

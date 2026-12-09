// Docker liveness check: never calls a DB/API, so it can't fail because of them.
// `version` is a runtime env var; "unknown" until the image pipeline sets RELEASE_SHA
// (e.g. the commit behind IMAGE_TAG), so the running commit is visible from inside.
export async function GET() {
  return Response.json(
    { status: "ok", version: process.env.RELEASE_SHA ?? "unknown" },
    { headers: { "Cache-Control": "no-store" } },
  );
}

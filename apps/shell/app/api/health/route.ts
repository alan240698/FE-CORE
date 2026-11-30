// Health check for Docker - ONLY reports liveness, does NOT call any database/API (see
// trien-khai-docker-swarm-cho-fe.md section 3, repo archetype-intranet-new - liveness
// should not depend on other systems). Mirrors
// apps/it-ticket/app/api/health/route.ts's exact pattern - kept in its own file per
// app rather than shared, since a health check has 0 reusable logic (1 line) and each
// app's deploy unit needs its own regardless (see best-practice-structure.md's
// independent-deploy-per-module principle, repo archetype-intranet-new).
//
// `version` is read from a RUNTIME env var (not build-time/NEXT_PUBLIC_*, since this
// route runs server-side on every request, not in the client bundle) - this repo's own
// build/CI never sets it, because the real Docker image build pipeline is being
// confirmed with Ops (see Shared/012, repo archetype-intranet-new). Defaults to
// "unknown" until that pipeline sets RELEASE_SHA - this is a capability the route
// provides, not a claim that it's populated today.
export async function GET() {
  return Response.json(
    { status: "ok", version: process.env.RELEASE_SHA ?? "unknown" },
    { headers: { "Cache-Control": "no-store" } },
  );
}

import type { Metadata } from "next";
import { RETURN_TO_PARAM, SSO_CODE_PARAM, readSearchParam, resolveReturnTo } from "@archetype/core";
import type { SearchParamsRecord } from "@archetype/core";
import { getServerMessages } from "../../../../messages/server";
import { SsoCallbackView } from "../../../components/SsoCallbackView";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerMessages();
  return { title: t.signInTitle };
}

// Where the backend's SSO flow returns the browser (`SSO_CALLBACK_PATH`), with a
// one-time code. `returnTo` is sanitized here, server-side, like on the login page.
export default async function SsoCallbackPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const params = await searchParams;

  return (
    <SsoCallbackView
      code={readSearchParam(params, SSO_CODE_PARAM)}
      returnTo={resolveReturnTo(readSearchParam(params, RETURN_TO_PARAM))}
    />
  );
}

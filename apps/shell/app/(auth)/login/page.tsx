import type { Metadata } from "next";
import { RETURN_TO_PARAM, authMethods, readSearchParam, resolveReturnTo } from "@archetype/core";
import type { SearchParamsRecord } from "@archetype/core";
import { getServerMessages } from "../../messages/server";
import { LoginView } from "../components/LoginView";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerMessages();
  return { title: t.signInTitle };
}

// `returnTo` is untrusted input (anyone can craft a login link) - sanitized here, on the
// server, before it ever reaches the client (`resolveReturnTo()`: same-origin relative
// paths only, never a sign-in page).
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const returnTo = resolveReturnTo(readSearchParam(await searchParams, RETURN_TO_PARAM));

  return <LoginView methods={authMethods} returnTo={returnTo} />;
}

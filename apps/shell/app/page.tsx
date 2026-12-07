import { getRequestLocale } from "@archetype/core/server";
import { PageHeader } from "@archetype/shared";
import { pickMessages } from "@archetype/i18n";
import { Nav } from "./components/Nav";
import { UserStatus } from "./components/UserStatus";
import { en } from "./messages/en";
import { vi } from "./messages/vi";

export default async function Page() {
  const locale = await getRequestLocale();
  const t = pickMessages(locale, { en, vi });

  return (
    <main className="flex flex-1 flex-col gap-6 p-6 sm:p-10 lg:p-16">
      <PageHeader title={t.heading} action={<UserStatus />} />
      <Nav />
    </main>
  );
}

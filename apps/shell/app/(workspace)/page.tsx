import { PageHeader } from "@archetype/shared";
import { Nav } from "../components/Nav";
import { UserStatus } from "../components/UserStatus";
import { getServerMessages } from "../messages/server";

export default async function Page() {
  const t = await getServerMessages();

  return (
    <main className="flex flex-1 flex-col gap-6 p-6 sm:p-10 lg:p-16">
      <PageHeader title={t.heading} action={<UserStatus />} />
      <Nav />
    </main>
  );
}

import { getSession } from "auth/server";
import { notFound } from "next/navigation";
import { GroupsList } from "@/components/group/groups-list";

// Force dynamic rendering to avoid static generation issues with session
export const dynamic = "force-dynamic";

export default async function GroupsPage() {
  const session = await getSession();

  if (!session?.user.id) {
    notFound();
  }

  return <GroupsList />;
}

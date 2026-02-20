import { agentRepository, groupRepository } from "lib/db/repository";
import { getSession } from "auth/server";
import { notFound } from "next/navigation";
import { AgentsList } from "@/components/agent/agents-list";
import type { Group } from "app-types/group";

// Force dynamic rendering to avoid static generation issues with session
export const dynamic = "force-dynamic";

export default async function AgentsPage({
  searchParams,
}: {
  searchParams: Promise<{ group?: string }>;
}) {
  const session = await getSession();

  if (!session?.user.id) {
    notFound();
  }

  const params = await searchParams;
  const groupId = params.group;

  // Fetch agents data on the server
  const allAgents = await agentRepository.selectAgents(
    session.user.id,
    ["mine", "shared"],
    50,
  );

  // If groupId is specified, filter agents and get group info
  let filteredAgents = allAgents;
  let group: Group | null = null;
  if (groupId) {
    group = await groupRepository.selectGroupById(groupId);
    if (group) {
      filteredAgents = allAgents.filter((agent) => agent.groupId === groupId);
    }
    // If groupId is provided but group doesn't exist, still pass null
    // The component will handle showing appropriate message
  }

  // Separate into my agents and shared agents
  const myAgents = filteredAgents.filter(
    (agent) => agent.userId === session.user.id,
  );
  const sharedAgents = filteredAgents.filter(
    (agent) => agent.userId !== session.user.id,
  );

  return (
    <AgentsList
      initialMyAgents={myAgents}
      initialSharedAgents={sharedAgents}
      userId={session.user.id}
      userRole={session.user.role}
      group={group}
    />
  );
}

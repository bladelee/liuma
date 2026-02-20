"use client";

import { SidebarMenuAction } from "ui/sidebar";
import Link from "next/link";
import {
  SidebarMenuButton,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "ui/sidebar";
import { SidebarGroupContent, SidebarMenu, SidebarMenuItem } from "ui/sidebar";
import { SidebarGroup } from "ui/sidebar";
import {
  ArrowUpRightIcon,
  ChevronDown,
  ChevronRight,
  PlusIcon,
  Folder,
} from "lucide-react";
import * as LucideIcons from "lucide-react";

import { useMounted } from "@/hooks/use-mounted";

import { Tooltip, TooltipContent, TooltipTrigger } from "ui/tooltip";

import { useTranslations } from "next-intl";
import { useCallback, useMemo, useState, useEffect, useRef } from "react";
import { useAgents } from "@/hooks/queries/use-agents";
import { useGroups } from "@/hooks/queries/use-groups";
import { Avatar, AvatarFallback, AvatarImage } from "ui/avatar";

import { appStore } from "@/app/store";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { ChatMention } from "app-types/chat";
import { BACKGROUND_COLORS, EMOJI_DATA } from "lib/const";
import { canCreateAgent } from "lib/auth/client-permissions";
import { GroupTree } from "app-types/group";
import { AgentSummary } from "app-types/agent";

// Helper function to get icon component from string name
function getIconComponent(iconName?: string) {
  if (!iconName) return Folder;
  const IconComponent =
    (LucideIcons as Record<string, any>)[iconName] ||
    (LucideIcons as Record<string, any>)[`${iconName}Icon`];
  return IconComponent || Folder;
}

// Component to render group tree recursively
function GroupTreeItem({
  group,
  agents,
  expandedGroups,
  onToggleGroup,
  onAgentClick,
  agentIndexMap,
  currentGroupId,
  level = 0,
}: {
  group: GroupTree;
  agents: AgentSummary[];
  expandedGroups: Set<string>;
  onToggleGroup: (id: string) => void;
  onAgentClick: (id: string) => void;
  agentIndexMap: Map<string, number>;
  currentGroupId?: string | null;
  level?: number;
}) {
  const isExpanded = expandedGroups.has(group.id);
  const groupAgents = agents.filter((agent) => agent.groupId === group.id);
  const hasAgents = groupAgents.length > 0;
  const hasChildren = group.children && group.children.length > 0;
  const isLeafNode = !hasChildren && !hasAgents;
  const isActive = currentGroupId === group.id;
  const IconComponent = getIconComponent(group.icon);

  return (
    <>
      <SidebarMenu className="group/dept">
        <SidebarMenuItem>
          {isLeafNode ? (
            <SidebarMenuButton
              asChild
              className={`font-semibold ${isActive ? "bg-accent" : ""}`}
            >
              <Link href={`/agents?group=${group.id}`}>
                <div className="flex items-center gap-1.5">
                  <div className="size-3.5" />
                  <IconComponent className="size-4" />
                  <span>{group.name}</span>
                  {group.agentCount !== undefined && group.agentCount > 0 && (
                    <span className="text-xs text-muted-foreground ml-auto">
                      ({group.agentCount})
                    </span>
                  )}
                </div>
              </Link>
            </SidebarMenuButton>
          ) : (
            <SidebarMenuButton
              onClick={() => onToggleGroup(group.id)}
              className={`font-semibold ${isActive ? "bg-accent" : ""}`}
            >
              <div className="flex items-center gap-1.5">
                {hasChildren || hasAgents ? (
                  isExpanded ? (
                    <ChevronDown className="size-3.5" />
                  ) : (
                    <ChevronRight className="size-3.5" />
                  )
                ) : (
                  <div className="size-3.5" />
                )}
                <IconComponent className="size-4" />
                <span>{group.name}</span>
                {group.agentCount !== undefined && group.agentCount > 0 && (
                  <span className="text-xs text-muted-foreground ml-auto">
                    ({group.agentCount})
                  </span>
                )}
              </div>
            </SidebarMenuButton>
          )}
        </SidebarMenuItem>
        {isExpanded && (
          <SidebarMenuSub>
            {/* Render child groups */}
            {hasChildren &&
              group.children.map((child) => (
                <SidebarMenuSubItem key={child.id}>
                  <GroupTreeItem
                    group={child}
                    agents={agents}
                    expandedGroups={expandedGroups}
                    onToggleGroup={onToggleGroup}
                    onAgentClick={onAgentClick}
                    agentIndexMap={agentIndexMap}
                    currentGroupId={currentGroupId}
                    level={level + 1}
                  />
                </SidebarMenuSubItem>
              ))}
            {/* Render agents in this group */}
            {hasAgents &&
              groupAgents.map((agent) => (
                <SidebarMenuSubItem key={agent.id}>
                  <SidebarMenuSubButton
                    onClick={() => onAgentClick(agent.id)}
                    className="flex gap-1.5 items-center"
                  >
                    <div
                      className="p-0.5 rounded-full ring-1 ring-border bg-background"
                      style={{
                        backgroundColor:
                          agent.icon?.style?.backgroundColor ||
                          BACKGROUND_COLORS[
                            (agentIndexMap.get(agent.id) || 0) %
                              BACKGROUND_COLORS.length
                          ],
                      }}
                    >
                      <Avatar className="size-3">
                        <AvatarImage
                          src={
                            agent.icon?.value ||
                            EMOJI_DATA[
                              (agentIndexMap.get(agent.id) || 0) %
                                EMOJI_DATA.length
                            ]
                          }
                        />
                        <AvatarFallback className="bg-transparent text-[8px]">
                          {agent.name[0]}
                        </AvatarFallback>
                      </Avatar>
                    </div>
                    <span className="truncate">{agent.name}</span>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              ))}
          </SidebarMenuSub>
        )}
      </SidebarMenu>
    </>
  );
}

export function AppSidebarAgents({ userRole }: { userRole?: string | null }) {
  const mounted = useMounted();
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const hasInitialized = useRef(false);
  const { bookmarkedAgents, myAgents, isLoading, sharedAgents } = useAgents({
    limit: 50,
  });
  const { groups, isLoading: isLoadingGroups } = useGroups();

  // Get current group ID from URL if on agents page
  const currentGroupId =
    pathname === "/agents" ? searchParams.get("group") : null;

  const agents = useMemo(() => {
    return [...myAgents, ...bookmarkedAgents];
  }, [bookmarkedAgents, myAgents]);

  // Create index map for agents to maintain consistent colors
  const agentIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    agents.forEach((agent, index) => {
      map.set(agent.id, index);
    });
    return map;
  }, [agents]);

  // Separate agents by group
  const { groupAgentsMap, ungroupedAgents } = useMemo(() => {
    const map = new Map<string, AgentSummary[]>();
    const ungrouped: AgentSummary[] = [];

    agents.forEach((agent) => {
      if (agent.groupId) {
        const groupAgents = map.get(agent.groupId) || [];
        groupAgents.push(agent);
        map.set(agent.groupId, groupAgents);
      } else {
        ungrouped.push(agent);
      }
    });

    return { groupAgentsMap: map, ungroupedAgents: ungrouped };
  }, [agents]);

  const handleAgentClick = useCallback(
    (id: string) => {
      const currentThreadId = appStore.getState().currentThreadId;
      const agent = agents.find((agent) => agent.id === id);

      if (!agent) return;

      const newMention: ChatMention = {
        type: "agent",
        agentId: agent.id,
        name: agent.name,
        icon: agent.icon,
        description: agent.description,
      };

      if (currentThreadId) {
        appStore.setState((prev) => {
          const currentMentions = prev.threadMentions[currentThreadId] || [];

          const target = currentMentions.find(
            (mention) =>
              mention.type == "agent" && mention.agentId === agent.id,
          );

          if (target) {
            return prev;
          }

          return {
            threadMentions: {
              ...prev.threadMentions,
              [currentThreadId]: [
                ...currentMentions.filter((v) => v.type != "agent"),
                newMention,
              ],
            },
          };
        });
      } else {
        router.push("/");

        appStore.setState(() => ({
          pendingThreadMention: newMention,
        }));
      }
    },
    [agents, router],
  );

  const toggleGroup = useCallback((id: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  // Auto-expand groups that have agents (only once on initial load)
  useEffect(() => {
    if (hasInitialized.current || isLoadingGroups || isLoading) return;
    if (groups.length === 0 || agents.length === 0) {
      hasInitialized.current = true;
      return;
    }

    const toExpand = new Set<string>();
    const groupIdsWithAgents = new Set(groupAgentsMap.keys());

    const checkGroup = (grp: GroupTree) => {
      const hasAgents = groupIdsWithAgents.has(grp.id);
      const hasChildrenWithAgents =
        grp.children?.some((child) => {
          checkGroup(child);
          return groupIdsWithAgents.has(child.id);
        }) || false;

      if (hasAgents || hasChildrenWithAgents) {
        toExpand.add(grp.id);
      }
    };

    groups.forEach((grp) => checkGroup(grp));

    if (toExpand.size > 0) {
      setExpandedGroups(toExpand);
      hasInitialized.current = true;
    }
  }, [groups, groupAgentsMap, agents.length, isLoadingGroups, isLoading]);

  return (
    <SidebarGroup>
      <SidebarGroupContent className="group-data-[collapsible=icon]:hidden group/agents">
        <SidebarMenu className="group/agents" data-testid="agents-sidebar-menu">
          <SidebarMenuItem>
            <SidebarMenuButton asChild className="font-semibold">
              <Link href="/agents" data-testid="agents-link">
                {t("Layout.agents")}
              </Link>
            </SidebarMenuButton>
            {canCreateAgent(userRole) && (
              <SidebarMenuAction
                className="group-hover/agents:opacity-100 opacity-0 transition-opacity"
                onClick={() => router.push("/agent/new")}
                data-testid="sidebar-create-agent-button"
              >
                <Tooltip>
                  <TooltipTrigger asChild>
                    <PlusIcon className="size-4" />
                  </TooltipTrigger>
                  <TooltipContent side="right" align="center">
                    {t("Agent.newAgent")}
                  </TooltipContent>
                </Tooltip>
              </SidebarMenuAction>
            )}
          </SidebarMenuItem>

          {isLoading || isLoadingGroups ? (
            <SidebarMenuItem>
              {Array.from({ length: 2 }).map(
                (_, index) => mounted && <SidebarMenuSkeleton key={index} />,
              )}
            </SidebarMenuItem>
          ) : agents.length == 0 ? (
            <div className="px-2 mt-1">
              {canCreateAgent(userRole) ? (
                <Link
                  href={"/agent/new"}
                  className="bg-input/40 py-8 px-4 hover:bg-input/100 rounded-lg cursor-pointer flex justify-between items-center text-xs overflow-hidden"
                  data-testid="sidebar-create-agent-link"
                >
                  <div className="gap-1 z-10">
                    <div className="flex items-center mb-4 gap-1">
                      <p className="font-semibold">{t("Layout.createAgent")}</p>
                      <ArrowUpRightIcon className="size-3" />
                    </div>
                    <p className="text-muted-foreground">
                      {sharedAgents.length > 0
                        ? t("Layout.createYourOwnAgentOrSelectShared")
                        : t("Layout.createYourOwnAgent")}
                    </p>
                  </div>
                </Link>
              ) : (
                <div className="bg-input/40 py-8 px-4 rounded-lg text-xs overflow-hidden">
                  <div className="gap-1 z-10">
                    <p className="font-semibold mb-2">
                      {sharedAgents.length > 0
                        ? t("Layout.availableAgents")
                        : t("Layout.noAgentsAvailable")}
                    </p>
                    <p className="text-muted-foreground">
                      {sharedAgents.length > 0
                        ? t("Layout.browseAgentsToBookmark")
                        : t("Layout.askAdminToShareAgents")}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col">
              {/* Render group tree */}
              {groups.length > 0 &&
                groups.map((group) => (
                  <GroupTreeItem
                    key={group.id}
                    group={group}
                    agents={agents}
                    expandedGroups={expandedGroups}
                    onToggleGroup={toggleGroup}
                    onAgentClick={handleAgentClick}
                    agentIndexMap={agentIndexMap}
                    currentGroupId={currentGroupId}
                  />
                ))}

              {/* Render ungrouped agents */}
              {ungroupedAgents.length > 0 && (
                <SidebarMenu className="group/ungrouped">
                  <SidebarMenuItem>
                    <SidebarMenuButton className="font-semibold text-muted-foreground">
                      {t("Layout.ungroupedAgents")}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuSub>
                    {ungroupedAgents.map((agent) => (
                      <SidebarMenuSubItem key={agent.id}>
                        <SidebarMenuSubButton
                          onClick={() => handleAgentClick(agent.id)}
                          className="flex gap-1.5 items-center"
                        >
                          <div
                            className="p-0.5 rounded-full ring-1 ring-border bg-background"
                            style={{
                              backgroundColor:
                                agent.icon?.style?.backgroundColor ||
                                BACKGROUND_COLORS[
                                  (agentIndexMap.get(agent.id) || 0) %
                                    BACKGROUND_COLORS.length
                                ],
                            }}
                          >
                            <Avatar className="size-3">
                              <AvatarImage
                                src={
                                  agent.icon?.value ||
                                  EMOJI_DATA[
                                    (agentIndexMap.get(agent.id) || 0) %
                                      EMOJI_DATA.length
                                  ]
                                }
                              />
                              <AvatarFallback className="bg-transparent text-[8px]">
                                {agent.name[0]}
                              </AvatarFallback>
                            </Avatar>
                          </div>
                          <span className="truncate">{agent.name}</span>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    ))}
                  </SidebarMenuSub>
                </SidebarMenu>
              )}
            </div>
          )}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

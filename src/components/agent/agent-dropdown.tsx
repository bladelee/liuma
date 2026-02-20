"use client";
import { appStore } from "@/app/store";
import { AudioWaveformIcon, PencilLine, Folder } from "lucide-react";
import { type PropsWithChildren, useState } from "react";
import { Command, CommandGroup, CommandItem, CommandList } from "ui/command";
import { Separator } from "ui/separator";
import { Popover, PopoverContent, PopoverTrigger } from "ui/popover";
import { useTranslations } from "next-intl";
import { generateUUID, fetcher } from "lib/utils";
import { AgentSummary } from "app-types/agent";
import Link from "next/link";
import { authClient } from "auth/client";
import { useGroups } from "@/hooks/queries/use-groups";
import { useMutateAgents } from "@/hooks/queries/use-agents";
import { GroupTree } from "app-types/group";
import { toast } from "sonner";
import { handleErrorWithToast } from "ui/shared-toast";
import { safe } from "ts-safe";

type Props = PropsWithChildren<{
  agent: AgentSummary;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "end" | "center";
}>;

// Helper function to flatten group tree
function flattenGroups(
  groups: GroupTree[],
  prefix = "",
): Array<{ id: string; name: string }> {
  const result: Array<{ id: string; name: string }> = [];

  for (const group of groups) {
    result.push({
      id: group.id,
      name: prefix + group.name,
    });

    if (group.children && group.children.length > 0) {
      result.push(...flattenGroups(group.children, prefix + "  "));
    }
  }

  return result;
}

export function AgentDropdown({ agent, children, side, align }: Props) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const [moveToGroupOpen, setMoveToGroupOpen] = useState(false);
  const { data: session } = authClient.useSession();
  const isOwner = session?.user?.id === agent.userId;
  const { groups } = useGroups();
  const mutateAgents = useMutateAgents();

  const flattenedGroups = groups ? flattenGroups(groups) : [];

  const handleMoveToGroup = async (groupId: string | null) => {
    if (!isOwner) return;

    safe(async () => {
      const updatedAgent = await fetcher(`/api/agent/${agent.id}`, {
        method: "PUT",
        body: JSON.stringify({ groupId }),
      });
      return updatedAgent;
    })
      .ifOk((updatedAgent) => {
        if (updatedAgent) {
          mutateAgents(updatedAgent);
        }
        toast.success(t("Agent.movedToGroup", { default: "已移动到分组" }));
        setMoveToGroupOpen(false);
        setOpen(false);
      })
      .ifFail(handleErrorWithToast);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent className="p-0 w-[220px]" side={side} align={align}>
        <Command>
          <CommandList>
            <CommandGroup>
              <CommandItem className="cursor-pointer p-0">
                <div
                  className="flex items-center gap-2 w-full px-2 py-1 rounded"
                  onClick={() => {
                    appStore.setState((state) => ({
                      voiceChat: {
                        ...state.voiceChat,
                        isOpen: true,
                        threadId: generateUUID(),
                        agentId: agent.id,
                      },
                    }));
                  }}
                >
                  <AudioWaveformIcon className="text-foreground" />
                  <span>{t("Chat.VoiceChat.title")}</span>
                </div>
              </CommandItem>
              {isOwner && (
                <>
                  <CommandItem className="cursor-pointer p-0">
                    <Link
                      href={`/agent/${agent.id}`}
                      className="flex items-center gap-2 w-full px-2 py-1 rounded"
                    >
                      <PencilLine className="text-foreground" />
                      {t("Common.edit")}
                    </Link>
                  </CommandItem>
                  <Popover
                    open={moveToGroupOpen}
                    onOpenChange={setMoveToGroupOpen}
                  >
                    <PopoverTrigger asChild>
                      <CommandItem
                        className="cursor-pointer p-0"
                        onSelect={() => {
                          setMoveToGroupOpen(true);
                        }}
                      >
                        <div className="flex items-center gap-2 w-full px-2 py-1 rounded">
                          <Folder className="text-foreground" />
                          <span>
                            {t("Agent.moveToGroup", { default: "移动到分组" })}
                          </span>
                        </div>
                      </CommandItem>
                    </PopoverTrigger>
                    <PopoverContent
                      className="p-2 w-64"
                      side="right"
                      align="start"
                    >
                      <div className="flex flex-col gap-2">
                        <p className="text-sm font-medium px-2">
                          {t("Agent.selectGroup", { default: "选择分组" })}
                        </p>
                        <Command>
                          <CommandList>
                            <CommandGroup>
                              <CommandItem
                                onSelect={() => handleMoveToGroup(null)}
                                className="cursor-pointer"
                              >
                                {t("Layout.ungroupedAgents")}
                              </CommandItem>
                              {flattenedGroups.map((group) => (
                                <CommandItem
                                  key={group.id}
                                  onSelect={() => handleMoveToGroup(group.id)}
                                  className="cursor-pointer"
                                >
                                  {group.name}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </div>
                    </PopoverContent>
                  </Popover>
                </>
              )}
            </CommandGroup>
            {!isOwner && agent.userName && (
              <>
                <Separator className="my-1" />
                <div className="px-2 py-1.5">
                  <p className="text-xs text-muted-foreground">
                    {t("Common.sharedBy", { userName: agent.userName })}
                  </p>
                </div>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

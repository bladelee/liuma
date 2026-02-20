"use client";

import { useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "ui/button";
import { useGroups } from "@/hooks/queries/use-groups";
import { GroupDialog } from "./group-dialog";
import { GroupTree } from "app-types/group";
import type { Group } from "app-types/group";
import { fetcher } from "lib/utils";
import { safe } from "ts-safe";
import { handleErrorWithToast } from "ui/shared-toast";
import { notify } from "lib/notify";
import { Plus, Pencil, Trash2, Folder } from "lucide-react";
import * as LucideIcons from "lucide-react";
import { Skeleton } from "ui/skeleton";

// Get icon component from string name
function getIconComponent(iconName?: string) {
  if (!iconName) return Folder;
  const IconComponent =
    (LucideIcons as Record<string, any>)[iconName] ||
    (LucideIcons as Record<string, any>)[`${iconName}Icon`];
  return IconComponent || Folder;
}

// Recursive component to render group tree
function GroupTreeItem({
  group,
  onEdit,
  onDelete,
  level = 0,
}: {
  group: GroupTree;
  onEdit: (group: GroupTree) => void;
  onDelete: (groupId: string) => void;
  level?: number;
}) {
  const Icon = getIconComponent(group.icon);
  const hasChildren = group.children && group.children.length > 0;

  return (
    <div className="flex flex-col">
      <div
        className="flex items-center gap-2 p-2 rounded hover:bg-accent/50"
        style={{ paddingLeft: `${level * 1.5 + 0.5}rem` }}
      >
        <Icon className="size-4" />
        <span className="flex-1">{group.name}</span>
        {group.description && (
          <span className="text-sm text-muted-foreground">
            {group.description}
          </span>
        )}
        {group.agentCount !== undefined && group.agentCount > 0 && (
          <span className="text-xs text-muted-foreground">
            ({group.agentCount})
          </span>
        )}
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(group)}
            className="h-8 w-8 p-0"
          >
            <Pencil className="size-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete(group.id)}
            className="h-8 w-8 p-0 text-destructive hover:text-destructive"
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </div>
      {hasChildren && (
        <div>
          {group.children.map((child) => (
            <GroupTreeItem
              key={child.id}
              group={child}
              onEdit={onEdit}
              onDelete={onDelete}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function GroupsList() {
  const t = useTranslations();
  const { groups, isLoading, mutate } = useGroups();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<Group | undefined>();

  const handleCreate = useCallback(() => {
    setEditingGroup(undefined);
    setDialogOpen(true);
  }, []);

  const handleEdit = useCallback((group: GroupTree) => {
    // Convert GroupTree to Group for editing (GroupDialog accepts Group type)
    const groupForEdit: Group = {
      id: group.id,
      name: group.name,
      description: group.description,
      icon: group.icon,
      parentId: group.parentId,
      order: group.order,
      createdAt: group.createdAt,
      updatedAt: group.updatedAt,
      agentCount: group.agentCount,
    };
    setEditingGroup(groupForEdit);
    setDialogOpen(true);
  }, []);

  const handleDelete = useCallback(
    async (groupId: string) => {
      const ok = await notify.confirm({
        description: t("Group.deleteConfirm", {
          default: "确定要删除此分组吗？分组下的智能体将移动到未分组。",
        }),
      });
      if (!ok) return;

      safe(() =>
        fetcher(`/api/group/${groupId}`, {
          method: "DELETE",
        }),
      )
        .ifOk(() => {
          toast.success(t("Group.deleted", { default: "分组已删除" }));
          mutate();
        })
        .ifFail(handleErrorWithToast);
    },
    [mutate, t],
  );

  const handleDialogSuccess = useCallback(() => {
    mutate();
  }, [mutate]);

  return (
    <div className="w-full flex flex-col gap-4 p-8">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">
          {t("Group.manageGroups", { default: "管理分组" })}
        </h1>
        <Button onClick={handleCreate} data-testid="create-group-button">
          <Plus className="size-4" />
          {t("Group.createGroup", { default: "创建分组" })}
        </Button>
      </div>

      <div className="flex flex-col gap-2 border rounded-lg p-4">
        {isLoading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : groups && groups.length > 0 ? (
          groups.map((group) => (
            <GroupTreeItem
              key={group.id}
              group={group}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <p>{t("Group.noGroups", { default: "还没有分组" })}</p>
            <p className="text-sm mt-2">
              {t("Group.createFirstGroup", {
                default: "创建第一个分组来组织您的智能体",
              })}
            </p>
          </div>
        )}
      </div>

      <GroupDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        group={editingGroup}
        onSuccess={handleDialogSuccess}
      />
    </div>
  );
}

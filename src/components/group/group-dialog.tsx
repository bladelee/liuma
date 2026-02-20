"use client";

import { useState, useCallback, useEffect } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "ui/dialog";
import { Input } from "ui/input";
import { Label } from "ui/label";
import { Textarea } from "ui/textarea";
import { GroupCreateSchema, GroupUpdateSchema, Group } from "app-types/group";
import { fetcher } from "lib/utils";
import { safe } from "ts-safe";
import { handleErrorWithToast } from "ui/shared-toast";
import { useGroups } from "@/hooks/queries/use-groups";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "ui/select";
import * as LucideIcons from "lucide-react";
import { Folder } from "lucide-react";

// Helper to flatten groups for select
function flattenGroupsForSelect(
  groups: Group[],
  excludeId?: string,
  prefix = "",
): Array<{ id: string; name: string }> {
  const result: Array<{ id: string; name: string }> = [];

  for (const group of groups) {
    if (group.id === excludeId) continue;
    result.push({
      id: group.id,
      name: prefix + group.name,
    });

    if (group.children && group.children.length > 0) {
      result.push(
        ...flattenGroupsForSelect(group.children, excludeId, prefix + "  "),
      );
    }
  }

  return result;
}

// Get icon component from string name
function getIconComponent(iconName?: string) {
  if (!iconName) return Folder;
  const IconComponent =
    (LucideIcons as Record<string, any>)[iconName] ||
    (LucideIcons as Record<string, any>)[`${iconName}Icon`];
  return IconComponent || Folder;
}

// Common lucide-react icons for groups
const COMMON_ICONS = [
  "Users",
  "Folder",
  "TrendingUp",
  "BarChart",
  "FileText",
  "Video",
  "ShoppingCart",
  "Briefcase",
  "Building",
  "Target",
  "Zap",
  "Heart",
  "Star",
  "Settings",
  "Home",
];

export function GroupDialog({
  open,
  onOpenChange,
  group,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  group?: Group;
  onSuccess?: () => void;
}) {
  const t = useTranslations();
  const { groups, mutate } = useGroups();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState<string>("");
  const [parentId, setParentId] = useState<string | null>(null);
  const [order, setOrder] = useState("0");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (group) {
      setName(group.name || "");
      setDescription(group.description || "");
      setIcon(group.icon || "");
      setParentId(group.parentId || null);
      setOrder(group.order || "0");
    } else {
      setName("");
      setDescription("");
      setIcon("");
      setParentId(null);
      setOrder("0");
    }
  }, [group, open]);

  const allGroups = groups || [];
  const flattenedGroups = flattenGroupsForSelect(
    allGroups,
    group?.id, // Exclude current group when editing
  );

  const handleSubmit = useCallback(async () => {
    setIsSaving(true);

    if (group) {
      // Update existing group
      safe(() =>
        GroupUpdateSchema.parse({ name, description, icon, parentId, order }),
      )
        .map(JSON.stringify)
        .map(async (body) =>
          fetcher(`/api/group/${group.id}`, {
            method: "PUT",
            body,
          }),
        )
        .ifOk(() => {
          toast.success(t("Group.updated", { default: "分组已更新" }));
          mutate();
          onSuccess?.();
          onOpenChange(false);
        })
        .ifFail(handleErrorWithToast)
        .watch(() => setIsSaving(false));
    } else {
      // Create new group
      safe(() =>
        GroupCreateSchema.parse({ name, description, icon, parentId, order }),
      )
        .map(JSON.stringify)
        .map(async (body) =>
          fetcher("/api/group", {
            method: "POST",
            body,
          }),
        )
        .ifOk(() => {
          toast.success(t("Group.created", { default: "分组已创建" }));
          mutate();
          onSuccess?.();
          onOpenChange(false);
        })
        .ifFail(handleErrorWithToast)
        .watch(() => setIsSaving(false));
    }
  }, [
    group,
    name,
    description,
    icon,
    parentId,
    order,
    mutate,
    onSuccess,
    onOpenChange,
    t,
  ]);

  const SelectedIcon = getIconComponent(icon);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {group
              ? t("Group.editGroup", { default: "编辑分组" })
              : t("Group.createGroup", { default: "创建分组" })}
          </DialogTitle>
          <DialogDescription>
            {group
              ? t("Group.editGroupDescription", {
                  default: "修改分组信息",
                })
              : t("Group.createGroupDescription", {
                  default: "创建一个新的分组来组织您的智能体",
                })}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 py-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="group-name">
              {t("Group.name", { default: "名称" })}
            </Label>
            <Input
              id="group-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("Group.namePlaceholder", {
                default: "输入分组名称",
              })}
              disabled={isSaving}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="group-description">
              {t("Group.description", { default: "描述" })}
            </Label>
            <Textarea
              id="group-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("Group.descriptionPlaceholder", {
                default: "输入分组描述（可选）",
              })}
              disabled={isSaving}
              rows={3}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="group-icon">
              {t("Group.icon", { default: "图标" })}
            </Label>
            <Select value={icon} onValueChange={setIcon} disabled={isSaving}>
              <SelectTrigger id="group-icon">
                <div className="flex items-center gap-2">
                  <SelectedIcon className="size-4" />
                  <SelectValue
                    placeholder={t("Group.selectIcon", { default: "选择图标" })}
                  />
                </div>
              </SelectTrigger>
              <SelectContent>
                {COMMON_ICONS.map((iconName) => {
                  const Icon = getIconComponent(iconName);
                  return (
                    <SelectItem key={iconName} value={iconName}>
                      <div className="flex items-center gap-2">
                        <Icon className="size-4" />
                        <span>{iconName}</span>
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="group-parent">
              {t("Group.parentGroup", { default: "父分组" })}
            </Label>
            <Select
              value={parentId || "none"}
              onValueChange={(val) => setParentId(val === "none" ? null : val)}
              disabled={isSaving}
            >
              <SelectTrigger id="group-parent">
                <SelectValue
                  placeholder={t("Group.selectParentGroup", {
                    default: "选择父分组（可选）",
                  })}
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">
                  {t("Group.noParent", { default: "无（根分组）" })}
                </SelectItem>
                {flattenedGroups.map((g) => (
                  <SelectItem key={g.id} value={g.id}>
                    {g.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="group-order">
              {t("Group.order", { default: "排序" })}
            </Label>
            <Input
              id="group-order"
              type="number"
              value={order}
              onChange={(e) => setOrder(e.target.value)}
              placeholder="0"
              disabled={isSaving}
            />
            <p className="text-xs text-muted-foreground">
              {t("Group.orderDescription", {
                default: "数字越小，排序越靠前",
              })}
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
          >
            {t("Common.cancel")}
          </Button>
          <Button onClick={handleSubmit} disabled={isSaving || !name.trim()}>
            {isSaving
              ? t("Common.saving", { default: "保存中..." })
              : group
                ? t("Common.update")
                : t("Common.create")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

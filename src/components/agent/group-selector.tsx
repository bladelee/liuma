"use client";

import { useGroups } from "@/hooks/queries/use-groups";
import { GroupTree } from "app-types/group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "ui/select";
import { Skeleton } from "ui/skeleton";
import { useMemo } from "react";

// Helper function to flatten group tree for select
function flattenGroups(
  groups: GroupTree[],
  prefix = "",
): Array<{ id: string; name: string; level: number }> {
  const result: Array<{ id: string; name: string; level: number }> = [];

  for (const group of groups) {
    result.push({
      id: group.id,
      name: prefix + group.name,
      level: prefix.split("  ").length - 1,
    });

    if (group.children && group.children.length > 0) {
      result.push(...flattenGroups(group.children, prefix + "  "));
    }
  }

  return result;
}

export function GroupSelector({
  value,
  onValueChange,
  placeholder = "选择分组",
}: {
  value?: string | null;
  onValueChange: (value: string | null) => void;
  placeholder?: string;
}) {
  const { groups, isLoading } = useGroups();

  const flattenedGroups = useMemo(() => {
    if (!groups || groups.length === 0) return [];
    return flattenGroups(groups);
  }, [groups]);

  if (isLoading) {
    return <Skeleton className="h-10 w-full" />;
  }

  return (
    <Select
      value={value || ""}
      onValueChange={(val) => onValueChange(val === "none" ? null : val)}
    >
      <SelectTrigger className="w-full">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="none">未分组</SelectItem>
        {flattenedGroups.map((group) => (
          <SelectItem key={group.id} value={group.id}>
            {group.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

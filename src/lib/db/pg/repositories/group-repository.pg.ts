import { GroupRepository, GroupTree } from "app-types/group";
import { pgDb as db } from "../db.pg";
import { GroupTable, AgentTable } from "../schema.pg";
import { eq, isNull, count, sql, asc } from "drizzle-orm";
import { generateUUID } from "lib/utils";

export const pgGroupRepository: GroupRepository = {
  async insertGroup(group) {
    const results = await db
      .insert(GroupTable)
      .values({
        id: generateUUID(),
        name: group.name,
        description: group.description,
        icon: group.icon,
        parentId: group.parentId || null,
        order: group.order || "0",
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    const result = results[0];
    if (!result) {
      throw new Error("Failed to create group");
    }

    return {
      id: result.id,
      name: result.name,
      description: result.description ?? undefined,
      icon: result.icon ?? undefined,
      parentId: result.parentId ?? undefined,
      order: result.order ?? undefined,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
    };
  },

  async selectGroupById(id) {
    const [result] = await db
      .select()
      .from(GroupTable)
      .where(eq(GroupTable.id, id));

    if (!result) return null;

    // Get agent count for this group
    const [agentCountResult] = await db
      .select({ count: count() })
      .from(AgentTable)
      .where(eq(AgentTable.groupId, id));

    return {
      id: result.id,
      name: result.name,
      description: result.description ?? undefined,
      icon: result.icon ?? undefined,
      parentId: result.parentId ?? undefined,
      order: result.order ?? undefined,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
      agentCount: Number(agentCountResult?.count || 0),
    };
  },

  async selectAllGroups() {
    const results = await db
      .select()
      .from(GroupTable)
      .orderBy(sql`CAST(${GroupTable.order} AS INTEGER)`, asc(GroupTable.name));

    // Get agent counts for all groups
    const agentCounts = await db
      .select({
        groupId: AgentTable.groupId,
        count: count(),
      })
      .from(AgentTable)
      .where(sql`${AgentTable.groupId} IS NOT NULL`)
      .groupBy(AgentTable.groupId);

    const countMap = new Map(
      agentCounts.map((item) => [item.groupId, Number(item.count || 0)]),
    );

    return results.map((result) => ({
      id: result.id,
      name: result.name,
      description: result.description ?? undefined,
      icon: result.icon ?? undefined,
      parentId: result.parentId ?? undefined,
      order: result.order ?? undefined,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
      agentCount: countMap.get(result.id) || 0,
    }));
  },

  async selectGroupTree(): Promise<GroupTree[]> {
    const allGroups = await this.selectAllGroups();

    // Build tree structure
    const groupMap = new Map<string, GroupTree>();
    const rootGroups: GroupTree[] = [];

    // First pass: create all group nodes
    for (const group of allGroups) {
      groupMap.set(group.id, {
        ...group,
        children: [],
      });
    }

    // Second pass: build tree structure
    for (const group of allGroups) {
      const node = groupMap.get(group.id)!;
      if (!group.parentId) {
        rootGroups.push(node);
      } else {
        const parent = groupMap.get(group.parentId);
        if (parent) {
          parent.children.push(node);
        } else {
          // Orphan node (parent doesn't exist), add to root
          rootGroups.push(node);
        }
      }
    }

    // Sort children recursively
    const sortTree = (nodes: GroupTree[]) => {
      nodes.sort((a, b) => {
        const orderA = parseInt(a.order || "0", 10);
        const orderB = parseInt(b.order || "0", 10);
        if (orderA !== orderB) return orderA - orderB;
        return a.name.localeCompare(b.name);
      });
      nodes.forEach((node) => {
        if (node.children.length > 0) {
          sortTree(node.children);
        }
      });
    };

    sortTree(rootGroups);

    return rootGroups;
  },

  async updateGroup(id, group) {
    const [result] = await db
      .update(GroupTable)
      .set({
        ...group,
        updatedAt: new Date(),
      })
      .where(eq(GroupTable.id, id))
      .returning();

    if (!result) {
      throw new Error(`Group with id ${id} not found`);
    }

    // Get agent count
    const [agentCountResult] = await db
      .select({ count: count() })
      .from(AgentTable)
      .where(eq(AgentTable.groupId, id));

    return {
      id: result.id,
      name: result.name,
      description: result.description ?? undefined,
      icon: result.icon ?? undefined,
      parentId: result.parentId ?? undefined,
      order: result.order ?? undefined,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
      agentCount: Number(agentCountResult?.count || 0),
    };
  },

  async deleteGroup(id) {
    // Check if group has children
    const children = await db
      .select()
      .from(GroupTable)
      .where(eq(GroupTable.parentId, id));

    if (children.length > 0) {
      throw new Error(
        "Cannot delete group with child groups. Please delete or move children first.",
      );
    }

    // Set agents' groupId to null
    await db
      .update(AgentTable)
      .set({ groupId: null })
      .where(eq(AgentTable.groupId, id));

    // Delete the group
    await db.delete(GroupTable).where(eq(GroupTable.id, id));
  },

  async selectGroupsByParentId(parentId) {
    const results = await db
      .select()
      .from(GroupTable)
      .where(
        parentId === null
          ? isNull(GroupTable.parentId)
          : eq(GroupTable.parentId, parentId),
      )
      .orderBy(sql`CAST(${GroupTable.order} AS INTEGER)`, asc(GroupTable.name));

    return results.map((result) => ({
      id: result.id,
      name: result.name,
      description: result.description ?? undefined,
      icon: result.icon ?? undefined,
      parentId: result.parentId ?? undefined,
      order: result.order ?? undefined,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
    }));
  },
};

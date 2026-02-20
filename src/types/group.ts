import z from "zod";

export const GroupCreateSchema = z
  .object({
    name: z.string().min(1).max(100),
    description: z.string().max(500).optional(),
    icon: z.string().optional(), // Icon name from lucide-react
    parentId: z.string().uuid().optional().nullable(),
    order: z.string().optional().default("0"),
  })
  .strip();

export const GroupUpdateSchema = z
  .object({
    name: z.string().min(1).max(100).optional(),
    description: z.string().max(500).optional(),
    icon: z.string().optional(),
    parentId: z.string().uuid().optional().nullable(),
    order: z.string().optional(),
  })
  .strip();

export type Group = {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  parentId?: string | null;
  order?: string;
  createdAt: Date;
  updatedAt: Date;
  children?: GroupTree[]; // For tree structure (use GroupTree for consistency)
  agentCount?: number; // Number of agents in this group
};

export type GroupTree = Group & {
  children: GroupTree[];
};

export type GroupRepository = {
  insertGroup(group: z.infer<typeof GroupCreateSchema>): Promise<Group>;

  selectGroupById(id: string): Promise<Group | null>;

  selectAllGroups(): Promise<Group[]>;

  selectGroupTree(): Promise<GroupTree[]>;

  updateGroup(
    id: string,
    group: z.infer<typeof GroupUpdateSchema>,
  ): Promise<Group>;

  deleteGroup(id: string): Promise<void>;

  selectGroupsByParentId(parentId: string | null): Promise<Group[]>;
};

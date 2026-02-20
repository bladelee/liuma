import { groupRepository } from "lib/db/repository";
import { getSession } from "auth/server";
import { z } from "zod";
import { GroupCreateSchema } from "app-types/group";

export async function GET() {
  const session = await getSession();

  if (!session?.user.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const groups = await groupRepository.selectGroupTree();
    return Response.json(groups);
  } catch (error) {
    console.error("Failed to fetch groups:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSession();

  if (!session?.user.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const body = await request.json();
    const data = GroupCreateSchema.parse(body);

    const group = await groupRepository.insertGroup(data);

    return Response.json(group);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid input", details: error.message },
        { status: 400 },
      );
    }

    console.error("Failed to create group:", error);
    return Response.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

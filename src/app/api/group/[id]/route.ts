import { groupRepository } from "lib/db/repository";
import { getSession } from "auth/server";
import { z } from "zod";
import { GroupUpdateSchema } from "app-types/group";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();

  if (!session?.user.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const { id } = await params;
    const group = await groupRepository.selectGroupById(id);

    if (!group) {
      return new Response("Group not found", { status: 404 });
    }

    return Response.json(group);
  } catch (error) {
    console.error("Failed to fetch group:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();

  if (!session?.user.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const data = GroupUpdateSchema.parse(body);

    const group = await groupRepository.updateGroup(id, data);

    return Response.json(group);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid input", details: error.message },
        { status: 400 },
      );
    }

    if (error instanceof Error && error.message.includes("not found")) {
      return new Response(error.message, { status: 404 });
    }

    console.error("Failed to update group:", error);
    return Response.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();

  if (!session?.user.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const { id } = await params;
    await groupRepository.deleteGroup(id);

    return new Response(null, { status: 204 });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes("Cannot delete")) {
        return Response.json({ error: error.message }, { status: 400 });
      }
      if (error.message.includes("not found")) {
        return new Response(error.message, { status: 404 });
      }
    }

    console.error("Failed to delete group:", error);
    return Response.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

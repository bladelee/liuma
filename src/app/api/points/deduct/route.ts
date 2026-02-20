import { NextRequest, NextResponse } from "next/server";
import { getSession } from "auth/server";
import { deductPoints } from "lib/billing/points-service";
import z from "zod";

const DeductPointsSchema = z.object({
  tokenCount: z.number().int().min(0),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { tokenCount } = DeductPointsSchema.parse(body);

    const result = await deductPoints(session.user.id, tokenCount);
    return NextResponse.json(result);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { error: error.message || "Failed to deduct points" },
      { status: error.message?.includes("不足") ? 400 : 500 },
    );
  }
}

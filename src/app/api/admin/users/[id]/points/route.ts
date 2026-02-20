import { NextRequest, NextResponse } from "next/server";
import { getSession } from "auth/server";
import { hasAdminPermission } from "lib/auth/permissions";
import { getUserPointsBalance } from "lib/billing/points-service";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!(await hasAdminPermission())) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const balance = await getUserPointsBalance(id);
    return NextResponse.json(balance);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to get user points" },
      { status: 500 },
    );
  }
}

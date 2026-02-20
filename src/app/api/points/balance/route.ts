import { NextResponse } from "next/server";
import { getSession } from "auth/server";
import { getUserPointsBalance } from "lib/billing/points-service";

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const balance = await getUserPointsBalance(session.user.id);
    return NextResponse.json(balance);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to get points balance" },
      { status: 500 },
    );
  }
}

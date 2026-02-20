import { NextRequest, NextResponse } from "next/server";
import { resetDailyFreePoints } from "lib/billing/reset-service";

// Vercel Cron 会发送 Authorization header
const verifyCronAuth = (req: NextRequest) => {
  const authHeader = req.headers.get("authorization");
  return authHeader === `Bearer ${process.env.CRON_SECRET}`;
};

export async function GET(req: NextRequest) {
  try {
    // 生产环境需要验证 Cron Secret
    if (process.env.NODE_ENV === "production" && !verifyCronAuth(req)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const count = await resetDailyFreePoints();
    return NextResponse.json({
      success: true,
      message: `重置了 ${count} 个用户的试用点数`,
      resetTime: new Date().toISOString(),
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to reset points" },
      { status: 500 },
    );
  }
}

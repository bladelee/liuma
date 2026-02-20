import { NextRequest, NextResponse } from "next/server";
import { getSession } from "auth/server";
import { redeemCouponCode } from "lib/billing/coupon-service";
import z from "zod";

const RedeemCouponSchema = z.object({
  couponCode: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { couponCode } = RedeemCouponSchema.parse(body);

    const result = await redeemCouponCode(session.user.id, couponCode.trim());
    return NextResponse.json(result);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { error: error.message || "Failed to redeem coupon" },
      { status: error.message?.includes("无效") ? 400 : 500 },
    );
  }
}

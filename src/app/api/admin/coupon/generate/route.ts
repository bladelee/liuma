import { NextRequest, NextResponse } from "next/server";
import { hasAdminPermission } from "lib/auth/permissions";
import { generateCouponCodes } from "lib/billing/coupon-service";
import z from "zod";

const GenerateCouponSchema = z.object({
  pointAmount: z.number().int().min(1),
  count: z.number().int().min(1).max(100).default(1),
  expiredDays: z.number().int().min(1).optional(),
});

export async function POST(req: NextRequest) {
  try {
    if (!(await hasAdminPermission())) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const { pointAmount, count, expiredDays } =
      GenerateCouponSchema.parse(body);

    const codes = await generateCouponCodes(pointAmount, count, expiredDays);
    return NextResponse.json({
      codes,
      pointAmount,
      count,
      expiredDays: expiredDays || 90,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { error: error.message || "Failed to generate coupons" },
      { status: 500 },
    );
  }
}

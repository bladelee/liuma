import { pointsRepository } from "lib/db/repository";
import { COUPON_CONFIG } from "./config";
import { pgDb } from "lib/db/pg/db.pg";
import { UserPointsTable } from "lib/db/pg/schema.pg";
import { and, eq, sql } from "drizzle-orm";
import { generateUUID } from "lib/utils";
import { addDays } from "date-fns";

/**
 * 生成充值券码
 */
export async function generateCouponCodes(
  pointAmount: number,
  count: number = 1,
  expiredDays: number = COUPON_CONFIG.DEFAULT_EXPIRED_DAYS,
): Promise<string[]> {
  if (count < 1 || count > COUPON_CONFIG.MAX_GENERATE_COUNT) {
    throw new Error(`生成数量需在1-${COUPON_CONFIG.MAX_GENERATE_COUNT}之间`);
  }
  if (pointAmount < 1) throw new Error("券码面额需≥1");

  // 生成16位券码（使用 UUID 去横线后截取）
  const coupons = Array.from({ length: count }).map(() => ({
    couponCode: generateUUID().replace(/-/g, "").toUpperCase().slice(0, 16),
    pointAmount: pointAmount.toString(),
    expiredAt: addDays(new Date(), expiredDays),
  }));

  // 检查并确保唯一性
  const codes: string[] = [];
  for (const coupon of coupons) {
    let code = coupon.couponCode;
    let attempts = 0;
    while (attempts < 10) {
      const existing = await pointsRepository.getCouponByCode(code);
      if (!existing) break;
      code = generateUUID().replace(/-/g, "").toUpperCase().slice(0, 16);
      attempts++;
    }
    if (attempts >= 10) {
      throw new Error("生成券码失败，请重试");
    }
    await pointsRepository.createCoupon(
      code,
      coupon.pointAmount,
      coupon.expiredAt,
    );
    codes.push(code);
  }

  return codes;
}

/**
 * 用户兑换券码
 */
export async function redeemCouponCode(
  userId: string,
  couponCode: string,
): Promise<{ pointAmount: number; couponCode: string }> {
  // 验证券码有效性
  const coupon = await pointsRepository.getCouponByCode(couponCode);
  if (!coupon || coupon.isUsed || new Date(coupon.expiredAt) < new Date()) {
    throw new Error("券码无效、已过期或已使用");
  }

  // 事务：标记券码已用 + 新增/更新充值点数
  await pgDb.transaction(async (tx) => {
    // 标记券码已使用
    await pointsRepository.markCouponAsUsed(coupon.id, userId);

    // 查找或创建充值点数记录
    const [userPoint] = await tx
      .select()
      .from(UserPointsTable)
      .where(
        and(
          eq(UserPointsTable.userId, userId),
          eq(UserPointsTable.type, "PURCHASED_ADDON"),
        ),
      )
      .limit(1);

    if (userPoint) {
      // 已有记录，累加点数
      await tx
        .update(UserPointsTable)
        .set({
          balance: sql`${UserPointsTable.balance} + ${coupon.pointAmount}::numeric`,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(UserPointsTable.userId, userId),
            eq(UserPointsTable.type, "PURCHASED_ADDON"),
          ),
        );
    } else {
      // 无记录，新增
      await tx.insert(UserPointsTable).values({
        userId,
        type: "PURCHASED_ADDON",
        balance: coupon.pointAmount,
        totalDeducted: "0",
      });
    }
  });

  return {
    pointAmount: Number(coupon.pointAmount),
    couponCode: coupon.couponCode,
  };
}

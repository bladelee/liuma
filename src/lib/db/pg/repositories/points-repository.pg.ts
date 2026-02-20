import { and, eq, lt, or, sql } from "drizzle-orm";
import { pgDb as db } from "../db.pg";
import {
  UserPointsTable,
  RechargeCouponTable,
  UserPointsEntity,
  RechargeCouponEntity,
} from "../schema.pg";

export type PointType = "FREE" | "PURCHASED_ADDON";

export interface PointsRepository {
  getUserPoints(userId: string, type?: PointType): Promise<UserPointsEntity[]>;
  upsertUserPoints(
    userId: string,
    type: PointType,
    balance: string,
    resetAt?: Date,
  ): Promise<UserPointsEntity>;
  updateBalance(
    userId: string,
    type: PointType,
    newBalance: string,
  ): Promise<void>;
  incrementBalance(
    userId: string,
    type: PointType,
    amount: string,
  ): Promise<void>;
  decrementBalance(
    userId: string,
    type: PointType,
    amount: string,
  ): Promise<void>;
  getCouponByCode(couponCode: string): Promise<RechargeCouponEntity | null>;
  createCoupon(
    couponCode: string,
    pointAmount: string,
    expiredAt: Date,
  ): Promise<RechargeCouponEntity>;
  markCouponAsUsed(couponId: string, userId: string): Promise<void>;
  resetFreePointsForUsers(
    dailyLimit: string,
    beforeDate: Date,
  ): Promise<number>;
}

export const pgPointsRepository: PointsRepository = {
  async getUserPoints(userId: string, type?: PointType) {
    const conditions = [eq(UserPointsTable.userId, userId)];
    if (type) {
      conditions.push(eq(UserPointsTable.type, type));
    }
    return db
      .select()
      .from(UserPointsTable)
      .where(and(...conditions));
  },

  async upsertUserPoints(
    userId: string,
    type: PointType,
    balance: string,
    resetAt?: Date,
  ) {
    const [result] = await db
      .insert(UserPointsTable)
      .values({
        userId,
        type,
        balance,
        totalDeducted: "0",
        resetAt: resetAt || new Date(),
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [UserPointsTable.userId, UserPointsTable.type],
        set: {
          balance,
          resetAt: resetAt || sql`${UserPointsTable.resetAt}`,
          updatedAt: new Date(),
        },
      })
      .returning();
    return result;
  },

  async updateBalance(userId: string, type: PointType, newBalance: string) {
    await db
      .update(UserPointsTable)
      .set({
        balance: newBalance,
        updatedAt: new Date(),
      })
      .where(
        and(eq(UserPointsTable.userId, userId), eq(UserPointsTable.type, type)),
      );
  },

  async incrementBalance(userId: string, type: PointType, amount: string) {
    await db
      .update(UserPointsTable)
      .set({
        balance: sql`${UserPointsTable.balance} + ${amount}::numeric`,
        updatedAt: new Date(),
      })
      .where(
        and(eq(UserPointsTable.userId, userId), eq(UserPointsTable.type, type)),
      );
  },

  async decrementBalance(userId: string, type: PointType, amount: string) {
    await db
      .update(UserPointsTable)
      .set({
        balance: sql`${UserPointsTable.balance} - ${amount}::numeric`,
        updatedAt: new Date(),
      })
      .where(
        and(eq(UserPointsTable.userId, userId), eq(UserPointsTable.type, type)),
      );
  },

  async getCouponByCode(couponCode: string) {
    const [result] = await db
      .select()
      .from(RechargeCouponTable)
      .where(eq(RechargeCouponTable.couponCode, couponCode))
      .limit(1);
    return result || null;
  },

  async createCoupon(couponCode: string, pointAmount: string, expiredAt: Date) {
    const [result] = await db
      .insert(RechargeCouponTable)
      .values({
        couponCode,
        pointAmount,
        expiredAt,
        isUsed: false,
      })
      .returning();
    return result;
  },

  async markCouponAsUsed(couponId: string, userId: string) {
    await db
      .update(RechargeCouponTable)
      .set({
        isUsed: true,
        usedBy: userId,
        usedAt: new Date(),
      })
      .where(eq(RechargeCouponTable.id, couponId));
  },

  async resetFreePointsForUsers(dailyLimit: string, beforeDate: Date) {
    const result = await db
      .update(UserPointsTable)
      .set({
        balance: dailyLimit,
        resetAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(UserPointsTable.type, "FREE"),
          or(
            lt(UserPointsTable.resetAt, beforeDate),
            sql`${UserPointsTable.resetAt} IS NULL`,
          ),
        ),
      )
      .returning();
    return result.length;
  },
};

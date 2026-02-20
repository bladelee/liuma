import { pointsRepository } from "lib/db/repository";
import { POINT_CONFIG } from "./config";
import { pgDb } from "lib/db/pg/db.pg";
import { UserPointsTable } from "lib/db/pg/schema.pg";
import { and, eq, sql } from "drizzle-orm";

export interface PointsBalance {
  FREE: number;
  PURCHASED_ADDON: number;
  total: number;
  totalDeducted: number; // 历史总计消耗点数
}

/**
 * 初始化用户试用点数（首次使用时）
 */
export async function initUserFreePoints(userId: string): Promise<void> {
  const points = await pointsRepository.getUserPoints(userId, "FREE");
  if (points.length === 0) {
    await pointsRepository.upsertUserPoints(
      userId,
      "FREE",
      POINT_CONFIG.FREE_DAILY_LIMIT.toString(),
      new Date(),
    );
  }
}

/**
 * 获取用户点数余额
 */
export async function getUserPointsBalance(
  userId: string,
): Promise<PointsBalance> {
  await initUserFreePoints(userId);

  const pointsList = await pointsRepository.getUserPoints(userId);

  const balance: PointsBalance = {
    FREE: 0,
    PURCHASED_ADDON: 0,
    total: 0,
    totalDeducted: 0,
  };

  pointsList.forEach((item) => {
    const num = Number(item.balance);
    const deducted = Number(item.totalDeducted || "0");
    balance[item.type] = num;
    balance.total += num;
    balance.totalDeducted += deducted;
  });

  return balance;
}

/**
 * 计算需扣减的点数（基于实际token消耗）
 * @param tokenCount 实际消耗的token数量
 * @returns 应扣减的点数（每1000 tokens扣1点，不足1000按1点算）
 */
export function calculateDeductPoints(tokenCount: number): number {
  if (tokenCount <= 0) return 0;

  // 每1000 tokens扣1点，不足1000按1点算
  const deductPoints = Math.ceil(
    tokenCount / POINT_CONFIG.TOKEN_TO_POINT_RATIO,
  );
  return Math.max(1, deductPoints);
}

/**
 * 扣减用户点数（简化版：优先试用，再充值）
 * @param userId 用户ID
 * @param tokenCount 实际消耗的token数量
 */
export async function deductPoints(
  userId: string,
  tokenCount: number,
): Promise<{ success: boolean; deductTotal: number }> {
  const needDeduct = calculateDeductPoints(tokenCount);
  if (needDeduct <= 0) {
    return { success: true, deductTotal: 0 };
  }

  // 校验点数是否充足
  const balance = await getUserPointsBalance(userId);
  if (balance.total < needDeduct) {
    throw new Error(
      `点数不足，当前剩余${balance.total}点，需扣${needDeduct}点`,
    );
  }

  // 简化版扣减：先扣 FREE，不足再扣 PURCHASED_ADDON
  await pgDb.transaction(async (tx) => {
    let remainDeduct = needDeduct;

    for (const pointType of POINT_CONFIG.POINT_TYPE_PRIORITY) {
      if (remainDeduct <= 0) break;

      const [point] = await tx
        .select()
        .from(UserPointsTable)
        .where(
          and(
            eq(UserPointsTable.userId, userId),
            eq(UserPointsTable.type, pointType),
            sql`${UserPointsTable.balance}::numeric > 0`,
          ),
        )
        .limit(1);

      if (!point) continue;

      const currentBalance = Number(point.balance);
      const deductAmount = Math.min(currentBalance, remainDeduct);
      const newBalance = currentBalance - deductAmount;

      // 更新余额并累加总消耗
      const currentTotalDeducted = Number(point.totalDeducted || "0");
      const newTotalDeducted = currentTotalDeducted + deductAmount;

      await tx
        .update(UserPointsTable)
        .set({
          balance: newBalance.toString(),
          totalDeducted: newTotalDeducted.toString(),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(UserPointsTable.userId, userId),
            eq(UserPointsTable.type, pointType),
          ),
        );

      remainDeduct -= deductAmount;
    }

    if (remainDeduct > 0) {
      throw new Error("扣点异常，部分点数未扣减成功");
    }
  });

  return { success: true, deductTotal: needDeduct };
}

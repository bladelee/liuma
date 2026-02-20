import { pointsRepository } from "lib/db/repository";
import { POINT_CONFIG } from "./config";
import { startOfDay } from "date-fns";

/**
 * 重置用户试用点数（每日执行）
 */
export async function resetDailyFreePoints(): Promise<number> {
  const today = startOfDay(new Date());
  return await pointsRepository.resetFreePointsForUsers(
    POINT_CONFIG.FREE_DAILY_LIMIT.toString(),
    today,
  );
}

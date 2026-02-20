/**
 * 点数系统配置
 */
export const POINT_CONFIG = {
  // 试用点数每日重置额度
  FREE_DAILY_LIMIT: Number(process.env.FREE_DAILY_LIMIT) || 50,

  // Token到点数的转换比例（每1000 tokens扣1点）
  TOKEN_TO_POINT_RATIO: Number(process.env.TOKEN_TO_POINT_RATIO) || 1000,

  // 扣点优先级：先试用后充值
  POINT_TYPE_PRIORITY: ["FREE", "PURCHASED_ADDON"] as const,
};

/**
 * 券码配置
 */
export const COUPON_CONFIG = {
  DEFAULT_EXPIRED_DAYS: Number(process.env.COUPON_DEFAULT_EXPIRED_DAYS) || 90,
  MAX_GENERATE_COUNT: Number(process.env.COUPON_MAX_GENERATE_COUNT) || 100,
};

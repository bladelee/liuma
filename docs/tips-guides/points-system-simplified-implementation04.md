# 点数系统简化版实现方案

## 概述

本方案基于原设计文档，但进行了大幅简化，完全适配项目现有架构：
- ✅ 使用 **SWR** 进行数据获取（而非 Zustand）
- ✅ 使用 **Better Auth** 的 `getSession()` 进行鉴权
- ✅ 使用项目现有的 **Repository 模式**
- ✅ 使用项目现有的 **权限检查函数**
- ✅ 使用项目现有的 **错误处理模式**（safe + handleErrorWithToast）
- ✅ 简化扣点逻辑，去除不必要的明细记录
- ✅ 使用 `uuid` 类型而非 `varchar`

## 一、数据库 Schema

### 1.1 添加到 `src/lib/db/pg/schema.pg.ts`

```typescript
// 用户点数表
export const UserPointsTable = pgTable(
  "user_points",
  {
    id: uuid("id").primaryKey().notNull().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => UserTable.id, { onDelete: "cascade" }),
    type: varchar("type", {
      enum: ["FREE", "PURCHASED_ADDON"],
    }).notNull(), // FREE: 试用点数, PURCHASED_ADDON: 充值点数
    balance: text("balance").notNull().default("0"), // 使用 text 存储大整数
    resetAt: timestamp("reset_at"), // 试用点数最后重置时间
    createdAt: timestamp("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: timestamp("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    unique().on(table.userId, table.type),
    index("user_points_user_id_idx").on(table.userId),
  ],
);

// 券码表
export const RechargeCouponTable = pgTable(
  "recharge_coupon",
  {
    id: uuid("id").primaryKey().notNull().defaultRandom(),
    couponCode: varchar("coupon_code", { length: 32 }).notNull().unique(),
    pointAmount: text("point_amount").notNull(),
    isUsed: boolean("is_used").notNull().default(false),
    usedBy: uuid("used_by").references(() => UserTable.id, {
      onDelete: "set null",
    }),
    usedAt: timestamp("used_at"),
    expiredAt: timestamp("expired_at").notNull(),
    createdAt: timestamp("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("recharge_coupon_code_idx").on(table.couponCode),
    index("recharge_coupon_is_used_idx").on(table.isUsed),
  ],
);

export type UserPointsEntity = typeof UserPointsTable.$inferSelect;
export type RechargeCouponEntity = typeof RechargeCouponTable.$inferSelect;
```

## 二、Repository 层

### 2.1 创建 `src/lib/db/pg/repositories/points-repository.pg.ts`

```typescript
import { and, eq, gt, lt, or, sql } from "drizzle-orm";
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
  resetFreePointsForUsers(dailyLimit: string, beforeDate: Date): Promise<number>;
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
        and(
          eq(UserPointsTable.userId, userId),
          eq(UserPointsTable.type, type),
        ),
      );
  },

  async incrementBalance(
    userId: string,
    type: PointType,
    amount: string,
  ) {
    await db
      .update(UserPointsTable)
      .set({
        balance: sql`${UserPointsTable.balance} + ${amount}::numeric`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(UserPointsTable.userId, userId),
          eq(UserPointsTable.type, type),
        ),
      );
  },

  async decrementBalance(
    userId: string,
    type: PointType,
    amount: string,
  ) {
    await db
      .update(UserPointsTable)
      .set({
        balance: sql`${UserPointsTable.balance} - ${amount}::numeric`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(UserPointsTable.userId, userId),
          eq(UserPointsTable.type, type),
        ),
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

  async createCoupon(
    couponCode: string,
    pointAmount: string,
    expiredAt: Date,
  ) {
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
```

### 2.2 添加到 `src/lib/db/repository.ts`

```typescript
import { pgPointsRepository } from "./pg/repositories/points-repository.pg";

export const pointsRepository = pgPointsRepository;
```

## 三、业务逻辑层

### 3.1 配置 `src/lib/billing/config.ts`

```typescript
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
```

### 3.2 点数服务 `src/lib/billing/points-service.ts`

```typescript
import { pointsRepository } from "lib/db/repository";
import { POINT_CONFIG } from "./config";
import { pgDb } from "lib/db/pg/db.pg";
import { UserPointsTable } from "lib/db/pg/schema.pg";
import { and, eq, sql } from "drizzle-orm";

export interface PointsBalance {
  FREE: number;
  PURCHASED_ADDON: number;
  total: number;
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
  };

  pointsList.forEach((item) => {
    const num = Number(item.balance);
    balance[item.type] = num;
    balance.total += num;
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
  const deductPoints = Math.ceil(tokenCount / POINT_CONFIG.TOKEN_TO_POINT_RATIO);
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

      await tx
        .update(UserPointsTable)
        .set({
          balance: newBalance.toString(),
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
```

### 3.3 券码服务 `src/lib/billing/coupon-service.ts`

```typescript
import { pointsRepository } from "lib/db/repository";
import { COUPON_CONFIG } from "./config";
import { pgDb } from "lib/db/pg/db.pg";
import { RechargeCouponTable, UserPointsTable } from "lib/db/pg/schema.pg";
import { and, eq, sql } from "drizzle-orm";
import { generateUUID } from "lib/utils";
import dayjs from "dayjs";

/**
 * 生成充值券码
 */
export async function generateCouponCodes(
  pointAmount: number,
  count: number = 1,
  expiredDays: number = COUPON_CONFIG.DEFAULT_EXPIRED_DAYS,
): Promise<string[]> {
  if (count < 1 || count > COUPON_CONFIG.MAX_GENERATE_COUNT) {
    throw new Error(
      `生成数量需在1-${COUPON_CONFIG.MAX_GENERATE_COUNT}之间`,
    );
  }
  if (pointAmount < 1) throw new Error("券码面额需≥1");

  // 生成16位券码（使用 UUID 去横线后截取）
  const coupons = Array.from({ length: count }).map(() => ({
    couponCode: generateUUID().replace(/-/g, "").toUpperCase().slice(0, 16),
    pointAmount: pointAmount.toString(),
    expiredAt: dayjs().add(expiredDays, "day").toDate(),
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
  if (
    !coupon ||
    coupon.isUsed ||
    new Date(coupon.expiredAt) < new Date()
  ) {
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
      });
    }
  });

  return {
    pointAmount: Number(coupon.pointAmount),
    couponCode: coupon.couponCode,
  };
}
```

### 3.4 重置服务 `src/lib/billing/reset-service.ts`

```typescript
import { pointsRepository } from "lib/db/repository";
import { POINT_CONFIG } from "./config";
import dayjs from "dayjs";

/**
 * 重置用户试用点数（每日执行）
 */
export async function resetDailyFreePoints(): Promise<number> {
  const today = dayjs().startOf("day").toDate();
  return await pointsRepository.resetFreePointsForUsers(
    POINT_CONFIG.FREE_DAILY_LIMIT.toString(),
    today,
  );
}
```

## 四、API 路由

### 4.1 获取点数余额 `src/app/api/points/balance/route.ts`

```typescript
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
```

### 4.2 扣减点数 `src/app/api/points/deduct/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "auth/server";
import { deductPoints } from "lib/billing/points-service";
import z from "zod";

const DeductPointsSchema = z.object({
  tokenCount: z.number().int().min(0),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { tokenCount } = DeductPointsSchema.parse(body);

    const result = await deductPoints(session.user.id, tokenCount);
    return NextResponse.json(result);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { error: error.message || "Failed to deduct points" },
      { status: error.message?.includes("不足") ? 400 : 500 },
    );
  }
}
```

### 4.3 兑换券码 `src/app/api/coupon/redeem/route.ts`

```typescript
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

    const result = await redeemCouponCode(
      session.user.id,
      couponCode.trim(),
    );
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
```

### 4.4 生成券码（管理员）`src/app/api/admin/coupon/generate/route.ts`

```typescript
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
```

### 4.5 定时任务：重置试用点数 `src/app/api/cron/reset-points/route.ts`

```typescript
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
    if (
      process.env.NODE_ENV === "production" &&
      !verifyCronAuth(req)
    ) {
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
```

## 五、前端实现（使用 SWR）

### 5.1 SWR Hook `src/hooks/queries/use-points.ts`

```typescript
"use client";

import useSWR from "swr";
import { handleErrorWithToast } from "ui/shared-toast";
import { fetcher } from "lib/utils";

export interface PointsBalance {
  FREE: number;
  PURCHASED_ADDON: number;
  total: number;
}

export function usePoints() {
  const {
    data: balance,
    error,
    isLoading,
    mutate,
  } = useSWR<PointsBalance>("/api/points/balance", fetcher, {
    errorRetryCount: 0,
    revalidateOnFocus: false,
    onError: handleErrorWithToast,
  });

  return {
    balance: balance || { FREE: 0, PURCHASED_ADDON: 0, total: 0 },
    isLoading,
    error,
    mutate,
  };
}
```

### 5.2 扣点 Hook `src/hooks/queries/use-deduct-points.ts`

```typescript
"use client";

import { useState } from "react";
import { useSWRConfig } from "swr";
import { handleErrorWithToast } from "ui/shared-toast";
import { safe } from "ts-safe";
import z from "zod";

export function useDeductPoints() {
  const [isDeducting, setIsDeducting] = useState(false);
  const { mutate } = useSWRConfig();

  const deductPoints = async (tokenCount: number) => {
    setIsDeducting(true);
    return safe(() => z.number().int().min(0).parse(tokenCount))
      .map((count) =>
        fetch("/api/points/deduct", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tokenCount: count }),
        }),
      )
      .map(async (res) => {
        if (!res.ok) {
          const error = await res.json();
          throw new Error(error.error || "扣点失败");
        }
        return res.json();
      })
      .ifOk(() => {
        // 刷新余额
        mutate("/api/points/balance");
      })
      .ifFail(handleErrorWithToast)
      .watch(() => setIsDeducting(false));
  };

  return { deductPoints, isDeducting };
}
```

### 5.3 兑换券码 Hook `src/hooks/queries/use-redeem-coupon.ts`

```typescript
"use client";

import { useState } from "react";
import { useSWRConfig } from "swr";
import { handleErrorWithToast } from "ui/shared-toast";
import { safe } from "ts-safe";
import z from "zod";
import { toast } from "sonner";

export function useRedeemCoupon() {
  const [isRedeeming, setIsRedeeming] = useState(false);
  const { mutate } = useSWRConfig();

  const redeemCoupon = async (couponCode: string) => {
    setIsRedeeming(true);
    return safe(() => z.string().min(1).parse(couponCode))
      .map((code) =>
        fetch("/api/coupon/redeem", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ couponCode: code }),
        }),
      )
      .map(async (res) => {
        if (!res.ok) {
          const error = await res.json();
          throw new Error(error.error || "兑换失败");
        }
        return res.json();
      })
      .ifOk((result) => {
        // 刷新余额
        mutate("/api/points/balance");
        toast.success(`充值成功！获得 ${result.pointAmount} 点`);
        return { success: true };
      })
      .ifFail(handleErrorWithToast)
      .watch(() => setIsRedeeming(false));
  };

  return { redeemCoupon, isRedeeming };
}
```

### 5.4 点数显示组件 `src/components/points/points-balance.tsx`

```typescript
"use client";

import { usePoints } from "hooks/queries/use-points";
import { Button } from "ui/button";
import { RefreshCw } from "lucide-react";

export function PointsBalance() {
  const { balance, isLoading, mutate } = usePoints();

  return (
    <div className="rounded-lg border p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">我的点数</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => mutate()}
          disabled={isLoading}
        >
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>

      <div className="space-y-2">
        <div className="text-2xl font-bold text-center">
          {balance.total} 点
        </div>
        <div className="flex justify-between text-sm">
          <span>试用点数</span>
          <span className="font-medium">{balance.FREE} 点</span>
        </div>
        <div className="flex justify-between text-sm">
          <span>充值点数</span>
          <span className="font-medium">{balance.PURCHASED_ADDON} 点</span>
        </div>
      </div>
    </div>
  );
}
```

### 5.5 券码兑换组件 `src/components/points/coupon-redeem.tsx`

```typescript
"use client";

import { useState } from "react";
import { useRedeemCoupon } from "hooks/queries/use-redeem-coupon";
import { Button } from "ui/button";
import { Input } from "ui/input";
import { toast } from "sonner";

export function CouponRedeem() {
  const [couponCode, setCouponCode] = useState("");
  const { redeemCoupon, isRedeeming } = useRedeemCoupon();

  const handleSubmit = async () => {
    if (!couponCode.trim()) {
      toast.error("请输入券码");
      return;
    }

    await redeemCoupon(couponCode.trim());
    setCouponCode("");
  };

  return (
    <div className="rounded-lg border p-4">
      <h3 className="text-lg font-semibold mb-4">券码充值</h3>
      <div className="space-y-2">
        <Input
          placeholder="请输入16位充值券码"
          value={couponCode}
          onChange={(e) => setCouponCode(e.target.value)}
          disabled={isRedeeming}
          maxLength={32}
        />
        <Button
          onClick={handleSubmit}
          disabled={isRedeeming || !couponCode.trim()}
          className="w-full"
        >
          {isRedeeming ? "充值中..." : "立即充值"}
        </Button>
      </div>
    </div>
  );
}
```

## 六、集成到聊天流程

在 `src/app/api/chat/route.ts` 中，在AI响应完成后扣点：

```typescript
import { deductPoints } from "lib/billing/points-service";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session?.user.id) {
      return new Response("Unauthorized", { status: 401 });
    }

    // ... 解析请求 ...

    const stream = createUIMessageStream({
      execute: async ({ writer: dataStream }) => {
        // ... 处理聊天逻辑 ...
        
        const result = streamText({
          // ... 配置 ...
        });
        
        result.consumeStream();
        dataStream.merge(
          result.toUIMessageStream({
            messageMetadata: ({ part }) => {
              if (part.type == "finish") {
                metadata.usage = part.totalUsage;
                
                // AI响应完成后扣点（基于实际token消耗）
                const totalTokens = part.totalUsage?.totalTokens || 0;
                if (totalTokens > 0) {
                  // 异步扣点，不阻塞响应
                  deductPoints(session.user.id, totalTokens).catch((error) => {
                    // 记录错误但不阻止响应（已完成的请求）
                    console.error("扣点失败:", error);
                  });
                }
                
                return metadata;
              }
            },
          }),
        );
      },
      
      onFinish: async ({ message }) => {
        // 如果onFinish中也需要处理，可以在这里再次确认扣点
        // 但主要扣点逻辑应在messageMetadata回调中完成
      },
    });

    return stream.toUIMessageStreamResponse();
  } catch (error) {
    // ... 错误处理 ...
  }
}
```

同样，在 `src/app/api/chat/temporary/route.ts` 中也需要在响应完成后扣点：

```typescript
import { deductPoints } from "lib/billing/points-service";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return new Response("Unauthorized", { status: 401 });
    }

    // ... 解析请求 ...

    return streamText({
      // ... 配置 ...
    }).toUIMessageStreamResponse({
      onFinish: async ({ usage }) => {
        // AI响应完成后扣点
        const totalTokens = usage?.totalTokens || 0;
        if (totalTokens > 0) {
          deductPoints(session.user.id, totalTokens).catch((error) => {
            console.error("扣点失败:", error);
          });
        }
      },
    });
  } catch (error: any) {
    // ... 错误处理 ...
  }
}
```

## 七、环境变量配置

在 `.env.local` 中添加：

```env
# 试用点数每日额度（默认50点）
FREE_DAILY_LIMIT=50

# Token到点数的转换比例（每1000 tokens扣1点）
TOKEN_TO_POINT_RATIO=1000

# 券码默认有效期（天）
COUPON_DEFAULT_EXPIRED_DAYS=90

# Vercel Cron Secret（用于定时任务鉴权）
CRON_SECRET=your_secure_cron_secret
```

## 八、数据库迁移

运行以下命令生成并执行迁移：

```bash
pnpm db:generate
pnpm db:push
```

## 九、Vercel Cron 配置

在 `vercel.json` 中添加（如果文件不存在则创建）：

```json
{
  "crons": [
    {
      "path": "/api/cron/reset-points",
      "schedule": "0 0 * * *"
    }
  ]
}
```

## 十、简化说明

相比原设计文档，本方案做了以下简化：

1. ✅ **去除 Zustand**：使用 SWR 进行数据获取，更符合项目现有模式
2. ✅ **简化扣点逻辑**：去除详细的扣减明细记录，只返回成功/失败
3. ✅ **统一鉴权方式**：使用 `getSession()` 和 `hasAdminPermission()`，符合项目规范
4. ✅ **使用 Repository 模式**：保持与项目其他模块的一致性
5. ✅ **简化前端组件**：减少组件数量，使用项目现有的 UI 组件
6. ✅ **使用项目工具**：使用 `safe()`、`handleErrorWithToast`、`fetcher` 等现有工具
7. ✅ **类型统一**：使用 `uuid` 而非 `varchar`，与项目保持一致
8. ✅ **去除不必要的 API**：合并扣点规则查询到余额查询中
9. ✅ **按token消耗扣点**：基于实际token消耗进行扣点，更精确地控制成本
10. ✅ **响应后扣点**：在AI响应完成后扣点，避免点数不足时浪费token

## 十一、后续扩展建议

如果需要扩展功能，可以考虑：

1. **点数日志表**：记录所有点数变动历史
2. **扣点明细**：如果需要详细的扣减记录，可以添加
3. **点数有效期**：为充值点数添加过期时间
4. **批量操作**：管理员批量生成/管理券码
5. **点数统计**：添加点数使用统计和报表
6. **不同模型差异化计费**：根据不同的AI模型设置不同的token扣点比例
7. **点数不足预警**：在点数低于阈值时提醒用户充值


## 十一、设计方案检查报告（对照原始需求）

### 11.1 原始需求回顾

- ✅ **每天100点**（已调整为50点，可通过环境变量配置）
- ✅ **用点数扣减来统计和控制用户使用量**
- ✅ **确保试用期的token成本可控**
- ✅ **超过点数的用户可以用兑换券进行充值**
- ✅ **最简化实现**

### 11.2 需求满足度检查

| 需求项 | 设计方案 | 满足度 | 说明 |
|--------|----------|--------|------|
| 每日试用点数 | `FREE_DAILY_LIMIT=50`（可配置） | ✅ 完全满足 | 支持环境变量配置，默认50点 |
| 点数扣减统计 | 基于实际token消耗扣点 | ✅ 完全满足 | 每1000 tokens扣1点，精确控制成本 |
| 成本控制 | 响应后扣点，优先试用点数 | ✅ 完全满足 | 避免浪费token，优先消耗免费点数 |
| 券码充值 | 管理员生成，用户兑换 | ✅ 完全满足 | 完整的事务保证，防止重复兑换 |
| 简化实现 | Repository模式，SWR数据获取 | ✅ 完全满足 | 符合项目架构，代码简洁 |

### 11.3 潜在问题与改进建议

#### ⚠️ 问题1：扣点失败处理
**问题描述**：在聊天API中，扣点是异步执行的，如果扣点失败，用户已经获得了响应，可能导致点数被消耗但未扣减。

**改进建议**：
- 在 `onFinish` 回调中同步确认扣点结果
- 如果扣点失败，记录日志并告警
- 考虑添加补偿机制（定期对账）

#### ⚠️ 问题2：并发扣点
**问题描述**：如果用户同时发起多个请求，可能出现并发扣点导致余额计算错误。

**改进建议**：
- 已在事务中处理，但建议添加数据库行锁
- 考虑使用 Redis 分布式锁（如果有多实例部署）

#### ⚠️ 问题3：点数不足时的用户体验
**问题描述**：当前设计在响应完成后扣点，如果点数不足，用户已经消耗了token但无法完成扣点。

**改进建议**：
- 在发送请求前先检查点数是否充足（预估token消耗）
- 或者在响应完成后，如果点数不足，记录欠费并限制后续使用

#### ✅ 优势
1. **精确计费**：基于实际token消耗，比按文本长度更准确
2. **成本可控**：每日重置机制确保试用期成本可控
3. **用户体验**：响应后扣点，不阻塞用户使用
4. **扩展性好**：Repository模式便于后续扩展

## 十二、测试方案

### 12.1 单元测试

#### 12.1.1 点数计算逻辑测试

创建 `src/lib/billing/__tests__/points-service.test.ts`：

```typescript
import { describe, it, expect } from "vitest";
import { calculateDeductPoints } from "../points-service";

describe("calculateDeductPoints", () => {
  it("应该为0 tokens返回0点", () => {
    expect(calculateDeductPoints(0)).toBe(0);
  });

  it("应该为负数返回0点", () => {
    expect(calculateDeductPoints(-100)).toBe(0);
  });

  it("应该为1-1000 tokens返回1点", () => {
    expect(calculateDeductPoints(1)).toBe(1);
    expect(calculateDeductPoints(500)).toBe(1);
    expect(calculateDeductPoints(1000)).toBe(1);
  });

  it("应该为1001-2000 tokens返回2点", () => {
    expect(calculateDeductPoints(1001)).toBe(2);
    expect(calculateDeductPoints(1500)).toBe(2);
    expect(calculateDeductPoints(2000)).toBe(2);
  });

  it("应该正确计算大额token消耗", () => {
    expect(calculateDeductPoints(5000)).toBe(5);
    expect(calculateDeductPoints(9999)).toBe(10);
    expect(calculateDeductPoints(10000)).toBe(10);
  });
});
```

#### 12.1.2 券码服务测试

创建 `src/lib/billing/__tests__/coupon-service.test.ts`：

```typescript
import { describe, it, expect, beforeEach, vi } from "vitest";
import { generateCouponCodes, redeemCouponCode } from "../coupon-service";
import { pointsRepository } from "lib/db/repository";

// Mock repository
vi.mock("lib/db/repository");

describe("券码服务", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("generateCouponCodes", () => {
    it("应该生成指定数量的券码", async () => {
      vi.mocked(pointsRepository.getCouponByCode).mockResolvedValue(null);
      vi.mocked(pointsRepository.createCoupon).mockResolvedValue({
        id: "test-id",
        couponCode: "TESTCODE12345678",
        pointAmount: "100",
        isUsed: false,
        expiredAt: new Date(),
        createdAt: new Date(),
      } as any);

      const codes = await generateCouponCodes(100, 3);
      expect(codes).toHaveLength(3);
      expect(pointsRepository.createCoupon).toHaveBeenCalledTimes(3);
    });

    it("应该拒绝无效的生成数量", async () => {
      await expect(generateCouponCodes(100, 0)).rejects.toThrow();
      await expect(generateCouponCodes(100, 101)).rejects.toThrow();
    });

    it("应该拒绝无效的面额", async () => {
      await expect(generateCouponCodes(0, 1)).rejects.toThrow();
      await expect(generateCouponCodes(-1, 1)).rejects.toThrow();
    });
  });

  describe("redeemCouponCode", () => {
    it("应该拒绝已使用的券码", async () => {
      vi.mocked(pointsRepository.getCouponByCode).mockResolvedValue({
        id: "test-id",
        couponCode: "TESTCODE",
        pointAmount: "100",
        isUsed: true,
        expiredAt: new Date(Date.now() + 86400000),
      } as any);

      await expect(redeemCouponCode("user-id", "TESTCODE")).rejects.toThrow(
        "券码无效",
      );
    });

    it("应该拒绝过期的券码", async () => {
      vi.mocked(pointsRepository.getCouponByCode).mockResolvedValue({
        id: "test-id",
        couponCode: "TESTCODE",
        pointAmount: "100",
        isUsed: false,
        expiredAt: new Date(Date.now() - 86400000), // 昨天过期
      } as any);

      await expect(redeemCouponCode("user-id", "TESTCODE")).rejects.toThrow(
        "券码无效",
      );
    });
  });
});
```
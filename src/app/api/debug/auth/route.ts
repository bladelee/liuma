import { NextResponse } from "next/server";
import { pgDb } from "@/lib/db/pg/db.pg";
import { UserTable, AccountTable, SessionTable } from "@/lib/db/pg/schema.pg";
import { eq } from "drizzle-orm";

export async function GET() {
  try {
    // 查询所有用户和账户
    const users = await pgDb.select().from(UserTable);
    const accounts = await pgDb.select().from(AccountTable);
    const sessions = await pgDb.select().from(SessionTable);

    // 分析数据
    const userAccountMap = new Map();

    // 按用户分组账户
    for (const account of accounts) {
      if (!userAccountMap.has(account.userId)) {
        userAccountMap.set(account.userId, []);
      }
      userAccountMap.get(account.userId)!.push(account);
    }

    const issues = [];

    // 检查每个用户的账户
    for (const user of users) {
      const userAccounts = userAccountMap.get(user.id) || [];

      if (userAccounts.length === 0) {
        issues.push({
          type: "NO_ACCOUNT",
          user: user.email,
          message: `用户 ${user.email} 没有对应的账户记录`,
        });
      }

      for (const account of userAccounts) {
        // 检查邮箱账户的 providerId
        if (account.accountId === user.email) {
          if (account.providerId !== "credential") {
            issues.push({
              type: "WRONG_PROVIDER",
              user: user.email,
              providerId: account.providerId,
              expected: "credential",
              message: `账户 providerId 应该是 'credential'，但实际是 '${account.providerId}'`,
            });
          }
        }
      }
    }

    return NextResponse.json({
      users: users.map((u) => ({
        id: u.id,
        email: u.email,
        name: u.name,
        hasPassword: !!u.password,
      })),
      accounts: accounts.map((a) => ({
        id: a.id,
        userId: a.userId,
        accountId: a.accountId,
        providerId: a.providerId,
        hasPassword: !!a.password,
      })),
      sessions: sessions.map((s) => ({
        id: s.id,
        userId: s.userId,
        expiresAt: s.expiresAt,
        isActive: s.expiresAt > new Date(),
      })),
      issues,
      summary: {
        totalUsers: users.length,
        totalAccounts: accounts.length,
        totalSessions: sessions.length,
        issueCount: issues.length,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "诊断失败",
        message: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

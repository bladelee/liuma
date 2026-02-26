/**
 * 调试认证问题的脚本
 */

import * as schema from "@/lib/db/pg/schema.pg";
import { pgDb } from "@/lib/db/pg/db.pg";

async function debugAuth() {
  try {
    console.log("=== 认证数据库调试 ===\n");

    // 查看所有账户
    const accounts = await pgDb.select().from(schema.AccountTable);
    console.log("账户记录数量:", accounts.length);
    console.table(
      accounts.map((a) => ({
        id: a.id.substring(0, 8) + "...",
        user_id: a.userId.substring(0, 8) + "...",
        account_id: a.accountId,
        provider_id: a.providerId,
        has_password: !!a.password,
      }))
    );

    // 查看所有用户
    const users = await pgDb.select().from(schema.UserTable);
    console.log("\n用户记录数量:", users.length);
    console.table(
      users.map((u) => ({
        id: u.id.substring(0, 8) + "...",
        email: u.email,
        name: u.name,
        has_password: !!u.password,
      }))
    );

    // 查看活跃会话
    const now = new Date();
    const sessions = await pgDb.select().from(schema.SessionTable);
    console.log("\n会话记录数量:", sessions.length);
    console.table(
      sessions.map((s) => ({
        id: s.id.substring(0, 8) + "...",
        user_id: s.userId.substring(0, 8) + "...",
        expires_at: s.expiresAt.toISOString(),
        is_active: s.expiresAt > now,
      }))
    );

    // 分析问题
    console.log("\n=== 可能的问题 ===");
    if (accounts.length === 0) {
      console.log("❌ 没有找到账户记录 - 注册时可能没有创建账户");
    }
    if (users.length === 0) {
      console.log("❌ 没有找到用户记录");
    }
    if (accounts.length > users.length) {
      console.log("⚠️  账户记录多于用户记录 - 可能存在孤立账户");
    }

    // 检查账户结构
    const emailAccounts = accounts.filter(
      (a) => a.providerId === "email" || a.accountId.includes("@")
    );
    console.log("\n邮箱/密码账户:", emailAccounts.length);
    if (emailAccounts.length > 0) {
      console.table(
        emailAccounts.map((a) => ({
          account_id: a.accountId,
          provider_id: a.providerId,
          has_password: !!a.password,
        }))
      );
    }
  } catch (error) {
    console.error("错误:", error);
  } finally {
    process.exit(0);
  }
}

debugAuth();

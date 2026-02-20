import "load-env";
import { pgDb } from "lib/db/pg/db.pg";
import { sql } from "drizzle-orm";
import { readFileSync } from "fs";
import { join } from "path";

/**
 * 标记迁移为已应用（用于修复 db:push 后迁移系统不同步的问题）
 *
 * 使用场景：
 * 1. 先用 db:push 创建了表
 * 2. 迁移系统不知道这些表已经存在
 * 3. 运行此脚本标记迁移为已应用
 *
 * 使用方法：
 * pnpm db:mark-migrations
 */
async function markMigrationsAsApplied() {
  console.log("⏳ Marking migrations as applied...");

  try {
    // 读取迁移日志文件
    const journalPath = join(
      process.cwd(),
      "src/lib/db/migrations/pg/meta/_journal.json",
    );
    const journal = JSON.parse(readFileSync(journalPath, "utf-8"));

    // 检查 __drizzle_migrations 表是否存在
    const checkTable = await pgDb.execute(sql`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = '__drizzle_migrations'
      );
    `);

    const tableExists = (checkTable.rows[0] as any)?.exists;

    if (!tableExists) {
      console.log("Creating __drizzle_migrations table...");
      // Drizzle 的迁移表结构（根据 drizzle-orm 源码）
      await pgDb.execute(sql`
        CREATE TABLE IF NOT EXISTS "__drizzle_migrations" (
          id SERIAL PRIMARY KEY,
          hash text NOT NULL,
          created_at bigint
        );
      `);
    }

    // 获取所有迁移条目
    const allMigrations = journal.entries || [];

    // 只标记最新的两个迁移（0016 和 0017）
    const migrationsToMark = allMigrations.filter(
      (entry: any) =>
        entry.tag === "0016_tranquil_silver_sable" ||
        entry.tag === "0017_previous_phil_sheldon",
    );

    if (migrationsToMark.length === 0) {
      console.log("⚠️  No migrations to mark (0016 or 0017 not found)");
      process.exit(0);
    }

    for (const migration of migrationsToMark) {
      const migrationTag = migration.tag;

      // 检查迁移是否已经记录
      const checkMigration = await pgDb.execute(sql`
        SELECT id FROM "__drizzle_migrations" 
        WHERE hash = ${migrationTag}
      `);

      if (checkMigration.rows.length === 0) {
        // 标记为已应用（使用迁移文件中的时间戳）
        await pgDb.execute(sql`
          INSERT INTO "__drizzle_migrations" (hash, created_at)
          VALUES (${migrationTag}, ${migration.when})
        `);
        console.log(`✅ Marked ${migrationTag} as applied`);
      } else {
        console.log(`⏭️  ${migrationTag} already marked as applied`);
      }
    }

    console.log("✅ All migrations marked as applied");
    console.log("\n💡 You can now run 'pnpm dev' without migration errors");
    process.exit(0);
  } catch (error: any) {
    console.error("❌ Failed to mark migrations:", error);
    console.error("\n💡 Alternative solution:");
    console.error(
      "   1. Drop the tables: DROP TABLE recharge_coupon, user_points;",
    );
    console.error("   2. Run: pnpm db:migrate");
    process.exit(1);
  }
}

markMigrationsAsApplied();

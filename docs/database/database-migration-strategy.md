# Muniu 数据库架构演进方案

## 一、问题分析

### 1.1 当前情况

```
Muniu 项目现有数据库：
  ├── 用户认证相关表
  ├── Muniu 业务表
  └── Migration 管理

需求：
  ├── 添加 OpenClaw 表
  ├── 支持当前统一部署
  └── 为未来拆分成独立 openclaw-app 做准备
```

### 1.2 核心矛盾

| 考虑点 | 合并数据库 | 分离数据库 |
|-------|-----------|-----------|
| **当前开发** | 简单 ✅ | 复杂 ❌ |
| **跨应用查询** | 容易 ✅ | 需要跨库 JOIN ❌ |
| **数据迁移** | 需要拆分 ❌ | 无需迁移 ✅ |
| **部署复杂度** | 低 ✅ | 高 ❌ |
| **数据独立性** | 低 ❌ | 高 ✅ |

---

## 二、推荐方案：Schema 分离 + 物理合并

### 2.1 核心思路

```
阶段 1（当前）：物理合并，逻辑分离
  └── 单个数据库实例
      ├── muniu_users (Muniu 用户表，已有)
      ├── muniu_sessions (会话表，已有)
      ├── muniu_threads (业务表，已有)
      ├── openclaw_hosts (新增，带前缀)
      └── openclaw_* (未来扩展)

      ↓

阶段 2（拆分时）：数据迁移 + 逻辑分离
  ├── muniu_db (Muniu 应用)
  │   ├── muniu_users
  │   ├── muniu_threads
  │   └── ...
  │
  └── openclaw_db (OpenClaw 应用)
      ├── openclaw_hosts (复制 + 迁移)
      ├── openclaw_nodes
      └── ...
```

### 2.2 表命名规范

**关键：使用表前缀明确归属**

```sql
-- Muniu 专属表（已有或新增）
muniu_users              -- 用户表
muniu_sessions           -- 会话表
muniu_threads            -- 聊天会话
muniu_agents            -- Agent
muniu_workflows         -- 工作流

-- OpenClaw 专属表（新增）
openclaw_hosts           -- 主机表
openclaw_nodes           -- 节点表（阶段 2）
openclaw_sensor_data     -- 传感器数据（阶段 2）

-- 认证相关表（共享）
users                   -- 或者叫 shared_users（Better Auth 主表）
accounts                -- OAuth 账号关联
sessions                -- 统一会话表
```

---

## 三、数据库 Migration 策略

### 3.1 目录结构

```
muniu/
├── src/server/db/
│   ├── schema/
│   │   ├── index.ts                 # Schema 入口
│   │   ├── user.schema.ts           # 用户 Schema（已有）
│   │   ├── session.schema.ts        # 会话 Schema（已有）
│   │   ├── muniu.schema.ts          # Muniu 业务表 Schema（已有）
│   │   └── openclaw.schema.ts       # ⭐ OpenClaw Schema（新增）
│   │
│   ├── migrations/                  # ⭐ Migration 文件
│   │   ├── 001_initial_schema.ts    # 初始 Schema（已有）
│   │   ├── 002_add_muniu_tables.ts  # Muniu 表（已有）
│   │   └── 003_add_openclaw_tables.ts  # ⭐ OpenClaw 表（新增）
│   │
│   └── index.ts                     # 数据库连接

├── drizzle/                          # Drizzle Kit 生成
│   ├── 0001_initial.sql
│   ├── 0002_muniu.sql
│   └── 0003_openclaw.sql            # ⭐ 新生成
```

### 3.2 Schema 定义（Drizzle ORM）

```typescript
// src/server/db/schema/openclaw.schema.ts

import { pgTable, uuid, varchar, text, boolean, timestamp, integer } from 'drizzle-orm/pg-core';
import { users } from './user.schema';
import { relations } from 'drizzle-orm';

/**
 * ⭐ OpenClaw Hosts 表
 *
 * 命名规范：
 * - 表名：openclaw_hosts (带前缀，明确归属)
 * - 外键：引用共享的 users 表
 * - 拆分时：可独立迁移到 openclaw_db
 */
export const openclawHosts = pgTable('openclaw_hosts', {
  id: uuid('id').primaryKey().defaultRandom(),

  // ⭐ 关联共享用户表
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),

  // 基本信息
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description'),
  isDefault: boolean('is_default').notNull().default(false),

  // Gateway 连接配置
  gatewayWsUrl: text('gateway_ws_url').notNull(),
  gatewayApiUrl: text('gateway_api_url'),

  // 认证信息（加密存储）
  authToken: text('auth_token'),
  authPassword: text('auth_password'),

  // 状态信息
  status: varchar('status', { length: 20 }).notNull().default('offline'),
  lastConnectedAt: timestamp('last_connected_at'),
  lastError: text('last_error'),

  // 统计信息（为后续扩展预留）
  nodeCount: integer('node_count').notNull().default(0),

  // 时间戳
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// Relations（如果需要）
export const openclawHostsRelations = relations(openclawHosts, ({ one }) => ({
  user: one(users, {
    fields: [openclawHosts.userId],
    references: [users.id],
  }),
}));
```

```typescript
// src/server/db/schema/index.ts

// 导出所有 Schema
export * from './user.schema';
export * from './session.schema';
export * from './muniu.schema';
export * from './openclaw.schema'; // ⭐ 新增
```

### 3.3 Migration 文件

```typescript
// src/server/db/migrations/003_add_openclaw_tables.ts

import { sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/postgres-js/migrator';

/**
 * Migration: 添加 OpenClaw 表
 *
 * 执行：bun run db:migrate
 * 回滚：手动删除表或使用 version control
 */
export const up = sql`
-- ==================== OpenClaw Hosts 表 ====================
CREATE TABLE IF NOT EXISTS openclaw_hosts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  name VARCHAR(100) NOT NULL,
  description TEXT,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,

  gateway_ws_url TEXT NOT NULL,
  gateway_api_url TEXT,

  auth_token TEXT,
  auth_password TEXT,

  status VARCHAR(20) NOT NULL DEFAULT 'offline',
  last_connected_at TIMESTAMP,
  last_error TEXT,

  node_count INTEGER NOT NULL DEFAULT 0,

  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 索引
CREATE INDEX IF NOT EXISTS idx_openclaw_hosts_user_id ON openclaw_hosts(user_id);
CREATE INDEX IF NOT EXISTS idx_openclaw_hosts_status ON openclaw_hosts(status);
CREATE INDEX IF NOT EXISTS idx_openclaw_hosts_is_default ON openclaw_hosts(is_default);

-- 注释
COMMENT ON TABLE openclaw_hosts IS 'OpenClaw Gateway 主机表';
COMMENT ON COLUMN openclaw_hosts.user_id IS '关联的用户 ID（引用共享 users 表）';
COMMENT ON COLUMN openclaw_hosts.gateway_ws_url IS 'Gateway WebSocket 连接地址';
`;

export const down = sql`
-- 回滚 Migration
DROP TABLE IF EXISTS openclaw_hosts;
`;
```

### 3.4 Drizzle 配置

```typescript
// drizzle.config.ts

import type { Config } from 'drizzle-kit';

export default {
  schema: './src/server/db/schema',
  out: './drizzle',
  driver: 'pg',
  dbCredentials: {
    connectionString: process.env.DATABASE_URL,
  },
} satisfies Config;
```

```json
// package.json
{
  "scripts": {
    "db:generate": "drizzle-kit generate",
    "db:migrate": "tsx src/server/db/migrations/migrate.ts",
    "db:push": "drizzle-kit push",
    "db:studio": "drizzle-kit studio"
  }
}
```

---

## 四、为未来拆分做准备

### 4.1 数据访问层抽象

**关键：使用 Repository 模式，方便未来迁移**

```typescript
// src/server/db/repositories/openclaw/host.repository.ts

import { eq, desc } from 'drizzle-orm';
import type { Database } from '../index';
import { openclawHosts } from '../schema/openclaw.schema';

export type OpenClawHost = typeof openclawHosts.$inferSelect;
export type NewOpenClawHost = typeof openclawHosts.$inferInsert;

/**
 * ⭐ OpenClaw Host Repository
 *
 * 设计原则：
 * 1. 封装数据访问逻辑
 * 2. 提供清晰的接口
 * 3. 为未来拆分做准备
 *
 * 未来拆分时：
 * - 只需修改数据库连接
 * - Repository 接口保持不变
 * - Service 层无需改动
 */
export class HostRepository {
  constructor(private db: Database) {}

  /**
   * 获取用户的所有主机
   */
  async findByUserId(userId: string): Promise<OpenClawHost[]> {
    return this.db.query.openclawHosts.findMany({
      where: eq(openclawHosts.userId, userId),
      orderBy: [desc(openclawHosts.isDefault), desc(openclawHosts.createdAt)],
    });
  }

  /**
   * 根据 ID 获取主机
   */
  async findById(id: string): Promise<OpenClawHost | null> {
    const result = await this.db.query.openclawHosts.findFirst({
      where: eq(openclawHosts.id, id),
    });
    return result || null;
  }

  /**
   * 创建主机
   */
  async create(data: NewOpenClawHost): Promise<OpenClawHost> {
    const [host] = await this.db.insert(openclawHosts).values(data).returning();
    return host;
  }

  /**
   * 更新主机
   */
  async update(id: string, data: Partial<NewOpenClawHost>): Promise<OpenClawHost | null> {
    const [host] = await this.db
      .update(openclawHosts)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(openclawHosts.id, id))
      .returning();
    return host || null;
  }

  /**
   * 删除主机
   */
  async delete(id: string): Promise<boolean> {
    const result = await this.db.delete(openclawHosts).where(eq(openclawHosts.id, id));
    return result.rowCount > 0;
  }

  /**
   * 检查用户是否有默认主机
   */
  async hasDefaultHost(userId: string): Promise<boolean> {
    const result = await this.db.query.openclawHosts.findFirst({
      where: eq(openclawHosts.userId, userId),
      columns: { id: true },
    });
    return !!result;
  }
}
```

### 4.2 Service 层使用 Repository

```typescript
// src/server/services/openclaw/host.service.ts

import { db } from '../db';
import { HostRepository } from '../db/repositories/openclaw/host.repository';

export class HostService {
  private repo: HostRepository;

  constructor() {
    this.repo = new HostRepository(db);
  }

  async getHosts(userId: string) {
    return this.repo.findByUserId(userId);
  }

  async createHost(userId: string, data: any) {
    // 业务逻辑
    return this.repo.create({
      userId,
      ...data,
    });
  }

  // ... 其他方法
}
```

### 4.3 数据库连接抽象

```typescript
// src/server/db/index.ts

import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const connectionString = process.env.DATABASE_URL!;

/**
 * ⭐ 数据库连接
 *
 * 未来拆分时：
 * - 可以添加多个数据库连接
 * - Repository 根据配置选择连接
 */
export const db = drizzle(postgres(connectionString), {
  schema: import('./schema'),
});

// ⭐ 为未来拆分预留：多数据库连接
export const dbConnections = {
  muniu: db, // 当前主数据库
  // openclaw: db, // 未来独立的 OpenClaw 数据库
};

/**
 * 根据 Schema 获取数据库连接
 *
 * 未来使用：
 * - 如果表名以 openclaw_ 开头，使用 openclaw 连接
 * - 否则使用 muniu 连接
 */
export function getDBForTable(tableName: string) {
  if (tableName.startsWith('openclaw_')) {
    // return dbConnections.openclaw;
    return dbConnections.muniu; // 当前阶段都用主库
  }
  return dbConnections.muniu;
}
```

---

## 五、未来拆分时的迁移方案

### 5.1 数据导出/导入脚本

```typescript
// scripts/migrate-openclaw-db.ts

import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

/**
 * ⭐ OpenClaw 数据迁移脚本
 *
 * 用途：将 openclaw_* 表从 muniu_db 迁移到独立的 openclaw_db
 *
 * 执行时机：
 * - 当需要拆分成独立的 openclaw-app 时
 * - 执行此脚本进行数据迁移
 */

const SOURCE_DB = process.env.MUNIU_DB_URL!;
const TARGET_DB = process.env.OPENCLAW_DB_URL!;

async function migrateOpenClawData() {
  console.log('开始迁移 OpenClaw 数据...');

  const sourceDb = drizzle(postgres(SOURCE_DB));
  const targetDb = drizzle(postgres(TARGET_DB));

  try {
    // 1. 导出 openclaw_hosts 数据
    console.log('1. 导出 openclaw_hosts...');
    const hosts = await sourceDb.query.openclawHosts.findMany();
    console.log(`   找到 ${hosts.length} 条记录`);

    // 2. 导入到目标数据库
    console.log('2. 导入到 openclaw_db...');
    for (const host of hosts) {
      await targetDb.insert(openclawHosts).values(host).onConflictDoNothing();
    }

    console.log('3. 迁移完成！');
    console.log(`   成功迁移 ${hosts.length} 条 openclaw_hosts 记录`);

  } catch (error) {
    console.error('迁移失败:', error);
    process.exit(1);
  }
}

// 执行迁移
migrateOpenClawData();
```

### 5.2 Migration 清单

```
阶段 1：当前（统一部署）
  ✅ openclaw_hosts 在 muniu_db 中
  ✅ 共享 users 表
  ✅ 简单开发，无跨库查询

阶段 2：准备拆分
  ✅ 确保所有 openclaw_* 表都有前缀
  ✅ 使用 Repository 模式封装数据访问
  ✅ 编写数据迁移脚本
  ✅ 测试迁移流程

阶段 3：执行拆分
  ✅ 创建独立的 openclaw_db
  ✅ 运行迁移脚本
  ✅ 更新 openclaw-app 的数据库连接
  ✅ 验证数据完整性
  ✅ 切换流量

阶段 4：完成拆分
  ✅ muniu_db 和 openclaw_db 独立运行
  ✅ 用户数据通过认证服务同步（如果需要）
```

---

## 六、表前缀命名规范

### 6.1 完整的表命名规则

```
{app}_{entity}

示例：
  muniu_users          - Muniu 用户表（如果独立）
  muniu_sessions       - Muniu 会话表（如果独立）
  muniu_threads        - Muniu 聊天会话

  openclaw_hosts       - OpenClaw 主机表
  openclaw_nodes       - OpenClaw 节点表（未来）
  openclaw_sensor_data - OpenClaw 传感器数据（未来）

  shared_users         - 共享用户表（推荐）
  shared_sessions      - 共享会话表（推荐）
  shared_accounts      - 共享 OAuth 账号表（推荐）
```

### 6.2 外键处理

```sql
-- 方案 1：引用共享表（推荐）
CREATE TABLE openclaw_hosts (
  user_id UUID REFERENCES shared_users(id)
  -- 直接引用共享用户表
);

-- 方案 2：应用层关联（拆分时使用）
CREATE TABLE openclaw_hosts (
  user_id UUID,
  user_email VARCHAR(255),  -- 冗余字段，方便查询
  -- 拆分后通过认证服务同步
);
```

---

## 七、具体实施步骤

### 7.1 阶段 1：当前开发（统一部署）

```bash
# 1. 创建 OpenClaw Schema
touch src/server/db/schema/openclaw.schema.ts

# 2. 创建 Migration
touch src/server/db/migrations/003_add_openclaw_tables.ts

# 3. 生成 Migration SQL
bun run db:generate

# 4. 执行 Migration
bun run db:migrate

# 5. 验证表创建
bun run db:studio
```

### 7.2 阶段 2：Repository 抽象（准备拆分）

```bash
# 1. 创建 Repository 目录
mkdir -p src/server/db/repositories/openclaw

# 2. 创建 Repository
touch src/server/db/repositories/openclaw/host.repository.ts

# 3. 更新 Service 层使用 Repository
# 修改 src/server/services/openclaw/host.service.ts
```

### 7.3 阶段 3：数据迁移（拆分时）

```bash
# 1. 创建迁移脚本
touch scripts/migrate-openclaw-db.ts

# 2. 配置目标数据库
# 添加 OPENCLAW_DB_URL 到 .env

# 3. 执行迁移
bun run migrate:openclaw

# 4. 验证数据
# 连接到 openclaw_db 检查数据
```

---

## 八、推荐方案总结

### 8.1 当前阶段（统一部署）

| 项目 | 方案 | 原因 |
|------|------|------|
| **数据库实例** | 单个数据库 | 简化部署 |
| **表命名** | 使用前缀 `openclaw_*` | 明确归属，便于拆分 |
| **Migration** | 独立文件 `003_openclaw.ts` | 清晰的版本控制 |
| **数据访问** | Repository 模式 | 封装逻辑，便于迁移 |
| **外键** | 引用共享 `users` 表 | 简化关联查询 |

### 8.2 拆分阶段（独立部署）

| 项目 | 方案 | 原因 |
|------|------|------|
| **数据库实例** | 两个独立数据库 | 数据隔离 |
| **数据迁移** | 一次性迁移脚本 | 停机迁移 |
| **数据同步** | 无需同步 | 用户数据在认证服务 |
| **应用连接** | 修改数据库连接 | Repository 接口不变 |

### 8.3 关键代码示例

**Repository（便于迁移）:**
```typescript
// 当前：连接 muniu_db
this.db = drizzle(postgres(DATABASE_URL));

// 拆分后：连接 openclaw_db
this.db = drizzle(postgres(OPENCLAW_DB_URL));

// Repository 接口不变，Service 层无需修改
```

**数据迁移脚本（一次性）:**
```typescript
// 1. 从 muniu_db 导出 openclaw_hosts
const hosts = await sourceDb.query.openclawHosts.findMany();

// 2. 导入到 openclaw_db
await targetDb.insert(openclawHosts).values(hosts);

// 3. 验证数据
const count = await targetDb.query.openclawHosts.findMany();
console.log(`迁移完成：${count.length} 条记录`);
```

---

## 九、决策建议

### 9.1 推荐：表前缀 + Repository 模式

```
✅ 使用 openclaw_* 表前缀
✅ 使用 Repository 封装数据访问
✅ 独立的 Migration 文件
✅ 为未来拆分预留接口

理由：
1. 当前开发简单（单数据库）
2. 拆分时数据迁移清晰（按前缀筛选）
3. Repository 模式降低迁移成本
4. 数据独立性便于维护
```

### 9.2 开发优先级

**Phase 1: 当前开发（统一部署）**
- [ ] 创建 `openclaw.schema.ts`
- [ ] 创建 Migration 文件
- [ ] 执行 Migration
- [ ] 创建 Repository
- [ ] 实现 Service 层

**Phase 2: 准备拆分（Repository 抽象）**
- [ ] 完成所有 Repository
- [ ] 编写数据迁移脚本
- [ ] 测试迁移流程

**Phase 3: 执行拆分（独立部署）**
- [ ] 创建 openclaw_db
- [ ] 运行迁移脚本
- [ ] 更新 openclaw-app 配置
- [ ] 验证数据完整性

这个方案既满足当前的开发效率，又为未来的拆分预留了清晰的路径！

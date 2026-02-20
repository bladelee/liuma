# 数据库迁移命令说明

## 命令对比

### `pnpm db:push` vs `pnpm db:migrate`

| 特性 | `pnpm db:push` | `pnpm db:migrate` |
|------|----------------|-------------------|
| **命令** | `drizzle-kit push` | `tsx scripts/db-migrate.ts` |
| **工作原理** | 直接将 schema 同步到数据库 | 执行已生成的迁移文件 |
| **迁移文件** | ❌ 不使用迁移文件 | ✅ 使用迁移文件 |
| **版本控制** | ❌ 无版本记录 | ✅ 有迁移历史记录 |
| **适用场景** | 开发环境快速迭代 | 生产环境、团队协作 |
| **安全性** | ⚠️ 直接修改数据库 | ✅ 可追踪、可回滚 |
| **速度** | ⚡ 快速 | 🐢 相对较慢 |

---

## 详细说明

### 1. `pnpm db:push` (drizzle-kit push)

**工作原理：**
- 读取 `src/lib/db/pg/schema.pg.ts` 中的 schema 定义
- **直接**将 schema 与数据库当前状态对比
- **直接**修改数据库结构，使其与 schema 一致
- **不生成**迁移文件
- **不记录**迁移历史

**使用场景：**
- ✅ 开发环境快速迭代
- ✅ 本地开发测试
- ✅ 个人项目
- ❌ 不适合生产环境
- ❌ 不适合团队协作（无法追踪变更）

**示例：**
```bash
# 修改 schema.pg.ts 后，直接推送到数据库
pnpm db:push
```

**优点：**
- 快速便捷
- 无需生成迁移文件
- 适合快速原型开发

**缺点：**
- 无法追踪数据库变更历史
- 无法回滚
- 团队协作时容易产生冲突
- 生产环境不安全

---

### 2. `pnpm db:migrate` (运行迁移文件)

**工作原理：**
1. 读取 `src/lib/db/migrations/pg/` 目录下的迁移文件
2. 检查数据库中的迁移历史表（`__drizzle_migrations`）
3. 执行**未应用**的迁移文件
4. 记录迁移历史

**使用场景：**
- ✅ 生产环境部署
- ✅ 团队协作开发
- ✅ 需要版本控制的场景
- ✅ CI/CD 流程
- ✅ 需要回滚的场景

**工作流程：**
```bash
# 1. 修改 schema.pg.ts
# 2. 生成迁移文件
pnpm db:generate

# 3. 执行迁移
pnpm db:migrate
```

**优点：**
- ✅ 有完整的迁移历史记录
- ✅ 可以追踪每次数据库变更
- ✅ 支持回滚（需要手动编写回滚脚本）
- ✅ 团队协作友好
- ✅ 生产环境安全

**缺点：**
- 需要先生成迁移文件
- 流程相对复杂
- 执行速度相对较慢

---

## 推荐工作流程

### 开发环境（本地开发）

```bash
# 快速迭代时使用 push
pnpm db:push
```

### 生产环境 / 团队协作

```bash
# 1. 修改 schema
# 编辑 src/lib/db/pg/schema.pg.ts

# 2. 生成迁移文件
pnpm db:generate
# 会在 src/lib/db/migrations/pg/ 生成新的迁移文件
# 例如: 0017_previous_phil_sheldon.sql

# 3. 检查迁移文件（可选）
# 查看生成的 SQL 是否正确

# 4. 执行迁移
pnpm db:migrate
```

---

## 迁移文件说明

### 迁移文件位置
```
src/lib/db/migrations/pg/
├── 0000_past_nebula.sql
├── 0001_xxx.sql
├── ...
├── 0016_tranquil_silver_sable.sql
├── 0017_previous_phil_sheldon.sql  ← 新生成的迁移文件
└── meta/
    ├── _journal.json              ← 迁移历史记录
    └── 0017_snapshot.json
```

### 迁移文件内容示例
```sql
-- 0017_previous_phil_sheldon.sql
ALTER TABLE "user_points" ADD COLUMN "total_deducted" text DEFAULT '0' NOT NULL;
```

### 迁移历史记录
`meta/_journal.json` 记录了所有迁移文件的元数据，包括：
- 迁移文件名称
- 版本号
- 时间戳
- 依赖关系

---

## 常见问题

### Q1: 我应该使用哪个命令？

**开发环境：**
- 快速测试：使用 `db:push`
- 准备提交代码：使用 `db:generate` + `db:migrate`

**生产环境：**
- **必须**使用 `db:migrate`

### Q2: 我已经用了 `db:push`，还能用 `db:migrate` 吗？

可以，但需要注意：
1. 先用 `db:generate` 生成迁移文件
2. 检查迁移文件是否为空（如果数据库已经是最新状态）
3. 如果迁移文件为空，说明数据库已经是最新状态
4. 如果迁移文件有内容，执行 `db:migrate`

### Q3: 迁移文件可以手动编辑吗？

**可以**，但不推荐。建议：
1. 修改 schema.pg.ts
2. 重新生成迁移文件
3. 如果必须手动编辑，确保 SQL 语法正确

### Q4: 如何回滚迁移？

Drizzle ORM 不提供自动回滚功能，需要：
1. 手动编写回滚 SQL
2. 或者恢复到之前的数据库备份
3. 或者手动执行反向操作

### Q5: 迁移失败怎么办？

如果迁移失败：
1. 检查错误信息
2. 修复问题（可能是 SQL 语法错误、约束冲突等）
3. 重新执行迁移
4. 如果数据库状态不一致，可能需要手动修复

---

## 当前项目的使用

### 自动迁移（Vercel 部署）

在 `scripts/postinstall.ts` 中，Vercel 环境会自动执行：
```typescript
if (IS_VERCEL_ENV) {
  await runCommand("pnpm db:migrate", "Database migration");
}
```

### 本地开发

建议使用：
```bash
# 快速开发
pnpm db:push

# 准备提交前
pnpm db:generate
pnpm db:migrate
```

---

## 总结

| 场景 | 推荐命令 |
|------|---------|
| 本地快速开发 | `pnpm db:push` |
| 准备提交代码 | `pnpm db:generate` + `pnpm db:migrate` |
| 生产环境部署 | `pnpm db:migrate` |
| CI/CD 流程 | `pnpm db:migrate` |

**最佳实践：**
1. 开发时使用 `db:push` 快速迭代
2. 提交代码前使用 `db:generate` 生成迁移文件
3. 生产环境始终使用 `db:migrate`

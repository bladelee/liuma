# Muniu & OpenClaw 移动端架构设计文档指南

## 文档概览

本文档汇总了 **2025-02-03** 期间生成的所有架构设计文档，为开发团队提供清晰的使用指南。

---

## 一、文档导航

### 1.1 快速查找指南

| 需求场景 | 推荐文档 | 文档路径 |
|---------|---------|---------|
| **了解整体架构** | 数据库迁移策略 | `database-migration-strategy.md` |
| **开始编码** | 简化代码结构 | `simplified-code-structure.md` |
| **参考示例代码** | Muniu 项目架构 | `muniu-project-architecture.md` |
| **理解认证系统** | 共享认证设计 | `openclaw-shared-auth-with-muniu.md` |
| **未来架构规划** | 分离部署架构 | `multi-deployment-architecture.md` |
| **演进路线图** | 阶段性代码结构 | `phase-based-code-structure.md` |

---

## 二、核心文档详解

### 2.1 数据库迁移策略 ⭐ 重要

**文档：** `database-migration-strategy.md`

**使用场景：**
- 🔴 **当前必读**：在开始任何数据库相关工作之前
- 🔴 解决数据库设计问题：表是否合并？Migration 如何处理？
- 🔴 为未来拆分做准备：如何设计便于后续迁移？

**核心内容：**

#### 推荐方案：表前缀 + Repository 模式

```
阶段 1（当前）：物理合并，逻辑分离
└── 单个数据库实例
    ├── muniu_* 表（Muniu 业务）
    ├── openclaw_* 表（OpenClaw 业务）
    └── shared_* 表（共享认证）

阶段 2（未来）：数据拆分
├── muniu_db（Muniu 应用）
└── openclaw_db（OpenClaw 应用）
```

#### 表命名规范
```sql
-- 表前缀明确归属
muniu_users              -- Muniu 用户表（如果独立）
openclaw_hosts           -- OpenClaw 主机表 ⭐
shared_users             -- 共享用户表（推荐）
```

#### Repository 模式（便于迁移）
```typescript
// src/server/db/repositories/openclaw/host.repository.ts
export class HostRepository {
  constructor(private db: Database) {}

  async findByUserId(userId: string) {
    return this.db.query.openclawHosts.findMany({...});
  }
}

// 拆分时：只需修改 db 连接，接口不变
```

**关键决策：**
- ✅ 使用表前缀 `openclaw_*`
- ✅ Repository 模式封装数据访问
- ✅ 独立的 Migration 文件
- ✅ 为未来拆分预留接口

**Action Items：**
```bash
# 1. 创建 Schema
touch src/server/db/schema/openclaw.schema.ts

# 2. 创建 Migration
touch src/server/db/migrations/003_add_openclaw_tables.ts

# 3. 创建 Repository
mkdir -p src/server/db/repositories/openclaw
touch src/server/db/repositories/openclaw/host.repository.ts
```

---

### 2.2 Muniu 项目移动端架构 ⭐ 开发指南

**文档：** `muniu-project-architecture.md`

**使用场景：**
- 🔴 **开发必读**：了解 Muniu 项目的完整代码结构
- 🔴 从 LobeChat 借鉴：微信登录、路由变体、PWA 配置
- 🔴 实现移动端页面：Muniu H5、OpenClaw H5

**核心内容：**

#### 项目结构
```
muniu/
├── src/
│   ├── app/
│   │   ├── (desktop)/       # PC 端
│   │   ├── (mobile)/        # Muniu H5 ⭐
│   │   ├── (openclaw)/      # OpenClaw H5 ⭐
│   │   └── api/
│   │
│   ├── lib/
│   │   └── auth/            # 从 LobeChat 借鉴
│   │       ├── config.ts
│   │       └── providers/
│   │           └── wechat.ts  # ⭐ 微信登录
│   │
│   ├── components/
│   │   ├── mobile/          # 移动端组件
│   │   └── openclaw/        # OpenClaw 组件
│   │
│   ├── server/
│   │   ├── db/              # 数据库
│   │   └── services/        # 业务服务
│   │
│   └── store/              # Zustand
```

#### 从 LobeChat 借鉴的关键代码

| 借鉴内容 | 来源 | 用途 |
|---------|------|------|
| **Better Auth 配置** | `src/libs/better-auth/define-config.ts` | 认证系统 |
| **微信登录** | `src/libs/better-auth/sso/providers/wechat.ts` | OAuth 登录 |
| **路由变体系统** | `src/app/[variants]/` 架构 | mobile/desktop 区分 |
| **PWA 配置** | `next.config.js` + manifest | 移动端支持 |

#### 路由组织
```
/mobile               → Muniu H5 首页
/mobile/chat          → Muniu H5 聊天
/openclaw             → OpenClaw H5 首页
/openclaw/hosts        → 主机列表
```

**Action Items：**
```bash
# 1. 从 LobeChat 复制微信登录配置
cp <lobechat>/src/libs/better-auth/sso/providers/wechat.ts \
   muniu/src/lib/auth/providers/

# 2. 创建路由组
mkdir -p src/app/\(mobile\)
mkdir -p src/app/\(openclaw\)

# 3. 配置 PWA
# 参考 manifest.json 示例
```

---

### 2.3 简化的代码结构 ⭐ 快速开始

**文档：** `simplified-code-structure.md`

**使用场景：**
- 🟡 **快速了解**：想快速了解整体架构
- 🟡 简化版设计：只关注核心内容，跳过细节

**核心内容：**

#### 架构简化
```
原设计: 8+ 张表
简化后: 只需 1 张表 (openclaw_hosts) ⭐
减少: 87%

原设计: 20+ API 路由
简化后: 8 个 API 路由
减少: 60%
```

#### 数据库（最小化）
```sql
-- 只需一张表
CREATE TABLE openclaw_hosts (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  name VARCHAR(100) NOT NULL,
  gateway_ws_url TEXT NOT NULL,
  status VARCHAR(20) DEFAULT 'offline',
  is_default BOOLEAN DEFAULT FALSE,
  ...
);
```

#### Gateway URL 配置
```typescript
// 方式 1: 用户注册时自动生成
const defaultUrl = `wss://${userId.substring(0, 8)}.gateway.example.com/ws`;

// 方式 2: 用户自定义
await createHost(userId, {
  gatewayWsUrl: "wss://custom-gateway.example.com/ws"
});
```

**开发时间：**
```
原设计: 3-4 周
简化后: 1.5-2 周
减少: 50% ⭐
```

---

### 2.4 共享认证系统设计

**文档：** `openclaw-shared-auth-with-muniu.md`

**使用场景：**
- 🟢 理解认证架构设计
- 🟢 了解单点登录（SSO）实现

**核心内容：**

#### 统一认证架构
```
┌─────────────────────────────────┐
│    统一认证层 (Better Auth)      │
│                                 │
│  一个用户账号                     │
│    ├── Muniu 数据和权限          │
│    └── OpenClaw 数据和权限       │
└─────────────────────────────────┘
```

#### API 路由组织
```
/api/auth/*          # 认证 API（共享）
/api/muniu/*         # Muniu 专属
/api/openclaw/*       # OpenClaw 专属
```

**优势：**
- 统一账号，全应用通用
- 单点登录，一次登录全局有效
- 开发效率高（认证系统只开发一次）
- 数据完全隔离

---

### 2.5 分离部署架构

**文档：** `multi-deployment-architecture.md`

**使用场景：**
- 🟢 未来架构规划参考
- 🟢 了解生产环境部署方案

**核心内容：**

#### 三服务部署架构
```
shared-auth-server    # 认证服务
    ├── /api/auth/*
    └── users, sessions, accounts

muniu-app             # Muniu 业务服务
    ├── /api/muniu/*
    └── muniu_threads, muniu_agents

openclaw-app          # OpenClaw 业务服务
    ├── /api/openclaw/*
    └── openclaw_hosts, openclaw_nodes
```

#### 数据库物理分离
```
auth_db               # 认证数据库
  ├── users
  ├── sessions
  └── accounts

muniu_db              # Muniu 业务数据库
  └── muniu_threads

openclaw_db           # OpenClaw 业务数据库
  └── openclaw_hosts
```

**何时使用：**
- 需要独立扩展时
- 多团队协作时
- 生产环境部署时

---

### 2.6 阶段性代码结构规划

**文档：** `phase-based-code-structure.md`

**使用场景：**
- 🟢 了解演进路线图
- 🟢 项目管理参考

**核心内容：**

#### 两阶段开发策略

**阶段 1：统一开发（2-3 周）**
```
在 muniu 项目中开发:
  ├── Muniu H5 移动端
  ├── OpenClaw H5 移动端
  └── 共享认证 (Better Auth + WeChat OAuth)

部署:
  ├── muniu.example.com  → Muniu H5
  └── openclaw.example.com → OpenClaw H5
```

**阶段 2：架构拆分（2-3 周）**
```
拆分为 3 个独立部署:
  ├── shared-auth-server  (认证服务)
  ├── muniu-app           (Muniu 业务服务)
  ├── openclaw-app        (OpenClaw 业务服务)
  └── muniu-openclaw-app   (集成应用)
```

#### 关键设计决策
| 决策点 | 方案 | 原因 |
|--------|------|------|
| 代码组织 | 路由组 `(mobile)` `(openclaw)` | 物理隔离，逻辑清晰 |
| 认证共享 | Better Auth + 跨域 Cookie | 统一认证，单点登录 |
| 数据库 | 单数据库，表前缀隔离 | 阶段 1 简化部署 |
| API 路由 | 前缀分离 | 清晰的 API 边界 |

---

### 2.7 其他参考文档

#### 阶段演进分析（已废弃）
**文档：** `phase-based-code-structure.md`

**状态：** ⚠️ 已被 `muniu-project-architecture.md` 取代

**原因：** 最初基于误解 LobeChat 为 muniu 的子项目，已纠正。

#### LobeChat 技术栈分析（已废弃）
**文档：** `lobecode-based-code-structure.md`

**状态：** ⚠️ 已被 `muniu-project-architecture.md` 取代

**原因：** 最初基于错误理解，现已纠正为以 muniu 为主目录。

---

## 三、使用指南

### 3.1 开始开发之前

**Step 1: 阅读核心文档（按顺序）**
```
1. database-migration-strategy.md     (理解数据库设计)
2. muniu-project-architecture.md      (了解项目结构)
3. simplified-code-structure.md      (快速了解全局)
```

**Step 2: 准备开发环境**
```bash
# 参考 muniu-project-architecture.md
# 设置路由组、认证配置、PWA
```

**Step 3: 开始编码**
```bash
# 按照 database-migration-strategy.md
# 创建 Schema、Migration、Repository
```

### 3.2 编码过程中

**创建数据库表：**
```bash
# 参考：database-migration-strategy.md
touch src/server/db/schema/openclaw.schema.ts
touch src/server/db/migrations/003_add_openclaw_tables.ts
```

**实现微信登录：**
```bash
# 参考：muniu-project-architecture.md
# 从 LobeChat 复制配置
cp <lobechat>/src/libs/better-auth/sso/providers/wechat.ts \
   muniu/src/lib/auth/providers/
```

**实现 API 路由：**
```bash
# 参考：simplified-code-structure.md
# 实现基础的 8 个 API
```

### 3.3 架构演进参考

**考虑拆分服务时：**
```
阅读：multi-deployment-architecture.md
了解：三服务部署架构
评估：拆分的成本和收益
```

**添加新功能时：**
```
阅读：phase-based-code-structure.md
了解：两阶段开发策略
规划：当前阶段 vs 未来阶段
```

---

## 四、快速参考

### 4.1 文档速查表

| 任务 | 参考文档 | 关键章节 |
|------|---------|---------|
| **数据库设计** | database-migration-strategy.md | 表前缀 + Repository 模式 |
| **项目结构** | muniu-project-architecture.md | 完整目录结构 |
| **微信登录** | muniu-project-architecture.md | 从 LobeChat 借鉴部分 |
| **API 示例** | simplified-code-structure.md | 完整代码示例 |
| **部署架构** | multi-deployment-architecture.md | 三服务架构 |
| **开发计划** | phase-based-code-structure.md | 两阶段时间表 |

### 4.2 核心代码片段索引

| 代码类型 | 文档位置 | 说明 |
|---------|---------|------|
| **数据库 Schema** | database-migration-strategy.md § 3.2 | openclaw.schema.ts |
| **Repository** | database-migration-strategy.md § 4.1 | host.repository.ts |
| **Better Auth** | muniu-project-architecture.md § 3.1 | config.ts |
| **微信登录** | muniu-project-architecture.md § 3.2 | wechat.ts |
| **API 路由** | simplified-code-structure.md § 5.1 | hosts/route.ts |
| **Zustand Store** | simplified-code-structure.md § 6.1 | hostStore.ts |
| **React Hooks** | simplified-code-structure.md § 6.2 | useHosts.ts |

---

## 五、总结

### 5.1 设计演进过程

```
第 1 版：共享认证设计
  └─ openclaw-shared-auth-with-muniu.md

第 2 版：分离部署架构
  └─ multi-deployment-architecture.md

第 3 版：阶段性代码结构（误解后）
  └─ phase-based-code-structure.md (已废弃)

第 4 版：简化代码结构
  └─ simplified-code-structure.md

第 5 版：基于 LobeChat（误解）
  └─ lobecode-based-code-structure.md (已废弃)

第 6 版：Muniu 项目架构（纠正）
  └─ muniu-project-architecture.md ✅

第 7 版：数据库迁移策略
  └─ database-migration-strategy.md ✅
```

### 5.2 最终推荐方案

**当前开发（阶段 1）：**
```
muniu/ (主目录)
  ├── 单数据库实例
  ├── 表前缀：openclaw_*
  ├── Repository 模式
  ├── 从 LobeChat 借鉴：微信登录、PWA、路由变体
  └── 实现：Muniu H5 + OpenClaw H5
```

**未来演进（阶段 2）：**
```
拆分为 3 个独立服务:
  ├── shared-auth-server
  ├── muniu-app
  └── openclaw-app
```

### 5.3 文档维护说明

**核心文档（持续更新）：**
- ✅ `database-migration-strategy.md`
- ✅ `muniu-project-architecture.md`
- ✅ `simplified-code-structure.md`

**参考文档（已稳定）：**
- 📚 `openclaw-shared-auth-with-muniu.md`
- 📚 `multi-deployment-architecture.md`

**废弃文档（仅历史参考）：**
- ⚠️ `phase-based-code-structure.md`
- ⚠️ `lobecode-based-code-structure.md`

---

## 六、联系与反馈

如有疑问或需要补充设计，请查阅对应文档或提出具体需求。

**最后更新：** 2025-02-03
**文档版本：** v1.0
**维护者：** Claude Sonnet 4.5

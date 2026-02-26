# 两阶段开发路线图与代码结构规划

## 一、开发策略概述

### 阶段划分

```
┌─────────────────────────────────────────────────────────────────┐
│                     阶段 1: 统一开发（当前阶段）                   │
├─────────────────────────────────────────────────────────────────┤
│  目标: 快速验证功能，共享认证和基础设施                           │
│                                                                 │
│  在 muniu 项目中开发:                                            │
│  ├── Muniu H5 移动端 (路由前缀: /m)                             │
│  ├── OpenClaw H5 移动端 (路由前缀: /o)                          │
│  └── 共享认证 (Better Auth + WeChat OAuth)                      │
│                                                                 │
│  部署:                                                           │
│  ├── muniu.example.com  → Muniu H5                             │
│  └── openclaw.example.com → OpenClaw H5 (同一代码, 不同域名)    │
│                                                                 │
│  时间: 2-3 周                                                   │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                     阶段 2: 架构拆分（后续阶段）                   │
├─────────────────────────────────────────────────────────────────┤
│  目标: 开发集成应用，拆分为独立服务                               │
│                                                                 │
│  拆分为 3 个独立部署:                                            │
│  ├── shared-auth-server  (认证服务)                             │
│  ├── muniu-app           (Muniu 业务服务)                       │
│  └── openclaw-app        (OpenClaw 业务服务)                    │
│                                                                 │
│  新增应用:                                                       │
│  └── Muniu+OpenClaw H5 (集成版)                                 │
│                                                                 │
│  时间: 2-3 周                                                   │
└─────────────────────────────────────────────────────────────────┘
```

### 核心设计原则

1. **阶段 1**：快速开发，代码复用，统一部署
2. **阶段 2**：平滑拆分，最小化重构，保持 API 兼容

---

## 二、阶段 1 代码结构（统一开发）

### 2.1 完整目录结构

```
lobehub/
├── muniu/                                          # 主项目
│   ├── src/
│   │   ├── app/                                    # Next.js App Router
│   │   │   │
│   │   │   ├── (muniu)/                           # Muniu H5 (路由: /m/*)
│   │   │   │   ├── layout.tsx                     # Muniu 布局
│   │   │   │   ├── page.tsx                       # 首页: /m
│   │   │   │   ├── threads/                       # 聊天会话: /m/threads
│   │   │   │   │   ├── page.tsx
│   │   │   │   │   └── [id]/
│   │   │   │   │       └── page.tsx
│   │   │   │   ├── agents/                        # Agent 管理: /m/agents
│   │   │   │   │   └── page.tsx
│   │   │   │   └── workflows/                     # 工作流: /m/workflows
│   │   │   │       └── page.tsx
│   │   │   │
│   │   │   ├── (openclaw)/                       # OpenClaw H5 (路由: /o/*)
│   │   │   │   ├── layout.tsx                     # OpenClaw 布局
│   │   │   │   ├── page.tsx                       # 首页: /o
│   │   │   │   ├── hosts/                         # 主机管理: /o/hosts
│   │   │   │   │   ├── page.tsx                   # 主机列表
│   │   │   │   │   └── [id]/
│   │   │   │   │       ├── page.tsx               # 主机详情
│   │   │   │   │       └── nodes/
│   │   │   │   │           └── page.tsx           # 节点列表
│   │   │   │   └── sensors/                       # 传感器数据: /o/sensors
│   │   │   │       └── page.tsx
│   │   │   │
│   │   │   ├── api/                               # API 路由
│   │   │   │   │
│   │   │   │   ├── auth/                          # Better Auth (共享)
│   │   │   │   │   ├── [...]/auth.ts              # Better Auth handler
│   │   │   │   │   └── signin/
│   │   │   │   │       ├── wechat/
│   │   │   │   │       │   └── route.ts           # 微信登录
│   │   │   │   │       ├── google/
│   │   │   │   │       │   └── route.ts
│   │   │   │   │       └── github/
│   │   │   │   │           └── route.ts
│   │   │   │   │
│   │   │   │   ├── muniu/                         # Muniu 业务 API
│   │   │   │   │   ├── threads/
│   │   │   │   │   │   └── route.ts               # GET/POST threads
│   │   │   │   │   ├── agents/
│   │   │   │   │   │   └── route.ts               # GET/POST agents
│   │   │   │   │   ├── workflows/
│   │   │   │   │   │   └── route.ts               # GET/POST workflows
│   │   │   │   │   └── user/
│   │   │   │   │       └── settings/
│   │   │   │   │           └── route.ts           # GET/PUT settings
│   │   │   │   │
│   │   │   │   └── openclaw/                      # OpenClaw 业务 API
│   │   │   │       ├── user/
│   │   │   │       │   ├── settings/
│   │   │   │       │   │   └── route.ts           # GET/PUT settings
│   │   │   │       │   └── hosts/
│   │   │   │       │       ├── route.ts           # GET/POST hosts
│   │   │   │       │       └── [id]/
│   │   │   │       │           ├── route.ts       # GET/PUT/DELETE host
│   │   │   │       │           ├── nodes/
│   │   │   │       │           │   ├── route.ts   # GET/POST nodes
│   │   │   │       │           │   └── [nodeId]/
│   │   │   │       │           │       └── route.ts # GET/PUT/DELETE node
│   │   │   │       │           └── connect/
│   │   │   │       │               └── route.ts   # POST 连接 WebSocket
│   │   │   │       └── gateway/
│   │   │   │           └── proxy/
│   │   │   │               └── route.ts          # POST 代理 Gateway 请求
│   │   │   │
│   │   │   └── layout.tsx                         # 根布局
│   │   │
│   │   ├── components/                            # 组件
│   │   │   ├── muniu/                            # Muniu 专属组件
│   │   │   │   ├── ThreadList.tsx
│   │   │   │   ├── ThreadCard.tsx
│   │   │   │   ├── AgentList.tsx
│   │   │   │   └── WorkflowEditor.tsx
│   │   │   │
│   │   │   ├── openclaw/                         # OpenClaw 专属组件
│   │   │   │   ├── HostList.tsx
│   │   │   │   ├── HostCard.tsx
│   │   │   │   ├── NodeList.tsx
│   │   │   │   ├── NodeCard.tsx
│   │   │   │   ├── SensorChart.tsx
│   │   │   │   └── GatewayStatus.tsx
│   │   │   │
│   │   │   └── shared/                           # 共享组件
│   │   │       ├── AuthProvider.tsx              # 认证提供者
│   │   │       ├── LoginModal.tsx                # 登录弹窗
│   │   │       ├── Header.tsx                    # 通用头部
│   │   │       ├── Loading.tsx                   # 加载状态
│   │   │       └── ErrorBoundary.tsx             # 错误边界
│   │   │
│   │   ├── services/                             # 服务层
│   │   │   ├── auth/                            # 认证服务 (共享)
│   │   │   │   ├── client.ts                    # Better Auth 客户端
│   │   │   │   └── config.ts                    # 认证配置
│   │   │   │
│   │   │   ├── muniu/                           # Muniu 服务
│   │   │   │   ├── threads.ts                   # Thread API
│   │   │   │   ├── agents.ts                    # Agent API
│   │   │   │   └── workflows.ts                 # Workflow API
│   │   │   │
│   │   │   └── openclaw/                        # OpenClaw 服务
│   │   │       ├── hosts.ts                     # Host API
│   │   │       ├── nodes.ts                     # Node API
│   │   │       ├── gateway.ts                   # Gateway WebSocket
│   │   │       └── types.ts                     # 类型定义
│   │   │
│   │   ├── stores/                              # Zustand 状态管理
│   │   │   ├── muniu/                           # Muniu stores
│   │   │   │   ├── threadStore.ts
│   │   │   │   ├── agentStore.ts
│   │   │   │   └── workflowStore.ts
│   │   │   │
│   │   │   └── openclaw/                        # OpenClaw stores
│   │   │       ├── hostStore.ts
│   │   │       ├── nodeStore.ts
│   │   │       └── gatewayStore.ts
│   │   │
│   │   ├── server/                              # 服务端代码
│   │   │   ├── auth/                            # 认证服务
│   │   │   │   └── config.ts                    # Better Auth 配置
│   │   │   │
│   │   │   ├── db/                              # 数据库
│   │   │   │   ├── schema.ts                    # 数据库 schema
│   │   │   │   └── index.ts                     # Drizzle 实例
│   │   │   │
│   │   │   └── services/                        # 业务服务
│   │   │       ├── muniu/                       # Muniu 服务
│   │   │       │   ├── threadService.ts
│   │   │       │   ├── agentService.ts
│   │   │       │   └── workflowService.ts
│   │   │       │
│   │   │       └── openclaw/                    # OpenClaw 服务
│   │   │           ├── hostService.ts
│   │   │           ├── nodeService.ts
│   │   │           └── gatewayService.ts
│   │   │
│   │   ├── middlewares/                         # 中间件
│   │   │   └── auth.ts                          # 认证中间件 (为阶段2预留)
│   │   │
│   │   ├── hooks/                               # React Hooks
│   │   │   ├── shared/                          # 共享 hooks
│   │   │   │   ├── useSession.ts
│   │   │   │   ├── useUser.ts
│   │   │   │   └── useAuth.ts
│   │   │   │
│   │   │   ├── muniu/                           # Muniu hooks
│   │   │   │   ├── useThreads.ts
│   │   │   │   ├── useAgents.ts
│   │   │   │   └── useWorkflows.ts
│   │   │   │
│   │   │   └── openclaw/                        # OpenClaw hooks
│   │   │       ├── useHosts.ts
│   │   │       ├── useNodes.ts
│   │   │       └── useGateway.ts
│   │   │
│   │   ├── types/                               # 类型定义
│   │   │   ├── shared/                          # 共享类型
│   │   │   │   ├── auth.ts
│   │   │   │   └── user.ts
│   │   │   │
│   │   │   ├── muniu/                           # Muniu 类型
│   │   │   │   ├── thread.ts
│   │   │   │   ├── agent.ts
│   │   │   │   └── workflow.ts
│   │   │   │
│   │   │   └── openclaw/                        # OpenClaw 类型
│   │   │       ├── host.ts
│   │   │       ├── node.ts
│   │   │       └── gateway.ts
│   │   │
│   │   ├── utils/                               # 工具函数
│   │   │   ├── shared/
│   │   │   │   ├── request.ts                   # 请求封装
│   │   │   │   └── error.ts                     # 错误处理
│   │   │   ├── muniu/
│   │   │   │   └── formatters.ts                # Muniu 格式化工具
│   │   │   └── openclaw/
│   │   │       ├── protocol.ts                  # Gateway 协议
│   │   │       └── validators.ts                # 数据验证
│   │   │
│   │   ├── config/                              # 配置
│   │   │   ├── app.ts                           # 应用配置
│   │   │   ├── auth.ts                          # 认证配置
│   │   │   └── constants.ts                     # 常量
│   │   │
│   │   └── lib/                                 # 第三方库配置
│   │       ├── auth.ts                          # Better Auth 客户端
│   │       └── db.ts                            # Drizzle 客户端
│   │
│   ├── drizzle/                                 # 数据库迁移
│   │   ├── 0001_shared_schema.sql               # 共享表 (users, sessions)
│   │   ├── 0002_muniu_tables.sql                # Muniu 业务表
│   │   └── 0003_openclaw_tables.sql             # OpenClaw 业务表
│   │
│   ├── middleware.ts                            # Next.js 中间件 (路由保护)
│   ├── next.config.js                           # Next.js 配置
│   ├── package.json
│   ├── tsconfig.json
│   ├── drizzle.config.ts                        # Drizzle 配置
│   └── .env.local                               # 环境变量
│
├── packages/                                   # 共享包
│   ├── shared-types/                           # 共享类型定义
│   │   ├── src/
│   │   │   ├── auth.ts                         # 认证相关类型
│   │   │   ├── user.ts                         # 用户类型
│   │   │   ├── muniu.ts                        # Muniu 类型
│   │   │   └── openclaw.ts                     # OpenClaw 类型
│   │   └── package.json
│   │
│   ├── shared-ui/                              # 共享 UI 组件
│   │   ├── src/
│   │   │   ├── auth/                           # 认证组件
│   │   │   │   ├── SignInForm.tsx
│   │   │   │   ├── SignUpForm.tsx
│   │   │   │   ├── OAuthButtons.tsx
│   │   │   │   └── WeChatQRCode.tsx            # 微信扫码组件
│   │   │   ├── layout/                         # 布局组件
│   │   │   │   ├── Header.tsx
│   │   │   │   ├── Footer.tsx
│   │   │   │   └── Sidebar.tsx
│   │   │   └── common/                         # 通用组件
│   │   │       ├── Button.tsx
│   │   │       ├── Input.tsx
│   │   │       ├── Modal.tsx
│   │   │       └── Loading.tsx
│   │   └── package.json
│   │
│   └── mobile-shared-h5/                       # H5 移动端共享代码
│       ├── src/
│       │   ├── hooks/                          # 移动端 hooks
│       │   │   ├── useViewport.ts              # 视口检测
│       │   │   ├── useTouch.ts                 # 触摸手势
│       │   │   └── useResponsive.ts            # 响应式
│       │   ├── components/                     # 移动端组件
│       │   │   ├── MobileHeader.tsx
│       │   │   ├── MobileTabBar.tsx            # 底部导航
│       │   │   └── PullToRefresh.tsx           # 下拉刷新
│       │   ├── utils/                          # 移动端工具
│       │   │   ├── browser.ts                  # 浏览器检测
│       │   │   └── platform.ts                 # 平台检测
│       │   └── styles/                         # 移动端样式
│       │       └── global.css
│       └── package.json
│
├── docs/                                       # 文档
│   ├── phase-based-code-structure.md           # 本文档
│   ├── muniu-as-shared-auth-server.md         # 共享认证设计
│   └── multi-deployment-architecture.md       # 分离部署架构
│
├── package.json                                # Monorepo 根配置
├── pnpm-workspace.yaml                         # PNPM workspace
└── turbo.json                                  # Turborepo 配置
```

### 2.2 路由组织说明

#### Muniu H5 路由

```
/muniu.example.com/m          → Muniu H5 首页
/muniu.example.com/m/threads  → 聊天会话列表
/muniu.example.com/m/threads/:id  → 聊天详情
/muniu.example.com/m/agents   → Agent 管理
/muniu.example.com/m/workflows → 工作流
```

#### OpenClaw H5 路由

```
/openclaw.example.com/o       → OpenClaw H5 首页
/openclaw.example.com/o/hosts  → 主机列表
/openclaw.example.com/o/hosts/:id  → 主机详情
/openclaw.example.com/o/hosts/:id/nodes  → 节点列表
/openclaw.example.com/o/sensors → 传感器数据
```

#### 共享 API 路由

```
/api/auth/*                   # Better Auth (共享)
/api/muniu/*                  # Muniu 业务 API
/api/openclaw/*               # OpenClaw 业务 API
```

### 2.3 环境变量配置

```bash
# muniu/.env.local

# 应用配置
NEXT_PUBLIC_APP_URL=https://muniu.example.com
NEXT_PUBLIC_APP_MODE=development

# 数据库
DATABASE_URL=postgresql://user:password@localhost:5432/muniu

# Better Auth
BETTER_AUTH_URL=https://muniu.example.com/api/auth
BETTER_AUTH_SECRET=your-secret-key-here

# OAuth 提供商
AUTH_GOOGLE_ID=your-google-client-id
AUTH_GOOGLE_SECRET=your-google-client-secret
AUTH_GITHUB_ID=your-github-client-id
AUTH_GITHUB_SECRET=your-github-client-secret
AUTH_WECHAT_ID=your-wechat-appid
AUTH_WECHAT_SECRET=your-wechat-secret

# Cookie 配置 (支持跨域)
COOKIE_DOMAIN=.example.com

# OpenClaw Gateway 配置
GATEWAY_WS_TIMEOUT=30000
GATEWAY_MAX_RETRIES=3
```

### 2.4 Next.js 配置

```javascript
// muniu/next.config.js
const createNextPlugin = require('@ducanh2912/next-pwa').default;

const withPWA = createNextPlugin({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
  register: true,
  skipWaiting: true,
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // 支持跨域
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          {
            key: 'Access-Control-Allow-Credentials',
            value: 'true',
          },
          {
            key: 'Access-Control-Allow-Origin',
            value: process.env.NODE_ENV === 'production'
              ? 'https://muniu.example.com,https://openclaw.example.com'
              : '*',
          },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET,DELETE,PATCH,POST,PUT',
          },
        ],
      },
    ];
  },

  // 图片域名
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.example.com',
      },
    ],
  },
};

module.exports = withPWA(nextConfig);
```

### 2.5 数据库 Schema

```typescript
// muniu/src/server/db/schema.ts
import { pgTable, uuid, varchar, text, integer, boolean, timestamp, jsonb, index } from 'drizzle-orm/pg-core';

// ==================== 共享表 (认证相关) ====================
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }),
  name: varchar('name', { length: 100 }),
  avatarUrl: text('avatar_url'),
  emailVerified: boolean('email_verified').default(false),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const sessions = pgTable('sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  token: varchar('token', { length: 255 }).notNull().unique(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  userAgent: text('user_agent'),
  ipAddress: varchar('ip_address', { length: 45 }),
});

export const accounts = pgTable('accounts', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  provider: varchar('provider', { length: 50 }).notNull(), // 'google', 'github', 'wechat'
  accountId: varchar('account_id', { length: 255 }).notNull(),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  expiresAt: timestamp('expires_at'),
  createdAt: timestamp('created_at').defaultNow(),
});

// ==================== Muniu 业务表 ====================
export const muniuThreads = pgTable('muniu_threads', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 255 }),
  config: jsonb('config').default('{}'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
}, (table) => ({
  userIdIdx: index('idx_muniu_threads_user_id').on(table.userId),
}));

export const muniuAgents = pgTable('muniu_agents', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 100 }).notNull(),
  config: jsonb('config').default('{}'),
  createdAt: timestamp('created_at').defaultNow(),
}, (table) => ({
  userIdIdx: index('idx_muniu_agents_user_id').on(table.userId),
}));

// ==================== OpenClaw 业务表 ====================
export const openclawHosts = pgTable('openclaw_hosts', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description'),
  gatewayUrl: text('gateway_url').notNull(),
  gatewayApiUrl: text('gateway_api_url'),
  status: varchar('status', { length: 20 }).default('offline'), // 'online', 'offline', 'error'
  authToken: text('auth_token'),
  authPassword: text('auth_password'),
  nodeCount: integer('node_count').default(0),
  lastConnectedAt: timestamp('last_connected_at'),
  lastError: text('last_error'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
}, (table) => ({
  userIdIdx: index('idx_openclaw_hosts_user_id').on(table.userId),
  statusIdx: index('idx_openclaw_hosts_status').on(table.status),
}));

export const openclawNodes = pgTable('openclaw_nodes', {
  id: uuid('id').primaryKey().defaultRandom(),
  hostId: uuid('host_id').notNull().references(() => openclawHosts.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 100 }).notNull(),
  nodeType: varchar('node_type', { length: 50 }).notNull(), // 'sensor', 'actuator', 'controller'
  description: text('description'),
  status: varchar('status', { length: 20 }).default('offline'),
  lastSeenAt: timestamp('last_seen_at'),
  config: jsonb('config').default('{}'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
}, (table) => ({
  hostIdIdx: index('idx_openclaw_nodes_host_id').on(table.hostId),
  statusIdx: index('idx_openclaw_nodes_status').on(table.status),
  nodeTypeIdx: index('idx_openclaw_nodes_node_type').on(table.nodeType),
}));

export const openclawSensorData = pgTable('openclaw_sensor_data', {
  id: uuid('id').primaryKey().defaultRandom(),
  nodeId: uuid('node_id').notNull().references(() => openclawNodes.id, { onDelete: 'cascade' }),
  dataType: varchar('data_type', { length: 50 }).notNull(),
  value: jsonb('value').notNull(),
  unit: varchar('unit', { length: 20 }),
  timestamp: timestamp('timestamp').notNull().defaultNow(),
  receivedAt: timestamp('received_at').defaultNow(),
}, (table) => ({
  nodeIdIdx: index('idx_openclaw_sensor_data_node_id').on(table.nodeId),
  timestampIdx: index('idx_openclaw_sensor_data_timestamp').on(table.timestamp),
  dataTypeIdx: index('idx_openclaw_sensor_data_data_type').on(table.dataType),
}));
```

---

## 三、关键代码示例

### 3.1 Better Auth 配置

```typescript
// muniu/src/server/auth/config.ts
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { emailOTP, magicLink, twoFactor } from 'better-auth/plugins';

export const auth = betterAuth({
  database: prismaAdapter,

  // 认证服务器 URL
  baseURL: process.env.BETTER_AUTH_URL,
  baseURL: process.env.NEXT_PUBLIC_APP_URL,

  // 跨域 Cookie 配置
  advanced: {
    cookiePrefix: {
      basePath: '/',
    },
    crossSubDomainCookies: {
      enabled: true,
      domain: process.env.COOKIE_DOMAIN,
    },
    allowedOrigins: [
      'https://muniu.example.com',
      'https://openclaw.example.com',
    ],
  },

  // OAuth 提供商
  socialProviders: {
    google: {
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      enableRequestedURIChecks: false,
    },
    github: {
      clientId: process.env.AUTH_GITHUB_ID,
      clientSecret: process.env.AUTH_GITHUB_SECRET,
    },
    wechat: {
      clientId: process.env.AUTH_WECHAT_ID,
      clientSecret: process.env.AUTH_WECHAT_SECRET,
      authorizationUrl: 'https://open.weixin.qq.com/connect/qrconnect',
      tokenUrl: 'https://api.weixin.qq.com/sns/oauth2/access_token',
      userinfoUrl: 'https://api.weixin.qq.com/sns/userinfo',
    },
  },

  // 账号插件
  plugins: [
    emailOTP(),
    magicLink(),
    twoFactor({ mode: 'optional' }),
  ],

  // 会话管理
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },

  // 账号关联
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ['google', 'github', 'wechat'],
    },
  },
});
```

### 3.2 微信登录 API

```typescript
// muniu/src/app/api/auth/signin/wechat/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/server/auth/config';

export async function GET(request: NextRequest) {
  const authUrl = await auth.api.getSocialOAuthURI({
    provider: 'wechat',
    redirectURI: `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/callback/wechat`,
  });

  return NextResponse.redirect(authUrl);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code } = body;

    const result = await auth.api.callback({
      query: { code },
      body: { provider: 'wechat' },
      headers: request.headers,
    });

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: 'Authentication failed' }, { status: 400 });
  }
}
```

### 3.3 OpenClaw Host API

```typescript
// muniu/src/app/api/openclaw/user/hosts/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/server/auth/config';
import { db } from '@/server/db';
import { openclawHosts } from '@/server/db/schema';
import { eq, desc } from 'drizzle-orm';

// GET 主机列表
export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const hosts = await db.query.openclawHosts.findMany({
    where: eq(openclawHosts.userId, session.user.id),
    orderBy: [desc(openclawHosts.createdAt)],
  });

  return NextResponse.json({ hosts });
}

// POST 添加主机
export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { name, description, gatewayUrl, authToken, authPassword } = body;

  const [host] = await db.insert(openclawHosts)
    .values({
      id: crypto.randomUUID(),
      userId: session.user.id,
      name,
      description,
      gatewayUrl,
      authToken,
      authPassword,
      status: 'offline',
      nodeCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  return NextResponse.json({ host });
}
```

### 3.4 Gateway WebSocket 服务

```typescript
// muniu/src/server/services/openclaw/gatewayService.ts
/**
 * OpenClaw Gateway WebSocket 管理服务
 */
import { WebSocket } from 'ws';

export interface GatewayMessage {
  type: string;
  payload: any;
}

export class GatewayService {
  private connections = new Map<string, WebSocket>();

  /**
   * 连接到 OpenClaw Gateway
   */
  async connect(hostId: string, gatewayUrl: string, authToken: string): Promise<WebSocket> {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(gatewayUrl, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      });

      ws.on('open', () => {
        console.log(`✅ Connected to Gateway: ${hostId}`);
        this.connections.set(hostId, ws);
        resolve(ws);
      });

      ws.on('message', (data: Buffer) => {
        this.handleMessage(hostId, data);
      });

      ws.on('close', () => {
        console.log(`🔌 Disconnected from Gateway: ${hostId}`);
        this.connections.delete(hostId);
      });

      ws.on('error', (error) => {
        console.error(`❌ Gateway error: ${hostId}`, error);
        reject(error);
      });
    });
  }

  /**
   * 发送命令到 Gateway
   */
  sendCommand(hostId: string, command: GatewayMessage) {
    const ws = this.connections.get(hostId);
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(command));
    }
  }

  /**
   * 处理 Gateway 消息
   */
  private async handleMessage(hostId: string, data: Buffer) {
    try {
      const message: GatewayMessage = JSON.parse(data.toString());

      switch (message.type) {
        case 'node.status_update':
          await this.updateNodeStatus(message.payload);
          break;
        case 'sensor.data':
          await this.storeSensorData(message.payload);
          break;
        case 'node.online':
        case 'node.offline':
          await this.updateNodeOnlineStatus(message.payload);
          break;
        default:
          console.warn(`Unknown message type: ${message.type}`);
      }
    } catch (error) {
      console.error('Failed to handle Gateway message:', error);
    }
  }

  /**
   * 更新节点状态
   */
  private async updateNodeStatus(payload: any) {
    const { nodeId, status, config } = payload;
    // 更新数据库
    // ...
  }

  /**
   * 存储传感器数据
   */
  private async storeSensorData(payload: any) {
    const { nodeId, dataType, value, unit } = payload;
    // 存储到数据库
    // ...
  }

  /**
   * 断开连接
   */
  disconnect(hostId: string) {
    const ws = this.connections.get(hostId);
    if (ws) {
      ws.close();
      this.connections.delete(hostId);
    }
  }

  /**
   * 检查连接状态
   */
  isConnected(hostId: string): boolean {
    const ws = this.connections.get(hostId);
    return ws?.readyState === WebSocket.OPEN;
  }
}

// 单例
export const gatewayService = new GatewayService();
```

---

## 四、阶段 2 拆分策略

### 4.1 拆分后的目录结构

```
lobehub/
├── apps/
│   ├── shared-auth-server/          # 从 muniu/src/app/api/auth/* 拆出
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   └── api/
│   │   │   │       └── auth/         # Better Auth
│   │   │   ├── auth/
│   │   │   │   └── config.ts
│   │   │   └── db/
│   │   │       ├── schema.ts         # 只保留 users, sessions, accounts
│   │   │       └── index.ts
│   │   └── drizzle.config.ts
│   │
│   ├── muniu-app/                    # 从 muniu 拆出
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── (muniu)/          # Muniu H5 页面
│   │   │   │   └── api/
│   │   │   │       └── muniu/        # Muniu 业务 API
│   │   │   ├── server/
│   │   │   │   └── db/
│   │   │   │       └── schema.ts     # 只保留 muniu_* 表
│   │   │   └── middlewares/
│   │   │       └── auth.ts           # 认证中间件
│   │   └── drizzle.config.ts
│   │
│   ├── muniu-openclaw-app/           # 新增：集成应用
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── (integrated)/     # 集成 H5 页面
│   │   │   │   └── api/
│   │   │   │       ├── muniu/
│   │   │   │       └── openclaw/
│   │   │   ├── middlewares/
│   │   │   │   └── auth.ts
│   │   │   └── services/
│   │   │       ├── muniu/            # 调用 muniu-app API
│   │   │       └── openclaw/         # 调用 openclaw-app API
│   │   └── drizzle.config.ts         # 不需要数据库，只做前端
│   │
│   └── openclaw-app/                 # 从 muniu 拆出
│       ├── src/
│       │   ├── app/
│       │   │   ├── (openclaw)/       # OpenClaw H5 页面
│       │   │   └── api/
│       │   │       └── openclaw/     # OpenClaw 业务 API
│       │   ├── server/
│       │   │   ├── db/
│       │   │   │   └── schema.ts     # 只保留 openclaw_* 表
│       │   │   └── services/
│       │   │       └── gateway.ts    # Gateway WebSocket 服务
│       │   └── middlewares/
│       │       └── auth.ts
│       └── drizzle.config.ts
│
└── packages/
    ├── shared-types/                 # 共享类型（保持不变）
    ├── shared-ui/                    # 共享 UI（保持不变）
    └── mobile-shared-h5/             # H5 共享代码（保持不变）
```

### 4.2 拆分步骤

**Step 1: 创建 shared-auth-server**
```bash
# 1. 复制 muniu/src/app/api/auth/* 到 shared-auth-server
# 2. 复制 muniu/src/server/auth/* 到 shared-auth-server
# 3. 复制 muniu/src/server/db/schema.ts，只保留 users, sessions, accounts
# 4. 更新环境变量
# 5. 配置独立数据库
```

**Step 2: 创建 muniu-app**
```bash
# 1. 复制 muniu/src/app/(muniu)/* 到 muniu-app
# 2. 复制 muniu/src/app/api/muniu/* 到 muniu-app
# 3. 复制 muniu/src/server/db/schema.ts，只保留 muniu_* 表
# 4. 添加认证中间件
# 5. 更新环境变量，添加 AUTH_SERVER_URL
```

**Step 3: 创建 openclaw-app**
```bash
# 1. 复制 muniu/src/app/(openclaw)/* 到 openclaw-app
# 2. 复制 muniu/src/app/api/openclaw/* 到 openclaw-app
# 3. 复制 muniu/src/server/db/schema.ts，只保留 openclaw_* 表
# 4. 复制 muniu/src/server/services/openclaw/* 到 openclaw-app
# 5. 添加认证中间件
# 6. 更新环境变量，添加 AUTH_SERVER_URL
```

**Step 4: 创建 muniu-openclaw-app（集成应用）**
```bash
# 1. 创建新的 Next.js 应用
# 2. 集成 Muniu 和 OpenClaw UI 组件
# 3. 通过 API 调用 muniu-app 和 openclaw-app
# 4. 不需要数据库，只做前端展示
```

### 4.3 认证中间件（为拆分准备）

```typescript
// muniu/src/middlewares/auth.ts
import { NextRequest, NextResponse } from 'next/server';

const AUTH_SERVER = process.env.AUTH_SERVER_URL || 'http://localhost:3001';

export async function authMiddleware(request: NextRequest) {
  // 阶段 1: 本地验证（直接调用 auth.api.getSession）
  if (!AUTH_SERVER || process.env.NODE_ENV === 'development') {
    // 本地开发，直接使用 Better Auth
    const { auth } = await import('@/server/auth/config');
    const session = await auth.api.getSession({
      headers: request.headers,
    });
    return session;
  }

  // 阶段 2: 远程验证（调用认证服务器）
  const sessionToken = request.cookies.get('better-auth.session_token')?.value;
  if (!sessionToken) {
    return null;
  }

  const response = await fetch(`${AUTH_SERVER}/api/auth/get-session`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': request.headers.get('cookie') || '',
    },
  });

  if (!response.ok) {
    return null;
  }

  return response.json();
}
```

---

## 五、开发工作清单

### 阶段 1: 统一开发（2-3 周）

**Week 1: 基础设施**
- [ ] 设置项目结构（路由组、packages）
- [ ] 配置 Better Auth
- [ ] 添加微信 OAuth 支持
- [ ] 创建数据库 schema
- [ ] 实现共享认证组件

**Week 2: Muniu H5**
- [ ] 实现 Muniu 页面路由
- [ ] 实现 Thread 管理
- [ ] 实现 Agent 管理
- [ ] 实现 Workflow 功能
- [ ] 集成认证

**Week 3: OpenClaw H5**
- [ ] 实现 OpenClaw 页面路由
- [ ] 实现 Host 管理 API
- [ ] 实现 Node 管理 API
- [ ] 实现 Gateway WebSocket 服务
- [ ] 实现传感器数据展示

### 阶段 2: 架构拆分（2-3 周）

**Week 1: 认证服务拆分**
- [ ] 创建 shared-auth-server
- [ ] 配置独立数据库
- [ ] 测试跨域认证
- [ ] 部署认证服务

**Week 2: 业务服务拆分**
- [ ] 创建 muniu-app
- [ ] 创建 openclaw-app
- [ ] 实现认证中间件
- [ ] 配置独立数据库
- [ ] 测试 API 调用

**Week 3: 集成应用**
- [ ] 创建 muniu-openclaw-app
- [ ] 集成 Muniu 和 OpenClaw UI
- [ ] 实现统一导航
- [ ] 测试集成功能
- [ ] 部署所有服务

---

## 六、部署配置

### 6.1 阶段 1 部署（统一部署）

```yaml
# docker-compose.yml
version: '3.8'

services:
  db:
    image: postgres:15
    environment:
      POSTGRES_DB: muniu
      POSTGRES_USER: user
      POSTGRES_PASSWORD: password
    volumes:
      - db-data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  muniu-app:
    build: ./muniu
    environment:
      DATABASE_URL: postgresql://user:password@db:5432/muniu
      NEXT_PUBLIC_APP_URL: https://muniu.example.com
    depends_on:
      - db
    ports:
      - "3000:3000"

volumes:
  db-data:
```

### 6.2 阶段 2 部署（分离部署）

```yaml
# docker-compose.yml
version: '3.8'

services:
  # 认证服务
  auth-db:
    image: postgres:15
    environment:
      POSTGRES_DB: auth_db
      POSTGRES_USER: auth_user
      POSTGRES_PASSWORD: auth_pass
    volumes:
      - auth-db-data:/var/lib/postgresql/data

  shared-auth-server:
    build: ./apps/shared-auth-server
    environment:
      DATABASE_URL: postgresql://auth_user:auth_pass@auth-db:5432/auth_db
      NEXT_PUBLIC_APP_URL: https://auth.example.com
    depends_on:
      - auth-db
    ports:
      - "3001:3000"

  # Muniu 业务服务
  muniu-db:
    image: postgres:15
    environment:
      POSTGRES_DB: muniu_db
      POSTGRES_USER: muniu_user
      POSTGRES_PASSWORD: muniu_pass
    volumes:
      - muniu-db-data:/var/lib/postgresql/data

  muniu-app:
    build: ./apps/muniu-app
    environment:
      DATABASE_URL: postgresql://muniu_user:muniu_pass@muniu-db:5432/muniu_db
      AUTH_SERVER_URL: https://auth.example.com
    depends_on:
      - muniu-db
      - shared-auth-server
    ports:
      - "3002:3000"

  # OpenClaw 业务服务
  openclaw-db:
    image: postgres:15
    environment:
      POSTGRES_DB: openclaw_db
      POSTGRES_USER: openclaw_user
      POSTGRES_PASSWORD: openclaw_pass
    volumes:
      - openclaw-db-data:/var/lib/postgresql/data

  openclaw-app:
    build: ./apps/openclaw-app
    environment:
      DATABASE_URL: postgresql://openclaw_user:openclaw_pass@openclaw-db:5432/openclaw_db
      AUTH_SERVER_URL: https://auth.example.com
    depends_on:
      - openclaw-db
      - shared-auth-server
    ports:
      - "3003:3000"

  # 集成应用
  muniu-openclaw-app:
    build: ./apps/muniu-openclaw-app
    environment:
      MUNIU_API_URL: https://muniu-app.example.com
      OPENCLAW_API_URL: https://openclaw-app.example.com
      AUTH_SERVER_URL: https://auth.example.com
    depends_on:
      - muniu-app
      - openclaw-app
    ports:
      - "3004:3000"

volumes:
  auth-db-data:
  muniu-db-data:
  openclaw-db-data:
```

---

## 七、总结

### 7.1 核心优势

1. **渐进式开发**：先统一开发验证功能，再拆分部署
2. **代码复用**：共享认证、组件、工具函数
3. **平滑迁移**：为拆分预留接口，最小化重构
4. **灵活部署**：支持单服务器和多服务器部署
5. **团队协作**：清晰的目录结构，便于分工

### 7.2 关键设计决策

| 决策点 | 方案 | 原因 |
|--------|------|------|
| **代码组织** | 路由组 `(muniu)` `(openclaw)` | 物理隔离，逻辑清晰 |
| **认证共享** | Better Auth + 跨域 Cookie | 统一认证，单点登录 |
| **数据库** | 单数据库，表前缀隔离 | 阶段 1 简化部署 |
| **API 路由** | 前缀分离 `/api/muniu/*` `/api/openclaw/*` | 清晰的 API 边界 |
| **拆分准备** | 中间件抽象，环境变量控制 | 为拆分预留接口 |

### 7.3 下一步行动

1. **立即开始**：按照阶段 1 结构创建目录
2. **优先开发**：认证系统 → Muniu H5 → OpenClaw H5
3. **持续验证**：每个功能模块完成后立即测试
4. **准备拆分**：保持代码模块化，为拆分做准备

这个两阶段策略既能快速验证功能，又为后续架构升级预留了空间，是平衡开发效率和系统架构的最佳方案。

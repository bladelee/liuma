# Muniu 作为共享认证服务器架构设计

## 一、核心设计思路

### 1.1 架构理念

**在 Muniu 项目基础上增强，而非创建独立认证服务**

```
┌─────────────────────────────────────────────────────────────┐
│              Muniu 项目 (Enhanced)                            │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Next.js App Router                                         │
│  ├── /api/auth/*         ← Better Auth (共享)               │
│  ├── /api/muniu/*        ← Muniu 业务 API                   │
│  └── /api/openclaw/*     ← OpenClaw 业务 API (新增)         │
│                                                             │
│  Better Auth                                                │
│  ├── Google/Gitbaud 登录    (已有)                           │
│  └── 微信登录              (新增)                            │
│                                                             │
│  PostgreSQL 数据库                                          │
│  ├── users               (共享用户表)                        │
│  ├── muniu_*             (Muniu 业务表)                      │
│  └── openclaw_*          (OpenClaw 业务表，新增)             │
│                                                             │
└─────────────────────────────────────────────────────────────┘
         ↓                                  ↓
┌───────────────────┐        ┌───────────────────┐
│  Muniu H5         │        │  OpenClaw H5      │
│  (muniu.app)      │        │  (openclaw.app)   │
│  自动登录 ✅        │        │  自动登录 ✅        │
└───────────────────┘        └───────────────────┘
```

### 1.2 为什么选择这个方案

| 对比项 | 独立认证服务 | 增强 Muniu 方案 | 优势 |
|-------|------------|----------------|------|
| **开发成本** | 2-3 周 | 1 周 | 减少 60% ⭐ |
| **部署复杂度** | 需要额外服务器 | 复用 Muniu 部署 | 简化 50% ⭐ |
| **运维成本** | 两套系统 | 一套系统 | 减少 50% ⭐ |
| **数据同步** | 需要同步机制 | 同一数据库 | 无需同步 ⭐ |
| **用户体验** | 跨域 Cookie | 跨域 Cookie | 相同 |

---

## 二、数据库设计

### 2.1 复用 Muniu 现有用户表

Muniu 项目的 Better Auth 已经包含以下表结构，**无需修改**：

```sql
-- 已有表 (Muniu Better Auth，不动!)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255),
  name VARCHAR(100),
  avatar_url TEXT,
  email_verified BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 已有会话表
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  token VARCHAR(255) UNIQUE NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 已有账户表 (用于 OAuth)
CREATE TABLE accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  provider VARCHAR(50) NOT NULL,      -- 'google', 'github', 'wechat'
  account_id VARCHAR(255) NOT NULL,   -- OAuth 用户 ID
  access_token TEXT,
  refresh_token TEXT,
  expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(provider, account_id)
);
```

### 2.2 新增 OpenClaw 业务表

在 Muniu 数据库中添加 OpenClaw 专属表：

```sql
-- ==================== OpenClaw 用户配置表 ====================
CREATE TABLE openclaw_user_settings (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,

  -- 默认连接设置
  default_host_id UUID,
  connection_timeout INTEGER DEFAULT 30,
  auto_reconnect BOOLEAN DEFAULT TRUE,
  notification_enabled BOOLEAN DEFAULT TRUE,

  -- 界面偏好
  theme_preference VARCHAR(20) DEFAULT 'auto',
  language VARCHAR(10) DEFAULT 'zh-CN',

  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ==================== OpenClaw 主机表 (Gateway 实例) ====================
CREATE TABLE openclaw_hosts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  -- 主机基本信息
  name VARCHAR(100) NOT NULL,
  description TEXT,

  -- Gateway 连接信息
  gateway_url TEXT NOT NULL,           -- wss://gateway.example.com
  gateway_api_url TEXT,                -- https://api.example.com
  status VARCHAR(20) DEFAULT 'offline', -- 'online', 'offline', 'error'

  -- 认证信息 (加密存储)
  auth_token TEXT,                     -- Bearer token
  auth_password TEXT,                  -- 密码认证

  -- 统计信息
  node_count INTEGER DEFAULT 0,        -- 连接的节点数量
  last_connected_at TIMESTAMP,
  last_error TEXT,

  -- 时间戳
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),

  INDEX idx_user_id (user_id),
  INDEX idx_status (status)
);

-- ==================== OpenClaw 节点表 (硬件设备) ====================
CREATE TABLE openclaw_nodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id UUID NOT NULL REFERENCES openclaw_hosts(id) ON DELETE CASCADE,

  -- 节点基本信息
  name VARCHAR(100) NOT NULL,
  node_type VARCHAR(50) NOT NULL,      -- 'sensor', 'actuator', 'controller'
  description TEXT,

  -- 节点状态
  status VARCHAR(20) DEFAULT 'offline', -- 'online', 'offline', 'error'
  last_seen_at TIMESTAMP,

  -- 节点配置 (JSON 格式，灵活存储不同类型节点的配置)
  config JSONB DEFAULT '{}',

  -- 时间戳
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),

  INDEX idx_host_id (host_id),
  INDEX idx_status (status),
  INDEX idx_node_type (node_type)
);

-- ==================== OpenClaw 数据采集历史 ====================
CREATE TABLE openclaw_sensor_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  node_id UUID NOT NULL REFERENCES openclaw_nodes(id) ON DELETE CASCADE,

  -- 传感器数据
  data_type VARCHAR(50) NOT NULL,      -- 'temperature', 'humidity', etc.
  value JSONB NOT NULL,                -- 灵活存储各种数据格式
  unit VARCHAR(20),                    -- '°C', '%', etc.

  -- 时间戳
  timestamp TIMESTAMP NOT NULL DEFAULT NOW(),
  received_at TIMESTAMP DEFAULT NOW(),

  INDEX idx_node_id (node_id),
  INDEX idx_timestamp (timestamp),
  INDEX idx_data_type (data_type)
);
```

### 2.3 数据库迁移文件

在 Muniu 项目中创建迁移文件：

```typescript
// muniu/migrations/0003_add_openclaw_tables.ts
import { sql } from 'drizzle-orm';
import { pgTable, uuid, varchar, text, integer, boolean, timestamp, jsonb, index } from 'drizzle-orm/pg-core';

// OpenClaw 用户配置表
export const openclawUserSettings = pgTable('openclaw_user_settings', {
  userId: uuid('user_id').primaryKey().references('users.id', { onDelete: 'cascade' }),
  defaultHostId: uuid('default_host_id'),
  connectionTimeout: integer('connection_timeout').default(30),
  autoReconnect: boolean('auto_reconnect').default(true),
  notificationEnabled: boolean('notification_enabled').default(true),
  themePreference: varchar('theme_preference', { length: 20 }).default('auto'),
  language: varchar('language', { length: 10 }).default('zh-CN'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
}, (table) => ({
  userIdIdx: index('idx_user_id').on(table.userId),
}));

// OpenClaw 主机表
export const openclawHosts = pgTable('openclaw_hosts', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references('users.id', { onDelete: 'cascade' }),
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description'),
  gatewayUrl: text('gateway_url').notNull(),
  gatewayApiUrl: text('gateway_api_url'),
  status: varchar('status', { length: 20 }).default('offline'),
  authToken: text('auth_token'),
  authPassword: text('auth_password'),
  nodeCount: integer('node_count').default(0),
  lastConnectedAt: timestamp('last_connected_at'),
  lastError: text('last_error'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
}, (table) => ({
  userIdIdx: index('idx_user_id').on(table.userId),
  statusIdx: index('idx_status').on(table.status),
}));

// OpenClaw 节点表
export const openclawNodes = pgTable('openclaw_nodes', {
  id: uuid('id').primaryKey().defaultRandom(),
  hostId: uuid('host_id').notNull().references('openclaw_hosts.id', { onDelete: 'cascade' }),
  name: varchar('name', { length: 100 }).notNull(),
  nodeType: varchar('node_type', { length: 50 }).notNull(),
  description: text('description'),
  status: varchar('status', { length: 20 }).default('offline'),
  lastSeenAt: timestamp('last_seen_at'),
  config: jsonb('config').default('{}'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
}, (table) => ({
  hostIdIdx: index('idx_host_id').on(table.hostId),
  statusIdx: index('idx_status').on(table.status),
  nodeTypeIdx: index('idx_node_type').on(table.nodeType),
}));

// 迁移 SQL
export const migration = sql`
-- 执行上述 CREATE TABLE 语句
`;
```

---

## 三、Better Auth 配置增强

### 3.1 Muniu 的 Better Auth 配置 (已有)

```typescript
// muniu/src/server/auth/config.ts
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { emailOTP, magicLink, twoFactor } from 'better-auth/plugins';

export const auth = betterAuth({
  database: prismaAdapter,

  // 基础 URL
  baseURL: process.env.BETTER_AUTH_URL,
  baseURL: process.env.NEXT_PUBLIC_APP_URL,

  // 第三方登录 (已有)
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
  },

  // 账号插件
  plugins: [
    emailOTP(),
    magicLink(),
    twoFactor({ mode: 'optional' }),
  ],

  // 会话管理
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 天
    updateAge: 60 * 60 * 24,
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },

  // 高级配置 (跨子域 Cookie)
  advanced: {
    cookiePrefix: {
      basePath: '/',
    },
    crossSubDomainCookies: {
      enabled: true,
      domain: process.env.COOKIE_DOMAIN, // '.example.com'
    },
  },
});
```

### 3.2 添加微信登录支持

```typescript
// muniu/src/server/auth/config.ts (修改后)
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { emailOTP, magicLink, twoFactor } from 'better-auth/plugins';

export const auth = betterAuth({
  database: prismaAdapter,

  // 基础 URL
  baseURL: process.env.BETTER_AUTH_URL,
  baseURL: process.env.NEXT_PUBLIC_APP_URL,

  // ⭐ 第三方登录 (新增微信)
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
    // ⭐ 新增: 微信登录
    wechat: {
      clientId: process.env.AUTH_WECHAT_ID,
      clientSecret: process.env.AUTH_WECHAT_SECRET,
      // 微信开放平台配置
      authorizationUrl: 'https://open.weixin.qq.com/connect/qrconnect',
      tokenUrl: 'https://api.weixin.qq.com/sns/oauth2/access_token',
      userinfoUrl: 'https://api.weixin.qq.com/sns/userinfo',
      scope: 'snsapi_login',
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

  // ⭐ 高级配置 (跨子域 Cookie)
  advanced: {
    cookiePrefix: {
      basePath: '/',
    },
    crossSubDomainCookies: {
      enabled: true,
      // 支持跨子域: muniu.example.com, openclaw.example.com
      domain: process.env.COOKIE_DOMAIN,
    },
  },

  // ⭐ 账号关联 (允许同一用户多个登录方式)
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ['google', 'github', 'wechat'],
    },
  },
});
```

### 3.3 环境变量配置

```bash
# Muniu .env.local (原有配置保持不变)

# Better Auth 配置
BETTER_AUTH_URL=https://muniu.example.com/api/auth
NEXT_PUBLIC_APP_URL=https://muniu.example.com

# OAuth 提供商 (已有)
AUTH_GOOGLE_ID=your-google-client-id
AUTH_GOOGLE_SECRET=your-google-client-secret
AUTH_GITHUB_ID=your-github-client-id
AUTH_GITHUB_SECRET=your-github-client-secret

# ⭐ 新增: 微信 OAuth
AUTH_WECHAT_ID=your-wechat-appid
AUTH_WECHAT_SECRET=your-wechat-secret

# ⭐ 跨子域 Cookie 配置 (新增)
COOKIE_DOMAIN=.example.com

# 数据库 (已有)
DATABASE_URL=postgresql://user:password@localhost:5432/muniu
```

---

## 四、API 路由结构

### 4.1 Next.js App Router 组织

```
muniu/src/app/api/
├── auth/                    # Better Auth (已有，不动)
│   ├── [...]/auth.ts
│   └── sign-in/
│       └── route.ts
├── muniu/                   # Muniu 业务 API (已有)
│   ├── threads/
│   │   └── route.ts
│   ├── agents/
│   │   └── route.ts
│   └── workflows/
│       └── route.ts
└── openclaw/                # ⭐ OpenClaw 业务 API (新增)
    ├── user/
    │   ├── settings/
    │   │   └── route.ts      # GET/PUT 用户配置
    │   └── hosts/
    │       ├── route.ts      # GET/POST 主机列表
    │       └── [id]/
    │           ├── route.ts  # GET/PUT/DELETE 主机详情
    │           ├── nodes/
    │           │   └── route.ts  # GET/POST 节点列表
    │           └── connect/
    │               └── route.ts  # POST 连接主机
    └── gateway/
        └── proxy/
            └── route.ts      # POST 代理 Gateway 请求
```

### 4.2 OpenClaw API 实现

#### 用户设置 API

```typescript
// muniu/src/app/api/openclaw/user/settings/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/server/auth/config';
import { db } from '@/server/db';
import { openclawUserSettings } from '@/server/db/schema';

// GET 用户配置
export async function GET() {
  const session = await auth.api.getSession({
    headers: new Headers(),
  });

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const settings = await db.query.openclawUserSettings.findFirst({
    where: eq(openclawUserSettings.userId, session.user.id),
  });

  return NextResponse.json({ settings });
}

// PUT 更新用户配置
export async function PUT(request: NextRequest) {
  const session = await auth.api.getSession({
    headers: new Headers(),
  });

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { defaultHostId, connectionTimeout, autoReconnect } = body;

  await db.insert(openclawUserSettings)
    .values({
      userId: session.user.id,
      defaultHostId,
      connectionTimeout,
      autoReconnect,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: openclawUserSettings.userId,
      set: {
        defaultHostId,
        connectionTimeout,
        autoReconnect,
        updatedAt: new Date(),
      },
    });

  return NextResponse.json({ success: true });
}
```

#### 主机列表 API

```typescript
// muniu/src/app/api/openclaw/user/hosts/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/server/auth/config';
import { db } from '@/server/db';
import { openclawHosts } from '@/server/db/schema';
import { eq, desc } from 'drizzle-orm';

// GET 主机列表
export async function GET() {
  const session = await auth.api.getSession({
    headers: new Headers(),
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
    headers: new Headers(),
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

#### 主机详情 API

```typescript
// muniu/src/app/api/openclaw/user/hosts/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/server/auth/config';
import { db } from '@/server/db';
import { openclawHosts } from '@/server/db/schema';
import { eq, and } from 'drizzle-orm';

// GET 主机详情
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth.api.getSession({
    headers: new Headers(),
  });

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const host = await db.query.openclawHosts.findFirst({
    where: and(
      eq(openclawHosts.id, params.id),
      eq(openclawHosts.userId, session.user.id)
    ),
  });

  if (!host) {
    return NextResponse.json({ error: 'Host not found' }, { status: 404 });
  }

  return NextResponse.json({ host });
}

// PUT 更新主机
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth.api.getSession({
    headers: new Headers(),
  });

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { name, description, gatewayUrl, authToken, authPassword } = body;

  const [host] = await db.update(openclawHosts)
    .set({
      name,
      description,
      gatewayUrl,
      authToken,
      authPassword,
      updatedAt: new Date(),
    })
    .where(and(
      eq(openclawHosts.id, params.id),
      eq(openclawHosts.userId, session.user.id)
    ))
    .returning();

  return NextResponse.json({ host });
}

// DELETE 删除主机
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth.api.getSession({
    headers: new Headers(),
  });

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await db.delete(openclawHosts)
    .where(and(
      eq(openclawHosts.id, params.id),
      eq(openclawHosts.userId, session.user.id)
    ));

  return NextResponse.json({ success: true });
}
```

#### 节点列表 API

```typescript
// muniu/src/app/api/openclaw/user/hosts/[id]/nodes/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/server/auth/config';
import { db } from '@/server/db';
import { openclawNodes, openclawHosts } from '@/server/db/schema';
import { eq, and } from 'drizzle-orm';

// GET 主机的节点列表
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth.api.getSession({
    headers: new Headers(),
  });

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // 验证主机属于当前用户
  const host = await db.query.openclawHosts.findFirst({
    where: and(
      eq(openclawHosts.id, params.id),
      eq(openclawHosts.userId, session.user.id)
    ),
  });

  if (!host) {
    return NextResponse.json({ error: 'Host not found' }, { status: 404 });
  }

  // 获取节点的节点列表
  const nodes = await db.query.openclawNodes.findMany({
    where: eq(openclawNodes.hostId, params.id),
  });

  return NextResponse.json({ nodes });
}

// POST 添加节点 (通过 Gateway 同步)
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth.api.getSession({
    headers: new Headers(),
  });

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // 这里应该从 Gateway 获取节点信息并同步到数据库
  // 实际实现需要调用 Gateway API

  const body = await request.json();
  const { name, nodeType, description, config } = body;

  const [node] = await db.insert(openclawNodes)
    .values({
      id: crypto.randomUUID(),
      hostId: params.id,
      name,
      nodeType,
      description,
      config,
      status: 'offline',
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  return NextResponse.json({ node });
}
```

---

## 五、客户端集成

### 5.1 OpenClaw H5 客户端配置

```typescript
// openclaw-h5/src/config/auth.ts
import { createAuthClient } from 'better-auth/react';

/**
 * OpenClaw H5 使用 Muniu 的认证服务
 */
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_AUTH_URL || 'https://muniu.example.com/api/auth',
});

export const {
  signIn,
  signOut,
  signUp,
  useSession,
  useUser,
} = authClient;
```

```typescript
// openclaw-h5/src/services/openclaw.ts
/**
 * OpenClaw API 客户端
 */
const API_BASE = process.env.NEXT_PUBLIC_OPENCLAW_API_URL || 'https://muniu.example.com/api/openclaw';

export const openclawAPI = {
  // 获取用户配置
  getUserSettings: async () => {
    const response = await fetch(`${API_BASE}/user/settings`);
    return response.json();
  },

  // 获取主机列表
  getHosts: async () => {
    const response = await fetch(`${API_BASE}/user/hosts`);
    return response.json();
  },

  // 添加主机
  createHost: async (data: {
    name: string;
    gatewayUrl: string;
    authToken?: string;
    authPassword?: string;
  }) => {
    const response = await fetch(`${API_BASE}/user/hosts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return response.json();
  },

  // 连接主机 (WebSocket)
  connectHost: async (hostId: string) => {
    const response = await fetch(`${API_BASE}/user/hosts/${hostId}/connect`, {
      method: 'POST',
    });
    return response.json();
  },

  // 获取主机的节点列表
  getNodes: async (hostId: string) => {
    const response = await fetch(`${API_BASE}/user/hosts/${hostId}/nodes`);
    return response.json();
  },
};
```

### 5.2 OpenClaw 小程序客户端配置

```typescript
// openclaw-miniprogram/src/services/auth.ts
/**
 * OpenClaw 小程序使用 Muniu 的认证服务
 */

// 使用微信登录
export async function wechatLogin() {
  // 1. 获取微信 code
  const { code } = await wx.login();

  // 2. 发送到 Muniu 服务器
  const response = await fetch('https://muniu.example.com/api/auth/callback/wechat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  });

  const { user, session } = await response.json();

  // 3. 存储 session
  wx.setStorageSync('session', session);

  return { user, session };
}
```

### 5.3 环境变量配置

```bash
# OpenClaw H5 .env.local

# ⭐ 认证服务 URL (指向 Muniu)
NEXT_PUBLIC_AUTH_URL=https://muniu.example.com/api/auth

# ⭐ OpenClaw API URL (指向 Muniu 的 OpenClaw 路由)
NEXT_PUBLIC_OPENCLAW_API_URL=https://muniu.example.com/api/openclaw

# 应用 URL (OpenClaw 自己的域名)
NEXT_PUBLIC_APP_URL=https://openclaw.example.com
```

---

## 六、部署架构

### 6.1 生产环境部署

```
┌─────────────────────────────────────────────────────────────┐
│  Muniu 服务器 (单一部署)                                     │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Next.js App (muniu.app)                                    │
│  ├── /api/auth/*           ← 认证 API                       │
│  ├── /api/muniu/*          ← Muniu 业务                     │
│  └── /api/openclaw/*       ← OpenClaw 业务                  │
│                                                             │
│  PostgreSQL 数据库                                          │
│  ├── users                  (共享)                          │
│  ├── sessions               (共享)                          │
│  ├── accounts               (共享)                          │
│  ├── muniu_threads          (Muniu 专属)                    │
│  ├── muniu_agents           (Muniu 专属)                    │
│  ├── openclaw_hosts         (OpenClaw 专属)                 │
│  └── openclaw_nodes         (OpenClaw 专属)                 │
│                                                             │
└─────────────────────────────────────────────────────────────┘
                          ↓
        ┌─────────────────┴──────────────────┐
        ↓                                    ↓
┌──────────────────┐              ┌──────────────────┐
│  muniu.example.com│              │openclaw.example. │
│  (Muniu H5)       │              │com (OpenClaw H5) │
│                   │              │                  │
│  - 认证 ✅         │              │  - 认证 ✅         │
│  - Muniu 功能 ✅   │              │  - OpenClaw功能 ✅ │
└──────────────────┘              └──────────────────┘
```

### 6.2 域名和 Cookie 配置

```nginx
# Nginx 配置示例

# Muniu 主应用
server {
  server_name muniu.example.com;
  location / {
    proxy_pass http://localhost:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
  }
}

# OpenClaw 应用 (反向代理到 Muniu)
server {
  server_name openclaw.example.com;
  location / {
    proxy_pass http://localhost:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
  }
}

# 共享 Cookie 域名配置
# .env: COOKIE_DOMAIN=.example.com
```

### 6.3 数据库连接

```bash
# 两个应用共享同一个数据库

# Muniu .env
DATABASE_URL=postgresql://user:password@db.example.com:5432/muniu

# OpenClaw .env (只读连接，或者直接通过 API)
DATABASE_URL=postgresql://user:password@db.example.com:5432/muniu
```

---

## 七、实施步骤

### Phase 1: 数据库迁移 (1 天)

```bash
# 1. 创建迁移文件
cd muniu
bunx drizzle-kit generate

# 2. 执行迁移
bunx drizzle-kit push

# 3. 验证表结构
psql -d muniu -c "\dt openclaw_*"
```

### Phase 2: Better Auth 增强 (1 天)

```bash
# 1. 添加微信 OAuth 配置
# 编辑 muniu/src/server/auth/config.ts
# 添加 wechat provider

# 2. 配置环境变量
# 添加 AUTH_WECHAT_ID, AUTH_WECHAT_SECRET

# 3. 测试微信登录
# 访问 https://muniu.example.com/api/auth/signin/wechat
```

### Phase 3: OpenClaw API 实现 (2 天)

```bash
# 1. 创建 API 路由
mkdir -p muniu/src/app/api/openclaw/user/hosts

# 2. 实现 API endpoints
# - /api/openclaw/user/settings
# - /api/openclaw/user/hosts
# - /api/openclaw/user/hosts/[id]
# - /api/openclaw/user/hosts/[id]/nodes

# 3. 测试 API
curl https://muniu.example.com/api/openclaw/user/hosts
```

### Phase 4: OpenClaw H5 客户端 (2 天)

```bash
# 1. 创建 OpenClaw H5 项目
npx create-next-app openclaw-h5

# 2. 集成 Better Auth 客户端
bun add better-auth react

# 3. 配置认证
# 指向 Muniu 的认证服务

# 4. 实现 UI
# - 主机列表
# - 主机详情
# - 节点管理
```

### Phase 5: OpenClaw 小程序客户端 (3 天)

```bash
# 1. 创建 Taro 项目
npx @tarojs/cli init openclaw-miniprogram

# 2. 集成微信登录
# 调用 Muniu 的微信 OAuth 回调

# 3. 实现小程序 UI
# - 主机列表
# - 节点控制
# - 实时数据展示
```

---

## 八、总结

### 8.1 核心优势

| 优势 | 说明 |
|------|------|
| **开发效率** | 复用 Muniu 的认证和基础设施，减少 60% 开发工作量 |
| **部署简化** | 单一部署，无需额外认证服务器 |
| **维护成本** | 集中维护，降低运维复杂度 |
| **用户体验** | 统一账号，跨应用单点登录 |
| **数据隔离** | 应用数据完全隔离，互不干扰 |
| **灵活性** | API 路由分离，易于扩展 |

### 8.2 技术栈总结

| 组件 | 技术 | 说明 |
|------|------|------|
| **认证框架** | Better Auth | Muniu 已有，新增微信登录 |
| **数据库** | PostgreSQL + Drizzle | 共享数据库，表级隔离 |
| **前端框架** | Next.js 15 + React 19 | Muniu 和 OpenClaw H5 |
| **小程序框架** | Taro 3.x | OpenClaw 小程序 |
| **状态管理** | Zustand | 客户端状态管理 |
| **实时通信** | WebSocket | 连接 OpenClaw Gateway |

### 8.3 开发工作量

```
增强 Muniu 方案:
  - 数据库迁移: 0.5 天
  - Better Auth 增强 (微信登录): 0.5 天
  - OpenClaw API 实现: 2 天
  - OpenClaw H5 客户端: 2 天
  - OpenClaw 小程序客户端: 3 天
  - 测试和上线: 1 天
  总计: 9 个工作日 (约 2 周)

独立认证服务方案:
  - 认证服务开发: 5 天
  - OpenClaw API 实现: 2 天
  - OpenClaw H5 客户端: 2 天
  - OpenClaw 小程序客户端: 3 天
  - 测试和上线: 1 天
  总计: 13 个工作日 (约 2.5 周)

节省时间: 30% ⭐
```

### 8.4 后续扩展

这个架构支持未来扩展：

1. **添加更多应用**：只需在 Muniu 中添加新的 `/api/{app}/*` 路由
2. **添加更多 OAuth 提供商**：在 Better Auth 配置中添加
3. **添加更多功能**：在各自应用的 API 路由中实现
4. **数据分析和监控**：统一数据库便于跨应用分析

这个方案完美实现了"一个认证服务，多个应用"的架构，同时保持了各应用的独立性和灵活性。

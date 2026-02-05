# 简化的两阶段开发路线图

## 一、简化要点

### 1.1 核心简化决策

| 组件 | 原设计 | 简化后 | 说明 |
|------|--------|--------|------|
| **Muniu 业务表** | 新建 muniu_* 表 | ❌ 不需要 | 复用现有 PC 端表 |
| **OpenClaw 业务表** | hosts + nodes + sensor_data | ✅ 只需 hosts | nodes 和 sensor_data 后续实现 |
| **路由组织** | (muniu) + (openclaw) | mobile + openclaw | 更清晰的路由前缀 |
| **Gateway URL** | 单一配置 | 支持按 host 配置 + 默认生成规则 | 灵活性更高 |

### 1.2 数据库设计（最小化）

```sql
-- ==================== 认证表（Better Auth，已有）====================
users          -- 用户表
sessions       -- 会话表
accounts       -- OAuth 账号关联表

-- ==================== Muniu 业务表（复用现有，不新建）================----
-- 直接使用 muniu PC 端的现有表：
-- threads, messages, agents, workflows 等

-- ==================== OpenClaw 业务表（只新建一个）====================
openclaw_hosts -- OpenClaw 主机表（Gateway 实例）

-- 后续阶段 2 再添加：
-- openclaw_nodes        -- 节点表
-- openclaw_sensor_data  -- 传感器数据表
```

### 1.3 路由结构

```
现有 Muniu PC 端路由（保持不变）:
  /                  → PC 端首页
  /chat              → 聊天界面
  /market            → Agent 市场

新增移动端路由:
  /mobile/*          → Muniu H5
  /openclaw/*        → OpenClaw H5

示例:
  /mobile            → Muniu H5 首页
  /mobile/chat       → Muniu H5 聊天
  /openclaw          → OpenClaw H5 首页
  /openclaw/hosts    → OpenClaw H5 主机管理
```

---

## 二、简化后的目录结构

```
lobehub/
├── muniu/                                          # 主项目
│   ├── src/
│   │   ├── app/                                    # Next.js App Router
│   │   │   │
│   │   │   ├── (pc)/                              # PC 端（现有，保持不变）
│   │   │   │   ├── page.tsx
│   │   │   │   ├── chat/
│   │   │   │   └── market/
│   │   │   │
│   │   │   ├── mobile/                            # ⭐ Muniu H5 移动端
│   │   │   │   ├── layout.tsx                     # 移动端布局
│   │   │   │   ├── page.tsx                       # 首页: /mobile
│   │   │   │   ├── chat/                          # 聊天: /mobile/chat
│   │   │   │   │   ├── page.tsx                   # 聊天列表
│   │   │   │   │   └── [id]/
│   │   │   │   │       └── page.tsx               # 聊天详情
│   │   │   │   ├── agents/                        # Agent: /mobile/agents
│   │   │   │   │   └── page.tsx
│   │   │   │   └── profile/                       # 个人中心: /mobile/profile
│   │   │   │       └── page.tsx
│   │   │   │
│   │   │   ├── openclaw/                          # ⭐ OpenClaw H5 移动端
│   │   │   │   ├── layout.tsx                     # OpenClaw 布局
│   │   │   │   ├── page.tsx                       # 首页: /openclaw
│   │   │   │   ├── hosts/                         # 主机管理: /openclaw/hosts
│   │   │   │   │   ├── page.tsx                   # 主机列表
│   │   │   │   │   └── [id]/
│   │   │   │   │       ├── page.tsx               # 主机详情
│   │   │   │   │       ├── overview/              # 概览
│   │   │   │   │       │   └── page.tsx
│   │   │   │   │       └── settings/              # 设置
│   │   │   │   │           └── page.tsx
│   │   │   │   └── profile/                       # 个人中心: /openclaw/profile
│   │   │   │       └── page.tsx
│   │   │   │
│   │   │   ├── api/                               # API 路由
│   │   │   │   │
│   │   │   │   ├── auth/                          # Better Auth（现有）
│   │   │   │   │   ├── [...]/auth.ts
│   │   │   │   │   └── signin/
│   │   │   │   │       ├── wechat/route.ts        # 微信登录
│   │   │   │   │       ├── google/route.ts
│   │   │   │   │       └── github/route.ts
│   │   │   │   │
│   │   │   │   └── openclaw/                      # ⭐ OpenClaw 业务 API
│   │   │   │       ├── user/
│   │   │   │       │   ├── hosts/
│   │   │   │       │   │   ├── route.ts           # GET/POST hosts
│   │   │   │       │   │   └── [id]/
│   │   │   │       │   │       ├── route.ts       # GET/PUT/DELETE host
│   │   │   │       │   │       ├── connect/
│   │   │   │       │   │       │   └── route.ts   # POST 连接测试
│   │   │   │       │   │       └── default/
│   │   │   │       │   │           └── route.ts   # POST 设置默认主机
│   │   │   │       │       └── settings/
│   │   │   │       │           └── route.ts       # GET/PUT 用户设置
│   │   │   │       │
│   │   │   │       └── gateway/
│   │   │   │           └── proxy/
│   │   │   │               └── route.ts          # POST 代理 Gateway 请求
│   │   │   │
│   │   │   └── layout.tsx                         # 根布局
│   │   │
│   │   ├── components/                            # 组件
│   │   │   ├── mobile/                            # ⭐ 移动端通用组件
│   │   │   │   ├── MobileLayout.tsx               # 移动端布局
│   │   │   │   ├── MobileHeader.tsx               # 移动端头部
│   │   │   │   ├── MobileTabBar.tsx               # 底部导航栏
│   │   │   │   └── PullToRefresh.tsx              # 下拉刷新
│   │   │   │
│   │   │   ├── openclaw/                          # ⭐ OpenClaw 组件
│   │   │   │   ├── HostList.tsx                   # 主机列表
│   │   │   │   ├── HostCard.tsx                   # 主机卡片
│   │   │   │   ├── HostForm.tsx                   # 主机表单
│   │   │   │   ├── HostStatus.tsx                 # 主机状态
│   │   │   │   └── GatewayConnection.tsx          # Gateway 连接状态
│   │   │   │
│   │   │   └── shared/                            # 共享组件
│   │   │       ├── auth/
│   │   │       │   ├── SignInModal.tsx            # 登录弹窗
│   │   │       │   ├── WeChatQRCode.tsx           # 微信扫码
│   │   │       │   └── OAuthButtons.tsx           # OAuth 按钮
│   │   │       └── common/
│   │   │           ├── Button.tsx
│   │   │           ├── Input.tsx
│   │   │           └── Modal.tsx
│   │   │
│   │   ├── services/                              # 服务层
│   │   │   ├── auth/                              # 认证服务（现有）
│   │   │   │   └── client.ts
│   │   │   │
│   │   │   └── openclaw/                          # ⭐ OpenClaw 服务
│   │   │       ├── hosts.ts                       # Host API
│   │   │       ├── gateway.ts                     # Gateway WebSocket
│   │   │       └── types.ts                       # 类型定义
│   │   │
│   │   ├── stores/                                # Zustand 状态管理
│   │   │   └── openclaw/                          # ⭐ OpenClaw stores
│   │   │       ├── hostStore.ts                   # 主机状态
│   │   │       └── gatewayStore.ts                # Gateway 连接状态
│   │   │
│   │   ├── server/                                # 服务端代码
│   │   │   ├── auth/                              # 认证服务（现有）
│   │   │   │   └── config.ts
│   │   │   │
│   │   │   ├── db/                                # 数据库
│   │   │   │   ├── schema.ts                      # ⭐ 简化的 schema
│   │   │   │   └── index.ts
│   │   │   │
│   │   │   └── services/                          # 业务服务
│   │   │       └── openclaw/                      # ⭐ OpenClaw 服务
│   │   │           ├── hostService.ts             # 主机管理
│   │   │           └── gatewayService.ts          # Gateway 服务
│   │   │
│   │   ├── hooks/                                 # React Hooks
│   │   │   ├── shared/                            # 共享 hooks（现有）
│   │   │   │   ├── useSession.ts
│   │   │   │   └── useUser.ts
│   │   │   │
│   │   │   └── openclaw/                          # ⭐ OpenClaw hooks
│   │   │       ├── useHosts.ts
│   │   │       ├── useGateway.ts
│   │   │       └── useDefaultHost.ts
│   │   │
│   │   ├── types/                                 # 类型定义
│   │   │   └── openclaw/                          # ⭐ OpenClaw 类型
│   │   │       └── host.ts
│   │   │
│   │   ├── utils/                                 # 工具函数
│   │   │   └── openclaw/                          # ⭐ OpenClaw 工具
│   │   │       ├── gatewayUrlGenerator.ts         # Gateway URL 生成器
│   │   │       └── validators.ts                  # 验证器
│   │   │
│   │   ├── config/                                # 配置
│   │   │   ├── app.ts                             # 应用配置
│   │   │   └── openclaw.ts                        # ⭐ OpenClaw 配置
│   │   │
│   │   └── lib/                                   # 第三方库配置（现有）
│   │       └── db.ts
│   │
│   ├── drizzle/                                   # 数据库迁移
│   │   └── 0001_openclaw_hosts.sql               # ⭐ 只需一个迁移文件
│   │
│   ├── middleware.ts                              # Next.js 中间件
│   ├── next.config.js
│   ├── package.json
│   ├── tsconfig.json
│   ├── drizzle.config.ts
│   └── .env.local
│
├── packages/                                     # 共享包
│   └── mobile-shared-h5/                         # ⭐ H5 移动端共享代码
│       ├── src/
│       │   ├── hooks/
│       │   │   ├── useViewport.ts                # 视口检测
│       │   │   └── useResponsive.ts              # 响应式
│       │   ├── components/
│       │   │   ├── MobileHeader.tsx
│       │   │   └── MobileTabBar.tsx
│       │   └── styles/
│       │       └── global.css
│       └── package.json
│
└── docs/                                         # 文档
    └── simplified-code-structure.md             # 本文档
```

---

## 三、数据库 Schema（最小化）

### 3.1 openclaw_hosts 表设计

```typescript
// muniu/src/server/db/schema.ts
import { pgTable, uuid, varchar, text, boolean, timestamp, index } from 'drizzle-orm/pg-core';

// ==================== Better Auth 表（已有，不动）====================
// users, sessions, accounts

// ==================== Muniu 业务表（复用现有，不新建）====================
// 直接使用现有的 threads, messages, agents 等表

// ==================== OpenClaw 业务表（只新建一个）====================
export const openclawHosts = pgTable('openclaw_hosts', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references('users', { onDelete: 'cascade' }),

  // 基本信息
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description'),
  isDefault: boolean('is_default').default(false), // 是否为默认主机

  // Gateway 连接配置
  gatewayWsUrl: text('gateway_ws_url').notNull(), // WebSocket 地址，如: wss://gateway.example.com/ws
  gatewayApiUrl: text('gateway_api_url'),         // API 地址（可选），如: https://gateway.example.com/api

  // 认证信息（加密存储）
  authToken: text('auth_token'),                  // Bearer token
  authPassword: text('auth_password'),            // 密码认证（二选一）

  // 状态信息
  status: varchar('status', { length: 20 }).default('offline'), // 'online', 'offline', 'error'
  lastConnectedAt: timestamp('last_connected_at'),
  lastError: text('last_error'),

  // 统计信息（为后续 node 功能预留）
  nodeCount: integer('node_count').default(0),     // 连接的节点数量

  // 时间戳
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
}, (table) => ({
  userIdIdx: index('idx_openclaw_hosts_user_id').on(table.userId),
  statusIdx: index('idx_openclaw_hosts_status').on(table.status),
  isDefaultIdx: index('idx_openclaw_hosts_is_default').on(table.isDefault),
}));
```

### 3.2 数据库迁移

```sql
-- drizzle/0001_openclaw_hosts.sql

CREATE TABLE openclaw_hosts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  name VARCHAR(100) NOT NULL,
  description TEXT,
  is_default BOOLEAN DEFAULT FALSE,

  gateway_ws_url TEXT NOT NULL,
  gateway_api_url TEXT,

  auth_token TEXT,
  auth_password TEXT,

  status VARCHAR(20) DEFAULT 'offline',
  last_connected_at TIMESTAMP,
  last_error TEXT,

  node_count INTEGER DEFAULT 0,

  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 索引
CREATE INDEX idx_openclaw_hosts_user_id ON openclaw_hosts(user_id);
CREATE INDEX idx_openclaw_hosts_status ON openclaw_hosts(status);
CREATE INDEX idx_openclaw_hosts_is_default ON openclaw_hosts(is_default);
```

---

## 四、Gateway URL 配置策略

### 4.1 配置方式

```typescript
// muniu/src/utils/openclaw/gatewayUrlGenerator.ts

/**
 * Gateway URL 生成规则
 */
export interface GatewayUrlConfig {
  userId: string;
  hostId?: string;
  customUrl?: string;
}

/**
 * Gateway URL 生成器
 */
export class GatewayUrlGenerator {
  /**
   * 默认 Gateway URL 规则
   *
   * 规则: wss://{user_id}.gateway.openclaw.example.com/ws
   *
   * 示例:
   *   用户 ID: 123e4567-e89b-12d3-a456-426614174000
   *   生成 URL: wss://123e4567.gateway.openclaw.example.com/ws
   */
  static generateDefaultUrl(config: GatewayUrlConfig): string {
    const { userId, customUrl } = config;

    // 如果提供了自定义 URL，直接使用
    if (customUrl) {
      return customUrl;
    }

    // 否则按规则生成
    // 简化用户 ID（只取前 8 位）
    const shortUserId = userId.substring(0, 8);

    return `wss://${shortUserId}.gateway.openclaw.example.com/ws`;
  }

  /**
   * 验证 Gateway URL 格式
   */
  static validateUrl(url: string): boolean {
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'wss:' || parsed.protocol === 'ws:';
    } catch {
      return false;
    }
  }

  /**
   * 从 Gateway URL 提取 API URL
   *
   * wss://gateway.example.com/ws
   *   ↓
   * https://gateway.example.com/api
   */
  static deriveApiUrl(wsUrl: string): string {
    try {
      const url = new URL(wsUrl);
      const protocol = url.protocol === 'wss:' ? 'https:' : 'http:';
      return `${protocol}//${url.host}/api`;
    } catch {
      return '';
    }
  }
}
```

### 4.2 用户注册时创建默认 Host

```typescript
// muniu/src/server/services/openclaw/hostService.ts

import { db } from '@/server/db';
import { openclawHosts } from '@/server/db/schema';
import { GatewayUrlGenerator } from '@/utils/openclaw/gatewayUrlGenerator';

export class HostService {
  /**
   * 为新用户创建默认 Host
   *
   * 在用户注册时自动调用
   */
  async createDefaultHost(userId: string, name?: string) {
    const defaultGatewayUrl = GatewayUrlGenerator.generateDefaultUrl({
      userId,
    });

    const [host] = await db.insert(openclawHosts)
      .values({
        id: crypto.randomUUID(),
        userId,
        name: name || 'My OpenClaw Gateway',
        description: 'Default Gateway host',
        isDefault: true,
        gatewayWsUrl: defaultGatewayUrl,
        gatewayApiUrl: GatewayUrlGenerator.deriveApiUrl(defaultGatewayUrl),
        status: 'offline',
        nodeCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    return host;
  }

  /**
   * 获取用户的默认 Host
   */
  async getDefaultHost(userId: string) {
    const host = await db.query.openclawHosts.findFirst({
      where: and(
        eq(openclawHosts.userId, userId),
        eq(openclawHosts.isDefault, true)
      ),
    });

    return host;
  }

  /**
   * 创建自定义 Host
   */
  async createHost(userId: string, data: {
    name: string;
    description?: string;
    gatewayWsUrl: string;
    authToken?: string;
    authPassword?: string;
  }) {
    // 验证 URL
    if (!GatewayUrlGenerator.validateUrl(data.gatewayWsUrl)) {
      throw new Error('Invalid Gateway WebSocket URL');
    }

    const [host] = await db.insert(openclawHosts)
      .values({
        id: crypto.randomUUID(),
        userId,
        name: data.name,
        description: data.description,
        isDefault: false,
        gatewayWsUrl: data.gatewayWsUrl,
        gatewayApiUrl: GatewayUrlGenerator.deriveApiUrl(data.gatewayWsUrl),
        authToken: data.authToken,
        authPassword: data.authPassword,
        status: 'offline',
        nodeCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    return host;
  }
}

export const hostService = new HostService();
```

### 4.3 在用户注册时自动创建默认 Host

```typescript
// muniu/src/app/api/auth/sign-up/route.ts

import { auth } from '@/server/auth/config';
import { hostService } from '@/server/services/openclaw/hostService';

export async function POST(request: NextRequest) {
  const body = await request.json();

  // 1. 创建用户（Better Auth）
  const result = await auth.api.signUp({
    body,
    headers: request.headers,
  });

  if (result.error) {
    return NextResponse.json(result, { status: 400 });
  }

  // 2. 为 OpenClaw 用户创建默认 Host
  try {
    await hostService.createDefaultHost(
      result.user.id,
      `${result.user.name}'s Gateway`
    );
  } catch (error) {
    console.error('Failed to create default host:', error);
    // 不影响注册流程，只记录错误
  }

  return NextResponse.json(result);
}
```

---

## 五、关键代码实现

### 5.1 Host API 路由

```typescript
// muniu/src/app/api/openclaw/user/hosts/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/server/auth/config';
import { db } from '@/server/db';
import { openclawHosts } from '@/server/db/schema';
import { eq, desc, and } from 'drizzle-orm';

/**
 * GET /api/openclaw/user/hosts
 * 获取用户的主机列表
 */
export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const hosts = await db.query.openclawHosts.findMany({
    where: eq(openclawHosts.userId, session.user.id),
    orderBy: [desc(openclawHosts.isDefault), desc(openclawHosts.createdAt)],
  });

  return NextResponse.json({ hosts });
}

/**
 * POST /api/openclaw/user/hosts
 * 创建新主机
 */
export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { name, description, gatewayWsUrl, authToken, authPassword } = body;

  // 验证必填字段
  if (!name || !gatewayWsUrl) {
    return NextResponse.json(
      { error: 'Missing required fields: name, gatewayWsUrl' },
      { status: 400 }
    );
  }

  // 验证 URL 格式
  try {
    const url = new URL(gatewayWsUrl);
    if (url.protocol !== 'wss:' && url.protocol !== 'ws:') {
      return NextResponse.json(
        { error: 'Invalid WebSocket URL protocol' },
        { status: 400 }
      );
    }
  } catch {
    return NextResponse.json(
      { error: 'Invalid WebSocket URL format' },
      { status: 400 }
    );
  }

  const [host] = await db.insert(openclawHosts)
    .values({
      id: crypto.randomUUID(),
      userId: session.user.id,
      name,
      description,
      isDefault: false,
      gatewayWsUrl,
      gatewayApiUrl: gatewayWsUrl.replace('ws://', 'http://').replace('wss://', 'https://').replace('/ws', '/api'),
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

```typescript
// muniu/src/app/api/openclaw/user/hosts/[id]/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/server/auth/config';
import { db } from '@/server/db';
import { openclawHosts } from '@/server/db/schema';
import { eq, and } from 'drizzle-orm';

/**
 * GET /api/openclaw/user/hosts/[id]
 * 获取主机详情
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth.api.getSession({
    headers: request.headers,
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

/**
 * PUT /api/openclaw/user/hosts/[id]
 * 更新主机配置
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { name, description, gatewayWsUrl, authToken, authPassword } = body;

  const updateData: any = {
    updatedAt: new Date(),
  };

  if (name) updateData.name = name;
  if (description !== undefined) updateData.description = description;
  if (gatewayWsUrl) {
    updateData.gatewayWsUrl = gatewayWsUrl;
    updateData.gatewayApiUrl = gatewayWsUrl
      .replace('ws://', 'http://')
      .replace('wss://', 'https://')
      .replace('/ws', '/api');
  }
  if (authToken !== undefined) updateData.authToken = authToken;
  if (authPassword !== undefined) updateData.authPassword = authPassword;

  const [host] = await db.update(openclawHosts)
    .set(updateData)
    .where(and(
      eq(openclawHosts.id, params.id),
      eq(openclawHosts.userId, session.user.id)
    ))
    .returning();

  return NextResponse.json({ host });
}

/**
 * DELETE /api/openclaw/user/hosts/[id]
 * 删除主机（不能删除默认主机）
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // 检查是否为默认主机
  const host = await db.query.openclawHosts.findFirst({
    where: and(
      eq(openclawHosts.id, params.id),
      eq(openclawHosts.userId, session.user.id)
    ),
  });

  if (!host) {
    return NextResponse.json({ error: 'Host not found' }, { status: 404 });
  }

  if (host.isDefault) {
    return NextResponse.json(
      { error: 'Cannot delete default host' },
      { status: 400 }
    );
  }

  await db.delete(openclawHosts)
    .where(and(
      eq(openclawHosts.id, params.id),
      eq(openclawHosts.userId, session.user.id)
    ));

  return NextResponse.json({ success: true });
}
```

```typescript
// muniu/src/app/api/openclaw/user/hosts/[id]/connect/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/server/auth/config';
import { db } from '@/server/db';
import { openclawHosts } from '@/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { gatewayService } from '@/server/services/openclaw/gatewayService';

/**
 * POST /api/openclaw/user/hosts/[id]/connect
 * 测试连接到 Gateway
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth.api.getSession({
    headers: request.headers,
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

  try {
    // 尝试连接到 Gateway
    await gatewayService.connect(host.id, host.gatewayWsUrl, host.authToken || '');

    // 更新主机状态
    await db.update(openclawHosts)
      .set({
        status: 'online',
        lastConnectedAt: new Date(),
        lastError: null,
        updatedAt: new Date(),
      })
      .where(eq(openclawHosts.id, host.id));

    return NextResponse.json({
      success: true,
      status: 'online',
      message: 'Successfully connected to Gateway',
    });
  } catch (error: any) {
    // 更新错误状态
    await db.update(openclawHosts)
      .set({
        status: 'error',
        lastError: error.message,
        updatedAt: new Date(),
      })
      .where(eq(openclawHosts.id, host.id));

    return NextResponse.json(
      {
        success: false,
        status: 'error',
        message: error.message,
      },
      { status: 500 }
    );
  }
}
```

### 5.2 Gateway 服务（简化版）

```typescript
// muniu/src/server/services/openclaw/gatewayService.ts

import { WebSocket } from 'ws';

export interface GatewayMessage {
  type: string;
  payload: any;
}

export class GatewayService {
  private connections = new Map<string, WebSocket>();

  /**
   * 连接到 Gateway
   */
  async connect(hostId: string, gatewayWsUrl: string, authToken?: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const headers: Record<string, string> = {};

      if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
      }

      const ws = new WebSocket(gatewayWsUrl, { headers });

      ws.on('open', () => {
        console.log(`✅ Connected to Gateway: ${hostId}`);
        this.connections.set(hostId, ws);
        resolve();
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
  private handleMessage(hostId: string, data: Buffer) {
    try {
      const message: GatewayMessage = JSON.parse(data.toString());

      switch (message.type) {
        case 'ping':
          // 响应心跳
          this.sendCommand(hostId, { type: 'pong', payload: {} });
          break;
        case 'status_update':
          // 处理状态更新
          console.log(`Gateway ${hostId} status update:`, message.payload);
          break;
        default:
          console.log(`Gateway ${hostId} message:`, message);
      }
    } catch (error) {
      console.error('Failed to handle Gateway message:', error);
    }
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

export const gatewayService = new GatewayService();
```

### 5.3 前端组件示例

```typescript
// muniu/src/components/openclaw/HostList.tsx

'use client';

import { useEffect, useState } from 'react';
import { useSession } from '@/hooks/shared/useSession';
import { useHosts } from '@/hooks/openclaw/useHosts';

export function HostList() {
  const { data: session } = useSession();
  const { hosts, loading, error, fetchHosts, createHost, deleteHost } = useHosts();
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    if (session?.user) {
      fetchHosts();
    }
  }, [session]);

  if (loading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>Error: {error}</div>;
  }

  return (
    <div className="host-list">
      <div className="host-list-header">
        <h2>My Gateways</h2>
        <button onClick={() => setShowAddForm(true)}>
          + Add Gateway
        </button>
      </div>

      <div className="host-list-items">
        {hosts?.map((host) => (
          <HostCard
            key={host.id}
            host={host}
            onDelete={() => deleteHost(host.id)}
          />
        ))}
      </div>

      {showAddForm && (
        <AddHostForm
          onClose={() => setShowAddForm(false)}
          onSubmit={async (data) => {
            await createHost(data);
            setShowAddForm(false);
          }}
        />
      )}
    </div>
  );
}

function HostCard({ host, onDelete }: { host: any; onDelete: () => void }) {
  return (
    <div className="host-card">
      <div className="host-info">
        <h3>{host.name}</h3>
        <p>{host.description}</p>
        <div className="host-status">
          <span className={`status-indicator ${host.status}`} />
          {host.status}
        </div>
        <p className="host-url">{host.gatewayWsUrl}</p>
      </div>

      <div className="host-actions">
        <button>Connect</button>
        <button>Settings</button>
        {!host.isDefault && (
          <button onClick={onDelete}>Delete</button>
        )}
      </div>
    </div>
  );
}

function AddHostForm({ onClose, onSubmit }: {
  onClose: () => void;
  onSubmit: (data: any) => void;
}) {
  const [name, setName] = useState('');
  const [gatewayUrl, setGatewayUrl] = useState('');

  return (
    <div className="add-host-form">
      <h3>Add New Gateway</h3>

      <input
        type="text"
        placeholder="Gateway Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <input
        type="text"
        placeholder="WebSocket URL (wss://...)"
        value={gatewayUrl}
        onChange={(e) => setGatewayUrl(e.target.value)}
      />

      <div className="form-actions">
        <button onClick={onClose}>Cancel</button>
        <button onClick={() => onSubmit({ name, gatewayWsUrl: gatewayUrl })}>
          Add
        </button>
      </div>
    </div>
  );
}
```

### 5.4 Hooks 示例

```typescript
// muniu/src/hooks/openclaw/useHosts.ts

import { useState, useCallback } from 'react';
import { useSession } from '@/hooks/shared/useSession';

export function useHosts() {
  const { data: session } = useSession();
  const [hosts, setHosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchHosts = useCallback(async () => {
    if (!session?.user) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/openclaw/user/hosts');
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch hosts');
      }

      setHosts(data.hosts);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [session]);

  const createHost = useCallback(async (data: any) => {
    if (!session?.user) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/openclaw/user/hosts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create host');
      }

      await fetchHosts();
      return result.host;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [session, fetchHosts]);

  const deleteHost = useCallback(async (hostId: string) => {
    if (!session?.user) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/openclaw/user/hosts/${hostId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete host');
      }

      await fetchHosts();
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [session, fetchHosts]);

  return {
    hosts,
    loading,
    error,
    fetchHosts,
    createHost,
    deleteHost,
  };
}
```

---

## 六、环境变量配置

```bash
# muniu/.env.local

# 应用配置
NEXT_PUBLIC_APP_URL=https://muniu.example.com
NODE_ENV=development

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

# Cookie 配置（支持跨域）
COOKIE_DOMAIN=.example.com

# OpenClaw 配置
NEXT_PUBLIC_OPENCLAW_DEFAULT_GATEWAY_PATTERN=wss://{user_id}.gateway.openclaw.example.com/ws
GATEWAY_CONNECTION_TIMEOUT=30000
GATEWAY_MAX_RETRIES=3
```

---

## 七、阶段 2 拆分准备

### 7.1 拆分后的结构（简化版）

```
lobehub/
├── apps/
│   ├── shared-auth-server/          # 认证服务
│   │   └── (只包含 Better Auth)
│   │
│   ├── muniu-app/                   # Muniu 业务服务
│   │   ├── src/app/
│   │   │   ├── (pc)/                # PC 端（现有）
│   │   │   └── mobile/              # H5 端
│   │   └── (使用现有数据库，不新建表)
│   │
│   ├── openclaw-app/                # OpenClaw 业务服务
│   │   ├── src/app/
│   │   │   └── openclaw/            # OpenClaw H5
│   │   ├── src/server/db/
│   │   │   └── schema.ts            # 只包含 openclaw_hosts
│   │   └── src/server/services/
│   │       └── gateway.ts           # Gateway WebSocket 服务
│   │
│   └── muniu-openclaw-app/          # 集成应用（新增）
│       └── src/app/
│           └── mobile/              # 集成 H5
│               ├── chat/            # Muniu 功能
│               └── hosts/           # OpenClaw 功能
│
└── packages/
    └── mobile-shared-h5/             # 移动端共享代码
```

---

## 八、总结

### 8.1 简化前后对比

| 项目 | 原设计 | 简化后 | 减少量 |
|------|--------|--------|--------|
| **数据库表** | 8+ 张 | 1 张 | -87% ⭐ |
| **API 路由** | 20+ 个 | 8 个 | -60% ⭐ |
| **代码文件** | ~100 个 | ~40 个 | -60% ⭐ |
| **开发时间** | 3-4 周 | 1.5-2 周 | -50% ⭐ |

### 8.2 核心简化点

1. **Muniu 复用现有表**：不新建 muniu_* 表，直接使用 PC 端的 threads、messages 等
2. **OpenClaw 只保留 host**：nodes 和 sensor_data 后续实现
3. **路由简化**：mobile + openclaw，清晰明了
4. **Gateway URL 灵活配置**：支持自定义 + 默认规则生成

### 8.3 开发优先级（简化版）

**Week 1: 基础 + Muniu H5**
- [ ] 数据库迁移（只需 openclaw_hosts 表）
- [ ] Better Auth + 微信登录
- [ ] Mobile 路由布局
- [ ] Muniu H5 基础页面

**Week 2: OpenClaw H5**
- [ ] OpenClaw 路由布局
- [ ] Host 管理 API
- [ ] Host 列表和详情页面
- [ ] Gateway 连接测试

这个简化设计能够在 **1.5-2 周** 内完成核心功能，同时为后续扩展预留了充分的灵活性！

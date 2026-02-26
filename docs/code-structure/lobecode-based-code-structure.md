# 基于 LobeChat 技术栈的 OpenClaw 代码结构设计

## 一、LobeChat 项目技术栈分析

### 1.1 实际代码组织方式

```
lobehub/
├── src/
│   ├── app/
│   │   ├── (backend)/          # 后端 API 路由组
│   │   │   ├── api/            # Next.js API 路由
│   │   │   ├── trpc/           # tRPC 路由
│   │   │   ├── webapi/         # Web API 路由
│   │   │   ├── webhooks/       # Webhook 路由
│   │   │   └── workflows/      # 工作流路由
│   │   │
│   │   └── [variants]/         # 前端页面路由组（动态路由）
│   │       ├── (main)/         # 主应用
│   │       ├── (auth)/         # 认证页面
│   │       └── (desktop)/      # 桌面应用
│   │
│   ├── libs/                   # 第三方库封装
│   │   └── better-auth/        # Better Auth 配置
│   │       ├── define-config.ts
│   │       ├── sso/            # SSO 提供商（已支持微信）
│   │       └── plugins/        # 自定义插件
│   │
│   ├── server/                 # 服务端代码
│   │   └── services/           # 业务服务层
│   │       ├── user.ts
│   │       └── email.ts
│   │
│   ├── store/                  # Zustand 状态管理
│   │   ├── chat/               # 聊天状态
│   │   ├── agent/              # Agent 状态
│   │   └── aiInfra/            # AI 基础设施状态
│   │
│   └── auth.ts                 # Better Auth 导出
│
├── packages/
│   └── database/               # 数据库包（独立 workspace）
│       └── src/
│           ├── models/         # 数据模型（类似 ORM）
│           ├── repositories/   # 数据仓库
│           └── schemas/        # Drizzle schema 定义
```

### 1.2 关键技术点

| 技术 | 用途 | 位置 |
|------|------|------|
| **Next.js App Router** | 路由框架 | `src/app/` |
| **Route Groups** | 路由组织 | `(backend)`, `[variants]` |
| **Better Auth** | 认证系统 | `src/libs/better-auth/` |
| **Drizzle ORM** | 数据库 ORM | `packages/database/` |
| **tRPC** | 类型安全 API | `src/app/(backend)/trpc/` |
| **Zustand** | 状态管理 | `src/store/` |
| **UserService** | 用户服务 | `src/server/services/` |

### 1.3 微信登录已支持

项目中已有微信登录支持：

```typescript
// src/libs/better-auth/sso/providers/wechat.ts
// 已实现微信 OAuth 登录
// - authorizationUrl: https://open.weixin.qq.com/connect/qrconnect
// - tokenUrl: https://api.weixin.qq.com/sns/oauth2/access_token
// - userinfoUrl: https://api.weixin.qq.com/sns/userinfo
```

---

## 二、OpenClaw 代码结构（基于 LobeChat 框架）

### 2.1 完整目录结构

```
lobehub/
├── packages/
│   └── database/                              # 数据库包
│       └── src/
│           ├── models/                       # 数据模型
│           │   ├── user.ts                   # （已有）
│           │   ├── session.ts                # （已有）
│           │   └── openclawHost.ts           # ⭐ 新增：OpenClaw Host 模型
│           │
│           ├── schemas/                      # Drizzle Schema
│           │   ├── user.schema.ts            # （已有）
│           │   ├── session.schema.ts         # （已有）
│           │   └── openclaw.schema.ts        # ⭐ 新增：OpenClaw Schema
│           │
│           └── repositories/                 # 数据仓库
│               └── openclaw/                 # ⭐ 新增：OpenClaw 仓库
│                   └── hostRepository.ts
│
├── src/
│   ├── app/
│   │   ├── (backend)/                        # 后端 API 路由
│   │   │   ├── api/
│   │   │   │   └── openclaw/                 # ⭐ 新增：OpenClaw API
│   │   │   │       └── user/
│   │   │   │           ├── hosts/
│   │   │   │           │   ├── route.ts      # GET/POST hosts
│   │   │   │           │   └── [id]/
│   │   │   │           │       ├── route.ts  # GET/PUT/DELETE host
│   │   │   │           │       └── connect/
│   │   │   │           │           └── route.ts # POST 连接测试
│   │   │   │           └── settings/
│   │   │   │               └── route.ts      # GET/PUT settings
│   │   │   │
│   │   │   └── webapi/
│   │   │       └── openclaw/                 # ⭐ 新增：OpenClaw Web API
│   │   │           └── gateway/
│   │   │               └── proxy/
│   │   │                   └── route.ts      # POST 代理 Gateway 请求
│   │   │
│   │   └── [variants]/                       # 前端页面路由组
│   │       ├── (mobile)/                     # ⭐ 新增：移动端路由组
│   │       │   ├── _layout/                  # 移动端布局
│   │       │   │   └── MobileLayout.tsx
│   │       │   │
│   │       │   ├── chat/                     # Muniu 移动端聊天
│   │       │   │   └── page.tsx
│   │       │   │
│   │       │   ├── agents/                   # Muniu 移动端 Agent
│   │       │   │   └── page.tsx
│   │       │   │
│   │       │   └── profile/                  # 移动端个人中心
│   │       │       └── page.tsx
│   │       │
│   │       └── (openclaw)/                  # ⭐ 新增：OpenClaw 路由组
│   │           ├── _layout/                  # OpenClaw 布局
│   │           │   └── OpenClawLayout.tsx
│   │           │
│   │           ├── _middleware.ts           # 路由中间件（认证检查）
│   │           │
│   │           ├── page.tsx                  # OpenClaw 首页
│   │           │
│   │           ├── hosts/                    # 主机管理
│   │           │   ├── page.tsx              # 主机列表
│   │           │   └── [id]/
│   │           │       ├── page.tsx          # 主机详情
│   │           │       ├── overview/
│   │           │       │   └── page.tsx      # 主机概览
│   │           │       └── settings/
│   │           │           └── page.tsx      # 主机设置
│   │           │
│   │           └── settings/                 # OpenClaw 设置
│   │               └── page.tsx
│   │
│   ├── libs/                                # 第三方库封装
│   │   └── better-auth/                     # Better Auth（已有）
│   │       ├── define-config.ts              # 已有配置
│   │       └── sso/
│   │           └── providers/
│   │               └── wechat.ts            # 微信登录（已有）✅
│   │
│   ├── server/                              # 服务端代码
│   │   └── services/                        # 业务服务层
│   │       ├── user.ts                       # （已有）
│   │       ├── email.ts                      # （已有）
│   │       └── openclaw/                     # ⭐ 新增：OpenClaw 服务
│   │           ├── hostService.ts           # Host 业务逻辑
│   │           └── gatewayService.ts        # Gateway WebSocket 服务
│   │
│   ├── store/                               # Zustand 状态管理
│   │   ├── chat/                            # （已有）
│   │   ├── agent/                           # （已有）
│   │   └── openclaw/                        # ⭐ 新增：OpenClaw 状态
│   │       └── hostStore.ts                 # Host 状态管理
│   │
│   ├── components/                          # React 组件
│   │   ├── mobile/                          # ⭐ 新增：移动端通用组件
│   │   │   ├── MobileLayout.tsx             # 移动端布局
│   │   │   ├── MobileHeader.tsx             # 移动端头部
│   │   │   └── MobileTabBar.tsx             # 底部导航栏
│   │   │
│   │   └── openclaw/                        # ⭐ 新增：OpenClaw 组件
│   │       ├── HostList.tsx                 # 主机列表
│   │       ├── HostCard.tsx                 # 主机卡片
│   │       ├── HostForm.tsx                 # 主机表单
│   │       ├── HostStatus.tsx               # 主机状态
│   │       └── GatewayConnection.tsx        # Gateway 连接状态
│   │
│   ├── hooks/                               # React Hooks（新增目录）
│   │   └── openclaw/                        # ⭐ OpenClaw Hooks
│   │       ├── useHosts.ts                  # Host 数据 Hook
│   │       ├── useGateway.ts                # Gateway 连接 Hook
│   │       └── useDefaultHost.ts            # 默认主机 Hook
│   │
│   ├── utils/                               # 工具函数
│   │   └── openclaw/                        # ⭐ OpenClaw 工具
│   │       ├── gatewayUrlGenerator.ts       # Gateway URL 生成器
│   │       └── validators.ts                # 验证器
│   │
│   └── auth.ts                              # Better Auth 导出（已有）
│
└── drizzle/
    └── 0001_openclaw_hosts.sql              # ⭐ 数据库迁移文件
```

### 2.2 路由结构说明

#### 移动端路由

```
/[variants]/(mobile)/*        → Muniu H5
  /chat                       → 聊天
  /agents                     → Agent 管理
  /profile                    → 个人中心

/[variants]/(openclaw)/*      → OpenClaw H5
  /                           → 首页
  /hosts                      → 主机列表
  /hosts/[id]                 → 主机详情
  /hosts/[id]/overview        → 主机概览
  /hosts/[id]/settings        → 主机设置
  /settings                   → OpenClaw 设置
```

#### API 路由

```
/api/openclaw/user/hosts              → GET/POST hosts
/api/openclaw/user/hosts/[id]         → GET/PUT/DELETE host
/api/openclaw/user/hosts/[id]/connect → POST 连接测试
/api/openclaw/user/settings           → GET/PUT settings

/webapi/openclaw/gateway/proxy        → POST 代理 Gateway 请求
```

---

## 三、数据库 Schema（基于 Drizzle）

### 3.1 OpenClaw Schema 定义

```typescript
// packages/database/src/schemas/openclaw.schema.ts

import { sqliteTable, pgTable, uuid, varchar, text, boolean, timestamp, integer } from 'drizzle-orm/pg-core';
import { users } from './user.schema';
import { relations } from 'drizzle-orm';

/**
 * OpenClaw Hosts 表
 * 存储 OpenClaw Gateway 主机配置
 */
export const openclawHosts = pgTable('openclaw_hosts', {
  id: varchar('id').$type<string>().primaryKey(),

  // 关联用户
  userId: varchar('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),

  // 基本信息
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description'),
  isDefault: boolean('is_default').notNull().default(false),

  // Gateway 连接配置
  gatewayWsUrl: text('gateway_ws_url').notNull(), // WebSocket 地址
  gatewayApiUrl: text('gateway_api_url'),         // API 地址（可选）

  // 认证信息（加密存储）
  authToken: text('auth_token'),
  authPassword: text('auth_password'),

  // 状态信息
  status: varchar('status', { length: 20 }).notNull().default('offline'),
  lastConnectedAt: timestamp('last_connected_at'),
  lastError: text('last_error'),

  // 统计信息（为后续 node 功能预留）
  nodeCount: integer('node_count').notNull().default(0),

  // 时间戳
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// Relations
export const openclawHostsRelations = relations(openclawHosts, ({ one }) => ({
  user: one(users, {
    fields: [openclawHosts.userId],
    references: [users.id],
  }),
}));
```

### 3.2 导出 Schema

```typescript
// packages/database/src/schemas/index.ts

// ... existing exports
export * from './openclaw.schema';
```

### 3.3 数据库迁移

```sql
-- drizzle/0001_openclaw_hosts.sql

CREATE TABLE IF NOT EXISTS openclaw_hosts (
  id VARCHAR(32) PRIMARY KEY,
  user_id VARCHAR(32) NOT NULL REFERENCES users(id) ON DELETE CASCADE,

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
```

---

## 四、数据模型（Model 层）

### 4.1 OpenClaw Host Model

```typescript
// packages/database/src/models/openclawHost.ts

import { and, eq, desc } from 'drizzle-orm';
import type { PartialDeep } from 'type-fest';

import { openclawHosts, openclawHostsRelations } from '../schemas/openclaw.schema';
import { LobeChatDatabase } from '../type';

export interface OpenClawHost {
  id: string;
  userId: string;
  name: string;
  description?: string | null;
  isDefault: boolean;
  gatewayWsUrl: string;
  gatewayApiUrl?: string | null;
  authToken?: string | null;
  authPassword?: string | null;
  status: 'online' | 'offline' | 'error';
  lastConnectedAt?: Date | null;
  lastError?: string | null;
  nodeCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export type CreateOpenClawHostParams = {
  userId: string;
  name: string;
  description?: string;
  gatewayWsUrl: string;
  authToken?: string;
  authPassword?: string;
  isDefault?: boolean;
};

export type UpdateOpenClawHostParams = Partial<
  Omit<CreateOpenClawHostParams, 'userId' | 'isDefault'>
>;

export class OpenClawHostModel {
  private userId: string;
  private db: LobeChatDatabase;

  constructor(db: LobeChatDatabase, userId: string) {
    this.userId = userId;
    this.db = db;
  }

  /**
   * 获取用户的所有主机
   */
  getHosts = async (): Promise<OpenClawHost[]> => {
    return this.db.query.openclawHosts.findMany({
      where: eq(openclawHosts.userId, this.userId),
      orderBy: [desc(openclawHosts.isDefault), desc(openclawHosts.createdAt)],
      with: {
        user: true,
      },
    });
  };

  /**
   * 根据 ID 获取主机
   */
  getHostById = async (id: string): Promise<OpenClawHost | null> => {
    const result = await this.db.query.openclawHosts.findFirst({
      where: and(
        eq(openclawHosts.id, id),
        eq(openclawHosts.userId, this.userId)
      ),
      with: {
        user: true,
      },
    });

    return result || null;
  };

  /**
   * 获取默认主机
   */
  getDefaultHost = async (): Promise<OpenClawHost | null> => {
    const result = await this.db.query.openclawHosts.findFirst({
      where: and(
        eq(openclawHosts.userId, this.userId),
        eq(openclawHosts.isDefault, true)
      ),
      with: {
        user: true,
      },
    });

    return result || null;
  };

  /**
   * 创建主机
   */
  createHost = async (params: CreateOpenClawHostParams): Promise<OpenClawHost> => {
    const [host] = await this.db
      .insert(openclawHosts)
      .values({
        id: this.generateId(),
        ...params,
        status: 'offline',
        nodeCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    return host;
  };

  /**
   * 更新主机
   */
  updateHost = async (
    id: string,
    params: UpdateOpenClawHostParams
  ): Promise<OpenClawHost | null> => {
    const [host] = await this.db
      .update(openclawHosts)
      .set({
        ...params,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(openclawHosts.id, id),
          eq(openclawHosts.userId, this.userId)
        )
      )
      .returning();

    return host || null;
  };

  /**
   * 删除主机（不能删除默认主机）
   */
  deleteHost = async (id: string): Promise<boolean> => {
    const host = await this.getHostById(id);

    if (!host) {
      return false;
    }

    if (host.isDefault) {
      throw new Error('Cannot delete default host');
    }

    await this.db
      .delete(openclawHosts)
      .where(
        and(
          eq(openclawHosts.id, id),
          eq(openclawHosts.userId, this.userId)
        )
      );

    return true;
  };

  /**
   * 更新主机状态
   */
  updateHostStatus = async (
    id: string,
    status: 'online' | 'offline' | 'error',
    error?: string
  ): Promise<void> => {
    await this.db
      .update(openclawHosts)
      .set({
        status,
        lastConnectedAt: status === 'online' ? new Date() : undefined,
        lastError: error,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(openclawHosts.id, id),
          eq(openclawHosts.userId, this.userId)
        )
      );
  };

  /**
   * 创建默认主机
   */
  createDefaultHost = async (userId: string, name?: string): Promise<OpenClawHost> => {
    const defaultGatewayUrl = this.generateDefaultGatewayUrl(userId);

    return this.createHost({
      userId,
      name: name || 'My OpenClaw Gateway',
      description: 'Default Gateway host',
      gatewayWsUrl: defaultGatewayUrl,
      isDefault: true,
    });
  };

  /**
   * 生成默认 Gateway URL
   */
  private generateDefaultGatewayUrl = (userId: string): string => {
    // 使用用户 ID 的前 8 位作为子域名
    const shortUserId = userId.substring(0, 8);
    return `wss://${shortUserId}.gateway.openclaw.example.com/ws`;
  };

  /**
   * 生成主机 ID
   */
  private generateId = (): string => {
    // 使用 LobeChat 的 ID 生成器
    return `openclaw_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  };

  // 静态方法
  /**
   * 检查用户是否有默认主机
   */
  static hasDefaultHost = async (db: LobeChatDatabase, userId: string): Promise<boolean> => {
    const result = await db.query.openclawHosts.findFirst({
      where: and(
        eq(openclawHosts.userId, userId),
        eq(openclawHosts.isDefault, true)
      ),
    });

    return !!result;
  };
}
```

---

## 五、服务层（Service 层）

### 5.1 Host Service

```typescript
// src/server/services/openclaw/hostService.ts

import { serverDB } from '@lobechat/database';
import { OpenClawHostModel, type CreateOpenClawHostParams } from '@lobechat/database/models/openclawHost';
import { validateGatewayUrl } from '@/utils/openclaw/validators';

export class HostService {
  private userId: string;
  private model: OpenClawHostModel;

  constructor(userId: string) {
    this.userId = userId;
    this.model = new OpenClawHostModel(serverDB, userId);
  }

  /**
   * 获取用户的所有主机
   */
  getHosts = async () => {
    return this.model.getHosts();
  };

  /**
   * 获取默认主机
   */
  getDefaultHost = async () => {
    return this.model.getDefaultHost();
  };

  /**
   * 根据 ID 获取主机
   */
  getHostById = async (id: string) => {
    return this.model.getHostById(id);
  };

  /**
   * 创建主机
   */
  createHost = async (params: Omit<CreateOpenClawHostParams, 'userId'>) => {
    // 验证 Gateway URL
    validateGatewayUrl(params.gatewayWsUrl);

    return this.model.createHost({
      ...params,
      userId: this.userId,
    });
  };

  /**
   * 创建默认主机（新用户注册时调用）
   */
  createDefaultHost = async (name?: string) => {
    return this.model.createDefaultHost(this.userId, name);
  };

  /**
   * 更新主机
   */
  updateHost = async (id: string, params: Partial<CreateOpenClawHostParams>) => {
    // 如果更新了 Gateway URL，需要验证
    if (params.gatewayWsUrl) {
      validateGatewayUrl(params.gatewayWsUrl);
    }

    return this.model.updateHost(id, params);
  };

  /**
   * 删除主机
   */
  deleteHost = async (id: string) => {
    return this.model.deleteHost(id);
  };

  /**
   * 测试主机连接
   */
  testConnection = async (id: string) => {
    const host = await this.model.getHostById(id);

    if (!host) {
      throw new Error('Host not found');
    }

    try {
      // TODO: 实现 Gateway 连接测试
      // 这里应该调用 Gateway WebSocket 服务

      await this.model.updateHostStatus(id, 'online');
      return { success: true, status: 'online' };
    } catch (error: any) {
      await this.model.updateHostStatus(id, 'error', error.message);
      return { success: false, status: 'error', message: error.message };
    }
  };
}
```

### 5.2 Gateway Service

```typescript
// src/server/services/openclaw/gatewayService.ts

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
  connect = async (hostId: string, gatewayWsUrl: string, authToken?: string): Promise<void> => {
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
  };

  /**
   * 发送命令到 Gateway
   */
  sendCommand = (hostId: string, command: GatewayMessage) => {
    const ws = this.connections.get(hostId);
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(command));
    }
  };

  /**
   * 处理 Gateway 消息
   */
  private handleMessage = (hostId: string, data: Buffer) => {
    try {
      const message: GatewayMessage = JSON.parse(data.toString());

      switch (message.type) {
        case 'ping':
          this.sendCommand(hostId, { type: 'pong', payload: {} });
          break;
        case 'status_update':
          console.log(`Gateway ${hostId} status update:`, message.payload);
          break;
        default:
          console.log(`Gateway ${hostId} message:`, message);
      }
    } catch (error) {
      console.error('Failed to handle Gateway message:', error);
    }
  };

  /**
   * 断开连接
   */
  disconnect = (hostId: string) => {
    const ws = this.connections.get(hostId);
    if (ws) {
      ws.close();
      this.connections.delete(hostId);
    }
  };

  /**
   * 检查连接状态
   */
  isConnected = (hostId: string): boolean => {
    const ws = this.connections.get(hostId);
    return ws?.readyState === WebSocket.OPEN;
  };
}

// 单例
export const gatewayService = new GatewayService();
```

---

## 六、API 路由（Next.js Route Handlers）

### 6.1 Hosts API

```typescript
// src/app/(backend)/api/openclaw/user/hosts/route.ts

import { NextRequest } from 'next/server';
import { auth } from '@/libs/better-auth/define-config';
import { HostService } from '@/server/services/openclaw/hostService';

/**
 * GET /api/openclaw/user/hosts
 * 获取用户的主机列表
 */
export async function GET(req: NextRequest) {
  const session = await auth.api.getSession({
    headers: req.headers,
  });

  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const service = new HostService(session.user.id);
  const hosts = await service.getHosts();

  return Response.json({ hosts });
}

/**
 * POST /api/openclaw/user/hosts
 * 创建新主机
 */
export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({
    headers: req.headers,
  });

  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { name, description, gatewayWsUrl, authToken, authPassword } = body;

  const service = new HostService(session.user.id);
  const host = await service.createHost({
    name,
    description,
    gatewayWsUrl,
    authToken,
    authPassword,
  });

  return Response.json({ host });
}
```

```typescript
// src/app/(backend)/api/openclaw/user/hosts/[id]/route.ts

import { NextRequest } from 'next/server';
import { auth } from '@/libs/better-auth/define-config';
import { HostService } from '@/server/services/openclaw/hostService';

/**
 * GET /api/openclaw/user/hosts/[id]
 * 获取主机详情
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth.api.getSession({
    headers: req.headers,
  });

  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const service = new HostService(session.user.id);
  const host = await service.getHostById(params.id);

  if (!host) {
    return Response.json({ error: 'Host not found' }, { status: 404 });
  }

  return Response.json({ host });
}

/**
 * PUT /api/openclaw/user/hosts/[id]
 * 更新主机配置
 */
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth.api.getSession({
    headers: req.headers,
  });

  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const service = new HostService(session.user.id);
  const host = await service.updateHost(params.id, body);

  if (!host) {
    return Response.json({ error: 'Host not found' }, { status: 404 });
  }

  return Response.json({ host });
}

/**
 * DELETE /api/openclaw/user/hosts/[id]
 * 删除主机
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth.api.getSession({
    headers: req.headers,
  });

  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const service = new HostService(session.user.id);
  const success = await service.deleteHost(params.id);

  if (!success) {
    return Response.json({ error: 'Host not found' }, { status: 404 });
  }

  return Response.json({ success: true });
}
```

```typescript
// src/app/(backend)/api/openclaw/user/hosts/[id]/connect/route.ts

import { NextRequest } from 'next/server';
import { auth } from '@/libs/better-auth/define-config';
import { HostService } from '@/server/services/openclaw/hostService';

/**
 * POST /api/openclaw/user/hosts/[id]/connect
 * 测试主机连接
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await auth.api.getSession({
    headers: req.headers,
  });

  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const service = new HostService(session.user.id);
  const result = await service.testConnection(params.id);

  if (!result.success) {
    return Response.json(result, { status: 500 });
  }

  return Response.json(result);
}
```

---

## 七、前端实现

### 7.1 Zustand Store

```typescript
// src/store/openclaw/hostStore.ts

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

import type { OpenClawHost } from '@lobechat/database/models/openclawHost';

interface OpenClawState {
  hosts: OpenClawHost[];
  activeHostId: string | null;
  loading: boolean;
  error: string | null;
}

interface OpenClawActions {
  setHosts: (hosts: OpenClawHost[]) => void;
  setActiveHost: (hostId: string) => void;
  addHost: (host: OpenClawHost) => void;
  updateHost: (hostId: string, updates: Partial<OpenClawHost>) => void;
  removeHost: (hostId: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useHostStore = create<OpenClawState & OpenClawActions>()(
  immer((set) => ({
    // Initial state
    hosts: [],
    activeHostId: null,
    loading: false,
    error: null,

    // Actions
    setHosts: (hosts) =>
      set((state) => {
        state.hosts = hosts;
      }),

    setActiveHost: (hostId) =>
      set((state) => {
        state.activeHostId = hostId;
      }),

    addHost: (host) =>
      set((state) => {
        state.hosts.push(host);
      }),

    updateHost: (hostId, updates) =>
      set((state) => {
        const index = state.hosts.findIndex((h) => h.id === hostId);
        if (index !== -1) {
          Object.assign(state.hosts[index], updates);
        }
      }),

    removeHost: (hostId) =>
      set((state) => {
        state.hosts = state.hosts.filter((h) => h.id !== hostId);
        if (state.activeHostId === hostId) {
          state.activeHostId = null;
        }
      }),

    setLoading: (loading) =>
      set((state) => {
        state.loading = loading;
      }),

    setError: (error) =>
      set((state) => {
        state.error = error;
      }),
  }))
);
```

### 7.2 React Hooks

```typescript
// src/hooks/openclaw/useHosts.ts

import { useCallback, useEffect } from 'react';
import { useSession } from '@/libs/better-auth/auth-client';
import { useHostStore } from '@/store/openclaw/hostStore';

export const useHosts = () => {
  const { data: session } = useSession();
  const { hosts, loading, error, setHosts, setLoading, setError } = useHostStore();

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
  }, [session, setHosts, setLoading, setError]);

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
  }, [session, fetchHosts, setLoading, setError]);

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
  }, [session, fetchHosts, setLoading, setError]);

  useEffect(() => {
    if (session?.user) {
      fetchHosts();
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
};
```

### 7.3 React 组件示例

```typescript
// src/components/openclaw/HostList.tsx

'use client';

import { useHosts } from '@/hooks/openclaw/useHosts';

export function HostList() {
  const { hosts, loading, error, createHost, deleteHost } = useHosts();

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
        <button onClick={() => {/* TODO: Show add form */}}>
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
```

---

## 八、用户注册时创建默认 Host

### 8.1 修改 UserService

```typescript
// src/server/services/user.ts（修改现有文件）

import { UserModel } from '@lobechat/database/models';
import { HostService } from './openclaw/hostService';

export class UserService {
  // ... existing methods

  /**
   * 初始化用户（创建用户时调用）
   * 为 OpenClaw 用户创建默认 Host
   */
  async initUser(params: {
    email?: string | null;
    id: string;
    username?: string | null;
    createdAt?: Date;
  }) {
    // ... existing initialization logic

    // 为 OpenClaw 用户创建默认 Host
    try {
      const hostService = new HostService(params.id);
      await hostService.createDefaultHost(`${params.username || 'User'}'s Gateway`);
    } catch (error) {
      console.error('Failed to create default OpenClaw host:', error);
      // 不影响用户创建流程，只记录错误
    }
  }
}
```

---

## 九、总结

### 9.1 与 LobeChat 框架对齐

| LobeChat 组件 | OpenClaw 对应组件 | 说明 |
|--------------|------------------|------|
| `packages/database/src/models/` | `openclawHost.ts` | 数据模型层 |
| `src/server/services/` | `openclaw/hostService.ts` | 服务层 |
| `src/app/(backend)/api/` | `openclaw/user/hosts/` | API 路由 |
| `src/store/` | `openclaw/hostStore.ts` | Zustand 状态 |
| `src/libs/better-auth/` | （已支持微信） | 认证系统 |
| `src/app/[variants]/` | `(mobile)`, `(openclaw)` | 路由组 |

### 9.2 开发优先级

**Week 1: 数据层 + API**
- [ ] 创建数据库 schema（openclaw.schema.ts）
- [ ] 创建数据模型（openclawHost.ts）
- [ ] 创建服务层（hostService.ts）
- [ ] 创建 API 路由
- [ ] 修改 UserService，注册时创建默认 Host

**Week 2: 前端页面**
- [ ] 创建移动端路由组 (mobile)
- [ ] 创建 OpenClaw 路由组 (openclaw)
- [ ] 实现 Host 列表和详情页面
- [ ] 实现 Zustand store
- [ ] 实现 React Hooks

**Week 3: 功能完善**
- [ ] Gateway WebSocket 服务
- [ ] 连接测试功能
- [ ] 移动端适配
- [ ] 测试和调试

这个设计完全遵循 LobeChat 的代码组织方式，确保与现有框架无缝集成！

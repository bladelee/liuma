# 分离部署架构设计：共享认证 + 独立业务

## 一、架构对比

### 1.1 单体部署方案（之前的设计）

```
┌─────────────────────────────────────────────────────────────┐
│  Muniu 服务器 (单一部署)                                     │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Next.js App                                                │
│  ├── /api/auth/*           ← 认证 API                       │
│  ├── /api/muniu/*          ← Muniu 业务                     │
│  └── /api/openclaw/*       ← OpenClaw 业务                  │
│                                                             │
│  PostgreSQL 数据库                                          │
│  ├── users, sessions, accounts (共享)                      │
│  ├── muniu_* (Muniu 业务表)                                │
│  └── openclaw_* (OpenClaw 业务表)                           │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**优点：**
- 部署简单，单一服务
- 开发成本低
- 数据访问直接，无网络调用

**缺点：**
- 扩展性受限
- 业务耦合度高
- 资源竞争（Muniu 和 OpenClaw 争夺同一服务器资源）

### 1.2 分离部署方案（推荐）

```
┌─────────────────────────────────────────────────────────────┐
│  shared-auth-server (认证服务)                               │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Next.js App                                                │
│  ├── /api/auth/sign-in      ← 登录                          │
│  ├── /api/auth/sign-up      ← 注册                          │
│  ├── /api/auth/sign-out     ← 登出                          │
│  ├── /api/auth/session      ← 获取会话                      │
│  ├── /api/auth/signin/google  ← Google OAuth               │
│  ├── /api/auth/signin/github  ← GitHub OAuth               │
│  ├── /api/auth/signin/wechat  ← 微信 OAuth                  │
│  └── /api/auth/callback/*    ← OAuth 回调                   │
│                                                             │
│  PostgreSQL (auth_db)                                       │
│  ├── users                   ← 用户表 (只写认证相关)         │
│  ├── sessions                ← 会话表                        │
│  ├── accounts                ← OAuth 账号关联               │
│  └── user_roles              ← 用户角色                     │
│                                                             │
└─────────────────────────────────────────────────────────────┘
                          ↓
            ┌─────────────┴─────────────┐
            ↓                           ↓
┌──────────────────────────┐  ┌──────────────────────────┐
│  Muniu 业务服务器          │  │  OpenClaw 业务服务器      │
├──────────────────────────┤  ├──────────────────────────┤
│                          │  │                          │
│  Next.js App             │  │  Next.js / Taro App      │
│  ├── /api/muniu/threads  │  │  ├── /api/openclaw/hosts │
│  ├── /api/muniu/agents   │  │  ├── /api/openclaw/nodes │
│  └── /api/muniu/workflows│  │  └── /api/gateway/proxy  │
│                          │  │                          │
│  PostgreSQL (muniu_db)   │  │  PostgreSQL (openclaw_db)│
│  ├── muniu_threads       │  │  ├── openclaw_hosts      │
│  ├── muniu_agents        │  │  ├── openclaw_nodes      │
│  └── muniu_workflows     │  │  └── openclaw_sensor_data│
│                          │  │                          ││
└──────────────────────────┘  └──────────────────────────┘
     ↓                            ↓
┌──────────────┐          ┌──────────────┐
│ Muniu H5     │          │ OpenClaw H5  │
│ + MiniProg   │          │ + MiniProg   │
└──────────────┘          └──────────────┘
```

**优点：**
- ✅ 独立扩展：每个服务可根据负载独立扩容
- ✅ 故障隔离：一个业务服务挂了不影响其他服务
- ✅ 数据库独立：业务数据物理隔离，安全性更高
- ✅ 开发并行：不同团队可并行开发，互不影响
- ✅ 部署灵活：可选择不同地区的服务器部署

**缺点：**
- 部署复杂度增加（从 1 个服务变成 3 个服务）
- 需要处理跨服务调用
- 需要共享认证状态

---

## 二、数据库设计

### 2.1 数据库分离策略

**方案A：物理分离（推荐）**

```sql
-- ==================== auth_db (认证数据库) ====================
-- 部署在: shared-auth-server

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

CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  token VARCHAR(255) UNIQUE NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  user_agent TEXT,
  ip_address INET
);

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

CREATE TABLE user_roles (
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  role VARCHAR(50) NOT NULL,          -- 'muniu_user', 'openclaw_user', 'admin'
  granted_at TIMESTAMP DEFAULT NOW(),
  PRIMARY KEY (user_id, role)
);

-- ==================== muniu_db (Muniu 业务数据库) ====================
-- 部署在: muniu 业务服务器

CREATE TABLE muniu_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,              -- 外键引用 auth_db.users (逻辑)
  title VARCHAR(255),
  config JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),

  -- 不设置物理外键，通过应用层保证一致性
  INDEX idx_user_id (user_id)
);

CREATE TABLE muniu_agents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  name VARCHAR(100),
  config JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  INDEX idx_user_id (user_id)
);

-- ==================== openclaw_db (OpenClaw 业务数据库) ====================
-- 部署在: openclaw 业务服务器

CREATE TABLE openclaw_hosts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,              -- 外键引用 auth_db.users (逻辑)
  name VARCHAR(100) NOT NULL,
  gateway_url TEXT NOT NULL,
  status VARCHAR(20) DEFAULT 'offline',
  auth_token TEXT,
  node_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),

  INDEX idx_user_id (user_id),
  INDEX idx_status (status)
);

CREATE TABLE openclaw_nodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id UUID REFERENCES openclaw_hosts(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  node_type VARCHAR(50) NOT NULL,
  status VARCHAR(20) DEFAULT 'offline',
  config JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT NOW(),
  INDEX idx_host_id (host_id)
);
```

**关键点：**
1. `auth_db.users` 是唯一用户数据源
2. 业务数据库中的 `user_id` 是逻辑外键，不设置物理约束
3. 通过应用层逻辑保证数据一致性（用户删除时清理业务数据）

### 2.2 数据库连接配置

```bash
# shared-auth-server/.env.local
DATABASE_URL=postgresql://auth_user:auth_pass@auth-db.example.com:5432/auth_db

# muniu-app/.env.local
DATABASE_URL=postgresql://muniu_user:muniu_pass@muniu-db.example.com:5432/muniu_db
AUTH_DATABASE_URL=postgresql://auth_user:auth_pass@auth-db.example.com:5432/auth_db  # 只读

# openclaw-app/.env.local
DATABASE_URL=postgresql://openclaw_user:openclaw_pass@openclaw-db.example.com:5432/openclaw_db
AUTH_DATABASE_URL=postgresql://auth_user:auth_pass@auth-db.example.com:5432/auth_db  # 只读
```

---

## 三、认证流程设计

### 3.1 统一认证流程

```
┌─────────────────────────────────────────────────────────────┐
│                      认证流程                                 │
└─────────────────────────────────────────────────────────────┘

1. 用户访问 Muniu H5
   ↓
2. 检查本地是否有 session token
   ↓
   ↓ 有 token → 验证 token (调用 shared-auth-server)
   ↓            ↓ 有效 → 直接登录
   ↓            ↓ 无效 → 重新登录
   ↓
   ↓ 无 token → 跳转到 shared-auth-server/login
   ↓
3. 用户输入账号密码 / OAuth 登录
   ↓
4. shared-auth-server 验证身份
   ↓
5. 创建 session，返回 token (Set-Cookie)
   ↓
6. 重定向回 Muniu H5
   ↓
7. Muniu H5 使用 token 访问 /api/muniu/*
   ↓
8. Muniu API 验证 token (调用 shared-auth-server)
   ↓
9. 返回业务数据
```

### 3.2 Better Auth 配置（shared-auth-server）

```typescript
// shared-auth-server/src/auth/config.ts
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';

export const auth = betterAuth({
  database: prismaAdapter,

  // 认证服务器 URL
  baseURL: process.env.AUTH_BASE_URL || 'https://auth.example.com',
  baseURL: process.env.NEXT_PUBLIC_APP_URL,

  // ⭐ 支持跨域认证
  advanced: {
    cookiePrefix: {
      basePath: '/',
    },
    crossSubDomainCookies: {
      enabled: true,
      domain: process.env.COOKIE_DOMAIN || '.example.com',
    },
    // ⭐ 允许跨域请求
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

  // 会话管理
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 天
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

### 3.3 业务服务认证中间件

```typescript
// muniu-app/src/middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const AUTH_SERVER = process.env.AUTH_SERVER_URL || 'https://auth.example.com';

export async function middleware(request: NextRequest) {
  // 只检查 API 路由
  if (request.nextUrl.pathname.startsWith('/api/muniu')) {
    // 从 Cookie 获取 session token
    const sessionToken = request.cookies.get('better-auth.session_token')?.value;

    if (!sessionToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 调用认证服务器验证 session
    const authResponse = await fetch(`${AUTH_SERVER}/api/auth/get-session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: request.headers.get('cookie') || '',
      },
    });

    if (!authResponse.ok) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }

    const { user, session } = await authResponse.json();

    // 将用户信息添加到请求头
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-user-id', user.id);
    requestHeaders.set('x-user-email', user.email);

    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  return NextResponse.next();
}

export const config = {
  matcher: '/api/muniu/:path*',
};
```

### 3.4 API 路由中使用用户信息

```typescript
// muniu-app/src/app/api/muniu/threads/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/server/db';
import { muniuThreads } from '@/server/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  // 从 middleware 添加的请求头获取用户 ID
  const userId = request.headers.get('x-user-id');

  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // 查询用户的 threads
  const threads = await db.query.muniuThreads.findMany({
    where: eq(muniuThreads.userId, userId),
  });

  return NextResponse.json({ threads });
}

export async function POST(request: NextRequest) {
  const userId = request.headers.get('x-user-id');

  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { title, config } = body;

  const [thread] = await db.insert(muniuThreads)
    .values({
      id: crypto.randomUUID(),
      userId,
      title,
      config,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  return NextResponse.json({ thread });
}
```

---

## 四、项目结构

### 4.1 Monorepo 结构

```
lobehub/
├── apps/
│   ├── shared-auth-server/         # 认证服务
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   └── api/
│   │   │   │       └── auth/       # Better Auth API
│   │   │   ├── auth/
│   │   │   │   └── config.ts       # Better Auth 配置
│   │   │   └── db/
│   │   │       ├── schema.ts       # auth_db schema
│   │   │       └── index.ts
│   │   ├── drizzle.config.ts
│   │   ├── package.json
│   │   └── .env.local
│   │
│   ├── muniu-app/                  # Muniu 业务服务
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   └── api/
│   │   │   │       └── muniu/      # Muniu 业务 API
│   │   │   │           ├── threads/
│   │   │   │           ├── agents/
│   │   │   │           └── workflows/
│   │   │   ├── middleware.ts       # 认证中间件
│   │   │   └── db/
│   │   │       ├── schema.ts       # muniu_db schema
│   │   │       └── index.ts
│   │   ├── drizzle.config.ts
│   │   ├── package.json
│   │   └── .env.local
│   │
│   ├── muniu-h5/                   # Muniu H5 前端
│   │   ├── src/
│   │   │   ├── app/                # Next.js App Router
│   │   │   ├── services/           # API 客户端
│   │   │   └── stores/             # Zustand stores
│   │   └── package.json
│   │
│   ├── muniu-miniprogram/          # Muniu 小程序
│   │   └── (Taro 项目结构)
│   │
│   ├── openclaw-app/               # OpenClaw 业务服务
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   └── api/
│   │   │   │       ├── openclaw/   # OpenClaw 业务 API
│   │   │   │       │   ├── hosts/
│   │   │   │       │   ├── nodes/
│   │   │   │       │   └── user/
│   │   │   │       └── gateway/    # Gateway 代理 API
│   │   │   ├── middleware.ts       # 认证中间件
│   │   │   ├── services/
│   │   │   │   └── gateway.ts      # Gateway WebSocket 客户端
│   │   │   └── db/
│   │   │       ├── schema.ts       # openclaw_db schema
│   │   │       └── index.ts
│   │   ├── drizzle.config.ts
│   │   ├── package.json
│   │   └── .env.local
│   │
│   ├── openclaw-h5/                # OpenClaw H5 前端
│   │   ├── src/
│   │   │   ├── app/
│   │   │   ├── services/
│   │   │   │   ├── auth.ts         # 认证客户端
│   │   │   │   ├── openclaw.ts     # OpenClaw API
│   │   │   │   └── gateway.ts      # Gateway WebSocket
│   │   │   └── stores/
│   │   └── package.json
│   │
│   └── openclaw-miniprogram/       # OpenClaw 小程序
│       └── (Taro 项目结构)
│
├── packages/                       # 共享包
│   ├── shared-types/               # 共享类型定义
│   ├── shared-ui/                  # 共享 UI 组件
│   └── mobile-shared-core/         # 移动端共享代码
│
├── package.json
├── pnpm-workspace.yaml
└── turbo.json
```

### 4.2 OpenClaw 业务逻辑放在哪里？

**推荐：OpenClaw 业务逻辑独立部署**

```
┌─────────────────────────────────────────────────────────────┐
│  openclaw-app (OpenClaw 业务服务器)                          │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  业务逻辑范围：                                              │
│                                                             │
│  1. 主机管理 (Host Management)                              │
│     ├── CRUD 主机配置                                       │
│     ├── 主机连接状态管理                                     │
│     └── 主机健康检查                                         │
│                                                             │
│  2. 节点管理 (Node Management)                              │
│     ├── CRUD 节点配置                                       │
│     ├── 节点状态同步                                         │
│     └── 节点数据查询                                         │
│                                                             │
│  3. Gateway 通信 (Gateway Communication)                    │
│     ├── WebSocket 连接管理                                   │
│     ├── 消息路由和转发                                       │
│     └── 实时数据推送                                         │
│                                                             │
│  4. 数据采集和存储 (Data Collection)                        │
│     ├── 传感器数据存储                                       │
│     ├── 历史数据查询                                         │
│     └── 数据聚合和统计                                       │
│                                                             │
│  5. 用户配置 (User Settings)                                │
│     ├── 用户偏好设置                                         │
│     └── 通知配置                                             │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**原因：**

1. **业务独立性**：OpenClaw 的业务逻辑与 Muniu 完全不同，放在 Muniu 里会增加复杂度
2. **技术差异**：OpenClaw 需要处理 WebSocket、实时数据、IoT 协议等，技术栈不同
3. **扩展性**：OpenClaw 可能需要根据连接的主机数量扩展，与 Muniu 的扩展需求不同
4. **团队分工**：如果有两个团队，可以独立开发和部署
5. **故障隔离**：OpenClaw 的 Gateway 连接问题不影响 Muniu 的正常运行

---

## 五、关键实现细节

### 5.1 跨域 Session 共享

```typescript
// shared-auth-server/src/auth/config.ts
export const auth = betterAuth({
  advanced: {
    cookiePrefix: {
      basePath: '/',
    },
    crossSubDomainCookies: {
      enabled: true,
      domain: '.example.com',  // 共享主域名
    },
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },
});
```

### 5.2 用户删除时的数据清理

```typescript
// shared-auth-server/src/app/api/auth/delete-user/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth/config';
import { db } from '@/server/db';

export async function DELETE(request: NextRequest) {
  const session = await auth.api.getSession({
    headers: new Headers(request.headers),
  });

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = session.user.id;

  // 1. 删除 Muniu 业务数据
  await fetch('https://muniu-app.example.com/api/internal/cleanup-user', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId }),
  });

  // 2. 删除 OpenClaw 业务数据
  await fetch('https://openclaw-app.example.com/api/internal/cleanup-user', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId }),
  });

  // 3. 删除认证数据
  await db.delete(users).where(eq(users.id, userId));

  return NextResponse.json({ success: true });
}
```

### 5.3 Gateway WebSocket 连接管理

```typescript
// openclaw-app/src/services/gateway.ts
/**
 * OpenClaw Gateway WebSocket 管理服务
 */
import { WebSocket } from 'ws';

export class GatewayConnectionManager {
  private connections = new Map<string, WebSocket>();

  /**
   * 连接到 OpenClaw Gateway
   */
  async connect(hostId: string, gatewayUrl: string, authToken: string) {
    const ws = new WebSocket(gatewayUrl, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
      },
    });

    ws.on('open', () => {
      console.log(`Connected to Gateway: ${hostId}`);
      this.connections.set(hostId, ws);
    });

    ws.on('message', (data) => {
      // 处理 Gateway 消息
      this.handleGatewayMessage(hostId, data);
    });

    ws.on('close', () => {
      console.log(`Disconnected from Gateway: ${hostId}`);
      this.connections.delete(hostId);
    });

    return ws;
  }

  /**
   * 发送命令到 Gateway
   */
  sendCommand(hostId: string, command: any) {
    const ws = this.connections.get(hostId);
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(command));
    }
  }

  /**
   * 处理 Gateway 消息
   */
  private handleGatewayMessage(hostId: string, data: any) {
    const message = JSON.parse(data);

    switch (message.type) {
      case 'node_status_update':
        // 更新节点状态到数据库
        this.updateNodeStatus(message.nodeId, message.status);
        break;
      case 'sensor_data':
        // 存储传感器数据
        this.storeSensorData(message);
        break;
      default:
        console.log('Unknown message type:', message.type);
    }
  }

  /**
   * 广播消息到所有连接的客户端
   */
  broadcastToClients(hostId: string, message: any) {
    // 通过 SSE 或 WebSocket 推送到前端
    // ...
  }
}

// 单例
export const gatewayManager = new GatewayConnectionManager();
```

---

## 六、部署配置

### 6.1 环境变量配置

```bash
# ==================== shared-auth-server ====================
AUTH_BASE_URL=https://auth.example.com
NEXT_PUBLIC_APP_URL=https://auth.example.com
DATABASE_URL=postgresql://auth_user:auth_pass@auth-db.example.com:5432/auth_db

AUTH_GOOGLE_ID=your-google-client-id
AUTH_GOOGLE_SECRET=your-google-client-secret
AUTH_GITHUB_ID=your-github-client-id
AUTH_GITHUB_SECRET=your-github-client-secret
AUTH_WECHAT_ID=your-wechat-appid
AUTH_WECHAT_SECRET=your-wechat-secret

COOKIE_DOMAIN=.example.com

# ==================== muniu-app ====================
NEXT_PUBLIC_APP_URL=https://muniu.example.com
DATABASE_URL=postgresql://muniu_user:muniu_pass@muniu-db.example.com:5432/muniu_db
AUTH_DATABASE_URL=postgresql://auth_user:auth_pass@auth-db.example.com:5432/auth_db

# 认证服务器地址（中间件验证使用）
AUTH_SERVER_URL=https://auth.example.com

# ==================== openclaw-app ====================
NEXT_PUBLIC_APP_URL=https://openclaw.example.com
DATABASE_URL=postgresql://openclaw_user:openclaw_pass@openclaw-db.example.com:5432/openclaw_db
AUTH_DATABASE_URL=postgresql://auth_user:auth_pass@auth-db.example.com:5432/auth_db

AUTH_SERVER_URL=https://auth.example.com

# ==================== 前端应用 ====================
# muniu-h5, openclaw-h5, muniu-miniprogram, openclaw-miniprogram

NEXT_PUBLIC_AUTH_URL=https://auth.example.com/api/auth
NEXT_PUBLIC_MUNIU_API_URL=https://muniu.example.com/api/muniu
NEXT_PUBLIC_OPENCLAW_API_URL=https://openclaw.example.com/api/openclaw
```

### 6.2 Nginx 配置

```nginx
# ==================== 认证服务器 ====================
server {
  listen 443 ssl;
  server_name auth.example.com;

  ssl_certificate /etc/nginx/ssl/auth.example.com.crt;
  ssl_certificate_key /etc/nginx/ssl/auth.example.com.key;

  location / {
    proxy_pass http://localhost:3001;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    # WebSocket 支持
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
  }
}

# ==================== Muniu 业务服务器 ====================
server {
  listen 443 ssl;
  server_name muniu.example.com;

  ssl_certificate /etc/nginx/ssl/muniu.example.com.crt;
  ssl_certificate_key /etc/nginx/ssl/muniu.example.com.key;

  location / {
    proxy_pass http://localhost:3002;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}

# ==================== OpenClaw 业务服务器 ====================
server {
  listen 443 ssl;
  server_name openclaw.example.com;

  ssl_certificate /etc/nginx/ssl/openclaw.example.com.crt;
  ssl_certificate_key /etc/nginx/ssl/openclaw.example.com.key;

  location / {
    proxy_pass http://localhost:3003;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    # WebSocket 支持 (Gateway 连接)
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
  }
}
```

### 6.3 Docker Compose 配置

```yaml
version: '3.8'

services:
  # ==================== 认证服务 ====================
  auth-db:
    image: postgres:15
    environment:
      POSTGRES_DB: auth_db
      POSTGRES_USER: auth_user
      POSTGRES_PASSWORD: auth_pass
    volumes:
      - auth-db-data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  shared-auth-server:
    build: ./apps/shared-auth-server
    environment:
      DATABASE_URL: postgresql://auth_user:auth_pass@auth-db:5432/auth_db
      AUTH_BASE_URL: https://auth.example.com
    depends_on:
      - auth-db
    ports:
      - "3001:3000"

  # ==================== Muniu 业务服务 ====================
  muniu-db:
    image: postgres:15
    environment:
      POSTGRES_DB: muniu_db
      POSTGRES_USER: muniu_user
      POSTGRES_PASSWORD: muniu_pass
    volumes:
      - muniu-db-data:/var/lib/postgresql/data
    ports:
      - "5433:5432"

  muniu-app:
    build: ./apps/muniu-app
    environment:
      DATABASE_URL: postgresql://muniu_user:muniu_pass@muniu-db:5432/muniu_db
      AUTH_DATABASE_URL: postgresql://auth_user:auth_pass@auth-db:5432/auth_db
      AUTH_SERVER_URL: https://auth.example.com
    depends_on:
      - muniu-db
      - shared-auth-server
    ports:
      - "3002:3000"

  # ==================== OpenClaw 业务服务 ====================
  openclaw-db:
    image: postgres:15
    environment:
      POSTGRES_DB: openclaw_db
      POSTGRES_USER: openclaw_user
      POSTGRES_PASSWORD: openclaw_pass
    volumes:
      - openclaw-db-data:/var/lib/postgresql/data
    ports:
      - "5434:5432"

  openclaw-app:
    build: ./apps/openclaw-app
    environment:
      DATABASE_URL: postgresql://openclaw_user:openclaw_pass@openclaw-db:5432/openclaw_db
      AUTH_DATABASE_URL: postgresql://auth_user:auth_pass@auth-db:5432/auth_db
      AUTH_SERVER_URL: https://auth.example.com
    depends_on:
      - openclaw-db
      - shared-auth-server
    ports:
      - "3003:3000"

volumes:
  auth-db-data:
  muniu-db-data:
  openclaw-db-data:
```

---

## 七、总结

### 7.1 架构对比

| 对比项 | 单体部署 | 分离部署 (推荐) |
|-------|---------|----------------|
| **部署复杂度** | 低 ⭐ | 中 |
| **开发成本** | 低 ⭐ | 中 |
| **扩展性** | 低 | 高 ⭐ |
| **故障隔离** | 无 | 高 ⭐ |
| **数据安全** | 中 | 高 ⭐ |
| **团队协作** | 困难 | 容易 ⭐ |
| **维护成本** | 低 | 中 |
| **适用场景** | 小型项目 | 生产环境 ⭐ |

### 7.2 OpenClaw 业务逻辑位置

| 方案 | 优点 | 缺点 | 推荐度 |
|------|------|------|--------|
| **放在 Muniu 里** | 部署简单 | 业务耦合、扩展困难 | ❌ 不推荐 |
| **独立部署** | 业务独立、灵活扩展 | 部署复杂度增加 | ✅ 推荐 |

### 7.3 实施建议

**阶段 1：快速验证（单体部署）**
```
1. 先在 Muniu 项目中添加 OpenClaw API 路由
2. 快速验证业务逻辑
3. 时间：1 周
```

**阶段 2：生产环境（分离部署）**
```
1. 拆分 shared-auth-server
2. 拆分 openclaw-app
3. 配置独立数据库
4. 时间：2-3 周
```

**阶段 3：优化和扩展**
```
1. 添加监控和日志
2. 优化性能
3. 添加缓存层
4. 时间：持续进行
```

### 7.4 关键决策

1. **推荐使用分离部署**：适合生产环境，扩展性和可靠性更好
2. **OpenClaw 业务逻辑独立部署**：避免业务耦合，便于团队协作
3. **数据库物理分离**：提高安全性和性能
4. **跨域 Cookie 共享**：实现单点登录的关键

这个分离部署架构既保持了认证系统的统一性，又实现了业务逻辑的独立性，是适合生产环境的最佳方案。

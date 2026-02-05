# OpenClaw 与 Muniu 共享认证系统架构设计

## 一、架构决策

### 1.1 核心设计理念

**共享认证，独立业务**

```
┌─────────────────────────────────────────────────────────────┐
│              统一认证层 (Better Auth)                          │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  一个用户账号                                                 │
│    ├── Muniu 数据和权限                                       │
│    └── OpenClaw 数据和权限                                    │
│                                                             │
└─────────────────────────────────────────────────────────────┘
           ↓                              ↓
┌───────────────────┐        ┌───────────────────┐
│  Muniu 前端应用     │        │  OpenClaw 前端应用  │
│  - H5               │        │  - H5               │
│  - 小程序           │        │  - 小程序           │
└───────────────────┘        └───────────────────┘
```

### 1.2 用户体验

```
用户注册/登录流程：

1. 用户首次在 Muniu H5 注册账号（alice@example.com）
    ↓
2. 后续访问 OpenClaw H5 时
    ↓
3. 自动识别已有账号，直接登录 ✅
    ↓
4. 无需重复注册，体验流畅

数据隔离：
- Muniu 的数据（聊天、Agent、工作流）
- OpenClaw 的数据（主机、设备）
- 完全隔离，互不干扰
```

---

## 二、数据库设计

### 2.1 共享用户表（Single Source of Truth）

```sql
-- 统一的用户表（两个项目共享）
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- 基本信息（共享）
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255),
  name VARCHAR(100),
  avatar_url TEXT,
  email_verified BOOLEAN DEFAULT FALSE,

  -- 账号状态（共享）
  is_active BOOLEAN DEFAULT TRUE,
  is_deleted BOOLEAN DEFAULT FALSE,

  -- 时间戳（共享）
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  last_login_at TIMESTAMP,

  INDEX idx_email (email),
  INDEX idx_is_active (is_active)
);
```

### 2.2 应用专属配置表

```sql
-- Muniu 用户配置表
CREATE TABLE muniu_user_settings (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,

  -- Muniu 特有配置
  default_agent_id UUID,
  theme_preference VARCHAR(20),
  notification_settings JSONB,

  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- OpenClaw 用户配置表
CREATE TABLE openclaw_user_settings (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,

  -- OpenClaw 特有配置
  default_host_id UUID,
  connection_timeout INTEGER DEFAULT 30,
  auto_connect_hosts BOOLEAN DEFAULT TRUE,

  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### 2.3 权限和角色

```sql
-- 角色表
CREATE TABLE roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) UNIQUE NOT NULL,  -- 'muniu_user', 'openclaw_user', 'admin'
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 用户角色关联表
CREATE TABLE user_roles (
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  role_id UUID REFERENCES roles(id) ON DELETE CASCADE,
  granted_at TIMESTAMP DEFAULT NOW(),
  PRIMARY KEY (user_id, role_id)
);
```

### 2.4 应用会话表

```sql
-- Muniu 会话表
CREATE TABLE muniu_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  token_hash VARCHAR(255) UNIQUE NOT NULL,
  device_info JSONB,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  INDEX idx_user_id (user_id),
  INDEX idx_token_hash (token_hash)
);

-- OpenClaw 会话表
CREATE TABLE openclaw_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  token_hash VARCHAR(255) UNIQUE NOT NULL,
  device_info JSONB,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  INDEX idx_user_id (user_id),
  INDEX idx_token_hash (token_hash)
);
```

### 2.5 数据关系图

```
users (共享)
  ├── muniu_user_settings      (Muniu 专属)
  ├── openclaw_user_settings   (OpenClaw 专属)
  ├── user_roles               (角色关联)
  ├── muniu_sessions           (Muniu 会话)
  ├── openclaw_sessions        (OpenClaw 会话)
  ├── threads                  (Muniu: 聊天会话)
  ├── agents                   (Muniu: Agent)
  ├── workflows                (Muniu: 工作流)
  ├── hosts                    (OpenClaw: 主机)
  └── nodes                    (OpenClaw: 设备)
```

---

## 三、Better Auth 配置

### 3.1 统一 Better Auth 配置

```typescript
// packages/auth/better-auth.config.ts
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import {
  emailOTP,
  magicLink,
  passkey,
  twoFactor,
} from 'better-auth/plugins';

export const auth = betterAuth({
  database: prismaAdapter,

  // ⭐ 统一的应用配置
  baseURL: process.env.BETTER_AUTH_URL,
  baseURL: process.env.NEXT_PUBLIC_APP_URL,

  // ⭐ 支持多个应用
  advanced: {
    cookiePrefix: {
      basePath: '/',
    },
    crossSubDomainCookies: {
      enabled: true,
    },
  },

  // ⭐ 第三方登录（共享）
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
      // 微信开放平台配置
      authorizationUrl: 'https://open.weixin.qq.com/connect/qrconnect',
      tokenUrl: 'https://api.weixin.qq.com/sns/oauth2/access_token',
      userinfoUrl: 'https://api.weixin.qq.com/sns/userinfo',
    },
  },

  // ⭐ 账号插件
  plugins: [
    emailOTP(),
    magicLink(),
    passkey(),
    twoFactor({
      mode: 'optional',
    }),
  ],

  // ⭐ 会话管理
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 天
    updateAge: 60 * 60 * 24, // 24 小时更新一次
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60, // 5 分钟缓存
    },
  },

  // ⭐ 用户账户
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ['google', 'github', 'wechat'],
    },
  },
});

// 导出类型
export type Session = typeof auth.$Infer.Session;
```

---

## 四、API 设计

### 4.1 统一认证 API（Better Auth 提供）

```typescript
// ==================== 认证 API（共享）===================

// POST /api/auth/sign-in
// 登录（所有应用共享）
interface SignInAPI {
  request: {
    email: string;
    password: string;
  };
  response: {
    user: User;
    session: Session;
  };
}

// POST /api/auth/sign-out
// 登出（所有应用共享）
interface SignOutAPI {
  response: {
    message: string;
  };
}

// GET /api/auth/session
// 获取会话（所有应用共享）
interface GetSessionAPI {
  response: {
    user: User | null;
    session: Session | null;
  };
}

// POST /api/auth/sign-up
// 注册（所有应用共享）
interface SignUpAPI {
  request: {
    email: string;
    password: string;
    name?: string;
  };
  response: {
    user: User;
    session: Session;
  };
}

// ==================== OAuth（共享）===================

// GET /api/auth/signin/google
// Google 登录
interface GoogleSignInAPI {
  response: {
    url: string;
  };
}

// GET /api/auth/signin/github
// GitHub 登录
interface GitHubSignInAPI {
  response: {
    url: string;
  };
}

// GET /api/auth/signin/wechat
// 微信登录
interface WechatSignInAPI {
  query?: {
    callbackURL?: string;
  };
  response: {
    url: string;
  };
}

// POST /api/auth/callback/wechat
// 微信回调
interface WechatCallbackAPI {
  request: {
    code: string;
    state?: string;
  };
  response: {
    user: User;
    session: Session;
  };
}
```

### 4.2 应用专属 API

#### Muniu API

```typescript
// Muniu API 路由
// ==================== Muniu 专属 ====================

// GET /api/muniu/user/settings
interface GetMuniuUserSettingsAPI {
  response: {
    settings: MuniuUserSettings;
  };
}

// PUT /api/muniu/user/settings
interface UpdateMuniuUserSettingsAPI {
  request: {
    defaultAgentId?: string;
    themePreference?: string;
  };
  response: {
    settings: MuniuUserSettings;
  };
}

// GET /api/muniu/threads
// 获取用户的聊天会话列表（仅 Muniu）
interface GetMuniuThreadsAPI {
  response: {
    threads: Thread[];
  };
}
```

#### OpenClaw API

```typescript
// OpenClaw API 路由
// ==================== OpenClaw 专属 ====================

// GET /api/openclaw/user/settings
interface GetOpenClawUserSettingsAPI {
  response: {
    settings: OpenClawUserSettings;
  };
}

// PUT /api/openclaw/user/settings
interface UpdateOpenClawUserSettingsAPI {
  request: {
    defaultHostId?: string;
    connectionTimeout?: number;
  };
  response: {
    settings: OpenClawUserSettings;
  };
}

// GET /api/openclaw/hosts
// 获取用户的主机列表（仅 OpenClaw）
interface GetOpenClawHostsAPI {
  response: {
    hosts: GatewayHost[];
  };
}

// POST /api/openclaw/hosts
// 添加主机（仅 OpenClaw）
interface CreateOpenClawHostAPI {
  request: {
    name: string;
    gatewayUrl: string;
    token?: string;
    password?: string;
  };
  response: {
    host: GatewayHost;
  };
}
```

---

## 五、客户端实现

### 5.1 统一认证客户端

```typescript
// packages/auth/src/client.ts

import { createAuthClient } from 'better-auth/react';

/**
 * 统一的认证客户端
 *
 * 同时支持 Muniu 和 OpenClaw 应用
 */
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_AUTH_URL,
});

/**
 * 导出便捷方法
 */
export const {
  signIn,
  signOut,
  signUp,
  useSession,
  useUser,
} = authClient;

/**
 * 社交登录方法
 */
export const socialSignIn = {
  google: () => {
    window.location.href = '/api/auth/signin/google';
  },
  github: () => {
    window.location.href = '/api/auth/signin/github';
  },
  wechat: () => {
    window.location.href = '/api/auth/signin/wechat';
  },
};
```

### 5.2 应用感知的 Session Hook

```typescript
// packages/auth/src/hooks/useSession.ts

import { useSession, useUser } from './client';

/**
 * 增强的 Session Hook
 *
 * 同时支持 Muniu 和 OpenClaw 应用
 */
export function useAppSession() {
  const session = useSession();
  const user = useUser();

  return {
    ...session,
    user,
    isAuthenticated: !!session.data?.user,

    // ⭐ 判断是否在 Muniu 应用
    isMuniu: typeof window !== 'undefined' &&
              window.location.hostname.includes('muniu'),

    // ⭐ 判断是否在 OpenClaw 应用
    isOpenclaw: typeof window !== 'undefined' &&
                 window.location.hostname.includes('openclaw'),

    // ⭐ 应用类型
    appType: typeof window !== 'undefined'
      ? (window.location.hostname.includes('muniu') ? 'muniu' : 'openclaw')
      : null,
  };
}
```

---

## 六、架构优势总结

### 6.1 架构对比

| 方案 | 不共享认证 | 共享认证 |
|------|----------|----------|
| **用户账号** | 各自独立 | 统一账号 ⭐ |
| **登录次数** | 每个应用都要登录 | 一次登录，全局有效 ⭐ |
| **开发成本** | 6 周 | 2.5 周 |
| **维护成本** | 高（两套） | 低（一套） ⭐ |
| **用户体验** | 分散 | 统一流畅 ⭐ |

### 6.2 数据隔离保证

```
users (共享)
  ├── user_1 (alice@example.com)
  │   ├── Muniu 数据
  │   │   ├── threads
  │   │   ├── agents
  │   │   └── workflows
  │   └── OpenClaw 数据
  │       ├── hosts (主机)
  │       └── nodes (设备)
  │
  └── user_2 (bob@example.com)
      ├── Muniu 数据
      └── OpenClaw 数据

⚠️ user_1 永远无法访问 user_2 的数据
```

### 6.3 API 路由组织

```
/api/auth/*          # 认证 API（共享）
  ├── sign-in
  ├── sign-out
  ├── sign-up
  ├── session
  └── callback/*
      # OAuth 回调

/api/muniu/*         # Muniu 专属
  ├── user/settings
  └── threads

/api/openclaw/*       # OpenClaw 专属
  ├── user/settings
  └── hosts
```

### 6.4 部署架构

```
┌─────────────────────────────────────────────────────────────┐
│  认证服务器 (shared-auth)                                   │
│  - Better Auth                                              │
│  - PostgreSQL                                              │
│  - 统一 users 表                                            │
└─────────────────────────────────────────────────────────────┘
                          ↓
        ┌─────────────┴──────────────┐
        ↓                            ↓
┌──────────────┐              ┌──────────────┐
│  Muniu H5    │              │  OpenClaw H5  │
└──────────────┘              └──────────────┘
  自动登录 ✅                    自动登录 ✅
```

---

## 七、实施计划

### Phase 1: 共享认证服务（1 周）

```
Week 1:
  Day 1-2: 搭建 shared-auth 项目
    ├── 初始化 Better Auth
    ├── 配置数据库
    └── 设置 Monorepo

  Day 3-4: 实现认证 API
    ├── 用户注册/登录
    ├── OAuth 集成
    └── Session 管理

  Day 5: 测试认证服务
    ├── 单元测试
    ├── 集成测试
    └── 部署认证服务
```

### Phase 2: Muniu 集成（1 周）

```
Week 2:
  Day 1-2: 配置 Muniu 使用共享认证
    ├── 环境变量配置
    ├── Next.js 配置
    └── API 代理

  Day 3-4: 适配 Muniu 前端
    ├── 集成认证组件
    ├── 调整路由
    └── 测试登录流程

  Day 5: 上线 Muniu 应用
```

### Phase 3: OpenClaw 集成（1 周）

```
Week 3:
  Day 1-2: 配置 OpenClaw 使用共享认证
    ├── 环境变量配置
    ├── Next.js/Taro 配置
    └── API 代理

  Day 3-4: 适配 OpenClaw 前端
    ├── 集成认证组件
    ├── 调整路由
    └── 测试登录流程

  Day 5: 上线 OpenClaw 应用
```

---

## 八、总结

### 8.1 核心优势

| 优势 | 说明 |
|------|------|
| **统一账号** | 一个账号，全应用通用 |
| **单点登录** | 一次登录，全局有效 |
| **开发效率** | 认证系统只开发一次 |
| **维护成本** | 集中维护，降低复杂度 |
| **数据隔离** | 应用数据完全隔离 |

### 8.2 技术栈

| 组件 | 技术 |
|------|------|
| **认证框架** | Better Auth |
| **数据库** | PostgreSQL + Prisma |
| **前端集成** | Next.js + Taro |
| **SSO** | 跨域 Cookie |

### 8.3 开发工作量

```
不共享认证:
  - Muniu 认证: 3 周
  - OpenClaw 认证: 3 周
  总计: 6 周

共享认证:
  - Better Auth 配置: 0.5 周
  - 数据库设计: 0.5 周
  - 前端集成: 1 周
  - 测试上线: 0.5 周
  总计: 2.5 周

节省时间: 58% ⭐
```

这个方案完美支持 OpenClaw 与 Muniu 共享一套认证系统，同时保证各自应用的数据独立性和业务隔离。

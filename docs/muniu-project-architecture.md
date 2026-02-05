# Muniu 项目移动端架构设计（借鉴 LobeChat）

## 一、架构说明

### 1.1 项目定位

```
┌─────────────────────────────────────────────────────────────┐
│  muniu/  (主开发目录)                                         │
├─────────────────────────────────────────────────────────────┤
│  从 LobeChat 借鉴：                                           │
│  ✅ Better Auth + 微信登录实现                               │
│  ✅ PWA + 移动端架构设计                                     │
│  ✅ 路由变体系统（mobile/desktop）                           │
│                                                             │
│  实现内容：                                                   │
│  ├── Muniu 移动端 H5                                         │
│  ├── OpenClaw 移动端 H5                                      │
│  └── 后续其他移动应用                                         │
└─────────────────────────────────────────────────────────────┘
```

### 1.2 从 LobeChat 借鉴的关键部分

| 从 LobeChat 借鉴 | 整合到 Muniu | 说明 |
|-----------------|-------------|------|
| **Better Auth 配置** | `src/lib/auth.ts` | 微信登录实现 |
| **SSO Providers** | `src/lib/auth/providers/wechat.ts` | 微信 OAuth |
| **路由变体系统** | `src/lib/route-variants.ts` | mobile/desktop 路由 |
| **PWA 配置** | `next.config.js` + manifest | 移动端支持 |
| **移动端检测** | `src/lib/detect-device.ts` | 设备判断 |

---

## 二、Muniu 项目代码结构

### 2.1 完整目录结构

```
muniu/
├── src/
│   ├── app/                                    # Next.js App Router
│   │   │
│   │   ├── (auth)/                             # 认证相关页面
│   │   │   ├── sign-in/
│   │   │   │   └── page.tsx                    # 登录页（支持微信扫码）
│   │   │   ├── sign-up/
│   │   │   │   └── page.tsx                    # 注册页
│   │   │   └── _middleware.ts                  # 认证中间件
│   │   │
│   │   ├── (desktop)/                          # PC 端路由组（Muniu PC）
│   │   │   ├── layout.tsx                      # PC 端布局
│   │   │   ├── page.tsx                        # PC 首页
│   │   │   ├── chat/                           # PC 聊天
│   │   │   └── agents/                         # PC Agent 管理
│   │   │
│   │   ├── (mobile)/                           # ⭐ 移动端路由组（Muniu H5）
│   │   │   ├── layout.tsx                      # 移动端布局
│   │   │   ├── page.tsx                        # 移动端首页
│   │   │   ├── chat/                           # 移动端聊天
│   │   │   │   └── page.tsx
│   │   │   ├── agents/                         # 移动端 Agent
│   │   │   │   └── page.tsx
│   │   │   └── profile/                        # 个人中心
│   │   │       └── page.tsx
│   │   │
│   │   ├── (openclaw)/                         # ⭐ OpenClaw 路由组（OpenClaw H5）
│   │   │   ├── layout.tsx                      # OpenClaw 布局
│   │   │   ├── _middleware.ts                  # 认证检查
│   │   │   ├── page.tsx                        # OpenClaw 首页
│   │   │   ├── hosts/                          # 主机管理
│   │   │   │   ├── page.tsx                    # 主机列表
│   │   │   │   └── [id]/
│   │   │   │       ├── page.tsx                # 主机详情
│   │   │   │       ├── overview/
│   │   │   │       │   └── page.tsx
│   │   │   │       └── settings/
│   │   │   │           └── page.tsx
│   │   │   └── settings/                       # OpenClaw 设置
│   │   │       └── page.tsx
│   │   │
│   │   └── api/                                # API 路由
│   │       ├── auth/                           # Better Auth（从 LobeChat 借鉴）
│   │       │   ├── [...]/auth.ts
│   │       │   └── signin/
│   │       │       └── wechat/
│   │       │           └── route.ts            # 微信登录回调
│   │       │
│   │       └── openclaw/                       # OpenClaw API
│   │           └── user/
│   │               ├── hosts/
│   │               │   ├── route.ts
│   │               │   └── [id]/
│   │               │       ├── route.ts
│   │               │       └── connect/
│   │               │           └── route.ts
│   │               └── settings/
│   │                   └── route.ts
│   │
│   ├── components/                             # React 组件
│   │   ├── auth/                               # ⭐ 认证组件（从 LobeChat 借鉴）
│   │   │   ├── SignInForm.tsx
│   │   │   ├── WeChatQRCode.tsx                # 微信扫码组件
│   │   │   └── OAuthButtons.tsx
│   │   │
│   │   ├── mobile/                             # ⭐ 移动端通用组件
│   │   │   ├── MobileLayout.tsx
│   │   │   ├── MobileHeader.tsx
│   │   │   └── MobileTabBar.tsx                # 底部导航
│   │   │
│   │   └── openclaw/                           # OpenClaw 组件
│   │       ├── HostList.tsx
│   │       ├── HostCard.tsx
│   │       ├── HostForm.tsx
│   │       └── HostStatus.tsx
│   │
│   ├── lib/                                    # ⭐ 工具库（从 LobeChat 借鉴）
│   │   ├── auth/                               # Better Auth 配置
│   │   │   ├── config.ts                       # 主配置文件
│   │   │   ├── providers/                      # OAuth 提供商
│   │   │   │   ├── google.ts
│   │   │   │   ├── github.ts
│   │   │   │   └── wechat.ts                   # ⭐ 微信登录（借鉴 LobeChat）
│   │   │   └── plugins/                        # 自定义插件
│   │   │
│   │   ├── route-variants.ts                   # ⭐ 路由变体系统（借鉴 LobeChat）
│   │   ├── detect-device.ts                    # ⭐ 设备检测
│   │   └── utils.ts                            # 其他工具
│   │
│   ├── server/                                 # 服务端代码
│   │   ├── db/                                 # 数据库
│   │   │   ├── schema.ts                       # Prisma/Drizzle Schema
│   │   │   └── index.ts
│   │   │
│   │   └── services/                           # 业务服务
│   │       ├── user.ts
│   │       └── openclaw/                       # OpenClaw 服务
│   │           ├── hostService.ts
│   │           └── gatewayService.ts
│   │
│   ├── store/                                  # Zustand 状态管理
│   │   ├── auth.ts                             # 认证状态
│   │   └── openclaw/                           # OpenClaw 状态
│   │       └── hostStore.ts
│   │
│   ├── hooks/                                  # React Hooks
│   │   └── openclaw/
│   │       ├── useHosts.ts
│   │       └── useGateway.ts
│   │
│   └── types/                                  # TypeScript 类型
│       └── openclaw/
│           └── host.ts
│
├── drizzle/                                    # 数据库迁移
│   └── 0001_openclaw_hosts.sql
│
├── public/                                     # 静态资源
│   ├── manifest.json                           # ⭐ PWA Manifest
│   └── sw.js                                   # ⭐ Service Worker
│
├── middleware.ts                               # Next.js 中间件
├── next.config.js                              # Next.js 配置
├── package.json
├── tsconfig.json
├── drizzle.config.ts
└── .env.local
```

---

## 三、从 LobeChat 借鉴的关键代码

### 3.1 Better Auth 配置（借鉴 LobeChat）

```typescript
// src/lib/auth/config.ts

import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { google, github } from 'better-auth/social/providers';
import { emailOTP, magicLink, passkey, twoFactor } from 'better-auth/plugins';

// ⭐ 从 LobeChat 借鉴的微信登录配置
const wechatProvider = {
  id: 'wechat',
  name: 'WeChat',
  type: 'oauth',
  authorizationUrl: 'https://open.weixin.qq.com/connect/qrconnect',
  tokenUrl: 'https://api.weixin.qq.com/sns/oauth2/access_token',
  userinfoUrl: 'https://api.weixin.qq.com/sns/userinfo',
  redirectUrl: `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/callback/wechat`,
};

export const auth = betterAuth({
  database: prismaAdapter,

  // 基础 URL
  baseURL: process.env.NEXT_PUBLIC_APP_URL,
  secret: process.env.AUTH_SECRET,

  // ⭐ OAuth 提供商（包含微信）
  socialProviders: {
    google: {
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    },
    github: {
      clientId: process.env.AUTH_GITHUB_ID,
      clientSecret: process.env.AUTH_GITHUB_SECRET,
    },
    wechat: wechatProvider, // ⭐ 微信登录（借鉴 LobeChat）
  },

  // 账号插件
  plugins: [
    emailOTP(),
    magicLink(),
    passkey(),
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

  // ⭐ 跨域 Cookie（支持多应用）
  advanced: {
    cookiePrefix: {
      basePath: '/',
    },
    crossSubDomainCookies: {
      enabled: true,
      domain: process.env.COOKIE_DOMAIN, // '.example.com'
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

### 3.2 微信登录 Provider（从 LobeChat 复制）

```typescript
// src/lib/auth/providers/wechat.ts

/**
 * 微信登录 Provider
 * 从 LobeChat 项目借鉴：src/libs/better-auth/sso/providers/wechat.ts
 */

const WECHAT_AUTHORIZATION_URL = 'https://open.weixin.qq.com/connect/qrconnect';
const WECHAT_TOKEN_URL = 'https://api.weixin.qq.com/sns/oauth2/access_token';
const WECHAT_USERINFO_URL = 'https://api.weixin.qq.com/sns/userinfo';

type WeChatTokenResponse = {
  access_token?: string;
  errcode?: number;
  errmsg?: string;
  expires_in?: number;
  openid?: string;
  refresh_token?: string;
  scope?: string;
  unionid?: string;
};

export const wechatProvider = {
  id: 'wechat',
  name: 'WeChat',
  type: 'oauth' as const,

  async createAuthorizationURL(options: {
    state: string;
    scopes: string[];
    redirectURI: string;
  }) {
    const params = new URLSearchParams({
      appid: process.env.AUTH_WECHAT_ID!,
      redirect_uri: options.redirectURI,
      response_type: 'code',
      scope: options.scopes.join(' '),
      state: options.state,
    });

    return `${WECHAT_AUTHORIZATION_URL}?${params.toString()}`;
  },

  async validateAuthorizationCode({ code }: { code: string }) {
    const params = new URLSearchParams({
      appid: process.env.AUTH_WECHAT_ID!,
      secret: process.env.AUTH_WECHAT_SECRET!,
      code,
      grant_type: 'authorization_code',
    });

    const response = await fetch(`${WECHAT_TOKEN_URL}?${params.toString()}`);
    const data = (await response.json()) as WeChatTokenResponse;

    if (!response.ok || data.errcode) {
      throw new Error(data.errmsg ?? 'Failed to fetch WeChat OAuth token');
    }

    if (!data.access_token || !data.openid) {
      throw new Error('WeChat token response is missing required fields');
    }

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresIn: data.expires_in,
      tokenType: 'Bearer',
      // 将 openid/unionid 作为用户 ID
      profileId: data.unionid || data.openid,
      raw: data,
    };
  },

  async getUserInfo({ accessToken, profileId }: {
    accessToken: string;
    profileId: string;
  }) {
    const params = new URLSearchParams({
      access_token: accessToken,
      openid: profileId,
      lang: 'zh_CN',
    });

    const response = await fetch(`${WECHAT_USERINFO_URL}?${params.toString()}`);
    if (!response.ok) {
      return null;
    }

    const profile = await response.json() as {
      headimgurl?: string;
      nickname?: string;
      unionid?: string;
    };

    const syntheticEmail = `${profileId}@wechat.muniu`;

    return {
      id: profileId,
      email: syntheticEmail,
      name: profile.nickname || profileId,
      image: profile.headimgurl,
      emailVerified: false,
    };
  },
};
```

### 3.3 路由变体系统（借鉴 LobeChat）

```typescript
// src/lib/route-variants.ts

/**
 * 路由变体系统
 * 从 LobeChat 借鉴：根据设备和语言生成不同的路由变体
 *
 * LobeChat 使用方案：en-US__1 (语言__isMobile)
 * Muniu 使用方案：mobile__zh-CN (设备__语言)
 */

export type RouteVariant = {
  isMobile: boolean;
  locale: string;
};

export class RouteVariants {
  /**
   * 序列化路由变体
   */
  static serialize(variant: RouteVariant): string {
    const parts = [];
    if (variant.isMobile) parts.push('mobile');
    if (variant.locale) parts.push(variant.locale);
    return parts.join('__');
  }

  /**
   * 反序列化路由变体
   */
  static deserialize(serialized: string): RouteVariant {
    const parts = serialized.split('__');
    return {
      isMobile: parts.includes('mobile'),
      locale: parts.find(p => p !== 'mobile') || 'zh-CN',
    };
  }

  /**
   * 获取当前路由变体
   */
  static getCurrent(): RouteVariant {
    if (typeof window === 'undefined') {
      return { isMobile: false, locale: 'zh-CN' };
    }

    const isMobile = /Mobile|Android|iPhone/i.test(navigator.userAgent);
    const locale = localStorage.getItem('locale') || 'zh-CN';

    return { isMobile, locale };
  }

  /**
   * 生成路由路径
   */
  static generatePath(basePath: string, variant?: RouteVariant): string {
    const v = variant || RouteVariants.getCurrent();
    const serialized = RouteVariants.serialize(v);

    // PC 端不添加变体前缀
    if (!v.isMobile) {
      return basePath;
    }

    // 移动端添加变体前缀
    return `/mobile${basePath}`;
  }
}
```

### 3.4 设备检测（借鉴 LobeChat）

```typescript
// src/lib/detect-device.ts

/**
 * 设备检测工具
 * 从 LobeChat 移动端检测逻辑借鉴
 */

export type DeviceType = 'mobile' | 'tablet' | 'desktop';

export interface DeviceInfo {
  type: DeviceType;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  userAgent: string;
}

export function detectDevice(userAgent?: string): DeviceInfo {
  const ua = userAgent || (typeof window !== 'undefined' ? navigator.userAgent : '');

  const isMobile = /Mobile|Android|iPhone|iPad/i.test(ua) && !/iPad/i.test(ua);
  const isTablet = /iPad|Tablet/i.test(ua);
  const isDesktop = !isMobile && !isTablet;

  let type: DeviceType = 'desktop';
  if (isMobile) type = 'mobile';
  else if (isTablet) type = 'tablet';

  return {
    type,
    isMobile,
    isTablet,
    isDesktop,
    userAgent: ua,
  };
}

/**
 * 是否为移动设备
 */
export function isMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return detectDevice().isMobile;
}

/**
 * 是否为触摸设备
 */
export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    // @ts-ignore
    navigator.msMaxTouchPoints > 0
  );
}
```

---

## 四、OpenClaw 数据库设计

### 4.1 数据库 Schema（Drizzle）

```typescript
// src/server/db/schema.ts

import { pgTable, uuid, varchar, text, boolean, timestamp, integer } from 'drizzle-orm/pg-core';
import { users } from './user.schema'; // 假设已有用户表

/**
 * OpenClaw Hosts 表
 */
export const openclawHosts = pgTable('openclaw_hosts', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),

  // 基本信息
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description'),
  isDefault: boolean('is_default').default(false),

  // Gateway 连接配置
  gatewayWsUrl: text('gateway_ws_url').notNull(),
  gatewayApiUrl: text('gateway_api_url'),

  // 认证信息
  authToken: text('auth_token'),
  authPassword: text('auth_password'),

  // 状态信息
  status: varchar('status', { length: 20 }).default('offline'),
  lastConnectedAt: timestamp('last_connected_at'),
  lastError: text('last_error'),

  // 统计信息
  nodeCount: integer('node_count').default(0),

  // 时间戳
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});
```

---

## 五、API 路由实现

### 5.1 OpenClaw Host API

```typescript
// src/app/api/openclaw/user/hosts/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/config';
import { db } from '@/server/db';
import { openclawHosts } from '@/server/db/schema';
import { eq, desc } from 'drizzle-orm';

/**
 * GET /api/openclaw/user/hosts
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

  const [host] = await db.insert(openclawHosts)
    .values({
      id: crypto.randomUUID(),
      userId: session.user.id,
      name,
      description,
      isDefault: false,
      gatewayWsUrl,
      gatewayApiUrl: gatewayWsUrl.replace('wss://', 'https://').replace('ws://', 'http://').replace('/ws', '/api'),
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

---

## 六、前端实现

### 6.1 Zustand Store

```typescript
// src/store/openclaw/hostStore.ts

import { create } from 'zustand';

interface Host {
  id: string;
  name: string;
  status: 'online' | 'offline' | 'error';
  gatewayWsUrl: string;
}

interface OpenClawState {
  hosts: Host[];
  loading: boolean;
  error: string | null;

  setHosts: (hosts: Host[]) => void;
  addHost: (host: Host) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useHostStore = create<OpenClawState>((set) => ({
  hosts: [],
  loading: false,
  error: null,

  setHosts: (hosts) => set({ hosts }),
  addHost: (host) => set((state) => ({ hosts: [...state.hosts, host] })),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
}));
```

### 6.2 React Hook

```typescript
// src/hooks/openclaw/useHosts.ts

import { useCallback, useEffect } from 'react';
import { useHostStore } from '@/store/openclaw/hostStore';

export const useHosts = () => {
  const { hosts, loading, error, setHosts, setLoading, setError, addHost } = useHostStore();

  const fetchHosts = useCallback(async () => {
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
  }, [setHosts, setLoading, setError]);

  const createHost = useCallback(async (data: any) => {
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

      addHost(result.host);
      return result.host;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [addHost, setLoading, setError]);

  useEffect(() => {
    fetchHosts();
  }, [fetchHosts]);

  return {
    hosts,
    loading,
    error,
    refetch: fetchHosts,
    createHost,
  };
};
```

### 6.3 移动端组件

```typescript
// src/components/mobile/MobileLayout.tsx

'use client';

import { usePathname } from 'next/navigation';
import { MobileHeader } from './MobileHeader';
import { MobileTabBar } from './MobileTabBar';

export function MobileLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // 某些页面不显示底部导航
  const hideTabBar = pathname.startsWith('/chat') ||
                    pathname.startsWith('/openclaw/hosts/');

  return (
    <div className="mobile-layout">
      <MobileHeader />
      <main className="mobile-main">
        {children}
      </main>
      {!hideTabBar && <MobileTabBar />}
    </div>
  );
}
```

```typescript
// src/components/mobile/MobileTabBar.tsx

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function MobileTabBar() {
  const pathname = usePathname();

  const tabs = [
    { path: '/mobile', label: '首页', icon: '🏠' },
    { path: '/mobile/chat', label: '聊天', icon: '💬' },
    { path: '/mobile/agents', label: 'Agent', icon: '🤖' },
    { path: '/openclaw', label: 'OpenClaw', icon: '🔌' },
    { path: '/mobile/profile', label: '我的', icon: '👤' },
  ];

  return (
    <nav className="mobile-tab-bar">
      {tabs.map((tab) => (
        <Link
          key={tab.path}
          href={tab.path}
          className={`tab-item ${pathname === tab.path ? 'active' : ''}`}
        >
          <span className="tab-icon">{tab.icon}</span>
          <span className="tab-label">{tab.label}</span>
        </Link>
      ))}
    </nav>
  );
}
```

---

## 七、PWA 配置（借鉴 LobeChat）

### 7.1 PWA Manifest

```json
// public/manifest.json
{
  "name": "Muniu - AI Assistant",
  "short_name": "Muniu",
  "description": "AI-powered chat and automation platform",
  "start_url": "/mobile",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#1677ff",
  "orientation": "portrait",
  "icons": [
    {
      "src": "/icons/icon-192x192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icons/icon-512x512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any maskable"
    }
  ],
  "categories": ["productivity", "ai"],
  "shortcuts": [
    {
      "name": "Chat",
      "short_name": "Chat",
      "description": "Start a new chat",
      "url": "/mobile/chat",
      "icons": [{ "src": "/icons/chat-icon.png", "sizes": "192x192" }]
    },
    {
      "name": "OpenClaw",
      "short_name": "OpenClaw",
      "description": "Manage your gateways",
      "url": "/openclaw",
      "icons": [{ "src": "/icons/openclaw-icon.png", "sizes": "192x192" }]
    }
  ]
}
```

### 7.2 Next.js 配置

```javascript
// next.config.js

const createNextPlugin = require('@serwist/next').default;

const withSerwist = createNextPlugin({
  swSrc: 'src/app/sw.ts',
  swDest: 'public/sw.js',
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // PWA 支持
  async headers() {
    return [
      {
        source: '/manifest.json',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};

module.exports = withSerwist(nextConfig);
```

---

## 八、环境变量配置

```bash
# .env.local

# 应用配置
NEXT_PUBLIC_APP_URL=https://muniu.example.com
NEXT_PUBLIC_OPENCLAW_URL=https://openclaw.example.com

# Better Auth
AUTH_SECRET=your-secret-key-here
AUTH_GOOGLE_ID=your-google-client-id
AUTH_GOOGLE_SECRET=your-google-client-secret
AUTH_GITHUB_ID=your-github-client-id
AUTH_GITHUB_SECRET=your-github-client-secret

# ⭐ 微信登录（从 LobeChat 借鉴）
AUTH_WECHAT_ID=your-wechat-appid
AUTH_WECHAT_SECRET=your-wechat-secret

# Cookie 配置（支持跨域）
COOKIE_DOMAIN=.example.com

# 数据库
DATABASE_URL=postgresql://user:password@localhost:5432/muniu
```

---

## 九、用户注册时创建默认 Host

```typescript
// src/lib/auth/config.ts (修改部分)

import { betterAuth } from 'better-auth';
import { db } from '@/server/db';
import { openclawHosts } from '@/server/db/schema';

export const auth = betterAuth({
  // ... 其他配置

  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          // ⭐ 用户注册后自动创建 OpenClaw 默认 Host
          try {
            const shortUserId = user.id.substring(0, 8);
            const defaultGatewayUrl = `wss://${shortUserId}.gateway.openclaw.example.com/ws`;

            await db.insert(openclawHosts).values({
              id: crypto.randomUUID(),
              userId: user.id,
              name: 'My OpenClaw Gateway',
              description: 'Default Gateway host',
              isDefault: true,
              gatewayWsUrl: defaultGatewayUrl,
              status: 'offline',
              nodeCount: 0,
            });
          } catch (error) {
            console.error('Failed to create default OpenClaw host:', error);
            // 不影响注册流程
          }
        },
      },
    },
  },
});
```

---

## 十、开发优先级

### Week 1: 基础设施 + 认证
- [ ] 设置项目结构（路由组）
- [ ] 从 LobeChat 复制 Better Auth 配置
- [ ] 集成微信登录
- [ ] 创建数据库 schema（openclaw_hosts）
- [ ] 实现路由变体系统

### Week 2: Muniu H5
- [ ] 创建 mobile 路由组
- [ ] 实现移动端布局组件
- [ ] 实现聊天页面
- [ ] 实现 Agent 页面
- [ ] PWA 配置

### Week 3: OpenClaw H5
- [ ] 创建 openclaw 路由组
- [ ] 实现 Host API
- [ ] 实现主机列表和详情页面
- [ ] 实现 Gateway 连接测试
- [ ] 测试微信登录流程

---

## 十一、总结

### 从 LobeChat 借鉴的内容

| 内容 | 来源 | 用途 |
|------|------|------|
| **Better Auth 配置** | `src/libs/better-auth/define-config.ts` | 认证系统 |
| **微信登录** | `src/libs/better-auth/sso/providers/wechat.ts` | OAuth 登录 |
| **路由变体系统** | `src/app/[variants]/` 架构 | mobile/desktop 区分 |
| **设备检测** | 移动端适配逻辑 | 响应式设计 |
| **PWA 配置** | `next.config.js` + manifest | 移动端支持 |

### Muniu 项目特色

- ✅ 以 muniu 为主目录
- ✅ 整合 LobeChat 的移动端架构
- ✅ 支持 Muniu H5 + OpenClaw H5
- ✅ 统一的认证系统
- ✅ 为后续其他移动应用预留扩展空间

这个架构既保持了 Muniu 项目的独立性，又能充分利用 LobeChat 的成熟经验！

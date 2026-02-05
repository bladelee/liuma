# Muniu 项目移动端移植方案

## 一、Muniu 项目架构分析

### 1.1 技术栈

| 类别 | 技术 | 版本 |
|------|------|------|
| 框架 | Next.js | 15.3.2 (App Router) |
| UI | React | 19.2.0 |
| 样式 | Tailwind CSS | v4 |
| UI 组件库 | Radix UI | - |
| 状态管理 | Zustand | 5.0.8 |
| 数据获取 | SWR | 2.3.6 |
| 认证 | Better Auth | 1.3.34 |
| 数据库 | Drizzle ORM + PostgreSQL | - |
| AI SDK | Vercel AI SDK | 5.0.82 |
| 国际化 | next-intl | 4.4.0 |
| 动画 | Framer Motion | 12.23.24 |
| 移动端组件 | Vaul | 1.1.2 |

### 1.2 目录结构

```
muniu/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (auth)/            # 认证路由组
│   │   ├── (chat)/            # 聊天路由组（主界面）
│   │   ├── (public)/          # 公共路由
│   │   ├── (chat)/(admin)/    # 管理后台
│   │   ├── api/               # API 路由
│   │   │   ├── thread/        # 线程管理
│   │   │   ├── chat/          # 聊天接口
│   │   │   ├── agent/         # Agent 管理
│   │   │   ├── user/          # 用户管理
│   │   │   ├── storage/       # 文件存储
│   │   │   ├── mcp/           # MCP 服务
│   │   │   ├── workflow/      # 工作流
│   │   │   └── ...
│   │   ├── layout.tsx         # 根布局
│   │   └── globals.css        # 全局样式
│   ├── components/            # React 组件
│   │   ├── ui/                # Radix UI 组件
│   │   ├── layouts/           # 布局组件
│   │   │   ├── app-sidebar.tsx
│   │   │   ├── app-header.tsx
│   │   │   └── ...
│   │   ├── agent/             # Agent 组件
│   │   ├── user/              # 用户组件
│   │   └── workflow/          # 工作流组件
│   ├── lib/                   # 核心库
│   │   ├── auth/              # 认证
│   │   ├── ai/                # AI 功能
│   │   ├── db/                # 数据库
│   │   └── user/              # 用户工具
│   ├── hooks/                 # 自定义 hooks
│   │   └── use-mobile.ts      # 移动端检测（已存在）
│   ├── i18n/                  # 国际化
│   ├── types/                 # TypeScript 类型
│   │   ├── chat.ts            # 聊天类型
│   │   ├── agent.ts           # Agent 类型
│   │   └── user.ts            # 用户类型
│   └── store/                 # Zustand 状态
├── public/                   # 静态资源
└── tests/                    # 测试文件
```

### 1.3 核心数据类型

#### ChatThread（聊天会话）
```typescript
type ChatThread = {
  id: string;
  title: string;
  userId: string;
  createdAt: Date;
};
```

#### ChatMessage（聊天消息）
```typescript
type ChatMessage = {
  id: string;
  threadId: string;
  role: 'user' | 'assistant' | 'system';
  parts: UIMessage['parts'];  // AI SDK 的 parts 格式
  metadata?: ChatMetadata;
  createdAt: Date;
};
```

#### Agent（智能体）
```typescript
type Agent = {
  id: string;
  name: string;
  description?: string;
  icon?: AgentIcon;
  userId: string;
  visibility: 'public' | 'private';
  instructions: {
    role?: string;
    systemPrompt?: string;
    mentions?: ChatMention[];
  };
  createdAt: Date;
  updatedAt: Date;
};
```

#### User（用户）
```typescript
type User = {
  id: string;
  name: string;
  email: string;
  image?: string;
  role: string;
  preferences?: UserPreferences | null;
};
```

### 1.4 API 接口总览

| 端点 | 方法 | 功能 |
|------|------|------|
| `/api/thread` | GET | 获取用户的所有线程 |
| `/api/thread` | POST | 创建新线程 |
| `/api/chat` | POST | 发送聊天消息（流式） |
| `/api/agent` | GET | 获取 Agents 列表 |
| `/api/agent` | POST | 创建 Agent |
| `/api/agent/[id]` | PUT | 更新 Agent |
| `/api/agent/[id]` | DELETE | 删除 Agent |
| `/api/user/preferences` | GET/PUT | 用户偏好设置 |
| `/api/storage/upload-url` | POST | 获取上传 URL |
| `/api/mcp` | GET | 获取 MCP 服务器列表 |
| `/api/workflow` | GET | 获取工作流列表 |

### 1.5 现有移动端支持

#### 已实现
- ✅ `use-mobile.ts` hook（768px 断点）
- ✅ Tailwind 响应式类
- ✅ Vaul 移动端抽屉组件
- ✅ 响应式布局

#### 缺失
- ❌ PWA 配置（无 manifest.json、无 Service Worker）
- ❌ 移动端专属路由结构
- ❌ 移动端底部导航栏
- ❌ 移动端视口优化（禁止缩放、刘海屏适配）
- ❌ 触摸手势支持
- ❌ 离线功能

---

## 二、移植方案：从 LobeChat 移植移动端功能

### 2.1 方案概述

由于 **Muniu 和 LobeChat 的后端 API 完全不同**，移植策略为：

1. **保留** Muniu 的现有架构（Next.js 15 + Tailwind + Radix UI）
2. **引入** LobeChat 的移动端路由变体系统
3. **适配** Muniu 的 REST API
4. **新增** PWA 配置和移动端优化

### 2.2 架构对比

| 方面 | LobeChat | Muniu | 移植方案 |
|------|----------|-------|---------|
| **框架** | Next.js 16 | Next.js 15 | 保持 Muniu 版本 |
| **移动端方案** | `[variants]` 动态路由 | 无 | **引入** 路由变体系统 |
| **样式** | antd-style | Tailwind CSS v4 | 保持 Tailwind |
| **UI 组件** | Ant Design + @lobehub/ui | Radix UI | 保持 Radix UI |
| **路由** | react-router-dom (SPA) | App Router | **保持** App Router，用条件渲染替代 |
| **状态管理** | Zustand | Zustand | 兼容 |
| **数据获取** | SWR + tRPC | SWR + REST | **适配** 为 REST API |
| **PWA** | Serwist | 无 | **新增** Serwist |

### 2.3 关键设计决策

#### 决策 1：不完全采用 LobeChat 的 SPA 路由
**原因**：
- Muniu 已经深度使用 Next.js App Router
- 切换到 react-router-dom 会导致大量重构
- App Router 的 SSR 性能更好

**方案**：
- 保留 Next.js App Router
- 使用条件渲染实现移动端/桌面端分离
- 采用客户端组件检测设备类型

#### 决策 2：不引入 @lobehub/ui
**原因**：
- Muniu 已有完整的 Radix UI 组件库
- @lobehub/ui 依赖 antd-style，与 Tailwind 冲突
- 增加包体积和复杂度

**方案**：
- 使用现有 Radix UI 组件
- 添加移动端特定样式（底部导航栏、移动端输入框等）

#### 决策 3：REST API 适配层
**原因**：
- LobeChat 使用 tRPC（类型安全 RPC）
- Muniu 使用 REST API
- 需要保持类型安全

**方案**：
- 创建 API 服务层封装
- 使用 Zod 验证响应数据
- 保持 SWR 的数据获取模式

---

## 三、详细移植步骤

### 步骤 1：创建路由变体工具

#### 1.1 创建类型定义

```typescript
// src/types/route.ts
export type RouteVariants = {
  isMobile: boolean;
  locale: string;
};

export const DEFAULT_VARIANTS: RouteVariants = {
  isMobile: false,
  locale: 'en',
};
```

#### 1.2 创建序列化工具

```typescript
// src/lib/utils/route-variants.ts
import type { RouteVariants } from '@/types/route';

const SPLITTER = '__';

export class RouteVariants {
  static serialize(variants: RouteVariants): string {
    return [variants.locale, Number(variants.isMobile)].join(SPLITTER);
  }

  static deserialize(serialized: string): RouteVariants {
    try {
      const [locale, isMobile] = serialized.split(SPLITTER);
      return {
        isMobile: isMobile === '1',
        locale: locale || 'en',
      };
    } catch {
      return { isMobile: false, locale: 'en' };
    }
  }

  static create(options: Partial<RouteVariants> = {}): RouteVariants {
    return {
      isMobile: false,
      locale: 'en',
      ...options,
    };
  }
}
```

### 步骤 2：创建动态路由结构

#### 2.1 创建路由组

```
src/app/
├── (mobile)/              # 移动端路由组
│   ├── chat/
│   │   ├── page.tsx      # 移动端聊天页面
│   │   └── layout.tsx    # 移动端聊天布局
│   ├── agent/
│   │   └── page.tsx      # 移动端 Agent 页面
│   ├── settings/
│   │   └── page.tsx      # 移动端设置页面
│   ├── layout.tsx        # 移动端根布局（含底部导航）
│   └── page.tsx          # 移动端首页
├── (desktop)/            # 桌面端路由组（现有结构）
│   └── ...               # 保持现有 (chat) 路由组
└── layout.tsx            # 根布局（检测设备类型）
```

#### 2.2 修改根布局

```typescript
// src/app/layout.tsx
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { ReactNode } from 'react';

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const headersList = await headers();
  const userAgent = headersList.get('user-agent') || '';

  // 简单的移动端检测（服务端）
  const isMobile = /Mobile|Android|iPhone|iPad/i.test(userAgent);

  // 根据设备类型重定向到对应的路由组
  // 注意：这里使用中间件或客户端组件会更好
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

#### 2.3 创建设备检测中间件

```typescript
// src/middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { RouteVariants } from '@/lib/utils/route-variants';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 跳过 API 路由和静态资源
  if (pathname.startsWith('/api') || pathname.startsWith('/_next')) {
    return NextResponse.next();
  }

  // 检测设备类型
  const userAgent = request.headers.get('user-agent') || '';
  const isMobile = /Mobile|Android|iPhone|iPad/i.test(userAgent);

  // 获取语言
  const acceptLanguage = request.headers.get('accept-language') || 'en';
  const locale = acceptLanguage.split(',')[0].split('-')[0];

  // 构建变体
  const variants = RouteVariants.serialize({ isMobile, locale });

  // 重定向到对应的路由组
  const url = request.nextUrl.clone();
  url.pathname = `/${variants}${pathname}`;

  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
```

### 步骤 3：创建移动端布局组件

#### 3.1 移动端根布局

```typescript
// src/app/(mobile)/layout.tsx
'use client';

import { useIsMobile } from '@/hooks/use-mobile';
import { MobileTabBar } from '@/components/layouts/mobile-tab-bar';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function MobileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isMobile = useIsMobile();
  const router = useRouter();

  // 如果不是移动端，重定向到桌面端
  useEffect(() => {
    if (!isMobile) {
      router.push('/');
    }
  }, [isMobile, router]);

  if (!isMobile) {
    return null;
  }

  return (
    <div className="mobile-container h-screen w-full overflow-hidden">
      {/* 主内容区域 */}
      <main className="h-full overflow-y-auto pb-16">
        {children}
      </main>

      {/* 底部导航栏 */}
      <MobileTabBar />
    </div>
  );
}
```

#### 3.2 移动端底部导航栏

```typescript
// src/components/layouts/mobile-tab-bar.tsx
'use client';

import { Home, MessageSquare, Compass, User } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

const TABS = [
  { key: 'home', label: '首页', icon: Home, path: '/' },
  { key: 'chat', label: '聊天', icon: MessageSquare, path: '/chat' },
  { key: 'agent', label: '助手', icon: Compass, path: '/agent' },
  { key: 'profile', label: '我的', icon: User, path: '/profile' },
] as const;

export function MobileTabBar() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 h-16 bg-background border-t">
      <div className="grid h-full grid-cols-4 items-center">
        {TABS.map(({ key, label, icon: Icon, path }) => {
          const isActive = pathname === path;

          return (
            <button
              key={key}
              onClick={() => router.push(path)}
              className={cn(
                'flex flex-col items-center justify-center gap-1',
                isActive ? 'text-primary' : 'text-muted-foreground',
              )}
            >
              <Icon className="h-5 w-5" />
              <span className="text-xs">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
```

### 步骤 4：创建 API 服务层

#### 4.1 API 客户端基础配置

```typescript
// src/lib/api/client.ts
import { toast } from 'sonner';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const apiClient = {
  async request<T>(
    endpoint: string,
    options?: RequestInit,
  ): Promise<T> {
    const response = await fetch(`/api${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new ApiError(response.status, error.message || 'Request failed');
    }

    return response.json();
  },

  get<T>(endpoint: string) {
    return this.request<T>(endpoint);
  },

  post<T>(endpoint: string, data?: unknown) {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  put<T>(endpoint: string, data?: unknown) {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  delete<T>(endpoint: string) {
    return this.request<T>(endpoint, {
      method: 'DELETE',
    });
  },
};
```

#### 4.2 线程 API 服务

```typescript
// src/lib/api/thread.ts
import { apiClient } from './client';
import type { ChatThread } from '@/types/chat';

export const threadApi = {
  /**
   * 获取用户的所有线程
   */
  list: (): Promise<ChatThread[]> => {
    return apiClient.get<ChatThread[]>('/thread');
  },

  /**
   * 获取单个线程详情
   */
  get: (id: string): Promise<ChatThread> => {
    return apiClient.get<ChatThread>(`/thread/${id}`);
  },

  /**
   * 创建新线程
   */
  create: (data: { title?: string }): Promise<ChatThread> => {
    return apiClient.post<ChatThread>('/thread', data);
  },

  /**
   * 更新线程
   */
  update: (id: string, data: Partial<ChatThread>): Promise<ChatThread> => {
    return apiClient.put<ChatThread>(`/thread/${id}`, data);
  },

  /**
   * 删除线程
   */
  delete: (id: string): Promise<void> => {
    return apiClient.delete<void>(`/thread/${id}`);
  },
};
```

#### 4.3 Agent API 服务

```typescript
// src/lib/api/agent.ts
import { apiClient } from './client';
import type { Agent, AgentSummary } from '@/types/agent';
import type { AgentCreateSchema, AgentQuerySchema } from '@/types/agent';

export const agentApi = {
  /**
   * 获取 Agents 列表
   */
  list: (params?: AgentQuerySchema): Promise<AgentSummary[]> => {
    const queryParams = new URLSearchParams(params as any).toString();
    return apiClient.get<AgentSummary[]>(`/agent?${queryParams}`);
  },

  /**
   * 获取单个 Agent 详情
   */
  get: (id: string): Promise<Agent> => {
    return apiClient.get<Agent>(`/agent/${id}`);
  },

  /**
   * 创建 Agent
   */
  create: (data: z.infer<typeof AgentCreateSchema>): Promise<Agent> => {
    return apiClient.post<Agent>('/agent', data);
  },

  /**
   * 更新 Agent
   */
  update: (
    id: string,
    data: Partial<z.infer<typeof AgentCreateSchema>>,
  ): Promise<Agent> => {
    return apiClient.put<Agent>(`/agent/${id}`, data);
  },

  /**
   * 删除 Agent
   */
  delete: (id: string): Promise<void> => {
    return apiClient.delete<void>(`/agent/${id}`);
  },
};
```

### 步骤 5：创建 SWR Hooks

```typescript
// src/lib/api/hooks.ts
import useSWR from 'swr';
import { threadApi } from './thread';
import { agentApi } from './agent';
import { chatApi } from './chat';

// Thread hooks
export const useThreads = () => {
  return useSWR('/threads', () => threadApi.list());
};

export const useThread = (id: string) => {
  return useSWR(id ? `/thread/${id}` : null, () => threadApi.get(id));
};

// Agent hooks
export const useAgents = (params?: AgentQuerySchema) => {
  const key = `/agents?${new URLSearchParams(params as any).toString()}`;
  return useSWR(key, () => agentApi.list(params));
};

export const useAgent = (id: string) => {
  return useSWR(id ? `/agent/${id}` : null, () => agentApi.get(id));
};

// Chat hooks (流式响应)
export const useChat = () => {
  const chat = async (data: ChatApiSchemaRequestBody) => {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('Chat request failed');
    }

    return response.body; // 返回流
  };

  return { chat };
};
```

### 步骤 6：配置 PWA

#### 6.1 安装依赖

```bash
pnpm add @serwist/next @serwist/next-window
```

#### 6.2 创建 Web App Manifest

```typescript
// src/app/manifest.ts
import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Muniu Chat',
    short_name: 'Muniu',
    description: 'AI-powered chatbot with multiple agents',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#000000',
    orientation: 'portrait',
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    screenshots: [
      {
        src: '/screenshots/mobile-1.png',
        sizes: '390x844',
        type: 'image/png',
        form_factor: 'narrow',
      },
    ],
  };
}
```

#### 6.3 创建 Service Worker

```typescript
// src/app/sw.ts
import { defaultCache } from '@serwist/next/worker';
import type { PrecacheEntry, SerwistGlobalConfig } from 'serwist';
import { Serwist } from 'serwist';

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const serwist = new Serwist({
  clientsClaim: true,
  navigationPreload: true,
  precacheEntries: self.__SW_MANIFEST,
  runtimeCaching: defaultCache,
  skipWaiting: true,
});

serwist.addEventListeners();
```

#### 6.4 配置 Next.js

```typescript
// next.config.ts
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { withSerwist } from '@serwist/next';

const nextConfig: NextConfig = {
  // ... 现有配置
};

const withNextIntl = createNextIntlPlugin();

export default withSerwist(withNextIntl(nextConfig), {
  swSrc: 'src/app/sw.ts',
  swDest: 'public/sw.js',
});
```

### 步骤 7：优化移动端视口

```typescript
// src/app/layout.tsx
import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'Muniu Chat',
  description: 'AI-powered chatbot',
  // ... 其他 metadata
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  minimumScale: 1,
  maximumScale: 1,  // 禁止缩放
  userScalable: false,
  viewportFit: 'cover',  // 适配刘海屏
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#000000' },
  ],
};
```

### 步骤 8：创建移动端聊天页面

```typescript
// src/app/(mobile)/chat/page.tsx
'use client';

import { useThreads } from '@/lib/api/hooks';
import { useIsMobile } from '@/hooks/use-mobile';
import { ChatList } from '@/components/chat/chat-list';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function MobileChatPage() {
  const isMobile = useIsMobile();
  const router = useRouter();
  const { data: threads, isLoading } = useThreads();

  if (!isMobile) {
    return null;
  }

  return (
    <div className="h-full flex flex-col">
      {/* 头部 */}
      <header className="h-14 border-b flex items-center justify-between px-4">
        <h1 className="text-lg font-semibold">聊天</h1>
        <button
          onClick={() => router.push('/chat/new')}
          className="p-2 rounded-full bg-primary text-primary-foreground"
        >
          <Plus className="h-5 w-5" />
        </button>
      </header>

      {/* 聊天列表 */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="p-4 text-center text-muted-foreground">
            加载中...
          </div>
        ) : threads && threads.length > 0 ? (
          <ChatList threads={threads} />
        ) : (
          <div className="p-4 text-center text-muted-foreground">
            还没有聊天记录
          </div>
        )}
      </div>
    </div>
  );
}
```

### 步骤 9：创建移动端输入组件

```typescript
// src/components/chat/mobile-chat-input.tsx
'use client';

import { useState } from 'react';
import { Send, Paperclip, Mic } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

export function MobileChatInput({
  onSend,
  isLoading,
}: {
  onSend: (message: string) => void;
  isLoading?: boolean;
}) {
  const [message, setMessage] = useState('');

  const handleSubmit = () => {
    if (message.trim() && !isLoading) {
      onSend(message.trim());
      setMessage('');
    }
  };

  return (
    <div className="fixed bottom-16 left-0 right-0 p-2 bg-background border-t">
      <div className="flex items-end gap-2">
        {/* 附件按钮 */}
        <Button
          variant="ghost"
          size="icon"
          className="shrink-0 h-10 w-10"
        >
          <Paperclip className="h-5 w-5" />
        </Button>

        {/* 输入框 */}
        <Textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="输入消息..."
          className="min-h-[40px] max-h-32 resize-none"
          rows={1}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit();
            }
          }}
        />

        {/* 语音按钮 */}
        <Button
          variant="ghost"
          size="icon"
          className="shrink-0 h-10 w-10"
        >
          <Mic className="h-5 w-5" />
        </Button>

        {/* 发送按钮 */}
        <Button
          onClick={handleSubmit}
          disabled={!message.trim() || isLoading}
          size="icon"
          className="shrink-0 h-10 w-10"
        >
          <Send className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
```

---

## 四、文件迁移清单

### 4.1 需要新建的文件

| 文件路径 | 来源 | 说明 |
|---------|------|------|
| `src/types/route.ts` | 新建 | 路由变体类型 |
| `src/lib/utils/route-variants.ts` | 新建 | 路由变体工具类 |
| `src/middleware.ts` | 新建 | 设备检测中间件 |
| `src/app/(mobile)/layout.tsx` | 新建 | 移动端根布局 |
| `src/app/(mobile)/page.tsx` | 新建 | 移动端首页 |
| `src/app/(mobile)/chat/page.tsx` | 新建 | 移动端聊天页面 |
| `src/app/(mobile)/agent/page.tsx` | 新建 | 移动端 Agent 页面 |
| `src/app/(mobile)/settings/page.tsx` | 新建 | 移动端设置页面 |
| `src/app/(mobile)/profile/page.tsx` | 新建 | 移动端个人中心 |
| `src/components/layouts/mobile-tab-bar.tsx` | 新建 | 底部导航栏 |
| `src/components/chat/mobile-chat-input.tsx` | 新建 | 移动端输入框 |
| `src/lib/api/client.ts` | 新建 | API 客户端基础 |
| `src/lib/api/thread.ts` | 新建 | 线程 API |
| `src/lib/api/agent.ts` | 新建 | Agent API |
| `src/lib/api/chat.ts` | 新建 | 聊天 API |
| `src/lib/api/hooks.ts` | 新建 | SWR Hooks |
| `src/app/manifest.ts` | 新建 | PWA Manifest |
| `src/app/sw.ts` | 新建 | Service Worker |

### 4.2 需要修改的文件

| 文件路径 | 修改内容 |
|---------|---------|
| `src/app/layout.tsx` | 添加移动端视口配置 |
| `next.config.ts` | 添加 Serwist PWA 配置 |
| `src/hooks/use-mobile.ts` | 可选：优化移动端检测逻辑 |
| `src/app/globals.css` | 可选：添加移动端特定样式 |

---

## 五、技术对比与适配策略

### 5.1 API 调用适配

#### LobeChat (tRPC)
```typescript
const { data } = trpc.session.list.useSWR();
```

#### Muniu (REST + SWR)
```typescript
const { data } = useSWR('/threads', () => threadApi.list());
```

### 5.2 路由系统适配

#### LobeChat (React Router)
```typescript
const navigate = useNavigate();
navigate('/agent');
```

#### Muniu (Next.js App Router)
```typescript
const router = useRouter();
router.push('/agent');
```

### 5.3 样式系统适配

#### LobeChat (antd-style)
```typescript
const styles = createStaticStyles(({ css }) => ({
  container: css`
    position: fixed;
    z-index: 100;
  `,
}));
```

#### Muniu (Tailwind CSS)
```typescript
<div className="fixed z-[100]" />
```

### 5.4 数据模型适配

| LobeChat | Muniu | 适配策略 |
|----------|-------|---------|
| `Session` | `ChatThread` | 创建适配器函数 |
| `Message` | `ChatMessage` | 字段映射 |
| `Agent` | `Agent` | 直接兼容 |

---

## 六、实施优先级

### Phase 1：核心架构（第 1-2 周）
- [ ] 创建路由变体工具类
- [ ] 配置设备检测中间件
- [ ] 创建移动端路由组结构
- [ ] 实现 API 服务层

### Phase 2：基础 UI（第 3-4 周）
- [ ] 创建移动端根布局
- [ ] 实现底部导航栏
- [ ] 创建移动端聊天列表
- [ ] 创建移动端输入组件

### Phase 3：功能页面（第 5-6 周）
- [ ] 实现移动端聊天页面
- [ ] 实现移动端 Agent 页面
- [ ] 实现移动端设置页面
- [ ] 实现移动端个人中心

### Phase 4：PWA 配置（第 7 周）
- [ ] 配置 Web App Manifest
- [ ] 实现 Service Worker
- [ ] 添加应用图标
- [ ] 测试离线功能

### Phase 5：优化与测试（第 8 周）
- [ ] 性能优化
- [ ] 触摸手势支持
- [ ] 跨浏览器测试
- [ ] Bug 修复

---

## 七、注意事项

### 7.1 兼容性
- 保持桌面端功能不受影响
- 移动端和桌面端可以共享大部分组件
- 使用响应式设计逐步增强体验

### 7.2 性能
- 使用动态导入分割代码
- 优化移动端首屏加载
- 合理使用 SWR 缓存策略

### 7.3 用户体验
- 保持与桌面端一致的功能
- 优化触摸交互（更大的点击区域）
- 提供加载状态和错误提示

---

## 八、附录

### 8.1 依赖安装命令

```bash
# PWA 支持
pnpm add @serwist/next @serwist/next-window

# 可选：触摸手势
pnpm add @use-gesture/react

# 可选：移动端优化
pnpm add mobile-detect
```

### 8.2 参考资源

- [Serwist 文档](https://serwist.pages.dev/)
- [Next.js App Router](https://nextjs.org/docs/app)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Radix UI](https://www.radix-ui.com/)
- [SWR](https://swr.vercel.app/)

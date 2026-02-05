# LobeChat 项目架构分析与移动端移植方案

## 一、项目架构总览

### 1.1 技术栈

| 类别 | 技术 | 版本 |
|------|------|------|
| 框架 | Next.js | 16.x (App Router) |
| UI | React | 19.x |
| 路由 | react-router-dom | 7.13.0 |
| 状态管理 | Zustand | 5.0.4 |
| 数据获取 | SWR + tRPC | - |
| UI组件 | Ant Design 6 + @lobehub/ui | - |
| 样式 | antd-style (CSS-in-JS) | 4.1.0 |
| 数据库 | Drizzle ORM + PostgreSQL | - |

### 1.2 目录结构

```
lobe-chat/
├── apps/desktop/              # Electron 桌面应用
├── packages/                  # 共享包
│   ├── database/             # 数据库 schema、models、repositories
│   ├── agent-runtime/        # Agent 运行时
│   ├── desktop-bridge/       # 桌面/通用工具 (RouteVariants等)
│   └── ...
├── src/
│   ├── app/[variants]/       # 动态路由变体 (移动端/桌面端分离)
│   │   ├── (mobile)/        # 移动端路由
│   │   ├── (main)/          # 桌面端路由
│   │   ├── (auth)/          # 认证路由
│   │   └── (desktop)/       # 桌面应用专属路由
│   ├── store/               # Zustand 状态管理
│   ├── services/            # 客户端服务
│   ├── server/              # 服务端 (tRPC routers)
│   ├── features/            # 功能模块 (ChatInput等)
│   ├── components/          # 共享组件
│   └── hooks/               # 自定义 hooks
└── e2e/                     # E2E 测试
```

---

## 二、移动端实现详细分析

### 2.1 核心架构：PWA + 响应式设计

**LobeChat 不是 React Native 应用**，而是使用 **PWA (Progressive Web App)** 方案实现移动端体验。

### 2.2 移动端路由系统（核心机制）

#### 路由变体序列化机制

```typescript
// packages/desktop-bridge/src/routeVariants.ts
export interface IRouteVariants {
  isMobile: boolean;
  locale: Locales;
  neutralColor?: string;
  primaryColor?: string;
}

export class RouteVariants {
  // 序列化: locale__isMobile (如: "en-US__1")
  static serializeVariants = (variants: IRouteVariants): string =>
    [variants.locale, Number(variants.isMobile)].join('__');

  // 反序列化
  static deserializeVariants = (serialized: string): IRouteVariants => {
    const [locale, isMobile] = serialized.split('__');
    return {
      isMobile: isMobile === '1',
      locale: isValidLocale(locale) ? locale : DEFAULT_LANG,
    };
  };
}
```

#### 动态路由入口

```typescript
// src/app/[variants]/page.tsx
const MobileRouter = dynamic(() => import('./(mobile)'), {
  loading: () => <Loading debugId={'Root'} />,
});

export default async (props: DynamicLayoutProps) => {
  const isMobile = await RouteVariants.getIsMobile(props);

  if (isMobile) return <MobileRouter />;
  return <DesktopRouter />;
};
```

**关键点**：通过 URL 参数 `/[variants]` 实现服务端渲染时的移动端/桌面端分离，确保代码完全分离。

### 2.3 移动端布局结构

```typescript
// src/app/[variants]/(mobile)/_layout/index.tsx
const MobileMainLayout: FC = () => {
  const location = useLocation();
  const showNav = MOBILE_NAV_ROUTES.has(location.pathname);

  return (
    <>
      <NavigatorRegistrar />
      <CloudBanner mobile />
      <MarketAuthProvider isDesktop={false}>
        <Suspense fallback={<Loading />}>
          <Outlet />
          {showNav && <NavBar />}  {/* 底部导航栏 */}
        </Suspense>
      </MarketAuthProvider>
    </>
  );
};
```

### 2.4 移动端底部导航栏

```typescript
// src/app/[variants]/(mobile)/_layout/NavBar.tsx
const NavBar = memo(() => {
  const activeKey = useActiveTabKey();
  const navigate = useNavigate();

  const items = [
    { key: 'chat', icon: MessageSquare, onClick: () => navigate('/agent') },
    { key: 'community', icon: Compass, onClick: () => navigate('/community') },
    { key: 'me', icon: User, onClick: () => navigate('/me') },
  ];

  return (
    <TabBar
      activeKey={activeKey}
      className={styles.container}
      height={MOBILE_TABBAR_HEIGHT}  // 48px
      items={items}
    />
  );
});
```

### 2.5 移动端检测

```typescript
// src/hooks/useIsMobile.ts
export const useIsMobile = (): boolean => {
  const { mobile } = useResponsive();  // antd-style 的响应式系统
  return useMemo(() => !!mobile, [mobile]);
};
```

**同步到全局状态**：
```typescript
// src/layout/GlobalProvider/StoreInitialization.tsx
const mobile = useIsMobile();
useStoreUpdater('isMobile', mobile);
```

### 2.6 移动端路由配置

```typescript
// src/app/[variants]/(mobile)/router/mobileRouter.config.tsx
export const mobileRoutes: RouteConfig[] = [
  {
    children: [
      { path: 'agent', children: [...] },      // 聊天
      { path: 'community', children: [...] },   // 发现/社区
      { path: 'settings', children: [...] },    // 设置
      { path: 'me', children: [...] },         // 个人中心
      { index: true, element: <MobileHome /> }, // 首页
    ],
    element: <MobileMainLayout />,
    path: '/',
  },
  // 独立路由（无主布局）
  { path: '/onboarding', element: <Onboarding /> },
  { path: '/share/t/:id', element: <ShareTopic /> },
];
```

### 2.7 PWA 配置

#### Service Worker

```typescript
// src/app/sw.ts
import { Serwist } from 'serwist';

const serwist = new Serwist({
  clientsClaim: true,
  navigationPreload: true,
  precacheEntries: self.__SW_MANIFEST,
  runtimeCaching: defaultCache,
  skipWaiting: true,
});
```

#### Web App Manifest

```typescript
// src/app/manifest.ts
const manifest = {
  name: 'LobeChat',
  short_name: 'LobeChat',
  display: 'standalone',
  theme_color: '#000000',
  background_color: '#000000',
  icons: [
    { sizes: '192x192', url: '/icons/icon-192x192.png', purpose: 'any' },
    { sizes: '192x192', url: '/icons/icon-192x192.maskable.png', purpose: 'maskable' },
    // ...
  ],
  screenshots: [
    { form_factor: 'narrow', url: '/screenshots/shot-1.mobile.png' },
    // ...
  ],
};
```

#### 视口配置

```typescript
// src/app/[variants]/layout.tsx
export const generateViewport = async (props: DynamicLayoutProps) => {
  const isMobile = await RouteVariants.getIsMobile(props);

  return {
    width: 'device-width',
    initialScale: 1,
    minimumScale: 1,
    maximumScale: 1,              // 移动端禁止缩放
    userScalable: false,          // 移动端禁止缩放
    viewportFit: 'cover',         // 适配刘海屏
    themeColor: [...],
  };
};
```

### 2.8 移动端专属组件

| 组件 | 路径 | 功能 |
|------|------|------|
| MobileTabBar | `src/app/[variants]/(mobile)/_layout/NavBar.tsx` | 底部导航 |
| MobileChatInput | `src/features/ChatInput/Mobile/index.tsx` | 聊天输入框（支持全屏展开） |
| MobileLayout | 各模块 layout | 移动端专属布局 |
| ClientResponsiveContent | `src/components/client/ClientResponsiveContent.tsx` | 响应式内容包裹器 |

---

## 三、API 集成方式

### 3.1 tRPC 架构

```typescript
// src/server/routers/mobile/index.ts
export const mobileRouter = router({
  agent: agentRouter,
  aiChat: aiChatRouter,
  aiModel: aiModelRouter,
  aiProvider: aiProviderRouter,
  chunk: chunkRouter,
  config: configRouter,
  document: documentRouter,
  file: fileRouter,
  knowledgeBase: knowledgeBaseRouter,
  market: marketRouter,
  message: messageRouter,
  session: sessionRouter,
  sessionGroup: sessionGroupRouter,
  topic: topicRouter,
  upload: uploadRouter,
  user: userRouter,
});
```

### 3.2 移动端 tRPC 路由

```typescript
// src/app/(backend)/trpc/mobile/[trpc]/route.ts
const handler = (req: NextRequest) => {
  const preparedReq = prepareRequestForTRPC(req);

  return fetchRequestHandler({
    createContext: () => createLambdaContext(req),
    endpoint: '/trpc/mobile',
    router: mobileRouter,
    req: preparedReq,
    responseMeta: createResponseMeta,
  });
};
```

### 3.3 客户端调用

```typescript
// 使用 SWR + tRPC hooks
import { trpc } from '@/libs/trpc';

const { data, error, mutate } = trpc.session.list.useSWR();
```

---

## 四、移植方案到另一个 Next.js 项目

### 4.1 方案概览

由于你的目标项目 **后端 API 不同**，移植时需要：
1. **保留** 前端架构（路由、组件、状态管理）
2. **替换** API 层（tRPC → REST/其他 API）
3. **适配** 后端数据结构

### 4.2 核心依赖安装

```bash
# 核心框架
pnpm add next@latest react@latest react-dom@latest

# 路由和状态
pnpm add react-router-dom zustand swr

# UI 库
pnpm add antd antd-style @lobehub/ui lucide-react

# 国际化
pnpm add react-i18next i18next

# PWA
pnpm add @serwist/next @khmyznikov/pwa-install

# 工具
pnpm add es-toolkit
```

### 4.3 目录结构移植

```
your-project/
├── src/
│   ├── app/[variants]/          # 动态路由（保留）
│   │   ├── (mobile)/           # 复制 LobeChat 移动端路由
│   │   ├── (desktop)/          # 可选：桌面端路由
│   │   ├── layout.tsx          # 视口配置
│   │   └── page.tsx            # 移动/桌面切换逻辑
│   ├── components/
│   │   └── client/             # 复制响应式组件
│   ├── features/               # 功能模块（选择性复制）
│   │   └── ChatInput/          # 聊天输入组件
│   ├── hooks/                  # 复制 useIsMobile 等
│   ├── services/               # ⚠️ 重写：API 服务层
│   │   ├── api.ts              # REST API 客户端
│   │   └── types.ts            # API 类型定义
│   ├── store/                  # 复制 Zustand stores（适配数据结构）
│   ├── utils/                  # 复制工具函数
│   │   └── server/
│   │       └── routeVariants.ts # 复制路由变体工具
│   ├── app/
│   │   ├── manifest.ts         # PWA manifest
│   │   └── sw.ts               # Service Worker
│   └── const/
│       └── layoutTokens.ts     # 布局常量
```

### 4.4 关键文件移植

#### 1. 路由变体工具（直接复制）

```typescript
// src/utils/server/routeVariants.ts
export const DEFAULT_LANG = 'en-US';

export type Locales = 'en-US' | 'zh-CN' | /* ... */;

export interface IRouteVariants {
  isMobile: boolean;
  locale: Locales;
  neutralColor?: string;
  primaryColor?: string;
}

export class RouteVariants {
  static serializeVariants = (variants: IRouteVariants): string =>
    [variants.locale, Number(variants.isMobile)].join('__');

  static deserializeVariants = (serialized: string): IRouteVariants => {
    const [locale, isMobile] = serialized.split('__');
    return {
      isMobile: isMobile === '1',
      locale: isValidLocale(locale) ? (locale as Locales) : DEFAULT_LANG,
    };
  };

  static getIsMobile = async (props: DynamicLayoutProps) => {
    const { variants } = await props.params;
    const { isMobile } = RouteVariants.deserializeVariants(variants);
    return isMobile;
  };
}
```

#### 2. 动态路由入口（复制并适配）

```typescript
// src/app/[variants]/page.tsx
import dynamic from 'next/dynamic';

const MobileRouter = dynamic(() => import('./(mobile)'), {
  loading: () => <Loading />,
});

const DesktopRouter = dynamic(() => import('./(desktop)'), {
  loading: () => <Loading />,
});

export default async (props: DynamicLayoutProps) => {
  const isMobile = await RouteVariants.getIsMobile(props);
  return isMobile ? <MobileRouter /> : <DesktopRouter />;
};
```

#### 3. 视口配置（直接复制）

```typescript
// src/app/[variants]/layout.tsx
export const generateViewport = async (props: DynamicLayoutProps) => {
  const isMobile = await RouteVariants.getIsMobile(props);
  return {
    width: 'device-width',
    initialScale: 1,
    ...(isMobile && { maximumScale: 1, userScalable: false }),
    viewportFit: 'cover',
  };
};
```

### 4.5 API 层适配（重点）

由于后端 API 不同，需要重写服务层：

#### 方案 A：REST API + SWR

```typescript
// src/services/api.ts
import axios from 'axios';

export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
});

// API 服务
export const sessionApi = {
  list: () => apiClient.get('/sessions').then((res) => res.data),
  get: (id: string) => apiClient.get(`/sessions/${id}`).then((res) => res.data),
  create: (data) => apiClient.post('/sessions', data).then((res) => res.data),
};

export const messageApi = {
  list: (sessionId: string) =>
    apiClient.get(`/sessions/${sessionId}/messages`).then((res) => res.data),
  create: (sessionId: string, data) =>
    apiClient.post(`/sessions/${sessionId}/messages`, data).then((res) => res.data),
};
```

#### SWR Hooks

```typescript
// src/services/hooks.ts
import useSWR from 'swr';
import { sessionApi, messageApi } from './api';

export const useSessions = () => {
  return useSWR('/sessions', () => sessionApi.list());
};

export const useMessages = (sessionId: string) => {
  return useSWR(sessionId ? `/sessions/${sessionId}/messages` : null,
    () => messageApi.list(sessionId));
};
```

### 4.6 Zustand Store 适配

```typescript
// src/store/session.ts
import { create } from 'zustand';
import { sessionApi } from '@/services/api';

interface SessionStore {
  sessions: Session[];
  activeSessionId: string | null;

  fetchSessions: () => Promise<void>;
  setActiveSession: (id: string) => void;
  createSession: (data: CreateSessionDto) => Promise<Session>;
}

export const useSessionStore = create<SessionStore>((set, get) => ({
  sessions: [],
  activeSessionId: null,

  fetchSessions: async () => {
    const sessions = await sessionApi.list();
    set({ sessions });
  },

  setActiveSession: (id) => set({ activeSessionId: id }),

  createSession: async (data) => {
    const session = await sessionApi.create(data);
    set((state) => ({ sessions: [...state.sessions, session] }));
    return session;
  },
}));
```

### 4.7 组件移植清单

| 组件 | 是否移植 | 注意事项 |
|------|---------|---------|
| `MobileMainLayout` | ✅ 推荐 | 复制并移除业务逻辑 |
| `NavBar` (TabBar) | ✅ 推荐 | 根据需求调整路由 |
| `MobileChatInput` | ⚠️ 需适配 | 移除 LobeChat 特有功能 |
| `ClientResponsiveContent` | ✅ 推荐 | 直接使用 |
| 各种 Mobile 页面 | ⚠️ 选择性移植 | 根据需求选择 |

### 4.8 移植步骤

#### 步骤 1：基础架构搭建

```bash
# 1. 创建项目
pnpm create next-app@latest your-project --typescript --tailwind --app

# 2. 安装依赖
cd your-project
pnpm add react-router-dom zustand swr antd antd-style

# 3. 创建目录
mkdir -p src/app/[variants]/{mobile,desktop}
mkdir -p src/{components,features,hooks,services,store,utils}
```

#### 步骤 2：复制核心文件

```bash
# 从 LobeChat 复制以下文件：
- src/utils/server/routeVariants.ts
- src/hooks/useIsMobile.ts
- src/const/layoutTokens.ts
- src/app/[variants]/layout.tsx
- src/app/[variants]/page.tsx
- src/app/manifest.ts
- src/app/sw.ts
- src/components/client/ClientResponsiveContent.tsx
```

#### 步骤 3：创建移动端路由结构

```typescript
// src/app/[variants]/(mobile)/_layout/index.tsx
'use client';

import { Outlet } from 'react-router-dom';

export default function MobileLayout() {
  return (
    <>
      <Outlet />
      <NavBar />
    </>
  );
}
```

#### 步骤 4：适配 API 层

根据你的后端 API 重写服务层（参考 4.5 节）。

#### 步骤 5：配置 PWA

```typescript
// next.config.js
const withSerwist = require('@serwist/next').default({
  swSrc: 'src/app/sw.ts',
  swDest: 'public/sw.js',
});

module.exports = withSerwist({
  // ...你的配置
});
```

### 4.9 数据结构适配示例

假设你的后端返回结构与 LobeChat 不同：

#### LobeChat 结构：
```typescript
interface Session {
  id: string;
  title: string;
  messages: Message[];
  createdAt: string;
}
```

#### 你的后端结构：
```typescript
interface MySession {
  session_id: string;
  name: string;
  conversation_history: MyMessage[];
  created_at: number;
}
```

#### 适配层：
```typescript
// src/services/adapters.ts
export const adaptSession = (raw: MySession): Session => ({
  id: raw.session_id,
  title: raw.name,
  messages: raw.conversation_history.map(adaptMessage),
  createdAt: new Date(raw.created_at).toISOString(),
});

// 在 API 调用后使用
const sessions = await apiClient.get('/sessions');
return sessions.data.map(adaptSession);
```

---

## 五、关键差异点总结

| 方面 | LobeChat | 移植后 |
|------|----------|--------|
| **移动端方案** | PWA + 响应式 | PWA + 响应式（保持） |
| **路由** | `[variants]` 动态路由 | 保持相同方案 |
| **API** | tRPC | REST API / GraphQL |
| **状态管理** | Zustand | Zustand（保持） |
| **数据获取** | SWR + tRPC | SWR + axios |
| **UI 组件** | @lobehub/ui + Ant Design | 可选：替换为其他 UI 库 |

---

## 六、快速移植脚本

```bash
#!/bin/bash
# migrate-mobile.sh

# 创建目录结构
mkdir -p src/app/[variants]/{mobile,desktop}
mkdir -p src/{components,features,hooks,services,store,utils,types}

# 从 LobeChat 复制核心文件
cp -r /path/to/lobehub/src/utils/server src/utils/
cp -r /path/to/lobehub/src/hooks/useIsMobile.ts src/hooks/
cp -r /path/to/lobehub/src/const/layoutTokens.ts src/const/
cp -r /path/to/lobehub/src/app/[variants]/layout.tsx src/app/[variants]/
cp -r /path/to/lobehub/src/app/[variants]/page.tsx src/app/[variants]/
cp -r /path/to/lobehub/src/app/manifest.ts src/app/
cp -r /path/to/lobehub/src/app/sw.ts src/app/

echo "核心文件复制完成，请手动适配 API 层"
```

---

## 附录：关键文件路径索引

### LobeChat 移动端关键文件

| 功能 | 文件路径 |
|------|---------|
| 路由变体工具 | `packages/desktop-bridge/src/routeVariants.ts` |
| 移动端检测 Hook | `src/hooks/useIsMobile.ts` |
| 布局常量 | `src/const/layoutTokens.ts` |
| 动态路由入口 | `src/app/[variants]/page.tsx` |
| 根布局 | `src/app/[variants]/layout.tsx` |
| 移动端主布局 | `src/app/[variants]/(mobile)/_layout/index.tsx` |
| 底部导航栏 | `src/app/[variants]/(mobile)/_layout/NavBar.tsx` |
| 移动端路由配置 | `src/app/[variants]/(mobile)/router/mobileRouter.config.tsx` |
| PWA Manifest | `src/app/manifest.ts` |
| Service Worker | `src/app/sw.ts` |
| 移动端聊天输入 | `src/features/ChatInput/Mobile/index.tsx` |
| 响应式组件 | `src/components/client/ClientResponsiveContent.tsx` |
| 全局状态初始化 | `src/layout/GlobalProvider/StoreInitialization.tsx` |
| tRPC 移动端路由 | `src/server/routers/mobile/index.ts` |
| tRPC 移动端 API | `src/app/(backend)/trpc/mobile/[trpc]/route.ts` |

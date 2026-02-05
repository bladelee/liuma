# OpenClaw 移动端客户端设计方案

## 一、项目背景

### 1.1 目标
为 OpenClaw 项目设计两个新的客户端：
1. **H5 客户端**：在微信浏览器中运行，可嵌入到 Muniu 移动端
2. **微信小程序客户端**：原生微信小程序体验

### 1.2 核心需求
- 参考 LobeChat 移动端实现原理（PWA + 响应式 + 路由变体）
- 两个客户端公共部分最大化复用
- H5 客户端可嵌入 Muniu 移动端，可被调用
- 与 OpenClaw Gateway 的 WebSocket API 集成
- 支持实时消息推送、Agent 交互、Canvas 渲染

### 1.3 技术约束

| 技术栈 | OpenClaw Gateway | Muniu 移动端 | 目标方案 |
|--------|------------------|--------------|----------|
| 框架 | Hono (Node.js) | Next.js 15 + React 19 | React/Taro |
| 通信 | WebSocket (WS) | REST API | WebSocket |
| 状态 | 事件驱动 | Zustand | Zustand/共享 SDK |
| UI | - | Radix UI + Tailwind | 组件库选择 |
| PWA | - | Serwist | 支持 PWA |

---

## 二、方案对比

### 方案一：React + Taro 混合架构 ⭐ 推荐

#### 架构概览

```
┌─────────────────────────────────────────────────────────────┐
│                        共享层 (Shared Layer)                  │
├─────────────────────────────────────────────────────────────┤
│  OpenClaw SDK (TypeScript)                                  │
│  ├── GatewayClient (WebSocket 通信)                         │
│  ├── AgentClient (Agent 交互)                               │
│  ├── CanvasRenderer (Canvas 渲染)                           │
│  ├── StateManager (状态管理)                                │
│  └── EventSystem (事件系统)                                 │
├─────────────────────────────────────────────────────────────┤
│  UI Components (React)                                      │
│  ├── ChatMessage                                            │
│  ├── AgentCard                                              │
│  ├── CanvasView                                             │
│  └── InputBar                                               │
└─────────────────────────────────────────────────────────────┘
                           ↓
        ┌──────────────────┴──────────────────┐
        ↓                                      ↓
┌──────────────────┐              ┌──────────────────────┐
│   H5 客户端      │              │   微信小程序客户端    │
├──────────────────┤              ├──────────────────────┤
│ React 19         │              │ Taro 3.x + React    │
│ Next.js (可选)   │              │ 微信小程序 API       │
│ PWA (Serwist)    │              │ 原生能力集成         │
│ 路由变体系统     │              │ 自定义路由           │
│ Muniu 集成接口   │              │ 微信支付/登录        │
└──────────────────┘              └──────────────────────┘
```

#### 技术栈

**共享层：**
```json
{
  "@openclaw/sdk": {
    "gateway-client": "WebSocket 通信封装",
    "agent-client": "Agent 交互逻辑",
    "canvas-renderer": "Canvas A2UI 渲染器",
    "state-manager": "Zustand 状态管理",
    "event-system": "事件发布订阅"
  }
}
```

**H5 客户端：**
```json
{
  "framework": "React 19 + Next.js 15",
  "routing": "LobeChat 风格路由变体",
  "pwa": "Serwist",
  "ui": "Radix UI + Tailwind CSS",
  "state": "Zustand"
}
```

**微信小程序客户端：**
```json
{
  "framework": "Taro 3.x + React",
  "platform": "微信小程序",
  "ui": "Taro UI 或自定义组件",
  "native": "微信原生 API (登录、支付、分享)"
}
```

#### 文件结构

```
openclaw-mobile/
├── packages/                          # 共享包
│   ├── sdk/                          # OpenClaw SDK
│   │   ├── src/
│   │   │   ├── gateway/              # Gateway 客户端
│   │   │   │   ├── GatewayClient.ts
│   │   │   │   ├── WebSocketTransport.ts
│   │   │   │   └── types.ts
│   │   │   ├── agent/                # Agent 客户端
│   │   │   │   ├── AgentClient.ts
│   │   │   │   └── types.ts
│   │   │   ├── canvas/               # Canvas 渲染器
│   │   │   │   ├── CanvasRenderer.ts
│   │   │   │   └── A2UICommands.ts
│   │   │   ├── store/                # 共享状态管理
│   │   │   │   └── useOpenClawStore.ts
│   │   │   ├── events/               # 事件系统
│   │   │   │   └── EventEmitter.ts
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── ui-components/                # 共享 React 组件
│   │   ├── src/
│   │   │   ├── chat/
│   │   │   │   ├── ChatMessage.tsx
│   │   │   │   ├── MessageList.tsx
│   │   │   │   └── InputBar.tsx
│   │   │   ├── agent/
│   │   │   │   ├── AgentCard.tsx
│   │   │   │   └── AgentList.tsx
│   │   │   ├── canvas/
│   │   │   │   └── CanvasView.tsx
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   └── config/                       # 共享配置
│       ├── gateway.ts                # Gateway 配置
│       ├── agents.ts                 # Agent 配置
│       └── routes.ts                 # 路由配置
│
├── apps/
│   ├── h5/                           # H5 客户端
│   │   ├── src/
│   │   │   ├── app/[variants]/       # 路由变体 (LobeChat 风格)
│   │   │   │   ├── (mobile)/
│   │   │   │   │   ├── chat/
│   │   │   │   │   │   └── page.tsx
│   │   │   │   │   ├── agents/
│   │   │   │   │   └── layout.tsx
│   │   │   │   ├── layout.tsx
│   │   │   │   └── page.tsx
│   │   │   ├── integrations/
│   │   │   │   └── muniu/            # Muniu 集成接口
│   │   │   │       ├── widget.tsx    # 嵌入式组件
│   │   │   │       └── api.ts        # 调用 API
│   │   │   ├── app/
│   │   │   │   ├── manifest.ts       # PWA Manifest
│   │   │   │   └── sw.ts             # Service Worker
│   │   │   └── lib/
│   │   │       └── route-variants.ts # 路由变体工具
│   │   ├── next.config.ts
│   │   └── package.json
│   │
│   └── miniprogram/                  # 微信小程序
│       ├── src/
│       │   ├── pages/
│       │   │   ├── chat/
│       │   │   ├── agents/
│       │   │   └── settings/
│       │   ├── components/
│       │   ├── app.tsx
│       │   └── app.config.ts
│       ├── project.config.json       # 小程序配置
│       ├── project.applet.json
│       ├── config/
│       │   ├── index.ts
│       │   ├── dev.ts
│       │   └── prod.ts
│       └── package.json
│
└── package.json                      # Monorepo 根配置
```

#### 核心代码示例

**1. Gateway 客户端 (共享)**
```typescript
// packages/sdk/src/gateway/GatewayClient.ts
import { EventEmitter } from '../events/EventEmitter';

export interface GatewayConfig {
  url: string;
  token?: string;
  password?: string;
}

export class GatewayClient extends EventEmitter {
  private ws: WebSocket | null = null;
  private config: GatewayConfig;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  constructor(config: GatewayConfig) {
    super();
    this.config = config;
  }

  async connect(): Promise<void> {
    const wsUrl = this.config.url.replace('http', 'ws');
    this.ws = new WebSocket(wsUrl);

    this.ws.onopen = () => {
      this.emit('connected');
      this.reconnectAttempts = 0;
    };

    this.ws.onmessage = (event) => {
      const frame = JSON.parse(event.data);
      this.handleFrame(frame);
    };

    this.ws.onclose = () => {
      this.emit('disconnected');
      this.reconnect();
    };

    this.ws.onerror = (error) => {
      this.emit('error', error);
    };
  }

  private handleFrame(frame: any) {
    switch (frame.event) {
      case 'agent':
        this.emit('agent', frame.payload);
        break;
      case 'chat':
        this.emit('chat', frame.payload);
        break;
      case 'presence':
        this.emit('presence', frame.payload);
        break;
      default:
        this.emit(frame.event, frame.payload);
    }
  }

  async request(method: string, params?: any): Promise<any> {
    return new Promise((resolve, reject) => {
      const requestId = crypto.randomUUID();

      const timeout = setTimeout(() => {
        reject(new Error('Request timeout'));
      }, 30000);

      this.once(`response:${requestId}`, (data) => {
        clearTimeout(timeout);
        resolve(data);
      });

      this.send({
        id: requestId,
        method,
        params,
      });
    });
  }

  private send(data: any) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  private reconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      setTimeout(() => this.connect(), 2000 * this.reconnectAttempts);
    }
  }

  disconnect() {
    this.ws?.close();
  }
}
```

**2. 共享状态管理 (Zustand)**
```typescript
// packages/sdk/src/store/useOpenClawStore.ts
import { create } from 'zustand';
import { GatewayClient } from '../gateway/GatewayClient';

interface OpenClawState {
  // Gateway
  gateway: GatewayClient | null;
  isConnected: boolean;

  // Agents
  agents: Agent[];
  activeAgent: string | null;

  // Chat
  messages: ChatMessage[];
  isSending: boolean;

  // Actions
  connectGateway: (config: GatewayConfig) => Promise<void>;
  disconnectGateway: () => void;
  sendMessage: (message: string) => Promise<void>;
  invokeAgent: (method: string, params?: any) => Promise<any>;
}

export const useOpenClawStore = create<OpenClawState>((set, get) => ({
  gateway: null,
  isConnected: false,
  agents: [],
  activeAgent: null,
  messages: [],
  isSending: false,

  connectGateway: async (config) => {
    const gateway = new GatewayClient(config);

    gateway.on('connected', () => set({ isConnected: true }));
    gateway.on('disconnected', () => set({ isConnected: false }));
    gateway.on('chat', (message) => {
      set((state) => ({
        messages: [...state.messages, message],
      }));
    });
    gateway.on('agent', (data) => {
      // Handle agent events
    });

    await gateway.connect();
    set({ gateway });
  },

  disconnectGateway: () => {
    get().gateway?.disconnect();
    set({ gateway: null, isConnected: false });
  },

  sendMessage: async (message) => {
    const { gateway } = get();
    if (!gateway) throw new Error('Gateway not connected');

    set({ isSending: true });

    try {
      const response = await gateway.request('send', {
        message,
      });
      return response;
    } finally {
      set({ isSending: false });
    }
  },

  invokeAgent: async (method, params) => {
    const { gateway } = get();
    if (!gateway) throw new Error('Gateway not connected');

    return gateway.request(`agent.${method}`, params);
  },
}));
```

**3. Muniu 集成接口 (H5)**
```typescript
// apps/h5/src/integrations/muniu/widget.tsx
'use client';

import { useOpenClawStore } from '@openclaw/sdk';
import { useEffect, useRef } from 'react';

export interface OpenClawWidgetProps {
  gatewayUrl: string;
  token?: string;
  onMessage?: (message: any) => void;
  className?: string;
}

/**
 * OpenClaw 嵌入式组件 - 可被 Muniu 调用
 *
 * @example
 * // 在 Muniu 中使用
 * import { OpenClawWidget } from '@openclaw/h5-integration';
 *
 * <OpenClawWidget
 *   gatewayUrl="wss://gateway.openclaw.com"
 *   token="user-token"
 *   onMessage={(msg) => console.log(msg)}
 * />
 */
export function OpenClawWidget({
  gatewayUrl,
  token,
  onMessage,
  className,
}: OpenClawWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { connectGateway, disconnectGateway, messages, isConnected } =
    useOpenClawStore();

  useEffect(() => {
    // 连接 Gateway
    connectGateway({ url: gatewayUrl, token });

    return () => {
      disconnectGateway();
    };
  }, [gatewayUrl, token]);

  useEffect(() => {
    // 通知外部消息
    if (onMessage && messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      onMessage(lastMessage);
    }
  }, [messages]);

  return (
    <div
      ref={containerRef}
      className={`openclaw-widget ${className || ''}`}
      data-connected={isConnected}
    >
      {/* 最小化 UI - 仅显示必要元素 */}
      <div className="openclaw-status">
        {isConnected ? 'Connected' : 'Connecting...'}
      </div>
    </div>
  );
}

/**
 * 编程式 API - 供 Muniu 调用
 */
export class OpenClawAPI {
  static async sendMessage(message: string): Promise<any> {
    const { sendMessage } = useOpenClawStore.getState();
    return sendMessage(message);
  }

  static async invokeAgent(
    method: string,
    params?: any,
  ): Promise<any> {
    const { invokeAgent } = useOpenClawStore.getState();
    return invokeAgent(method, params);
  }

  static isConnected(): boolean {
    return useOpenClawStore.getState().isConnected;
  }

  static on(event: string, callback: (...args: any[]) => void) {
    const { gateway } = useOpenClawStore.getState();
    gateway?.on(event, callback);
  }
}
```

**4. Taro 小程序页面**
```typescript
// apps/miniprogram/src/pages/chat/index.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, Input, Button } from '@tarojs/components';
import Taro, { useLoad, useDidShow } from '@tarojs/taro';
import { useOpenClawStore } from '@openclaw/sdk';
import { OpenClawConfig } from '@openclaw/config';

export default function ChatPage() {
  const [inputText, setInputText] = useState('');
  const { connectGateway, messages, sendMessage, isConnected } =
    useOpenClawStore();

  useLoad(() => {
    // 页面加载时连接 Gateway
    const token = Taro.getStorageSync('openclaw_token');
    connectGateway({
      url: OpenClawConfig.gatewayUrl,
      token,
    });
  });

  useDidShow(() => {
    // 页面显示时检查连接状态
    if (!isConnected) {
      const token = Taro.getStorageSync('openclaw_token');
      connectGateway({
        url: OpenClawConfig.gatewayUrl,
        token,
      });
    }
  });

  const handleSend = async () => {
    if (!inputText.trim()) return;

    try {
      await sendMessage(inputText);
      setInputText('');
    } catch (error) {
      Taro.showToast({
        title: '发送失败',
        icon: 'error',
      });
    }
  };

  return (
    <View className="chat-page">
      <View className="message-list">
        {messages.map((msg, index) => (
          <View key={index} className="message">
            <Text>{msg.content}</Text>
          </View>
        ))}
      </View>

      <View className="input-bar">
        <Input
          value={inputText}
          onInput={(e) => setInputText(e.detail.value)}
          placeholder="输入消息"
        />
        <Button onClick={handleSend} disabled={!isConnected}>
          发送
        </Button>
      </View>
    </View>
  );
}
```

**5. H5 路由变体 (LobeChat 风格)**
```typescript
// apps/h5/src/lib/route-variants.ts
export interface RouteVariants {
  isMobile: boolean;
  locale: string;
  platform?: 'h5' | 'muniu';
}

export class RouteVariants {
  static serialize(variants: RouteVariants): string {
    return [variants.locale, Number(variants.isMobile), variants.platform]
      .filter(Boolean)
      .join('__');
  }

  static deserialize(serialized: string): RouteVariants {
    const [locale = 'en', isMobile = '0', platform = 'h5'] =
      serialized.split('__');
    return {
      isMobile: isMobile === '1',
      locale,
      platform: platform as 'h5' | 'muniu',
    };
  }

  static create(
    options: Partial<RouteVariants> = {},
  ): RouteVariants {
    return {
      isMobile: false,
      locale: 'en',
      platform: 'h5',
      ...options,
    };
  }
}
```

#### 优缺点

**优点：**
- ✅ 共享代码最大化（SDK + UI 组件）
- ✅ 与 Muniu 技术栈兼容 (React)
- ✅ 与 LobeChat 架构一致 (路由变体)
- ✅ 支持独立开发和部署
- ✅ 微信小程序原生能力完整
- ✅ H5 可嵌入 Muniu

**缺点：**
- ⚠️ 需要维护两套构建配置
- ⚠️ Taro 学习曲线
- ⚠️ 调试复杂度增加

---

### 方案二：Taro 统一框架

#### 架构概览

```
┌─────────────────────────────────────────────────────────────┐
│                    Taro 统一框架                              │
├─────────────────────────────────────────────────────────────┤
│  共享代码 (90%+)                                            │
│  ├── 页面组件                                               │
│  ├── 业务逻辑                                               │
│  ├── 状态管理                                               │
│  └── SDK 集成                                               │
└─────────────────────────────────────────────────────────────┘
                           ↓
        ┌──────────────────┴──────────────────┐
        ↓                                      ↓
┌──────────────────┐              ┌──────────────────────┐
│   H5 编译输出    │              │   小程序编译输出      │
│ (React + DOM)    │              │ (微信小程序原生)     │
└──────────────────┘              └──────────────────────┘
```

#### 技术栈

```json
{
  "framework": "Taro 3.x + React 19",
  "ui": "Taro UI / NutUI",
  "state": "Zustand / Redux",
  "build": "Taro CLI 多端编译"
}
```

#### 优缺点

**优点：**
- ✅ 代码共享度最高 (90%+)
- ✅ 一套代码，多端运行
- ✅ 统一的开发体验
- ✅ 降低了维护成本

**缺点：**
- ❌ 无法与 Muniu 深度集成（框架不同）
- ❌ H5 输出不是标准 Next.js 结构
- ❌ 难以使用 LobeChat 风格的路由变体
- ❌ 性能优化受限（编译产物）
- ❌ 调试困难（编译后代码）

---

### 方案三：UniApp 跨平台

#### 架构概览

```
┌─────────────────────────────────────────────────────────────┐
│                    UniApp 框架                              │
├─────────────────────────────────────────────────────────────┤
│  Vue 3 + TypeScript                                        │
│  ├── 组件系统                                               │
│  ├── API 适配层                                             │
│  └── 条件编译                                               │
└─────────────────────────────────────────────────────────────┘
                           ↓
        ┌──────────────────┴──────────────────┐
        ↓                                      ↓
┌──────────────────┐              ┌──────────────────────┐
│   H5 (Vue SPA)   │              │   微信小程序          │
└──────────────────┘              └──────────────────────┘
```

#### 技术栈

```json
{
  "framework": "UniApp + Vue 3",
  "language": "TypeScript",
  "ui": "UniUI / uView",
  "state": "Pinia",
  "build": "UniApp CLI"
}
```

#### 优缺点

**优点：**
- ✅ 跨平台支持最广（H5、小程序、App）
- ✅ Vue 3 生态成熟
- ✅ 条件编译灵活

**缺点：**
- ❌ 技术栈与 Muniu (React) 不兼容
- ❌ 无法复用 React 生态
- ❌ 与 LobeChat 架构差异大
- ❌ 嵌入 Muniu 需要 iframe 方案

---

### 方案四：完全独立开发

#### 架构概览

```
┌──────────────────────┐         ┌──────────────────────┐
│   H5 (React)         │         │   小程序 (原生)       │
│  独立开发             │         │   独立开发            │
└──────────────────────┘         └──────────────────────┘
         ↓                               ↓
┌──────────────────────┐         ┌──────────────────────┐
│  共享层：仅 SDK       │         │   共享层：仅 SDK     │
│  (TypeScript)        │         │   (TypeScript)       │
└──────────────────────┘         └──────────────────────┘
```

#### 优缺点

**优点：**
- ✅ 最大化各端性能
- ✅ 完全使用原生能力
- ✅ 无框架限制

**缺点：**
- ❌ 代码重复度高
- ❌ 维护成本高
- ❌ 用户体验不一致
- ❌ 开发周期长

---

## 三、方案推荐与实施计划

### 推荐方案：方案一（React + Taro 混合架构）

**理由：**
1. 最大化代码复用（SDK + UI 组件）
2. 与 Muniu 技术栈兼容 (React)
3. 支持深度集成 Muniu
4. 符合 LobeChat 架构风格
5. 微信小程序原生体验

### 实施阶段

#### Phase 1：共享 SDK 开发 (2-3 周)

```yaml
任务:
  - 创建 GatewayClient WebSocket 封装
  - 实现 AgentClient 交互逻辑
  - 开发 CanvasRenderer 渲染器
  - 实现状态管理 (Zustand)
  - 事件系统开发

交付物:
  - @openclaw/sdk npm 包
  - 单元测试覆盖率 > 80%
  - API 文档
```

#### Phase 2：共享 UI 组件 (2 周)

```yaml
任务:
  - ChatMessage 组件
  - MessageList 组件
  - InputBar 组件
  - AgentCard 组件
  - CanvasView 组件

交付物:
  - @openclaw/ui-components npm 包
  - Storybook 文档
```

#### Phase 3：H5 客户端 (3-4 周)

```yaml
任务:
  - Next.js 项目搭建
  - 路由变体系统实现 (LobeChat 风格)
  - 页面开发 (聊天、Agent、设置)
  - PWA 配置 (Serwist)
  - Muniu 集成接口开发

交付物:
  - H5 客户端应用
  - 可嵌入 Muniu 的 Widget 组件
  - API 文档
```

#### Phase 4：微信小程序客户端 (3-4 周)

```yaml
任务:
  - Taro 项目搭建
  - 页面开发
  - 微信登录集成
  - 微信支付集成 (如需要)
  - 微信分享能力

交付物:
  - 微信小程序
  - 小程序文档
```

#### Phase 5：测试与优化 (2 周)

```yaml
任务:
  - E2E 测试
  - 性能优化
  - 跨浏览器测试
  - 微信小程序审核

交付物:
  - 测试报告
  - 性能优化报告
  - 发布上线
```

---

## 四、技术细节

### 4.1 与 Muniu 集成方案

#### 方案 A：嵌入式 Widget

```typescript
// Muniu 项目中使用
// muniu/src/app/(mobile)/openclaw/page.tsx
'use client';

import dynamic from 'next/dynamic';

const OpenClawWidget = dynamic(
  () => import('@openclaw/h5-integration').then(m => m.OpenClawWidget),
  { ssr: false },
);

export default function OpenClawPage() {
  return (
    <div className="h-screen w-full">
      <OpenClawWidget
        gatewayUrl={process.env.NEXT_PUBLIC_OPENCLAW_GATEWAY_URL!}
        token={userToken}
        onMessage={(msg) => console.log('OpenClaw message:', msg)}
      />
    </div>
  );
}
```

#### 方案 B：API 调用

```typescript
// Muniu 项目中直接调用 API
import { OpenClawAPI } from '@openclaw/h5-integration';

// 在组件中使用
async function handleOpenClawAction() {
  const response = await OpenClawAPI.invokeAgent(
    'chat',
    { message: 'Hello' }
  );
  console.log(response);
}
```

### 4.2 微信小程序特有能力

#### 登录

```typescript
// apps/miniprogram/src/utils/auth.ts
export async function wxLogin(): Promise<string> {
  const { code } = await Taro.login();

  // 调用后端换取 OpenClaw token
  const response = await fetch('/api/auth/wechat', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });

  const { token } = await response.json();
  Taro.setStorageSync('openclaw_token', token);

  return token;
}
```

#### 支付 (如需要)

```typescript
export async function requestPayment(params: any) {
  try {
    await Taro.requestPayment({
      timeStamp: params.timeStamp,
      nonceStr: params.nonceStr,
      package: params.package,
      signType: 'MD5',
      paySign: params.paySign,
    });
    return true;
  } catch (error) {
    console.error('Payment failed:', error);
    return false;
  }
}
```

### 4.3 Canvas A2UI 渲染

```typescript
// packages/sdk/src/canvas/CanvasRenderer.ts
export class CanvasRenderer {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  renderA2UI(commands: A2UICommand[]) {
    commands.forEach(cmd => this.executeCommand(cmd));
  }

  private executeCommand(cmd: A2UICommand) {
    if (!this.ctx) return;

    switch (cmd.type) {
      case 'text':
        this.ctx.fillText(cmd.text, cmd.x, cmd.y);
        break;
      case 'rect':
        this.ctx.fillRect(cmd.x, cmd.y, cmd.width, cmd.height);
        break;
      case 'image':
        this.drawImage(cmd);
        break;
    }
  }
}
```

---

## 五、部署架构

```
┌─────────────────────────────────────────────────────────────┐
│                        用户层                                 │
├─────────────────────────────────────────────────────────────┤
│  微信浏览器 (H5)          微信小程序                          │
└─────────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────┐
│                      CDN 分发                                 │
├─────────────────────────────────────────────────────────────┤
│  H5 静态资源 → CDN         小程序 → 微信服务器                │
└─────────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────┐
│                    OpenClaw Gateway                          │
├─────────────────────────────────────────────────────────────┤
│  WebSocket Server (Hono + WS)                               │
│  - 消息路由                                                  │
│  - Agent 调度                                                │
│  - Canvas 渲染                                              │
│  - 事件分发                                                  │
└─────────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────┐
│                    后端服务                                  │
├─────────────────────────────────────────────────────────────┤
│  - AI 模型服务 (Claude, OpenAI)                              │
│  - 数据库 (SQLite + Vector)                                  │
│  - 文件存储                                                  │
│  - 定时任务                                                  │
└─────────────────────────────────────────────────────────────┘
```

---

## 六、总结

| 维度 | 方案一 ⭐ | 方案二 | 方案三 | 方案四 |
|------|----------|--------|--------|--------|
| 代码复用 | 70-80% | 90%+ | 85%+ | 30% |
| 与 Muniu 集成 | ⭐⭐⭐⭐⭐ | ⭐ | ⭐ | ⭐⭐⭐ |
| 开发效率 | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐ |
| 性能 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| 维护成本 | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐ |
| 架构一致性 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐ | ⭐⭐⭐ |
| LobeChat 风格 | ⭐⭐⭐⭐⭐ | ⭐⭐ | ⭐ | ⭐⭐ |

**最终推荐：方案一（React + Taro 混合架构）**

这个方案在代码复用、集成能力、性能和维护成本之间取得了最佳平衡，完全满足您的所有需求。

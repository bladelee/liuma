# OpenClaw + Muniu 微信小程序融合方案设计

## 一、需求背景

### 1.1 融合目标
在微信小程序中同时提供：
- **OpenClaw 功能**：多平台消息通道、WebSocket 实时通信、Canvas A2UI 渲染、分布式节点
- **Muniu 功能**：AI 聊天、Agent 管理、工作流、MCP 集成、用户认证

### 1.2 技术约束

| 约束 | 说明 |
|------|------|
| **小程序包大小** | 主包 ≤ 2MB，分包总和 ≤ 20MB |
| **WebSocket 限制** | 单个小程序最多 5 个并发连接 |
| **API 调用频率** | 需要考虑微信 API 限流 |
| **用户体验** | 需要保持小程序原生流畅体验 |

### 1.3 功能对比分析

#### 功能重叠部分
```
┌─────────────────────────────────────────────────────────────┐
│                    共同功能模块                              │
├─────────────────────────────────────────────────────────────┤
│  ✅ AI 对话 (多轮对话、流式响应)                              │
│  ✅ Agent 系统 (创建、执行、管理)                             │
│  ✅ 用户认证 (登录、权限)                                     │
│  ✅ 消息存储 (会话历史)                                       │
│  ✅ 文件上传/下载                                            │
│  ✅ 插件系统 (工具调用)                                       │
└─────────────────────────────────────────────────────────────┘
```

#### 独特功能对比

| OpenClaw 独有 | Muniu 独有 |
|--------------|-----------|
| 多平台消息通道（WhatsApp、Telegram、Slack 等） | 可视化工作流设计器 |
| Canvas A2UI 动态渲染 | MCP (Model Context Protocol) |
| 分布式节点协同 | Agent 市场/社区 |
| 语音唤醒 (Talk Mode) | Better Auth 多种认证 |
| WebSocket 长连接 | 文件存储服务 |
| 实时日志 tail | OIDC/OAuth 2.0 |
| 定时任务 (Cron) | 组织/团队管理 |

---

## 二、融合架构方案

### 方案一：统一后端 + 模块化前端 ⭐⭐⭐⭐⭐ 推荐

#### 架构概览

```
┌─────────────────────────────────────────────────────────────┐
│                    微信小程序前端                             │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │  聊天模块    │  │  Agent模块  │  │  工作流模块  │         │
│  │ (Chat)      │  │ (Agent)     │  │ (Workflow)  │         │
│  └─────────────┘  └─────────────┘  └─────────────┘         │
│                                                             │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │ 消息通道     │  │  设置模块   │  │  用户中心    │         │
│  │ (Channels)  │  │ (Settings)  │  │ (Profile)   │         │
│  └─────────────┘  └─────────────┘  └─────────────┘         │
│                                                             │
│  ┌─────────────────────────────────────────────────┐        │
│  │         共享层 (Shared Layer)                    │        │
│  │  ├── 统一状态管理 (Zustand)                      │        │
│  │  ├── API 客户端 (REST + WebSocket)              │        │
│  │  ├── 认证模块 (Better Auth + 微信登录)           │        │
│  │  ├── 路由系统 (统一 TabBar + 页面路由)           │        │
│  │  └── UI 组件库 (Taro UI + 自定义)               │        │
│  └─────────────────────────────────────────────────┘        │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                  统一 API 网关                                │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────┐        │
│  │         Muniu API Gateway (Next.js)             │        │
│  │  ├── /api/chat         (聊天接口)                │        │
│  │  ├── /api/agent        (Agent 管理)             │        │
│  │  ├── /api/workflow     (工作流)                  │        │
│  │  ├── /api/user         (用户管理)                │        │
│  │  └── /api/storage      (文件存储)                │        │
│  └─────────────────────────────────────────────────┘        │
│                                                             │
│  ┌─────────────────────────────────────────────────┐        │
│  │      OpenClaw Gateway WebSocket Proxy           │        │
│  │  ├── WSS 端点转发                                │        │
│  │  ├── 消息通道统一接口                            │        │
│  │  └── Canvas 渲染代理                             │        │
│  └─────────────────────────────────────────────────┘        │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    后端服务层                                │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────┐         ┌──────────────┐                 │
│  │  Muniu 后端   │         │ OpenClaw GW  │                 │
│  │  (Next.js)   │◄───────►│  (Hono)      │                 │
│  │              │  代理    │              │                 │
│  └──────────────┘         └──────────────┘                 │
└─────────────────────────────────────────────────────────────┘
```

#### 技术栈

**前端：**
```json
{
  "framework": "Taro 3.x + React 19",
  "ui": "Taro UI + 自定义组件",
  "state": "Zustand + 跨页面状态",
  "network": "API + WebSocket",
  "auth": "微信登录 + Better Auth",
  "storage": "Taro.setStorage + 云开发"
}
```

**后端网关：**
```json
{
  "gateway": "Next.js 15 (Muniu 项目)",
  "websocket": "Hono (OpenClaw Gateway 代理)",
  "auth": "Better Auth",
  "database": "PostgreSQL (Drizzle ORM)"
}
```

#### 目录结构

```
openclaw-muniu-miniprogram/
├── src/
│   ├── app.tsx                      # 小程序入口
│   ├── app.config.ts                # 小程序配置
│   ├── pages/                       # 主包页面
│   │   ├── index/                   # 首页（聊天列表）
│   │   ├── chat/                    # 聊天页面
│   │   └── profile/                 # 个人中心
│   │
│   ├── packages/                    # 功能模块（分包）
│   │   ├── chat/                    # 聊天模块
│   │   │   ├── pages/
│   │   │   │   ├── thread/         # 会话详情
│   │   │   │   └── new/            # 新建会话
│   │   │   ├── components/
│   │   │   │   ├── MessageList.tsx
│   │   │   │   ├── ChatInput.tsx
│   │   │   │   └── StreamMessage.tsx
│   │   │   └── services/
│   │   │       └── chat.service.ts
│   │   │
│   │   ├── agent/                   # Agent 模块
│   │   │   ├── pages/
│   │   │   │   ├── list/           # Agent 列表
│   │   │   │   ├── detail/         # Agent 详情
│   │   │   │   └── create/         # 创建 Agent
│   │   │   ├── components/
│   │   │   │   └── AgentCard.tsx
│   │   │   └── services/
│   │   │       └── agent.service.ts
│   │   │
│   │   ├── workflow/                # 工作流模块（Muniu 独有）
│   │   │   ├── pages/
│   │   │   │   ├── list/
│   │   │   │   ├── editor/
│   │   │   │   └── executor/
│   │   │   └── components/
│   │   │       └── WorkflowDesigner.tsx
│   │   │
│   │   ├── channels/                # 消息通道模块（OpenClaw 独有）
│   │   │   ├── pages/
│   │   │   │   ├── list/
│   │   │   │   └── connect/
│   │   │   └── components/
│   │   │       ├── ChannelCard.tsx
│   │   │       └── WhatsAppChat.tsx
│   │   │
│   │   ├── settings/                # 设置模块
│   │   │   ├── pages/
│   │   │   │   ├── index/
│   │   │   │   ├── preferences/
│   │   │   │   └── about/
│   │   │   └── components/
│   │   │       └── SettingItem.tsx
│   │   │
│   │   └── canvas/                  # Canvas 渲染模块（OpenClaw 独有）
│   │       ├── components/
│   │       │   ├── CanvasView.tsx
│   │       │   └── A2UIRenderer.tsx
│   │       └── services/
│   │           └── canvas.service.ts
│   │
│   ├── shared/                     # 共享层
│   │   ├── store/                   # 统一状态管理
│   │   │   ├── index.ts
│   │   │   ├── chat.store.ts       # 聊天状态
│   │   │   ├── agent.store.ts      # Agent 状态
│   │   │   ├── channel.store.ts    # 通道状态
│   │   │   └── user.store.ts       # 用户状态
│   │   │
│   │   ├── services/                # API 客户端
│   │   │   ├── api.client.ts       # REST API 客户端
│   │   │   ├── ws.client.ts        # WebSocket 客户端
│   │   │   └── auth.service.ts     # 认证服务
│   │   │
│   │   ├── hooks/                   # 自定义 Hooks
│   │   │   ├── useAuth.ts
│   │   │   ├── useChat.ts
│   │   │   ├── useAgent.ts
│   │   │   └── useWebSocket.ts
│   │   │
│   │   ├── utils/                   # 工具函数
│   │   │   ├── request.ts
│   │   │   ├── storage.ts
│   │   │   └── logger.ts
│   │   │
│   │   └── components/              # 共享组件
│   │       ├── TabBar.tsx           # 底部导航
│   │       ├── Loading.tsx
│   │       ├── ErrorBoundary.tsx
│   │       └── SafeArea.tsx
│   │
│   └── types/                      # TypeScript 类型
│       ├── chat.ts
│       ├── agent.ts
│       ├── channel.ts
│       └── workflow.ts
│
├── config/
│   ├── index.ts                    # 默认配置
│   ├── dev.ts                      # 开发配置
│   └── prod.ts                     # 生产配置
│
├── project.config.json             # 小程序配置
└── package.json
```

#### 核心代码实现

**1. 统一状态管理 (Zustand + 跨页面状态)**
```typescript
// src/shared/store/index.ts
import { create } from 'zustand';
import { TaroStorage } from '../utils/storage';

// 持久化配置
const persistConfig = {
  name: 'openclaw-muniu-store',
  storage: TaroStorage,
};

// 主 Store
export const useAppStore = create(
  persist(
    (set, get) => ({
      // 用户状态
      user: null,
      token: null,

      // 聊天状态
      activeThreadId: null,
      threads: [],

      // Agent 状态
      activeAgent: null,
      agents: [],

      // OpenClaw 通道状态
      connectedChannels: [],
      activeChannel: null,

      // WebSocket 连接状态
      wsConnected: false,

      // Actions
      setUser: (user) => set({ user }),
      setToken: (token) => set({ token }),

      setActiveThread: (threadId) => set({ activeThreadId: threadId }),
      addThread: (thread) => set((state) => ({
        threads: [thread, ...state.threads],
      })),

      setActiveAgent: (agent) => set({ activeAgent: agent }),
      setAgents: (agents) => set({ agents }),

      setWsConnected: (connected) => set({ wsConnected: connected }),

      // 登出
      logout: () => set({
        user: null,
        token: null,
        activeThreadId: null,
        activeAgent: null,
      }),
    }),
    persistConfig,
  ),
);
```

**2. 统一 API 客户端**
```typescript
// src/shared/services/api.client.ts
import Taro from '@tarojs/taro';
import { useAppStore } from '../store';

export class ApiClient {
  private baseURL: string;
  private token: string | null = null;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
    // 从 store 获取 token
    useAppStore.subscribe((state) => {
      this.token = state.token;
    });
  }

  async request<T>(
    endpoint: string,
    options: RequestInit = {},
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;

    const response = await Taro.request({
      url,
      method: (options.method as any) || 'GET',
      header: {
        'Content-Type': 'application/json',
        ...(this.token && { Authorization: `Bearer ${this.token}` }),
        ...options.headers,
      },
      data: options.body,
    });

    if (response.statusCode >= 400) {
      throw new Error(response.data.message || 'Request failed');
    }

    return response.data;
  }

  get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint);
  }

  post<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  put<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

// 单例
export const apiClient = new ApiClient(
  process.env.API_BASE_URL || 'https://api.example.com',
);
```

**3. WebSocket 客户端（OpenClaw Gateway）**
```typescript
// src/shared/services/ws.client.ts
import Taro from '@tarojs/taro';
import { useAppStore } from '../store';

export class WebSocketClient {
  private ws: any = null;
  private url: string;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private handlers: Map<string, Set<Function>> = new Map();

  constructor(url: string) {
    this.url = url.replace('https://', 'wss://').replace('http://', 'ws://');
  }

  connect(token?: string) {
    const wsUrl = token ? `${this.url}?token=${token}` : this.url;

    this.ws = Taro.connectSocket({
      url: wsUrl,
    });

    this.ws.onOpen(() => {
      console.log('WebSocket connected');
      useAppStore.getState().setWsConnected(true);
      this.reconnectAttempts = 0;
    });

    this.ws.onMessage((message) => {
      try {
        const data = JSON.parse(message.data);
        this.handleMessage(data);
      } catch (error) {
        console.error('Failed to parse message:', error);
      }
    });

    this.ws.onError((error) => {
      console.error('WebSocket error:', error);
    });

    this.ws.onClose(() => {
      console.log('WebSocket closed');
      useAppStore.getState().setWsConnected(false);
      this.reconnect();
    });
  }

  private handleMessage(data: any) {
    const { event, payload } = data;

    // 触发注册的处理器
    const handlers = this.handlers.get(event);
    if (handlers) {
      handlers.forEach((handler) => handler(payload));
    }

    // 更新全局状态
    switch (event) {
      case 'chat':
        // 更新聊天状态
        break;
      case 'agent':
        // 更新 Agent 状态
        break;
      case 'channel.message':
        // 处理通道消息
        break;
    }
  }

  on(event: string, handler: Function) {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, new Set());
    }
    this.handlers.get(event)!.add(handler);
  }

  off(event: string, handler: Function) {
    const handlers = this.handlers.get(event);
    if (handlers) {
      handlers.delete(handler);
    }
  }

  send(event: string, payload?: any) {
    if (this.ws) {
      this.ws.send({
        data: JSON.stringify({ event, payload }),
      });
    }
  }

  private reconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      setTimeout(() => {
        console.log(`Reconnecting... (${this.reconnectAttempts})`);
        this.connect();
      }, 2000 * this.reconnectAttempts);
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}

// 单例
export const wsClient = new WebSocketClient(
  process.env.WS_BASE_URL || 'wss://gateway.example.com',
);
```

**4. 融合聊天页面**
```typescript
// src/pages/chat/index.tsx
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Input, Button } from '@tarojs/components';
import Taro, { useLoad, useReachBottom } from '@tarojs/taro';
import { useAppStore } from '@/shared/store';
import { apiClient } from '@/shared/services/api.client';
import { wsClient } from '@/shared/services/ws.client';
import { MessageList } from '@/packages/chat/components/MessageList';
import { ChatInput } from '@/packages/chat/components/ChatInput';

export default function ChatPage() {
  const { activeThreadId, activeAgent, wsConnected } = useAppStore();
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);

  useLoad(() => {
    loadMessages();
    setupWebSocket();
  });

  const loadMessages = async () => {
    if (!activeThreadId) return;

    try {
      const thread = await apiClient.get(`/api/thread/${activeThreadId}`);
      setMessages(thread.messages || []);
    } catch (error) {
      Taro.showToast({
        title: '加载失败',
        icon: 'error',
      });
    }
  };

  const setupWebSocket = () => {
    // 监听实时消息
    wsClient.on('chat.message', (message) => {
      setMessages((prev) => [...prev, message]);
    });

    // 监听 OpenClaw 通道消息
    wsClient.on('channel.message', (data) => {
      // 处理来自 WhatsApp/Telegram 等通道的消息
      setMessages((prev) => [...prev, {
        id: data.id,
        role: 'user',
        content: data.content,
        source: data.channel, // 标识消息来源
      }]);
    });
  };

  const handleSend = async () => {
    if (!inputText.trim() || loading) return;

    setLoading(true);
    const message = inputText;
    setInputText('');

    try {
      // 如果有活动的 Agent，使用 OpenClaw Gateway
      if (activeAgent?.useOpenClaw) {
        wsClient.send('agent.invoke', {
          agentId: activeAgent.id,
          message,
        });
      } else {
        // 使用 Muniu API
        await apiClient.post(`/api/chat/${activeThreadId}`, {
          message,
          agentId: activeAgent?.id,
        });
      }
    } catch (error) {
      Taro.showToast({
        title: '发送失败',
        icon: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="chat-page">
      {/* 状态栏 */}
      <View className="status-bar">
        <View className={`connection-status ${wsConnected ? 'connected' : ''}`}>
          {wsConnected ? '已连接' : '未连接'}
        </View>
        {activeAgent && (
          <View className="active-agent">
            Agent: {activeAgent.name}
          </View>
        )}
      </View>

      {/* 消息列表 */}
      <ScrollView
        className="message-list"
        scrollY
        scrollIntoView={`msg-${messages.length - 1}`}
      >
        <MessageList messages={messages} />
      </ScrollView>

      {/* 输入框 */}
      <ChatInput
        value={inputText}
        onChange={setInputText}
        onSend={handleSend}
        loading={loading}
        disabled={!activeThreadId}
      />
    </View>
  );
}
```

**5. 底部导航（融合两个系统的功能）**
```typescript
// src/shared/components/TabBar.tsx
import React from 'react';
import { View, Text } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useState } from 'react';

const TABS = [
  {
    key: 'chat',
    title: '聊天',
    icon: '💬',
    pagePath: '/pages/index/index',
  },
  {
    key: 'agent',
    title: '助手',
    icon: '🤖',
    pagePath: '/packages/agent/pages/list/index',
  },
  {
    key: 'channels',
    title: '通道',
    icon: '📡',
    pagePath: '/packages/channels/pages/list/index',
  },
  {
    key: 'workflow',
    title: '工作流',
    icon: '⚙️',
    pagePath: '/packages/workflow/pages/list/index',
  },
  {
    key: 'profile',
    title: '我的',
    icon: '👤',
    pagePath: '/pages/profile/index',
  },
];

export function TabBar() {
  const [active, setActive] = useState('chat');

  const handleTabClick = (tab: any) => {
    setActive(tab.key);
    Taro.switchTab({
      url: tab.pagePath,
    });
  };

  return (
    <View className="tab-bar">
      {TABS.map((tab) => (
        <View
          key={tab.key}
          className={`tab-item ${active === tab.key ? 'active' : ''}`}
          onClick={() => handleTabClick(tab)}
        >
          <Text className="tab-icon">{tab.icon}</Text>
          <Text className="tab-title">{tab.title}</Text>
        </View>
      ))}
    </View>
  );
}
```

**6. 后端网关统一接口**
```typescript
// muniu 项目中添加 OpenClaw Gateway 代理
// src/app/api/proxy/openclaw/route.ts
import { NextRequest } from 'next/server';

const OPENCLAW_GATEWAY_URL = process.env.OPENCLAW_GATEWAY_URL!;

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const endpoint = searchParams.get('endpoint');

  const response = await fetch(
    `${OPENCLAW_GATEWAY_URL}${endpoint}`,
    {
      headers: {
        Authorization: req.headers.get('Authorization') || '',
      },
    },
  );

  return new Response(response.body, {
    status: response.status,
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

// WebSocket 代理
// src/app/api/ws/openclaw/route.ts
import { NextRequest } from 'next/server';
import { Server } from 'ws';

export async function GET(req: NextRequest) {
  // 这里需要使用 WebSocket 服务器
  // 在生产环境中，建议使用独立的 WebSocket 代理服务
  return new Response('WebSocket endpoint', { status: 200 });
}
```

#### 优缺点分析

**优点：**
- ✅ 用户体验统一，无需切换应用
- ✅ 功能最大化，包含两个系统的所有特性
- ✅ 状态共享，避免重复认证
- ✅ 分包加载，控制主包大小
- ✅ 代码复用率高，维护成本低

**缺点：**
- ⚠️ 架构复杂度高
- ⚠️ 需要统一后端网关
- ⚠️ 小程序包大小限制挑战
- ⚠️ 需要协调两个系统的 API

---

### 方案二：双入口 + 深度链接

#### 架构概览

```
┌─────────────────────────────────────────────────────────────┐
│                    微信小程序                                │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│   ┌──────────────────┐        ┌──────────────────┐         │
│   │  首页/入口选择    │        │                  │         │
│   └────────┬─────────┘        │                  │         │
│            │                  │                  │         │
│     ┌──────┴──────┐           │                  │         │
│     ↓             ↓           │                  │         │
│  ┌──────┐     ┌──────┐        │                  │         │
│  │Muniu │     │Open  │        │                  │         │
│  │入口  │     │Claw  │        │                  │         │
│  └───┬──┘     └───┬──┘        │                  │         │
│      │            │            │                  │         │
│      ↓            ↓            │                  │         │
│  ┌────────┐  ┌────────┐       │                  │         │
│  │ Muniu  │  │OpenClaw│       │                  │         │
│  │ 功能   │  │ 功能   │       │                  │         │
│  └────────┘  └────────┘       │                  │         │
│                                  │                  │         │
│  共享: 认证、用户信息、基础组件    │                  │         │
└─────────────────────────────────────────────────────────────┘
```

#### 核心设计

**入口选择页面：**
```typescript
// src/pages/entrance/index.tsx
import React from 'react';
import { View, Button } from '@tarojs/components';
import Taro from '@tarojs/taro';

export default function EntrancePage() {
  const handleMuniuEnter = () => {
    // 跳转到 Muniu 功能
    Taro.redirectTo({
      url: '/packages/muniu/pages/chat/index',
    });
  };

  const handleOpenClawEnter = () => {
    // 跳转到 OpenClaw 功能
    Taro.redirectTo({
      url: '/packages/openclaw/pages/channels/index',
    });
  };

  return (
    <View className="entrance-page">
      <View className="logo">
        <Text>AI Assistant</Text>
      </View>

      <View className="entrance-options">
        <Button
          className="muniu-btn"
          onClick={handleMuniuEnter}
        >
          🤖 Muniu 助手
        </Button>

        <Button
          className="openclaw-btn"
          onClick={handleOpenClawEnter}
        >
          📡 OpenClaw 通道
        </Button>
      </View>

      <View className="features">
        <Text>Muniu: AI 聊天、Agent、工作流</Text>
        <Text>OpenClaw: 多平台消息、实时通信</Text>
      </View>
    </View>
  );
}
```

**深度链接支持：**
```typescript
// src/app.tsx
import Taro from '@tarojs/taro';

Taro.addEventListener('onLaunch', (options) => {
  // 处理深度链接
  if (options.scene === 1047) { // 小程序链接
    const path = options.query?.path;
    if (path?.includes('muniu')) {
      // 跳转到 Muniu 功能
      Taro.redirectTo({ url: path });
    } else if (path?.includes('openclaw')) {
      // 跳转到 OpenClaw 功能
      Taro.redirectTo({ url: path });
    }
  }
});
```

#### 优缺点分析

**优点：**
- ✅ 架构清晰，功能隔离
- ✅ 降低耦合度
- ✅ 用户可以选择性使用
- ✅ 易于维护和测试

**缺点：**
- ❌ 用户体验割裂
- ❌ 功能切换不便
- ❌ 状态无法共享
- ❌ 需要重复认证

---

### 方案三：主从架构（Muniu 为主 + OpenClaw 插件）

#### 架构概览

```
┌─────────────────────────────────────────────────────────────┐
│               Muniu 小程序（主应用）                           │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │  聊天模块    │  │  Agent模块  │  │  工作流模块  │         │
│  └─────────────┘  └─────────────┘  └─────────────┘         │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│            OpenClaw 集成层（插件形式）                         │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────┐        │
│  │         OpenClaw Plugin Manager                 │        │
│  │  ├── 消息通道插件                                │        │
│  │  ├── WebSocket 连接管理                         │        │
│  │  ├── Canvas 渲染组件                            │        │
│  │  └── 事件系统集成                               │        │
│  └─────────────────────────────────────────────────┘        │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                  OpenClaw Gateway                            │
└─────────────────────────────────────────────────────────────┘
```

#### 核心设计

**插件管理器：**
```typescript
// src/shared/plugins/openclaw/plugin.ts
import { wsClient } from '../../services/ws.client';

export interface OpenClawPlugin {
  name: string;
  version: string;
  init: () => void;
  destroy: () => void;
}

export class OpenClawPluginManager {
  private plugins: Map<string, OpenClawPlugin> = new Map();
  private enabled = false;

  register(plugin: OpenClawPlugin) {
    this.plugins.set(plugin.name, plugin);

    if (this.enabled) {
      plugin.init();
    }
  }

  unregister(name: string) {
    const plugin = this.plugins.get(name);
    if (plugin) {
      plugin.destroy();
      this.plugins.delete(name);
    }
  }

  enable() {
    this.enabled = true;
    this.plugins.forEach((plugin) => plugin.init());

    // 连接 OpenClaw Gateway
    const token = Taro.getStorageSync('token');
    wsClient.connect(token);
  }

  disable() {
    this.enabled = false;
    this.plugins.forEach((plugin) => plugin.destroy());
    wsClient.disconnect();
  }

  getPlugin(name: string): OpenClawPlugin | undefined {
    return this.plugins.get(name);
  }
}

// 单例
export const openClawPluginManager = new OpenClawPluginManager();
```

**消息通道插件：**
```typescript
// src/shared/plugins/openclaw/channels.plugin.ts
import { OpenClawPlugin, openClawPluginManager } from './plugin';
import { wsClient } from '../../services/ws.client';
import { useAppStore } from '../../store';

export const channelsPlugin: OpenClawPlugin = {
  name: 'channels',
  version: '1.0.0',

  init() {
    console.log('Channels plugin initialized');

    // 监听通道消息
    wsClient.on('channel.message', (data) => {
      // 转换为 Muniu 消息格式
      const message = {
        id: data.id,
        threadId: data.channelId,
        role: data.role,
        content: data.content,
        source: 'openclaw',
        metadata: {
          channel: data.channelType, // whatsapp, telegram, etc.
          sender: data.sender,
        },
      };

      // 更新 Muniu 聊天状态
      useAppStore.getState().addMessage(message);
    });

    // 监听通道状态变化
    wsClient.on('channel.status', (data) => {
      useAppStore.getState().updateChannelStatus(data);
    });
  },

  destroy() {
    wsClient.off('channel.message');
    wsClient.off('channel.status');
  },
};

// 注册插件
openClawPluginManager.register(channelsPlugin);
```

**在 Muniu 中启用插件：**
```typescript
// src/app.tsx
import { openClawPluginManager } from '@/shared/plugins/openclaw/plugin';

Taro.addEventListener('onLaunch', () => {
  // 检查是否启用 OpenClaw 插件
  const enableOpenClaw = Taro.getStorageSync('enable_openclaw');

  if (enableOpenClaw) {
    openClawPluginManager.enable();
  }
});
```

#### 优缺点分析

**优点：**
- ✅ Muniu 作为主应用，保持完整性
- ✅ OpenClaw 作为插件，可插拔
- ✅ 降低集成复杂度
- ✅ 易于维护和升级

**缺点：**
- ⚠️ 需要设计插件接口
- ⚠️ OpenClaw 功能受限
- ⚠️ 插件通信复杂

---

### 方案四：微服务架构 + 独立小程序

#### 架构概览

```
┌─────────────────────────────────────────────────────────────┐
│                      前端层                                  │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐         ┌──────────────────┐          │
│  │  Muniu 小程序     │         │ OpenClaw 小程序   │          │
│  │  (独立应用)       │         │  (独立应用)       │          │
│  └──────────────────┘         └──────────────────┘          │
└─────────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────┐
│                    共享认证服务                               │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────┐        │
│  │         统一认证服务器 (Better Auth)            │        │
│  │  ├── 微信登录                                    │        │
│  │  ├── Token 管理                                  │        │
│  │  └── 用户状态同步                                │        │
│  └─────────────────────────────────────────────────┘        │
└─────────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────┐
│                    后端服务层                                │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────┐         ┌──────────────┐                 │
│  │  Muniu API   │         │ OpenClaw GW  │                 │
│  └──────────────┘         └──────────────┘                 │
└─────────────────────────────────────────────────────────────┘
```

#### 核心设计

**统一认证：**
```typescript
// 两个小程序共享同一个认证服务
const AUTH_SERVER = 'https://auth.example.com';

export async function unifiedLogin() {
  // 1. 微信登录
  const { code } = await Taro.login();

  // 2. 调用统一认证服务
  const response = await fetch(`${AUTH_SERVER}/auth/wechat`, {
    method: 'POST',
    body: JSON.stringify({ code }),
  });

  const { token, user } = await response.json();

  // 3. 存储 token（两个小程序都可用）
  Taro.setStorageSync('auth_token', token);
  Taro.setStorageSync('user_info', user);

  return { token, user };
}
```

**小程序间跳转：**
```typescript
// Muniu 小程序中跳转到 OpenClaw
Taro.navigateToMiniProgram({
  appId: 'wx_OPENCLAW_APPID',
  path: 'pages/channels/index',
  success: () => {
    console.log('Jumped to OpenClaw');
  },
});
```

#### 优缺点分析

**优点：**
- ✅ 完全独立，互不影响
- ✅ 各自优化用户体验
- ✅ 开发维护简单

**缺点：**
- ❌ 用户需要切换小程序
- ❌ 无法共享状态
- ❌ 功能割裂严重
- ❌ 开发成本高

---

## 三、方案对比总结

| 维度 | 方案一：统一后端+模块化 | 方案二：双入口 | 方案三：主从架构 | 方案四：独立小程序 |
|------|----------------------|---------------|-----------------|-------------------|
| **用户体验** | ⭐⭐⭐⭐⭐ | ⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐ |
| **功能完整性** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐ |
| **代码复用** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐ |
| **维护成本** | ⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ |
| **开发复杂度** | ⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **性能** | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **扩展性** | ⭐⭐⭐⭐⭐ | ⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ |
| **包大小控制** | ⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |

## 四、最终推荐

### 🏆 推荐：方案一（统一后端 + 模块化前端）

**理由：**
1. **最佳用户体验**：一个应用，所有功能
2. **功能最大化**：完整保留两个系统的所有能力
3. **状态共享**：认证、用户信息、聊天历史等
4. **代码复用**：共享层最大化复用
5. **可扩展性**：模块化设计，易于扩展

### 实施建议

#### 阶段 1：基础架构（2-3 周）
- [ ] 搭建 Taro 项目
- [ ] 实现统一状态管理
- [ ] 实现统一 API 客户端
- [ ] 实现统一认证

#### 阶段 2：Muniu 功能（3-4 周）
- [ ] 聊天模块
- [ ] Agent 模块
- [ ] 工作流模块
- [ ] 用户中心

#### 阶段 3：OpenClaw 功能（3-4 周）
- [ ] 消息通道模块
- [ ] WebSocket 集成
- [ ] Canvas 渲染
- [ ] 分布式节点

#### 阶段 4：后端统一（2-3 周）
- [ ] Muniu API Gateway
- [ ] OpenClaw Gateway 代理
- [ ] 统一认证接口
- [ ] WebSocket 代理

#### 阶段 5：测试与优化（2 周）
- [ ] 功能测试
- [ ] 性能优化
- [ ] 分包优化
- [ ] 上线发布

### 分包策略

```json
{
  "pages": [
    "pages/index/index",
    "pages/profile/index"
  ],
  "subPackages": [
    {
      "root": "packages/chat",
      "name": "chat",
      "pages": [
        "pages/thread/index",
        "pages/new/index"
      ]
    },
    {
      "root": "packages/agent",
      "name": "agent",
      "pages": [
        "pages/list/index",
        "pages/detail/index",
        "pages/create/index"
      ]
    },
    {
      "root": "packages/workflow",
      "name": "workflow",
      "pages": [
        "pages/list/index",
        "pages/editor/index",
        "pages/executor/index"
      ]
    },
    {
      "root": "packages/channels",
      "name": "channels",
      "pages": [
        "pages/list/index",
        "pages/connect/index",
        "pages/chat/index"
      ],
      "independent": true
    },
    {
      "root": "packages/settings",
      "name": "settings",
      "pages": [
        "pages/index/index",
        "pages/preferences/index"
      ],
      "independent": true
    }
  ],
  "preloadRule": {
    "pages/index/index": {
      "network": "all",
      "packages": ["chat"]
    }
  }
}
```

这个方案可以最大程度地满足您的需求，在一个小程序中提供完整的 OpenClaw 和 Muniu 功能。

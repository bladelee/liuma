# 统一移动端架构设计方案

## 一、项目概述

### 1.1 需求明确

需要开发 **3 个移动端应用**：

| 应用 | 描述 | 运行环境 | 主要功能 |
|------|------|----------|----------|
| **应用1** | OpenClaw 独立 H5 | 微信浏览器、其他浏览器 | OpenClaw 完整功能（多节点、消息通道、Canvas） |
| **应用2** | Muniu + OpenClaw 融合 H5 | 微信浏览器、其他浏览器 | Muniu 功能 + OpenClaw 多节点集成 |
| **应用3** | Muniu + OpenClaw 融合小程序 | 微信小程序 | Muniu 功能 + OpenClaw 插件化集成 |

### 1.2 设计目标

- ✅ **代码复用率 > 80%**：最大化共享代码
- ✅ **统一的用户体验**：一致的 UI 和交互
- ✅ **便于维护**：Monorepo 架构，单一数据源
- ✅ **独立部署**：每个应用可独立开发和部署
- ✅ **多节点支持**：完整支持多 OpenClaw Gateway 节点

---

## 二、整体架构设计

### 2.1 Monorepo 架构

```
mobile-unified/
├── packages/                          # 共享包层
│   ├── sdk/                          # OpenClaw SDK
│   │   ├── src/
│   │   │   ├── gateway/              # Gateway 客户端
│   │   │   │   ├── GatewayClient.ts
│   │   │   │   ├── WebSocketTransport.ts
│   │   │   │   └── GatewayNodeManager.ts  # ⭐ 多节点管理
│   │   │   ├── agent/                # Agent 客户端
│   │   │   ├── canvas/               # Canvas 渲染器
│   │   │   ├── channels/             # 消息通道
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── muniu-api/                    # Muniu API 客户端
│   │   ├── src/
│   │   │   ├── client.ts             # REST API 客户端
│   │   │   ├── chat.ts               # 聊天 API
│   │   │   ├── agent.ts              # Agent API
│   │   │   ├── workflow.ts           # 工作流 API
│   │   │   ├── user.ts               # 用户 API
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── stores/                       # 共享状态管理
│   │   ├── src/
│   │   │   ├── gateway-nodes.ts      # ⭐ 多节点状态
│   │   │   ├── muniu.ts              # Muniu 状态
│   │   │   ├── openclaw.ts           # OpenClaw 状态
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── ui-components/                # 共享 UI 组件
│   │   ├── src/
│   │   │   ├── chat/                 # 聊天组件
│   │   │   │   ├── MessageList.tsx
│   │   │   │   ├── ChatMessage.tsx
│   │   │   │   ├── ChatInput.tsx
│   │   │   │   └── StreamMessage.tsx
│   │   │   ├── agent/                # Agent 组件
│   │   │   │   ├── AgentCard.tsx
│   │   │   │   └── AgentSelector.tsx
│   │   │   ├── gateway/              # ⭐ 多节点组件
│   │   │   │   ├── NodeSelector.tsx
│   │   │   │   ├── NodeCard.tsx
│   │   │   │   └── NodeList.tsx
│   │   │   ├── channels/             # 消息通道组件
│   │   │   │   ├── ChannelList.tsx
│   │   │   │   └── ChannelCard.tsx
│   │   │   ├── layout/               # 布局组件
│   │   │   │   ├── TabBar.tsx
│   │   │   │   ├── Header.tsx
│   │   │   │   └── SafeArea.tsx
│   │   │   └── common/               # 通用组件
│   │   │       ├── Loading.tsx
│   │   │       ├── Empty.tsx
│   │   │       └── ErrorBoundary.tsx
│   │   └── package.json
│   │
│   ├── hooks/                        # 共享 Hooks
│   │   ├── src/
│   │   │   ├── useAuth.ts
│   │   │   ├── useGatewayNodes.ts    # ⭐ 多节点 Hook
│   │   │   ├── useChat.ts
│   │   │   ├── useAgent.ts
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── utils/                        # 共享工具
│   │   ├── src/
│   │   │   ├── storage.ts            # 存储工具
│   │   │   ├── request.ts            # 请求工具
│   │   │   ├── logger.ts             # 日志工具
│   │   │   ├── format.ts             # 格式化工具
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── types/                        # 共享类型
│   │   ├── src/
│   │   │   ├── gateway.ts            # Gateway 类型
│   │   │   ├── muniu.ts              # Muniu 类型
│   │   │   ├── openclaw.ts           # OpenClaw 类型
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   └── config/                       # 共享配置
│       ├── src/
│       │   ├── endpoints.ts          # API 端点
│       │   ├── constants.ts          # 常量
│       │   └── index.ts
│       └── package.json
│
├── apps/                             # 应用层
│   ├── openclaw-h5/                  # 应用1: OpenClaw 独立 H5
│   │   ├── src/
│   │   │   ├── app/[variants]/       # 路由变体 (LobeChat 风格)
│   │   │   │   ├── (mobile)/
│   │   │   │   │   ├── nodes/        # ⭐ 多节点管理
│   │   │   │   │   │   ├── page.tsx  # 节点列表
│   │   │   │   │   │   ├── [id]/     # 节点详情
│   │   │   │   │   │   └── add/      # 添加节点
│   │   │   │   │   ├── chat/         # 聊天页面
│   │   │   │   │   ├── agents/       # Agent 页面
│   │   │   │   │   ├── channels/     # 消息通道
│   │   │   │   │   ├── canvas/       # Canvas 渲染
│   │   │   │   │   └── layout.tsx    # OpenClaw 专用布局
│   │   │   │   ├── layout.tsx        # 根布局
│   │   │   │   └── page.tsx          # 移动/桌面切换
│   │   │   ├── integrations/
│   │   │   │   └── muniu/            # Muniu 集成接口（可选）
│   │   │   ├── lib/
│   │   │   │   └── route-variants.ts # 路由变体工具
│   │   │   ├── app/
│   │   │   │   ├── manifest.ts       # PWA Manifest
│   │   │   │   └── sw.ts             # Service Worker
│   │   │   └── styles/
│   │   ├── next.config.ts
│   │   ├── tailwind.config.ts
│   │   └── package.json
│   │
│   ├── muniu-openclaw-h5/            # 应用2: 融合 H5
│   │   ├── src/
│   │   │   ├── app/[variants]/       # 路由变体
│   │   │   │   ├── (mobile)/
│   │   │   │   │   ├── chat/         # Muniu 聊天
│   │   │   │   │   ├── agents/       # Muniu Agent
│   │   │   │   │   ├── workflow/     # Muniu 工作流
│   │   │   │   │   ├── openclaw/     # ⭐ OpenClaw 集成
│   │   │   │   │   │   ├── nodes/    # 多节点管理
│   │   │   │   │   │   ├── channels/
│   │   │   │   │   │   └── canvas/
│   │   │   │   │   ├── profile/      # 个人中心
│   │   │   │   │   └── layout.tsx    # 融合布局
│   │   │   │   ├── layout.tsx
│   │   │   │   └── page.tsx
│   │   │   ├── lib/
│   │   │   │   └── route-variants.ts
│   │   │   ├── app/
│   │   │   │   ├── manifest.ts
│   │   │   │   └── sw.ts
│   │   │   └── styles/
│   │   ├── next.config.ts
│   │   ├── tailwind.config.ts
│   │   └── package.json
│   │
│   └── miniprogram/                  # 应用3: 微信小程序
│       ├── src/
│       │   ├── app.tsx                # 小程序入口
│       │   ├── app.config.ts          # 小程序配置
│       │   ├── pages/                 # 主包页面
│       │   │   ├── index/             # 首页（TabBar 页面）
│       │   │   ├── openclaw/          # ⭐ OpenClaw 入口（TabBar）
│       │   │   └── profile/           # 个人中心
│       │   │
│       │   ├── packages/              # 分包（按功能模块）
│       │   │   ├── chat/              # Muniu 聊天模块
│       │   │   │   ├── pages/
│       │   │   │   │   ├── thread/
│       │   │   │   │   └── new/
│       │   │   │   └── components/
│       │   │   │
│       │   │   ├── agent/             # Muniu Agent 模块
│       │   │   │   ├── pages/
│       │   │   │   │   ├── list/
│       │   │   │   │   ├── detail/
│       │   │   │   │   └── create/
│       │   │   │   └── components/
│       │   │   │
│       │   │   ├── workflow/          # Muniu 工作流模块
│       │   │   │   ├── pages/
│       │   │   │   └── components/
│       │   │   │
│       │   │   ├── openclaw/          # ⭐ OpenClaw 模块（独立分包）
│       │   │   │   ├── pages/
│       │   │   │   │   ├── nodes/     # 多节点管理
│       │   │   │   │   │   ├── index/
│       │   │   │   │   │   ├── add/
│       │   │   │   │   │   └── [id]/
│       │   │   │   │   ├── channels/
│       │   │   │   │   ├── chat/
│       │   │   │   │   └── canvas/
│       │   │   │   ├── components/
│       │   │   │   └── plugin.ts     # 插件入口
│       │   │   │
│       │   │   └── settings/          # 设置模块
│       │   │       ├── pages/
│       │   │       └── components/
│       │   │
│       │   └── shared/               # 小程序共享层
│       │       ├── store/            # 状态管理
│       │       ├── services/         # API 服务
│       │       ├── hooks/            # Hooks
│       │       └── utils/            # 工具函数
│       │
│       ├── config/
│       │   ├── index.ts
│       │   ├── dev.ts
│       │   └── prod.ts
│       ├── project.config.json       # 小程序配置
│       ├── project.applet.json
│       └── package.json
│
├── package.json                      # 根 package.json
├── pnpm-workspace.yaml               # pnpm workspace 配置
├── turbo.json                        # Turbo 配置
└── tsconfig.json                     # 根 TypeScript 配置
```

### 2.2 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| **框架** | React 19 + Next.js 15 (H5), Taro 3.x (小程序) | H5 使用 Next.js，小程序使用 Taro |
| **状态管理** | Zustand | 3 个应用共享 |
| **UI 组件** | Radix UI + Tailwind CSS (H5), Taro UI (小程序) | 共享逻辑，平台适配 |
| **网络** | Axios (REST), WebSocket (OpenClaw) | 共享 SDK |
| **认证** | Better Auth + 微信登录 | 共享认证逻辑 |
| **构建** | Turborepo + pnpm | Monorepo 管理 |

---

## 三、核心共享层设计

### 3.1 OpenClaw SDK (packages/sdk)

**核心功能：**
```typescript
// packages/sdk/src/index.ts
export { GatewayClient } from './gateway/GatewayClient';
export { GatewayNodeManager } from './gateway/GatewayNodeManager';
export { AgentClient } from './agent/AgentClient';
export { CanvasRenderer } from './canvas/CanvasRenderer';
export { ChannelManager } from './channels/ChannelManager';

export * from './types';
```

**多节点管理器：**
```typescript
// packages/sdk/src/gateway/GatewayNodeManager.ts
export class GatewayNodeManager {
  private nodes: Map<string, GatewayNode> = new Map();
  private connections: Map<string, WebSocketClient> = new Map();
  private activeNodeId: string | null = null;

  /**
   * 添加节点
   */
  addNode(config: GatewayNodeConfig): string {
    const id = config.id || crypto.randomUUID();
    const node: GatewayNode = {
      id,
      name: config.name,
      url: config.url,
      token: config.token,
      status: 'disconnected',
      priority: config.priority || 50,
      autoConnect: config.autoConnect || false,
      icon: config.icon,
      color: config.color,
    };

    this.nodes.set(id, node);
    this.saveToStorage();

    return id;
  }

  /**
   * 连接节点
   */
  async connectNode(nodeId: string): Promise<void> {
    const node = this.nodes.get(nodeId);
    if (!node) throw new Error('Node not found');

    // 更新状态
    node.status = 'connecting';
    this.emit('node:status-change', node);

    try {
      // 创建 WebSocket 连接
      const ws = new WebSocketClient(node.url);
      await ws.connect(node.token);

      // 监听事件
      ws.on('connected', () => {
        node.status = 'connected';
        node.lastConnected = new Date();
        this.emit('node:connected', node);
      });

      ws.on('disconnected', () => {
        node.status = 'disconnected';
        this.emit('node:disconnected', node);
      });

      ws.on('error', (error) => {
        node.status = 'error';
        this.emit('node:error', { node, error });
      });

      // 保存连接
      this.connections.set(nodeId, ws);
    } catch (error) {
      node.status = 'error';
      this.emit('node:error', { node, error });
      throw error;
    }
  }

  /**
   * 断开节点
   */
  disconnectNode(nodeId: string): void {
    const ws = this.connections.get(nodeId);
    if (ws) {
      ws.disconnect();
      this.connections.delete(nodeId);
    }

    const node = this.nodes.get(nodeId);
    if (node) {
      node.status = 'disconnected';
    }
  }

  /**
   * 并发连接所有自动连接节点
   */
  async connectAllAutoConnectNodes(): Promise<void> {
    const autoNodes = Array.from(this.nodes.values())
      .filter(n => n.autoConnect)
      .sort((a, b) => b.priority - a.priority);

    // 限制并发数为 3
    const CONCURRENT_LIMIT = 3;
    for (let i = 0; i < autoNodes.length; i += CONCURRENT_LIMIT) {
      const batch = autoNodes.slice(i, i + CONCURRENT_LIMIT);
      await Promise.all(
        batch.map(node => this.connectNode(node.id))
      );
    }
  }

  /**
   * 设置活动节点
   */
  setActiveNode(nodeId: string): void {
    this.activeNodeId = nodeId;
    this.saveToStorage();
    this.emit('active-node-changed', nodeId);
  }

  /**
   * 获取活动节点
   */
  getActiveNode(): GatewayNode | undefined {
    return this.activeNodeId
      ? this.nodes.get(this.activeNodeId)
      : undefined;
  }

  /**
   * 获取活动节点的连接
   */
  getActiveConnection(): WebSocketClient | undefined {
    return this.activeNodeId
      ? this.connections.get(this.activeNodeId)
      : undefined;
  }

  /**
   * 调用活动节点的方法
   */
  async invokeActiveNode(method: string, params?: any): Promise<any> {
    const connection = this.getActiveConnection();
    if (!connection) {
      throw new Error('No active connection');
    }
    return connection.request(method, params);
  }

  /**
   * 事件系统
   */
  private listeners: Map<string, Set<Function>> = new Map();

  on(event: string, handler: Function): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(handler);
  }

  off(event: string, handler: Function): void {
    const handlers = this.listeners.get(event);
    if (handlers) {
      handlers.delete(handler);
    }
  }

  private emit(event: string, data?: any): void {
    const handlers = this.listeners.get(event);
    if (handlers) {
      handlers.forEach(handler => handler(data));
    }
  }

  /**
   * 持久化存储
   */
  private saveToStorage(): void {
    if (typeof window !== 'undefined') {
      const nodesData = Array.from(this.nodes.entries()).map(([id, node]) => ({
        id,
        ...node,
      }));
      localStorage.setItem('gateway-nodes', JSON.stringify(nodesData));
      localStorage.setItem('active-node-id', this.activeNodeId || '');
    }
  }

  private loadFromStorage(): void {
    if (typeof window !== 'undefined') {
      const nodesData = localStorage.getItem('gateway-nodes');
      const activeNodeId = localStorage.getItem('active-node-id');

      if (nodesData) {
        const nodes = JSON.parse(nodesData);
        nodes.forEach((node: GatewayNode) => {
          this.nodes.set(node.id, node);
        });
      }

      if (activeNodeId) {
        this.activeNodeId = activeNodeId;
      }
    }
  }
}

// 单例
export const gatewayNodeManager = new GatewayNodeManager();
```

### 3.2 共享状态管理 (packages/stores)

```typescript
// packages/stores/src/index.ts
export { useMuniuStore } from './muniu';
export { useOpenClawStore } from './openclaw';
export { useGatewayNodesStore } from './gateway-nodes';

// Muniu 状态
// packages/stores/src/muniu.ts
import { create } from 'zustand';

interface MuniuState {
  // 用户
  user: User | null;
  token: string | null;

  // 聊天
  threads: Thread[];
  activeThreadId: string | null;

  // Agent
  agents: Agent[];
  activeAgentId: string | null;

  // Actions
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  setActiveThread: (threadId: string | null) => void;
  setActiveAgent: (agentId: string | null) => void;
}

export const useMuniuStore = create<MuniuState>((set) => ({
  user: null,
  token: null,
  threads: [],
  activeThreadId: null,
  agents: [],
  activeAgentId: null,

  setUser: (user) => set({ user }),
  setToken: (token) => set({ token }),
  setActiveThread: (threadId) => set({ activeThreadId: threadId }),
  setActiveAgent: (agentId) => set({ activeAgentId: agentId }),
}));

// OpenClaw 状态
// packages/stores/src/openclaw.ts
interface OpenClawState {
  // 活动节点
  activeNodeId: string | null;

  // 通道
  channels: Channel[];
  activeChannelId: string | null;

  // 聊天
  messages: Message[];

  // Actions
  setActiveNode: (nodeId: string | null) => void;
  setActiveChannel: (channelId: string | null) => void;
  addMessage: (message: Message) => void;
}

export const useOpenClawStore = create<OpenClawState>((set) => ({
  activeNodeId: null,
  channels: [],
  activeChannelId: null,
  messages: [],

  setActiveNode: (nodeId) => set({ activeNodeId: nodeId }),
  setActiveChannel: (channelId) => set({ activeChannelId: channelId }),
  addMessage: (message) => set((state) => ({
    messages: [...state.messages, message],
  })),
}));

// 多节点状态
// packages/stores/src/gateway-nodes.ts
interface GatewayNodesState {
  nodes: GatewayNode[];
  activeNodeId: string | null;

  addNode: (node: Omit<GatewayNode, 'id'>) => void;
  removeNode: (nodeId: string) => void;
  updateNode: (nodeId: string, updates: Partial<GatewayNode>) => void;
  setActiveNode: (nodeId: string) => void;
  getActiveNode: () => GatewayNode | undefined;
}

export const useGatewayNodesStore = create<GatewayNodesState>((set, get) => ({
  nodes: [],
  activeNodeId: null,

  addNode: (nodeData) => {
    const newNode: GatewayNode = {
      ...nodeData,
      id: crypto.randomUUID(),
      status: 'disconnected',
    };
    set((state) => ({
      nodes: [...state.nodes, newNode],
    }));
  },

  removeNode: (nodeId) => {
    set((state) => ({
      nodes: state.nodes.filter((n) => n.id !== nodeId),
      activeNodeId:
        state.activeNodeId === nodeId ? null : state.activeNodeId,
    }));
  },

  updateNode: (nodeId, updates) => {
    set((state) => ({
      nodes: state.nodes.map((n) =>
        n.id === nodeId ? { ...n, ...updates } : n
      ),
    }));
  },

  setActiveNode: (nodeId) => {
    set({ activeNodeId: nodeId });
  },

  getActiveNode: () => {
    const { nodes, activeNodeId } = get();
    return nodes.find((n) => n.id === activeNodeId);
  },
}));
```

### 3.3 共享 UI 组件 (packages/ui-components)

```typescript
// packages/ui-components/src/gateway/NodeSelector.tsx
import React from 'react';
import { useGatewayNodesStore } from '@shared/stores';
import { View, Text, ScrollView } from 'react-native'; // 或 @tarojs/components

export function NodeSelector() {
  const { nodes, activeNodeId, setActiveNode } = useGatewayNodesStore();

  return (
    <View className="node-selector">
      <Text className="selector-label">选择节点</Text>
      <ScrollView horizontal>
        {nodes.map((node) => (
          <View
            key={node.id}
            className={`node-item ${activeNodeId === node.id ? 'active' : ''}`}
            onClick={() => setActiveNode(node.id)}
          >
            <Text className="node-icon">{node.icon || '🏠'}</Text>
            <Text className="node-name">{node.name}</Text>
            <View className={`node-status status-${node.status}`} />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
```

---

## 四、应用层设计

### 4.1 应用1：OpenClaw 独立 H5

**特点：**
- 纯 OpenClaw 功能
- 强调多节点管理
- 支持所有 OpenClaw 特性（Canvas、消息通道等）

**关键页面：**
```
/openclaw-h5/
├── /nodes              # 多节点管理（核心页面）
├── /chat               # 聊天页面
├── /agents             # Agent 列表
├── /channels           # 消息通道
└── /canvas             # Canvas 渲染
```

**路由配置：**
```typescript
// apps/openclaw-h5/src/app/[variants]/(mobile)/router.config.ts
const routes = [
  {
    path: '/nodes',
    element: <NodesPage />,      // ⭐ 多节点列表
    label: '节点',
    icon: '🏠',
  },
  {
    path: '/chat',
    element: <ChatPage />,
    label: '聊天',
    icon: '💬',
  },
  {
    path: '/agents',
    element: <AgentsPage />,
    label: '助手',
    icon: '🤖',
  },
  {
    path: '/channels',
    element: <ChannelsPage />,
    label: '通道',
    icon: '📡',
  },
  {
    path: '/settings',
    element: <SettingsPage />,
    label: '设置',
    icon: '⚙️',
  },
];
```

**多节点列表页面：**
```typescript
// apps/openclaw-h5/src/app/[variants]/(mobile)/nodes/page.tsx
'use client';

import React from 'react';
import { useGatewayNodesStore } from '@shared/stores';
import { NodeCard } from '@shared/ui-components/gateway';
import { useRouter } from 'next/navigation';
import { gatewayNodeManager } from '@shared/sdk';

export default function NodesPage() {
  const router = useRouter();
  const { nodes, activeNodeId, setActiveNode } = useGatewayNodesStore();

  const handleToggleConnection = async (nodeId: string) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;

    if (node.status === 'connected') {
      gatewayNodeManager.disconnectNode(nodeId);
    } else {
      await gatewayNodeManager.connectNode(nodeId);
    }
  };

  return (
    <div className="nodes-page">
      {/* 头部 */}
      <header className="page-header">
        <h1>我的节点</h1>
        <button
          onClick={() => router.push('/nodes/add')}
          className="add-btn"
        >
          + 添加
        </button>
      </header>

      {/* 节点列表 */}
      <div className="nodes-list">
        {nodes.map((node) => (
          <NodeCard
            key={node.id}
            node={node}
            isActive={activeNodeId === node.id}
            onSelect={() => setActiveNode(node.id)}
            onToggleConnection={() => handleToggleConnection(node.id)}
          />
        ))}
      </div>
    </div>
  );
}
```

### 4.2 应用2：Muniu + OpenClaw 融合 H5

**特点：**
- Muniu 为主
- OpenClaw 作为扩展集成
- 统一的 TabBar 导航

**关键页面：**
```
/muniu-openclaw-h5/
├── /chat               # Muniu 聊天
├── /agents             # Muniu Agent
├── /workflow           # Muniu 工作流
├── /openclaw           # ⭐ OpenClaw 集成
│   ├── /nodes          # 多节点管理
│   ├── /channels       # 消息通道
│   └── /canvas         # Canvas 渲染
└── /profile            # 个人中心
```

**路由配置：**
```typescript
// apps/muniu-openclaw-h5/src/app/[variants]/(mobile)/router.config.ts
const routes = [
  {
    path: '/chat',
    element: <ChatPage />,
    label: '聊天',
    icon: '💬',
  },
  {
    path: '/agents',
    element: <AgentsPage />,
    label: '助手',
    icon: '🤖',
  },
  {
    path: '/workflow',
    element: <WorkflowPage />,
    label: '工作流',
    icon: '⚙️',
  },
  {
    path: '/openclaw',
    element: <OpenClawPage />,     // ⭐ OpenClaw 入口
    label: 'OpenClaw',
    icon: '📡',
  },
  {
    path: '/profile',
    element: <ProfilePage />,
    label: '我的',
    icon: '👤',
  },
];
```

**OpenClaw 集成页面：**
```typescript
// apps/muniu-openclaw-h5/src/app/[variants]/(mobile)/openclaw/page.tsx
'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useGatewayNodesStore } from '@shared/stores';
import { gatewayNodeManager } from '@shared/sdk';

export default function OpenClawPage() {
  const router = useRouter();
  const { nodes } = useGatewayNodesStore();

  return (
    <div className="openclaw-page">
      {/* 头部 */}
      <header className="page-header">
        <h1>OpenClaw</h1>
        <p className="subtitle">连接您的个人 AI 助手网络</p>
      </header>

      {/* 节点快速访问 */}
      <section className="quick-access">
        <h2>我的节点</h2>
        <div className="node-grid">
          {nodes.map((node) => (
            <div
              key={node.id}
              className="node-card"
              onClick={() => router.push(`/openclaw/nodes/${node.id}`)}
            >
              <span className="node-icon">{node.icon || '🏠'}</span>
              <span className="node-name">{node.name}</span>
              <span className={`node-status status-${node.status}`}>
                {node.status === 'connected' ? '已连接' : '未连接'}
              </span>
            </div>
          ))}
          <div
            className="node-card add-node"
            onClick={() => router.push('/openclaw/nodes/add')}
          >
            <span>+ 添加节点</span>
          </div>
        </div>
      </section>

      {/* 功能入口 */}
      <section className="features">
        <h2>功能</h2>
        <div className="feature-grid">
          <div
            className="feature-item"
            onClick={() => router.push('/openclaw/channels')}
          >
            <span>📡</span>
            <span>消息通道</span>
          </div>
          <div
            className="feature-item"
            onClick={() => router.push('/openclaw/agents')}
          >
            <span>🤖</span>
            <span>Agent</span>
          </div>
          <div
            className="feature-item"
            onClick={() => router.push('/openclaw/canvas')}
          >
            <span>🎨</span>
            <span>Canvas</span>
          </div>
        </div>
      </section>
    </div>
  );
}
```

### 4.3 应用3：微信小程序

**特点：**
- 插件架构（Muniu 为主，OpenClaw 为插件）
- 分包加载
- 微信原生能力集成

**页面结构：**
```
/miniprogram/
├── pages/              # 主包（TabBar 页面）
│   ├── index/          # 首页（Muniu 聊天列表）
│   ├── openclaw/       # ⭐ OpenClaw 入口（TabBar）
│   └── profile/        # 个人中心
│
└── packages/           # 分包
    ├── chat/           # Muniu 聊天
    ├── agent/          # Muniu Agent
    ├── workflow/       # Muniu 工作流
    ├── openclaw/       # ⭐ OpenClaw 插件（独立分包）
    └── settings/       # 设置
```

**小程序配置：**
```json
{
  "pages": [
    "pages/index/index",
    "pages/openclaw/index",
    "pages/profile/index"
  ],
  "tabBar": {
    "list": [
      {
        "pagePath": "pages/index/index",
        "text": "聊天",
        "iconPath": "icons/chat.png",
        "selectedIconPath": "icons/chat-active.png"
      },
      {
        "pagePath": "pages/openclaw/index",
        "text": "OpenClaw",
        "iconPath": "icons/openclaw.png",
        "selectedIconPath": "icons/openclaw-active.png"
      },
      {
        "pagePath": "pages/profile/index",
        "text": "我的",
        "iconPath": "icons/profile.png",
        "selectedIconPath": "icons/profile-active.png"
      }
    ]
  },
  "subPackages": [
    {
      "root": "packages/chat",
      "name": "chat",
      "pages": ["pages/thread/index", "pages/new/index"]
    },
    {
      "root": "packages/agent",
      "name": "agent",
      "pages": ["pages/list/index", "pages/detail/index"]
    },
    {
      "root": "packages/workflow",
      "name": "workflow",
      "pages": ["pages/list/index", "pages/executor/index"]
    },
    {
      "root": "packages/openclaw",
      "name": "openclaw",
      "pages": [
        "pages/nodes/index",
        "pages/nodes/add/index",
        "pages/channels/index",
        "pages/chat/index"
      ],
      "independent": true
    },
    {
      "root": "packages/settings",
      "name": "settings",
      "pages": ["pages/index/index"],
      "independent": true
    }
  ],
  "preloadRule": {
    "pages/index/index": {
      "network": "all",
      "packages": ["chat"]
    },
    "pages/openclaw/index": {
      "network": "all",
      "packages": ["openclaw"]
    }
  }
}
```

**OpenClaw 入口页面：**
```typescript
// apps/miniprogram/src/pages/openclaw/index.tsx
import React from 'react';
import { View, Text, Button } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useGatewayNodesStore } from '@shared/stores';
import { gatewayNodeManager } from '@shared/sdk';

export default function OpenClawPage() {
  const { nodes } = useGatewayNodesStore();

  const handleGoToNodes = () => {
    Taro.navigateTo({
      url: '/packages/openclaw/pages/nodes/index',
    });
  };

  const handleGoToChannels = () => {
    Taro.navigateTo({
      url: '/packages/openclaw/pages/channels/index',
    });
  };

  return (
    <View className='openclaw-page'>
      {/* 头部 */}
      <View className='header'>
        <Text className='title'>OpenClaw</Text>
        <Text className='subtitle'>个人 AI 助手网络</Text>
      </View>

      {/* 节点状态 */}
      <View className='node-status'>
        <Text className='label'>已连接节点</Text>
        <Text className='count'>
          {nodes.filter(n => n.status === 'connected').length} / {nodes.length}
        </Text>
      </View>

      {/* 功能入口 */}
      <View className='features'>
        <View className='feature-item' onClick={handleGoToNodes}>
          <Text className='icon'>🏠</Text>
          <Text className='label'>节点管理</Text>
          <Text className='desc'>管理和连接您的节点</Text>
        </View>

        <View className='feature-item' onClick={handleGoToChannels}>
          <Text className='icon'>📡</Text>
          <Text className='label'>消息通道</Text>
          <Text className='desc'>WhatsApp, Telegram 等</Text>
        </View>

        <View
          className='feature-item'
          onClick={() => Taro.navigateTo({
            url: '/packages/openclaw/pages/agents/index',
          })}
        >
          <Text className='icon'>🤖</Text>
          <Text className='label'>Agent</Text>
          <Text className='desc'>个人 AI 助手</Text>
        </View>
      </View>

      {/* 快速操作 */}
      <View className='quick-actions'>
        <Button
          className='action-btn'
          onClick={() => Taro.navigateTo({
            url: '/packages/openclaw/pages/nodes/add/index',
          })}
        >
          + 添加节点
        </Button>
      </View>
    </View>
  );
}
```

---

## 五、代码复用策略

### 5.1 复用层级

```
┌─────────────────────────────────────────────────────────────┐
│                    应用层 (3 个应用)                         │
│  应用1: openclaw-h5         应用2: muniu-openclaw-h5       │
│  应用3: miniprogram                                       │
└─────────────────────────────────────────────────────────────┘
                            ↑
                            │ 100% 复用
                            │
┌─────────────────────────────────────────────────────────────┐
│                    共享层 (packages/)                        │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │ SDK (100%)  │  │ Stores(90%) │  │ UI (80%)    │         │
│  └─────────────┘  └─────────────┘  └─────────────┘         │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │ Hooks(90%)  │  │ Utils(100%) │  │ Config(100%)│         │
│  └─────────────┘  └─────────────┘  └─────────────┘         │
└─────────────────────────────────────────────────────────────┘
```

### 5.2 各应用复用率

| 共享包 | 应用1 | 应用2 | 应用3 | 说明 |
|--------|------|------|------|------|
| **sdk** | ✅ 100% | ✅ 100% | ✅ 100% | 完全复用 |
| **muniu-api** | ❌ - | ✅ 100% | ✅ 100% | 应用1 不需要 |
| **stores** | ✅ 90% | ✅ 100% | ✅ 100% | 应用1 只用 OpenClaw 部分 |
| **ui-components** | ✅ 80% | ✅ 90% | ✅ 70% | 平台适配差异 |
| **hooks** | ✅ 90% | ✅ 100% | ✅ 100% | 几乎完全复用 |
| **utils** | ✅ 100% | ✅ 100% | ✅ 100% | 完全复用 |
| **config** | ✅ 100% | ✅ 100% | ✅ 100% | 完全复用 |
| **总体复用率** | **85%** | **95%** | **85%** | - |

### 5.3 平台差异处理

**使用条件编译适配平台差异：**
```typescript
// packages/ui-components/src/chat/ChatInput.tsx
import { View, Input } from 'react-native'; // 或 @tarojs/components

export function ChatInput({ onSend }: ChatInputProps) {
  // H5 和小程序共享逻辑
  const [text, setText] = React.useState('');

  const handleSend = () => {
    if (text.trim()) {
      onSend(text);
      setText('');
    }
  };

  // 根据平台渲染不同组件
  return (
    <View className="chat-input">
      <Input
        value={text}
        onChange={setText}
        placeholder="输入消息..."
        // 平台特定属性
        {...(isTaro ? {
          onInput: (e) => setText(e.detail.value),
        } : {
          onChange: (e) => setText(e.target.value),
        })}
      />
      <Button onClick={handleSend}>发送</Button>
    </View>
  );
}
```

---

## 六、开发规划

### 6.1 Phase 分期

| Phase | 内容 | 周期 | 交付物 |
|-------|------|------|--------|
| **Phase 0** | 项目初始化 | 1 周 | Monorepo 搭建、配置 |
| **Phase 1** | 共享层开发 | 3 周 | SDK、Stores、UI 组件 |
| **Phase 2** | 应用1 开发 | 3 周 | OpenClaw 独立 H5 |
| **Phase 3** | 应用2 开发 | 4 周 | 融合 H5 |
| **Phase 4** | 应用3 开发 | 5 周 | 微信小程序 |
| **Phase 5** | 测试优化 | 2 周 | 测试、优化、上线 |
| **总计** | - | **18 周** | 3 个应用上线 |

### 6.2 详细任务拆解

**Phase 0: 项目初始化 (1 周)**
```yaml
任务:
  - 创建 Monorepo 结构
  - 配置 Turborepo + pnpm workspace
  - 配置 TypeScript
  - 配置 ESLint + Prettier
  - 配置 Git 工作流
```

**Phase 1: 共享层开发 (3 周)**
```yaml
Week 1:
  - packages/sdk: OpenClaw SDK
    - GatewayClient
    - GatewayNodeManager ⭐
    - WebSocketTransport

Week 2:
  - packages/stores: 状态管理
    - Muniu Store
    - OpenClaw Store
    - GatewayNodes Store ⭐
  - packages/muniu-api: Muniu API 客户端

Week 3:
  - packages/ui-components: 共享 UI 组件
    - 聊天组件
    - Agent 组件
    - 多节点组件 ⭐
  - packages/hooks: 共享 Hooks
  - packages/utils: 工具函数
```

**Phase 2: 应用1 开发 (3 周)**
```yaml
Week 1:
  - Next.js 项目搭建
  - 路由变体系统
  - 多节点管理页面 ⭐
  - PWA 配置

Week 2:
  - 聊天页面
  - Agent 页面
  - 消息通道页面

Week 3:
  - Canvas 渲染
  - 设置页面
  - 测试优化
```

**Phase 3: 应用2 开发 (4 周)**
```yaml
Week 1:
  - Next.js 项目搭建
  - Muniu 聊天页面
  - Muniu Agent 页面

Week 2:
  - Muniu 工作流页面
  - OpenClaw 集成页面 ⭐

Week 3:
  - 融合布局和导航
  - 数据流打通

Week 4:
  - 测试优化
```

**Phase 4: 应用3 开发 (5 周)**
```yaml
Week 1:
  - Taro 项目搭建
  - 小程序配置
  - 主包页面开发

Week 2:
  - Muniu 聊天分包
  - Muniu Agent 分包
  - Muniu 工作流分包

Week 3:
  - OpenClaw 插件分包 ⭐
  - 多节点管理页面
  - 消息通道页面

Week 4:
  - 插件系统集成
  - 微信登录
  - 微信支付（如需要）

Week 5:
  - 测试优化
  - 小程序审核准备
```

**Phase 5: 测试优化 (2 周)**
```yaml
Week 1:
  - 功能测试
  - 性能优化
  - 包大小优化

Week 2:
  - 跨浏览器测试（H5）
  - 小程序真机测试
  - Bug 修复
  - 上线发布
```

---

## 七、部署架构

### 7.1 部署方案

```
┌─────────────────────────────────────────────────────────────┐
│                        用户层                                │
├─────────────────────────────────────────────────────────────┤
│  微信浏览器 │ 其他浏览器 │ 微信小程序                         │
└─────────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────┐
│                        CDN 分发                              │
├─────────────────────────────────────────────────────────────┤
│  应用1 H5 → CDN                                             │
│  应用2 H5 → CDN                                             │
│  小程序 → 微信服务器                                         │
└─────────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────┐
│                        后端服务                              │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────┐         ┌──────────────┐                 │
│  │  Muniu API   │         │ OpenClaw GW  │                 │
│  │  (Vercel)    │         │  (自部署)    │                 │
│  └──────────────┘         └──────────────┘                 │
└─────────────────────────────────────────────────────────────┘
```

### 7.2 环境配置

```typescript
// packages/config/src/endpoints.ts
export const ENDPOINTS = {
  // Muniu API
  muniuApi: process.env.NEXT_PUBLIC_MUNIU_API_URL || 'https://api.muniu.com',

  // OpenClaw Gateway（可配置多个）
  openclawGateways: {
    default: process.env.NEXT_PUBLIC_OPENCLAW_GATEWAY_URL || 'wss://gateway.openclaw.com',
    // 用户可以添加更多节点
  },

  // 认证服务
  auth: process.env.NEXT_PUBLIC_AUTH_URL || 'https://auth.muniu.com',

  // 文件存储
  storage: process.env.NEXT_PUBLIC_STORAGE_URL || 'https://storage.muniu.com',
};
```

---

## 八、总结

### 8.1 关键指标

| 指标 | 目标 | 实际 |
|------|------|------|
| **代码复用率** | > 80% | 85-95% |
| **开发周期** | - | 18 周 |
| **应用数量** | 3 | 3 |
| **多节点支持** | ✅ | ✅ 完整支持 |

### 8.2 核心优势

1. **高代码复用率**：共享层最大化复用，3 个应用共享 85%+ 代码
2. **统一用户体验**：一致的 UI 和交互模式
3. **便于维护**：Monorepo 架构，单一数据源
4. **多节点支持**：完整的 Gateway 节点管理系统
5. **独立部署**：每个应用可独立开发和部署

### 8.3 下一步

1. **确认方案**：与团队确认最终方案
2. **技术验证**：搭建 POC 验证关键技术
3. **详细设计**：完成各模块详细设计
4. **开发排期**：制定详细的开发计划

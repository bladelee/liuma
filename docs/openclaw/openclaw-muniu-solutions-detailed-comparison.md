# 方案详细对比与多节点架构设计

## 一、方案一 vs 方案三：核心区别深度分析

### 1.1 架构哲学差异

#### 方案一：统一融合架构
```
哲学：Muniu 和 OpenClaw 是平等的功能模块

前端架构：
┌─────────────────────────────────────────────────────────────┐
│                    应用层 (平等对待)                          │
├─────────────────────────────────────────────────────────────┤
│  TabBar: 聊天 | Agent | 通道 | 工作流 | 我的                │
│   (都是一级导航，平等展示)                                    │
└─────────────────────────────────────────────────────────────┘

状态管理：
┌─────────────────────────────────────────────────────────────┐
│              useAppStore (单一 Store)                        │
├─────────────────────────────────────────────────────────────┤
│  {                                                          │
│    // Muniu 相关                                            │
│    threads: Thread[],                                       │
│    activeThreadId: string,                                  │
│                                                             │
│    // OpenClaw 相关                                         │
│    channels: Channel[],                                     │
│    activeChannelId: string,                                 │
│    gatewayNodes: GatewayNode[],                             │
│  }                                                          │
└─────────────────────────────────────────────────────────────┘

API 调用：
统一的 API 客户端，根据功能自动路由
```

#### 方案三：插件架构
```
哲学：Muniu 为主应用，OpenClaw 为可插拔扩展

前端架构：
┌─────────────────────────────────────────────────────────────┐
│                Muniu 主应用 (核心)                           │
├─────────────────────────────────────────────────────────────┤
│  TabBar: 聊天 | Agent | 工作流 | 我的                       │
│                                                             │
│  ┌─────────────────────────────────────────────────┐        │
│  │         Plugin Manager (插件管理器)              │        │
│  │  ├── 插件注册                                    │        │
│  │  ├── 生命周期管理                                │        │
│  │  └── 事件总线                                    │        │
│  └─────────────────────────────────────────────────┘        │
│                    ↓                                        │
│  ┌─────────────────────────────────────────────────┐        │
│  │     OpenClaw Plugin (插件实例)                   │        │
│  │  ├── 在"更多"菜单中显示入口                       │        │
│  │  ├── 独立的页面和组件                             │        │
│  │  └── 独立的状态管理                               │        │
│  └─────────────────────────────────────────────────┘        │
└─────────────────────────────────────────────────────────────┘

状态管理：
┌─────────────────────────────────────────────────────────────┐
│              useMuniuStore (主 Store)                         │
├─────────────────────────────────────────────────────────────┤
│  {                                                          │
│    threads, agents, workflows,                              │
│  }                                                          │
└─────────────────────────────────────────────────────────────┘
                            ↓ 事件通信
┌─────────────────────────────────────────────────────────────┐
│          useOpenClawStore (插件独立 Store)                    │
├─────────────────────────────────────────────────────────────┤
│  {                                                          │
│    channels, gatewayNodes,                                  │
│  }                                                          │
└─────────────────────────────────────────────────────────────┘

API 调用：
Muniu: apiClient.get('/api/...')
OpenClaw: plugin.api.call('method', params)  // 通过插件接口
```

### 1.2 代码结构对比

#### 方案一的代码结构
```typescript
// src/packages/chat/pages/thread/index.tsx
import { useAppStore } from '@/shared/store';

// 聊天页面同时处理 Muniu 和 OpenClaw 的消息
export default function ThreadPage() {
  const {
    activeThreadId,
    activeChannelId,  // OpenClaw 通道
    messages,
  } = useAppStore();

  return (
    <View>
      {/* 统一的消息列表 */}
      <MessageList messages={messages} />

      {/* 统一的输入框 */}
      <ChatInput
        onSend={(msg) => {
          // 根据当前上下文决定发到哪里
          if (activeChannelId) {
            // 发送到 OpenClaw 通道
            wsClient.send('channel.send', {
              channelId: activeChannelId,
              message: msg,
            });
          } else {
            // 发送到 Muniu 线程
            apiClient.post(`/api/chat/${activeThreadId}`, {
              message: msg,
            });
          }
        }}
      />
    </View>
  );
}
```

**特点：**
- 一个页面处理所有逻辑
- 状态集中管理
- 需要在组件内判断当前上下文
- 代码耦合度较高

#### 方案三的代码结构
```typescript
// src/packages/muniu/chat/pages/thread/index.tsx
import { useMuniuStore } from '@/shared/store/muniu';

// Muniu 聊天页面 - 纯粹处理 Muniu 的逻辑
export default function MuniuThreadPage() {
  const { activeThreadId, messages } = useMuniuStore();

  return (
    <View>
      <MessageList messages={messages} />
      <ChatInput
        onSend={(msg) => {
          // 只处理 Muniu 的发送
          apiClient.post(`/api/chat/${activeThreadId}`, {
            message: msg,
          });
        }}
      />
    </View>
  );
}

// ===== 分隔线 =====

// src/plugins/openclaw/pages/channel/index.tsx
import { useOpenClawStore } from '@/plugins/openclaw/store';

// OpenClaw 通道页面 - 独立处理 OpenClaw 的逻辑
export default function OpenClawChannelPage() {
  const { activeChannel, messages } = useOpenClawStore();

  return (
    <View>
      <ChannelMessageList messages={messages} />
      <ChannelInput
        onSend={(msg) => {
          // 只处理 OpenClaw 的发送
          openClawPlugin.call('send', {
            channelId: activeChannel.id,
            message: msg,
          });
        }}
      />
    </View>
  );
}
```

**特点：**
- 代码物理分离
- 各自处理各自的逻辑
- 组件职责单一
- 需要插件管理器协调

---

## 二、与 H5 代码复用对比

### 2.1 方案一的代码复用

#### 可复用部分
```
┌─────────────────────────────────────────────────────────────┐
│                  共享 SDK 层 (100% 复用)                      │
├─────────────────────────────────────────────────────────────┤
│  @openclaw/sdk                                              │
│  ├── GatewayClient                                          │
│  ├── AgentClient                                            │
│  ├── CanvasRenderer                                         │
│  └── EventSystem                                            │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│              共享 UI 组件 (80% 复用)                          │
├─────────────────────────────────────────────────────────────┤
│  @openclaw/ui-components                                    │
│  ├── ChatMessage ✅                                         │
│  ├── MessageList ✅                                         │
│  ├── InputBar ⚠️ (小程序需要适配)                           │
│  └── CanvasView ✅                                         │
└─────────────────────────────────────────────────────────────┘
```

#### 需要重写部分
```typescript
// ❌ 小程序专用页面 - 无法复用 H5
// src/packages/chat/pages/thread/index.tsx (Taro)
export default function ThreadPage() {
  // 小程序特定的实现
  return (
    <View>  {/* Taro View */}
      <ScrollView>  {/* Taro ScrollView */}
        ...
      </ScrollView>
    </View>
  );
}

// vs

// ✅ H5 页面 (Next.js + React)
// apps/h5/src/app/[variants]/(mobile)/chat/[id]/page.tsx
export default function ChatPage() {
  return (
    <div>  {/* HTML div */}
      <div className="overflow-y-auto">  {/* CSS */}
        ...
      </div>
    </div>
  );
}
```

**复用率：约 60-70%**

#### 复用成本
| 层级 | 复用率 | 说明 |
|------|--------|------|
| SDK | 100% | 完全复用 |
| UI 组件 | 80% | 大部分可复用，输入框需适配 |
| 业务逻辑 | 70% | 状态管理可复用，页面逻辑需重写 |
| 页面组件 | 20% | 小程序和 H5 的页面结构差异大 |

### 2.2 方案三的代码复用

#### 可复用部分
```
┌─────────────────────────────────────────────────────────────┐
│                  共享 SDK 层 (100% 复用)                      │
├─────────────────────────────────────────────────────────────┤
│  @openclaw/sdk                                              │
│  └── (同方案一)                                              │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│          Muniu 部分 (可与 H5 Muniu 共享) (90% 复用)          │
├─────────────────────────────────────────────────────────────┤
│  ├── 聊天模块                                                │
│  ├── Agent 模块                                             │
│  ├── 工作流模块                                              │
│  └── 用户中心                                               │
└─────────────────────────────────────────────────────────────┘
```

#### 需要重写部分
```typescript
// ❌ OpenClaw 插件 - 小程序专属
// src/plugins/openclaw/pages/channel/index.tsx
// 这个插件只存在于小程序中，H5 没有对应的实现

export default function ChannelPage() {
  // 小程序特定的通道页面
  return (
    <View>
      <ChannelList />
    </View>
  );
}
```

**复用率：约 70-80%**

#### 复用成本
| 层级 | 复用率 | 说明 |
|------|--------|------|
| SDK | 100% | 完全复用 |
| Muniu 模块 | 90% | 几乎完全复用 H5 的实现 |
| OpenClaw 插件 | 30% | 小程序专属，H5 可能不需要 |
| 插件框架 | 0% | 小程序专属 |

### 2.3 代码复用总结

| 维度 | 方案一 | 方案三 |
|------|--------|--------|
| **SDK 层复用** | 100% | 100% |
| **Muniu 部分复用** | 70% | 90% ⭐ |
| **OpenClaw 部分复用** | 70% | 30% |
| **整体复用率** | 60-70% | 70-80% ⭐ |
| **维护复杂度** | 中 | 低 ⭐ |

**结论：方案三的代码复用率更高，尤其是与 H5 Muniu 的复用。**

---

## 三、工作量对比

### 3.1 开发工作量估算

#### 方案一：统一融合架构

| 任务 | 工作量 | 说明 |
|------|--------|------|
| **共享层** | | |
| SDK 开发 | 3 周 | GatewayClient, API Client, State |
| UI 组件库 | 2 周 | 适配小程序的组件 |
| **Muniu 功能** | | |
| 聊天模块 | 2 周 | 需要融合 OpenClaw 消息 |
| Agent 模块 | 1.5 周 | |
| 工作流模块 | 2 周 | |
| **OpenClaw 功能** | | |
| 消息通道 | 2 周 | |
| WebSocket 集成 | 1 周 | |
| Canvas 渲染 | 1.5 周 | |
| **融合工作** | | |
| 状态整合 | 1 周 | 统一 Store 设计 |
| API 统一 | 1 周 | 网关接口统一 |
| 页面适配 | 1 周 | 处理不同消息来源 |
| **测试** | 2 周 | |
| **总计** | **20 周** | **约 5 个月** |

#### 方案三：插件架构

| 任务 | 工作量 | 说明 |
|------|--------|------|
| **共享层** | | |
| SDK 开发 | 3 周 | 同方案一 |
| UI 组件库 | 2 周 | 同方案一 |
| **Muniu 主应用** | | |
| 聊天模块 | 1.5 周 | 纯 Muniu，更简单 |
| Agent 模块 | 1 周 | |
| 工作流模块 | 2 周 | |
| 用户中心 | 1 周 | |
| **插件系统** | | |
| Plugin Manager | 1.5 周 | 核心插件框架 |
| 事件总线 | 0.5 周 | 插件间通信 |
| **OpenClaw 插件** | | |
| 插件封装 | 2 周 | 将 OpenClaw 功能封装为插件 |
| 通道页面 | 1 周 | 独立的页面 |
| WebSocket 管理 | 1 周 | 插件内的连接管理 |
| Canvas 渲染 | 1.5 周 | |
| **集成工作** | | |
| 插件注册 | 0.5 周 | |
| 菜单集成 | 0.5 周 | 在"更多"中添加入口 |
| **测试** | 1.5 周 | 相对独立，测试更简单 |
| **总计** | **18 周** | **约 4.5 个月** |

**结论：方案三比方案一少约 2 周工作量（10%）。**

### 3.2 维护工作量

| 维护任务 | 方案一 | 方案三 |
|----------|--------|--------|
| **Bug 修复** | | |
| Muniu 相关 | 中（可能影响 OpenClaw） | 低（独立模块） |
| OpenClaw 相关 | 中（可能影响 Muniu） | 低（独立插件） |
| **功能迭代** | | |
| 新增 Muniu 功能 | 需考虑整体架构 | 独立开发 |
| 新增 OpenClaw 功能 | 需考虑整体架构 | 独立开发插件 |
| **升级依赖** | | |
| SDK 升级 | 影响全局 | 影响全局 |
| UI 组件升级 | 影响全局 | 影响全局 |
| **总体维护成本** | **中高** | **中低** ⭐ |

---

## 四、多节点架构设计 ⭐ 重要

### 4.1 需求分析

**场景：**
```
用户可能有多个 OpenClaw Gateway 节点：
├── 家里节点 (Home)
│   ├── URL: home-gateway.example.com
│   ├── 用途: 家庭助手、智能家居控制
│   └── Agent: 家庭助理
│
├── 公司节点 (Office)
│   ├── URL: office-gateway.example.com
│   ├── 用途: 工作助手、日程管理
│   └── Agent: 工作助理
│
└── 移动节点 (Mobile)
    ├── URL: mobile-gateway.example.com
    ├── 用途: 随身助手
    └── Agent: 通用助理
```

**用户期望：**
1. 在小程序中可以查看和连接多个节点
2. 可以在不同节点间切换
3. 每个节点的状态独立
4. 支持同时连接多个节点（并发）
5. 节点的消息可以聚合显示（可选）

### 4.2 数据模型设计

```typescript
// types/gateway-node.ts

/**
 * Gateway 节点配置
 */
export interface GatewayNode {
  id: string;                    // 节点唯一 ID
  name: string;                  // 节点名称 (如"家里", "公司")
  url: string;                   // Gateway URL
  icon?: string;                 // 节点图标
  color?: string;                // 节点主题色

  // 连接配置
  token?: string;                // 认证 Token
  password?: string;             // 密码（本地加密存储）

  // 状态
  status: 'disconnected' | 'connecting' | 'connected' | 'error';
  lastConnected?: Date;          // 最后连接时间

  // 节点信息
  info?: {
    version: string;             // Gateway 版本
    hostname: string;            // 主机名
    platform: string;            // 平台 (darwin, linux, etc.)
    agents: AgentSummary[];      // 节点上的 Agent
    channels: ChannelSummary[];  // 节点的消息通道
  };

  // 优先级
  priority: number;              // 连接优先级 (0-100)
  autoConnect: boolean;          // 是否自动连接

  // 元数据
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 节点上的 Agent 摘要
 */
export interface AgentSummary {
  id: string;
  name: string;
  description?: string;
  avatar?: string;
  capabilities: string[];        // Agent 能力
}

/**
 * 通道摘要
 */
export interface ChannelSummary {
  id: string;
  type: 'whatsapp' | 'telegram' | 'slack' | 'discord';
  name: string;
  status: 'active' | 'inactive';
  unreadCount: number;
}
```

### 4.3 状态管理设计

```typescript
// src/shared/store/gateway-nodes.store.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface GatewayNodesState {
  // 节点列表
  nodes: GatewayNode[];

  // 当前活动节点
  activeNodeId: string | null;

  // 连接池（支持多节点并发连接）
  connections: Map<string, WebSocketClient>;

  // Actions
  addNode: (node: Omit<GatewayNode, 'id' | 'createdAt' | 'updatedAt'>) => void;
  removeNode: (nodeId: string) => void;
  updateNode: (nodeId: string, updates: Partial<GatewayNode>) => void;

  setActiveNode: (nodeId: string) => void;
  getActiveNode: () => GatewayNode | undefined;

  connectNode: (nodeId: string) => Promise<void>;
  disconnectNode: (nodeId: string) => void;
  connectAllNodes: () => Promise<void>;

  getNodeConnection: (nodeId: string) => WebSocketClient | undefined;
}

export const useGatewayNodesStore = create<GatewayNodesState>()(
  persist(
    (set, get) => ({
      nodes: [],
      activeNodeId: null,
      connections: new Map(),

      addNode: (nodeData) => {
        const newNode: GatewayNode = {
          ...nodeData,
          id: crypto.randomUUID(),
          status: 'disconnected',
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        set((state) => ({
          nodes: [...state.nodes, newNode],
        }));
      },

      removeNode: (nodeId) => {
        // 先断开连接
        get().disconnectNode(nodeId);

        set((state) => ({
          nodes: state.nodes.filter((n) => n.id !== nodeId),
          activeNodeId:
            state.activeNodeId === nodeId ? null : state.activeNodeId,
        }));
      },

      updateNode: (nodeId, updates) => {
        set((state) => ({
          nodes: state.nodes.map((n) =>
            n.id === nodeId ? { ...n, ...updates, updatedAt: new Date() } : n,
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

      connectNode: async (nodeId) => {
        const node = get().nodes.find((n) => n.id === nodeId);
        if (!node) return;

        // 更新状态为连接中
        get().updateNode(nodeId, { status: 'connecting' });

        try {
          // 创建 WebSocket 连接
          const ws = new WebSocketClient(node.url);
          ws.connect(node.token, node.password);

          // 监听连接事件
          ws.on('connected', async () => {
            // 获取节点信息
            const info = await ws.request('agent.identity.get');
            const channels = await ws.request('channels.status');

            get().updateNode(nodeId, {
              status: 'connected',
              lastConnected: new Date(),
              info: {
                version: info.version,
                hostname: info.hostname,
                platform: info.platform,
                agents: info.agents || [],
                channels: channels || [],
              },
            });
          });

          ws.on('disconnected', () => {
            get().updateNode(nodeId, { status: 'disconnected' });
          });

          ws.on('error', () => {
            get().updateNode(nodeId, { status: 'error' });
          });

          // 保存连接
          set((state) => {
            const newConnections = new Map(state.connections);
            newConnections.set(nodeId, ws);
            return { connections: newConnections };
          });
        } catch (error) {
          get().updateNode(nodeId, { status: 'error' });
        }
      },

      disconnectNode: (nodeId) => {
        const ws = get().connections.get(nodeId);
        if (ws) {
          ws.disconnect();
          set((state) => {
            const newConnections = new Map(state.connections);
            newConnections.delete(nodeId);
            return { connections: newConnections };
          });
        }
        get().updateNode(nodeId, { status: 'disconnected' });
      },

      connectAllNodes: async () => {
        const { nodes } = get();
        const autoConnectNodes = nodes.filter((n) => n.autoConnect);

        // 按优先级排序
        autoConnectNodes.sort((a, b) => b.priority - a.priority);

        // 并发连接（限制并发数）
        const CONCURRENT_LIMIT = 3;
        for (let i = 0; i < autoConnectNodes.length; i += CONCURRENT_LIMIT) {
          const batch = autoConnectNodes.slice(i, i + CONCURRENT_LIMIT);
          await Promise.all(batch.map((node) => get().connectNode(node.id)));
        }
      },

      getNodeConnection: (nodeId) => {
        return get().connections.get(nodeId);
      },
    }),
    {
      name: 'gateway-nodes-storage',
      partialize: (state) => ({
        nodes: state.nodes,
        activeNodeId: state.activeNodeId,
        // 不持久化 connections
      }),
    },
  ),
);
```

### 4.4 多节点 UI 设计

```typescript
// src/packages/channels/pages/nodes/index.tsx
import React from 'react';
import { View, Text, Button, ScrollView } from '@tarojs/components';
import { useGatewayNodesStore } from '@/shared/store/gateway-nodes.store';
import Taro from '@tarojs/taro';

export default function GatewayNodesPage() {
  const {
    nodes,
    activeNodeId,
    setActiveNode,
    connectNode,
    disconnectNode,
  } = useGatewayNodesStore();

  const activeNode = nodes.find((n) => n.id === activeNodeId);

  const handleToggleConnection = async (nodeId: string) => {
    const node = nodes.find((n) => n.id === nodeId);
    if (!node) return;

    if (node.status === 'connected') {
      disconnectNode(nodeId);
    } else {
      await connectNode(nodeId);
    }
  };

  const handleAddNode = () => {
    Taro.navigateTo({
      url: '/packages/channels/pages/add-node/index',
    });
  };

  return (
    <View className="nodes-page">
      {/* 头部 */}
      <View className="header">
        <Text className="title">我的节点</Text>
        <Button
          className="add-btn"
          onClick={handleAddNode}
        >
          + 添加节点
        </Button>
      </View>

      {/* 节点列表 */}
      <ScrollView className="nodes-list">
        {nodes.map((node) => (
          <View
            key={node.id}
            className={`node-card ${activeNodeId === node.id ? 'active' : ''}`}
            onClick={() => setActiveNode(node.id)}
          >
            {/* 节点图标和名称 */}
            <View className="node-header">
              <View
                className="node-icon"
                style={{ backgroundColor: node.color || '#007AFF' }}
              >
                <Text>{node.icon || '🏠'}</Text>
              </View>
              <View className="node-info">
                <Text className="node-name">{node.name}</Text>
                <Text className="node-url">{node.url}</Text>
              </View>
              <View
                className={`node-status status-${node.status}`}
              >
                <Text>
                  {
                    node.status === 'connected' ? '已连接' :
                    node.status === 'connecting' ? '连接中' :
                    node.status === 'error' ? '错误' : '未连接'
                  }
                </Text>
              </View>
            </View>

            {/* 节点信息 */}
            {node.status === 'connected' && node.info && (
              <View className="node-details">
                <Text className="detail-item">
                  版本: {node.info.version}
                </Text>
                <Text className="detail-item">
                  Agents: {node.info.agents.length}
                </Text>
                <Text className="detail-item">
                  通道: {node.info.channels.length}
                </Text>
              </View>
            )}

            {/* 操作按钮 */}
            <View className="node-actions">
              <Button
                className="action-btn"
                onClick={() => handleToggleConnection(node.id)}
              >
                {node.status === 'connected' ? '断开' : '连接'}
              </Button>
              <Button
                className="action-btn"
                onClick={() => Taro.navigateTo({
                  url: `/packages/channels/pages/node-settings/index?nodeId=${node.id}`,
                })}
              >
                设置
              </Button>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* 底部提示 */}
      <View className="footer-tip">
        <Text>
          {activeNode
            ? `当前活动节点: ${activeNode.name}`
            : '请选择一个节点开始使用'
          }
        </Text>
      </View>
    </View>
  );
}
```

### 4.5 添加节点页面

```typescript
// src/packages/channels/pages/add-node/index.tsx
import React, { useState } from 'react';
import { View, Text, Input, Button, Form } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useGatewayNodesStore } from '@/shared/store/gateway-nodes.store';

export default function AddNodePage() {
  const { addNode } = useGatewayNodesStore();
  const [formData, setFormData] = useState({
    name: '',
    url: '',
    token: '',
    password: '',
    icon: '🏠',
    color: '#007AFF',
    autoConnect: true,
    priority: 50,
  });

  const handleSubmit = async () => {
    // 验证表单
    if (!formData.name || !formData.url) {
      Taro.showToast({
        title: '请填写完整信息',
        icon: 'none',
      });
      return;
    }

    // 添加节点
    addNode(formData);

    // 返回列表
    Taro.navigateBack();

    Taro.showToast({
      title: '添加成功',
      icon: 'success',
    });
  };

  const handleTestConnection = async () => {
    if (!formData.url) {
      Taro.showToast({
        title: '请先输入节点地址',
        icon: 'none',
      });
      return;
    }

    Taro.showLoading({ title: '测试连接...' });

    try {
      const response = await fetch(`${formData.url}/health`);
      if (response.ok) {
        Taro.showToast({
          title: '连接成功',
          icon: 'success',
        });
      } else {
        throw new Error('Connection failed');
      }
    } catch (error) {
      Taro.showToast({
        title: '连接失败',
        icon: 'error',
      });
    } finally {
      Taro.hideLoading();
    }
  };

  return (
    <View className="add-node-page">
      <Form onSubmit={handleSubmit}>
        {/* 节点名称 */}
        <View className="form-item">
          <Text className="label">节点名称</Text>
          <Input
            className="input"
            placeholder="如：家里、公司"
            value={formData.name}
            onInput={(e) => setFormData({ ...formData, name: e.detail.value })}
          />
        </View>

        {/* 节点地址 */}
        <View className="form-item">
          <Text className="label">节点地址</Text>
          <Input
            className="input"
            placeholder="wss://gateway.example.com"
            value={formData.url}
            onInput={(e) => setFormData({ ...formData, url: e.detail.value })}
          />
          <Button
            className="test-btn"
            onClick={handleTestConnection}
          >
            测试连接
          </Button>
        </View>

        {/* Token */}
        <View className="form-item">
          <Text className="label">认证 Token (可选)</Text>
          <Input
            className="input"
            password
            placeholder="输入认证 Token"
            value={formData.token}
            onInput={(e) => setFormData({ ...formData, token: e.detail.value })}
          />
        </View>

        {/* 密码 */}
        <View className="form-item">
          <Text className="label">密码 (可选)</Text>
          <Input
            className="input"
            password
            placeholder="输入连接密码"
            value={formData.password}
            onInput={(e) => setFormData({ ...formData, password: e.detail.value })}
          />
        </View>

        {/* 图标选择 */}
        <View className="form-item">
          <Text className="label">节点图标</Text>
          <View className="icon-selector">
            {['🏠', '🏢', '💼', '🎮', '🚗', '📱'].map((icon) => (
              <View
                key={icon}
                className={`icon-option ${formData.icon === icon ? 'active' : ''}`}
                onClick={() => setFormData({ ...formData, icon })}
              >
                <Text>{icon}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* 颜色选择 */}
        <View className="form-item">
          <Text className="label">主题颜色</Text>
          <View className="color-selector">
            {['#007AFF', '#34C759', '#FF9500', '#FF3B30', '#AF52DE'].map((color) => (
              <View
                key={color}
                className={`color-option ${formData.color === color ? 'active' : ''}`}
                style={{ backgroundColor: color }}
                onClick={() => setFormData({ ...formData, color })}
              />
            ))}
          </View>
        </View>

        {/* 自动连接 */}
        <View className="form-item">
          <View className="switch-row">
            <Text className="label">自动连接</Text>
            <Switch
              checked={formData.autoConnect}
              onChange={(e) => setFormData({ ...formData, autoConnect: e.detail.value })}
            />
          </View>
          <Text className="hint">启动时自动连接此节点</Text>
        </View>

        {/* 优先级 */}
        <View className="form-item">
          <Text className="label">连接优先级</Text>
          <Slider
            value={formData.priority}
            min={0}
            max={100}
            showValue
            onChange={(e) => setFormData({ ...formData, priority: e.detail.value })}
          />
          <Text className="hint">数值越高，连接优先级越高</Text>
        </View>

        {/* 提交按钮 */}
        <Button
          className="submit-btn"
          formType="submit"
        >
          添加节点
        </Button>
      </Form>
    </View>
  );
}
```

### 4.6 多节点消息聚合

```typescript
// src/packages/channels/pages/aggregate/index.tsx
import React, { useMemo } from 'react';
import { View, Text, ScrollView } from '@tarojs/components';
import { useGatewayNodesStore } from '@/shared/store/gateway-nodes.store';

export default function AggregateMessagesPage() {
  const { nodes, getNodeConnection } = useGatewayNodesStore();

  // 聚合所有已连接节点的消息
  const aggregatedMessages = useMemo(() => {
    const messages: Array<{
      id: string;
      nodeId: string;
      nodeName: string;
      channel: string;
      content: string;
      timestamp: Date;
    }> = [];

    nodes.forEach((node) => {
      if (node.status !== 'connected') return;

      // 从节点的连接中获取消息
      // 这里需要根据实际的 WebSocket 消息格式来调整
      const ws = getNodeConnection(node.id);
      if (ws) {
        // 假设我们有一个 getMessageCache 方法
        const nodeMessages = ws.getMessageCache() || [];
        messages.push(
          ...nodeMessages.map((msg) => ({
            ...msg,
            nodeId: node.id,
            nodeName: node.name,
          })),
        );
      }
    });

    // 按时间排序
    return messages.sort((a, b) =>
      a.timestamp.getTime() - b.timestamp.getTime(),
    );
  }, [nodes, getNodeConnection]);

  return (
    <View className="aggregate-page">
      <View className="header">
        <Text className="title">所有消息</Text>
        <Text className="subtitle">
          来自 {nodes.filter(n => n.status === 'connected').length} 个节点
        </Text>
      </View>

      <ScrollView className="messages">
        {aggregatedMessages.map((msg) => (
          <View key={`${msg.nodeId}-${msg.id}`} className="message">
            <View className="message-header">
              <Text className="node-name">{msg.nodeName}</Text>
              <Text className="channel">{msg.channel}</Text>
              <Text className="timestamp">
                {formatTimestamp(msg.timestamp)}
              </Text>
            </View>
            <Text className="content">{msg.content}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
```

### 4.7 后端支持（可选）

如果需要后端支持多节点管理，可以添加以下接口：

```typescript
// muniu 后端添加 OpenClaw 节点管理
// src/app/api/user/openclaw-nodes/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';

// GET - 获取用户的所有节点
export async function GET(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers });

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const nodes = await db.query.openclawNodes.findMany({
    where: eq(openclawNodes.userId, session.user.id),
  });

  return NextResponse.json({ nodes });
}

// POST - 添加新节点
export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers });

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const node = await db.insert(openclawNodes).values({
    userId: session.user.id,
    name: body.name,
    url: body.url,
    token: body.token, // 加密存储
    icon: body.icon,
    color: body.color,
    autoConnect: body.autoConnect,
    priority: body.priority,
  }).returning();

  return NextResponse.json({ node });
}
```

---

## 五、最终建议

### 5.1 方案选择

基于以上分析，**推荐方案三（插件架构）**，理由如下：

1. **更高的代码复用率** (70-80% vs 60-70%)
2. **更低的开发成本** (18 周 vs 20 周)
3. **更低的维护成本** (模块独立)
4. **更清晰的架构边界**

### 5.2 多节点支持

无论选择哪个方案，都需要：

1. **节点管理模块**
   - 节点列表页面
   - 添加/编辑/删除节点
   - 节点连接状态管理

2. **连接池**
   - 支持多节点并发连接
   - 连接状态同步
   - 自动重连机制

3. **UI 适配**
   - 节点切换器
   - 消息来源标识
   - 可选的消息聚合视图

### 5.3 实施路线图

**Phase 1: 基础 + Muniu (8 周)**
- 共享 SDK
- Muniu 主应用（聊天、Agent、工作流）

**Phase 2: 插件系统 (3 周)**
- Plugin Manager
- 事件总线
- 插件生命周期

**Phase 3: OpenClaw 插件 (5 周)**
- 节点管理
- 通道页面
- WebSocket 集成

**Phase 4: 多节点支持 (2 周)**
- 连接池
- 节点切换
- 消息聚合

**Phase 5: 测试与优化 (2 周)**
- 功能测试
- 性能优化
- 上线

**总计：20 周（约 5 个月）**

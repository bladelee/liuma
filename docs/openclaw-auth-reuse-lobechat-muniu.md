# OpenClaw 认证系统复用方案（基于 LobeChat + Muniu）

## 一、认证系统复用策略

### 1.1 可直接复用的代码

从 LobeChat 复用以下核心代码（几乎零修改）：

#### 1. Better Auth 核心配置

```typescript
// 从 LobeChat 复制
src/libs/better-auth/define-config.ts       # Better Auth 配置
src/libs/better-auth/auth-client.ts       # 认证客户端 API
src/libs/better-auth/sso/providers/     # OAuth 提供商
  ├── wechat.ts                           # 微信登录 ⭐
  ├── google.ts
  ├── github.ts
  └── ...
```

#### 2. 用户状态管理

```typescript
// 从 LobeChat 复制并适配
src/store/user/slices/auth/action.ts       # 认证状态管理
src/store/user/selectors.ts               # 用户选择器
```

#### 3. 认证中间件

```typescript
// 从 LobeChat 复用
src/libs/trpc/middleware/userAuth.ts       # tRPC 认证中间件
// 适配为 REST API 中间件
src/middleware/auth.ts                    # Express/Hono 中间件
```

#### 4. 微信登录提供商

```typescript
// 完全复用
src/libs/better-auth/sso/providers/wechat.ts
```

### 1.2 需要适配的代码

#### 1. UI 组件（适配 Tailwind CSS）

```typescript
// 从 LobeChat 复用并适配样式
src/features/User/UserInfo.tsx            # 用户信息组件
src/features/User/UserPanel.tsx           # 用户面板
// 将 antd-style 改为 Tailwind CSS
```

#### 2. 认证 Hook（适配移动端）

```typescript
// 从 LobeChat 复用并适配
src/hooks/useSession.ts                   # Session Hook
src/hooks/useUser.ts                      # User Hook
```

---

## 二、数据模型重新设计（修正术语）

### 2.1 术语定义

```
用户 (User)
  └── 主机 (Host) ⭐ 之前叫 Node
       └── 设备 (Node) ⭐ 硬件设备
```

**说明：**
- **User**: 使用 OpenClaw 的用户
- **Host**: OpenClaw Gateway 实例（如家里的服务器、公司的服务器）
- **Node**: 连接到 Host 的硬件设备（如传感器、执行器）

### 2.2 数据库表结构

#### 用户表（直接复用 LobeChat）

```sql
-- LobeChat 已有表，无需修改
users:
  - id (UUID)
  - email (VARCHAR, UNIQUE)
  - name (VARCHAR)
  - avatar_url (TEXT)
  - email_verified (BOOLEAN)
  - created_at (TIMESTAMP)
  - updated_at (TIMESTAMP)
```

#### 主机表（Hosts）⭐ 修改

```sql
CREATE TABLE hosts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  -- 主机信息
  name VARCHAR(100) NOT NULL,          -- 主机名称（如"家里"、"公司"）
  description TEXT,
  icon VARCHAR(50) DEFAULT '🏠',
  color VARCHAR(20) DEFAULT '#007AFF',

  -- 连接信息
  gateway_url TEXT NOT NULL,           -- Gateway URL
  token_encrypted TEXT,                -- 加密的 Token
  password_encrypted TEXT,             -- 加密的密码

  -- 主机元数据（从 Gateway 同步）
  gateway_version VARCHAR(50),          -- Gateway 版本
  hostname VARCHAR(255),               -- 主机名
  platform VARCHAR(50),                 -- 平台 (darwin, linux, etc.)
  capabilities JSONB,                  -- 能力列表

  -- 状态
  status VARCHAR(20) DEFAULT 'disconnected',  -- disconnected, connecting, connected, error
  last_connected_at TIMESTAMP,
  last_seen_at TIMESTAMP,

  -- 统计
  node_count INTEGER DEFAULT 0,         # ⭐ 连接的设备数量
  connection_count INTEGER DEFAULT 0,

  -- 优先级
  priority INTEGER DEFAULT 50,
  auto_connect BOOLEAN DEFAULT FALSE,

  -- 时间戳
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),

  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  INDEX idx_auto_connect (auto_connect),

  CONSTRAINT fk_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

#### 设备表（Nodes）⭐ 新增

```sql
CREATE TABLE nodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id UUID NOT NULL REFERENCES hosts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  -- 设备信息
  name VARCHAR(100) NOT NULL,
  type VARCHAR(50),                    -- 设备类型（sensor, actuator, camera, etc.）
  model VARCHAR(100),                  -- 设备型号
  manufacturer VARCHAR(100),            -- 制造商

  -- 设备元数据
  properties JSONB,                    # 设备属性（温度、位置、状态等）
  capabilities JSONB,                 # 设备能力列表

  -- 状态
  status VARCHAR(20) DEFAULT 'offline',  -- online, offline, error
  battery_level INTEGER,               # 电池电量（百分比）
  last_seen_at TIMESTAMP,

  -- 分组
  group_name VARCHAR(100),             # 设备分组

  -- 时间戳
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),

  INDEX idx_host_id (host_id),
  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  INDEX idx_type (type),
  INDEX idx_group (group_name),

  CONSTRAINT fk_host FOREIGN KEY (host_id) REFERENCES hosts(id) ON DELETE CASCADE,
  CONSTRAINT fk_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

#### 主机-设备关联表（可选）

```sql
CREATE TABLE host_node_relations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id UUID NOT NULL REFERENCES hosts(id) ON DELETE CASCADE,
  node_id UUID NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,

  -- 关联配置
  is_active BOOLEAN DEFAULT TRUE,
  config JSONB,                       # 关联配置

  created_at TIMESTAMP DEFAULT NOW(),

  UNIQUE (host_id, node_id),
  INDEX idx_host_id (host_id),
  INDEX idx_node_id (node_id)
);
```

### 2.3 TypeScript 类型定义

```typescript
// packages/mobile-shared-core/src/types/user.ts

/**
 * 用户（直接复用 LobeChat）
 */
export interface User {
  id: string;
  email: string;
  name?: string;
  avatarUrl?: string;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

```typescript
// packages/mobile-shared-core/src/types/host.ts

/**
 * Gateway 主机 ⭐
 */
export interface GatewayHost {
  id: string;
  userId: string;                  // 关联到用户

  // 主机信息
  name: string;                    // 如："家里"、"公司"
  description?: string;
  icon?: string;
  color?: string;

  // 连接配置
  gatewayUrl: string;              // Gateway URL
  token?: string;                  // 客户端使用（不存储到云端）
  password?: string;               // 客户端使用（不存储到云端）

  // 主机元数据
  gatewayVersion?: string;
  hostname?: string;
  platform?: string;
  capabilities?: string[];        // 能力列表（如：agent, channel, canvas, nodes）

  // 状态
  status: HostStatus;
  lastConnectedAt?: Date;
  lastSeenAt?: Date;

  // 设备统计
  nodeCount: number;               # ⭐ 连接的设备数量
  connectionCount: number;

  // 优先级
  priority: number;
  autoConnect: boolean;

  // 时间戳
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 主机状态
 */
export type HostStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'error';

/**
 * 创建主机请求
 */
export interface CreateHostRequest {
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  gatewayUrl: string;
  token?: string;
  password?: string;
  priority?: number;
  autoConnect?: boolean;
}

/**
 * 更新主机请求
 */
export interface UpdateHostRequest {
  name?: string;
  description?: string;
  icon?: string;
  color?: string;
  priority?: number;
  autoConnect?: boolean;
}
```

```typescript
// packages/mobile-shared-core/src/types/node.ts

/**
 * 硬件设备 ⭐
 */
export interface HardwareNode {
  id: string;
  hostId: string;                  # 所属主机
  userId: string;                  # 所属用户

  // 设备信息
  name: string;                    # 如："客厅温度传感器"、"门口摄像头"
  type: NodeType;                  # 设备类型
  model?: string;                  # 型号
  manufacturer?: string;           # 制造商

  // 设备元数据
  properties: Record<string, any>;  # 动态属性（温度、湿度、开关状态等）
  capabilities: string[];          # 能力列表（如：read_temperature, switch_on）

  // 状态
  status: NodeStatus;
  batteryLevel?: number;           # 电池电量（0-100）
  lastSeenAt?: Date;

  // 分组
  groupName?: string;              # 设备分组（如："客厅传感器"、"安防设备"）

  // 时间戳
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 设备类型
 */
export type NodeType =
  | 'sensor'                       # 传感器（温度、湿度等）
  | 'actuator'                     # 执行器（开关、电机等）
  | 'camera'                       # 摄像头
  | 'speaker'                      # 音箱
  | 'display'                      # 显示屏
  | 'controller'                  # 控制器
  | 'other';                       # 其他

/**
 * 设备状态
 */
export type NodeStatus =
  | 'online'                       # 在线
  | 'offline'                      # 离线
  | 'error'                        # 错误

/**
 * 设备属性示例
 */
export interface SensorNodeProperties {
  temperature?: number;            # 温度
  humidity?: number;               # 湿度
  location?: string;               # 位置
}

export interface ActuatorNodeProperties {
  power?: boolean;                # 电源状态
  level?: number;                  # 级别（如亮度 0-100）
}

export interface CameraNodeProperties {
  recording?: boolean;             # 是否在录制
  resolution?: string;             # 分辨率
}
```

---

## 三、API 设计（修正术语）

### 3.1 认证 API（直接复用 LobeChat）

```typescript
// 完全复用 LobeChat 的 Better Auth API
POST /api/auth/sign-in              # 登录
POST /api/auth/sign-out             # 登出
POST /api/auth/sign-up              # 注册
GET  /api/auth/session              # 获取会话
POST /api/auth/link-account          # 关联社交账号
```

### 3.2 主机管理 API ⭐ 修改

```typescript
// GET /api/hosts
interface GetHostsAPI {
  response: {
    hosts: GatewayHost[];
  };
}

// POST /api/hosts
interface CreateHostAPI {
  request: CreateHostRequest;
  response: {
    host: GatewayHost;
  };
}

// GET /api/hosts/:hostId
interface GetHostAPI {
  params: { hostId: string };
  response: {
    host: GatewayHost;
  };
}

// PUT /api/hosts/:hostId
interface UpdateHostAPI {
  params: { hostId: string };
  request: UpdateHostRequest;
  response: {
    host: GatewayHost;
  };
}

// DELETE /api/hosts/:hostId
interface DeleteHostAPI {
  params: { hostId: string };
  response: { message: string };
}

// POST /api/hosts/:hostId/connect
interface ConnectHostAPI {
  params: { hostId: string };
  response: { message: string };
}

// POST /api/hosts/:hostId/disconnect
interface DisconnectHostAPI {
  params: { hostId: string };
  response: { message: string };
}

// POST /api/hosts/:hostId/sync
interface SyncHostAPI {
  params: { hostId: string };
  response: {
    host: GatewayHost;
    nodes: HardwareNode[];      # ⭐ 同时返回设备列表
  };
}

// GET /api/hosts/:hostId/nodes
interface GetHostNodesAPI {
  params: { hostId: string };
  query?: {
    type?: NodeType;
    group?: string;
    status?: NodeStatus;
  };
  response: {
    nodes: HardwareNode[];
  };
}
```

### 3.3 设备管理 API ⭐ 新增

```typescript
// GET /api/nodes
interface GetNodesAPI {
  query?: {
    hostId?: string;              # 筛选主机
    type?: NodeType;              # 筛选类型
    group?: string;               # 筛选分组
    status?: NodeStatus;           # 筛选状态
  };
  response: {
    nodes: HardwareNode[];
  };
}

// GET /api/nodes/:nodeId
interface GetNodeAPI {
  params: { nodeId: string };
  response: {
    node: HardwareNode;
  };
}

// PUT /api/nodes/:nodeId
interface UpdateNodeAPI {
  params: { nodeId: string };
  request: {
    name?: string;
    groupName?: string;
  };
  response: {
    node: HardwareNode;
  };
}

// POST /api/nodes/:nodeId/invoke
interface InvokeNodeAPI {
  params: { nodeId: string };
  request: {
    method: string;               # 如：switch_on, read_temperature
    params?: any;
  };
  response: any;
}

// WebSocket /ws/hosts/:hostId/nodes/:nodeId
interface NodeWebSocketAPI {
  # 实时设备状态更新
}
```

---

## 四、代码复用详细方案

### 4.1 从 LobeChat 复用认证代码

#### Step 1: 复制 Better Auth 配置

```bash
# 在 openclaw 代码库
mkdir -p src/libs/better-auth

# 复制 Better Auth 核心文件
cp ../lobehub/src/libs/better-auth/define-config.ts \
   src/libs/better-auth/

cp ../lobehub/src/libs/better-auth/auth-client.ts \
   src/libs/better-auth/
```

#### Step 2: 复制 OAuth 提供商

```bash
mkdir -p src/libs/better-auth/sso/providers

# 复制微信登录提供商
cp ../lobehub/src/libs/better-auth/sso/providers/wechat.ts \
   src/libs/better-auth/sso/providers/

# 复制其他需要的提供商
cp ../lobehub/src/libs/better-auth/sso/providers/google.ts \
   src/libs/better-auth/sso/providers/

cp ../lobehub/src/libs/better-auth/sso/providers/github.ts \
   src/libs/better-auth/sso/providers/
```

#### Step 3: 复制用户状态管理

```bash
# 创建 store
mkdir -p src/store/user/slices

# 复制认证状态管理
cp ../lobehub/src/store/user/slices/auth/action.ts \
   src/store/user/slices/auth/

cp ../lobehub/src/store/user/selectors.ts \
   src/store/user/
```

#### Step 4: 复制 UI 组件并适配样式

```typescript
// src/components/user/UserInfo.tsx
// 从 LobeChat 复制并适配 Tailwind CSS

import { useUser } from '@/store/user';

export function UserInfo() {
  const { user } = useUser();

  if (!user) return null;

  return (
    <div className="flex items-center gap-2">
      {/* Avatar */}
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600" />

      {/* Name */}
      <span className="font-medium text-sm">{user.name || user.email}</span>

      {/* Email Verified Badge */}
      {user.emailVerified && (
        <span className="text-green-500">✓</span>
      )}
    </div>
  );
}
```

### 4.2 需要修改和增强的部分

#### 1. 认证中间件（适配 Hono/Express）

```typescript
// src/middleware/auth.ts
import { verifyToken } from '@/libs/better-auth';

export async function authMiddleware(
  c: Context,
  next: Next,
) {
  try {
    // 1. 获取 Token
    const authHeader = c.req.header('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const token = authHeader.substring(7);

    // 2. 验证 Token（复用 LobeChat 逻辑）
    const session = await verifyToken(token);
    if (!session) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    // 3. 附加用户信息到上下文
    c.set('user', session.user);
    c.set('session', session);

    await next();
  } catch (error) {
    return c.json({ error: 'Unauthorized' }, 401);
  }
}
```

#### 2. 主机管理器（适配新的数据模型）

```typescript
// packages/mobile-shared-core/src/gateway/GatewayHostManager.ts

export class GatewayHostManager {
  private hosts: Map<string, GatewayHost> = new Map();
  private connections: Map<string, WebSocketClient> = new Map();
  private activeHostId: string | null = null;

  /**
   * 从服务器加载主机列表
   */
  async loadHosts(): Promise<void> {
    if (!this.authService.isAuthenticated()) {
      throw new Error('Not authenticated');
    }

    const hosts = await this.hostService.getHosts();

    // 清空本地缓存
    this.hosts.clear();

    // 加载主机
    hosts.forEach((host) => {
      this.hosts.set(host.id, {
        ...host,
        token: undefined,     # 客户端保存
        password: undefined,  # 客户端保存
      });
    });
  }

  /**
   * 连接主机
   */
  async connectHost(hostId: string): Promise<void> {
    const host = this.hosts.get(hostId);
    if (!host) throw new Error('Host not found');

    host.status = 'connecting';
    this.emit('host:status-change', host);

    try {
      // 创建 WebSocket 连接
      const ws = new WebSocketClient(host.gatewayUrl);
      await ws.connect(host.token, host.password);

      ws.on('connected', async () => {
        host.status = 'connected';
        host.lastConnectedAt = new Date();

        // 同步主机信息和设备列表 ⭐
        const updated = await this.hostService.syncHost(hostId);
        Object.assign(host, updated);

        this.emit('host:connected', host);
      });

      ws.on('nodes', (data) => {
        // 接收设备状态更新 ⭐
        this.emit('node:update', data);
      });

      this.connections.set(hostId, ws);
    } catch (error) {
      host.status = 'error';
      this.emit('host:error', { host, error });
      throw error;
    }
  }

  /**
   * 获取主机的设备列表 ⭐ 新增
   */
  async getHostNodes(hostId: string): Promise<HardwareNode[]> {
    const connection = this.connections.get(hostId);
    if (!connection) {
      throw new Error('Host not connected');
    }

    // 从 Gateway 获取设备列表
    const nodes = await connection.request('nodes.list');
    return nodes;
  }

  /**
   * 调用设备方法 ⭐ 新增
   */
  async invokeNodeMethod(
    hostId: string,
    nodeId: string,
    method: string,
    params?: any,
  ): Promise<any> {
    const connection = this.connections.get(hostId);
    if (!connection) {
      throw new Error('Host not connected');
    }

    // 调用设备方法
    const result = await connection.request('node.invoke', {
      nodeId,
      method,
      params,
    });

    return result;
  }
}
```

#### 3. 状态管理适配

```typescript
// packages/mobile-shared-h5/src/stores/index.ts

export const useAppStore = create((set, get) => ({
  // 认证状态（复用 LobeChat）
  isAuthenticated: false,
  user: null,

  // 主机状态（修改名称）
  activeHostId: null,
  hosts: [],

  // 设备状态（新增）⭐
  nodes: [],
  activeNodeId: null,

  // Actions
  setUser: (user) => set({ user, isAuthenticated: !!user }),

  // 主机操作
  setActiveHost: (hostId) => set({ activeHostId: hostId }),

  // 设备操作 ⭐
  setActiveNode: (nodeId) => set({ activeNodeId: nodeId }),
  updateNode: (node) => set((state) => ({
    nodes: state.nodes.map(n => n.id === node.id ? node : n),
  })),
}));
```

---

## 五、页面和路由

### 5.1 页面结构（修正术语）

```
应用4（OpenClaw H5）:
├── /login                   # 登录页
├── /register                # 注册页
├── /hosts                   # ⭐ 主机列表（之前叫 nodes）
│   ├── [id]/edit           # 编辑主机
│   └── add                 # 添加主机
├── /hosts/[id]/nodes        # ⭐ 主机的设备列表
├── /hosts/[id]/chat         # 聊天页面
├── /agents                 # Agent 页面
└── /settings               # 设置

应用5（OpenClaw 小程序）:
├── /pages/login/            # 登录页
├── /pages/hosts/            # ⭐ 主机列表
├── /packages/hosts/         # 主机管理分包
│   ├── pages/list/
│   ├── pages/add/
│   ├── pages/detail/
│   └── pages/nodes/         # ⭐ 设备列表
├── /packages/nodes/          # ⭐ 设备管理分包
│   ├── pages/list/
│   └── pages/detail/
```

### 5.2 主机列表页面

```typescript
// apps/mobile-h5/src/app/[variants]/(mobile)/hosts/page.tsx
'use client';

import { useGatewayHostManager } from '@openclaw/mobile-shared/sdk';
import { HostCard } from '@openclaw/mobile-shared/ui-components';

export default function HostsPage() {
  const { hosts, activeHostId } = useGatewayHostManager();

  return (
    <div className="hosts-page">
      <header>
        <h1>我的主机</h1>
        <button href="/hosts/add">+ 添加主机</button>
      </header>

      <div className="hosts-list">
        {hosts.map((host) => (
          <HostCard
            key={host.id}
            host={host}
            isActive={activeHostId === host.id}
            onConnect={() => connectHost(host.id)}
            onDisconnect={() => disconnectHost(host.id)}
          />
        ))}
      </div>
    </div>
  );
}
```

### 5.3 设备列表页面 ⭐ 新增

```typescript
// apps/mobile-h5/src/app/[variants]/(mobile)/hosts/[id]/nodes/page.tsx
'use client';

import { useGatewayHostManager } from '@openclaw/mobile-shared/sdk';
import { NodeCard } from '@openclaw/mobile-shared/ui-components';

export default function HostNodesPage({ params }) {
  const { hostId } = params;
  const { nodes } = useGatewayHostManager();

  useEffect(() => {
    // 加载主机的设备列表
    loadNodes(hostId);
  }, [hostId]);

  const loadNodes = async (hostId: string) => {
    const manager = useGatewayHostManager.getState();
    const hostNodes = await manager.getHostNodes(hostId);
    // 更新设备列表
  };

  return (
    <div className="nodes-page">
      <header>
        <a href="/hosts">← 返回主机列表</a>
        <h1>设备列表</h1>
      </header>

      <div className="nodes-list">
        {nodes.map((node) => (
          <NodeCard
            key={node.id}
            node={node}
            onInvoke={(method) => invokeNode(node.id, method)}
          />
        ))}
      </div>
    </div>
  );
}
```

---

## 六、UI 组件复用和适配

### 6.1 用户信息组件（复用 LobeChat）

```typescript
// 从 LobeChat 复用并适配
// src/features/User/UserInfo.tsx

import { useUser } from '@/store/user';

export function UserInfo() {
  const { user } = useUser();

  if (!user) {
    return <a href="/api/auth/sign-in">登录</a>;
  }

  return (
    <div className="flex items-center gap-2">
      {/* Avatar */}
      <Avatar src={user.avatarUrl} name={user.name || user.email} />

      {/* Info */}
      <div className="flex flex-col">
        <span className="text-sm font-medium">{user.name || 'User'}</span>
        <span className="text-xs text-muted-foreground">{user.email}</span>
      </div>

      {/* Actions */}
      <button
        onClick={() => signOut()}
        className="text-sm text-red-500"
      >
        登出
      </button>
    </div>
  );
}
```

### 6.2 主机卡片组件（新增）

```typescript
// src/components/host/HostCard.tsx

import { GatewayHost } from '@openclaw/mobile-shared/types';

export function HostCard({ host, isActive, onConnect, onDisconnect }) {
  return (
    <div className={`host-card ${isActive ? 'active' : ''}`}>
      {/* Header */}
      <div className="host-header">
        <span className="host-icon">{host.icon}</span>
        <span className="host-name">{host.name}</span>
        <span className={`host-status status-${host.status}`}>
          {host.status === 'connected' ? '已连接' : '未连接'}
        </span>
      </div>

      {/* Info */}
      <div className="host-info">
        <span className="host-url">{host.gatewayUrl}</span>
        {host.nodeCount > 0 && (
          <span className="node-count">
            {host.nodeCount} 个设备
          </span>
        )}
      </div>

      {/* Actions */}
      <div className="host-actions">
        {host.status === 'connected' ? (
          <button onClick={onDisconnect}>断开</button>
        ) : (
          <button onClick={onConnect}>连接</button>
        )}
        <button>编辑</button>
      </div>
    </div>
  );
}
```

### 6.3 设备卡片组件 ⭐ 新增

```typescript
// src/components/node/NodeCard.tsx

import { HardwareNode } from '@openclaw/mobile-shared/types';

export function NodeCard({ node, onInvoke }) {
  return (
    <div className={`node-card status-${node.status}`}>
      {/* Header */}
      <div className="node-header">
        <span className="node-icon">
          {node.type === 'sensor' && '🌡️'}
          {node.type === 'actuator' && '🔌'}
          {node.type === 'camera' && '📷'}
        </span>
        <span className="node-name">{node.name}</span>
        <span className={`node-status status-${node.status}`}>
          {node.status === 'online' ? '在线' : '离线'}
        </span>
      </div>

      {/* Properties */}
      <div className="node-props">
        {node.type === 'sensor' && node.properties.temperature && (
          <span>温度: {node.properties.temperature}°C</span>
        )}
        {node.type === 'actuator' && node.properties.power !== undefined && (
          <span>状态: {node.properties.power ? '开启' : '关闭'}</span>
        )}
        {node.batteryLevel !== undefined && (
          <span>电量: {node.batteryLevel}%</span>
        )}
      </div>

      {/* Actions */}
      <div className="node-actions">
        {node.type === 'actuator' && (
          <button onClick={() => onInvoke(node.id, 'switch')}>
            {node.properties.power ? '关闭' : '开启'}
          </button>
        )}
        {node.type === 'camera' && (
          <button onClick={() => onInvoke(node.id, 'recording')}>
            查看
          </button>
        )}
      </div>
    </div>
  );
}
```

---

## 七、关键修改和增强总结

### 7.1 直接复用 LobeChat（约 90%）

| 文件/组件 | 复用方式 | 修改量 |
|----------|---------|--------|
| Better Auth 配置 | 直接复制 | 0% |
| OAuth 提供商 | 直接复制 | 0% |
| 认证中间件 | 适配框架 | 10% |
| 用户状态管理 | 直接复制 | 5% |
| useSession Hook | 直接复制 | 0% |
| 用户信息组件 | 适配样式 | 20% |

### 7.2 需要新增/修改的部分（约 30%）

| 组件/功能 | 工作量 | 说明 |
|----------|--------|------|
| **主机管理** ⭐ | | |
| 主机数据模型 | 新增 | Host 表（修改原 Node 表） |
| 主机 API | 新增 | CRUD、连接、同步 |
| 主机管理器 | 修改 | 原 NodeManager 改为 HostManager |
| 主机 UI 组件 | 新增 | HostCard, HostList |
| **设备管理** ⭐ | | |
| 设备数据模型 | 新增 | Node 表（硬件设备） |
| 设备 API | 新增 | CRUD、调用方法 |
| 设备管理器 | 新增 | NodeManager |
| 设备 UI 组件 | 新增 | NodeCard, NodeList |
| **移动端适配** | | |
| 路由变体系统 | 复用 Muniu | 0% |
| PWA 配置 | 复用 LobeChat | 0% |
| 响应式布局 | 适配 | 20% |

### 7.3 开发工作量对比

```
不使用 LobeChat/Muniu 认证:
  - 认证系统设计开发: 2 周
  - OAuth 集成: 1 周
  - 用户管理: 1 周
  - UI 组件: 1 周
  总计: 5 周

使用 LobeChat/Muniu 认证:
  - 代码复制适配: 0.5 周
  - 主机管理开发: 1 周
  - 设备管理开发: 1 周
  - UI 适配: 0.5 周
  总计: 3 周

节省时间: 40% ⭐
```

---

## 八、术语映射表

### 8.1 概念映射

| 原术语 | 新术语 | 说明 |
|--------|--------|------|
| Node | **Host** | Gateway 主机实例 |
| - | **Node** | 硬件设备 |
| 节点列表 | 主机列表 | 用户的 Gateway 列表 |
| 连接节点 | 连接主机 | 连接到 Gateway |
| 节点详情 | 主机详情 | Gateway 的详细信息 |

### 8.2 API 映射

| 原 API | 新 API | 说明 |
|--------|--------|------|
| GET /api/nodes | GET /api/hosts | 获取主机列表 |
| POST /api/nodes | POST /api/hosts | 添加主机 |
| GET /api/nodes/:id | GET /api/hosts/:id | 获取主机详情 |
| - | GET /api/hosts/:id/nodes | ⭐ 获取主机的设备 |
| - | GET /api/nodes | ⭐ 获取所有设备 |
| - | POST /api/nodes/:id/invoke | ⭐ 调用设备方法 |

### 8.3 UI 映射

| 原 UI | 新 UI | 说明 |
|------|------|------|
| 节点列表 | 主机列表 | 用户的 Gateway 列表 |
| 节点卡片 | 主机卡片 | 显示 Gateway 状态 |
| - | 设备列表 | ⭐ 显示硬件设备 |
| - | 设备卡片 | ⭐ 显示设备状态 |
| 添加节点 | 添加主机 | 添加 Gateway |

---

## 九、实施计划

### Phase 1: 认证系统（1 周）

```
Week 1:
  Day 1-2: 复制 LobeChat 认证代码
    ├── Better Auth 配置
    ├── OAuth 提供商
    ├── 用户状态管理
    └── 认证中间件

  Day 3-4: 适配认证系统
    ├── 适配到 Hono/Express
    ├── 配置环境变量
    └── 测试登录/注册

  Day 5: 微信登录集成
    ├── 复用微信登录提供商
    ├── 配置微信 AppID/Secret
    └── 测试微信登录
```

### Phase 2: 主机管理（1 周）

```
Week 2:
  Day 1-2: 数据库设计和迁移
    ├── 创建 hosts 表（修改原 nodes 表）
    ├── 创建 nodes 表（新增）
    └── 配置关联关系

  Day 3-4: 主机 API 开发
    ├── CRUD 接口
    ├── 连接/断开接口
    └── 同步接口

  Day 5: 主机管理器
    ├── GatewayHostManager 开发
    ├── WebSocket 连接管理
    └── 状态同步
```

### Phase 3: 设备管理（1 周）

```
Week 3:
  Day 1-2: 设备 API 开发
    ├── CRUD 接口
    ├── 方法调用接口
    └── WebSocket 实时更新

  Day 3-4: 设备管理器
    ├── 设备状态管理
    ├── 方法调用
    └── 实时更新

  Day 5: UI 组件开发
    ├── 设备列表
    ├── 设备卡片
    └── 设备详情页
```

### Phase 4: 集成测试（1 周）

```
Week 4:
  - 端到端测试
  - 性能优化
  - Bug 修复
  - 上线部署
```

---

## 十、总结

### 10.1 核心优势

| 优势 | 说明 |
|------|------|
| **认证复用** | 直接使用 LobeChat 的 Better Auth，节省 2 周 |
| **术语修正** | Host (主机) 和 Node (设备) 概念更清晰 |
| **架构一致** | 与 LobeChat/Muniu 架构保持一致 |
| **代码复用** | 90% 认证代码可复用，40% 总体时间节省 |

### 10.2 关键文件清单

**从 LobeChat 复用：**
```
libs/better-auth/define-config.ts       # Better Auth 配置
libs/better-auth/auth-client.ts         # 认证客户端
libs/better-auth/sso/providers/wechat.ts # 微信登录
store/user/slices/auth/action.ts         # 认证状态管理
features/User/UserInfo.tsx             # 用户信息组件
```

**OpenClaw 新增/修改：**
```
types/host.ts                           # 主机类型定义
types/node.ts                           # 设备类型定义
gateway/GatewayHostManager.ts          # 主机管理器
services/host.service.ts                # 主机服务
services/node.service.ts                # 设备服务
components/host/HostCard.tsx            # 主机卡片
components/node/NodeCard.tsx            # 设备卡片
```

### 10.3 数据模型

```
User (用户)
  └── Host (主机/Gateway) ⭐ 之前叫 Node
       └── Node (设备) ⭐ 硬件设备
```

### 10.4 API 路由

```
/api/auth/*        (复用 LobeChat)
/api/hosts/*       (新增/修改)
/api/nodes/*       (新增)
```

这个方案既最大化复用了 LobeChat 和 Muniu 的认证代码，又修正了术语，同时为未来的硬件设备管理预留了扩展空间。

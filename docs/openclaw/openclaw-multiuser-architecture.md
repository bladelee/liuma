# OpenClaw 多用户 SaaS 架构设计

## 一、需求分析

### 1.1 核心需求

**从单用户到多用户：**

| 维度 | 单用户（之前） | 多用户 SaaS（现在） |
|------|---------------|---------------------|
| **用户** | 个人使用 | 多用户注册登录 |
| **节点** | 本地管理 | 云端关联到用户 |
| **数据隔离** | 无需隔离 | 用户间完全隔离 |
| **访问控制** | 无需认证 | Token + 权限验证 |
| **使用场景** | 个人工具 | 多设备、多团队 |

### 1.2 用户场景

```
用户 A (Alice)
├── 家里节点 (Home)
│   ├── Gateway URL: home.alice.com
│   └── 节点信息存储在云端
├── 公司节点 (Office)
│   ├── Gateway URL: office.alice.com
│   └── 节点信息存储在云端
└── 移动节点 (Mobile)
    ├── Gateway URL: mobile.alice.com
    └── 节点信息存储在云端

用户 B (Bob)
├── 家里节点 (Home)
└── 公司节点 (Office)
└── ⚠️ 无法看到 Alice 的节点（数据隔离）
```

### 1.3 功能需求

```yaml
用户系统:
  - 用户注册（邮箱、手机号）
  - 用户登录（邮箱密码、OAuth、微信）
  - 用户信息管理
  - 密码重置

节点管理:
  - 添加节点（关联到用户）
  - 查看我的节点列表
  - 编辑节点配置
  - 删除节点
  - 节点状态同步

数据隔离:
  - 用户只能看到自己的节点
  - 节点的消息数据隔离
  - 用户间数据完全隔离

权限控制:
  - 节点访问权限（Token 验证）
  - API 调用权限
  - 资源访问控制
```

---

## 二、整体架构设计

### 2.1 架构概览

```
┌─────────────────────────────────────────────────────────────┐
│                      客户端层                                │
├─────────────────────────────────────────────────────────────┤
│  OpenClaw H5         OpenClaw 小程序      其他客户端          │
│  (Next.js)          (Taro)            (未来扩展)             │
└─────────────────────────────────────────────────────────────┘
                            ↓ HTTPS / WSS
┌─────────────────────────────────────────────────────────────┐
│                    API 网关层                                │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────┐        │
│  │         OpenClaw Cloud API (Express/Hono)        │        │
│  │  ├── /api/auth/*              (认证接口)           │        │
│  │  ├── /api/user/*              (用户管理)           │        │
│  │  ├── /api/nodes/*             (节点管理) ⭐        │        │
│  │  ├── /api/proxy/*             (Gateway 代理)       │        │
│  │  └── /ws/*                   (WebSocket 代理)      │        │
│  └─────────────────────────────────────────────────┘        │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                      服务层                                  │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ 用户服务      │  │ 节点服务      │  │ 认证服务      │      │
│  │ UserService  │  │ NodeService  │  │ AuthService  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                      数据层                                  │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ PostgreSQL   │  │ Redis        │  │ S3/OSS       │      │
│  │ - 用户表      │  │ - Session    │  │ - 文件存储    │      │
│  │ - 节点表      │  │ - Cache      │  │              │      │
│  │ - 关联表      │  │              │  │              │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                  OpenClaw Gateway (用户自部署)               │
├─────────────────────────────────────────────────────────────┤
│  用户家中的 / 公司的 Gateway 服务器                           │
│  通过 WebSocket 连接到 Cloud API                             │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 认证流程

```
┌─────────────────────────────────────────────────────────────┐
│  注册流程                                                    │
├─────────────────────────────────────────────────────────────┤
│  1. 用户填写注册信息（邮箱/密码）                            │
│  2. 提交到 /api/auth/register                                │
│  3. 后端创建用户账号                                        │
│  4. 发送验证邮件                                             │
│  5. 用户验证邮箱                                             │
│  6. 激活账号，可以登录                                       │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│  登录流程                                                    │
├─────────────────────────────────────────────────────────────┤
│  1. 用户输入邮箱/密码                                         │
│  2. 提交到 /api/auth/login                                   │
│  3. 后端验证凭据                                             │
│  4. 生成 JWT Token                                          │
│  5. 返回 Token + 用户信息                                   │
│  6. 客户端存储 Token                                        │
│  7. 后续请求携带 Token                                       │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│  第三方登录（微信）                                           │
├─────────────────────────────────────────────────────────────┤
│  1. 点击微信登录                                              │
│  2. 跳转微信授权                                             │
│  3. 获取微信 code                                            │
│  4. 提交到 /api/auth/wechat                                  │
│  5. 后端换取 openid/session_key                             │
│  6. 创建或关联用户账号                                       │
│  7. 返回 Token + 用户信息                                    │
└─────────────────────────────────────────────────────────────┘
```

---

## 三、数据模型设计

### 3.1 数据库表结构

#### 用户表 (users)

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(20) UNIQUE,
  password_hash VARCHAR(255),  -- bcrypt hash
  name VARCHAR(100),
  avatar_url TEXT,

  -- 微信关联
  wechat_openid VARCHAR(255) UNIQUE,
  wechat_unionid VARCHAR(255),

  -- 账号状态
  is_verified BOOLEAN DEFAULT FALSE,     -- 邮箱是否验证
  is_active BOOLEAN DEFAULT TRUE,        -- 账号是否激活
  is_deleted BOOLEAN DEFAULT FALSE,      -- 软删除

  -- 订阅信息
  subscription_tier VARCHAR(20) DEFAULT 'free',  -- free, pro, enterprise
  subscription_expires_at TIMESTAMP,

  -- 时间戳
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  last_login_at TIMESTAMP,

  INDEX idx_email (email),
  INDEX idx_wechat_openid (wechat_openid),
  INDEX idx_phone (phone)
);
```

#### 节点表 (nodes)

```sql
CREATE TABLE nodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  -- 节点信息
  name VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(50) DEFAULT '🏠',
  color VARCHAR(20) DEFAULT '#007AFF',

  -- 连接信息
  gateway_url TEXT NOT NULL,          -- Gateway URL
  token_encrypted TEXT,               -- 加密的 Token
  password_encrypted TEXT,            -- 加密的密码

  -- 节点元数据（从 Gateway 同步）
  gateway_version VARCHAR(50),
  hostname VARCHAR(255),
  platform VARCHAR(50),
  agents JSONB,                       -- Agent 列表
  channels JSONB,                     -- 通道列表

  -- 状态
  status VARCHAR(20) DEFAULT 'disconnected',  -- disconnected, connecting, connected, error
  last_connected_at TIMESTAMP,
  last_seen_at TIMESTAMP,

  -- 优先级和自动连接
  priority INTEGER DEFAULT 50,
  auto_connect BOOLEAN DEFAULT FALSE,

  -- 统计
  connection_count INTEGER DEFAULT 0,
  message_count INTEGER DEFAULT 0,

  -- 时间戳
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),

  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  INDEX idx_auto_connect (auto_connect),

  CONSTRAINT fk_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

#### 节点共享表 (node_shares)

```sql
CREATE TABLE node_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  node_id UUID NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
  shared_with_user_id UUID REFERENCES users(id) ON DELETE CASCADE,

  -- 权限
  permission VARCHAR(20) DEFAULT 'view',  -- view, control, admin

  -- 状态
  accepted_at TIMESTAMP,
  expires_at TIMESTAMP,

  created_at TIMESTAMP DEFAULT NOW(),

  UNIQUE (node_id, shared_with_user_id),
  INDEX idx_node_id (node_id),
  INDEX idx_shared_with_user_id (shared_with_user_id)
);
```

#### 会话表 (sessions)

```sql
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  -- Token 信息
  token_hash VARCHAR(255) UNIQUE NOT NULL,
  refresh_token_hash VARCHAR(255) UNIQUE,

  -- 设备信息
  device_type VARCHAR(50),            -- h5, miniprogram, desktop
  device_info JSONB,

  -- IP 和位置
  ip_address INET,
  user_agent TEXT,

  -- 状态
  is_active BOOLEAN DEFAULT TRUE,

  -- 时间戳
  created_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP NOT NULL,
  last_used_at TIMESTAMP,

  INDEX idx_user_id (user_id),
  INDEX idx_token_hash (token_hash),
  INDEX idx_expires_at (expires_at)
);
```

#### 活动日志表 (activity_logs)

```sql
CREATE TABLE activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  node_id UUID REFERENCES nodes(id),

  -- 活动类型
  action VARCHAR(50) NOT NULL,         -- node_added, node_connected, message_sent, etc.
  resource_type VARCHAR(50),           -- node, channel, message
  resource_id UUID,

  -- 详情
  details JSONB,

  -- IP 地址
  ip_address INET,

  created_at TIMESTAMP DEFAULT NOW(),

  INDEX idx_user_id (user_id),
  INDEX idx_node_id (node_id),
  INDEX idx_created_at (created_at)
);
```

### 3.2 TypeScript 类型定义

```typescript
// packages/mobile-shared-core/src/types/user.ts

/**
 * 用户信息
 */
export interface User {
  id: string;
  email: string;
  phone?: string;
  name?: string;
  avatarUrl?: string;

  // 微信信息
  wechatOpenid?: string;
  wechatUnionid?: string;

  // 账号状态
  isVerified: boolean;
  isActive: boolean;

  // 订阅
  subscriptionTier: 'free' | 'pro' | 'enterprise';
  subscriptionExpiresAt?: Date;

  // 时间戳
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
}

/**
 * 注册请求
 */
export interface RegisterRequest {
  email: string;
  password: string;
  name?: string;
}

/**
 * 登录请求
 */
export interface LoginRequest {
  email: string;
  password: string;
}

/**
 * 登录响应
 */
export interface LoginResponse {
  user: User;
  token: string;
  refreshToken: string;
  expiresIn: number;
}

/**
 * 会话信息
 */
export interface Session {
  id: string;
  userId: string;
  token: string;
  deviceType: 'h5' | 'miniprogram' | 'desktop';
  expiresAt: Date;
  createdAt: Date;
}
```

```typescript
// packages/mobile-shared-core/src/types/node.ts

/**
 * Gateway 节点
 */
export interface GatewayNode {
  id: string;
  userId: string;                  // ⭐ 关联到用户

  // 节点信息
  name: string;
  description?: string;
  icon?: string;
  color?: string;

  // 连接配置
  gatewayUrl: string;
  token?: string;                  // 客户端使用（不存储到云端）
  password?: string;               // 客户端使用（不存储到云端）

  // 节点元数据
  gatewayVersion?: string;
  hostname?: string;
  platform?: string;
  agents?: AgentSummary[];
  channels?: ChannelSummary[];

  // 状态
  status: NodeStatus;
  lastConnectedAt?: Date;
  lastSeenAt?: Date;

  // 优先级
  priority: number;
  autoConnect: boolean;

  // 统计
  connectionCount: number;
  messageCount: number;

  // 时间戳
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 节点状态
 */
export type NodeStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'error';

/**
 * Agent 摘要
 */
export interface AgentSummary {
  id: string;
  name: string;
  description?: string;
  avatar?: string;
  capabilities: string[];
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

/**
 * 创建节点请求
 */
export interface CreateNodeRequest {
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
 * 更新节点请求
 */
export interface UpdateNodeRequest {
  name?: string;
  description?: string;
  icon?: string;
  color?: string;
  priority?: number;
  autoConnect?: boolean;
}
```

---

## 四、API 设计

### 4.1 认证 API

```typescript
// POST /api/auth/register
interface RegisterAPI {
  request: RegisterRequest;
  response: {
    user: User;
    token: string;
    message: string;
  };
}

// POST /api/auth/login
interface LoginAPI {
  request: LoginRequest;
  response: LoginResponse;
}

// POST /api/auth/logout
interface LogoutAPI {
  headers: {
    Authorization: string;
  };
  response: {
    message: string;
  };
}

// POST /api/auth/refresh
interface RefreshTokenAPI {
  request: {
    refreshToken: string;
  };
  response: {
    token: string;
    expiresIn: number;
  };
}

// POST /api/auth/wechat
interface WechatLoginAPI {
  request: {
    code: string;
  };
  response: LoginResponse;
}

// GET /api/auth/me
interface GetCurrentUserAPI {
  headers: {
    Authorization: string;
  };
  response: {
    user: User;
  };
}
```

### 4.2 节点管理 API

```typescript
// GET /api/nodes
interface GetNodesAPI {
  headers: {
    Authorization: string;
  };
  query?: {
    status?: NodeStatus;
    autoConnect?: boolean;
  };
  response: {
    nodes: GatewayNode[];
  };
}

// POST /api/nodes
interface CreateNodeAPI {
  headers: {
    Authorization: string;
  };
  request: CreateNodeRequest;
  response: {
    node: GatewayNode;
  };
}

// GET /api/nodes/:nodeId
interface GetNodeAPI {
  headers: {
    Authorization: string;
  };
  params: {
    nodeId: string;
  };
  response: {
    node: GatewayNode;
  };
}

// PUT /api/nodes/:nodeId
interface UpdateNodeAPI {
  headers: {
    Authorization: string;
  };
  params: {
    nodeId: string;
  };
  request: UpdateNodeRequest;
  response: {
    node: GatewayNode;
  };
}

// DELETE /api/nodes/:nodeId
interface DeleteNodeAPI {
  headers: {
    Authorization: string;
  };
  params: {
    nodeId: string;
  };
  response: {
    message: string;
  };
}

// POST /api/nodes/:nodeId/connect
interface ConnectNodeAPI {
  headers: {
    Authorization: string;
  };
  params: {
    nodeId: string;
  };
  response: {
    message: string;
  };
}

// POST /api/nodes/:nodeId/disconnect
interface DisconnectNodeAPI {
  headers: {
    Authorization: string;
  };
  params: {
    nodeId: string;
  };
  response: {
    message: string;
  };
}

// POST /api/nodes/:nodeId/sync
interface SyncNodeAPI {
  headers: {
    Authorization: string;
  };
  params: {
    nodeId: string;
  };
  response: {
    node: GatewayNode;
  };
}
```

### 4.3 Gateway 代理 API

```typescript
// POST /api/proxy/nodes/:nodeId/invoke
interface InvokeNodeAPI {
  headers: {
    Authorization: string;
  };
  params: {
    nodeId: string;
  };
  request: {
    method: string;
    params?: any;
  };
  response: any;
}

// WebSocket /ws/nodes/:nodeId
interface NodeWebSocketAPI {
  headers: {
    Authorization: string;
  };
  params: {
    nodeId: string;
  };
  // 建立 WebSocket 连接到指定的节点
}
```

---

## 五、客户端实现

### 5.1 认证管理

```typescript
// packages/mobile-shared-h5/src/services/auth.service.ts

import { apiClient } from './api.client';

/**
 * 认证服务
 */
export class AuthService {
  /**
   * 注册
   */
  async register(data: RegisterRequest): Promise<LoginResponse> {
    const response = await apiClient.post<LoginResponse>(
      '/api/auth/register',
      data,
    );

    // 自动登录
    if (response.token) {
      this.setToken(response.token);
    }

    return response;
  }

  /**
   * 登录
   */
  async login(data: LoginRequest): Promise<LoginResponse> {
    const response = await apiClient.post<LoginResponse>(
      '/api/auth/login',
      data,
    );

    // 保存 Token
    this.setToken(response.token);

    return response;
  }

  /**
   * 微信登录
   */
  async wechatLogin(code: string): Promise<LoginResponse> {
    const response = await apiClient.post<LoginResponse>(
      '/api/auth/wechat',
      { code },
    );

    this.setToken(response.token);

    return response;
  }

  /**
   * 登出
   */
  async logout(): Promise<void> {
    await apiClient.post('/api/auth/logout');
    this.clearToken();
  }

  /**
   * 获取当前用户
   */
  async getCurrentUser(): Promise<User> {
    const response = await apiClient.get<{ user: User }>('/api/auth/me');
    return response.user;
  }

  /**
   * 刷新 Token
   */
  async refreshToken(refreshToken: string): Promise<string> {
    const response = await apiClient.post<{ token: string }>(
      '/api/auth/refresh',
      { refreshToken },
    );
    this.setToken(response.token);
    return response.token;
  }

  /**
   * 保存认证信息
   */
  private setToken(token: string): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_token', token);
    }
  }

  /**
   * 清除认证信息
   */
  private clearToken(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
    }
  }

  /**
   * 获取 Token
   */
  getToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('auth_token');
    }
    return null;
  }

  /**
   * 检查是否已登录
   */
  isAuthenticated(): boolean {
    return !!this.getToken();
  }
}

export const authService = new AuthService();
```

### 5.2 节点管理服务

```typescript
// packages/mobile-shared-h5/src/services/node.service.ts

import { apiClient } from './api.client';

/**
 * 节点服务
 */
export class NodeService {
  /**
   * 获取我的节点列表
   */
  async getNodes(filters?: {
    status?: NodeStatus;
    autoConnect?: boolean;
  }): Promise<GatewayNode[]> {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.autoConnect !== undefined) {
      params.append('autoConnect', String(filters.autoConnect));
    }

    const response = await apiClient.get<{ nodes: GatewayNode[] }>(
      `/api/nodes?${params.toString()}`,
    );
    return response.nodes;
  }

  /**
   * 创建节点
   */
  async createNode(data: CreateNodeRequest): Promise<GatewayNode> {
    const response = await apiClient.post<{ node: GatewayNode }>(
      '/api/nodes',
      data,
    );
    return response.node;
  }

  /**
   * 获取节点详情
   */
  async getNode(nodeId: string): Promise<GatewayNode> {
    const response = await apiClient.get<{ node: GatewayNode }>(
      `/api/nodes/${nodeId}`,
    );
    return response.node;
  }

  /**
   * 更新节点
   */
  async updateNode(
    nodeId: string,
    data: UpdateNodeRequest,
  ): Promise<GatewayNode> {
    const response = await apiClient.put<{ node: GatewayNode }>(
      `/api/nodes/${nodeId}`,
      data,
    );
    return response.node;
  }

  /**
   * 删除节点
   */
  async deleteNode(nodeId: string): Promise<void> {
    await apiClient.delete(`/api/nodes/${nodeId}`);
  }

  /**
   * 连接节点
   */
  async connectNode(nodeId: string): Promise<void> {
    await apiClient.post(`/api/nodes/${nodeId}/connect`);
  }

  /**
   * 断开节点
   */
  async disconnectNode(nodeId: string): Promise<void> {
    await apiClient.post(`/api/nodes/${nodeId}/disconnect`);
  }

  /**
   * 同步节点信息
   */
  async syncNode(nodeId: string): Promise<GatewayNode> {
    const response = await apiClient.post<{ node: GatewayNode }>(
      `/api/nodes/${nodeId}/sync`,
    );
    return response.node;
  }
}

export const nodeService = new NodeService();
```

### 5.3 节点管理器（更新版）

```typescript
// packages/mobile-shared-core/src/gateway/GatewayNodeManager.ts

export class GatewayNodeManager {
  private nodes: Map<string, GatewayNode> = new Map();
  private connections: Map<string, WebSocketClient> = new Map();
  private activeNodeId: string | null = null;
  private authService: AuthService;
  private nodeService: NodeService;

  constructor() {
    this.authService = new AuthService();
    this.nodeService = new NodeService();
  }

  /**
   * 从服务器加载节点列表
   */
  async loadNodes(): Promise<void> {
    if (!this.authService.isAuthenticated()) {
      throw new Error('Not authenticated');
    }

    const nodes = await this.nodeService.getNodes();

    // 清空本地缓存
    this.nodes.clear();

    // 加载节点（不包含敏感信息）
    nodes.forEach((node) => {
      this.nodes.set(node.id, {
        ...node,
        // Token 不从云端加载，需要用户重新输入
        token: undefined,
        password: undefined,
      });
    });
  }

  /**
   * 添加节点（同步到服务器）
   */
  async addNode(
    config: CreateNodeRequest & { id?: string },
  ): Promise<string> {
    if (!this.authService.isAuthenticated()) {
      throw new Error('Not authenticated');
    }

    // 保存到服务器
    const node = await this.nodeService.createNode(config);

    // 添加到本地缓存
    this.nodes.set(node.id, {
      ...node,
      token: config.token,      // 客户端保存
      password: config.password, // 客户端保存
    });

    return node.id;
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
      const ws = new WebSocketClient(node.gatewayUrl);
      await ws.connect(node.token, node.password);

      // 监听事件
      ws.on('connected', async () => {
        node.status = 'connected';
        node.lastConnectedAt = new Date();

        // 同步节点信息到服务器
        try {
          const updated = await this.nodeService.syncNode(nodeId);
          Object.assign(node, updated);
        } catch (error) {
          console.error('Failed to sync node:', error);
        }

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
   * 删除节点（从服务器删除）
   */
  async removeNode(nodeId: string): Promise<void> {
    // 断开连接
    this.disconnectNode(nodeId);

    // 从服务器删除
    await this.nodeService.deleteNode(nodeId);

    // 从本地缓存删除
    this.nodes.delete(nodeId);
  }

  // ... 其他方法保持不变
}
```

### 5.4 页面实现

#### 登录页面

```typescript
// apps/mobile-h5/src/app/[variants]/(mobile)/login/page.tsx
'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authService } from '@muniu/mobile-shared-h5/services';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await authService.login({ email, password });

      // 登录成功，跳转到首页
      router.push('/nodes');
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleWechatLogin = async () => {
    try {
      // 微信授权
      const code = await getWechatCode();
      await authService.wechatLogin(code);

      router.push('/nodes');
    } catch (err: any) {
      setError(err.message || 'WeChat login failed');
    }
  };

  return (
    <div className="login-page">
      <h1>OpenClaw</h1>
      <p>登录您的账号</p>

      <form onSubmit={handleSubmit}>
        <input
          type="email"
          placeholder="邮箱"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="密码"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {error && <div className="error">{error}</div>}

        <button type="submit" disabled={loading}>
          {loading ? '登录中...' : '登录'}
        </button>
      </form>

      <div className="divider">或</div>

      <button onClick={handleWechatLogin} className="wechat-btn">
        微信登录
      </button>

      <div className="register-link">
        还没有账号？ <a href="/register">注册</a>
      </div>
    </div>
  );
}
```

#### 节点列表页面

```typescript
// apps/mobile-h5/src/app/[variants]/(mobile)/nodes/page.tsx
'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useGatewayNodesStore } from '@muniu/mobile-shared/stores';
import { gatewayNodeManager } from '@muniu/mobile-shared/sdk';
import { authService } from '@muniu/mobile-shared/services';
import { NodeCard } from '@muniu/mobile-shared/ui-components/gateway';

export default function NodesPage() {
  const router = useRouter();
  const { nodes, activeNodeId, setActiveNode } = useGatewayNodesStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNodes();
  }, []);

  const loadNodes = async () => {
    if (!authService.isAuthenticated()) {
      router.push('/login');
      return;
    }

    try {
      setLoading(true);
      await gatewayNodeManager.loadNodes();

      // 自动连接标记为自动连接的节点
      const autoConnectNodes = Array.from(gatewayNodeManager.nodes.values())
        .filter(n => n.autoConnect);

      // 按优先级连接
      autoConnectNodes
        .sort((a, b) => b.priority - a.priority)
        .forEach(node => {
          gatewayNodeManager.connectNode(node.id);
        });
    } catch (error) {
      console.error('Failed to load nodes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddNode = () => {
    router.push('/nodes/add');
  };

  const handleToggleConnection = async (nodeId: string) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;

    if (node.status === 'connected') {
      await gatewayNodeManager.disconnectNode(nodeId);
    } else {
      await gatewayNodeManager.connectNode(nodeId);
    }
  };

  if (loading) {
    return <div className="loading">加载中...</div>;
  }

  return (
    <div className="nodes-page">
      {/* 头部 */}
      <header className="page-header">
        <h1>我的节点</h1>
        <button className="add-btn" onClick={handleAddNode}>
          + 添加
        </button>
      </header>

      {/* 节点列表 */}
      <div className="nodes-list">
        {nodes.length === 0 ? (
          <div className="empty">
            <p>还没有节点</p>
            <button onClick={handleAddNode}>添加第一个节点</button>
          </div>
        ) : (
          nodes.map((node) => (
            <NodeCard
              key={node.id}
              node={node}
              isActive={activeNodeId === node.id}
              onSelect={() => setActiveNode(node.id)}
              onToggleConnection={() => handleToggleConnection(node.id)}
              onEdit={() => router.push(`/nodes/${node.id}/edit`)}
              onDelete={async () => {
                if (confirm('确定要删除这个节点吗？')) {
                  await gatewayNodeManager.removeNode(node.id);
                  loadNodes();
                }
              }}
            />
          ))
        )}
      </div>
    </div>
  );
}
```

#### 添加节点页面

```typescript
// apps/mobile-h5/src/app/[variants]/(mobile)/nodes/add/page.tsx
'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { gatewayNodeManager } from '@muniu/mobile-shared/sdk';

export default function AddNodePage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: '',
    gatewayUrl: '',
    token: '',
    password: '',
    icon: '🏠',
    color: '#007AFF',
    autoConnect: true,
    priority: 50,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      // 保存到服务器和本地
      const nodeId = await gatewayNodeManager.addNode(formData);

      // 如果标记为自动连接，立即连接
      if (formData.autoConnect) {
        await gatewayNodeManager.connectNode(nodeId);
      }

      router.push('/nodes');
    } catch (error: any) {
      alert(error.message || '添加失败');
    }
  };

  return (
    <div className="add-node-page">
      <h1>添加节点</h1>

      <form onSubmit={handleSubmit}>
        {/* 节点名称 */}
        <input
          type="text"
          placeholder="节点名称（如：家里、公司）"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          required
        />

        {/* Gateway URL */}
        <input
          type="url"
          placeholder="Gateway URL (wss://...)"
          value={formData.gatewayUrl}
          onChange={(e) => setFormData({ ...formData, gatewayUrl: e.target.value })}
          required
        />

        {/* Token */}
        <input
          type="password"
          placeholder="认证 Token（可选）"
          value={formData.token}
          onChange={(e) => setFormData({ ...formData, token: e.target.value })}
        />

        {/* 密码 */}
        <input
          type="password"
          placeholder="密码（可选）"
          value={formData.password}
          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
        />

        {/* 图标选择 */}
        <div className="icon-selector">
          {['🏠', '🏢', '💼', '🎮', '🚗', '📱'].map((icon) => (
            <button
              key={icon}
              type="button"
              className={formData.icon === icon ? 'active' : ''}
              onClick={() => setFormData({ ...formData, icon })}
            >
              {icon}
            </button>
          ))}
        </div>

        {/* 颜色选择 */}
        <div className="color-selector">
          {['#007AFF', '#34C759', '#FF9500', '#FF3B30', '#AF52DE'].map((color) => (
            <button
              key={color}
              type="button"
              style={{ backgroundColor: color }}
              className={formData.color === color ? 'active' : ''}
              onClick={() => setFormData({ ...formData, color })}
            />
          ))}
        </div>

        {/* 自动连接 */}
        <label>
          <input
            type="checkbox"
            checked={formData.autoConnect}
            onChange={(e) => setFormData({ ...formData, autoConnect: e.target.checked })}
          />
          启动时自动连接
        </label>

        {/* 提交 */}
        <button type="submit">添加节点</button>
      </form>
    </div>
  );
}
```

---

## 六、小程序实现

### 6.1 微信登录

```typescript
// packages/mobile-shared-miniprogram/src/services/auth.service.ts

import Taro from '@tarojs/taro';

/**
 * 微信登录
 */
export class WechatAuthService {
  /**
   * 微信登录
   */
  async login(): Promise<LoginResponse> {
    // 1. 获取微信 code
    const { code } = await Taro.login();

    // 2. 调用后端接口
    const response = await Taro.request({
      url: `${API_BASE_URL}/api/auth/wechat`,
      method: 'POST',
      data: { code },
      header: {
        'Content-Type': 'application/json',
      },
    });

    if (response.statusCode !== 200) {
      throw new Error(response.data.message || 'Login failed');
    }

    const { user, token } = response.data;

    // 3. 保存认证信息
    Taro.setStorageSync('auth_token', token);
    Taro.setStorageSync('user_info', user);

    return { user, token };
  }

  /**
   * 检查登录状态
   */
  async checkLogin(): Promise<boolean> {
    const token = Taro.getStorageSync('auth_token');
    return !!token;
  }

  /**
   * 登出
   */
  async logout(): Promise<void> {
    // 清除本地存储
    Taro.removeStorageSync('auth_token');
    Taro.removeStorageSync('user_info');

    // 调用后端登出接口
    await Taro.request({
      url: `${API_BASE_URL}/api/auth/logout`,
      method: 'POST',
      header: {
        Authorization: `Bearer ${Taro.getStorageSync('auth_token')}`,
      },
    });
  }

  /**
   * 获取当前用户
   */
  getCurrentUser(): User | null {
    return Taro.getStorageSync('user_info');
  }

  /**
   * 获取 Token
   */
  getToken(): string | null {
    return Taro.getStorageSync('auth_token');
  }
}

export const wechatAuthService = new WechatAuthService();
```

### 6.2 小程序页面

```typescript
// apps/mobile-miniprogram/src/pages/nodes/index.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, Button } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { gatewayNodeManager } from '@openclaw/mobile-shared-core';
import { wechatAuthService } from '@openclaw/mobile-shared-miniprogram/services';

export default function NodesPage() {
  const [nodes, setNodes] = useState<GatewayNode[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkLoginAndLoad();
  }, []);

  const checkLoginAndLoad = async () => {
    // 检查登录
    const isLoggedIn = await wechatAuthService.checkLogin();
    if (!isLoggedIn) {
      // 跳转到登录页
      Taro.redirectTo({
        url: '/pages/login/index',
      });
      return;
    }

    // 加载节点
    try {
      await gatewayNodeManager.loadNodes();
      setNodes(Array.from(gatewayNodeManager.nodes.values()));
    } catch (error) {
      console.error('Failed to load nodes:', error);
      Taro.showToast({
        title: '加载失败',
        icon: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddNode = () => {
    Taro.navigateTo({
      url: '/packages/nodes/pages/add/index',
    });
  };

  return (
    <View className='nodes-page'>
      {/* 头部 */}
      <View className='header'>
        <Text className='title'>我的节点</Text>
        <Button onClick={handleAddNode}>+ 添加</Button>
      </View>

      {/* 节点列表 */}
      {loading ? (
        <View className='loading'>加载中...</View>
      ) : nodes.length === 0 ? (
        <View className='empty'>
          <Text>还没有节点</Text>
          <Button onClick={handleAddNode}>添加第一个节点</Button>
        </View>
      ) : (
        <View className='nodes-list'>
          {nodes.map((node) => (
            <View key={node.id} className='node-card'>
              <Text className='node-name'>{node.icon} {node.name}</Text>
              <Text className='node-url'>{node.gatewayUrl}</Text>
              <Text className='node-status'>{node.status}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
```

---

## 七、安全考虑

### 7.1 敏感信息处理

```typescript
/**
 * 节点敏感信息加密
 *
 * Token 和 Password 不应该明文存储到云端
 * 策略：
 * 1. 云端：加密存储（使用用户密钥）
 * 2. 客户端：可选择本地保存（不强制）
 * 3. 连接时：需要用户重新输入或从本地获取
 */

// 客户端：可选择本地保存 Token
interface GatewayNode {
  // ...
  token?: string;      // ⚠️ 仅客户端保存，不发送到服务器
  password?: string;   // ⚠️ 仅客户端保存，不发送到服务器
}

// 创建节点请求
interface CreateNodeRequest {
  // ... 其他字段
  token?: string;      // 可选：如果用户选择保存到云端
  password?: string;   // 可选：如果用户选择保存到云端
}
```

### 7.2 Token 管理

```typescript
/**
 * JWT Token 配置
 */
const TOKEN_CONFIG = {
  // Access Token
  accessToken: {
    expiresIn: '1h',        // 1 小时
    secret: process.env.JWT_SECRET,
  },

  // Refresh Token
  refreshToken: {
    expiresIn: '30d',       // 30 天
    secret: process.env.JWT_REFRESH_SECRET,
  },
};

/**
 * Token 刷新流程
 */
async function refreshAccessToken(refreshToken: string): Promise<string> {
  // 1. 验证 refresh token
  const payload = verifyRefreshToken(refreshToken);

  // 2. 检查会话是否有效
  const session = await db.sessions.findOne({
    where: { refresh_token_hash: hash(refreshToken) },
  });

  if (!session || session.expires_at < new Date()) {
    throw new Error('Invalid refresh token');
  }

  // 3. 生成新的 access token
  const newAccessToken = generateAccessToken({
    userId: session.user_id,
  });

  return newAccessToken;
}
```

### 7.3 API 认证中间件

```typescript
/**
 * 认证中间件
 */
export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    // 1. 获取 Token
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const token = authHeader.substring(7);

    // 2. 验证 Token
    const payload = verifyAccessToken(token);

    // 3. 检查会话
    const session = await db.sessions.findOne({
      where: {
        token_hash: hash(token),
        is_active: true,
      },
    });

    if (!session) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    // 4. 将用户信息附加到请求
    req.user = payload;
    req.session = session;

    next();
  } catch (error) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
}
```

---

## 八、部署架构

### 8.1 服务端部署

```yaml
OpenClaw Cloud API:
  框架: Express / Hono
  运行时: Node.js 22
  部署: Vercel / Railway / AWS

数据库:
  PostgreSQL (Supabase / Railway / AWS RDS)
  Redis (Upstash / AWS ElastiCache)

文件存储:
  S3 / OSS / Cloudflare R2
```

### 8.2 Gateway 连接

```
┌─────────────────────────────────────────────────────────────┐
│  用户家中的 Gateway                                          │
├─────────────────────────────────────────────────────────────┤
│  1. 启动时，向 Cloud API 注册                              │
│  2. 保持心跳连接                                            │
│  3. 接收来自客户端的指令                                    │
│  4. 返回执行结果                                            │
└─────────────────────────────────────────────────────────────┘
                            ↑ WebSocket
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  OpenClaw Cloud API                                         │
├─────────────────────────────────────────────────────────────┤
│  1. 验证客户端 Token                                        │
│  2. 检查节点是否属于用户                                    │
│  3. 转发指令到 Gateway                                     │
│  4. 返回结果给客户端                                        │
└─────────────────────────────────────────────────────────────┘
```

---

## 九、使用流程

### 9.1 首次使用流程

```
┌─────────────────────────────────────────────────────────────┐
│  用户首次使用 OpenClaw H5                                   │
├─────────────────────────────────────────────────────────────┤
│  1. 打开 H5 应用                                            │
│  2. 跳转到注册/登录页面                                      │
│  3. 使用邮箱/微信注册                                       │
│  4. 注册成功，自动登录                                       │
│  5. 进入"我的节点"页面                                      │
│  6. 点击"添加节点"                                          │
│  7. 输入 Gateway 信息                                       │
│     ├── 节点名称（如"家里"）                                │
│     ├── Gateway URL (wss://home.example.com)               │
│     ├── Token/密码（可选）                                  │
│     └── 选择图标和颜色                                      │
│  8. 保存节点                                                │
│  9. 节点自动连接（如果勾选了"自动连接"）                     │
│  10. 开始使用 OpenClaw                                      │
└─────────────────────────────────────────────────────────────┘
```

### 9.2 后续使用流程

```
┌─────────────────────────────────────────────────────────────┐
│  用户再次使用                                                │
├─────────────────────────────────────────────────────────────┤
│  1. 打开应用                                                │
│  2. 自动检查登录状态                                         │
│  3. 如果已登录，直接进入                                    │
│  4. 显示用户的节点列表                                      │
│  5. 自动连接标记为"自动连接"的节点                          │
│  6. 用户可以切换节点、管理节点                               │
│  7. 使用 OpenClaw 功能                                      │
└─────────────────────────────────────────────────────────────┘
```

---

## 十、总结

### 10.1 关键特性

| 特性 | 说明 |
|------|------|
| **多用户系统** | 注册登录、用户隔离 |
| **云端同步** | 节点信息存储在云端 |
| **跨设备访问** | H5 + 小程序共享数据 |
| **安全可靠** | Token 认证、敏感信息加密 |
| **易于使用** | 简洁的注册和节点管理流程 |

### 10.2 技术栈

| 层级 | 技术 |
|------|------|
| **客户端** | Next.js 15, React 19, Taro 3.x |
| **服务端** | Express / Hono, Node.js 22 |
| **数据库** | PostgreSQL, Redis |
| **认证** | JWT, Better Auth |
| **部署** | Vercel, Supabase |

### 10.3 开发优先级

**Phase 1: 基础认证（1 周）**
- [ ] 用户注册/登录
- [ ] JWT Token 管理
- [ ] 微信登录

**Phase 2: 节点管理（1 周）**
- [ ] 节点 CRUD API
- [ ] 节点列表页面
- [ ] 添加节点页面

**Phase 3: 集成测试（1 周）**
- [ ] 客户端集成
- [ ] 端到端测试
- [ ] 上线部署

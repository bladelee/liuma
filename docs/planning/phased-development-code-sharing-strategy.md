# 分阶段开发与代码共享方案

## 一、新的开发顺序

### 1.1 应用开发顺序

| 阶段 | 应用 | 代码库 | 交付物 |
|------|------|--------|--------|
| **阶段1** | Muniu 移动端 H5 | muniu | Muniu 移动端 + 共享层 |
| **阶段2** | OpenClaw 独立 H5 | openclaw | OpenClaw H5 |
| **阶段3** | 融合 H5 + 小程序 | openclaw | 融合 H5 + 微信小程序 |

### 1.2 代码库职责

```
┌─────────────────────────────────────────────────────────────┐
│                    muniu 代码库                              │
├─────────────────────────────────────────────────────────────┤
│  📱 apps/mobile/              # Muniu 移动端 H5              │
│  📦 packages/mobile-shared/   # ⭐ 移动端共享层（主）        │
│     ├── sdk/                 # OpenClaw SDK                │
│     ├── stores/              # 状态管理                     │
│     ├── ui-components/       # UI 组件                      │
│     ├── hooks/               # Hooks                       │
│     └── utils/               # 工具函数                     │
└─────────────────────────────────────────────────────────────┘
                            ↓ 发布到 npm
┌─────────────────────────────────────────────────────────────┐
│                    openclaw 代码库                           │
├─────────────────────────────────────────────────────────────┤
│  📱 apps/h5/                  # OpenClaw 独立 H5            │
│  📱 apps/h5-fusion/           # 融合 H5                     │
│  📱 apps/miniprogram/         # 微信小程序                   │
│  📦 packages/mobile-shared/   # ⭐ 移动端共享层（镜像）      │
│     (从 muniu 代码库引用)                                     │
└─────────────────────────────────────────────────────────────┘
```

---

## 二、代码共享策略

### 2.1 方案选择：npm 包共享

**核心思路：**
1. Muniu 代码库开发并发布共享层到 npm
2. OpenClaw 代码库通过 npm 安装使用

**优势：**
- ✅ 代码物理分离，各代码库独立
- ✅ 版本化管理，可控制依赖
- ✅ CI/CD 简单，独立发布
- ✅ 团队协作清晰

### 2.2 共享包结构

**在 Muniu 代码库中开发：**
```
muniu/
├── packages/
│   └── mobile-shared/              # ⭐ 移动端共享包
│       ├── package.json            # @muniu/mobile-shared
│       ├── src/
│       │   ├── sdk/                # OpenClaw SDK
│       │   │   ├── gateway/
│       │   │   │   ├── GatewayClient.ts
│       │   │   │   ├── GatewayNodeManager.ts  # 多节点管理
│       │   │   │   └── types.ts
│       │   │   ├── agent/
│       │   │   ├── canvas/
│       │   │   └── index.ts
│       │   │
│       │   ├── muniu-api/          # Muniu API 客户端
│       │   │   ├── client.ts
│       │   │   ├── chat.ts
│       │   │   ├── agent.ts
│       │   │   └── index.ts
│       │   │
│       │   ├── stores/             # 共享状态管理
│       │   │   ├── muniu.ts
│       │   │   ├── openclaw.ts
│       │   │   ├── gateway-nodes.ts
│       │   │   └── index.ts
│       │   │
│       │   ├── ui-components/      # 共享 UI 组件
│       │   │   ├── chat/
│       │   │   │   ├── MessageList.tsx
│       │   │   │   ├── ChatMessage.tsx
│       │   │   │   ├── ChatInput.tsx
│       │   │   │   └── StreamMessage.tsx
│       │   │   ├── agent/
│       │   │   │   ├── AgentCard.tsx
│       │   │   │   └── AgentSelector.tsx
│       │   │   ├── gateway/
│       │   │   │   ├── NodeSelector.tsx
│       │   │   │   ├── NodeCard.tsx
│       │   │   │   └── NodeList.tsx
│       │   │   ├── channels/
│       │   │   │   ├── ChannelList.tsx
│       │   │   │   └── ChannelCard.tsx
│       │   │   ├── layout/
│       │   │   │   ├── TabBar.tsx
│       │   │   │   ├── Header.tsx
│       │   │   │   └── SafeArea.tsx
│       │   │   └── common/
│       │   │       ├── Loading.tsx
│       │   │       ├── Empty.tsx
│       │   │       └── ErrorBoundary.tsx
│       │   │
│       │   ├── hooks/              # 共享 Hooks
│       │   │   ├── useAuth.ts
│       │   │   ├── useGatewayNodes.ts
│       │   │   ├── useChat.ts
│       │   │   ├── useAgent.ts
│       │   │   └── index.ts
│       │   │
│       │   ├── utils/              # 共享工具
│       │   │   ├── storage.ts
│       │   │   ├── request.ts
│       │   │   ├── logger.ts
│       │   │   ├── format.ts
│       │   │   └── index.ts
│       │   │
│       │   ├── types/              # 共享类型
│       │   │   ├── gateway.ts
│       │   │   ├── muniu.ts
│       │   │   ├── openclaw.ts
│       │   │   └── index.ts
│       │   │
│       │   └── config/             # 共享配置
│       │       ├── endpoints.ts
│       │       ├── constants.ts
│       │       └── index.ts
│       │
│       ├── tsconfig.json
│       └── README.md
│
├── apps/
│   └── mobile/                     # Muniu 移动端 H5
│       ├── src/
│       │   ├── app/[variants]/     # 路由变体
│       │   │   ├── (mobile)/
│       │   │   │   ├── chat/
│       │   │   │   ├── agents/
│       │   │   │   ├── workflow/
│       │   │   │   ├── profile/
│       │   │   │   └── layout.tsx
│       │   │   ├── layout.tsx
│       │   │   └── page.tsx
│       │   ├── lib/
│       │   │   └── route-variants.ts
│       │   └── styles/
│       ├── next.config.ts
│       └── package.json            # 依赖 @muniu/mobile-shared
│
└── package.json                    # 根配置
```

---

## 三、详细开发步骤

### 阶段1：Muniu 移动端 H5（在 muniu 代码库）

#### 1.1 任务清单

```yaml
Week 1: 共享层开发
  任务:
    - 创建 packages/mobile-shared 目录结构
    - 开发 OpenClaw SDK
      ├── GatewayClient
      ├── GatewayNodeManager (多节点管理)
      ├── WebSocketTransport
      └── 类型定义
    - 开发 Muniu API 客户端
      ├── REST API 封装
      ├── 聊天 API
      ├── Agent API
      └── 用户 API
    - 开发状态管理
      ├── Muniu Store (Zustand)
      ├── OpenClaw Store
      └── GatewayNodes Store

Week 2: UI 组件开发
  任务:
    - 开发共享 UI 组件
      ├── 聊天组件 (MessageList, ChatInput, StreamMessage)
      ├── Agent 组件 (AgentCard, AgentSelector)
      ├── 布局组件 (TabBar, Header, SafeArea)
      └── 通用组件 (Loading, Empty, ErrorBoundary)
    - 开发共享 Hooks
      ├── useAuth
      ├── useChat
      ├── useAgent
      └── useGatewayNodes
    - 开发工具函数
      ├── storage (本地存储)
      ├── request (HTTP 请求)
      ├── logger (日志)
      └── format (格式化)

Week 3: Muniu 移动端开发
  任务:
    - 搭建 Next.js 项目
    - 实现路由变体系统 (LobeChat 风格)
    - 开发移动端页面
      ├── 聊天页面
      ├── Agent 页面
      ├── 工作流页面
      └── 个人中心
    - 配置 PWA (Serwist)
    - 测试和优化

Week 4: 发布共享包
  任务:
    - 配置 npm 发布
    - 编写文档
    - 发布 @muniu/mobile-shared@1.0.0
    - 部署 Muniu 移动端 H5
```

#### 1.2 关键代码示例

**共享包 package.json：**
```json
// packages/mobile-shared/package.json
{
  "name": "@muniu/mobile-shared",
  "version": "1.0.0",
  "description": "Shared packages for mobile applications",
  "main": "dist/index.js",
  "module": "dist/index.mjs",
  "types": "dist/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.mjs",
      "require": "./dist/index.js"
    },
    "./sdk": {
      "types": "./dist/sdk/index.d.ts",
      "import": "./dist/sdk/index.mjs"
    },
    "./muniu-api": {
      "types": "./dist/muniu-api/index.d.ts",
      "import": "./dist/muniu-api/index.mjs"
    },
    "./stores": {
      "types": "./dist/stores/index.d.ts",
      "import": "./dist/stores/index.mjs"
    },
    "./ui-components": {
      "types": "./dist/ui-components/index.d.ts",
      "import": "./dist/ui-components/index.mjs"
    }
  },
  "scripts": {
    "build": "tsup",
    "dev": "tsup --watch",
    "lint": "eslint src",
    "test": "vitest"
  },
  "peerDependencies": {
    "react": "^19.0.0",
    "zustand": "^5.0.0"
  },
  "dependencies": {
    "zustand": "^5.0.0",
    "eventemitter3": "^5.0.0"
  },
  "devDependencies": {
    "@types/react": "^19.0.0",
    "tsup": "^8.0.0",
    "typescript": "^5.0.0",
    "vitest": "^2.0.0"
  },
  "files": [
    "dist",
    "README.md"
  ]
}
```

**Muniu 移动端使用共享包：**
```json
// apps/mobile/package.json
{
  "name": "@muniu/mobile",
  "version": "1.0.0",
  "dependencies": {
    "@muniu/mobile-shared": "workspace:*",  // 开发时使用 workspace
    "next": "^15.0.0",
    "react": "^19.0.0",
    "zustand": "^5.0.0"
  }
}
```

**构建配置：**
```javascript
// packages/mobile-shared/tsup.config.ts
import { defineConfig } from 'tsup';

export default defineConfig({
  entry: [
    'src/index.ts',
    'src/sdk/index.ts',
    'src/muniu-api/index.ts',
    'src/stores/index.ts',
    'src/ui-components/index.ts',
    'src/hooks/index.ts',
    'src/utils/index.ts',
  ],
  format: ['esm', 'cjs'],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true,
  external: ['react', 'react-dom', 'zustand'],
});
```

**Muniu 移动端页面示例：**
```typescript
// apps/mobile/src/app/[variants]/(mobile)/chat/page.tsx
'use client';

import { useMuniuStore } from '@muniu/mobile-shared/stores';
import { MessageList, ChatInput } from '@muniu/mobile-shared/ui-components';
import { useChat } from '@muniu/mobile-shared/hooks';

export default function ChatPage() {
  const { activeThreadId } = useMuniuStore();
  const { messages, sendMessage, loading } = useChat(activeThreadId);

  return (
    <div className="chat-page">
      <MessageList messages={messages} />
      <ChatInput
        onSend={sendMessage}
        loading={loading}
        disabled={!activeThreadId}
      />
    </div>
  );
}
```

---

### 阶段2-4：OpenClaw 客户端开发（在 openclaw 代码库）

#### 2.1 OpenClaw 代码库结构

```
openclaw/
├── packages/
│   └── mobile-shared/              # ⭐ 移动端共享层（引用）
│       └── package.json            # 依赖 @muniu/mobile-shared
│
├── apps/
│   ├── h5/                         # 应用2: OpenClaw 独立 H5
│   │   ├── src/
│   │   │   ├── app/[variants]/
│   │   │   │   ├── (mobile)/
│   │   │   │   │   ├── nodes/      # 多节点管理
│   │   │   │   │   ├── chat/
│   │   │   │   │   ├── agents/
│   │   │   │   │   ├── channels/
│   │   │   │   │   └── canvas/
│   │   │   │   └── layout.tsx
│   │   │   ├── lib/
│   │   │   └── styles/
│   │   ├── next.config.ts
│   │   └── package.json            # 依赖 @muniu/mobile-shared
│   │
│   ├── h5-fusion/                  # 应用3: 融合 H5
│   │   ├── src/
│   │   │   ├── app/[variants]/
│   │   │   │   ├── (mobile)/
│   │   │   │   │   ├── chat/       # Muniu 聊天
│   │   │   │   │   ├── agents/     # Muniu Agent
│   │   │   │   │   ├── workflow/   # Muniu 工作流
│   │   │   │   │   ├── openclaw/   # OpenClaw 集成
│   │   │   │   │   └── profile/
│   │   │   │   └── layout.tsx
│   │   ├── next.config.ts
│   │   └── package.json            # 依赖 @muniu/mobile-shared
│   │
│   └── miniprogram/                # 应用4: 微信小程序
│       ├── src/
│       │   ├── pages/
│       │   ├── packages/
│       │   └── shared/
│       ├── project.config.json
│       └── package.json            # 依赖 @muniu/mobile-shared
│
└── package.json
```

#### 2.2 安装共享包

```bash
# 在 openclaw 代码库根目录
pnpm add @muniu/mobile-shared@latest

# 或在开发时指定版本
pnpm add @muniu/mobile-shared@^1.0.0
```

#### 2.3 使用共享包

**OpenClaw H5 使用共享组件：**
```typescript
// apps/h5/src/app/[variants]/(mobile)/nodes/page.tsx
'use client';

import { gatewayNodeManager } from '@muniu/mobile-shared/sdk';
import { useGatewayNodesStore } from '@muniu/mobile-shared/stores';
import { NodeCard } from '@muniu/mobile-shared/ui-components';

export default function NodesPage() {
  const { nodes, activeNodeId } = useGatewayNodesStore();

  return (
    <div className="nodes-page">
      {nodes.map((node) => (
        <NodeCard
          key={node.id}
          node={node}
          isActive={activeNodeId === node.id}
          onSelect={() => gatewayNodeManager.setActiveNode(node.id)}
        />
      ))}
    </div>
  );
}
```

---

## 四、代码同步策略

### 4.1 版本管理

**语义化版本：**
```
@muniu/mobile-shared@1.0.0  # 初始版本
@muniu/mobile-shared@1.1.0  # 新增功能（向后兼容）
@muniu/mobile-shared@1.0.1  # Bug 修复
@muniu/mobile-shared@2.0.0  # 破坏性变更
```

**发布流程：**
```yaml
1. 在 Muniu 代码库开发新功能
2. 更新版本号
3. 运行测试
4. 发布到 npm
5. 在 OpenClaw 代码库更新依赖
6. 测试并适配
```

### 4.2 开发时的工作区模式

**使用 pnpm workspace：**

```yaml
# openclaw/package.json
{
  "name": "openclaw-root",
  "private": true,
  "scripts": {
    "dev:shared": "cd ../muniu/packages/mobile-shared && pnpm dev",
    "dev:h5": "cd apps/h5 && pnpm dev",
    "dev:fusion": "cd apps/h5-fusion && pnpm dev",
    "dev:miniprogram": "cd apps/miniprogram && pnpm dev"
  }
}

# 开发时可以同时运行
pnpm --parallel -r dev
```

**或者使用本地包链接：**
```bash
# 在 openclaw 代码库
pnpm link --global @muniu/mobile-shared

# 在各应用中
pnpm link --global @muniu/mobile-shared
```

### 4.3 更新依赖流程

**自动更新（推荐）：**
```bash
# 在 openclaw 代码库
pnpm update @muniu/mobile-shared

# 或使用 Renovate/Dependabot 自动更新依赖
```

**手动更新：**
```bash
# 1. 查看最新版本
pnpm view @muniu/mobile-shared versions

# 2. 更新到指定版本
pnpm add @muniu/mobile-shared@1.2.0

# 3. 测试更改
pnpm test

# 4. 提交更新
git add package.json pnpm-lock.yaml
git commit -m "chore: update @muniu/mobile-shared to 1.2.0"
```

---

## 五、CI/CD 配置

### 5.1 Muniu 代码库 CI

```yaml
# .github/workflows/mobile-shared.yml
name: Mobile Shared Package

on:
  push:
    branches: [main]
    paths:
      - 'packages/mobile-shared/**'
  pull_request:
    paths:
      - 'packages/mobile-shared/**'

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '22'

      - name: Install pnpm
        uses: pnpm/action-setup@v2
        with:
          version: 10

      - name: Install dependencies
        run: pnpm install

      - name: Run tests
        run: pnpm --filter @muniu/mobile-shared test

      - name: Build
        run: pnpm --filter @muniu/mobile-shared build

  publish:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '22'
          registry-url: 'https://registry.npmjs.org'

      - name: Install pnpm
        uses: pnpm/action-setup@v2
        with:
          version: 10

      - name: Install dependencies
        run: pnpm install

      - name: Build
        run: pnpm --filter @muniu/mobile-shared build

      - name: Publish to npm
        run: pnpm --filter @muniu/mobile-shared publish --access public
        env:
          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
```

### 5.2 OpenClaw 代码库 CI

```yaml
# .github/workflows/h5-apps.yml
name: H5 Apps

on:
  push:
    branches: [main]
    paths:
      - 'apps/h5/**'
      - 'apps/h5-fusion/**'
  pull_request:

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '22'

      - name: Install pnpm
        uses: pnpm/action-setup@v2
        with:
          version: 10

      - name: Install dependencies
        run: pnpm install

      - name: Run tests
        run: |
          pnpm --filter @openclaw/h5 test
          pnpm --filter @openclaw/h5-fusion test

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '22'

      - name: Install pnpm
        uses: pnpm/action-setup@v2
        with:
          version: 10

      - name: Install dependencies
        run: pnpm install

      - name: Build
        run: |
          pnpm --filter @openclaw/h5 build
          pnpm --filter @openclaw/h5-fusion build

      - name: Deploy to Vercel
        run: vercel deploy --prod --token=${{ secrets.VERCEL_TOKEN }}
```

---

## 六、常见问题处理

### 6.1 破坏性变更处理

**场景：** 共享包有重大更新，不兼容旧版本

**解决方案：**
```typescript
// 1. 使用版本分支
// openclaw 代码库可以锁定到特定版本
{
  "dependencies": {
    "@muniu/mobile-shared": "^1.0.0"  // 锁定 1.x 版本
  }
}

// 2. 使用适配层
// openclaw/apps/h5/src/shared/adapter.ts
import { OldAPI } from '@muniu/mobile-shared';

export function adaptToNewAPI(old: OldAPI): NewAPI {
  // 适配新旧接口
  return {
    ...old,
    newMethod: () => old.oldMethod(),
  };
}

// 3. 使用特性检测
if (typeof gatewayNodeManager.newFeature !== 'undefined') {
  // 使用新 API
  gatewayNodeManager.newFeature();
} else {
  // 使用旧 API
  fallbackImplementation();
}
```

### 6.2 本地开发调试

**问题：** 在 Muniu 代码库修改共享包，如何立即在 OpenClaw 应用中看到效果？

**解决方案：**
```bash
# 方案1: 使用 pnpm link
# 在 muniu/packages/mobile-shared
pnpm link --global

# 在 openclaw/apps/h5
pnpm link --global @muniu/mobile-shared

# 方案2: 使用本地路径
# openclaw/apps/h5/package.json
{
  "dependencies": {
    "@muniu/mobile-shared": "file:../../../muniu/packages/mobile-shared"
  }
}

# 方案3: 使用 watch 模式
# 在 muniu/packages/mobile-shared
pnpm dev

# 在 openclaw/apps/h5
# Next.js 会自动监听 node_modules 变化（需要配置）
```

### 6.3 类型检查

**确保类型正确导出：**
```typescript
// packages/mobile-shared/src/index.ts
// 导出所有类型
export * from './sdk';
export * from './muniu-api';
export * from './stores';
export * from './ui-components';
export * from './hooks';
export * from './utils';
export * from './types';

// 确保 UI 组件正确导出
export { MessageList } from './ui-components/chat';
export { ChatInput } from './ui-components/chat';
export { AgentCard } from './ui-components/agent';

// 导出类型
export type { GatewayNode } from './types/gateway';
export type { ChatMessage } from './types/muniu';
```

---

## 七、开发协作流程

### 7.1 团队分工

```
Muniu 团队:
  - 维护 @muniu/mobile-shared 包
  - 开发 Muniu 移动端 H5
  - 发布共享包版本

OpenClaw 团队:
  - 开发 OpenClaw 客户端
  - 使用 @muniu/mobile-shared
  - 反馈问题和需求给 Muniu 团队
```

### 7.2 问题反馈流程

```yaml
1. OpenClaw 团队发现问题
   ↓
2. 在 Muniu 代码库提 Issue
   ↓
3. Muniu 团队评估并修复
   ↓
4. 发布新版本 @muniu/mobile-shared@x.x.x
   ↓
5. OpenClaw 团队更新依赖
```

### 7.3 需求沟通

**定期同步会议：**
- 每周一次技术同步
- 讨论共享包的新需求
- 规划版本发布

**文档：**
- 共享包的 CHANGELOG
- API 文档
- 使用示例

---

## 八、完整开发时间线

### 8.1 总体时间线（20 周）

```
┌─────────────────────────────────────────────────────────────┐
│  Muniu 代码库                                                 │
├─────────────────────────────────────────────────────────────┤
│  Week 1-4:                                                   │
│  ├── 共享层开发 (Week 1-2)                                   │
│  ├── Muniu 移动端开发 (Week 3)                               │
│  └── 发布 @muniu/mobile-shared@1.0.0 (Week 4)                │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│  OpenClaw 代码库                                              │
├─────────────────────────────────────────────────────────────┤
│  Week 5-7:                                                   │
│  ├── OpenClaw H5 开发 (Week 5-6)                            │
│  └── 测试优化 (Week 7)                                       │
│                                                             │
│  Week 8-12:                                                  │
│  ├── 融合 H5 开发 (Week 8-11)                               │
│  └── 测试优化 (Week 12)                                      │
│                                                             │
│  Week 13-18:                                                 │
│  ├── 微信小程序开发 (Week 13-17)                            │
│  └── 测试优化 (Week 18)                                      │
│                                                             │
│  Week 19-20:                                                 │
│  └── 全量测试、性能优化、上线                                │
└─────────────────────────────────────────────────────────────┘
```

### 8.2 各阶段详细计划

**阶段1：Muniu 移动端 + 共享层（4 周）**
```
Week 1: 共享层 SDK + API
  - OpenClaw SDK (GatewayClient, NodeManager)
  - Muniu API Client
  - 类型定义

Week 2: 共享层 UI + Hooks
  - 状态管理
  - UI 组件库
  - Hooks
  - 工具函数

Week 3: Muniu 移动端开发
  - Next.js 项目搭建
  - 路由变体系统
  - 页面开发
  - PWA 配置

Week 4: 测试、发布
  - 集成测试
  - 发布 @muniu/mobile-shared@1.0.0
  - 部署 Muniu 移动端
```

**阶段2：OpenClaw H5（3 周）**
```
Week 5: 项目搭建 + 核心功能
  - Next.js 项目搭建
  - 安装 @muniu/mobile-shared
  - 多节点管理页面
  - 聊天页面

Week 6: 扩展功能
  - Agent 页面
  - 消息通道页面
  - Canvas 渲染

Week 7: 测试优化
  - 集成测试
  - 性能优化
  - 上线部署
```

**阶段3：融合 H5（5 周）**
```
Week 8-9: 基础融合
  - 项目搭建
  - Muniu 功能集成
  - OpenClaw 功能集成
  - 统一导航

Week 10-11: 深度集成
  - 数据流打通
  - 统一状态管理
  - 融合页面

Week 12: 测试优化
```

**阶段4：微信小程序（6 周）**
```
Week 13-14: 基础框架
  - Taro 项目搭建
  - 小程序配置
  - 主包页面

Week 15-16: 分包开发
  - Muniu 功能分包
  - OpenClaw 插件分包

Week 17: 集成测试
  - 插件系统集成
  - 微信登录

Week 18: 优化
```

**阶段5：全量测试上线（2 周）**
```
Week 19-20: 测试上线
  - 功能测试
  - 性能优化
  - 上线发布
```

---

## 九、总结

### 9.1 关键决策

| 决策点 | 方案 | 理由 |
|--------|------|------|
| **共享方式** | npm 包 | 独立发布、版本管理 |
| **共享包位置** | Muniu 代码库 | Muniu 先开发 |
| **依赖管理** | pnpm workspace | 开发便利、生产稳定 |
| **版本策略** | 语义化版本 | 清晰的变更追踪 |
| **更新方式** | 自动更新 | 减少手动操作 |

### 9.2 成功要素

1. ✅ **清晰的接口定义**：共享包的 API 设计要稳定
2. ✅ **完善的文档**：使用示例、API 文档
3. ✅ **自动化测试**：确保共享包质量
4. ✅ **版本管理**：语义化版本、CHANGELOG
5. ✅ **团队协作**：定期同步、快速反馈

### 9.3 风险控制

| 风险 | 应对措施 |
|------|----------|
| **共享包 breaking change** | 语义化版本、适配层 |
| **版本冲突** | 锁定版本、定期更新 |
| **调试困难** | 本地 link、watch 模式 |
| **团队协作** | 定期会议、Issue 跟踪 |

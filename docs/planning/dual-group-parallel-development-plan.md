# 双组并行开发架构方案

## 一、应用划分与开发顺序

### 1.1 应用清单

| 应用 | 组别 | 类型 | 说明 |
|------|------|------|------|
| **应用1** | Muniu | Muniu H5 | 纯 Muniu 移动端 |
| **应用4** | OpenClaw | OpenClaw H5 | 纯 OpenClaw 移动端 |
| **应用2** | Muniu | 融合 H5 | Muniu + OpenClaw 融合 |
| **应用5** | OpenClaw | OpenClaw 小程序 | 纯 OpenClaw 小程序 |
| **应用3** | Muniu | 融合小程序 | Muniu + OpenClaw 融合小程序 |

### 1.2 开发顺序

```
┌─────────────────────────────────────────────────────────────┐
│  阶段1：并行开发（4 周）                                     │
├─────────────────────────────────────────────────────────────┤
│  Muniu 组 ─────────────────── OpenClaw 组                   │
│     ↓                            ↓                          │
│  应用1: Muniu H5              应用4: OpenClaw H5             │
│  + 基础共享层                 + 基础共享层                   │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  阶段2：融合开发（5 周）                                     │
├─────────────────────────────────────────────────────────────┤
│  Muniu 组                                                   │
│     ↓                                                        │
│  应用2: Muniu + OpenClaw 融合 H5                             │
│  + 集成 OpenClaw 共享层                                      │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  阶段3：小程序并行（6 周）                                   │
├─────────────────────────────────────────────────────────────┤
│  OpenClaw 组 ──────────────── Muniu 组                      │
│     ↓                            ↓                          │
│  应用5: OpenClaw 小程序        应用3: 融合小程序              │
│  + 小程序共享层                + 集成小程序共享层             │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  阶段4：测试上线（2 周）                                     │
└─────────────────────────────────────────────────────────────┘
```

---

## 二、代码库结构规划

### 2.1 Muniu 代码库结构

```
muniu/
├── packages/                          # 共享包层
│   ├── mobile-shared-core/           # 核心共享层（主）
│   │   ├── package.json              # @muniu/mobile-shared-core
│   │   ├── src/
│   │   │   ├── types/                # 共享类型
│   │   │   │   ├── muniu.ts
│   │   │   │   ├── gateway.ts
│   │   │   │   └── index.ts
│   │   │   │
│   │   │   ├── utils/                # 共享工具
│   │   │   │   ├── storage.ts
│   │   │   │   ├── request.ts
│   │   │   │   ├── logger.ts
│   │   │   │   ├── format.ts
│   │   │   │   └── index.ts
│   │   │   │
│   │   │   ├── config/               # 共享配置
│   │   │   │   ├── endpoints.ts
│   │   │   │   ├── constants.ts
│   │   │   │   └── index.ts
│   │   │   │
│   │   │   └── index.ts
│   │   │
│   │   ├── tsconfig.json
│   │   └── README.md
│   │
│   ├── mobile-shared-h5/            # H5 共享层（应用1,2）
│   │   ├── package.json              # @muniu/mobile-shared-h5
│   │   ├── src/
│   │   │   ├── muniu-api/            # Muniu API 客户端
│   │   │   │   ├── client.ts
│   │   │   │   ├── chat.ts
│   │   │   │   ├── agent.ts
│   │   │   │   ├── workflow.ts
│   │   │   │   └── index.ts
│   │   │   │
│   │   │   ├── stores/               # H5 状态管理
│   │   │   │   ├── muniu.ts
│   │   │   │   └── index.ts
│   │   │   │
│   │   │   ├── ui-components/        # H5 UI 组件
│   │   │   │   ├── chat/
│   │   │   │   │   ├── MessageList.tsx
│   │   │   │   │   ├── ChatMessage.tsx
│   │   │   │   │   ├── ChatInput.tsx
│   │   │   │   │   └── StreamMessage.tsx
│   │   │   │   ├── agent/
│   │   │   │   │   ├── AgentCard.tsx
│   │   │   │   │   └── AgentSelector.tsx
│   │   │   │   ├── workflow/
│   │   │   │   │   ├── WorkflowList.tsx
│   │   │   │   │   └── WorkflowCard.tsx
│   │   │   │   └── layout/
│   │   │   │       ├── TabBar.tsx
│   │   │   │       ├── Header.tsx
│   │   │   │       └── SafeArea.tsx
│   │   │   │
│   │   │   ├── hooks/                # H5 Hooks
│   │   │   │   ├── useAuth.ts
│   │   │   │   ├── useChat.ts
│   │   │   │   ├── useAgent.ts
│   │   │   │   └── index.ts
│   │   │   │
│   │   │   └── index.ts
│   │   │
│   │   ├── tsconfig.json
│   │   └── README.md
│   │
│   └── mobile-shared-miniprogram/   # 小程序共享层（应用3）
│       ├── package.json              # @muniu/mobile-shared-miniprogram
│       ├── src/
│       │   ├── muniu-api/            # Muniu API（小程序适配）
│       │   │   └── index.ts
│       │   │
│       │   ├── stores/               # 小程序状态管理
│       │   │   └── index.ts
│       │   │
│       │   ├── ui-components/        # 小程序 UI 组件
│       │   │   ├── chat/
│       │   │   ├── agent/
│       │   │   ├── workflow/
│       │   │   └── layout/
│       │   │
│       │   ├── hooks/                # 小程序 Hooks
│       │   │   └── index.ts
│       │   │
│       │   ├── services/             # 小程序服务
│       │   │   ├── auth.ts           # 微信登录
│       │   │   └── storage.ts        # 小程序存储
│       │   │
│       │   └── index.ts
│       │
│       ├── tsconfig.json
│       └── README.md
│
├── apps/                             # 应用层
│   ├── mobile-h5/                     # 应用1: Muniu H5
│   │   ├── src/
│   │   │   ├── app/[variants]/       # 路由变体
│   │   │   │   ├── (mobile)/
│   │   │   │   │   ├── chat/         # 聊天页面
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   │   └── layout.tsx
│   │   │   │   │   ├── agents/       # Agent 页面
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   │   └── layout.tsx
│   │   │   │   │   ├── workflow/     # 工作流页面
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   │   └── layout.tsx
│   │   │   │   │   ├── profile/      # 个人中心
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   │   └── layout.tsx
│   │   │   │   │   └── layout.tsx    # 移动端布局
│   │   │   │   ├── layout.tsx        # 根布局
│   │   │   │   └── page.tsx          # 移动/桌面切换
│   │   │   │
│   │   │   ├── lib/
│   │   │   │   └── route-variants.ts # 路由变体工具
│   │   │   │
│   │   │   ├── app/
│   │   │   │   ├── manifest.ts       # PWA Manifest
│   │   │   │   └── sw.ts             # Service Worker
│   │   │   │
│   │   │   └── styles/
│   │   │       └── globals.css
│   │   │
│   │   ├── next.config.ts
│   │   ├── tailwind.config.ts
│   │   └── package.json            # 依赖 @muniu/mobile-shared-h5
│   │
│   ├── mobile-fusion-h5/             # 应用2: 融合 H5
│   │   ├── src/
│   │   │   ├── app/[variants]/
│   │   │   │   ├── (mobile)/
│   │   │   │   │   ├── chat/         # Muniu 聊天
│   │   │   │   │   ├── agents/       # Muniu Agent
│   │   │   │   │   ├── workflow/     # Muniu 工作流
│   │   │   │   │   ├── openclaw/     # ⭐ OpenClaw 集成
│   │   │   │   │   │   ├── nodes/    # 多节点管理
│   │   │   │   │   │   ├── channels/ # 消息通道
│   │   │   │   │   │   └── canvas/   # Canvas 渲染
│   │   │   │   │   ├── profile/
│   │   │   │   │   └── layout.tsx    # 融合布局
│   │   │   │   ├── layout.tsx
│   │   │   │   └── page.tsx
│   │   │   │
│   │   │   ├── lib/
│   │   │   │   └── route-variants.ts
│   │   │   │
│   │   │   ├── app/
│   │   │   │   ├── manifest.ts
│   │   │   │   └── sw.ts
│   │   │   │
│   │   │   └── styles/
│   │   │
│   │   ├── next.config.ts
│   │   ├── tailwind.config.ts
│   │   └── package.json            # 依赖 @muniu/mobile-shared-h5
│   │
│   └── mobile-fusion-miniprogram/   # 应用3: 融合小程序
│       ├── src/
│       │   ├── app.tsx              # 小程序入口
│       │   ├── app.config.ts        # 小程序配置
│       │   │
│       │   ├── pages/               # 主包页面（TabBar）
│       │   │   ├── index/           # 首页（聊天列表）
│       │   │   │   └── index.tsx
│       │   │   ├── openclaw/        # ⭐ OpenClaw 入口
│       │   │   │   └── index.tsx
│       │   │   └── profile/
│       │   │       └── index.tsx
│       │   │
│       │   ├── packages/            # 分包
│       │   │   ├── chat/            # Muniu 聊天
│       │   │   │   ├── pages/
│       │   │   │   │   ├── thread/
│       │   │   │   │   └── new/
│       │   │   │   └── components/
│       │   │   │
│       │   │   ├── agent/           # Muniu Agent
│       │   │   │   ├── pages/
│       │   │   │   │   ├── list/
│       │   │   │   │   ├── detail/
│       │   │   │   │   └── create/
│       │   │   │   └── components/
│       │   │   │
│       │   │   ├── workflow/        # Muniu 工作流
│       │   │   │   ├── pages/
│       │   │   │   └── components/
│       │   │   │
│       │   │   ├── openclaw/        # ⭐ OpenClaw 插件（独立分包）
│       │   │   │   ├── pages/
│       │   │   │   │   ├── nodes/
│       │   │   │   │   ├── channels/
│       │   │   │   │   ├── chat/
│       │   │   │   │   └── canvas/
│       │   │   │   ├── components/
│       │   │   │   └── plugin.ts
│       │   │   │
│       │   │   └── settings/        # 设置
│       │   │       ├── pages/
│       │   │       └── components/
│       │   │
│       │   └── shared/             # 小程序共享层
│       │       ├── store/          # 状态管理
│       │       ├── services/       # API 服务
│       │       ├── hooks/          # Hooks
│       │       └── utils/          # 工具函数
│       │
│       ├── config/
│       │   ├── index.ts
│       │   ├── dev.ts
│       │   └── prod.ts
│       │
│       ├── project.config.json     # 小程序配置
│       ├── project.applet.json
│       └── package.json            # 依赖 @muniu/mobile-shared-miniprogram
│
├── package.json                      # 根配置
├── pnpm-workspace.yaml
├── turbo.json
└── tsconfig.json
```

### 2.2 OpenClaw 代码库结构

```
openclaw/
├── packages/                          # 共享包层
│   ├── mobile-shared-core/           # 核心共享层（主）
│   │   ├── package.json              # @openclaw/mobile-shared-core
│   │   ├── src/
│   │   │   ├── sdk/                  # OpenClaw SDK
│   │   │   │   ├── gateway/
│   │   │   │   │   ├── GatewayClient.ts
│   │   │   │   │   ├── GatewayNodeManager.ts  # 多节点管理
│   │   │   │   │   ├── WebSocketTransport.ts
│   │   │   │   │   └── types.ts
│   │   │   │   ├── agent/
│   │   │   │   │   ├── AgentClient.ts
│   │   │   │   │   └── types.ts
│   │   │   │   ├── canvas/
│   │   │   │   │   ├── CanvasRenderer.ts
│   │   │   │   │   ├── A2UICommands.ts
│   │   │   │   │   └── types.ts
│   │   │   │   ├── channels/
│   │   │   │   │   ├── ChannelManager.ts
│   │   │   │   │   └── types.ts
│   │   │   │   └── index.ts
│   │   │   │
│   │   │   ├── types/                # 共享类型
│   │   │   │   ├── gateway.ts
│   │   │   │   ├── agent.ts
│   │   │   │   ├── canvas.ts
│   │   │   │   ├── channels.ts
│   │   │   │   └── index.ts
│   │   │   │
│   │   │   ├── utils/                # 共享工具
│   │   │   │   ├── event-emitter.ts
│   │   │   │   ├── logger.ts
│   │   │   │   └── index.ts
│   │   │   │
│   │   │   └── index.ts
│   │   │
│   │   ├── tsconfig.json
│   │   └── README.md
│   │
│   ├── mobile-shared-h5/            # H5 共享层（应用4）
│   │   ├── package.json              # @openclaw/mobile-shared-h5
│   │   ├── src/
│   │   │   ├── stores/               # H5 状态管理
│   │   │   │   ├── gateway-nodes.ts  # 多节点状态
│   │   │   │   ├── openclaw.ts
│   │   │   │   └── index.ts
│   │   │   │
│   │   │   ├── ui-components/        # H5 UI 组件
│   │   │   │   ├── gateway/          # 多节点组件
│   │   │   │   │   ├── NodeSelector.tsx
│   │   │   │   │   ├── NodeCard.tsx
│   │   │   │   │   ├── NodeList.tsx
│   │   │   │   │   └── AddNodeModal.tsx
│   │   │   │   ├── channels/
│   │   │   │   │   ├── ChannelList.tsx
│   │   │   │   │   ├── ChannelCard.tsx
│   │   │   │   │   └── ChannelChat.tsx
│   │   │   │   ├── chat/
│   │   │   │   │   ├── MessageList.tsx
│   │   │   │   │   ├── ChatMessage.tsx
│   │   │   │   │   └── ChatInput.tsx
│   │   │   │   ├── canvas/
│   │   │   │   │   └── CanvasView.tsx
│   │   │   │   └── layout/
│   │   │   │       ├── TabBar.tsx
│   │   │   │       ├── Header.tsx
│   │   │   │       └── SafeArea.tsx
│   │   │   │
│   │   │   ├── hooks/                # H5 Hooks
│   │   │   │   ├── useGatewayNodes.ts
│   │   │   │   ├── useChat.ts
│   │   │   │   ├── useAgent.ts
│   │   │   │   └── index.ts
│   │   │   │
│   │   │   └── index.ts
│   │   │
│   │   ├── tsconfig.json
│   │   └── README.md
│   │
│   └── mobile-shared-miniprogram/   # 小程序共享层（应用5）
│       ├── package.json              # @openclaw/mobile-shared-miniprogram
│       ├── src/
│       │   ├── stores/               # 小程序状态管理
│       │   │   └── index.ts
│       │   │
│       │   ├── ui-components/        # 小程序 UI 组件
│       │   │   ├── gateway/
│       │   │   ├── channels/
│       │   │   ├── chat/
│       │   │   ├── canvas/
│       │   │   └── layout/
│       │   │
│       │   ├── hooks/                # 小程序 Hooks
│       │   │   └── index.ts
│       │   │
│       │   ├── services/             # 小程序服务
│       │   │   ├── auth.ts           # 微信登录
│       │   │   └── storage.ts        # 小程序存储
│       │   │
│       │   └── index.ts
│       │
│       ├── tsconfig.json
│       └── README.md
│
├── apps/                             # 应用层
│   ├── mobile-h5/                     # 应用4: OpenClaw H5
│   │   ├── src/
│   │   │   ├── app/[variants]/       # 路由变体
│   │   │   │   ├── (mobile)/
│   │   │   │   │   ├── nodes/         # 多节点管理
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   │   ├── [id]/      # 节点详情
│   │   │   │   │   │   └── add/       # 添加节点
│   │   │   │   │   ├── chat/          # 聊天页面
│   │   │   │   │   ├── agents/        # Agent 页面
│   │   │   │   │   ├── channels/      # 消息通道
│   │   │   │   │   ├── canvas/        # Canvas 渲染
│   │   │   │   │   ├── settings/      # 设置
│   │   │   │   │   └── layout.tsx
│   │   │   │   ├── layout.tsx
│   │   │   │   └── page.tsx
│   │   │   │
│   │   │   ├── lib/
│   │   │   │   └── route-variants.ts
│   │   │   │
│   │   │   ├── app/
│   │   │   │   ├── manifest.ts
│   │   │   │   └── sw.ts
│   │   │   │
│   │   │   └── styles/
│   │   │
│   │   ├── next.config.ts
│   │   ├── tailwind.config.ts
│   │   └── package.json            # 依赖 @openclaw/mobile-shared-h5
│   │
│   └── mobile-miniprogram/           # 应用5: OpenClaw 小程序
│       ├── src/
│       │   ├── app.tsx
│       │   ├── app.config.ts
│       │   │
│       │   ├── pages/               # 主包页面（TabBar）
│       │   │   ├── index/           # 首页（节点列表）
│       │   │   │   └── index.tsx
│       │   │   ├── chat/            # 聊天
│       │   │   │   └── index.tsx
│       │   │   └── profile/         # 个人中心
│       │   │       └── index.tsx
│       │   │
│       │   ├── packages/            # 分包
│       │   │   ├── nodes/           # 节点管理
│       │   │   │   ├── pages/
│       │   │   │   │   ├── list/
│       │   │   │   │   ├── add/
│       │   │   │   │   └── detail/
│       │   │   │   └── components/
│       │   │   │
│       │   │   ├── channels/        # 消息通道
│       │   │   │   ├── pages/
│       │   │   │   └── components/
│       │   │   │
│       │   │   ├── agents/          # Agent
│       │   │   │   ├── pages/
│       │   │   │   └── components/
│       │   │   │
│       │   │   ├── canvas/          # Canvas 渲染
│       │   │   │   └── components/
│       │   │   │
│       │   │   └── settings/        # 设置
│       │   │       ├── pages/
│       │   │       └── components/
│       │   │
│       │   └── shared/             # 小程序共享层
│       │       ├── store/
│       │       ├── services/
│       │       ├── hooks/
│       │       └── utils/
│       │
│       ├── config/
│       │   ├── index.ts
│       │   ├── dev.ts
│       │   └── prod.ts
│       │
│       ├── project.config.json
│       ├── project.applet.json
│       └── package.json            # 依赖 @openclaw/mobile-shared-miniprogram
│
└── package.json
```

---

## 三、代码共享策略

### 3.1 阶段1：并行开发（各自独立）

**阶段1特点：**
- 两个代码库完全独立开发
- 各自建立自己的共享层
- 无交叉依赖

```
┌─────────────────────┐         ┌─────────────────────┐
│   Muniu 代码库       │         │  OpenClaw 代码库     │
├─────────────────────┤         ├─────────────────────┤
│ @muniu/              │         │ @openclaw/           │
│   mobile-shared-core│         │   mobile-shared-core│
│   mobile-shared-h5  │         │   mobile-shared-h5  │
│                     │         │                     │
│ 应用1: Muniu H5     │         │ 应用4: OpenClaw H5   │
└─────────────────────┘         └─────────────────────┘
```

### 3.2 阶段2：融合开发（引入 OpenClaw 功能）

**阶段2特点：**
- Muniu 需要引入 OpenClaw SDK
- 通过 npm 包方式集成

**方案A：使用 OpenClaw 发布的 npm 包**
```bash
# Muniu 代码库安装 OpenClaw SDK
pnpm add @openclaw/mobile-shared-core@latest
```

**方案B：直接复制代码（如果不想发布到 npm）**
```bash
# Muniu 代码库
mkdir -p packages/mobile-shared-h5/src/openclaw-sdk
# 从 OpenClaw 代码库复制 SDK 代码
cp -r ../openclaw/packages/mobile-shared-core/src/sdk ./packages/mobile-shared-h5/src/openclaw-sdk
```

**推荐方案A**，因为：
- ✅ 版本化管理
- ✅ 独立发布
- ✅ 代码物理分离

### 3.3 阶段3：小程序并行开发

**阶段3特点：**
- 各自开发小程序共享层
- 融合小程序需要集成 OpenClaw 功能

**Muniu 融合小程序：**
```bash
# 安装 OpenClaw SDK
pnpm add @openclaw/mobile-shared-core@latest

# 使用 OpenClaw 组件
import { gatewayNodeManager } from '@openclaw/mobile-shared-core';
```

**OpenClaw 小程序：**
```bash
# 使用自己的 SDK
import { gatewayNodeManager } from '@openclaw/mobile-shared-core';
```

---

## 四、依赖关系图

### 4.1 包依赖关系

```
┌─────────────────────────────────────────────────────────────┐
│                    npm 生态系统                              │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  @muniu/                                  @openclaw/        │
│    ├── mobile-shared-core                    ├── mobile-shared-core
│    ├── mobile-shared-h5                      ├── mobile-shared-h5
│    └── mobile-shared-miniprogram             └── mobile-shared-miniprogram
│                                                             │
│  依赖关系（虚线表示跨代码库依赖）：                          │
│  ┌─────────────────┐                    ┌─────────────────┐  │
│  │ Muniu 融合 H5    │────────────────────→│ OpenClaw Core   │  │
│  └─────────────────┘                    └─────────────────┘  │
│  ┌─────────────────┐                    ┌─────────────────┐  │
│  │ Muniu 融合小程序 │────────────────────→│ OpenClaw Core   │  │
│  └─────────────────┘                    └─────────────────┘  │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 4.2 应用依赖

```
应用1: Muniu H5
  └── @muniu/mobile-shared-h5

应用2: Muniu 融合 H5
  ├── @muniu/mobile-shared-h5
  └── @openclaw/mobile-shared-core ⭐ 跨代码库

应用3: Muniu 融合小程序
  ├── @muniu/mobile-shared-miniprogram
  └── @openclaw/mobile-shared-core ⭐ 跨代码库

应用4: OpenClaw H5
  └── @openclaw/mobile-shared-h5

应用5: OpenClaw 小程序
  └── @openclaw/mobile-shared-miniprogram
```

---

## 五、详细开发步骤

### 5.1 阶段1：并行开发（Week 1-4）

#### Muniu 组

**Week 1: 核心共享层**
```yaml
任务:
  - 创建 packages/mobile-shared-core
    ├── 类型定义（muniu.ts, gateway.ts）
    ├── 工具函数（storage, request, logger）
    └── 配置（endpoints, constants）

  - 创建 packages/mobile-shared-h5
    ├── Muniu API 客户端
    ├── 状态管理
    └── 基础 UI 组件
```

**Week 2-3: Muniu H5 开发**
```yaml
任务:
  - 搭建 apps/mobile-h5
  - 实现路由变体系统
  - 开发页面
    ├── 聊天页面
    ├── Agent 页面
    ├── 工作流页面
    └── 个人中心
  - 配置 PWA
```

**Week 4: 测试发布**
```yaml
任务:
  - 集成测试
  - 发布 @muniu/mobile-shared-core@1.0.0
  - 发布 @muniu/mobile-shared-h5@1.0.0
  - 部署 Muniu H5
```

#### OpenClaw 组

**Week 1: 核心共享层**
```yaml
任务:
  - 创建 packages/mobile-shared-core
    ├── OpenClaw SDK
    │   ├── GatewayClient
    │   ├── GatewayNodeManager (多节点管理)
    │   └── WebSocketTransport
    ├── AgentClient
    ├── CanvasRenderer
    └── ChannelManager
```

**Week 2-3: OpenClaw H5 开发**
```yaml
任务:
  - 搭建 apps/mobile-h5
  - 实现路由变体系统
  - 开发页面
    ├── 多节点管理页面 ⭐
    ├── 聊天页面
    ├── Agent 页面
    ├── 消息通道页面
    ├── Canvas 渲染页面
    └── 设置页面
  - 配置 PWA
```

**Week 4: 测试发布**
```yaml
任务:
  - 集成测试
  - 发布 @openclaw/mobile-shared-core@1.0.0
  - 发布 @openclaw/mobile-shared-h5@1.0.0
  - 部署 OpenClaw H5
```

---

### 5.2 阶段2：融合开发（Week 5-9）

**Muniu 组开发融合 H5**

**Week 5: 集成准备**
```yaml
任务:
  - 安装 OpenClaw SDK
    pnpm add @openclaw/mobile-shared-core@latest

  - 创建集成层
    ├── packages/mobile-shared-h5/src/openclaw/
    │   ├── adapter.ts           # 适配器
    │   └── index.ts
    └── 扩展状态管理
        ├── stores/fusion.ts     # 融合状态
        └── stores/gateway-nodes.ts
```

**Week 6-8: 融合 H5 开发**
```yaml
任务:
  - 搭建 apps/mobile-fusion-h5
  - 开发 OpenClaw 集成页面
    ├── nodes/                   # 多节点管理
    ├── channels/                # 消息通道
    └── canvas/                  # Canvas 渲染
  - 开发融合导航
  - 数据流打通
  - 测试集成
```

**Week 9: 测试优化**
```yaml
任务:
  - 集成测试
  - 性能优化
  - 上线部署
```

---

### 5.3 阶段3：小程序并行（Week 10-15）

#### OpenClaw 组（应用5）

**Week 10-11: 小程序共享层**
```yaml
任务:
  - 创建 packages/mobile-shared-miniprogram
    ├── 小程序状态管理
    ├── 小程序 UI 组件（Taro 适配）
    ├── 小程序 Hooks
    └── 小程序服务（微信登录、存储）
```

**Week 12-14: OpenClaw 小程序开发**
```yaml
任务:
  - 搭建 apps/mobile-miniprogram
  - 开发主包页面
    ├── 首页（节点列表）
    ├── 聊天
    └── 个人中心
  - 开发分包
    ├── nodes/                   # 节点管理
    ├── channels/                # 消息通道
    ├── agents/                  # Agent
    ├── canvas/                  # Canvas
    └── settings/                # 设置
  - 微信登录集成
```

**Week 15: 测试优化**
```yaml
任务:
  - 小程序真机测试
  - 性能优化
  - 提交审核
```

#### Muniu 组（应用3）

**Week 10-11: 小程序共享层**
```yaml
任务:
  - 创建 packages/mobile-shared-miniprogram
    ├── Muniu API（小程序适配）
    ├── 小程序状态管理
    ├── 小程序 UI 组件
    └── 小程序服务
```

**Week 12-14: 融合小程序开发**
```yaml
任务:
  - 安装 OpenClaw SDK
    pnpm add @openclaw/mobile-shared-core@latest

  - 搭建 apps/mobile-fusion-miniprogram
  - 开发主包页面
    ├── 首页（聊天列表）
    ├── OpenClaw 入口
    └── 个人中心
  - 开发分包
    ├── chat/                    # Muniu 聊天
    ├── agent/                   # Muniu Agent
    ├── workflow/                # Muniu 工作流
    ├── openclaw/                # ⭐ OpenClaw 插件（独立分包）
    │   ├── nodes/
    │   ├── channels/
    │   └── canvas/
    └── settings/
  - 微信登录集成
```

**Week 15: 测试优化**
```yaml
任务:
  - 小程序真机测试
  - 性能优化
  - 提交审核
```

---

### 5.4 阶段4：全量测试上线（Week 16-17）

```yaml
Week 16:
  - 5 个应用全量功能测试
  - 跨应用测试
  - 性能优化
  - 安全审计

Week 17:
  - Bug 修复
  - 文档完善
  - 上线发布
```

---

## 六、代码同步机制

### 6.1 版本管理策略

**OpenClaw Core SDK 版本：**
```
@openclaw/mobile-shared-core@1.0.0  # 初始版本（阶段1）
@openclaw/mobile-shared-core@1.1.0  # 小程序适配（阶段3）
```

**依赖锁定：**
```json
// muniu/apps/mobile-fusion-h5/package.json
{
  "dependencies": {
    "@openclaw/mobile-shared-core": "^1.0.0"  // 锁定大版本
  }
}
```

### 6.2 本地开发调试

**开发时使用本地链接：**
```bash
# 在 openclaw 代码库
cd packages/mobile-shared-core
pnpm build
pnpm link --global

# 在 muniu 代码库
cd apps/mobile-fusion-h5
pnpm link --global @openclaw/mobile-shared-core
pnpm dev
```

### 6.3 CI/CD 自动化

**OpenClaw 发布后自动触发 Muniu 构建：**
```yaml
# openclaw/.github/workflows/publish.yml
- name: Publish to npm
  run: pnpm publish

- name: Trigger Muniu rebuild
  run: |
    curl -X POST \
      https://api.github.com/repos/muniu-org/muniu/dispatches \
      -d '{"ref":"main"}'
```

---

## 七、包命名规范

### 7.1 完整包列表

**Muniu 代码库：**
| 包名 | 说明 | 应用 |
|------|------|------|
| `@muniu/mobile-shared-core` | 核心共享层 | 全部 |
| `@muniu/mobile-shared-h5` | H5 共享层 | 1, 2 |
| `@muniu/mobile-shared-miniprogram` | 小程序共享层 | 3 |

**OpenClaw 代码库：**
| 包名 | 说明 | 应用 |
|------|------|------|
| `@openclaw/mobile-shared-core` | OpenClaw SDK | 全部 |
| `@openclaw/mobile-shared-h5` | H5 共享层 | 4 |
| `@openclaw/mobile-shared-miniprogram` | 小程序共享层 | 5 |

### 7.2 导出路径

```typescript
// Muniu 包导出
@muniu/mobile-shared-core
  ├── /types           # 类型
  ├── /utils           # 工具
  └── /config          # 配置

@muniu/mobile-shared-h5
  ├── /muniu-api       # Muniu API
  ├── /stores          # 状态管理
  ├── /ui-components   # UI 组件
  └── /hooks           # Hooks

@muniu/mobile-shared-miniprogram
  ├── /muniu-api
  ├── /stores
  ├── /ui-components
  ├── /hooks
  └── /services

// OpenClaw 包导出
@openclaw/mobile-shared-core
  ├── /sdk             # OpenClaw SDK
  │   ├── /gateway
  │   ├── /agent
  │   ├── /canvas
  │   └── /channels
  ├── /types
  └── /utils

@openclaw/mobile-shared-h5
  ├── /stores
  ├── /ui-components
  └── /hooks

@openclaw/mobile-shared-miniprogram
  ├── /stores
  ├── /ui-components
  ├── /hooks
  └── /services
```

---

## 八、团队协作

### 8.1 团队分工

```
Muniu 组 (3-4 人)
  ├── 前端开发 x2
  │   ├── 应用1: Muniu H5
  │   └── 应用2+3: 融合应用
  └── 共享层维护 x1
      ├── mobile-shared-core
      ├── mobile-shared-h5
      └── mobile-shared-miniprogram

OpenClaw 组 (3-4 人)
  ├── 前端开发 x2
  │   ├── 应用4: OpenClaw H5
  │   └── 应用5: OpenClaw 小程序
  └── SDK 开发 x1-2
      ├── mobile-shared-core (SDK)
      ├── mobile-shared-h5
      └── mobile-shared-miniprogram
```

### 8.2 协作流程

```
阶段1: 并行开发（无交叉）
  Muniu 组 ──────────── OpenClaw 组
  各自开发              各自开发

阶段2: 融合开发（Muniu 依赖 OpenClaw）
  Muniu 组 ────────────→ OpenClaw 组
  安装 SDK              提供 SDK
  反馈问题              修复 Bug

阶段3: 小程序并行（再次依赖）
  Muniu 组 ────────────→ OpenClaw 组
  安装 SDK              使用 SDK
```

### 8.3 同步会议

```
每周一：技术同步会（30分钟）
  ├── 回顾上周进度
  ├── 讨论接口变更
  └── 规划本周任务

每周三：问题协调会（按需）
  ├── 解决跨代码库问题
  └── 协调版本发布

每周五：进度汇报（15分钟）
  └── 确认各应用进度
```

---

## 九、总时间线（17 周）

```
Week 1-4:   阶段1 - 并行开发
            Muniu: 应用1
            OpenClaw: 应用4

Week 5-9:   阶段2 - 融合开发
            Muniu: 应用2

Week 10-15: 阶段3 - 小程序并行
            Muniu: 应用3
            OpenClaw: 应用5

Week 16-17: 阶段4 - 测试上线
            全量测试、优化、发布
```

---

## 十、风险控制

### 10.1 依赖风险

**风险：** OpenClaw SDK 破坏性变更影响 Muniu

**应对：**
- 语义化版本管理
- 提供适配层
- 锁定版本号

### 10.2 协作风险

**风险：** 两组进度不一致

**应对：**
- 定期同步会议
- 接口先行设计
- Mock 数据并行开发

### 10.3 质量风险

**风险：** 共享包 Bug 影响多个应用

**应对：**
- 完善的单元测试
- 集成测试覆盖
- 灰度发布

# Liuma 项目文档阅读指南

> 本指南帮助你快速找到所需的文档，了解项目结构和当前开发状态。

---

## 📚 文档目录导航

```
docs/
├── mobile-h5/          (11篇)  Mobile H5 实现相关
├── openclaw/           (6篇)   OpenClaw 相关
├── architecture/       (5篇)   架构设计
├── code-structure/     (3篇)   代码结构
├── tips-guides/        (10篇)  技巧指南
├── guides/             (3篇)   通用指南
├── auth/               (2篇)   认证集成
├── planning/           (2篇)   开发计划
├── database/           (1篇)   数据库
└── storage/            (1篇)   存储配置
```

---

## 📱 Mobile H5 实现 (11篇)

**状态**: ✅ 核心功能 100% 完成

| 文档 | 说明 |
|------|------|
| **[final-completion.md](./mobile-h5/final-completion.md)** | 完成总结（设备检测、微信登录、PWA） |
| **[status.md](./mobile-h5/status.md)** | 实现状态概览 |
| **[testing-guide.md](./mobile-h5/testing-guide.md)** | 测试指南 |
| **[pc-mobile-explanation.md](./mobile-h5/pc-mobile-explanation.md)** | PC/移动端架构说明 |
| **[device-detection.md](./mobile-h5/device-detection.md)** | 设备检测实现 |
| **[wechat-pwa.md](./mobile-h5/wechat-pwa.md)** | 微信登录与 PWA |
| **[implementation-summary.md](./mobile-h5/implementation-summary.md)** | 实现总结 |
| **[implementation-test-plan.md](./mobile-h5/implementation-test-plan.md)** | 实现与测试计划 |
| **[deployment.md](./mobile-h5/deployment.md)** | 部署验证 |
| **[routing-fix.md](./mobile-h5/routing-fix.md)** | 路由修复 |
| **[settings.md](./mobile-h5/settings.md)** | 设置实现 |

---

## 🎨 OpenClaw 相关 (6篇)

| 文档 | 说明 |
|------|------|
| **[multiuser-architecture.md](./openclaw/multiuser-architecture.md)** | 多用户架构 |
| **[mobile-clients-design.md](./openclaw/mobile-clients-design.md)** | 移动端客户端设计 |
| **[muniu-solutions-comparison.md](./openclaw/muniu-solutions-comparison.md)** | 方案对比 |
| **[muniu-miniprogram-fusion.md](./openclaw/muniu-miniprogram-fusion.md)** | 小程序融合 |
| **[auth-reuse-lobechat.md](./openclaw/auth-reuse-lobechat.md)** | 认证复用方案 |
| **[shared-auth-with-muniu.md](./openclaw/shared-auth-with-muniu.md)** | 共享认证 |

---

## 🏗️ 架构设计 (5篇)

| 文档 | 说明 |
|------|------|
| **[muniu-project.md](./architecture/muniu-project.md)** | Muniu 项目架构 |
| **[multi-deployment.md](./architecture/multi-deployment.md)** | 多部署架构 |
| **[mobile-architecture.md](./architecture/mobile-architecture.md)** | 移动端架构（借鉴 LobeChat） |
| **[unified-mobile.md](./architecture/unified-mobile.md)** | 统一移动端架构 |
| **[muniu-mobile-migration.md](./architecture/muniu-mobile-migration.md)** | Muniu 移动端迁移 |

---

## 📦 代码结构 (3篇)

| 文档 | 说明 |
|------|------|
| **[lobecode-based.md](./code-structure/lobecode-based.md)** | 基于 LobeChat 的结构 |
| **[phase-based.md](./code-structure/phase-based.md)** | 分阶段结构 |
| **[simplified.md](./code-structure/simplified.md)** | 简化结构 |

---

## 🛠️ 技巧指南 (10篇)

| 文档 | 说明 |
|------|------|
| **[adding-openAI-like-providers.md](./tips-guides/adding-openAI-like-providers.md)** | 添加 OpenAI 风格 Provider |
| **[vercel.md](./tips-guides/vercel.md)** | Vercel 部署 |
| **[mcp-oauth-flow.md](./tips-guides/mcp-oauth-flow.md)** | MCP OAuth 流程 |
| **[docker.md](./tips-guides/docker.md)** | Docker 使用 |
| **[mcp-server-setup-and-tool-testing.md](./tips-guides/mcp-server-setup-and-tool-testing.md)** | MCP 服务器设置 |
| **[file-storage.md](./tips-guides/file-storage.md)** | 文件存储 |
| **[temporary_chat.md](./tips-guides/temporary_chat.md)** | 临时对话 |
| **[e2e-testing-guide.md](./tips-guides/e2e-testing-guide.md)** | E2E 测试 |
| **[oauth.md](./tips-guides/oauth.md)** | OAuth 配置 |
| **[system-prompts-and-customization.md](./tips-guides/system-prompts-and-customization.md)** | 系统提示词定制 |

---

## 📖 通用指南 (3篇)

| 文档 | 说明 |
|------|------|
| **[glossary.zh-CN.md](./guides/glossary.zh-CN.md)** | 术语表（中文） |
| **[glossary.md](./guides/glossary.md)** | Glossary (English) |
| **[design-docs.md](./guides/design-docs.md)** | 设计文档指南 |

---

## 🔐 认证与集成 (2篇)

| 文档 | 说明 |
|------|------|
| **[shared-server.md](./auth/shared-server.md)** | Muniu 作为共享认证服务器 |
| **[troubleshooting.md](./auth/troubleshooting.md)** | 认证问题排查 |

---

## 📋 开发计划 (2篇)

| 文档 | 说明 |
|------|------|
| **[phased-development-strategy.md](./planning/phased-development-strategy.md)** | 分阶段开发策略 |
| **[dual-group-parallel.md](./planning/dual-group-parallel.md)** | 双组并行计划 |

---

## 🗄️ 数据库与存储 (2篇)

| 文档 | 说明 |
|------|------|
| **[migration-strategy.md](./database/migration-strategy.md)** | 数据库迁移策略 |
| **[s3-setup.md](./storage/s3-setup.md)** | S3 存储配置 |

---

## 📖 推荐阅读顺序

### 对于新加入的开发者

```
1. guides/glossary.zh-CN.md
   └─ 了解项目术语

2. mobile-h5/status.md
   └─ 了解当前实现状态

3. mobile-h5/pc-mobile-explanation.md
   └─ 理解 PC/移动端架构

4. mobile-h5/testing-guide.md
   └─ 学习如何测试
```

### 对于架构师/技术负责人

```
1. architecture/muniu-project.md
   └─ 项目整体架构

2. planning/phased-development-strategy.md
   └─ 开发策略

3. architecture/mobile-architecture.md
   └─ 移动端架构设计
```

### 对于需要部署的运维人员

```
1. mobile-h5/deployment.md
   └─ 部署验证

2. mobile-h5/final-completion.md
   └─ 环境变量配置

3. tips-guides/vercel.md 或 tips-guides/docker.md
   └─ 部署平台指南
```

---

## 📊 项目当前状态

```
分支: feature/mobile-h5
状态: ✅ 核心功能 100% 完成

已完成:
  ✅ 移动端所有页面（首页、聊天、Agent、个人中心）
  ✅ 设备检测自动重定向
  ✅ 微信登录集成
  ✅ PWA 配置
  ✅ 代码共享率 95%+

待完成（可选）:
  ⚠️ 移动端专属 UI 优化
  ⚠️ 手势操作（滑动删除等）
```

---

## 🔗 相关资源

- **代码库**: `/home/ubuntu/proj/liuma`
- **当前分支**: `feature/mobile-h5`
- **主分支**: `main`
- **测试文件**: `tests/mobile/`

---

## 📝 文档维护

- 请在修改功能时同步更新相关文档
- 新功能请添加到对应分类
- 过时文档请及时归档或删除

---

**最后更新**: 2026-02-26
**文档总数**: 44 篇

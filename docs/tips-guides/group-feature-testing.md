# 分组功能测试验收指南

本文档提供了完整的分组功能测试步骤，帮助您验证智能体按分组显示的功能是否正常工作。

## 📋 前置条件

### 1. 环境准备

确保您已经：
- ✅ 安装了 Node.js 和 pnpm
- ✅ 配置了 PostgreSQL 数据库
- ✅ 设置了必要的环境变量（`.env` 文件）

### 2. 数据库迁移

首先需要应用数据库迁移，创建 `group` 表和更新 `agent` 表：

```bash
# 应用数据库迁移
pnpm db:migrate
```

迁移成功后，您应该看到：
- ✅ `group` 表已创建
- ✅ `agent` 表新增了 `group_id` 字段

### 3. 启动应用

```bash
# 开发模式启动
pnpm dev

# 或生产模式
pnpm build:local && pnpm start
```

应用启动后，访问 `http://localhost:3000`

---

## 🧪 测试步骤

### 阶段 1: API 测试（使用 curl 或 Postman）

#### 1.1 创建分组

```bash
# 创建根分组
curl -X POST http://localhost:3000/api/group \
  -H "Content-Type: application/json" \
  -H "Cookie: your-session-cookie" \
  -d '{
    "name": "流量部门",
    "description": "负责流量获取的部门",
    "icon": "TrendingUp",
    "order": "1"
  }'

# 创建子分组
curl -X POST http://localhost:3000/api/group \
  -H "Content-Type: application/json" \
  -H "Cookie: your-session-cookie" \
  -d '{
    "name": "文案编导组",
    "description": "文案和内容创作组",
    "icon": "FileText",
    "parentId": "父分组ID",
    "order": "1"
  }'
```

**预期结果：**
- ✅ 返回创建的分组对象，包含 `id`、`name`、`icon` 等字段
- ✅ 状态码为 200

#### 1.2 获取分组树

```bash
curl -X GET http://localhost:3000/api/group \
  -H "Cookie: your-session-cookie"
```

**预期结果：**
- ✅ 返回树形结构的分组列表
- ✅ 子分组嵌套在父分组的 `children` 数组中
- ✅ 每个分组包含 `agentCount` 字段（智能体数量）

#### 1.3 更新分组

```bash
curl -X PUT http://localhost:3000/api/group/{group-id} \
  -H "Content-Type: application/json" \
  -H "Cookie: your-session-cookie" \
  -d '{
    "name": "更新后的分组名",
    "icon": "Users"
  }'
```

**预期结果：**
- ✅ 返回更新后的分组对象
- ✅ 状态码为 200

#### 1.4 删除分组

```bash
curl -X DELETE http://localhost:3000/api/group/{group-id} \
  -H "Cookie: your-session-cookie"
```

**预期结果：**
- ✅ 状态码为 204（无内容）
- ✅ 如果分组有子分组，应返回 400 错误

---

### 阶段 2: 数据库验证

#### 2.1 检查表结构

```sql
-- 检查 group 表
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'group';

-- 检查 agent 表的 group_id 字段
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'agent' AND column_name = 'group_id';
```

**预期结果：**
- ✅ `group` 表包含：id, name, description, icon, parent_id, order, created_at, updated_at
- ✅ `agent` 表包含 `group_id` 字段（可为空）

#### 2.2 验证外键约束

```sql
-- 检查外键约束
SELECT 
    tc.constraint_name, 
    tc.table_name, 
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND (tc.table_name = 'group' OR tc.table_name = 'agent');
```

**预期结果：**
- ✅ `group.parent_id` → `group.id` (自引用)
- ✅ `agent.group_id` → `group.id`

---

### 阶段 3: 前端 UI 测试

#### 3.1 登录应用

1. 访问 `http://localhost:3000`
2. 登录您的账户

#### 3.2 创建测试数据

**创建分组：**

由于目前还没有分组管理界面，您需要：
1. 使用 API 创建分组（见阶段 1.1）
2. 或直接在数据库中插入测试数据：

```sql
-- 插入根分组
INSERT INTO "group" (id, name, description, icon, "order", created_at, updated_at)
VALUES 
  (gen_random_uuid(), '流量部门', '负责流量获取', 'TrendingUp', '1', NOW(), NOW()),
  (gen_random_uuid(), '增长获客部门', '负责增长和获客', 'Users', '2', NOW(), NOW());

-- 插入子分组（需要先获取父分组ID）
INSERT INTO "group" (id, name, description, icon, parent_id, "order", created_at, updated_at)
VALUES 
  (gen_random_uuid(), '文案编导组', '文案和内容创作', 'FileText', '父分组ID', '1', NOW(), NOW()),
  (gen_random_uuid(), '直播增长组', '直播增长相关', 'Video', '父分组ID', '2', NOW(), NOW());
```

**创建智能体并分配分组：**

1. 在应用中创建几个智能体
2. 使用 API 或数据库更新智能体的 `group_id`：

```sql
-- 更新智能体到指定分组
UPDATE agent 
SET group_id = '分组ID' 
WHERE name = '智能体名称';
```

或使用 API：

```bash
curl -X PUT http://localhost:3000/api/agent/{agent-id} \
  -H "Content-Type: application/json" \
  -H "Cookie: your-session-cookie" \
  -d '{
    "groupId": "分组ID"
  }'
```

#### 3.3 验证左侧菜单显示

1. **检查分组树形结构：**
   - ✅ 左侧菜单应显示分组树
   - ✅ 父分组可以展开/折叠
   - ✅ 子分组嵌套在父分组下
   - ✅ 分组图标正确显示

2. **检查智能体分组：**
   - ✅ 智能体显示在对应的分组下
   - ✅ 分组显示智能体数量（如：`(3)`）
   - ✅ 未分组的智能体显示在"未分组"分类下

3. **检查交互功能：**
   - ✅ 点击分组可以展开/折叠
   - ✅ 点击智能体可以正常使用
   - ✅ 智能体的下拉菜单（三个点）正常工作

#### 3.4 测试多级分组

创建三级分组结构：
```
流量部门
  └─ 文案编导组
      └─ 内容创作组
```

**验证：**
- ✅ 三级分组正确嵌套显示
- ✅ 每一级都可以独立展开/折叠
- ✅ 智能体显示在最深层分组下

#### 3.5 测试空分组

**场景：**
- 创建没有智能体的分组

**验证：**
- ✅ 空分组仍然显示在菜单中
- ✅ 空分组显示数量为 `(0)` 或不显示数量
- ✅ 空分组可以正常展开（显示为空）

---

### 阶段 4: 边界情况测试

#### 4.1 删除有智能体的分组

```bash
# 尝试删除包含智能体的分组
curl -X DELETE http://localhost:3000/api/group/{group-id}
```

**预期结果：**
- ✅ 分组被删除
- ✅ 该分组下的智能体的 `group_id` 被设置为 `null`
- ✅ 这些智能体移动到"未分组"分类

#### 4.2 删除有子分组的父分组

```bash
# 尝试删除包含子分组的父分组
curl -X DELETE http://localhost:3000/api/group/{parent-group-id}
```

**预期结果：**
- ✅ 返回 400 错误："Cannot delete group with child groups"
- ✅ 分组未被删除

#### 4.3 循环引用测试

```sql
-- 尝试创建循环引用（应该被数据库约束阻止）
UPDATE "group" SET parent_id = '自己的ID' WHERE id = '自己的ID';
```

**预期结果：**
- ✅ 数据库外键约束阻止循环引用
- ✅ 或应用层验证阻止

#### 4.4 大量数据测试

创建：
- 10+ 个分组
- 50+ 个智能体
- 多级嵌套（3-4 层）

**验证：**
- ✅ 菜单加载性能正常
- ✅ 展开/折叠响应流畅
- ✅ 没有明显的性能问题

---

### 阶段 5: 浏览器控制台检查

打开浏览器开发者工具（F12），检查：

1. **网络请求：**
   - ✅ `/api/group` 请求成功
   - ✅ `/api/agent` 请求包含 `group` 信息
   - ✅ 没有 404 或 500 错误

2. **控制台错误：**
   - ✅ 没有 JavaScript 错误
   - ✅ 没有 React 警告

3. **数据格式：**
   ```javascript
   // 在控制台检查数据结构
   fetch('/api/group')
     .then(r => r.json())
     .then(console.log)
   ```

---

## ✅ 验收清单

### 功能完整性
- [ ] 可以创建分组（根分组和子分组）
- [ ] 可以更新分组信息
- [ ] 可以删除分组（无子分组时）
- [ ] 智能体可以分配到分组
- [ ] 左侧菜单正确显示分组树
- [ ] 分组可以展开/折叠
- [ ] 未分组智能体正确显示

### 数据完整性
- [ ] 数据库表结构正确
- [ ] 外键约束正常工作
- [ ] 删除分组时智能体正确处理
- [ ] 分组树形结构正确

### 用户体验
- [ ] 界面响应流畅
- [ ] 图标正确显示
- [ ] 分组数量正确显示
- [ ] 交互逻辑符合预期

### 错误处理
- [ ] 删除有子分组的父分组时正确提示错误
- [ ] 无效数据时正确提示
- [ ] 网络错误时正确处理

---

## 🐛 常见问题排查

### 问题 1: 迁移失败

**症状：** `pnpm db:migrate` 报错

**解决方案：**
```bash
# 检查数据库连接
# 确认 .env 中的 POSTGRES_URL 正确

# 手动检查迁移文件
cat src/lib/db/migrations/pg/0015_add_group_table.sql

# 如果表已存在，可能需要先删除
# 注意：这会删除所有数据！
pnpm db:reset
```

### 问题 2: 分组不显示

**症状：** 左侧菜单没有显示分组

**排查步骤：**
1. 检查浏览器控制台是否有错误
2. 检查网络请求 `/api/group` 是否成功
3. 检查数据库中是否有分组数据
4. 检查组件是否正确导入 `useGroups` hook

### 问题 3: 智能体没有分组

**症状：** 所有智能体都在"未分组"下

**排查步骤：**
1. 检查智能体的 `group_id` 是否正确设置
2. 检查 API 返回的数据是否包含 `group` 字段
3. 检查 `agent-repository.pg.ts` 中的 JOIN 是否正确

### 问题 4: 分组图标不显示

**症状：** 分组名称显示但图标不显示

**排查步骤：**
1. 检查分组数据中的 `icon` 字段
2. 确认图标名称是有效的 lucide-react 图标名
3. 检查 `getIconComponent` 函数是否正确处理图标名

---

## 📝 测试报告模板

完成测试后，可以填写以下报告：

```
测试日期：__________
测试人员：__________
测试环境：__________

功能测试结果：
- 创建分组：✅/❌
- 更新分组：✅/❌
- 删除分组：✅/❌
- 分组树显示：✅/❌
- 智能体分组：✅/❌
- 多级分组：✅/❌

发现的问题：
1. 
2. 
3. 

建议改进：
1. 
2. 
```

---

## 🎯 下一步

测试通过后，可以考虑：

1. **添加分组管理界面：**
   - 创建/编辑/删除分组的 UI
   - 拖拽排序功能
   - 图标选择器

2. **智能体创建/编辑表单：**
   - 添加分组选择下拉框
   - 支持在创建时直接分配分组

3. **权限控制：**
   - 某些分组仅特定用户可见
   - 分组级别的权限管理

---

祝测试顺利！如有问题，请查看控制台错误信息或联系开发团队。

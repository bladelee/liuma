# 认证问题诊断指南

## 问题描述
- ✅ 注册后可以正常使用
- ❌ 再次登录时提示密码错误

## 可能的原因和解决方案

### 1. 邮箱大小写不一致 ⭐ 最可能

**问题**: Better Auth 在存储邮箱时可能转换为小写，但登录时使用了原始大小写。

**检查方法**:
```bash
# 注册时使用的邮箱
test@example.com

# 尝试用小写登录
test@example.com  # ✅ 这应该可以工作
```

**解决**: 注册和登录时使用完全相同的大小写。

---

### 2. 浏览器自动填充错误

**问题**: 浏览器保存了旧的或错误的密码。

**解决**:
1. 在登录页面点击密码输入框
2. 清除浏览器自动填充的密码
3. 手动输入正确的密码
4. 或者：在密码输入框右键 → "不自动填充此表单"

---

### 3. Better Auth 配置问题

**检查配置**:
```bash
# 确认环境变量正确设置
echo $BETTER_AUTH_URL
echo $BETTER_AUTH_SECRET

# 应该看到：
# BETTER_AUTH_URL=http://localhost:3000
# BETTER_AUTH_SECRET=better-auth-secret-for-testing-change-in-production
```

---

### 4. 数据库账户记录问题

**问题**: `account` 表中的记录可能没有正确创建。

**验证方法**: 访问 `/api/debug/auth` 端点（已创建），查看：
- 是否有账户记录
- `providerId` 是否为 "credential"
- `accountId` 是否与邮箱匹配

---

## 诊断步骤

### 第1步: 确认注册信息
1. 记录注册时使用的:
   - 邮箱（完全一致，包括大小写）
   - 密码

### 第2步: 清除浏览器数据
1. 打开浏览器开发者工具 (F12)
2. Application → Storage → Clear site data
3. 或者：使用无痕模式测试

### 第3步: 尝试重新登录
1. 使用与注册时完全相同的邮箱和密码
2. 检查浏览器控制台是否有错误信息

### 第4步: 检查数据库（可选）
如果上述步骤无法解决，请:
1. 访问 `http://localhost:3000/api/debug/auth`
2. 查看返回的 JSON 数据
3. 特别注意 `issues` 字段中的警告

---

## 已知的 Better Auth 问题

### 问题: providerId 不匹配

**症状**: 账户记录中的 `providerId` 不是 "credential"。

**原因**: Better Auth 使用 "credential" 作为 email/password 认证的标识。

**代码参考** (`/home/ubuntu/proj/liuma/src/lib/user/server.ts:79`):
```typescript
const hasPassword = accounts.some(
  (account) => account.providerId === "credential",
);
```

---

## 临时解决方案

如果问题持续存在，可以:

1. **重置密码**: 在数据库中直接删除账户记录，重新注册
2. **清除所有用户数据**:
   ```bash
   DROP TABLE user, account, session CASCADE;
   ```
   然后重新启动应用（会自动重建表）

---

## 需要更多信息？

如果问题仍未解决，请提供:
1. 注册时使用的邮箱（可以脱敏）
2. 浏览器控制台的错误信息
3. `/api/debug/auth` 的返回数据

#!/bin/bash

echo "========================================="
echo "  Mobile H5 手工测试脚本"
echo "========================================="
echo ""

# 颜色定义
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 测试计数器
PASSED=0
FAILED=0

# 测试函数
test_endpoint() {
  local name="$1"
  local url="$2"
  local expected="$3"

  echo -n "测试: $name ... "

  response=$(curl -s -o /dev/null -w "%{http_code}" "$url")

  if [ "$response" = "$expected" ]; then
    echo -e "${GREEN}✓ 通过${NC} (HTTP $response)"
    ((PASSED++))
  else
    echo -e "${RED}✗ 失败${NC} (HTTP $response, 期望 $expected)"
    ((FAILED++))
  fi
}

test_redirect() {
  local name="$1"
  local url="$2"
  local user_agent="$3"
  local expected_pattern="$4"

  echo -n "测试: $name ... "

  # 获取重定向后的最终URL
  final_url=$(curl -sI -L -H "User-Agent: $user_agent" "$url" | grep -i "^location:" | awk '{print $2}' | tr -d '\r')

  if [ -z "$final_url" ]; then
    final_url=$url
  fi

  if [[ "$final_url" =~ $expected_pattern ]]; then
    echo -e "${GREEN}✓ 通过${NC} (重定向到: $final_url)"
    ((PASSED++))
  else
    echo -e "${RED}✗ 失败${NC} (最终URL: $final_url, 不匹配: $expected_pattern)"
    ((FAILED++))
  fi
}

echo "1. 基础功能测试"
echo "-------------------"

# 测试 ping 端点
test_endpoint "Ping端点" "http://localhost:3000/ping" "200"

# 测试根路径（应该重定向到登录页面，因为未登录）
test_endpoint "根路径访问" "http://localhost:3000/" "200"

echo ""
echo "2. 移动端路径测试"
echo "-------------------"

# 测试移动端首页
test_endpoint "移动端首页" "http://localhost:3000/mobile" "200"

# 测试移动端聊天列表
test_endpoint "移动端聊天列表" "http://localhost:3000/mobile/chat" "200"

# 测试移动端Agent列表
test_endpoint "移动端Agent列表" "http://localhost:3000/mobile/agents" "200"

# 测试移动端个人中心
test_endpoint "移动端个人中心" "http://localhost:3000/mobile/profile" "200"

echo ""
echo "3. 移动端重定向测试"
echo "-------------------"

# 测试移动设备访问根路径的重定向
test_redirect "移动设备访问根路径" \
  "http://localhost:3000/" \
  "Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1" \
  "/mobile"

# 测试移动设备访问/chat的重定向
test_redirect "移动设备访问/chat" \
  "http://localhost:3000/chat" \
  "Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1" \
  "/mobile/chat"

echo ""
echo "4. PC端路径测试"
echo "--------------"

# 测试PC端根路径
test_endpoint "PC端根路径" "http://localhost:3000/" "200"

# 测试认证页面
test_endpoint "登录页面" "http://localhost:3000/sign-in" "200"

echo ""
echo "5. API端点测试"
echo "--------------"

# 测试API健康检查（如果有）
test_endpoint "API根路径" "http://localhost:3000/api" "404"  # 预期404，因为没有/api路由

echo ""
echo "========================================="
echo "  测试结果汇总"
echo "========================================="
echo -e "通过: ${GREEN}$PASSED${NC}"
echo -e "失败: ${RED}$FAILED${NC}"
echo ""

if [ $FAILED -eq 0 ]; then
  echo -e "${GREEN}✓ 所有测试通过！${NC}"
  echo ""
  echo "下一步："
  echo "1. 打开浏览器访问: http://localhost:3000"
  echo "2. 测试PC端界面"
  echo "3. 按F12切换设备模拟，测试移动端界面"
  echo "4. 验证自动重定向功能"
  exit 0
else
  echo -e "${RED}✗ 部分测试失败，请检查服务器日志${NC}"
  exit 1
fi

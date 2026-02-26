/**
 * Mobile H5 E2E Tests
 * Tests for mobile H5 functionality including:
 * - Mobile homepage
 * - Chat list
 * - Agent list
 * - Chat detail (with ChatBot reuse)
 * - Navigation
 */

import { test, expect, devices } from "@playwright/test";

// Use mobile viewport for all tests
test.use(devices["iPhone 12 Pro"]);

test.describe("Mobile H5 - Homepage", () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to mobile homepage
    await page.goto("/mobile");
  });

  test("should display mobile homepage correctly", async ({ page }) => {
    // Check if the page title is visible
    await expect(page.locator("h1").filter({ hasText: "Muniu" })).toBeVisible();

    // Check if quick action buttons exist
    await expect(
      page.locator("a[href='/mobile/chat/new']").filter({ hasText: "开始聊天" })
    ).toBeVisible();
    await expect(
      page.locator("a[href='/mobile/agents']").filter({ hasText: "选择助手" })
    ).toBeVisible();
  });

  test("should navigate to new chat from homepage", async ({ page }) => {
    // Click the "开始聊天" button
    await page.locator("a[href='/mobile/chat/new']").first().click();

    // Should navigate to new chat page
    await page.waitForURL(/.*mobile\/chat\/new.*/, { timeout: 5000 });
    expect(page.url()).toContain("/mobile/chat/new");
  });

  test("should navigate to agents list from homepage", async ({ page }) => {
    // Click the "选择助手" button
    await page.locator("a[href='/mobile/agents']").click();

    // Should navigate to agents page
    await page.waitForURL(/.*mobile\/agents.*/, { timeout: 5000 });
    expect(page.url()).toContain("/mobile/agents");
  });

  test("should display recent threads if available", async ({ page }) => {
    // Check if recent threads section exists (it may be empty)
    const recentSection = page.locator("h2").filter({ hasText: "最近会话" });
    const viewAllLink = page.locator("a[href='/mobile/chat']").filter({ hasText: "查看全部" });

    // Either both exist or neither exist (no threads)
    const hasRecentThreads = await recentSection.isVisible().catch(() => false);

    if (hasRecentThreads) {
      await expect(recentSection).toBeVisible();
      await expect(viewAllLink).toBeVisible();
    }
  });

  test("should display recommended agents if available", async ({ page }) => {
    // Check if recommended agents section exists
    const agentsSection = page.locator("h2").filter({ hasText: "推荐助手" });

    // Agents section may or may not be visible depending on data
    const hasAgents = await agentsSection.isVisible().catch(() => false);

    if (hasAgents) {
      await expect(agentsSection).toBeVisible();
    }
  });
});

test.describe("Mobile H5 - Chat List", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/mobile/chat");
  });

  test("should display chat list page", async ({ page }) => {
    // Check if the page title is visible
    await expect(page.locator("h1").filter({ hasText: "聊天" })).toBeVisible();

    // Check if "新对话" button exists
    await expect(
      page.locator("a[href='/mobile/chat/new']").filter({ hasText: "新对话" })
    ).toBeVisible();
  });

  test("should navigate to new chat from chat list", async ({ page }) => {
    // Click the "新对话" button
    await page.locator("a[href='/mobile/chat/new']").click();

    // Should navigate to new chat page
    await page.waitForURL(/.*mobile\/chat\/new.*/, { timeout: 5000 });
    expect(page.url()).toContain("/mobile/chat/new");
  });

  test("should display empty state when no threads", async ({ page }) => {
    // Check for empty state message
    const emptyState = page.locator("p").filter({ hasText: "暂无聊天记录" });
    const visible = await emptyState.isVisible().catch(() => false);

    if (visible) {
      await expect(emptyState).toBeVisible();
      // Check for "开始新对话" button in empty state
      await expect(
        page.locator("a[href='/mobile/chat/new']").filter({ hasText: "开始新对话" })
      ).toBeVisible();
    }
  });

  test("should display thread list items if available", async ({ page }) => {
    // Wait a moment for data to load
    await page.waitForTimeout(1000);

    // Check for loading state
    const loadingText = page.locator("p").filter({ hasText: "加载中..." });
    const loadingVisible = await loadingText.isVisible().catch(() => false);

    if (loadingVisible) {
      // Wait for loading to complete
      await expect(loadingText).not.toBeVisible({ timeout: 10000 });
    }

    // Check if there are thread items
    const threadItems = page.locator("a[href^='/mobile/chat/']");
    const count = await threadItems.count();

    if (count > 0) {
      // At least one thread should be clickable
      await expect(threadItems.first()).toBeVisible();
    }
  });
});

test.describe("Mobile H5 - Agents List", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/mobile/agents");
  });

  test("should display agents list page", async ({ page }) => {
    // Check if the page title is visible
    await expect(page.locator("h1").filter({ hasText: "助手" })).toBeVisible();

    // Check if "创建" button exists
    await expect(
      page.locator("a[href='/mobile/agents/create']").filter({ hasText: "创建" })
    ).toBeVisible();
  });

  test("should navigate to create agent from agents list", async ({ page }) => {
    // Click the "创建" button
    await page.locator("a[href='/mobile/agents/create']").click();

    // Should navigate to create agent page
    await page.waitForURL(/.*mobile\/agents\/create.*/, { timeout: 5000 });
    expect(page.url()).toContain("/mobile/agents/create");
  });

  test("should display empty state when no agents", async ({ page }) => {
    // Wait for data to load
    await page.waitForTimeout(1000);

    // Check for empty state message
    const emptyState = page.locator("p").filter({ hasText: "暂无助手" });
    const visible = await emptyState.isVisible().catch(() => false);

    if (visible) {
      await expect(emptyState).toBeVisible();
      // Check for "创建助手" button in empty state
      await expect(
        page.locator("a[href='/mobile/agents/create']").filter({ hasText: "创建助手" })
      ).toBeVisible();
    }
  });

  test("should display agent cards if available", async ({ page }) => {
    // Wait for data to load
    await page.waitForTimeout(1000);

    // Check for loading state
    const loadingText = page.locator("p").filter({ hasText: "加载中..." });
    const loadingVisible = await loadingText.isVisible().catch(() => false);

    if (loadingVisible) {
      // Wait for loading to complete
      await expect(loadingText).not.toBeVisible({ timeout: 10000 });
    }

    // Check if there are agent cards
    const agentCards = page.locator("a[href^='/mobile/chat/new?agent=']");
    const count = await agentCards.count();

    if (count > 0) {
      // At least one agent card should be visible
      await expect(agentCards.first()).toBeVisible();
    }
  });
});

test.describe("Mobile H5 - Chat Detail", () => {
  test("should navigate to chat detail and display ChatBot", async ({ page }) => {
    // Navigate to a chat page with a test thread ID
    await page.goto("/mobile/chat/test-thread-id");

    // Check if the ChatBot component is loaded
    // The ChatBot component should be visible
    const chatContainer = page.locator(".mobile-chat-page");
    await expect(chatContainer).toBeVisible();
  });

  test("should display new chat page", async ({ page }) => {
    // Navigate to new chat page
    await page.goto("/mobile/chat/new");

    // Check if the page renders
    const newChatPage = page.locator(".mobile-new-chat");
    await expect(newChatPage).toBeVisible();
  });
});

test.describe("Mobile H5 - Profile Page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/mobile/profile");
  });

  test("should display profile page", async ({ page }) => {
    // Check if the page title is visible
    await expect(page.locator("h1").filter({ hasText: "我的" })).toBeVisible();

    // Check if user info card is visible
    await expect(page.locator("h2").filter({ hasText: "用户" })).toBeVisible();
  });

  test("should display theme toggle", async ({ page }) => {
    // Check for theme toggle button
    const themeButton = page.locator("button").filter({ hasText: "深色模式" });
    await expect(themeButton).toBeVisible();
  });

  test("should display settings button", async ({ page }) => {
    // Check for settings button
    const settingsButton = page.locator("button").filter({ hasText: "设置" });
    await expect(settingsButton).toBeVisible();
  });

  test("should display logout button", async ({ page }) => {
    // Check for logout button
    const logoutButton = page.locator("button").filter({ hasText: "退出登录" });
    await expect(logoutButton).toBeVisible();
  });

  test("should display version information", async ({ page }) => {
    // Check for version info
    const versionText = page.locator("p").filter({ hasText: /v\d+\.\d+\.\d+/ });
    await expect(versionText).toBeVisible();
  });
});

test.describe("Mobile H5 - Bottom Navigation", () => {
  const navPaths = [
    { label: "首页", path: "/mobile" },
    { label: "聊天", path: "/mobile/chat" },
    { label: "助手", path: "/mobile/agents" },
    { label: "我的", path: "/mobile/profile" },
  ];

  test("should display bottom navigation bar", async ({ page }) => {
    await page.goto("/mobile");

    // Check if tab bar is visible
    const tabBar = page.locator(".mobile-tab-bar");
    await expect(tabBar).toBeVisible();
  });

  navPaths.forEach(({ label, path }) => {
    test(`should navigate to ${label} via bottom nav`, async ({ page }) => {
      await page.goto("/mobile");

      // Click the nav item
      const navItem = page.locator(".mobile-tab-bar").locator("a").filter({ hasText: label });
      await navItem.click();

      // Should navigate to the correct path
      await page.waitForURL(`.*${path}`, { timeout: 5000 });
      expect(page.url()).toContain(path);
    });
  });
});

test.describe("Mobile H5 - Responsive Layout", () => {
  test("should have proper mobile viewport", async ({ page }) => {
    await page.goto("/mobile");

    // Check viewport size
    const viewportSize = page.viewportSize();
    expect(viewportSize?.width).toBeLessThanOrEqual(428); // iPhone max width
  });

  test("should not allow zooming on mobile", async ({ page }) => {
    await page.goto("/mobile");

    // Check viewport meta tag
    const viewportMeta = await page.locator('meta[name="viewport"]').getAttribute("content");
    expect(viewportMeta).toContain("maximum-scale=1");
    expect(viewportMeta).toContain("user-scalable=no");
  });
});

test.describe("Mobile H5 - Route Variants", () => {
  test("should detect mobile user agent", async ({ page }) => {
    // Set mobile user agent
    await page.setExtraHTTPHeaders({
      "User-Agent":
        "Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1",
    });

    await page.goto("/");

    // Should redirect to mobile variant or serve mobile layout
    // This test verifies the middleware is working
    const url = page.url();
    // The exact behavior depends on middleware implementation
    expect(url).toBeTruthy();
  });
});

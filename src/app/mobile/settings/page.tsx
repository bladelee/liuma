/**
 * 移动端设置页面
 */

"use client";

import Link from "next/link";
import {
  User,
  Languages,
  LogOut,
  ChevronRight,
  Info,
} from "lucide-react";
import { authClient } from "auth/client";
import { useState } from "react";
import { toast } from "sonner";

export default function MobileSettingsPage() {
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    if (isSigningOut) return;

    const confirmed = confirm("确定要退出登录吗？");
    if (!confirmed) return;

    setIsSigningOut(true);
    try {
      await authClient.signOut();
      toast.success("已退出登录");
      // 使用 window.location.href 确保完全重定向
      window.location.href = "/sign-in";
    } catch (error) {
      toast.error("退出登录失败，请重试");
      setIsSigningOut(false);
    }
  };

  return (
    <div className="mobile-settings h-full">
      {/* 头部 */}
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="flex h-14 items-center px-4">
          <h1 className="text-xl font-bold">设置</h1>
        </div>
      </header>

      {/* 内容区域 */}
      <div className="p-4 space-y-4">
        {/* 用户设置 */}
        <section className="space-y-3">
          <h2 className="text-xs font-medium text-muted-foreground uppercase px-1">
            用户设置
          </h2>
          <div className="rounded-lg border bg-card divide-y overflow-hidden">
            <Link
              href="/mobile/settings/instructions"
              className="flex items-center justify-between p-4 hover:bg-accent transition-colors"
            >
              <div className="flex items-center gap-3">
                <User className="h-5 w-5 text-muted-foreground" />
                <div className="flex flex-col">
                  <span className="text-sm font-medium">用户指令</span>
                  <span className="text-xs text-muted-foreground">
                    个性化你的AI助手
                  </span>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </Link>
          </div>
        </section>

        {/* 应用设置 */}
        <section className="space-y-3">
          <h2 className="text-xs font-medium text-muted-foreground uppercase px-1">
            应用设置
          </h2>
          <div className="rounded-lg border bg-card divide-y overflow-hidden">
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <Languages className="h-5 w-5 text-muted-foreground" />
                <div className="flex flex-col">
                  <span className="text-sm font-medium">语言</span>
                  <span className="text-xs text-muted-foreground">
                    界面语言设置
                  </span>
                </div>
              </div>
              <span className="text-xs text-muted-foreground">
                简体中文
              </span>
            </div>
          </div>
        </section>

        {/* 其他 */}
        <section className="space-y-3">
          <h2 className="text-xs font-medium text-muted-foreground uppercase px-1">
            其他
          </h2>
          <div className="rounded-lg border bg-card divide-y overflow-hidden">
            <Link
              href="/mobile/about"
              className="flex items-center justify-between p-4 hover:bg-accent transition-colors"
            >
              <div className="flex items-center gap-3">
                <Info className="h-5 w-5 text-muted-foreground" />
                <div className="flex flex-col">
                  <span className="text-sm font-medium">关于</span>
                  <span className="text-xs text-muted-foreground">
                    Liuma流马 v1.26.0
                  </span>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </Link>
          </div>
        </section>

        {/* 退出登录 */}
        <section className="pt-4">
          <button
            onClick={handleSignOut}
            disabled={isSigningOut}
            className="w-full flex items-center justify-center gap-3 p-4 rounded-lg border bg-card hover:bg-accent transition-colors text-destructive disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <LogOut className="h-5 w-5" />
            <span className="text-sm font-medium">
              {isSigningOut ? "退出中..." : "退出登录"}
            </span>
          </button>
        </section>

        {/* 版本信息 */}
        <div className="text-center py-4">
          <p className="text-xs text-muted-foreground">
            Liuma流马 v1.26.0
          </p>
        </div>
      </div>
    </div>
  );
}

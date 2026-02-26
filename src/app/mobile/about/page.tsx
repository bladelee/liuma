/**
 * 移动端关于页面
 */

import { ArrowLeft, Github, Twitter } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function MobileAboutPage() {
  return (
    <div className="mobile-about h-full">
      {/* 头部 */}
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="flex h-14 items-center px-4 gap-3">
          <Link href="/mobile/settings">
            <Button variant="ghost" size="icon" className="shrink-0">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <h1 className="text-xl font-bold">关于</h1>
        </div>
      </header>

      {/* 内容区域 */}
      <div className="p-6 space-y-6 flex flex-col items-center justify-center min-h-[calc(100vh-3.5rem)]">
        {/* Logo 和名称 */}
        <div className="text-center space-y-4">
          <div className="w-20 h-20 mx-auto bg-primary/10 rounded-2xl flex items-center justify-center">
            <span className="text-4xl">🤖</span>
          </div>
          <div>
            <h2 className="text-2xl font-bold">Liuma流马</h2>
            <p className="text-sm text-muted-foreground mt-1">
              AI 驱动的智能助手平台
            </p>
          </div>
        </div>

        {/* 版本信息 */}
        <div className="w-full max-w-sm space-y-4">
          <div className="rounded-lg border bg-card p-4 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">版本</span>
              <span className="text-sm font-medium">v1.26.0</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">构建</span>
              <span className="text-sm font-mono text-xs">
                {process.env.NEXT_PUBLIC_BUILD_ID || "development"}
              </span>
            </div>
          </div>

          {/* 功能特性 */}
          <div className="rounded-lg border bg-card p-4">
            <h3 className="text-sm font-medium mb-3">主要功能</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <span className="text-primary">✓</span>
                <span>多智能体对话系统</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary">✓</span>
                <span>自定义 AI 助手</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary">✓</span>
                <span>工作流自动化</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary">✓</span>
                <span>MCP 工具集成</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary">✓</span>
                <span>会话归档管理</span>
              </li>
            </ul>
          </div>

          {/* 链接 */}
          <div className="rounded-lg border bg-card p-4 space-y-3">
            <a
              href="https://github.com/cgoinglove/better-chatbot"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-2 hover:bg-accent rounded-lg transition-colors"
            >
              <div className="flex items-center gap-3">
                <Github className="h-5 w-5" />
                <span className="text-sm">GitHub 仓库</span>
              </div>
            </a>
            <a
              href="https://github.com/cgoinglove/better-chatbot/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-2 hover:bg-accent rounded-lg transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className="text-lg">🐛</span>
                <span className="text-sm">报告问题</span>
              </div>
            </a>
          </div>

          {/* 版权信息 */}
          <p className="text-center text-xs text-muted-foreground pt-4">
            © 2025 Liuma流马. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}

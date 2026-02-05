/**
 * 移动端首页
 * 功能：
 * - 显示快捷入口
 * - 显示最近会话
 * - Agent 推荐
 */

import Link from 'next/link';
import { MessageSquare, Bot, Plus, History } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function MobileHomePage() {
  return (
    <div className="mobile-homepage h-full">
      {/* 头部 */}
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="flex h-14 items-center justify-between px-4">
          <h1 className="text-xl font-bold">Muniu</h1>
          <Link href="/mobile/chat/new">
            <Button size="sm" className="gap-2">
              <Plus className="h-4 w-4" />
              新对话
            </Button>
          </Link>
        </div>
      </header>

      {/* 内容区域 */}
      <div className="p-4 space-y-6">
        {/* 快捷入口 */}
        <section className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground">开始使用</h2>
          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/mobile/chat/new"
              className="flex flex-col items-center justify-center rounded-lg border bg-card p-4 transition-colors hover:bg-accent"
            >
              <MessageSquare className="h-8 w-8 mb-2 text-primary" />
              <span className="text-sm font-medium">开始聊天</span>
            </Link>
            <Link
              href="/mobile/agents"
              className="flex flex-col items-center justify-center rounded-lg border bg-card p-4 transition-colors hover:bg-accent"
            >
              <Bot className="h-8 w-8 mb-2 text-primary" />
              <span className="text-sm font-medium">选择助手</span>
            </Link>
          </div>
        </section>

        {/* 最近会话 */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-muted-foreground">
              最近会话
            </h2>
            <Link
              href="/mobile/chat"
              className="text-xs text-primary hover:underline"
            >
              查看全部
            </Link>
          </div>
          <div className="rounded-lg border bg-card p-4">
            <p className="text-center text-sm text-muted-foreground">
              暂无最近会话
            </p>
          </div>
        </section>

        {/* 推荐 Agent */}
        <section className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground">
            推荐助手
          </h2>
          <div className="space-y-2">
            {[
              { name: '写作助手', description: '帮助您撰写各类文案' },
              { name: '编程助手', description: '解答编程问题' },
            ].map((agent) => (
              <Link
                key={agent.name}
                href="/mobile/agents"
                className="block rounded-lg border bg-card p-3 transition-colors hover:bg-accent"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                    <Bot className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-sm font-medium">{agent.name}</h3>
                    <p className="text-xs text-muted-foreground">
                      {agent.description}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

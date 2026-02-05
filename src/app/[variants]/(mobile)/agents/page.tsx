/**
 * 移动端 Agent 列表页面
 */

import Link from 'next/link';
import { Plus, Bot } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function MobileAgentsPage() {
  // TODO: 从 API 获取 Agent 列表
  const agents = [];

  return (
    <div className="mobile-agents h-full">
      {/* 头部 */}
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="flex h-14 items-center justify-between px-4">
          <h1 className="text-xl font-bold">助手</h1>
          <Link href="/mobile/agents/create">
            <Button size="sm" variant="ghost" className="gap-2">
              <Plus className="h-5 w-5" />
              创建
            </Button>
          </Link>
        </div>
      </header>

      {/* Agent 列表 */}
      <div className="p-4 space-y-3">
        {agents.length === 0 ? (
          <div className="text-center py-12">
            <Bot className="mx-auto h-12 w-12 text-muted-foreground/50" />
            <p className="mt-4 text-sm text-muted-foreground">
              暂无助手
            </p>
            <Link href="/mobile/agents/create">
              <Button className="mt-4" size="sm">
                创建助手
              </Button>
            </Link>
          </div>
        ) : (
          agents.map((agent) => (
            <Link
              key={agent.id}
              href={`/mobile/agents/${agent.id}`}
              className="block rounded-lg border bg-card p-4 transition-colors hover:bg-accent"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <Bot className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium truncate">
                    {agent.name}
                  </h3>
                  <p className="text-xs text-muted-foreground truncate">
                    {agent.description}
                  </p>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

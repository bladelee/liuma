/**
 * 移动端首页
 * 显示真实的线程和 Agent 数据
 */

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MessageSquare, Bot, Plus, History } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Thread {
  id: string;
  title: string;
  updatedAt: string;
}

interface Agent {
  id: string;
  name: string;
  description: string;
}

export default function MobileHomePage() {
  const [recentThreads, setRecentThreads] = useState<Thread[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchThreads(), fetchAgents()]).finally(() => {
      setIsLoading(false);
    });
  }, []);

  const fetchThreads = async () => {
    try {
      const response = await fetch("/api/thread");
      if (!response.ok) return;

      const data = await response.json();
      const threads = data.threads || [];
      // 只显示最近 3 个
      setRecentThreads(threads.slice(0, 3));
    } catch (error) {
      console.error("Failed to load threads:", error);
    }
  };

  const fetchAgents = async () => {
    try {
      const response = await fetch("/api/agent");
      if (!response.ok) return;

      const data = await response.json();
      const allAgents = data.agents || [];
      // 只显示前 4 个
      setAgents(allAgents.slice(0, 4));
    } catch (error) {
      console.error("Failed to load agents:", error);
    }
  };

  return (
    <div className="mobile-homepage h-full overflow-y-auto">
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
        {recentThreads.length > 0 && (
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
            <div className="space-y-2">
              {recentThreads.map((thread) => (
                <Link
                  key={thread.id}
                  href={`/mobile/chat/${thread.id}`}
                  className="block rounded-lg border bg-card p-3 transition-colors hover:bg-accent"
                >
                  <p className="text-sm font-medium truncate">
                    {thread.title || "新对话"}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* 推荐 Agent */}
        {agents.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-sm font-medium text-muted-foreground">
              推荐助手
            </h2>
            <div className="space-y-2">
              {agents.map((agent) => (
                <Link
                  key={agent.id}
                  href={`/mobile/chat/new?agent=${agent.id}`}
                  className="block rounded-lg border bg-card p-3 transition-colors hover:bg-accent"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 shrink-0">
                      <Bot className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-medium truncate">
                        {agent.name}
                      </h3>
                      <p className="text-xs text-muted-foreground truncate">
                        {agent.description || "暂无描述"}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

/**
 * 移动端 Agent 列表页面
 * 连接到 /api/agent API
 */

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Bot, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDistanceToNow } from "date-fns";

interface Agent {
  id: string;
  name: string;
  description: string;
  isBookmarked?: boolean;
  createdAt: string;
}

export default function MobileAgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchAgents();
  }, []);

  const fetchAgents = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/agent");
      if (!response.ok) throw new Error("Failed to fetch agents");

      const data = await response.json();
      setAgents(data.agents || []);
    } catch (error) {
      console.error("Failed to load agents:", error);
      // 静默失败，显示默认列表
      setAgents([]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mobile-agents h-full flex flex-col">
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
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <p className="text-sm text-muted-foreground">加载中...</p>
          </div>
        ) : agents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4">
            <Bot className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <p className="text-sm text-muted-foreground text-center mb-4">
              暂无助手
            </p>
            <Link href="/mobile/agents/create">
              <Button size="sm">创建助手</Button>
            </Link>
          </div>
        ) : (
          agents.map((agent) => (
            <Link
              key={agent.id}
              href={`/mobile/chat/new?agent=${agent.id}`}
              className="block rounded-lg border bg-card p-4 transition-colors hover:bg-accent"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 shrink-0">
                  <Bot className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1 mb-0.5">
                    <h3 className="text-sm font-medium truncate">
                      {agent.name}
                    </h3>
                    {agent.isBookmarked && (
                      <Star className="h-3 w-3 fill-yellow-500 text-yellow-500 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {agent.description || "暂无描述"}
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

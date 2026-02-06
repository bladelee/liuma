/**
 * 移动端线程列表页面
 * 连接到 /api/thread API，显示所有聊天会话
 */

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageSquare, Plus, MoreVertical, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDistanceToNow } from "date-fns";
import { locale } from "date-fns/locale";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { mutate } from "swr";

interface Thread {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export default function MobileChatListPage() {
  const router = useRouter();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // 加载线程列表
  useEffect(() => {
    fetchThreads();
  }, []);

  const fetchThreads = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/thread");
      if (!response.ok) throw new Error("Failed to fetch threads");

      const data = await response.json();
      setThreads(data.threads || []);
    } catch (error) {
      console.error("Failed to load threads:", error);
      toast.error("加载聊天列表失败");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteThread = async (id: string) => {
    try {
      const response = await fetch(`/api/chat?id=${id}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Failed to delete thread");

      // 从列表中移除
      setThreads((prev) => prev.filter((t) => t.id !== id));

      // 刷新 SWR 缓存
      mutate("/api/thread");

      toast.success("删除成功");
    } catch (error) {
      console.error("Failed to delete thread:", error);
      toast.error("删除失败");
    }
  };

  return (
    <div className="mobile-chat-list h-full flex flex-col">
      {/* 头部 */}
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="flex h-14 items-center justify-between px-4">
          <h1 className="text-xl font-bold">聊天</h1>
          <Link href="/mobile/chat/new">
            <Button size="sm" className="gap-2">
              <Plus className="h-4 w-4" />
              新对话
            </Button>
          </Link>
        </div>
      </header>

      {/* 线程列表 */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <p className="text-sm text-muted-foreground">加载中...</p>
          </div>
        ) : threads.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4">
            <MessageSquare className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <p className="text-sm text-muted-foreground text-center mb-4">
              暂无聊天记录
            </p>
            <Link href="/mobile/chat/new">
              <Button size="sm">开始新对话</Button>
            </Link>
          </div>
        ) : (
          <div className="divide-y">
            {threads.map((thread) => (
              <Link
                key={thread.id}
                href={`/mobile/chat/${thread.id}`}
                className="block hover:bg-accent transition-colors"
              >
                <div className="flex items-center gap-3 p-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-medium truncate">
                      {thread.title || "新对话"}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {formatDistanceToNow(new Date(thread.updatedAt), {
                        addSuffix: true,
                        locale: zhCN,
                      })}
                    </p>
                  </div>

                  {/* 更多操作 */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={(e) => e.preventDefault()}
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={(e) => {
                          e.preventDefault();
                          setDeleteId(thread.id);
                        }}
                        className="text-destructive"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        删除
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* 删除确认对话框 */}
      <AlertDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>删除对话</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除这个对话吗？此操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleteId) {
                  handleDeleteThread(deleteId);
                  setDeleteId(null);
                }
              }}
              className="bg-destructive text-destructive-foreground"
            >
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

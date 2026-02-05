/**
 * 移动端聊天列表页面
 */

import Link from 'next/link';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function MobileChatListPage() {
  return (
    <div className="mobile-chat-list h-full">
      {/* 头部 */}
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="flex h-14 items-center justify-between px-4">
          <h1 className="text-xl font-bold">聊天</h1>
          <Link href="/mobile/chat/new">
            <Button size="sm" variant="ghost" className="gap-2">
              <Plus className="h-5 w-5" />
            </Button>
          </Link>
        </div>
      </header>

      {/* 聊天列表 */}
      <div className="p-4">
        <div className="text-center py-12">
          <p className="text-sm text-muted-foreground">暂无聊天记录</p>
          <Link href="/mobile/chat/new">
            <Button className="mt-4" size="sm">
              开始新对话
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

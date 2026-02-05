/**
 * 移动端底部导航栏
 * 从 LobeChat 借鉴：移动端 TabBar 组件
 *
 * 功能：
 * - 固定在底部
 * - 4 个主要入口：首页、聊天、助手、我的
 * - 活动状态高亮
 */

'use client';

import { Home, MessageSquare, Bot, User } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

type TabItem = {
  key: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  path: string;
};

const TABS: TabItem[] = [
  { key: 'home', label: '首页', icon: Home, path: '/mobile' },
  { key: 'chat', label: '聊天', icon: MessageSquare, path: '/mobile/chat' },
  { key: 'agents', label: '助手', icon: Bot, path: '/mobile/agents' },
  { key: 'profile', label: '我的', icon: User, path: '/mobile/profile' },
];

/**
 * 需要隐藏 TabBar 的路径
 */
const HIDE_TAB_BAR_PATHS = [
  '/mobile/chat/new',
  '/mobile/agents/create',
];

export function MobileTabBar() {
  const pathname = usePathname();
  const router = useRouter();

  // 检查是否需要隐藏 TabBar
  const shouldHide = HIDE_TAB_BAR_PATHS.some((path) =>
    pathname.startsWith(path)
  );

  if (shouldHide) {
    return null;
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 h-16 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-t">
      <div className="grid h-full grid-cols-4 items-center">
        {TABS.map(({ key, label, icon: Icon, path }) => {
          const isActive = pathname === path;

          return (
            <button
              key={key}
              onClick={() => router.push(path)}
              className={cn(
                'flex flex-col items-center justify-center gap-1 transition-colors',
                isActive
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className="h-5 w-5" />
              <span className="text-xs">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

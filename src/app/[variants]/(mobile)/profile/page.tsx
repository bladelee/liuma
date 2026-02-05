/**
 * 移动端个人中心页面
 */

import { User, Settings, LogOut, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from 'next-themes';

export default function MobileProfilePage() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="mobile-profile h-full">
      {/* 头部 */}
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="flex h-14 items-center px-4">
          <h1 className="text-xl font-bold">我的</h1>
        </div>
      </header>

      {/* 内容区域 */}
      <div className="p-4 space-y-4">
        {/* 用户信息卡片 */}
        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <User className="h-6 w-6 text-primary" />
            </div>
            <div className="flex-1">
              <h2 className="text-sm font-medium">用户</h2>
              <p className="text-xs text-muted-foreground">
                设置个人信息
              </p>
            </div>
          </div>
        </div>

        {/* 功能列表 */}
        <div className="rounded-lg border bg-card divide-y">
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="w-full flex items-center justify-between p-4 hover:bg-accent transition-colors"
          >
            <div className="flex items-center gap-3">
              {theme === 'dark' ? (
                <Sun className="h-5 w-5 text-muted-foreground" />
              ) : (
                <Moon className="h-5 w-5 text-muted-foreground" />
              )}
              <span className="text-sm">深色模式</span>
            </div>
            <span className="text-xs text-muted-foreground">
              {theme === 'dark' ? '关闭' : '开启'}
            </span>
          </button>

          <button className="w-full flex items-center gap-3 p-4 hover:bg-accent transition-colors">
            <Settings className="h-5 w-5 text-muted-foreground" />
            <span className="text-sm">设置</span>
          </button>

          <button className="w-full flex items-center gap-3 p-4 hover:bg-accent transition-colors text-destructive">
            <LogOut className="h-5 w-5" />
            <span className="text-sm">退出登录</span>
          </button>
        </div>

        {/* 版本信息 */}
        <div className="text-center py-4">
          <p className="text-xs text-muted-foreground">
            Muniu v1.26.0
          </p>
        </div>
      </div>
    </div>
  );
}

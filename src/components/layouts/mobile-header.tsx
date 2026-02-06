/**
 * 移动端页面头部组件
 * 从 LobeChat 借鉴：移动端页面头部
 *
 * 功能：
 * - 标题
 * - 返回按钮
 * - 操作按钮（可选）
 */

'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft, MoreVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slot } from '@radix-ui/react-slot';

interface MobileHeaderProps {
  title?: string;
  showBack?: boolean;
  backUrl?: string;
  rightAction?: React.ReactNode;
  className?: string;
}

export function MobileHeader({
  title,
  showBack = true,
  backUrl,
  rightAction,
  className,
}: MobileHeaderProps) {
  const router = useRouter();

  const handleBack = () => {
    if (backUrl) {
      router.push(backUrl);
    } else {
      router.back();
    }
  };

  return (
    <header
      className={`sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b h-14 ${
        className || ''
      }`}
    >
      <div className="flex h-full items-center justify-between px-4">
        {/* 左侧：返回按钮 */}
        <div className="flex items-center gap-2 flex-1">
          {showBack && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={handleBack}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
          )}
          {title && (
            <h1 className="text-lg font-semibold truncate">{title}</h1>
          )}
        </div>

        {/* 右侧：操作按钮 */}
        <div className="flex items-center gap-1">
          {rightAction || (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
            >
              <MoreVertical className="h-5 w-5" />
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}

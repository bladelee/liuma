/**
 * 移动端安全区域组件
 * 从 LobeChat 借鉴：适配刘海屏和安全区域
 *
 * 功能：
 * - 自动适配刘海屏
 * - 自动适配底部安全区域
 */

'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface MobileSafeAreaProps {
  children: React.ReactNode;
  className?: string;
  position?: 'top' | 'bottom' | 'both';
}

export function MobileSafeArea({
  children,
  className,
  position = 'both',
}: MobileSafeAreaProps) {
  const [safeAreaInsets, setSafeAreaInsets] = useState({
    top: 0,
    bottom: 0,
  });

  useEffect(() => {
    // 获取安全区域
    const updateSafeArea = () => {
      const style = getComputedStyle(document.documentElement);
      const top = parseInt(style.getPropertyValue('--safe-area-inset-top') || '0', 10);
      const bottom = parseInt(style.getPropertyValue('--safe-area-inset-bottom') || '0', 10);

      setSafeAreaInsets({ top, bottom });
    };

    updateSafeArea();

    // 监听屏幕旋转变化
    window.addEventListener('resize', updateSafeArea);
    return () => window.removeEventListener('resize', updateSafeArea);
  }, []);

  const safeAreaStyle = {
    ...(position === 'top' || position === 'both' ? { paddingTop: `${safeAreaInsets.top}px` } : {}),
    ...(position === 'bottom' || position === 'both' ? { paddingBottom: `${safeAreaInsets.bottom}px` } : {}),
  };

  return (
    <div className={cn('mobile-safe-area', className)} style={safeAreaStyle}>
      {children}
    </div>
  );
}

/**
 * 仅顶部安全区域
 */
export function MobileSafeAreaTop({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <MobileSafeArea className={className} position="top">
      {children}
    </MobileSafeArea>
  );
}

/**
 * 仅底部安全区域
 */
export function MobileSafeAreaBottom({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <MobileSafeArea className={className} position="bottom">
      {children}
    </MobileSafeArea>
  );
}

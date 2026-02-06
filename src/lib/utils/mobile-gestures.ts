/**
 * 移动端触摸手势工具
 * 从 LobeChat 借鉴：移动端触摸交互优化
 */

/**
 * 触摸手势类型
 */
export type TouchGesture = 'tap' | 'double-tap' | 'long-press' | 'swipe' | 'pinch';

/**
 * 触摸事件处理
 */
export function handleTouchGesture(
  element: HTMLElement,
  options: {
    onTap?: (e: TouchEvent) => void;
    onDoubleTap?: (e: TouchEvent) => void;
    onLongPress?: (e: TouchEvent) => void;
    onSwipe?: (direction: 'left' | 'right' | 'up' | 'down', e: TouchEvent) => void;
  }
) {
  let lastTapTime = 0;
  let longPressTimer: NodeJS.Timeout | null = null;
  let startX = 0;
  let startY = 0;

  element.addEventListener('touchstart', (e) => {
    const touch = e.touches[0];
    startX = touch.clientX;
    startY = touch.clientY;

    // 长按检测
    longPressTimer = setTimeout(() => {
      options.onLongPress?.(e as TouchEvent);
    }, 500);
  });

  element.addEventListener('touchend', (e) => {
    if (longPressTimer) {
      clearTimeout(longPressTimer);
      longPressTimer = null;
    }

    const touch = e.changedTouches[0];
    const endX = touch.clientX;
    const endY = touch.clientY;

    // 检测滑动
    const deltaX = endX - startX;
    const deltaY = endY - startY;
    const absDeltaX = Math.abs(deltaX);
    const absDeltaY = Math.abs(deltaY);

    if (Math.max(absDeltaX, absDeltaY) > 50) {
      // 是滑动
      if (absDeltaX > absDeltaY) {
        options.onSwipe?.(deltaX > 0 ? 'right' : 'left', e as TouchEvent);
      } else {
        options.onSwipe?.(deltaY > 0 ? 'down' : 'up', e as TouchEvent);
      }
      return;
    }

    // 检测点击
    const now = Date.now();
    const timeSinceLastTap = now - lastTapTime;

    if (timeSinceLastTap < 300 && timeSinceLastTap > 0) {
      // 双击
      options.onDoubleTap?.(e as TouchEvent);
      lastTapTime = 0;
    } else {
      // 单击
      options.onTap?.(e as TouchEvent);
      lastTapTime = now;
    }
  });

  // 返回清理函数
  return () => {
    element.removeEventListener('touchstart', () => {});
    element.removeEventListener('touchend', () => {});
  };
}

/**
 * 阻止默认滚动
 */
export function preventScroll(element: HTMLElement) {
  let startY = 0;

  element.addEventListener('touchstart', (e) => {
    startY = e.touches[0].clientY;
  });

  element.addEventListener('touchmove', (e) => {
    const touch = e.touches[0];
    const deltaY = Math.abs(touch.clientY - startY);

    // 如果是垂直滚动，允许
    if (deltaY > 10) {
      return;
    }

    // 否则阻止默认行为
    e.preventDefault();
  }, { passive: false });
}

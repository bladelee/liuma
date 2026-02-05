/**
 * Next.js 中间件
 * 功能：
 * - 设备检测（移动端/桌面端）
 * - 路由变体重写
 * - 从 LobeChat 借鉴的移动端路由策略
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { RouteVariants } from '@/lib/utils/route-variants';

/**
 * 中间件配置
 * 匹配所有路径，除了 API、静态文件等
 */
export const config = {
  matcher: [
    /*
     * 匹配所有路径除了:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.png|.*\\.jpg|.*\\.jpeg|.*\\.gif|.*\\.svg|.*\\.ico).*)',
  ],
};

/**
 * 中间件主函数
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 跳过 API 路由和静态资源
  if (
    pathname.startsWith('/api') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/static') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // 跳过已经是变体格式的路径
  // 格式: /locale__isMobile (如: /zh-CN__1)
  if (RouteVariants.deserialize(pathname.split('/')[1] || '').locale) {
    return NextResponse.next();
  }

  // 从请求头获取路由变体
  const variant = RouteVariants.fromHeaders(request.headers);
  const serialized = RouteVariants.serialize(variant);

  // 构建新的 URL
  const url = request.nextUrl.clone();

  // 移动端添加变体前缀
  if (variant.isMobile) {
    url.pathname = `/${serialized}${pathname}`;
  } else {
    // 桌面端保持原路径
    url.pathname = pathname;
  }

  // 重写 URL（不是重定向，用户看到的 URL 不变）
  return NextResponse.rewrite(url);
}

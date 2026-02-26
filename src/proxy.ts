/**
 * Next.js Proxy (Next.js 16+)
 * 功能：
 * - 设备检测（移动端/桌面端）- 使用 ua-parser-js
 * - 路由变体重写和自动重定向
 * - 会话检查
 * - 从 LobeChat 借鉴的移动端路由策略
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { RouteVariants } from '@/lib/utils/route-variants';
import { getSessionCookie } from "better-auth/cookies";
import { UAParser } from 'ua-parser-js';

/**
 * 设备检测结果
 */
interface DeviceInfo {
  type: 'mobile' | 'tablet' | 'desktop' | undefined;
  isMobile: boolean;
}

/**
 * 从请求头检测设备类型
 */
function detectDevice(request: NextRequest): DeviceInfo {
  const ua = request.headers.get('user-agent') || '';
  const parser = new UAParser(ua);
  const device = parser.getDevice();

  const isMobile = device.type === 'mobile';

  return {
    type: device.type,
    isMobile,
  };
}

/**
 * 判断是否为移动端路径
 */
function isMobilePath(pathname: string): boolean {
  return pathname.startsWith('/mobile');
}

/**
 * 判断是否为静态资源或API
 */
function isAssetOrAPI(pathname: string): boolean {
  return (
    pathname.startsWith('/api') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/static') ||
    pathname.includes('.') // 有扩展名的文件
  );
}

/**
 * 判断是否为认证页面
 */
function isAuthPath(pathname: string): boolean {
  return pathname.startsWith('/sign-in') ||
         pathname.startsWith('/sign-up') ||
         pathname.startsWith('/auth-error');
}

/**
 * Proxy 主函数 (Next.js 16+ 替代 middleware)
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const url = request.nextUrl.clone();

  // 1. 跳过 API 路由和静态资源
  if (isAssetOrAPI(pathname)) {
    return NextResponse.next();
  }

  // 2. Ping endpoint for Playwright tests
  if (pathname.startsWith('/ping')) {
    return new Response('pong', { status: 200 });
  }

  // 3. Admin redirect
  if (pathname === '/admin') {
    return NextResponse.redirect(new URL('/admin/users', request.url));
  }

  // 4. 设备检测
  const device = detectDevice(request);

  // 5. 移动端自动重定向逻辑
  if (device.isMobile) {
    // 移动设备访问根路径 → 重定向到 /mobile
    if (pathname === '/') {
      const mobileUrl = new URL('/mobile', request.url);
      return NextResponse.redirect(mobileUrl);
    }

    // 移动设备访问非移动端路径（且不是移动端路径） → 重定向到移动端
    if (!isMobilePath(pathname) && !isAuthPath(pathname)) {
      const mobilePath = `/mobile${pathname}`;
      const mobileUrl = new URL(mobilePath, request.url);
      return NextResponse.redirect(mobileUrl);
    }
  }

  // 6. 【重要】跳过移动端路径，不要进行变体处理
  // /mobile* 路径直接由移动端路由组处理，不需要经过变体系统
  if (isMobilePath(pathname)) {
    return NextResponse.next();
  }

  // 7. 会话检查（仅桌面端）
  // 移动端页面允许未登录访问（可选，根据需求调整）
  if (!device.isMobile) {
    const isProtectedRoute = !isAuthPath(pathname);

    if (isProtectedRoute) {
      const sessionCookie = getSessionCookie(request);
      if (!sessionCookie) {
        const signInUrl = new URL('/sign-in', request.url);
        signInUrl.searchParams.set('callbackUrl', pathname);
        return NextResponse.redirect(signInUrl);
      }
    }
  }

  // 8. 路由变体重写（用于多语言和更复杂的场景）
  // 跳过已经是变体格式的路径
  if (RouteVariants.deserialize(pathname.split('/')[1] || '').locale) {
    return NextResponse.next();
  }

  // 从请求头获取路由变体
  const variant = RouteVariants.fromHeaders(request.headers);
  const serialized = RouteVariants.serialize(variant);

  // 如果是变体格式，重写URL（保持用户看到的URL不变）
  if (variant.isMobile && !isMobilePath(pathname)) {
    url.pathname = `/${serialized}${pathname}`;
    return NextResponse.rewrite(url);
  }

  // 桌面端保持原路径
  return NextResponse.next();
}

/**
 * Proxy 配置
 */
export const config = {
  // 匹配所有路径除了 API、静态文件等
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.png|.*\\.jpg|.*\\.jpeg|.*\\.gif|.*\\.svg|.*\\.ico).*)',
  ],
};

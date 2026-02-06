/**
 * 微信登录回调 API
 * 处理微信 OAuth 回调
 */

import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get('code');
  const state = searchParams.get('state');

  // 验证必要的参数
  if (!code) {
    return NextResponse.redirect(
      new URL('/sign-in?error=missing_code', request.url)
    );
  }

  try {
    // TODO: 实现 Better Auth 集成
    // 1. 使用 code 换取 access_token
    // 2. 获取用户信息
    // 3. 创建或更新用户会话
    // 4. 重定向到应用首页

    // 临时重定向到登录页（携带 code）
    const redirectUrl = new URL('/sign-in', request.url);
    redirectUrl.searchParams.set('wechat_code', code);
    if (state) {
      redirectUrl.searchParams.set('state', state);
    }

    return NextResponse.redirect(redirectUrl);
  } catch (error) {
    console.error('Wechat callback error:', error);
    return NextResponse.redirect(
      new URL('/sign-in?error=wechat_auth_failed', request.url)
    );
  }
}

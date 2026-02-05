/**
 * 移动端根布局
 * 从 LobeChat 借鉴：移动端专属布局结构
 *
 * 功能：
 * - 移动端视口适配
 * - 底部导航栏
 * - 安全区域适配（刘海屏）
 */

import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { MobileTabBar } from '@/components/layouts/mobile-tab-bar';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Muniu - AI Chat',
  description: 'AI-powered chatbot with multiple agents',
  // 移动端应用名称
  appleMobileWebAppCapable: 'yes',
  appleMobileWebAppStatusBarStyle: 'default',
  appleMobileWebAppTitle: 'Muniu',
};

/**
 * 移动端视口配置
 * 从 LobeChat 借鉴的移动端视口优化
 */
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  minimumScale: 1,
  maximumScale: 1, // 禁止缩放
  userScalable: false, // 移动端禁止缩放
  viewportFit: 'cover', // 适配刘海屏
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#000000' },
  ],
};

interface MobileLayoutProps {
  children: React.ReactNode;
}

export default function MobileLayout({ children }: MobileLayoutProps) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <div className="mobile-container h-screen w-full overflow-hidden bg-background">
          {/* 主内容区域 */}
          <main className="mobile-main h-full overflow-y-auto pb-16">
            {children}
          </main>

          {/* 底部导航栏 */}
          <MobileTabBar />
        </div>
      </body>
    </html>
  );
}

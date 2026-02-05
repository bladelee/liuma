/**
 * 动态路由入口
 * 从 LobeChat 借鉴：根据变体参数切换移动端/桌面端布局
 *
 * 路由格式: /{variants}/*
 * - {variants} = locale__isMobile (如: zh-CN__1)
 *
 * 示例:
 * - /zh-CN__1/chat  -> 移动端聊天页面
 * - /zh-CN__0/chat  -> 桌面端聊天页面（使用现有 (chat) 路由组）
 */

import { redirect } from 'next/navigation';
import { headers } from 'next/headers';

interface PageProps {
  params: Promise<{
    variants: string;
  }>;
}

/**
 * 移动端路由器
 */
async function MobileRouter() {
  // TODO: 实现移动端页面
  return (
    <div className="flex h-screen items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold">移动端页面开发中...</h1>
        <p className="text-muted-foreground">Muniu Mobile H5</p>
      </div>
    </div>
  );
}

/**
 * 桌面端路由器
 * 重定向到现有的 (chat) 路由组
 */
async function DesktopRouter({ pathname }: { pathname: string }) {
  redirect(pathname || '/chat');
}

/**
 * 默认导出：路由分发器
 */
export default async function VariantRouter(props: PageProps) {
  const headersList = await headers();
  const params = await props.params;
  const { variants } = params;

  // 从 URL 中提取原始路径（移除变体前缀）
  const pathname = headersList.get('x-pathname') || '/';

  // 解析路由变体
  const isMobile = variants.includes('__1');

  // 根据设备类型分发到不同的路由器
  if (isMobile) {
    return <MobileRouter />;
  }

  return <DesktopRouter pathname={pathname} />;
}

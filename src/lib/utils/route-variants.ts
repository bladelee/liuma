/**
 * 路由变体系统
 * 从 LobeChat 借鉴：根据设备和语言生成不同的路由变体
 *
 * 用途：
 * - 实现 mobile/desktop 路由分离
 * - 支持多语言路由
 * - SEO 友好的 URL 结构
 *
 * 序列化格式: locale__isMobile (如: "zh-CN__1")
 */

export type RouteVariant = {
  isMobile: boolean;
  locale: string;
};

const SPLITTER = '__';

/**
 * 路由变体工具类
 */
export class RouteVariants {
  /**
   * 序列化路由变体为字符串
   * @example
   * RouteVariants.serialize({ isMobile: true, locale: 'zh-CN' })
   * // 返回: "zh-CN__1"
   */
  static serialize(variant: RouteVariant): string {
    return [variant.locale, Number(variant.isMobile)].join(SPLITTER);
  }

  /**
   * 反序列化字符串为路由变体
   * @example
   * RouteVariants.deserialize("zh-CN__1")
   * // 返回: { isMobile: true, locale: 'zh-CN' }
   */
  static deserialize(serialized: string): RouteVariant {
    try {
      const parts = serialized.split(SPLITTER);
      if (parts.length !== 2) {
        return { isMobile: false, locale: 'zh-CN' };
      }

      const [locale, isMobileStr] = parts;
      const isMobile = isMobileStr === '1';

      return {
        isMobile,
        locale: locale || 'zh-CN',
      };
    } catch {
      return { isMobile: false, locale: 'zh-CN' };
    }
  }

  /**
   * 从请求头中获取当前路由变体
   */
  static fromHeaders(headers: Headers): RouteVariant {
    // 从 accept-language 获取语言
    const acceptLanguage = headers.get('accept-language') || 'zh-CN';
    const locale = acceptLanguage
      .split(',')[0]
      .split('-')[0];

    // 从 user-agent 判断设备类型
    const userAgent = headers.get('user-agent') || '';
    const isMobile = /Mobile|Android|iPhone|iPad/i.test(userAgent);

    return {
      isMobile,
      locale: `zh-${locale === 'zh' ? 'CN' : locale.toUpperCase()}`,
    };
  }

  /**
   * 检查是否为移动端变体
   */
  static isMobileVariant(serialized: string): boolean {
    const variant = this.deserialize(serialized);
    return variant.isMobile;
  }

  /**
   * 获取默认变体
   */
  static getDefault(): RouteVariant {
    return {
      isMobile: false,
      locale: 'zh-CN',
    };
  }
}

/**
 * 生成路由路径
 * @param basePath - 基础路径 (如 "/chat")
 * @param variant - 路由变体
 * @returns 完整路由路径
 *
 * @example
 * generateRoutePath("/chat", { isMobile: true, locale: 'zh-CN' })
 * // 返回: "/zh-CN__1/chat"
 */
export function generateRoutePath(basePath: string, variant?: RouteVariant): string {
  const v = variant || RouteVariants.getDefault();
  const serialized = RouteVariants.serialize(v);

  // PC 端不添加变体前缀（保持简洁）
  if (!v.isMobile) {
    return basePath;
  }

  // 移动端添加变体前缀
  return `/${serialized}${basePath}`;
}

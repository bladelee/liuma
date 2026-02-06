/**
 * 移动端设备信息检测
 * 从 LobeChat 借鉴：详细的设备检测
 */

export type DeviceType = 'mobile' | 'tablet' | 'desktop';
export type OSType = 'ios' | 'android' | 'windows' | 'macos' | 'linux' | 'unknown';
export type BrowserType = 'chrome' | 'safari' | 'firefox' | 'edge' | 'wechat' | 'unknown';

export interface DeviceInfo {
  type: DeviceType;
  os: OSType;
  browser: BrowserType;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isWeChat: boolean;
  isStandalone: boolean;
  screenWidth: number;
  screenHeight: number;
  pixelRatio: number;
}

/**
 * 获取设备信息
 */
export function getDeviceInfo(): DeviceInfo {
  if (typeof window === 'undefined') {
    return {
      type: 'desktop',
      os: 'unknown',
      browser: 'unknown',
      isMobile: false,
      isTablet: false,
      isDesktop: true,
      isWeChat: false,
      isStandalone: false,
      screenWidth: 1920,
      screenHeight: 1080,
      pixelRatio: 1,
    };
  }

  const userAgent = navigator.userAgent;
  const screenWidth = window.screen.width;
  const screenHeight = window.screen.height;
  const pixelRatio = window.devicePixelRatio || 1;

  // 检测操作系统
  let os: OSType = 'unknown';
  if (/iPhone|iPad|iPod/.test(userAgent)) {
    os = 'ios';
  } else if (/Android/.test(userAgent)) {
    os = 'android';
  } else if (/Windows/.test(userAgent)) {
    os = 'windows';
  } else if (/Mac OS X/.test(userAgent)) {
    os = 'macos';
  } else if (/Linux/.test(userAgent)) {
    os = 'linux';
  }

  // 检测浏览器
  let browser: BrowserType = 'unknown';
  if (/MicroMessenger/.test(userAgent)) {
    browser = 'wechat';
  } else if (/Chrome/.test(userAgent) && !/Edge/.test(userAgent)) {
    browser = 'chrome';
  } else if (/Safari/.test(userAgent) && !/Chrome/.test(userAgent)) {
    browser = 'safari';
  } else if (/Firefox/.test(userAgent)) {
    browser = 'firefox';
  } else if (/Edge/.test(userAgent)) {
    browser = 'edge';
  }

  // 检测设备类型
  const isMobile = /Mobile|Android|iPhone|iPad|iPod/.test(userAgent) && !/iPad/.test(userAgent);
  const isTablet = /iPad|Tablet/.test(userAgent) || (isMobile && screenWidth >= 768);
  const isDesktop = !isMobile && !isTablet;

  let type: DeviceType = 'desktop';
  if (isMobile) type = 'mobile';
  else if (isTablet) type = 'tablet';

  // 检测是否为独立应用（PWA）
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as any).standalone === true;

  // 检测是否在微信中
  const isWeChat = browser === 'wechat';

  return {
    type,
    os,
    browser,
    isMobile,
    isTablet,
    isDesktop,
    isWeChat,
    isStandalone,
    screenWidth,
    screenHeight,
    pixelRatio,
  };
}

/**
 * 检测是否支持触摸
 */
export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;

  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    // @ts-ignore
    navigator.msMaxTouchPoints > 0
  );
}

/**
 * 获取安全区域 insets
 */
export function getSafeAreaInsets() {
  if (typeof window === 'undefined') {
    return { top: 0, bottom: 0, left: 0, right: 0 };
  }

  const style = getComputedStyle(document.documentElement);
  return {
    top: parseInt(style.getPropertyValue('--safe-area-inset-top') || '0', 10),
    bottom: parseInt(style.getPropertyValue('--safe-area-inset-bottom') || '0', 10),
    left: parseInt(style.getPropertyValue('--safe-area-inset-left') || '0', 10),
    right: parseInt(style.getPropertyValue('--safe-area-inset-right') || '0', 10),
  };
}

/**
 * 检测是否为低端设备
 */
export function isLowEndDevice(): boolean {
  if (typeof window === 'undefined') return false;

  const memory = (performance as any).memory;
  const cores = navigator.hardwareConcurrency || 2;

  // 内存小于 2GB 或核心数小于 4 视为低端设备
  return (memory && memory.limit < 2000000000) || cores < 4;
}

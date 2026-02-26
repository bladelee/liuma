/**
 * PWA Registration Component
 * 在客户端注册 Service Worker
 *
 * 从 Serwist 文档推荐的做法
 */

"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    serwist: any;
  }
}

export default function RegisterPWA() {
  useEffect(() => {
    if ("serviceWorker" in navigator && window.serwist !== undefined) {
      window.serwist.register();
    }
  }, []);

  return null;
}

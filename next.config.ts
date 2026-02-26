import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import withSerwistInit from "@serwist/next";

// 抑制 Serwist Turbopack 警告
process.env.SERWIST_SUPPRESS_TURBOPACK_WARNING = "1";

const BUILD_OUTPUT = process.env.NEXT_STANDALONE_OUTPUT
  ? "standalone"
  : undefined;

export default () => {
  const nextConfig: NextConfig = {
    output: BUILD_OUTPUT,
    cleanDistDir: true,
    devIndicators: {
      position: "bottom-right",
    },
    env: {
      NO_HTTPS: process.env.NO_HTTPS,
      POSTGRES_URL: process.env.POSTGRES_URL,
    },
    experimental: {
      taint: true,
      authInterrupts: true,
    },
  };
  const withNextIntl = createNextIntlPlugin();

  // 集成 Serwist PWA
  // 注意：@serwist/next 暂不支持 Turbopack，所以在开发环境禁用
  const withSerwist = withSerwistInit({
    swSrc: "src/app/sw.ts",
    swDest: "public/sw.js",
    // 在非生产环境禁用（因为使用了Turbopack）
    disable: process.env.NODE_ENV !== "production",
    // 可选配置
    cacheOnNavigation: false,
    register: true,
    reloadOnOnline: true,
    scope: "/",
    globPublicPatterns: ["**/*"],
  });

  return withSerwist(withNextIntl(nextConfig));
};

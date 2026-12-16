import * as path from 'node:path';
import { defineConfig } from '@rspress/core';

const BASE = process.env.DOC_BASE || '/';
// 配置文件在仓库根，文档源（mdx / 静态资源 / PWA 组件）仍在 __site__/
const SITE_ROOT = path.join(__dirname, '__site__');

export default defineConfig({
  root: SITE_ROOT,
  title: 'howler-audio-manager',
  description: 'Howler.js audio manager, enum-driven sounds for H5.',
  lang: 'zh',
  base: BASE,
  head: [
    ['link', { rel: 'manifest', href: `${BASE}manifest.webmanifest` }],
    ['link', { rel: 'icon', type: 'image/png', href: `${BASE}icon-192.png` }],
    ['link', { rel: 'apple-touch-icon', href: `${BASE}icon-192.png` }],
    ['meta', { name: 'theme-color', content: '#0b1020' }],
    ['meta', { name: 'mobile-web-app-capable', content: 'yes' }],
    ['meta', { name: 'apple-mobile-web-app-capable', content: 'yes' }],
    ['meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' }],
    ['meta', { name: 'apple-mobile-web-app-title', content: 'howler-audio-manager' }],
  ],
  globalUIComponents: [path.join(SITE_ROOT, '_pwa-update.tsx')],
  builderConfig: {
    source: {
      define: {
        __DOC_BASE__: JSON.stringify(BASE),
      },
    },
    // 注意：不要给 @jswork/howler-audio-manager 加 alias。rspack 处理这种
    // 「包名 -> src 源码」的别名时会在 SSG 阶段 panic；demo 直接用相对路径引 src。
  },
  themeConfig: {
    socialLinks: [
      {
        icon: 'github',
        mode: 'link',
        content: 'https://github.com/afeiship/howler-audio-manager',
      },
    ],
  },
});

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目定位

`@jswork/howler-audio-manager` 是一个已发布的 NPM 库：在 howler.js 之上做「一个 manager 管全部音频」。仓库根即库本体，**没有 workspace 子包**；构建用 rslib，文档站用 Rspress v2，测试用 vitest。

核心边界：只管「装载 / 播放 / 缓存 / 单例通道 / 事件 / 清理」，不提供 UI、不做暂停/进度条、不碰浏览器自动播放策略。

## 常用命令

- `pnpm typecheck` — TypeScript 类型检查（`src` + `__tests__`）
- `pnpm test` — vitest（jsdom + Testing Library），不是 bun test / jest
- `pnpm build` — rslib 构建（ESM + CJS + 单文件 d.ts）
- `pnpm docs:dev` — Rspress 文档站
- `pnpm docs:build` — 构建到 `doc_build/`，再由 `scripts/stamp.mjs` 写入 SW 指纹
- `pnpm release` — release-it

## 架构

- `src/manager.ts` — `AudioManager<K>`：`effectCache`（key → Howl）、`urlAudioCache`（url → Howl）、`preloadPromises`（去重进行中的加载）、`activeUrlHowl`（单例通道）、`listeners`（事件总线）
- `src/react.tsx` — `AudioManagerProvider` + `useAudio` / `useAudioEvent` / `useGlobalVolume` / `usePreload`
- `src/types.ts` — 公开类型；`HowlerLike` 是为了绕开 `@types/howler` 的导出缺陷（见下）
- `src/index.ts` — 全部导出（不需要 tree-shaking 拆分，`react` 只在 `react.tsx` 里用到）

## 运行时要点（改代码前必读）

- `playEffect` 播放前先 `stop()` 上一次，并清掉旧的 `play`/`end`/`stop`/`playerror` 回调（防止上一轮闭包残留）
- `playUrl` 的 `singleton`（默认 true）管的是**不同 URL 之间**的抢占；同一个 URL 重复播放无论 `singleton` 与否都先 `stop()`
- `preloadUrl` 对同一 URL 复用进行中的 Promise；加载失败会从缓存删除，下次重建重试
- `setGlobalVolume` / `mute` 走的是 howler 全局，不改单个 Howl 的 `volume`，否则会与 `options.volume` 相乘
- 播放通道（`html5`）只在 Howl 构造时生效：默认值来自 `options.html5`，其次 `options.howl.html5`，缺省 Web Audio；每次请求用 `resolveHtml5` 解析 per-call 覆盖，`ensureUrlHowl` 发现「请求通道 ≠ 缓存通道」就 stop + unload 后重建，并同步 `urlHtml5` 记录。**本库不做任何 UA / 平台判断**，要不要 HTML5 通道（例如 iOS 静音开关场景）由业务显式传入
- `destroy()` 卸载所有 Howl + 清两个缓存 + 清预加载表 + 清监听 + 重置单例通道
- 事件在 `emit` 里 `try/catch` 包裹回调，单个监听抛错只 `console.error`，不影响播放

## 构建配置（rslib.config.ts）

- 产物：`index.mjs` / `index.cjs` / `index.d.ts`（api-extractor 单文件）
- 包是 `"type": "module"`，CJS 必须 `.cjs` 后缀
- `dts` 只开在 esm 项
- **不要在公开签名里用 `typeof Howler`**：`@types/howler` 用 `export { Howler }` 导出一个全局 `var`，api-extractor 会报 `Unable to analyze the export "Howler"`，单文件 d.ts 直接失败。用 `src/types.ts` 的 `HowlerLike` 结构类型代替（只声明 volume / mute / stop）

## 测试约定

- `__tests__/index.spec.ts`（manager）与 `__tests__/react.spec.tsx`（hooks），Howler 用 `__tests__/mock-howler.ts` 替身经构造器注入
- 用例现在显式 `import { describe, expect, test, vi } from 'vitest'`；`spyOn` 已换成 `vi.spyOn`
- 数字型 key 的用例通过 `manager as unknown as AudioManager<number>` 换泛型视图，不要退回 `as any`

## 文档站与 PWA

- `rspress.config.ts` 在仓库根，`root` 指向 `__site__/`；**不要给包名加 alias**（rspack 会 panic），demo 用相对路径 `../../src` 引源码
- demo 全部包在 `__site__/_demos/stage.tsx` 的 `Stage` 里：howler 需要浏览器环境，SSG 阶段不能求值，`Stage` 用 `useMounted` 做「挂载后才渲染」
- audio manager 由 `_demos/manager.ts` 的 `getManager()` 懒创建，不要在模块顶层 `new AudioManager()`
- demo 音频放在 `__site__/public/audio/`，用 `AUDIO('x.ext')` 拼上 `__DOC_BASE__`：音效 / BGM 是脚本合成的 WAV，两段语音是 `elp tts` 生成的真实 TTS MP3（`voice-a.mp3` / `voice-b.mp3`）
- `__site__/public/sw.js` + `_pwa-update.tsx` 提供 PWA 更新提示；SW 不调 `skipWaiting()`

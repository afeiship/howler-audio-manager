# howler-audio-manager：单包 rslib + Rspress v2 重构

- 日期：2026-12-16
- 状态：已实施

## 背景

仓库原本是「tsup + bun test」：`tsup.config.ts` 出 ESM/CJS/UMD 三份产物（minify 且文件名 `.cjs.js` / `.esm.js`），测试用 `bun:test` + `@happy-dom/global-registrator`（`bunfig.toml` 预载），`tsconfig.json` 是 `noImplicitAny: false` 的老配置，没有文档站。

同作者的 `antd-form-schema`、`antd-form-schema-crud`、`react-tiny-state`、`react-modal-hub` 已经统一成「单包 rslib + Rspress v2 文档站 + PWA + 可交互 demo + GitHub Actions → Pages」，本仓库按同一套骨架改造，并额外解决「音频 demo 必须真的能出声」。

## 目标

1. 构建换 rslib：`dist/index.mjs` / `index.cjs` / `index.d.ts`，不 minify，`howler` / `react` external。
2. 测试从 `bun:test` 迁到 vitest（jsdom），用例逻辑不变。
3. 打开 `strict` 后把源码/测试的类型问题真正修掉，不用 `noImplicitAny: false` 绕过。
4. 新增 `__site__/` 文档站（6 页）与 5 个可点、可听的 demo。
5. GitHub Actions 构建部署到 Pages，带 PWA（manifest + SW + 更新提示），并启用 Pages。

## 关键决策

### 1. 单文件 d.ts 与 `@types/howler` 的冲突

`@types/howler/index.d.ts` 末尾是：

```ts
export { Howler };          // 指向 declare global 里的 var Howler
```

api-extractor 分析到这个导出直接抛 `Unable to analyze the export "Howler"`，bundled d.ts 完全出不来（`dts: true` 只是绕过去，但会吐一整棵 `dist/src/**` 目录，很丑）。

解决：`src/types.ts` 新增 **`HowlerLike`** 结构类型（只声明 manager 用到的 `volume` / `mute` / `stop`），`AudioManager` 的 `HowlerInstance` 与 `inject.HowlerObj` 都用它。这样 howler 的 `Howler` 导出不再进入分析图，d.ts 成功压成单文件（`Howl` 类会被内联进来，属可接受）。

副作用：`inject` 的类型比之前更宽松（不再要求完整的 `HowlerGlobal`），只影响测试注入，是好事。

### 2. 严格模式带来的两处真实修复

- `loadEffects`：`map[key as any]` 在 `strict` 下报 TS7053，改成 `map[typedKey]`（`typedKey` 已经是 `K`）。
- 数字 key 的测试用例：`manager.playEffect(1)` 在 `AudioManager<string>` 上不合法，改成 `manager as unknown as AudioManager<number>` 的泛型视图，而不是 `as any` 掩盖。

### 3. 测试迁移

`import { ... } from 'bun:test'` → `'vitest'`，`spyOn` → `vi.spyOn`；删掉 `__tests__/setup.ts` 与 `bunfig.toml`（happy-dom 注册器不再需要，`environment: 'jsdom'` 覆盖）。`mock-howler.ts` 原样保留，构造器注入本来就不依赖测试框架。

### 4. 音频 demo 必须真的能响

demo 不掺假：`__site__/public/audio/` 里放脚本生成的 WAV（click / success / fail / voice-a / voice-b / bgm），时长 40ms ~ 1.1s，带淡入淡出避免爆音。页面用 `AUDIO(name)` 拼 `__DOC_BASE__` 得到真实 URL。

### 5. 管理器懒创建 + SSG 安全

howler 需要 `window` / `AudioContext`，Rspress 走 SSG。所以：

- `_demos/stage.tsx` 的 `Stage` 用 `useMounted()` 做「挂载后才渲染 children」；
- `_demos/manager.ts` 的 `getManager()` 在第一次调用时才 `new AudioManager()` + `loadEffects()`，模块顶层不碰 howler。

### 6. 不加包名 alias

和 `react-modal-hub` 一样，`builderConfig.resolve.alias` 指到 `src` 会让 rspack 在 SSG 阶段 panic（`should be ESMExportImportedSpecifierDependency`）。demo 用相对路径 `../../src` / `../../src/react`。

## 实施步骤

1. 重写 `package.json`（`type: module`、exports → dist 三种产物、scripts 换 rslib/vitest/rspress/release-it）。
2. 写 `tsconfig.json`（strict + Bundler）、`tsconfig.build.json`、`rslib.config.ts`、`vitest.config.mts`、`vitest.setup.ts`；删 `tsup.config.ts` / `bunfig.toml` / `__tests__/setup.ts`。
3. 迁移测试 → `pnpm test` 40 passed（2 files）。
4. `pnpm build`：先撞 TS7053，修 `loadEffects`；再撞 api-extractor 的 `Howler` 缺陷，引入 `HowlerLike`；最终 `index.mjs` 12.6 kB / `index.cjs` 15.6 kB / `index.d.ts` 389 行单文件。
5. 生成 demo 音频（python `wave`，22050Hz 单声道）、写 `__site__/` 配置、PWA 资源、`scripts/stamp.mjs`、`.github/workflows/deploy-docs.yml`（`DOC_BASE=/howler-audio-manager/`）。
6. 写 `_demos/`（stage / manager / demo.css / basic / effects / url / events / react）与 6 个 mdx。
7. `pnpm docs:build` 通过；dev server 逐页实测（真的听了声音、看了日志）。
8. 重写 README 的开发段落、更新 llms.txt、新增 CLAUDE.md、本 spec。
9. `gh api` 启用 Pages（`build_type=workflow`）后提交。

## 验证清单

- [x] `pnpm test` 40 passed（2 files）
- [x] `pnpm build` 三种产物 + 单文件 d.ts（绕过 api-extractor 缺陷）
- [x] `pnpm docs:build` 6 页 + sitemap，`doc_build/audio/*.wav` 已随站点产出
- [x] 首页点 `success` → 真的出声，面板显示 `end {"type":"effect","key":"success"}`
- [x] effects 页 `removeEffect` → 徽标变 `not loaded`、播放按钮禁用；`loadEffect` 恢复
- [x] url 页先 A 后 B（singleton 开）→ 只响 B；`preloadUrl(voice-a)` 状态 `idle → loaded`
- [x] events 页能看到 `load`×3 / `play` / `end` / `volume` 完整序列
- [x] react 页 `usePreload` 变 `loaded`、`useAudioEvent('end')` 计数从 0 → 1、滑块显示 `0.80`

## 后续

- 发版由作者 `pnpm release`（`prepublishOnly` 会跑 typecheck + test + build）。
- 若 Pages 404：`gh api -X POST /repos/afeiship/howler-audio-manager/pages -f build_type=workflow`（本次已执行）。

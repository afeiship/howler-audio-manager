import { readFileSync } from 'node:fs';
import * as path from 'node:path';
import { pluginReact } from '@rsbuild/plugin-react';
import { defineConfig } from '@rslib/core';

const pkg = JSON.parse(readFileSync(path.join(process.cwd(), 'package.json'), 'utf8'));

// lib 级 banner：js 与 dts 各注入一次，替代原 tsup 默认行为。
const BANNER = [
  '/*!',
  ` * name: ${pkg.name}`,
  ` * description: ${pkg.description}`,
  ` * homepage: ${pkg.homepage}`,
  ` * version: ${pkg.version}`,
  ' */',
].join('\n');

export default defineConfig({
  plugins: [pluginReact()],
  source: {
    entry: {
      index: './src/index.ts',
    },
  },
  banner: { js: BANNER, dts: BANNER },
  output: {
    // 浏览器库：react / howler 由 peerDependencies 自动 external
    target: 'web',
    sourceMap: true,
    // 库产物不压缩，方便排查
    minify: false,
  },
  lib: [
    {
      format: 'esm',
      // 声明文件用 api-extractor 压成单个 dist/index.d.ts，
      // 并用独立的 tsconfig.build.json 限定范围，避免把 __tests__、配置文件也出成声明
      dts: { bundle: { tsconfigPath: './tsconfig.build.json' } },
      output: { filename: { js: '[name].mjs' } },
    },
    {
      format: 'cjs',
      // 声明文件两种格式共用同一批 .d.ts，只在 esm 项生成，避免两个 lib 并发写同一个文件
      dts: false,
      // 包是 "type": "module"，cjs 产物必须用 .cjs 后缀，否则 require() 会静默拿到空对象
      output: { filename: { js: '[name].cjs' } },
    },
  ],
});

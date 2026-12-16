import { useEffect, useState, type ReactNode } from 'react';
import './demo.css';

declare const __DOC_BASE__: string;

/** 文档站 base（部署在子路径时由 DOC_BASE 注入）。 */
export const BASE = typeof __DOC_BASE__ === 'string' ? __DOC_BASE__ : '/';

/** demo 用的音频文件都在 `__site__/public/audio/` 下。 */
export const AUDIO = (file: string) => `${BASE}audio/${file}`;

/**
 * Rspress 走 SSG：服务端没有 window / AudioContext，howler 只能在浏览器里跑。
 * 所有 demo 都用这个 hook 保证「挂载后才渲染」。
 */
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

export function Stage({
  label,
  children,
  minHeight = 220,
}: {
  label: string;
  children: ReactNode;
  minHeight?: number;
}) {
  const mounted = useMounted();
  return (
    <div className="demo-stage">
      <div className="demo-label">{label}</div>
      {mounted ? children : <div style={{ minHeight }} />}
    </div>
  );
}

export function ValuePanel({ title, value }: { title: string; value: unknown }) {
  const text = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  return (
    <div className="demo-value">
      <div className="demo-value__title">{title}</div>
      <pre>{text}</pre>
    </div>
  );
}

export function LogPanel({
  title = '事件日志',
  lines,
  empty = '还没有事件，点点上面的按钮。',
}: {
  title?: string;
  lines: string[];
  empty?: string;
}) {
  return (
    <div className="demo-log">
      <div className="demo-log__title">{title}</div>
      {lines.length ? (
        lines.map((line, index) => (
          <div className="demo-log__line" key={`${index}-${line}`}>
            {line}
          </div>
        ))
      ) : (
        <div className="demo-log__empty">{empty}</div>
      )}
    </div>
  );
}

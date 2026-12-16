import { useEffect, useRef, useState } from 'react';
import { getManager, SFX, URLS } from './manager';
import { Stage, LogPanel } from './stage';

const EVENTS = ['play', 'end', 'stop', 'load', 'error', 'volume'] as const;

export function EventsDemo() {
  const manager = getManager();
  const [lines, setLines] = useState<string[]>([]);
  const [subscribed, setSubscribed] = useState(true);
  const seqRef = useRef(0);

  useEffect(() => {
    if (!subscribed) return;

    const subs = EVENTS.map((event) =>
      manager.on(event, (payload) => {
        seqRef.current += 1;
        const id = String(seqRef.current).padStart(2, '0');
        setLines((prev) => [...prev.slice(-11), `${id} ${event.padEnd(6)} ${JSON.stringify(payload)}`]);
      })
    );

    return () => subs.forEach((sub) => sub.destroy());
  }, [manager, subscribed]);

  return (
    <Stage label="on(event) → { destroy }">
      <div className="demo-row">
        <button
          type="button"
          className="demo-btn demo-btn--primary"
          onClick={() => manager.playEffect(SFX.Success)}
        >
          playEffect(success)
        </button>
        <button
          type="button"
          className="demo-btn demo-btn--primary"
          onClick={() => manager.playUrl(URLS.voiceA)}
        >
          playUrl(voice-a)
        </button>
        <button type="button" className="demo-btn" onClick={() => manager.setGlobalVolume(0.5)}>
          setGlobalVolume(0.5)
        </button>
        <button type="button" className="demo-btn" onClick={() => setSubscribed((prev) => !prev)}>
          {subscribed ? '退订（destroy）' : '重新订阅'}
        </button>
        <button type="button" className="demo-btn" onClick={() => setLines([])}>
          清空日志
        </button>
      </div>

      <LogPanel lines={lines} />

      <div className="demo-hint">
        事件名只有 <code>play</code> / <code>end</code> / <code>stop</code> / <code>load</code> /
        <code>error</code> / <code>volume</code>；payload 里的 <code>type</code> 区分
        <code>effect</code> / <code>url</code> / <code>manager</code>，所以一个订阅能同时看两类音频。
        退订后按钮照常响，只是没有新日志。
      </div>
    </Stage>
  );
}

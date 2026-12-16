import { useEffect, useState } from 'react';
import { getManager, SFX, type SfxKey } from './manager';
import { Stage } from './stage';

const LABELS: Record<SfxKey, string> = {
  click: 'click（按钮点击）',
  success: 'success（操作成功）',
  fail: 'fail（操作失败）'
};

export function BasicDemo() {
  const manager = getManager();
  const [volume, setVolume] = useState(() => manager.getGlobalVolume());
  const [muted, setMuted] = useState(false);
  const [last, setLast] = useState<string>('-');

  useEffect(() => {
    const subs = [
      manager.on('play', (p) => setLast(`play   ${JSON.stringify(p)}`)),
      manager.on('end', (p) => setLast(`end    ${JSON.stringify(p)}`)),
      manager.on('error', (p) => setLast(`error  ${JSON.stringify(p)}`))
    ];
    return () => subs.forEach((sub) => sub.destroy());
  }, [manager]);

  return (
    <Stage label="playEffect / setGlobalVolume / mute / stopAll">
      <div className="demo-row">
        {(Object.keys(LABELS) as SfxKey[]).map((key) => (
          <button
            type="button"
            className="demo-btn demo-btn--primary"
            key={key}
            onClick={() => manager.playEffect(key)}
          >
            {LABELS[key]}
          </button>
        ))}
        <button type="button" className="demo-btn" onClick={() => manager.stopAll()}>
          stopAll
        </button>
        <button
          type="button"
          className={`demo-btn${muted ? ' demo-btn--danger' : ''}`}
          onClick={() => {
            const next = !muted;
            setMuted(next);
            manager.mute(next);
          }}
        >
          {muted ? '取消静音' : '静音'}
        </button>
      </div>

      <div className="demo-range">
        全局音量 {volume.toFixed(2)}
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={volume}
          onChange={(event) => {
            const next = Number(event.target.value);
            setVolume(next);
            manager.setGlobalVolume(next);
          }}
        />
      </div>

      <div className="demo-value">
        <div className="demo-value__title">最近一次事件</div>
        <pre>{last}</pre>
      </div>

      <div className="demo-hint">
        三个音效在 <code>loadEffects()</code> 时就以 <code>preload: true</code> 预加载，所以点击即响；
        <code>setGlobalVolume</code> 动的是 howler 的全局音量，<code>mute</code> 同理，两者都不改单个 Howl 的
        <code>volume</code>，所以不会被重复相乘。
      </div>
    </Stage>
  );
}

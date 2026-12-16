import { useState } from 'react';
import { getManager, URLS } from './manager';
import { Stage, ValuePanel } from './stage';

export function UrlDemo() {
  const manager = getManager();
  const [singleton, setSingleton] = useState(true);
  const [loop, setLoop] = useState(false);
  const [preload, setPreload] = useState<string>('idle');

  return (
    <Stage label="playUrl / preloadUrl / singleton">
      <div className="demo-row">
        <button
          type="button"
          className="demo-btn demo-btn--primary"
          onClick={() => manager.playUrl(URLS.voiceA, { singleton, loop })}
        >
          playUrl(voice-a)
        </button>
        <button
          type="button"
          className="demo-btn demo-btn--primary"
          onClick={() => manager.playUrl(URLS.voiceB, { singleton, loop })}
        >
          playUrl(voice-b)
        </button>
        <button type="button" className="demo-btn" onClick={() => manager.playUrl(URLS.bgm, { singleton, loop })}>
          playUrl(bgm)
        </button>
        <button type="button" className="demo-btn" onClick={() => manager.stopAll()}>
          停止全部
        </button>
      </div>

      <div className="demo-row">
        <label className="demo-range">
          <input
            type="checkbox"
            checked={singleton}
            onChange={(event) => setSingleton(event.target.checked)}
          />
          singleton（新音频停掉上一个）
        </label>
        <label className="demo-range">
          <input type="checkbox" checked={loop} onChange={(event) => setLoop(event.target.checked)} />
          loop
        </label>
        <button
          type="button"
          className="demo-btn"
          onClick={() => {
            setPreload('loading');
            manager.preloadUrl(URLS.voiceA).then(
              () => setPreload('loaded'),
              (error) => setPreload(`error: ${String(error)}`)
            );
          }}
        >
          preloadUrl(voice-a)
        </button>
      </div>

      <ValuePanel
        title="当前设置"
        value={{ singleton, loop, 'preload(voice-a)': preload }}
      />

      <div className="demo-hint">
        先点 <code>voice-a</code> 再点 <code>voice-b</code>：<code>singleton</code> 为 true 时 A 立刻停掉，只留 B；
        关掉它就能听到两段叠在一起。同一个 URL 重复播放时一定会先 <code>stop</code>（防叠音），
        <code>singleton</code> 管的是「不同 URL 之间」。
      </div>
    </Stage>
  );
}

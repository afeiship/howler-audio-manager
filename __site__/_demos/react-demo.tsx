import { useMemo, useState } from 'react';
import {
  AudioManagerProvider,
  useAudio,
  useAudioEvent,
  useGlobalVolume,
  usePreload
} from '../../src/react';
import { getManager, SFX, URLS } from './manager';
import { Stage, ValuePanel } from './stage';

function Playground() {
  const audio = useAudio();
  const [volume, setVolume] = useGlobalVolume();
  const [ended, setEnded] = useState(0);
  const preloadUrls = useMemo(() => [URLS.voiceA, URLS.voiceB], []);
  const preload = usePreload(preloadUrls);

  useAudioEvent('end', (payload) => {
    setEnded((count) => count + 1);
    void payload;
  });

  return (
    <>
      <div className="demo-row">
        <button
          type="button"
          className="demo-btn demo-btn--primary"
          onClick={() => audio.playEffect(SFX.Click)}
        >
          useAudio().playEffect(click)
        </button>
        <button
          type="button"
          className="demo-btn demo-btn--primary"
          onClick={() => audio.playUrl(URLS.voiceA)}
        >
          playUrl(voice-a)
        </button>
      </div>

      <div className="demo-range">
        useGlobalVolume → {volume.toFixed(2)}
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={volume}
          onChange={(event) => setVolume(Number(event.target.value))}
        />
      </div>

      <ValuePanel
        title="usePreload([voice-a, voice-b]) / useAudioEvent('end')"
        value={{ preload, ended }}
      />

      <div className="demo-hint">
        <code>useGlobalVolume</code> 是双向的：拖动滑块写回 manager，别处改了音量这个滑块也会跟着动
        （内部订阅了 <code>volume</code> 事件）。<code>useAudioEvent</code> 用 ref 保存最新回调，
        所以闭包里不会拿到旧的 <code>ended</code>。
      </div>
    </>
  );
}

export function ReactDemo() {
  const manager = getManager();

  return (
    <Stage label="AudioManagerProvider + hooks">
      <AudioManagerProvider manager={manager}>
        <Playground />
      </AudioManagerProvider>
    </Stage>
  );
}

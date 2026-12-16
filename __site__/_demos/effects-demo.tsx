import { useState } from 'react';
import { EFFECT_URLS, getManager, SFX, type SfxKey } from './manager';
import { Stage } from './stage';

const KEYS = Object.values(SFX) as SfxKey[];

export function EffectsDemo() {
  const manager = getManager();
  const [, forceRender] = useState(0);
  const refresh = () => forceRender((n) => n + 1);

  return (
    <Stage label="loadEffect / hasEffect / stopEffect / removeEffect">
      <div className="demo-list">
        {KEYS.map((key) => {
          const loaded = manager.hasEffect(key);
          return (
            <div className="demo-list__item" key={key}>
              <span className="demo-list__key">{key}</span>
              <span className={`demo-tag ${loaded ? 'demo-tag--on' : 'demo-tag--off'}`}>
                {loaded ? 'in effectCache' : 'not loaded'}
              </span>
              <button
                type="button"
                className="demo-btn demo-btn--primary"
                disabled={!loaded}
                onClick={() => {
                  manager.playEffect(key);
                  refresh();
                }}
              >
                playEffect
              </button>
              <button
                type="button"
                className="demo-btn"
                disabled={!loaded}
                onClick={() => manager.stopEffect(key)}
              >
                stopEffect
              </button>
              <button
                type="button"
                className="demo-btn demo-btn--danger"
                disabled={!loaded}
                onClick={() => {
                  manager.removeEffect(key);
                  refresh();
                }}
              >
                removeEffect
              </button>
              <button
                type="button"
                className="demo-btn"
                disabled={loaded}
                onClick={() => {
                  manager.loadEffect(key, EFFECT_URLS[key]);
                  refresh();
                }}
              >
                loadEffect
              </button>
            </div>
          );
        })}
      </div>

      <div className="demo-hint">
        <code>effectCache</code> 以枚举 key 为索引。<code>removeEffect</code> 会 <code>unload()</code>
        并删除条目，此时再 <code>playEffect</code> 只会 <code>console.warn</code> 并返回 <code>undefined</code>；
        <code>loadEffect</code> 再把它装回来。打开控制台能看到那条警告。
      </div>
    </Stage>
  );
}

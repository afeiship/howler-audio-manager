import { AudioManager } from '../../src/index';
import { AUDIO } from './stage';

/** 业务侧的枚举：库里只要求 key 是 string | number 的联合。 */
export const SFX = {
  Click: 'click',
  Success: 'success',
  Fail: 'fail'
} as const;

export type SfxKey = (typeof SFX)[keyof typeof SFX];

export const EFFECT_URLS: Record<SfxKey, string> = {
  click: AUDIO('click.wav'),
  success: AUDIO('success.wav'),
  fail: AUDIO('fail.wav')
};

export const URLS = {
  // 真实 TTS 语音（elp tts 生成，24kHz MP3）：对应线上「听力题朗读 / 口语反馈」这类动态音频
  voiceA: AUDIO('voice-a.mp3'),
  voiceB: AUDIO('voice-b.mp3'),
  bgm: AUDIO('bgm.wav')
};

let manager: AudioManager<SfxKey> | null = null;

/**
 * 懒加载单例：howler 需要浏览器环境，不能在 SSG 阶段求值，
 * 所以由 demo 在挂载后的 effect 里第一次调用它。
 */
export function getManager(): AudioManager<SfxKey> {
  if (!manager) {
    manager = new AudioManager<SfxKey>({ defaultVolume: 0.8 });
    manager.loadEffects(EFFECT_URLS);
  }
  return manager;
}

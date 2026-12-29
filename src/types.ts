import type { HowlOptions } from 'howler';

/**
 * `howler` 全局单例 `Howler` 的结构化类型。
 *
 * 为什么不直接用 `typeof Howler`：`@types/howler` 用 `export { Howler }` 把一个
 * 全局 `var` 当导出，api-extractor 分析时会报 "Unable to analyze the export Howler"，
 * 单文件 d.ts 就出不来。这里只声明管理类真正用到的三个方法。
 */
export interface HowlerLike {
  volume(volume?: number): unknown;
  mute(muted: boolean): unknown;
  stop(): unknown;
}

/** Howler options that callers may override; `src` and `preload` are managed by AudioManager. */
export type HowlSettings = Partial<Omit<HowlOptions, 'src'>>;

export interface AudioManagerOptions {
  /** Default global volume (0.0 to 1.0), defaults to 1.0 */
  defaultVolume?: number;
  /**
   * 默认播放通道：`true` = HTML5 `<audio>`（Howler `html5: true`），`false` = Howler 默认的
   * Web Audio。只管辖本 manager 创建的 Howl，缺省 `false`。
   *
   * 本库不做浏览器 / UA 嗅探：要不要走 HTML5 通道由业务决定。典型场景是 iPhone 侧边
   * Ring/Silent 开关——`<audio>` 走 media(playback) 通道，静音下仍然出声；Web Audio 默认
   * 映射到 ambient，会被静音开关掐掉。
   * @default false
   */
  html5?: boolean;
  /** Default Howler options applied to every Howl instance created by this manager. */
  howl?: HowlSettings;
}

/** 单个 Howl 的通道与 Howler 选项覆盖（URL 音频与预设音效共用）。 */
export interface UrlHowlOptions {
  /**
   * 单个实例的通道覆盖：`true` = HTML5 `<audio>`，`false` = Web Audio；缺省沿用 manager 的 `html5`。
   * 对已缓存的 URL 同样生效：通道与缓存不一致时会重建该 Howl（Howler 的 `html5` 只能在构造时决定）。
   */
  html5?: boolean;
  /** Additional Howler options applied when this URL's Howl instance is created. */
  howl?: HowlSettings;
}

export interface PlayOptions {
  /** Play volume override (0.0 to 1.0) */
  volume?: number;
  /** Callback triggered when playback starts */
  onStart?: (soundId: number) => void;
  /** Callback triggered when playback ends */
  onEnd?: (soundId: number) => void;
  /** Callback triggered when playback encounters an error */
  onError?: (soundId: number, error: unknown) => void;
  /** Callback triggered when playback is manually stopped */
  onStop?: (soundId: number) => void;
}

export interface PlayUrlOptions extends PlayOptions, UrlHowlOptions {
  /** Whether to loop the audio, defaults to false */
  loop?: boolean;
  /** Whether to stop currently playing URL audio, defaults to true */
  singleton?: boolean;
}

export type PreloadUrlOptions = UrlHowlOptions;

export type AudioEventType = 'play' | 'end' | 'stop' | 'pause' | 'error' | 'load' | 'volume';

export interface AudioEventPayload<K = string> {
  type: 'effect' | 'url' | 'manager';
  key?: K;
  url?: string;
  soundId?: number;
  volume?: number;
  error?: unknown;
}

export interface EventSubscription {
  destroy: () => void;
}

export type SoundResourceMap<K extends string | number> = Record<K, string>;

import type { HowlOptions } from 'howler';

/** Howler options that callers may override; `src` and `preload` are managed by AudioManager. */
export type HowlSettings = Partial<Omit<HowlOptions, 'src'>>;

export interface AudioManagerOptions {
  /** Default global volume (0.0 to 1.0), defaults to 1.0 */
  defaultVolume?: number;
  /** Default Howler options applied to every Howl instance created by this manager. */
  howl?: HowlSettings;
}

export interface UrlHowlOptions {
  /** Shorthand for forcing HTML5 Audio for this URL, useful when remote audio cannot be decoded through XHR. */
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

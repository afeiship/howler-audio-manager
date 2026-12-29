import { Howl, Howler } from 'howler';
import type {
  AudioManagerOptions,
  PlayOptions,
  PlayUrlOptions,
  PreloadUrlOptions,
  HowlSettings,
  UrlHowlOptions,
  AudioEventType,
  AudioEventPayload,
  EventSubscription,
  SoundResourceMap,
  HowlerLike
} from './types';

export class AudioManager<K extends string | number = string> {
  private effectCache = new Map<K, Howl>();
  private urlAudioCache = new Map<string, Howl>();
  /** 每个 URL 缓存实例实际使用的通道，用于发现「本次请求的通道和缓存不一致」 */
  private urlHtml5 = new Map<string, boolean>();
  private preloadPromises = new Map<string, Promise<void>>();
  private activeUrlHowl: Howl | null = null;
  private globalVolume = 1.0;
  private howlSettings: HowlSettings = {};
  private defaultHtml5 = false;
  private listeners = new Map<AudioEventType, Set<(payload: AudioEventPayload<K>) => void>>();

  private HowlConstructor: typeof Howl;
  private HowlerInstance: HowlerLike;

  constructor(
    options?: AudioManagerOptions,
    inject?: { HowlClass?: typeof Howl; HowlerObj?: HowlerLike }
  ) {
    this.HowlConstructor = inject?.HowlClass ?? Howl;
    this.HowlerInstance = inject?.HowlerObj ?? Howler;
    this.howlSettings = options?.howl ?? {};
    // 通道只认显式配置：options.html5 优先，其次 howl.html5，缺省 Web Audio。
    // 不做 UA 判断，业务自己决定要不要 HTML5 通道。
    this.defaultHtml5 = options?.html5 ?? options?.howl?.html5 ?? false;
    if (typeof options?.defaultVolume === 'number') {
      this.setGlobalVolume(options.defaultVolume);
    }
  }

  /** 本 manager 的默认通道：`true` = HTML5 `<audio>`，`false` = Web Audio */
  getHtml5(): boolean {
    return this.defaultHtml5;
  }

  /** 单次请求的通道：per-call `html5` > per-call `howl.html5` > manager 默认 */
  private resolveHtml5(options?: UrlHowlOptions): boolean {
    if (options?.html5 !== undefined) return options.html5;
    if (options?.howl?.html5 !== undefined) return options.howl.html5;
    return this.defaultHtml5;
  }

  /** 统一的 Howl 构造：通道始终显式写入，避免 howlSettings 与 per-call 覆盖互相打架 */
  private createHowl(src: string, options: UrlHowlOptions | undefined, html5: boolean): Howl {
    return new this.HowlConstructor({
      ...this.howlSettings,
      ...options?.howl,
      src: [src],
      preload: true,
      html5
    });
  }

  hasEffect(key: K): boolean {
    return this.effectCache.has(key);
  }

  loadEffect(key: K, url: string, options?: UrlHowlOptions): void {
    if (this.effectCache.has(key)) {
      this.effectCache.get(key)!.unload();
    }
    const howl = this.createHowl(url, options, this.resolveHtml5(options));
    howl.on('load', () => {
      this.emit('load', { type: 'effect', key, url });
    });
    howl.on('loaderror', (_id: number, error: unknown) => {
      this.emit('error', { type: 'effect', key, url, error });
    });
    this.effectCache.set(key, howl);
  }

  loadEffects(map: SoundResourceMap<K>, options?: UrlHowlOptions): void {
    Object.keys(map).forEach((key) => {
      const typedKey = (isNaN(Number(key)) ? key : Number(key)) as K;
      this.loadEffect(typedKey, map[typedKey], options);
    });
  }

  playEffect(key: K, options?: PlayOptions): number | undefined {
    const howl = this.effectCache.get(key);
    if (!howl) {
      console.warn(`[AudioManager] Effect not found for key: ${String(key)}.`);
      return undefined;
    }

    if (howl.playing()) {
      howl.stop();
    }

    if (typeof options?.volume === 'number') {
      howl.volume(options.volume);
    }

    // Clear handlers from previous plays to avoid stale/duplicate callbacks.
    howl.off('play');
    howl.off('end');
    howl.off('stop');
    howl.off('playerror');

    howl.once('play', (soundId: number) => {
      options?.onStart?.(soundId);
      this.emit('play', { type: 'effect', key, soundId });
    });

    howl.once('end', (soundId: number) => {
      if (typeof options?.volume === 'number') {
        howl.volume(1);
      }
      options?.onEnd?.(soundId);
      this.emit('end', { type: 'effect', key, soundId });
    });

    howl.once('stop', (soundId: number) => {
      if (typeof options?.volume === 'number') {
        howl.volume(1);
      }
      options?.onStop?.(soundId);
      this.emit('stop', { type: 'effect', key, soundId });
    });

    howl.once('playerror', (soundId: number, error: unknown) => {
      options?.onError?.(soundId, error);
      this.emit('error', { type: 'effect', key, soundId, error });
    });

    return howl.play();
  }

  stopEffect(key: K): void {
    const howl = this.effectCache.get(key);
    if (howl) {
      howl.stop();
    }
  }

  removeEffect(key: K): void {
    const howl = this.effectCache.get(key);
    if (howl) {
      howl.unload();
      this.effectCache.delete(key);
    }
  }

  preloadUrl(url: string, options?: PreloadUrlOptions): Promise<void> {
    const existing = this.urlAudioCache.get(url);
    if (existing && existing.state() === 'loaded' && this.urlHtml5.get(url) === this.resolveHtml5(options)) {
      return Promise.resolve();
    }

    const pending = this.preloadPromises.get(url);
    if (pending) {
      return pending;
    }

    const howl = this.ensureUrlHowl(url, options);

    const promise = new Promise<void>((resolve, reject) => {
      howl.once('load', () => {
        resolve();
      });

      howl.once('loaderror', (_id: number, error: unknown) => {
        this.urlAudioCache.delete(url);
        reject(error);
      });
    });

    this.preloadPromises.set(url, promise);
    const settle = () => {
      if (this.preloadPromises.get(url) === promise) {
        this.preloadPromises.delete(url);
      }
    };
    promise.then(settle, settle);

    return promise;
  }

  preloadUrls(urls: string[], options?: PreloadUrlOptions): Promise<void[]> {
    return Promise.all(urls.map((url) => this.preloadUrl(url, options)));
  }

  private createUrlHowl(url: string, options?: UrlHowlOptions): Howl {
    const html5 = this.resolveHtml5(options);
    const howl = this.createHowl(url, options, html5);
    howl.on('load', () => {
      this.emit('load', { type: 'url', url });
    });
    howl.on('loaderror', (_id: number, error: unknown) => {
      this.urlAudioCache.delete(url);
      this.urlHtml5.delete(url);
      this.emit('error', { type: 'url', url, error });
    });
    this.urlAudioCache.set(url, howl);
    this.urlHtml5.set(url, html5);
    return howl;
  }

  /**
   * 取（或重建）某个 URL 的 Howl：
   * - 通道与本次请求一致且不是失败终态 → 复用缓存；
   * - 通道不一致（业务换了默认通道或本次显式覆盖）→ 旧实例 stop + unload 后重建，
   *   因为 Howler 的 `html5` 只在构造时生效；
   * - 处于 unloaded（加载失败后卸载）→ 重建，给一次重试机会。
   */
  private ensureUrlHowl(url: string, options?: UrlHowlOptions): Howl {
    const html5 = this.resolveHtml5(options);
    const cached = this.urlAudioCache.get(url);
    if (cached && this.urlHtml5.get(url) === html5 && cached.state() !== 'unloaded') {
      return cached;
    }

    if (cached) {
      if (cached.playing()) cached.stop();
      cached.unload();
      this.urlAudioCache.delete(url);
      this.urlHtml5.delete(url);
      if (this.activeUrlHowl === cached) {
        this.activeUrlHowl = null;
      }
    }

    return this.createUrlHowl(url, options);
  }

  playUrl(url: string, options?: PlayUrlOptions): number {
    const howl = this.ensureUrlHowl(url, options);

    // Singleton mutex: stop currently active URL audio if singleton !== false
    const isSingleton = options?.singleton !== false;
    if (
      isSingleton &&
      this.activeUrlHowl &&
      this.activeUrlHowl !== howl &&
      this.activeUrlHowl.playing()
    ) {
      this.activeUrlHowl.stop();
    }

    // Overlap prevention on the same audio instance
    if (howl.playing()) {
      howl.stop();
    }

    if (options?.loop !== undefined) {
      howl.loop(options.loop);
    }

    if (typeof options?.volume === 'number') {
      howl.volume(options.volume);
    }

    if (isSingleton) {
      this.activeUrlHowl = howl;
    }

    // Clear handlers from previous plays to avoid stale/duplicate callbacks.
    howl.off('play');
    howl.off('end');
    howl.off('stop');
    howl.off('playerror');

    howl.once('play', (soundId: number) => {
      options?.onStart?.(soundId);
      this.emit('play', { type: 'url', url, soundId });
    });

    howl.once('end', (soundId: number) => {
      if (typeof options?.volume === 'number') {
        howl.volume(1);
      }
      options?.onEnd?.(soundId);
      this.emit('end', { type: 'url', url, soundId });
      if (this.activeUrlHowl === howl && !howl.loop()) {
        this.activeUrlHowl = null;
      }
    });

    howl.once('stop', (soundId: number) => {
      if (typeof options?.volume === 'number') {
        howl.volume(1);
      }
      options?.onStop?.(soundId);
      this.emit('stop', { type: 'url', url, soundId });
      if (this.activeUrlHowl === howl) {
        this.activeUrlHowl = null;
      }
    });

    howl.once('playerror', (soundId: number, error: unknown) => {
      options?.onError?.(soundId, error);
      this.emit('error', { type: 'url', url, soundId, error });
      if (this.activeUrlHowl === howl) {
        this.activeUrlHowl = null;
      }
    });

    return howl.play();
  }

  stopUrl(url: string): void {
    const howl = this.urlAudioCache.get(url);
    if (howl) {
      howl.stop();
    }
  }

  on(event: AudioEventType, handler: (payload: AudioEventPayload<K>) => void): EventSubscription {
    const set = this.listeners.get(event) ?? new Set<(payload: AudioEventPayload<K>) => void>();
    this.listeners.set(event, set);
    set.add(handler);
    return {
      destroy: () => {
        set.delete(handler);
      }
    };
  }

  protected emit(event: AudioEventType, payload: AudioEventPayload<K>): void {
    const set = this.listeners.get(event);
    if (set) {
      set.forEach((handler) => {
        try {
          handler(payload);
        } catch (err) {
          console.error(`[AudioManager] Error in event listener for ${event}:`, err);
        }
      });
    }
  }

  getGlobalVolume(): number {
    return this.globalVolume;
  }

  setGlobalVolume(volume: number): void {
    this.globalVolume = volume;
    this.HowlerInstance.volume(volume);
    this.emit('volume', { type: 'manager', volume });
  }

  mute(muted: boolean): void {
    this.HowlerInstance.mute(muted);
  }

  stopAll(): void {
    this.HowlerInstance.stop();
    this.activeUrlHowl = null;
  }

  destroy(): void {
    this.effectCache.forEach((howl) => howl.unload());
    this.urlAudioCache.forEach((howl) => howl.unload());
    this.effectCache.clear();
    this.urlAudioCache.clear();
    this.urlHtml5.clear();
    this.preloadPromises.clear();
    this.listeners.clear();
    this.activeUrlHowl = null;
  }
}

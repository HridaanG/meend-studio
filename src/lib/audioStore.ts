/**
 * Tiny dependency-free audio state store shared across persistent AudioRail
 * and craft-proof islands (ABToggle, StemSoloBar) across ClientRouter swaps.
 */

export interface AudioTrackPayload {
  id: string;
  title: string;
  subtitle?: string;
  originTag?: 'catalog' | 'study' | 'wip' | 'reel';
  audioUrl: string;
  peaks?: number[];
}

export interface AudioState {
  isVisible: boolean;
  isPlaying: boolean;
  isLoading: boolean;
  trackId: string | null;
  title: string;
  subtitle: string;
  originTag: string;
  audioUrl: string | null;
  peaks: number[];
  currentTime: number;
  duration: number;
  error: string | null;
}

type Listener = (state: AudioState) => void;

const INITIAL_STATE: AudioState = {
  isVisible: false,
  isPlaying: false,
  isLoading: false,
  trackId: null,
  title: '',
  subtitle: '',
  originTag: '',
  audioUrl: null,
  peaks: [],
  currentTime: 0,
  duration: 0,
  error: null,
};

interface AudioStore {
  getState: () => AudioState;
  setState: (partial: Partial<AudioState>) => void;
  subscribe: (fn: Listener) => () => void;
  pauseOthers: (sourceId: string) => void;
}

function createAudioStore(): AudioStore {
  let state: AudioState = { ...INITIAL_STATE };
  const listeners = new Set<Listener>();

  return {
    getState: () => state,
    setState: (partial) => {
      state = { ...state, ...partial };
      listeners.forEach((fn) => fn(state));
    },
    subscribe: (fn) => {
      listeners.add(fn);
      fn(state);
      return () => {
        listeners.delete(fn);
      };
    },
    pauseOthers: (sourceId) => {
      window.dispatchEvent(new CustomEvent('meend:pause-others', { detail: { sourceId } }));
    },
  };
}

export function getAudioStore(): AudioStore {
  if (typeof window === 'undefined') return createAudioStore();
  const win = window as unknown as { __meendAudioStore?: AudioStore };
  if (!win.__meendAudioStore) {
    win.__meendAudioStore = createAudioStore();
  }
  return win.__meendAudioStore;
}

/** Shared lazy AudioContext + AudioBuffer cache for zero-stutter switching. */
export function getSharedAudioContext(): AudioContext {
  const win = window as unknown as { __meendAudioCtx?: AudioContext };
  if (!win.__meendAudioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    win.__meendAudioCtx = new Ctx();
  }
  return win.__meendAudioCtx;
}

const bufferCache = new Map<string, Promise<AudioBuffer>>();

export function loadAudioBuffer(ctx: AudioContext, url: string): Promise<AudioBuffer> {
  const existing = bufferCache.get(url);
  if (existing) return existing;
  const promise = fetch(url)
    .then((res) => {
      if (!res.ok) throw new Error(`Audio unavailable (${res.status})`);
      return res.arrayBuffer();
    })
    .then((arr) => ctx.decodeAudioData(arr))
    .catch((err) => {
      bufferCache.delete(url);
      throw err;
    });
  bufferCache.set(url, promise);
  return promise;
}

export function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const rem = total % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

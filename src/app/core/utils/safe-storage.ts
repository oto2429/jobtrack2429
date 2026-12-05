interface StorageLike {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
}

/** Storage wrapper that never throws (private mode, blocked storage). */
function createSafeStorage(kind: 'localStorage' | 'sessionStorage'): StorageLike {
  const target = (): Storage | null => {
    try {
      return window[kind];
    } catch {
      return null;
    }
  };
  return {
    get(key) {
      try {
        return target()?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        target()?.setItem(key, value);
      } catch {
        // storage unavailable: the value just will not persist
      }
    },
    remove(key) {
      try {
        target()?.removeItem(key);
      } catch {
        // storage unavailable
      }
    },
  };
}

export const safeStorage = createSafeStorage('localStorage');
export const safeSession = createSafeStorage('sessionStorage');

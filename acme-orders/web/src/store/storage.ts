// file: acme-orders/web/src/store/storage.ts
import type { StateStorage } from "zustand/middleware";

// Wraps a storage so that failures (quota exceeded, storage disabled) never reach the
// action that called `set`: reads give "nothing saved", writes are skipped. The same
// promise as useLocalStorageState (Section 2.4.7): a failed save never breaks a click.
export function safeStorage(getStorage: () => StateStorage<void>): StateStorage<void> {
  return {
    getItem: (name) => {
      try {
        return getStorage().getItem(name);
      } catch {
        return null;
      }
    },
    setItem: (name, value) => {
      try {
        getStorage().setItem(name, value);
      } catch {
        // The state already changed in memory; only saving failed.
      }
    },
    removeItem: (name) => {
      try {
        getStorage().removeItem(name);
      } catch {
        // Nothing to undo.
      }
    },
  };
}

export const safeLocalStorage = safeStorage(() => localStorage);

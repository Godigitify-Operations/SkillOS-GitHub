/**
 * Safe Web Storage utilities that guard against SSR, private/incognito browsing
 * restrictions, and storage quota exceptions.
 */
function createSafeStorage(getStorage: () => Storage) {
  return {
    getItem(key: string): string | null {
      try {
        return typeof window !== "undefined" ? getStorage().getItem(key) : null;
      } catch {
        return null;
      }
    },

    setItem(key: string, value: string): void {
      try {
        if (typeof window !== "undefined") {
          getStorage().setItem(key, value);
        }
      } catch {
        // Ignore quota or disabled storage errors
      }
    },

    removeItem(key: string): void {
      try {
        if (typeof window !== "undefined") {
          getStorage().removeItem(key);
        }
      } catch {
        // Ignore storage errors
      }
    },
  };
}

export const safeSessionStorage = createSafeStorage(() => window.sessionStorage);
export const safeLocalStorage = createSafeStorage(() => window.localStorage);

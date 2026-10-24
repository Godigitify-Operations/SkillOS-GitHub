/**
 * Safe sessionStorage utilities that guard against SSR, private/incognito browsing
 * restrictions, and storage quota exceptions.
 */
export const safeSessionStorage = {
  getItem(key: string): string | null {
    try {
      return typeof window !== "undefined" ? window.sessionStorage.getItem(key) : null;
    } catch {
      return null;
    }
  },

  setItem(key: string, value: string): void {
    try {
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(key, value);
      }
    } catch {
      // Ignore quota or disabled storage errors
    }
  },

  removeItem(key: string): void {
    try {
      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors
    }
  },
};

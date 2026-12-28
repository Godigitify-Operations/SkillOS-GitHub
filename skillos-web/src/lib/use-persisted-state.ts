import * as React from "react"
import { safeSessionStorage } from "@/lib/safe-storage"

/** Narrow to a spreadable object — excludes arrays and null. */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

/**
 * A hook that syncs state with localStorage.
 *
 * @param key The unique key for localStorage
 * @param initialValue The initial value if no value is found in localStorage
 * @param appId Optional app identifier to namespace storage
 * @param mergeWithInitial Spread the stored value over `initialValue` instead of
 *   replacing it, so keys the stored payload predates keep their default. The
 *   merge is one level deep, and a stored value that is not a plain object is
 *   discarded in favour of `initialValue`. Read once, when the hook mounts.
 *
 * @example
 * ```tsx
 * // Without the flag, a payload written before `pageSize` existed returns it as
 * // `undefined`; with it, the default survives.
 * const [prefs, setPrefs] = usePersistedState(
 *   'jobs-table',
 *   { sorting: [], pageSize: 25 },
 *   undefined,
 *   true
 * )
 * ```
 */
export function usePersistedState<T>(
  key: string | undefined,
  initialValue: T,
  appId?: string,
  mergeWithInitial = false
): [T, React.Dispatch<React.SetStateAction<T>>] {
  // Use a ref to store the actual storage key
  const storageKey = React.useMemo(() => {
    if (!key) return null
    return appId ? `${appId}-${key}` : key
  }, [key, appId])

  // Get initial value from localStorage or use initialValue
  const [state, setState] = React.useState<T>(() => {
    if (!storageKey) return initialValue

    try {
      const item = safeSessionStorage.getItem(storageKey)
      if (!item) return initialValue

      const parsed = JSON.parse(item)
      if (mergeWithInitial) {
        // A payload that cannot be merged (null, an array, a primitive — corrupt
        // storage or a key collision) is discarded rather than handed back: the
        // caller asked for an object with every key of `initialValue` present,
        // and returning the payload unchanged is what makes a destructure throw.
        return isPlainObject(parsed) && isPlainObject(initialValue)
          ? ({ ...initialValue, ...parsed } as T)
          : initialValue
      }
      return parsed
    } catch (error) {
      console.warn(`Error reading localStorage key "${storageKey}":`, error)
      return initialValue
    }
  })

  // Sync state to localStorage with debounce
  React.useEffect(() => {
    if (!storageKey) return

    const timeoutId = setTimeout(() => {
      try {
        safeSessionStorage.setItem(storageKey, JSON.stringify(state))
      } catch (error) {
        console.warn(`Error writing localStorage key "${storageKey}":`, error)
      }
    }, 300)

    return () => clearTimeout(timeoutId)
  }, [storageKey, state])

  return [state, setState]
}

/**
 * A hook that manages a complex state object persisted in localStorage.
 *
 * @param key The unique key for localStorage
 * @param initialValue The initial state object
 * @param appId Optional app identifier to namespace storage
 */
export function usePersistedComplexState<T extends Record<string, unknown>>(
  key: string | undefined,
  initialValue: T,
  appId?: string
): [T, (updates: Partial<T>) => void, () => void] {
  // `mergeWithInitial` guards against stored payloads written by an older build
  // that predate keys added since — replacing wholesale would hand consumers
  // `undefined` for those keys (for a table, a missing `pagination` throws).
  const [state, setState] = usePersistedState<T>(key, initialValue, appId, true)

  const updateState = React.useCallback((updates: Partial<T>) => {
    setState((prev) => ({ ...prev, ...updates }))
  }, [setState])

  const resetState = React.useCallback(() => {
    if (key) {
      const storageKey = appId ? `${appId}-${key}` : key
      safeSessionStorage.removeItem(storageKey)
    }
    setState(initialValue)
  }, [key, appId, initialValue, setState])

  return [state, updateState, resetState]
}

// Preferences and the save slot live in this browser's localStorage. A host
// that runs the game in a frame without storage replaces both methods with
// its own; callers keep their try/catch either way. A browser told to keep
// nothing for the site throws at the very name: then nothing was kept.

/** Where a run keeps itself (src/keeper.ts). The first to go where there is no room. */
export const auto = 'atx-auto-1'
export const store = {
  getItem(key: string): string | null {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  setItem(key: string, value: string): void {
    try {
      localStorage.setItem(key, value)
    } catch (e) {
      const spare = key === auto ? '' : store.getItem(auto)
      if (!spare) throw e
      localStorage.setItem(auto, '')
      try {
        localStorage.setItem(key, value)
      } catch (e) {
        // Not for want of that much: it may stay.
        localStorage.setItem(auto, spare)
        throw e
      }
    }
  },
}

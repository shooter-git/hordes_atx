// Preferences and the save slot live in this browser's localStorage. A host
// that runs the game in a frame without storage replaces both methods with
// its own; callers keep their try/catch either way. A browser told to keep
// nothing for the site throws at the very name: then nothing was kept.
export const store = {
  getItem(key: string): string | null {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  setItem: (key: string, value: string): void => localStorage.setItem(key, value),
}

// Preferences and the save slot live in this browser's localStorage. A host
// that runs the game in a frame without storage replaces both methods with
// its own; callers keep their try/catch either way.
export const store = {
  getItem: (key: string): string | null => localStorage.getItem(key),
  setItem: (key: string, value: string): void => localStorage.setItem(key, value),
}

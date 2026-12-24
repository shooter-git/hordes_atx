// A run under way alone, or loaded from a save, can hold the player under
// another id than the one the room gives them.
export function under(snapshot: string, id: string) {
  const { players, saver } = JSON.parse(snapshot).state,
    ids = Object.keys(players),
    mine = saver ?? (ids.includes(id) ? id : ids[0])
  if (!mine || mine === id) return snapshot
  // A friend may have had that place on the evening it was saved.
  return snapshot.replaceAll(`"${id}"`, `"${id}-"`).replaceAll(`"${mine}"`, `"${id}"`)
}

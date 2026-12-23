// The saved simulation owns both clocks. Changing the day length changes the
// onset of the outage, never the flash cadence. Pausing freezes both.
export const openingHour = 10
export const outageHour = openingHour + 24
export const gridPower = { value: 1 }
export const redLight = { value: 1 }
export const windTime = { value: 0 }
export const simulationHz = 60
// Share of the bridge colony in the air, from sunset until full dark.
export const duskFlight = { value: 0 }

export function setGridTime(hour: number, tick: number) {
  windTime.value = tick / simulationHz
  const h = hour % 24
  duskFlight.value = Math.max(0, Math.min(1, (h - 17.2) / 0.3, (19 - h) / 0.6))
  gridPower.value = Number(hour < outageHour)
  redLight.value = gridPower.value * Number(tick % simulationHz < simulationHz / 2)
}

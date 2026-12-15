// The saved simulation owns both clocks. Changing the day length changes the
// onset of the outage, never the flash cadence. Pausing freezes both.
export const openingHour = 10
export const outageHour = openingHour + 24
export const gridPower = { value: 1 }
export const redLight = { value: 1 }
export const simulationHz = 60

export function setGridTime(hour: number, tick: number) {
  gridPower.value = Number(hour < outageHour)
  redLight.value = gridPower.value * Number(tick % simulationHz < simulationHz / 2)
}

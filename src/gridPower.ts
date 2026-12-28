// The saved simulation owns both clocks. Changing the day length changes the
// onset of the outage, never the flash cadence. Pausing freezes both.
export const openingHour = 10
/** When the grid fails, unless the run says otherwise (State.outage): the morning of the second day. */
export const outageHour = openingHour + 24
export const gridPower = { value: 1 }
export const redLight = { value: 1 }
export const windTime = { value: 0 }
export const simulationHz = 60
// Share of the bridge colony in the air, from sunset until full dark.
export const duskFlight = { value: 0 }

// How it goes, in seconds of play. The lights sink and come back a few times,
// never more than two in a second. Then the city goes dark block by block from
// the lake north, and the Capitol last of all.
export const failing = { sweep: 3.4, spread: 6.6, jitter: 1.1, capitol: 13.2, over: 13.6 }
const dips: [until: number, level: number][] = [[0.12, 0.25], [0.6, 0.95], [0.75, 0.15], [1.7, 1], [1.85, 0.3], [2.3, 0.8], [2.45, 0.12], [Infinity, 1]]
/** Transformers going, as light on the horizon and to be heard: when, and which way on the map. */
export const bangs: [at: number, x: number, z: number][] = [[0.05, -0.9, 0.43], [1.75, 0.86, 0.5], [failing.sweep - 0.1, -0.35, 0.94], [9.4, 0.5, -0.87]]

/** x: seconds since the grid began to fail, or -1 before and long after. For the shaders. */
export const gridCut = { value: new Float32Array([-1, 0, 0, 0]) as unknown as number[] }

// The blocks of the street grid, 112 by 108.6 m from the middle of Congress
// and Seventh. The shader works out the same.
const c = 0.95354, s = 0.30125
function endsAt(x: number, z: number) {
  const u = c * x + s * z + 35, v = c * z - s * x
  if (Math.abs(u) < 170 && v > -80 && v < 235) return failing.capitol
  const i = Math.floor(u / 112), j = Math.floor((v - 675) / 108.6), dice = i * 0.7549 + j * 0.5698
  return failing.sweep + failing.spread * Math.max(0, Math.min(1, (1350 - (j + 0.5) * 108.6 - 675) / 1100)) + failing.jitter * (dice - Math.floor(dice))
}
const shareAt = (cut: number, ends: number) => (cut >= ends ? 0 : cut > ends - 0.5 && (cut - ends + 0.5) % 0.25 > 0.13 ? 0.2 : 1)
/** The power at a place, 0 to 1. */
export const powerAt = (x: number, z: number) => (gridCut.value[0] < 0 ? gridPower.value : gridPower.value * shareAt(gridCut.value[0], endsAt(x, z)))
/** The same for whatever a shader reads `gridPower` for (src/skyLight.ts). */
export const gridShare = `
uniform vec4 gridCut;
float gridShare(vec2 at){
  if(gridCut.x<0.)return 1.;
  float u=${c}*at.x+${s}*at.y+35.,v=${c}*at.y-${s}*at.x,ends=${failing.capitol};
  if(abs(u)>170.||v<-80.||v>235.){
    vec2 b=floor(vec2(u/112.,(v-675.)/108.6));
    ends=${failing.sweep}+${failing.spread}*clamp((1350.-(b.y+.5)*108.6-675.)/1100.,0.,1.)+${failing.jitter}*fract(b.x*.7549+b.y*.5698);
  }
  return gridCut.x>=ends?0.:(gridCut.x>ends-.5&&mod(gridCut.x-ends+.5,.25)>.13?.2:1.);
}
`
/** A transformer going up right now: how bright, 0 to 1, and which way it is. */
export const bang = { value: 0, x: 0, z: 0 }

/** seconds: how long a game hour lasts. Without it the grid goes from on to off at once. */
export function setGridTime(hour: number, tick: number, seconds = 0, outage = outageHour) {
  windTime.value = tick / simulationHz
  const h = hour % 24
  duskFlight.value = Math.max(0, Math.min(1, (h - 17.2) / 0.3, (19 - h) / 0.6))
  const since = (hour - outage) * seconds,
    going = hour >= outage && seconds > 0 && since < failing.over
  gridPower.value = hour < outage ? 1 : going ? dips.find(([until]) => since < until)![1] : 0
  gridCut.value[0] = going ? since : -1
  bang.value = 0
  if (going)
    for (const [at, x, z] of bangs) {
      const t = since - at
      if (t >= 0 && t < 0.5) Object.assign(bang, { value: (t < 0.07 || t > 0.16 ? 1 : 0.25) * (1 - t / 0.5), x, z })
    }
  redLight.value = gridPower.value * Number(tick % simulationHz < simulationHz / 2)
}

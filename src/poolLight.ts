import type * as T from 'three'
import { raw } from './column'
import type { Batch } from './mesh'

// The pools of the street lamps (src/pools.ts) on what lies flat on a street:
// lines, crossings, litter. They take the light the asphalt under them takes
// (`baked` in src/lighting.ts), or the white of them would be darker than the
// road by night.

export const lampAtlas = { value: null as T.Texture | null }
/** The hour of the day, by which the lamps come up and the ground's shade turns. */
export const solarHour = { value: 7.25 }
const row = 4096
/**
 * Marks what a batch was given since corner `start`, high up in V, where
 * nothing else is told by it. What has its U from `low` down or far up, for a
 * window or a kind of wall, stays as it is.
 */
export function streetLit(g: Batch, start = 0, low = -700) {
  const uv = raw(g.uv)
  for (let i = 2 * start; i < g.uv.length; i += 2) if (uv[i] > low && uv[i] < 700 && Math.abs(uv[i + 1]) < 1000) uv[i + 1] += row
}
/** The same in a batch with shop windows in it (src/shopGlass.ts), whose U begins at -512. */
export const shopLow = -100
export const poolUniforms = { streetLamps: lampAtlas, lampHour: solarHour }
export const poolVertex = (low = -700) => `
    vPooled=vec3((position.x+2100.)/3600.,(position.z+1500.)/4650.,step(${row - 1000}.,uv.y)*step(uv.y,${row + 1000}.)*step(${low}.,uv.x)*step(uv.x,700.));`
export const poolPars = 'uniform float lampHour;uniform sampler2D streetLamps;varying vec3 vPooled;\n'
/** What the lamps add to a colour there, to be put where a material's own light goes. Needs `gridPower`. */
export const poolGlsl = `
    if(vPooled.z>.99){
      float flatness=smoothstep(.7,.9,abs(dot(normal,viewMatrix[1].xyz)));
      float dusk=1.-smoothstep(6.35,7.9,lampHour)+smoothstep(16.7,18.1,lampHour);
      vec2 rim=min(vPooled.xy,1.-vPooled.xy);
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.2,.7,.28)*gridPower*textureLod(streetLamps,vPooled.xy,0.).r*dusk*flatness*smoothstep(0.,.015,min(rim.x,rim.y));
    }`

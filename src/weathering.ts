import * as T from 'three'

// One tiling mask (pipeline/surfaces/make.py) ages everything the city is
// built of: R fine mineral grain, G broad mottling, B rain streaks. It covers
// four metres; +v is up. Until it arrives, a plain mid value changes nothing.
const blank = new T.DataTexture(new Uint8Array([128, 128, 0, 0]), 1, 1)
blank.needsUpdate = true
export const weather = { value: blank as T.Texture }

export const weatherGlsl = `
uniform sampler2D weatherMap;
float hashAt(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
// The city's streets stand 17.5 degrees off north. x runs across Congress.
vec2 streetFrame(vec2 site){return vec2(dot(site,vec2(.95354,.30124)),dot(site,vec2(-.30124,.95354)));}
`

import { hash } from './mesh'

// Some of the infected still wear the uniform of the place they guarded:
// Travis County deputies at the county's courthouses, state troopers at the
// Capitol, and Austin police anywhere else, most of all at headquarters. The
// first 24 looks are anyone's (src/horde.ts); these two only come by post.
export const deputy = 24,
  trooper = 25,
  officer = 14

type Post = { x: number; z: number; reach: number; look: number; share: number }
export const posts: Post[] = [
  // The Blackwell-Thurman Criminal Justice Center and the Heman Marion Sweatt
  // courthouse share one block; then the Civil and Family Courts Facility at
  // 17th and Guadalupe; the Capitol and its grounds; and Austin police
  // headquarters on East Eighth.
  { x: -557, z: 128, reach: 115, look: deputy, share: 0.4 },
  { x: -245, z: -619, reach: 80, look: deputy, share: 0.45 },
  { x: -33, z: 1, reach: 190, look: trooper, share: 0.3 },
  { x: 502, z: 801, reach: 90, look: officer, share: 0.5 },
]
// Beyond one in 24 who draws the uniform by chance, a few more on patrol.
const patrol = 0.04

/** The uniform a body found here wears, if any: the same for the same body and place. */
export function uniformAt(id: string, x: number, z: number) {
  const post = posts.find((p) => Math.hypot(p.x - x, p.z - z) < p.reach)
  const draw = ((hash(id + 'post') >>> 7) % 1000) / 1000
  if (!post) return draw < patrol ? officer : undefined
  // On another force's ground, a body that would be city police is theirs.
  return draw < post.share || hash(id) % 24 === officer ? post.look : undefined
}

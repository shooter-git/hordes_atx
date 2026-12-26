import { hash } from './mesh'
import { within } from './city'

// Some of the infected still wear the uniform of the place they guarded:
// county deputies at the courthouses, state troopers at the Capitol and the
// university's own police on its campus. The city's officers have no post:
// they are spread evenly over the rest of the city, and no thicker at their
// headquarters. The first 24 looks are anyone's (src/horde.ts); the posted ones
// only come by post.
export const deputy = 24,
  trooper = 25,
  campus = 26,
  officer = 14

type Post = { x: number; z: number; reach: number; look: number; share: number }
export const posts: Post[] = [
  // The Blackwell-Thurman Criminal Justice Center and the Heman Marion Sweatt
  // courthouse share one block; then the Civil and Family Courts Facility at
  // 17th and Guadalupe; and the Capitol and its grounds.
  { x: -557, z: 128, reach: 115, look: deputy, share: 0.4 },
  { x: -245, z: -619, reach: 80, look: deputy, share: 0.45 },
  { x: -33, z: 1, reach: 190, look: trooper, share: 0.3 },
  // Royal-Memorial Stadium, and the University Police Building across Robert
  // Dedman from it.
  { x: 719, z: -1012, reach: 185, look: campus, share: 0.5 },
  { x: 921, z: -1040, reach: 45, look: campus, share: 0.45 },
]
// The rest of the campus is theirs too: some ten metres in from the middle of
// Guadalupe, Martin Luther King Jr. Boulevard and the I-35 frontage road, and
// north past the end of the map.
export const grounds: [number, number][] = [
  [-174, -790], [-180, -882], [-172, -1010], [-163, -1143], [-151, -1309], [-138, -1445], [-129, -1600], // prettier-ignore
  [1460, -1600], [1395, -1294], [1306, -1135], [1193, -940], [1097, -841], [1031, -749], [994, -678], [952, -582], [908, -440], // prettier-ignore
  [723, -497], [530, -561], [415, -598], [313, -633], [184, -677], [57, -714], [8, -731], [-54, -748], [-103, -766], // prettier-ignore
]
// Fewer than at a post: most of the people here were students.
const beat = { look: campus, share: 0.25 }
// Beyond one in 24 who draws the uniform by chance, a few more on patrol.
const patrol = 0.04

/** The uniform a body found here wears, if any: the same for the same body and place. */
export function uniformAt(id: string, x: number, z: number) {
  const post = posts.find((p) => Math.hypot(p.x - x, p.z - z) < p.reach) ?? (within(x, z, grounds) ? beat : undefined)
  const draw = ((hash(id + 'post') >>> 7) % 1000) / 1000
  if (!post) return draw < patrol ? officer : undefined
  // On another force's ground, a body that would be city police is theirs.
  return draw < post.share || hash(id) % 24 === officer ? post.look : undefined
}

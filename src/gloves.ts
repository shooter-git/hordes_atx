import { sideThumb, finger, fitLeather, forwardThumb, upright, type Fit } from './fit'
import { loads, fingerArc, thumbArc, pressLeather, type Carry } from './carry'
import fitShade from './data/fitShade.json'
import gloveShade from './data/gloveShade.json'
import * as T from 'three'
import { sheen, soiled, spatter } from './spatter'
import { Batch } from './mesh'

// Positions are in the held object's local frame. Each section describes
// a ring along the limb, with folded cuffs sharing their boundary rings.
type Section = [number, number, number, number, number, number, number?]
const V = T.Vector3
const poseNames = new Map([...loads].map(([name, pose]) => [pose, name]))
const tau = Math.PI * 2
const black = 0x232628,
  leather = 0x48463f,
  khaki = 0x796e56,
  shell = 0x384540
type Panel = 'palm' | 'digit' | 'thumb' | 'cuff' | 'sleeve'

function shape(
  g: Batch,
  rings: Section[],
  ref: T.Vector3,
  panel: Panel,
  n = 14,
  fold = 0,
  parallel = false
) {
  const centers = rings.map(([x, y, z]) => new V(x, y, z))
  const base = g.pos.length / 3
  const across = ref.clone()
  let distance = 0
  for (let i = 0; i < rings.length; i++) {
    const c = centers[i],
      dir = centers[Math.min(i + 1, rings.length - 1)]
        .clone()
        .sub(centers[Math.max(i - 1, 0)])
        .normalize()
    if (parallel) dir.set(0, 0, 1)
    across.addScaledVector(dir, -across.dot(dir)).normalize()
    const up = new V().crossVectors(dir, across)
    const [, , , rx, ry, color, luma = 1] = rings[i]
    if (i) distance += c.distanceTo(centers[i - 1])
    for (let j = 0; j < n; j++) {
      const a = (tau * j) / n,
        cs = Math.cos(a),
        sn = Math.sin(a)
      const wave = fold * (0.64 * Math.sin(a * 3 + i * 0.68) + 0.34 * Math.cos(a * 5 - i * 0.42))
      // Integral pads follow the bend of each knuckle so a separate strip
      // cannot detach as the camera moves. Flatten contact on the inside.
      const digit = panel === 'digit'
      const thumb = panel === 'thumb'
      const outside = digit ? sn : -sn
      const pad = digit ? Math.max(0, sn) ** 3 * Math.max(0, 1 - Math.abs(i-2)/2) : 0
      // The web continues down the palm on the little-finger side of
      // the thumb. Taper its thickness towards the raised knuckle pad.
      const web = thumb ? Math.max(0,-cs)**1.45 * Math.max(0,1-Math.abs(i-5)/4) : 0
      const bend = thumb ? Math.exp(-(((distance-.078)/.009)**2)) : 0
      const tuck = bend*(Math.cos(distance*1160-1.35*sn)-.7)
      const p = c.clone()
        .addScaledVector(across, rx * cs * (1 + wave + .044*tuck) - web*.004)
        .addScaledVector(up, ry * sn * (1 + wave + .039*tuck) + pad * .0038)
      // Signed distance across the fitted seam and length along it, in mm.
      // Follow the sides of each finger and curve around the thumb pad.
      let run = distance * 1000
      let cross = 100
      let shade = luma * (.935 + .065 * outside + .95 * wave)
      if (digit || thumb || panel === 'palm') {
        const reach = Math.hypot(p.x,p.z)
        // Ambient contact beneath the curled pads and in the thumb web.
        shade *= .47 + .53*T.MathUtils.smoothstep(reach,.018,.049)
        if (digit || thumb) {
          const crown = thumb ? .43 + .16*Math.sin(distance*37) : .49
          cross = (cs - crown) * rx * 1000
          shade *= .68 + .32*Math.abs(sn)
          if (thumb) {
            shade *= (.64 + .36*T.MathUtils.smoothstep(distance,.018,.056))*(1+.19*tuck-.28*web)
            if (distance > .079) shade *= 1.12
          }
        } else {
          cross = (sn+.52-.13*Math.sin(distance*31))*ry*1000
          shade *= .64 + .36*T.MathUtils.smoothstep(distance,.007,.042)
        }
      } else if (panel === 'cuff') {
        cross = Math.abs(run - 66.5) - 9.5
        run = a*43
      } else {
        cross = (cs-.53)*rx*1000
      }
      // Send a constant flat panel index separately from the two seam
      // coordinates. Adjacent shells never share vertices.
      g.vertex(p.x,p.y,p.z,pad>.65 ? khaki : color,run,cross,shade*(1+.21*pad))
      if (i) {
        const prev = base + (i - 1) * n,
          a0 = prev + j,
          b = prev + ((j + 1) % n)
        g.idx.push(a0, b, a0 + n, b, b + n, a0 + n)
      }
    }
  }
  for (let j = 1; j < n - 1; j++) {
    const end = base + (rings.length - 1) * n
    g.idx.push(base, base + j + 1, base + j, end, end + j, end + j + 1)
  }
}

// Shaped from the elbow cap to the shoulder. The whole sleeve changes
// length slightly as the pilot pulls a toggle, keeping the weave in place.
export const upperLength = 0.32
export function upperSleeve(side: number) {
  const g = new Batch()
  const rings: Section[] = []
  for (const [height, width, c = shell, light = 1] of [
    [-57, 8], [-53, 23], [-46, 38], [-34, 49], [-17, 57], [0, 61],
    [18, 63], [24, 61, shell, 0.7], [32, 65], [54, 66], [61, 64, shell, 0.83],
    [66, 65], [76, 68], [82, 65], [88, 64, shell, 0.65], [92, 67],
    [106, 66], [111, 65, shell, 0.8], [115, 67], [142, 68],
    [145, 69, black], [149, 70, shell], [151, 71, khaki], [153, 71, khaki],
    [155, 71, leather], [159, 71, black], [182, 72, black], [184, 72, leather],
    [186, 72, black], [189, 71, shell], [191, 70], [201, 71],
    [220, 73], [228, 70, shell, 0.67], [234, 74], [249, 75],
    [266, 73], [274, 74], [292, 73], [312, 70], [328, 63],
    [338, 56], [348, 44], [355, 29], [359, 11],
  ]) {
    const r = width * 0.001
    rings.push([side * 0.007 * Math.sin(Math.PI * height / 320),
      height * 0.001 - upperLength / 2, 0, r, r * 0.95, c, light])
  }
  shape(g, rings, new V(1, 0, 0), 'sleeve', 24, 0.03)
  const mesh = g.mesh(cloth)
  mesh.geometry.setAttribute('panelIndex', new T.BufferAttribute(new Float32Array(g.pos.length / 3).fill(3), 1))
  mesh.name = 'upper' + side
  return mesh
}


export function glove(side: number, pose?: Carry, fit?: Fit, forearm = 38 * 0.0097) {
  const g = new Batch(),
    across = new V(1, 0, 0),
    vertical = new V(0, 1, 0)
  const panels: number[] = []
  const sculpt = (panel: Panel, points: Section[], n = 14) => {
    if (pose && panel === 'palm')
      points.forEach((p, n) => {
        if (n < 6) {
          const taper = [0.32, 0.56, 0.78, 0.94, 1, 1][n]
          p[3] *= taper
          p[4] *= taper
          p[0] -= 0.008 * (1 - n / 6)
          p[2] += 0.022 * (1 - n / 6)
        }
      })
    if (fit && panel === 'palm')
      points.forEach((p, n) => {
        if (n < 6) {
          const taper = [0.24, 0.5, 0.78, 0.95, 1, 1][n]
          p[3] *= taper
          p[4] *= taper
          p[2] += 0.022 * (1 - n / 6)
        }
        if (!upright(fit)) {
          p[2] = [-0.029, -0.02, -0.01, 0.001, 0.011, 0.021, 0.03, 0.039, 0.047, 0.054, 0.058][n]
          p[3] *= [1, 1, 1, 1, 0.98, 0.92, 0.78, 0.69, 0.6, 0.49, 0.37][n]
          p[4] *= [1, 1, 1, 1, 1, 1, 0.95, 0.84, 0.8, 0.65, 0.52][n]
          p[1] -= 0.005
          p[0] += 0.006 * Math.max(0, (n - 5) / 5)
        }
      })
    if ((pose || fit) && panel === 'digit')
      points.forEach((p, n) => {
        if (n >= 11) {
          const pad = [1.04, 1.05, 1.21, 1.49, 1.17][n - 11]
          p[3] *= pad
          p[4] *= pad
        }
      })
    if (fit && fit !== 'low' && panel === 'thumb')
      points.forEach((p) => {
        p[3] *= 0.87
        p[4] *= 0.87
      })
    if (fit === 'cup' && panel === 'thumb')
      points.forEach((p, n) => {
        ;[p[0], p[1], p[2]] = forwardThumb(n)
        // src/hands.ts draws this hand in closer from side to side.
        p[3] *= 1.12
        p[4] *= 1.12
      })
    if (fit && !upright(fit) && panel === 'thumb')
      points.forEach((p, n) => {
        const [x, y, z] = sideThumb(fit, n)
        if (n < 4) {
          const taper = [0.51, 0.69, 0.86, 0.97][n]
          p[3] *= taper
          p[4] *= taper
        }
        p[0] = x
        p[1] = y
        p[2] = z
      })
    if (pose && panel === 'thumb')
      points.forEach((p, n) => {
        const [x, y, z] = thumbArc(pose, n)
        p[0] = x
        p[1] = y
        p[2] = z
      })
    shape(g, points, vertical, panel, n, 0, !!(fit || pose) && panel === 'palm')
    const index = panel === 'thumb' ? 2 : panel === 'digit' ? 1 : 0
    while (panels.length < g.pos.length / 3) panels.push(index)
  }
  // Metacarpal fan to heel of palm. Radius narrows behind the thumb web.
  sculpt(
    'palm',
    [
      [0.036, -0.054, -0.041, 0.021, 0.011, black],
      [0.038, -0.056, -0.029, 0.04, 0.015, leather],
      [0.041, -0.057, -0.016, 0.046, 0.018, leather],
      [0.041, -0.056, -0.003, 0.048, 0.021, leather],
      [0.041, -0.056, 0.01, 0.048, 0.023, leather, 1.12],
      [0.039, -0.058, 0.021, 0.047, 0.025, leather],
      [0.036, -0.061, 0.032, 0.046, 0.026, leather, .89],
      [0.033, -0.066, 0.043, 0.043, 0.029, black, 1.33],
      [0.031, -0.074, 0.055, 0.037, 0.032, black],
      [0.032, -0.083, 0.066, 0.033, 0.03, black],
      [0.033, -0.089, 0.072, 0.031, 0.027, black],
    ],
    24
  )
  // Continuous curled digits with dark gussets at the flex points.
  for (let i = 0; i < 4; i++) {
    // A fist round a grip closes tighter than an open palm.
    const fist = fit && upright(fit)
    const y = fist ? -0.0225 - i * 0.0203 : -0.0235 - i * 0.0222,
      k = [1, 1.02, 0.95, 0.855][i],
      r = (fist ? 0.011 : 0.0119) * k,
      dz = i * 0.0022
    const rows: Section[] = []
    const path = fit ? finger(fit, i) : undefined
    for (const [x, z, width, c, w] of [
      [0.045, 0.009, 0.76, black, 0.69],
      [0.051, -0.006, 1.01, leather, 0.9],
      [0.051, -0.016, 1.09, leather, 1.1],
      [0.049, -0.024, 1.07, leather, 1.02],
      [0.045, -0.031, 1.015, leather, 0.94],
      [0.042, -0.035, 0.89, black, 0.64],
      [0.038, -0.039, 1, leather, 0.95],
      [0.03, -0.045, 1.04, leather, 1.15],
      [0.022, -0.048, 0.89, black, 0.72],
      [0.014, -0.049, 0.94, leather, 0.95],
      [0.002, -0.049, 0.92, leather, 1],
      [-0.012, -0.047, 0.88, black, 0.97],
      [-0.019, -0.043, 0.83, black, 0.95],
      [-0.024, -0.037, 0.68, black, 0.84],
      [-0.026, -0.032, 0.39, black, 0.74],
      [-0.026, -0.03, 0.15, black, 0.68],
    ]) {
      const [px, pz] = pose ? fingerArc(pose, rows.length, i) : (path?.[rows.length] ?? [x * k, z + dz])
      // Spread from the knuckles and taper toward each fingertip.
      const distal = path ? T.MathUtils.smoothstep(rows.length, 5, 15) : 0
      const fan = [0.0055, 0.001, -0.0018, -0.005][i] * distal
      const radius = r * width * (1 - distal * [0.084, 0.055, 0.088, 0.12][i])
      rows.push([px, y + fan - 0.004 * Math.max(0, -z * 17), pz, radius, radius * 1.04, c, w])
    }
    sculpt('digit',rows)
  }
  // The thenar pad grows out of the heel and narrows into a curved thumb.
  // A recessed hinge separates the darker web from the suede fingertip.
  sculpt(
    'thumb',
    [
      [0.041, -0.079, 0.054, 0.024, 0.014, black, .84],
      [0.033, -0.07, 0.056, 0.029, 0.019, black, 1.2],
      [0.024, -0.063, 0.055, 0.031, 0.021, leather, .86],
      [0.015, -0.055, 0.053, 0.029, 0.021, leather, .91],
      [0.004, -0.046, 0.05, 0.025, 0.02, leather, 1.07],
      [-0.006, -0.038, 0.047, 0.021, 0.019, leather],
      [-0.014, -0.032, 0.043, 0.018, 0.016, leather, .98],
      [-0.021, -0.028, 0.038, 0.016, 0.016, leather, 1.06],
      [-0.027, -0.026, 0.032, 0.015, 0.016, leather],
      [-0.031, -0.027, 0.025, 0.014, 0.015, black, 1.38],
      [-0.033, -0.025, 0.02, 0.0136, 0.0145, black, 1.12],
      [-0.035, -0.023, 0.014, 0.0142, 0.015, leather],
      [-0.036, -0.022, 0.008, 0.014, 0.0148, khaki, .88],
      [-0.037, -0.022, -0.001, 0.0137, 0.014, khaki, .94],
      [-0.037, -0.023, -0.008, 0.012, 0.0125, khaki, .86],
      [-0.036, -0.024, -0.013, 0.009, 0.01, leather],
      [-0.035, -0.026, -0.017, 0.005, 0.006, leather, .88],
      [-0.034, -0.027, -0.0185, 0.002, 0.002, black],
    ],
    22
  )
  const lateral = fit && !upright(fit)
  const origin = lateral
      ? new V(fit === 'low' ? 0.063 : 0.0545, -0.07, 0.042)
      : new V(0.03, -0.069, 0.042),
    axis = lateral ? new V(0.36, -0.77, 0.58).normalize() : new V(0.173, -0.199, 0.311).normalize()
  const cuff: Section[] = []
  const ring = (s: number, r: number, color: number, luma = 1) => {
    const p = origin.clone().addScaledVector(axis, s)
    cuff.push([p.x, p.y, p.z, r, r * 0.909, color, luma])
  }
  for (const [s, r, c, k] of [
    [0, 0.03, black, 0.68],
    [0.032, 0.038, black, 1],
    [0.041, 0.042, leather, 1],
    [0.045, 0.045, khaki, 1.25],
    [0.049, 0.045, khaki, 1],
    [0.051, 0.044, black, 0.92],
    [0.053, 0.046, black, 1],
    [0.068, 0.046, black, 1],
    [0.07, 0.047, 0xd05d2c, 1],
    [0.073, 0.047, 0xd05d2c, 1],
    [0.075, 0.046, black, 1],
    [0.081, 0.047, leather, 1],
    [0.083, 0.045, black, 0.6],
    [0.087, 0.045, shell, 0.54],
  ])
    ring(s, r, c, k)
  shape(g, cuff, across, 'cuff', 24)
  const sleeve: Section[] = []
  for (let i = 0; i <= 38; i++) {
    const d = i * (forearm / 38),
      r = 0.046 + 0.068 * d + 0.0036 * Math.sin(d * 106 + 0.8) * Math.exp(-d * 9)
    const p = origin.clone().addScaledVector(axis, 0.083 + d)
    const ripple = 0.0018 * Math.sin(i * 0.94) * Math.exp(-d * 3)
    sleeve.push([
      p.x,
      p.y,
      p.z,
      r + ripple,
      (r + ripple) * 0.91,
      shell,
      0.91 + 0.22 * Math.sin(i * 0.94 - 0.56),
    ])
  }
  shape(g, sleeve, across, 'sleeve', 16, 0.047)
  if(pose)pressLeather(g.pos,pose,panels)
  if (fit) fitLeather(fit, g.pos, panels)
  // Mirror completed geometry together with its seam paths, preserving
  // winding and therefore the direction of the surface normals.
  if (side < 0) {
    for (let i=0; i<g.pos.length; i+=3) g.pos[i] *= -1
    for (let i=0; i<g.idx.length; i+=3) {
      const j=g.idx[i]
      g.idx[i]=g.idx[i+1]
      g.idx[i+1]=j
    }
  }
  while(panels.length < g.pos.length/3) panels.push(3)
  // The mirrored pattern preserves vertex order. Retain a little bounce
  // in the finger webs even where the occlusion bake is completely dark.
  const key = fit ?? (pose && poseNames.get(pose))
  const visibility = atob(key ? (fitShade as Record<string, string>)[key] ?? fitShade.palm : gloveShade)
  if(visibility.length === panels.length){
    for(let j=0;j<panels.length;j++){
      const intensity=.18+.82*visibility.charCodeAt(j)/255
      for(let k=0;k<3;k++)g.rgb[j*3+k]*=intensity
    }
  }
  const mesh = g.mesh(cloth)
  mesh.geometry.setAttribute('panelIndex',new T.Float32BufferAttribute(panels,1))
  mesh.castShadow = mesh.receiveShadow = false
  mesh.name = side > 0 ? 'right glove' : 'left glove'
  return mesh
}

// Inexpensive local surface wear and a soft sky reflection. The object
// coordinates keep the material attached as the hand turns and flexes.
export function finish(m: T.MeshStandardMaterial, fabric: boolean) {
  // Close to the lamp, and dimmed for it (src/darkness.ts).
  m.defines = { ...m.defines, HELD: '' }
  m.customProgramCacheKey = () => (fabric ? 'glove-weave' : 'prop-finish')
  m.onBeforeCompile = (s) => {
    if (fabric) Object.assign(s.uniforms, { soiled, sheen })
    s.vertexShader =
      'varying vec3 itemPoint;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nitemPoint=position;')
    if (fabric) {
      s.vertexShader = 'attribute float panelIndex; varying float panel; varying vec2 tailoring;\n'+s.vertexShader.replace(
        '#include <uv_vertex>', '#include <uv_vertex>\ntailoring=uv; panel=panelIndex;')
    }
    s.fragmentShader =
      (fabric ? 'varying float panel; varying vec2 tailoring; uniform vec2 soiled; uniform float sheen;\n' + spatter : '') + 'varying vec3 itemPoint;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    vec3 vp=normalize(vViewPosition);
    float rim=pow(1.-max(0.,dot(normal,vp)),2.);
    float face=max(0.,dot(normal,normalize(vec3(-.45,.84,.3))));
    vec3 axis=reflect(-vp,normal);
    float soft=pow(max(0.,dot(axis,normalize(vec3(-.52,.79,.42)))),5.);
    float band=smoothstep(.38,.68,axis.y)*(1.-smoothstep(.85,.99,axis.y));
    vec3 p=itemPoint*1000.;
    vec3 v=fract(floor(p*1.48)*vec3(.1298,.1141,.1043));
    v+=dot(v,v.yxz+19.19);
    float wear=fract((v.x+v.y)*v.z);
    float fine=1.-smoothstep(.65,2.85,length(fwidth(p)));
    float daylight=clamp(dot(outgoingLight,vec3(1.5,2.7,1.1))+.11,.12,1.);
    ${
      fabric
        ? `
      // A recessed seam with a raised folded edge and short thread runs.
      // Interpolated section lengths keep the stitching attached to the panels.
      float along=tailoring.x;
      float across=abs(tailoring.y);
      // The overlay is a suede patch with a charcoal stretch gusset
      // and a narrow bound edge. Close its tip in the same coordinates
      // as the underlying seam so the panels follow every bend.
      float padEdge=abs(along-97.+.27*tailoring.y)-10.5;
      float gusset=abs(along-78.+.19*tailoring.y)-4.8;
      if(panel>1.5 && panel<2.5){
        float baseSeam=abs(along-42.+tailoring.y*.62);
        across=min(abs(tailoring.y),min(abs(padEdge),baseSeam));
        float suede=1.-smoothstep(-.8,.8,padEdge);
        float flex=1.-smoothstep(-.8,.8,gusset);
        float edge=1.-smoothstep(.5,1.3,abs(gusset));
        outgoingLight+=vec3(.094,.043,.014)*edge*daylight;
        float treads=sin(along*2.32+.053*tailoring.y*tailoring.y);
        outgoingLight*=mix(vec3(1.),vec3(.39,.43,.47),flex);
        outgoingLight*=mix(vec3(1.),vec3(.63,.61,.58),suede);
        outgoingLight*=1.+flex*.26*treads;
      }
      float footprint=max(.14,fwidth(across)*.54);
      float ditch=1.-smoothstep(.12,.48+footprint,across);
      float piping=1.-smoothstep(.08,.34+footprint,abs(across-.91));
      float thread=1.-smoothstep(.04,.24+footprint,abs(across-1.92));
      float stitch=1.-smoothstep(.83,1.25,abs(fract(along/3.55)-.5)*3.55);
      float fade=1.-smoothstep(1.1,3.7,max(footprint,.5*fwidth(along)));
      float crease=sin(along*.41+tailoring.y*.24+sin(.61*tailoring.y))*.58+sin(.63*along-.15*tailoring.y)*.42;
      outgoingLight*=1.+.13*crease*fade;
      float nap=.55*sin(dot(p,vec3(.13,.053,.25)))+.45*sin(dot(p,vec3(.036,-.19,.093)));
      float weave=sin(3.13*(p.x+p.z))*cos(3.48*(p.y-p.z));
      float contact=smoothstep(15.,48.,length(p.xz));
      outgoingLight*=1.+nap*.07+fine*(.095*weave+.36*(wear-.5));
      outgoingLight+=daylight*vec3(.024,.022,.019)*face*(.52+.48*contact);
      outgoingLight+=daylight*(.013*soft+.036*rim)*vec3(1.,.94,.88);
      // Broad sky fill on raised leather and a cool grazing reflection
      // distinguish the fingers from dark paint in shade.
      float skyFill=sheen*(1.-smoothstep(.19,.52,daylight));
      float wrap=clamp(.51+.49*dot(normal,normalize(vec3(-.61,.74,.32))),0.,1.);
      outgoingLight+=vec3(.009,.012,.017)*(.35+face*.68+rim*.41)*(1.-daylight)*sheen;
      outgoingLight+=vec3(.019,.029,.041)*skyFill*(.14+wrap*wrap+.84*rim)*(.28+.72*contact);
      outgoingLight*=1.+fade*(.34*piping-.62*ditch);
      outgoingLight+=fade*thread*stitch*(.39+.61*contact)*daylight*vec3(.109,.093,.067);
      if(soiled.x>.004){
        // Fingers and knuckles first, then the cuff, thinning up the sleeve.
        float reach=panel>2.5?.16+.55*smoothstep(150.,60.,length(p-vec3(0.,-60.,20.))):panel>.5?.62:.5;
        float stain=splashed(p,soiled.x*(.55+reach));
        // It soaks in: the weave and the seams still show, dark and red.
        float thick=.55+.45*bloodNoise(p*.21+40.);
        vec3 gore=(dot(outgoingLight,vec3(.45,.4,.15))*1.15+.02*daylight)*mix(vec3(.36,.075,.055),vec3(.68,.044,.034),soiled.y*thick);
        gore+=soiled.y*thick*daylight*(.16*soft+.030*rim)*vec3(1.,.78,.74);
        outgoingLight=mix(outgoingLight,gore,stain*.94);
      }
    `
        : `
      float streak=sin(2.87*p.y+.11*p.z+sin(p.x*.19));
      float hairline=pow(max(0.,.5+.5*sin(p.y*.769+p.z*.094+sin(p.x*.141+p.z*.028))),36.)*smoothstep(.42,.85,sin(p.z*.21+p.y*.09));
      float abrasion=pow(max(0.,.5+.5*sin(p.y*3.65-p.z*1.93+sin(p.x*.84+p.z*.08))),32.)*smoothstep(.76,.96,sin(p.z*.31-p.y*.27));
      float local=1.-smoothstep(.8,3.5,length(fwidth(p)));
      outgoingLight*=mix(vec3(1.),vec3(.92,.83,.77),timberMask*.77);
      outgoingLight*=1.+fine*(.10*(wear-.5)+.038*streak);
      outgoingLight+=vec3(.36,.39,.44)*burnish*(.12+.66*daylight);
      // A curved reflection with a dark lower hemisphere and a warm rim.
      // The viewing direction shifts the reflection as the camera moves.
      if (glass>.5) {
        vec2 q=(p.xy-vec2(0.,119.))/35.;
        float latitude=q.y+.42*axis.y-.11*q.x*q.x;
        float edge=smoothstep(.58,1.,dot(q,q));
        float gleam=1.-smoothstep(.02,.16,abs(latitude-.42+.16*q.x));
        float arc=smoothstep(.59,.93,latitude);
        vec3 sky=mix(vec3(.004,.012,.019),vec3(.043,.16,.24),smoothstep(-.08,.41,latitude));
        sky+=arc*vec3(.18,.31,.43)+gleam*vec3(.16,.19,.22);
        outgoingLight=mix(.24*outgoingLight+(.29+daylight)*sky,vec3(.12,.052,.043)*daylight,.91*edge);
      }
      float sheen=(1.-roughnessFactor)*(.19+.85*metalCoat);
      float glint=(.018+.32*band+.52*soft+.24*rim+.069*face)*sheen;
      float metalEdge=clamp(length(fwidth(normal))*.95,0.,1.);
      outgoingLight+=vec3(.74,.86,1.)*(glint*daylight+.009*rim+metalEdge*daylight*.18*sheen);
      outgoingLight+=vec3(1.,.9,.73)*local*(hairline*.106+abrasion*.073)*daylight*(.12+metalCoat);
      outgoingLight+=daylight*(.009+.014*wear)*vec3(.8,.86,.92);
    `
    }
    #include <opaque_fragment>`
      )
  }
}
const cloth = new T.MeshStandardMaterial({
  vertexColors: true,
  metalness: 0.036,
  roughness: 0.81,
  emissive: 0x060606,
})
finish(cloth, true)

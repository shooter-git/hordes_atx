import { dropAfterUpload } from './device'
import * as T from 'three'
import { random } from './mesh'

// Generate a repeatable tile of scuffs, worn finish and brushed grain. The
// red channel drives pigment variation, green drives gloss, blue holds
// narrow scratches. Wrapped addressing also covers marks crossing the seam.
export function patina() {
  const n = 256
  const texels = new Uint8Array(n * n * 4)
  const rand = random(62954)
  const address = (x: number, y: number) => 4 * ((x & 255) + n * (y & 255))
  for (let i = 0; i < texels.length; i += 4) {
    texels[i] = 64 + rand() * 128
    texels[i + 1] = 108 + rand() * 40
    texels[i + 3] = 255
  }
  for (let i = 0; i < 510; i++) {
    const x = rand() * n,
      y = rand() * n,
      radius = 3 + rand() ** 3 * 23
    const shade = 70 * (rand() - 0.5)
    for (let v = -Math.ceil(radius); v <= radius; v++)
      for (let u = -Math.ceil(radius); u <= radius; u++) {
        const amount = 1 - (u * u + v * v) / (radius * radius)
        if (amount <= 0) continue
        const a = address(Math.floor(x + u), Math.floor(y + v)) + 1
        texels[a] = T.MathUtils.clamp(texels[a] + amount * amount * shade, 0, 255)
      }
  }
  for (let i = 0; i < 1080; i++) {
    const x = rand() * n,
      y = rand() * n,
      angle = (rand() - 0.5) * (i % 3 ? 0.12 : 3)
    const length = 3 + rand() ** 3 * 65
    const depth = (i % 3 ? 0.23 : 1) * (80 + rand() * 162)
    for (let j = 0; j < length; j++) {
      const a = address(Math.floor(x + j * Math.cos(angle)), Math.floor(y + j * Math.sin(angle)))
      const t = Math.sin((Math.PI * j) / length) * (0.38 + 0.62 * rand())
      texels[a + 2] = Math.max(texels[a + 2], depth * t)
    }
  }
  const map = new T.DataTexture(texels, n, n, T.RGBAFormat)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return dropAfterUpload(map)
}

// Filter in the local frame so painted marks follow each animated mesh.
// Blend projections on curved surfaces, avoiding hard UV seams.
export function weather(material: T.MeshStandardMaterial) {
  const texture = patina()
  const base = material.onBeforeCompile
  material.customProgramCacheKey = () => 'patinated-prop-v4'
  material.onBeforeCompile = (shader, r) => {
    base.call(material, shader, r)
    shader.uniforms.finishAtlas = { value: texture }
    shader.vertexShader =
      'attribute vec4 border; varying vec4 edging; attribute vec4 coating; varying vec4 surfaceCoat; varying vec3 grainWeight; varying vec2 finishInfo;\n' +
      shader.vertexShader.replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
      edging=border*1000.; surfaceCoat=coating; grainWeight=abs(objectNormal); finishInfo=uv;`
      )
    shader.fragmentShader =
      'varying vec4 edging; varying vec4 surfaceCoat; varying vec3 grainWeight; varying vec2 finishInfo; uniform sampler2D finishAtlas;\n' +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
      vec3 gw=grainWeight*grainWeight;
      gw=gw*gw;
      gw/=max(.001,gw.x+gw.y+gw.z);
      vec3 site=itemPoint*8.25+finishInfo.y*vec3(.52,1.31,.87);
      vec3 patina=gw.x*texture2D(finishAtlas,site.zy).rgb+
        gw.y*texture2D(finishAtlas,site.zx).rgb+
        gw.z*texture2D(finishAtlas,site.xy).rgb;
      float metalCoat=surfaceCoat.g;
      float relief=surfaceCoat.a;
      float timberMask=step(.25,surfaceCoat.b);
      // The finish thins at exposed borders. Soften highlights that shrink
      // below the pixel footprint, especially on distant pickups.
      float span=min(min(edging.x,edging.y),min(edging.z,edging.w));
      float fw=max(.08,length(fwidth(itemPoint))*600.);
      float exposed=1.-smoothstep(.04,.47+fw,span);
      float burnish=exposed*clamp(.53/fw,0.,1.)*smoothstep(.18,.80,patina.r+.76*(patina.g-.5));
      float narrow=min(edging.x+edging.y,edging.z+edging.w);
      burnish*=mix(.27,.84,smoothstep(.65,3.9,narrow));
      burnish*=smoothstep(.04,.38,metalCoat)*(1.-finishInfo.x);
      float glass=step(.08,surfaceCoat.b)*(1.-timberMask);
      // End grain and long grain share one warped radial coordinate.
      // Read the existing filtered noise tile along the length of the wood.
      vec3 board=mix(itemPoint.xzy,itemPoint.xyz,step(.75,surfaceCoat.b))*1000.;
      vec2 crossCut=board.xy+vec2(48.,-72.)+finishInfo.y*vec2(36.,15.);
      float drift=sin(.023*board.z+.062*board.x)+.6*sin(.047*board.z-.049*board.y);
      float radius=length(crossCut)+1.72*drift+.65*sin(.107*board.y+.062*board.x+.009*board.z);
      vec3 fiber=texture2D(finishAtlas,vec2(radius*.012,board.z*.00059)).rgb;
      float grain=radius*1.38+sin(radius*.4)+.81*sin(radius*.73)+1.24*(fiber.g-.5);
      float sharp=1.-smoothstep(.6,4.6,fwidth(grain));
      float latewood=smoothstep(.46,.98,sin(grain))-.24;
      float pores=(fiber.r-.5)*1.32+.5*(fiber.g-.5);
      float raw=timberMask*(pores*.76-.26*sharp*latewood+.08*sin(radius*.54));
      float fineEtch=patina.b*metalCoat*(.09+.17*finishInfo.y);
      float dull=patina.g-.5;
      roughnessFactor=clamp(surfaceCoat.r+.59*dull-.21*fineEtch+.085*(patina.r-.5)-.17*burnish-.125*raw,.135,.98);
      diffuseColor.rgb*=.92+.20*(patina.r-.5)+.54*dull;
      diffuseColor.rgb*=max(vec3(.2),vec3(1.)+raw*vec3(.8,1.05,1.13));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.48,.445,.39),burnish*.62);
      diffuseColor.rgb*=1.-.78*glass;
      diffuseColor.rgb+=vec3(.36,.34,.30)*fineEtch;`
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>
      metalnessFactor=min(1.,metalCoat+.31*fineEtch+.37*burnish);`
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
      // Screen-space surface gradient of the filtered object-space finish.
      // Short, bright edges occur only where the directional light catches.
      vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition);
      vec3 tx=cross(dy,normal), ty=cross(normal,dx);
      float det=dot(dx,tx);
      float stamp=relief*(patina.r*.00016+patina.g*.00024-patina.b*.00027+raw*.00029-burnish*.00032);
      vec3 delta=(dFdx(stamp)*tx+dFdy(stamp)*ty)*sign(det)/max(abs(det),1.e-10);
      normal=normalize(normal-delta*min(1.,.24/max(length(delta),.001)));`
        )
        .replace(
          '#include <opaque_fragment>',
          `
      outgoingLight*=mix(vec3(1.),vec3(.86,.87,.89),metalCoat);
      outgoingLight+=vec3(.035,.031,.025)*fineEtch;
      outgoingLight*=1.-finishInfo.x*vec3(.96,.94,.89);
      #include <opaque_fragment>`
        )
  }
}

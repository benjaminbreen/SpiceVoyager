import * as T from 'three'
import { handheld, swatch } from './mesh.js'
import { lots, precincts, customs, cloisters, strand } from './velha.js'
import { vegetation } from './field.js'
import { receiveSun } from './goaLight.js'
const { cos, sin, abs, min, max, hypot, floor } = Math

// Stamp each lot at its real orientation. Channels are compacted soil,
// ambient occlusion, dressed stone and the narrow borders around courts.
let atlas
function paths() {
  const scale = handheld ? 2 : 3,
    w = 640 * scale,
    h = 384 * scale
  const data = new Uint8Array(w * h * 4)
  function plot(x, z, width, depth, turn, dirt, occlusion, slabs, feather, border = 0) {
    const c = cos(turn),
      s = sin(turn)
    const u = (x + 320) * scale,
      v = (z + 320) * scale
    const a = width * 0.5,
      b = depth * 0.5
    const rw = (abs(c) * a + abs(s) * b + feather + 1) * scale
    const rd = (abs(s) * a + abs(c) * b + feather + 1) * scale
    for (let row = max(0, floor(v - rd)); row < min(h, v + rd); row++) {
      const dz = (row + 0.5 - v) / scale
      for (let col = max(0, floor(u - rw)); col < min(w, u + rw); col++) {
        const dx = (col + 0.5 - u) / scale
        const edge = max(abs(dx * c - dz * s) - a, abs(dz * c + dx * s) - b)
        if (edge > feather) continue
        const t = max(0, edge / feather),
          f = 1 - t * t * (3 - 2 * t)
        const k = 4 * (row * w + col)
        data[k] = max(data[k], f * dirt)
        data[k + 1] = max(data[k + 1], f * occlusion)
        data[k + 2] = max(data[k + 2], f * slabs)
        if (border) data[k + 3] = max(data[k + 3], border * max(0, 1 - abs(edge + 0.46) * 1.9))
      }
    }
  }
  for (const z of [-15, -49, -82, -116, -148, -187, -221]) {
    const west = z === -15 ? 134 : z === -49 ? 111 : z === -82 ? 145 : 245
    const east = z > -80 ? -10 : -179
    plot((west + east) / 2, z, west - east, 1.5, 0, 249, 0, 0, 2.25)
    plot((west + east) / 2, z, west - east, 1.05, 0, 255, 0, z > -125 ? 135 : 50, 0.79)
  }
  for (const x of [-144, -108, -76, -43, 91, 128, 161, 207]) {
    const north = x > 0 && x < 130 ? 3 : -72
    plot(x, (north - 224) / 2, 1.5, north + 224, 0, 246, 0, 53, 2.1)
  }
  for (let x = -114; x <= 131; x += 3) plot(x, strand(x) - 3.4, 4.2, 5.7, 0, 255, 0, 241, 0.73)
  plot(0.1, -94, 9, 223, 0, 255, 0, 146, 2.3)
  plot(0, -88, 7.65, 209, 0, 255, 0, 255, 0.55, 224)
  for (const p of precincts) {
    const a = p.d / 2,
      r = p.style === 'chapel' ? 2 : 5
    plot(p.x, p.z, p.w + 4, p.d + 4, p.turn, 240, 0, 133, 1.55)
    plot(p.x + (a + r) * p.s, p.z + (a + r) * p.c, p.w + 3, 2 * r + 2, p.turn, 255, 0, 255, 0.64, 255)
    plot(p.x + (a + r) * p.s, p.z + (a + r) * p.c, p.w - 1, 2 * r - 1.8, p.turn, 255, 0, 255, 0.38, 146)
  }
  for (const p of [...lots, ...precincts, ...customs]) {
    const wide = p.h > 10 ? 4 : 1.8
    plot(p.x, p.z, p.w + wide, p.d + wide, p.turn, 169, 0, 0, 1.94)
    plot(p.x, p.z, p.w, p.d, p.turn, 147, 134, 0, wide)
    plot(p.x, p.z, p.w - 0.31, p.d - 0.31, p.turn, 100, 209, 0, 0.98)
    if (p.detail != null)
      plot(
        p.x + (p.s * p.d) / 2,
        p.z + (p.c * p.d) / 2,
        p.w + 0.1,
        2.8,
        p.turn,
        246,
        10,
        abs(p.x) < 15 ? 230 : 67,
        0.67,
      )
  }
  for (const p of cloisters) {
    const a = p.w / 2 - 6,
      b = p.d / 2 - 6
    for (const k of [-1, 1]) {
      plot(p.x + k * (a + 3), p.z, 6, p.d, 0, 204, 179, 64, 2)
      plot(p.x, p.z + k * (b + 3), p.w, 6, 0, 204, 179, 64, 2)
    }
    plot(p.x, p.z, a * 2, 1.2, 0, 255, 0, 218, 0.39)
    plot(p.x, p.z, 1.2, b * 2, 0, 255, 0, 218, 0.39)
  }
  for (const q of vegetation(1)) {
    plot(-q.u, q.v, 0.17, 0.17, q.rot, 0, 118, 0, q.space * 0.94)
    plot(-q.u, q.v, 0.14, 0.14, 0, 118, 177, 0, 0.97)
  }
  const tex = new T.DataTexture(data, w, h)
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

export function paving(shader, far) {
  atlas ??= paths()
  shader.uniforms.parcels = { value: atlas }
  shader.uniforms.laterite = { value: swatch('rock') }
  shader.uniforms.verge = { value: swatch('grass') }
  shader.fragmentShader =
    `uniform sampler2D parcels,laterite,verge;
    vec3 street(vec3 ground, vec3 world){
      vec2 q=world.xz-vec2(-50.,945.);
      if(distance(q,vec2(-71.,-6.))<6.5||distance(q,vec2(-133.,23.))<7.)return ground;
      vec2 uv=(q+320.)/vec2(640.,384.);
      vec3 grain=texture2D(laterite,q*.145).rgb;
      vec3 leaves=texture2D(verge,q*.19).rgb;
      vec4 mask=texture2D(parcels,uv);
      vec2 margin=min(uv,1.-uv);
      mask*=smoothstep(.0,.021,min(margin.x,margin.y));
      float wave=sin(q.x*.32+sin(q.y*.75))*.53+sin(q.y*.28-q.x*.13)*.38+sin(q.x*1.2+q.y*.52)*.17;
      float earth=clamp(mask.r+(mask.r*(1.-mask.r))*(1.1*wave+(grain.r-.3)*1.7),0.,1.);
      vec3 gravel=vec3(.48,.277,.134)*(.76+.64*grain.r+.087*wave);
      vec2 tile=q*vec2(1.51,2.67);
      tile.x+=.5*mod(floor(tile.y),2.);
      vec2 f=abs(fract(tile)-.5);
      float line=1.-smoothstep(.418,.5,max(f.x,f.y));
      float chip=fract(52.982*fract(dot(floor(tile),vec2(.0671,.00584))));
      float close=1.-smoothstep(.32,1.,length(fwidth(tile)));
      vec3 setts=vec3(.485,.331,.228)*(.72+.67*grain.r+.038*wave)*mix(1.,.59+.32*line+.32*chip,close);
      setts*=mix(vec3(1.),vec3(.41,.398,.385),mask.a);
      float low=smoothstep(.29,1.22,world.y);
      vec3 green=vec3(.143,.242,.072)*(.57+1.47*leaves.g+.27*wave+.28*grain.g);
      vec3 base=${far ? 'mix(ground,green,low*.82)' : 'mix(ground,green,low*smoothstep(.014,.46,mask.r)*.63)'};
      return mix(mix(base,gravel,earth*low),setts,mask.b*low)*mix(vec3(1.),vec3(.13,.18,.225),mask.g);
    }
  ` + shader.fragmentShader
  receiveSun(shader, 0.69)
}

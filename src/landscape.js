import { treeShader, plantShader, bendPlane } from './plantMotion.js'
import { stands } from './solids.js'
import { ripples } from './surf.js'
import { receiveSun } from './goaLight.js'
import { PaintedMaterial, dissolve } from './finish.js'
import { paving } from './paving.js'
import { riverland } from './riverland.js'
import { regionOf } from './coasts.js'
import { extras, banks } from './banks.js'
import { wrack } from './strand.js'
import { tideShader } from './tide.js'
const tideTime = { value: 0 }
const prints = { value: Array.from({ length: 14 }, () => new T.Vector4(0, 0, 0, 0)) }
export function beachTime(g, s, t) {
  tideTime.value = t
  for (let j = 0; j < prints.value.length; j++) {
    const p = g.prints?.[g.prints.length - 1 - j],
      v = prints.value[j]
    if (p && p.port === s.port && t - p.t < 12) v.set(p.x, p.z, p.a, p.side * (1 - smooth(4, 12, t - p.t)))
    else v.w = 0
  }
}
import { farther } from './hinterland.js'
import { scatter } from './field.js'
import * as T from 'three'
import { group, rod, cyl, oval, cloth, mesh, bake, surface, swatch, brokenRock, handheld } from './mesh.js'
import { rng, dist } from './world.js'
import { mouthOf } from './mouths.js'
import { caveMouth } from './caveMouth.js'
import {
  lanes,
  bounds,
  site,
  height,
  landHeight,
  trail,
  smooth,
  ports,
  defile,
  falls,
  track,
} from './coasts.js'
import { vegetation, flora, location } from './field.js'
import { breeze, bluster, walker } from './ground.js'

const { sin, cos, abs, hypot, max, min } = Math
function soil(i) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, side: T.DoubleSide })
  mat.customProgramCacheKey = () => 'terrain' + i
  mat.onBeforeCompile = (s) => {
    for (let name of ['sand', 'rock', 'clay', 'grass']) s.uniforms[name] = { value: swatch(name) }
    s.uniforms.tideTime = tideTime
    s.uniforms.prints = prints
    s.vertexShader =
      'attribute float shelter; varying float shade; varying vec3 place;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n place=position; shade=shelter;',
      )
    s.fragmentShader =
      tideShader +
      brokenRock +
      'uniform float tideTime; uniform vec4 prints[14]; uniform sampler2D sand,rock,clay,grass; varying float shade; varying vec3 place;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
   if(cameraPosition.y<0. && place.y<.012)discard;
   vec2 uv=place.xz*.21;
   vec3 grit=texture2D(sand,uv).rgb;
   vec3 earth=texture2D(clay,uv*.88).rgb;
   vec3 greens=texture2D(grass,uv*1.45).rgb;
   vec3 weights=abs(normalize(cross(dFdx(place),dFdy(place))));
   weights=pow(weights,vec3(3.));
   vec3 rockTint=(brokenRock(rock,place.zy*.19)*weights.x+brokenRock(rock,uv)*weights.y+brokenRock(rock,place.xy*.19)*weights.z)/dot(weights,vec3(1.));
   vec3 path=mix(grit,earth,${[0.18, 0.53, 0.48][i]});
   vec3 bank=mix(path,${i === 2 ? 'earth*vec3(1.05,1.28,1.45)' : 'greens*vec3(.82,1.06,1.15)'},smoothstep(.07,1.,vColor.r+grit.g*.19));
   vec3 stone=rockTint*${['vec3(1.43,1.31,1.06)', 'vec3(.88,.87,.84)', 'vec3(1.86,1.08,.76)'][i]};
   diffuseColor.rgb=mix(mix(bank,stone,vColor.g),grit*vec3(1.,1.11,1.19),vColor.b);
   diffuseColor.rgb*=.84+.19*sin(uv.x*1.6+sin(uv.y*3.))+.14*grit.r;
   diffuseColor.rgb*=mix(.46,1.,smoothstep(.08,.88,place.y));
   float band=place.y*3.61+.36*sin(place.x*.73)+.21*sin(place.z*1.63)+rockTint.r*.85;
   float layers=.84+.12*sin(band)+.06*cos(band*2.9);
   float patchwork=sin(uv.x*.63+sin(uv.y*1.28))+cos(uv.y*.77+sin(uv.x*.71));
   float lichen=smoothstep(.31,.71,rockTint.g+.17*patchwork);
   diffuseColor.rgb*=mix(1.,layers,vColor.g)*shade;
   diffuseColor.rgb*=mix(vec3(.84,.93,1.),vec3(1.13,1.03,.89),smoothstep(-1.2,1.3,patchwork));
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.83,.62),lichen*vColor.g*.59);
   if(place.y<1.47){
     vec2 p=place.xz;
     float height=place.y;
     float waterline=washLevel(p,tideTime,sin(crestPhase(p,tideTime,-height/.215)));
     float river=sin(dot(p,vec2(1.7,.6))+.81*sin(p.y*1.84))+.62*sin(p.x*3.51-p.y*1.46);
     vec3 fine=texture2D(sand,p*.39+vec2(.23,.15)).rgb;
     float bandH=height+.041*river+.085*(grit.g-.5);
     float damp=1.-smoothstep(.38,.79,bandH);
     float sheet=1.-smoothstep(.04,.24,height-waterline+.014*river);
     float ripple=height*59.+.67*river+sin(2.4*p.y+p.x)+.6*grit.g;
     float comb=(.032*sin(ripple)+.014*sin(2.*ripple))*(1.-smoothstep(.5,1.8,fwidth(ripple)));
     float seam=1.-smoothstep(.0,.079,abs(bandH-.587));
     vec3 tint=${['vec3(1.14,1.15,1.21)', 'vec3(.91,.86,.82)', 'vec3(.84,.94,1.08)'][i]};
     vec3 beach=mix(grit,fine,.38)*tint*(1.+comb+.029*river-.14*seam*grit.r);
     float drifts=sin(.29*p.x+sin(.64*p.y))+sin(.76*p.y-.16*p.x);
     float dunes=sin(dot(p,vec2(3.1,14.5))+drifts*3.6+river*.74);
     float crust=smoothstep(.62,.74,fine.r+drifts*.066);
     beach*=1.+dunes*(.025+.036*crust)*(1.-smoothstep(.8,2.3,fwidth(dunes)))+.041*drifts;
     beach*=mix(vec3(1.),vec3(.57,.52,.465),damp);
     beach*=1.-seam*(.082+.2*crust);
     float tideBand=smoothstep(.28,.53,sheet);
     beach=mix(beach,vec3(.34,.356,.348)+beach*.38,tideBand*.54);
     beach*=1.-.14*sheet;
     // Foot impressions are in world space and washed out under the next swash.
     if(distance(cameraPosition,place)<24. && height>.0){
       for(int j=0;j<14;j++){
         vec4 stamp=prints[j];
         vec2 q=p-stamp.xy;
         if(dot(q,q)>.058 || stamp.w==0.) continue;
         float a=stamp.z, l=sin(a), c=cos(a);
         q=vec2(c*q.x+l*q.y,l*q.x-c*q.y);
         float sole=min(length((q-vec2(.008*sign(stamp.w),.059))*vec2(13.,9.6)),length((q+vec2(0.,.076))*vec2(16.,14.)));
         float edge=smoothstep(.79,1.06,sole);
         beach*=1.+(.15*edge*(1.-smoothstep(1.,1.32,sole))-.32*(1.-edge))*abs(stamp.w);
       }
     }
     float sheen=1.-clamp(normalize(cameraPosition-place).y,0.,1.);
     beach+=vec3(.22,.29,.33)*(.29*damp+.76*sheet)*(.21+sheen*sheen);
     diffuseColor.rgb=mix(diffuseColor.rgb,beach*shade,1.-smoothstep(.83,1.46,height));
   }
   ${i === 1 ? 'diffuseColor.rgb=mix(diffuseColor.rgb,greens*vec3(.55,.75,.51),vColor.g*smoothstep(.24,.55,rockTint.g+.1*sin(uv.x*3.2)+.13*sin(uv.y*2.7)));' : ''}`,
      )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      `
      #include <roughnessmap_fragment>
      roughnessFactor=mix(.24,.96,smoothstep(.13,.68,place.y+.04*sin(place.z*3.)));
    `,
    )
    if (i !== 1) receiveSun(s, 0.69)
    if (i === 1) {
      paving(s, false)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        'diffuseColor.rgb=street(diffuseColor.rgb,place);\n#include <roughnessmap_fragment>',
      )
    }
  }
  return mat
}
function terrain(scene, i) {
  const mat = soil(i)
  const yards = banks[i].filter((q) => q[6])
  // Bake tree contact shadows on the shared grid so they stay continuous at chunk seams.
  const [west, east, south, north] = bounds
  const stride = east - west + 1
  const shade = new Float32Array(stride * (north - south + 1))
  for (const tree of vegetation(i)) {
    const radius = tree.space * 1.35
    for (let v = max(south, Math.ceil(tree.v - radius)); v <= min(north, tree.v + radius); v++)
      for (let u = max(west, Math.ceil(tree.u - radius)); u <= min(east, tree.u + radius); u++) {
        const j = (v - south) * stride + u - west
        const d = hypot(u - tree.u, v - tree.v)
        const shadow = 0.31 * (1 - smooth(0, radius, d)) + 0.28 * (1 - smooth(0, 1.6, d))
        shade[j] = max(shade[j], shadow)
      }
  }
  const patches = []
  for (let u0 = west - 13 * 40; u0 < 500; u0 += 40)
    for (let v0 = south - 8 * 42; v0 < 380; v0 += 42) {
      const external = u0 < west || u0 >= east || v0 < south || v0 >= north
      if (
        external &&
        !extras(i).tiles.some(([u, v]) => u + 40 >= u0 && u <= u0 + 40 && v + 40 >= v0 && v <= v0 + 42)
      )
        continue
      const tile = { ...site(i, u0 + 20, v0 + 21) }
      tile.build = () => {
        const xyz = [],
          shelter = [],
          colors = [],
          idx = []
        let high = -9
        for (let v = v0; v <= v0 + 42; v++)
          for (let u = u0; u <= u0 + 40; u++) {
            const { x, z } = site(i, u, v),
              h = height(i, u, v),
              n = xyz.length / 3
            xyz.push(x, h, z)
            const grade = hypot(
              height(i, u + 0.5, v) - height(i, u - 0.5, v),
              height(i, u, v + 0.5) - height(i, u, v - 0.5),
            )
            let road = smooth(0.72, 2.16, abs(v - trail(i, u)) + 0.28 * sin(u * 1.4))
            if (i === 1 && (u < 0 || u > 282)) road = 1
            road = min(road, smooth(0.6, 2, track(i, u, v)[0] + 0.3 * sin(u * 1.3 + v)))
            const woodland = 0.74 + 0.25 * sin(u * 0.45 + sin(v * 0.33)) + 0.19 * sin(v * 0.56)
            const stone = max(smooth(0.59, 1.32, grade), i === 2 ? 0.6 * smooth(10, 21, h) : 0)
            const court = 1 - smooth(12, 17, max(abs(u - 174), abs(v - 5)))
            let ao = 1
            for (const [x, z] of yards) {
              if (abs(u - x) > 25 || abs(v - z) > 25) continue
              const dx = abs(u - x),
                dz = v - z
              const yard = max(dx * 0.84, abs(dz + 2)) + 0.65 * sin(v * 0.86 + u)
              road *= 0.09 + 0.91 * smooth(6, 11, yard)
              ao *= 0.47 + 0.53 * smooth(2.3, 4, abs(dz + 6) + max(0, dx - 9))
              ao *= 0.55 + 0.45 * smooth(1.5, 3.2, max(dx, abs(dz + 1)))
            }
            if (court)
              for (const [a, b, w, d] of lanes)
                ao = min(ao, 0.39 + 0.61 * smooth(0, 2, max(abs(a - u) - w * 0.5, abs(b - v) - d * 0.5)))
            if (court) {
              const awning = max(abs(u - 173.7) - 2.35, abs(v - 1.3) - 2.1)
              const shadeTree = Math.hypot(u - 169.5, v - 8)
              ao *= 0.56 + 0.44 * smooth(0, 1, awning)
              ao *= 0.76 + 0.24 * smooth(0, 3, shadeTree)
            }
            const hollow =
              height(i, u + 3, v) + height(i, u - 3, v) + height(i, u, v + 3) + height(i, u, v - 3) - 4 * h
            shelter.push(
              ao *
                (external ? 1 : 1 - shade[(v - south) * stride + u - west]) *
                (1 - 0.27 * smooth(0.8, 7, hollow)),
            )
            colors.push(
              max(0, min(1, road * woodland * (1 - 0.91 * court))),
              stone,
              1 - smooth(0.72, 1.8, h),
            )
            high = max(high, h)
            if (v > v0 && u > u0) {
              const a = n - 42,
                b = n - 41,
                c = n - 1
              if (i === 0 || i === 2) idx.push(a, c, b, c, n, b)
              else idx.push(a, b, c, c, b, n)
            }
          }
        if (high < -0.5) return
        const geo = new T.BufferGeometry()
        geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
        geo.setAttribute('shelter', new T.Float32BufferAttribute(shelter, 1))
        geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
        geo.setIndex(idx)
        geo.computeVertexNormals()
        const m = mesh(scene, geo, mat)
        m.castShadow = false
        m.userData.ground = true
        tile.m = m
        tile.strand = external ? null : wrack(scene, i, m, u0, v0)
      }
      patches.push(tile)
    }
  return patches
}

function specimen(name, far = false) {
  const tree = new T.Group()
  const palm = name === 'coconut',
    fan = name === 'palmyra',
    pine = name === 'pandanus'
  if (palm || fan || pine) {
    const h = palm ? 6.6 : fan ? 7.44 : 1.32
    const point = (t) => [palm ? 1.03 * t * t : 0.11 * t, h * t - 0.22, 0.16 * sin(t * 3.14)]
    for (let j = 0; j < 12; j += far ? 4 : 1)
      rod(
        tree,
        fan ? (j % 2 ? '#453734' : '#533e37') : j % 3 ? '#93644a' : '#794534',
        point(j / 12),
        point((j + (far ? 4 : 1)) / 12),
        0.278 - j * 0.009,
        0.26 - j * 0.009,
        7,
      )
    if (pine && !far)
      for (let j = 0; j < 9; j++)
        rod(tree, '#976440', [0, 0.91, 0], [0.61 * sin(j * 2.4), -0.26, 0.61 * cos(j * 2.4)], 0.088, 0.039)
    const crown = group(tree, ...point(1))
    // Both near and distant palms use the same animated crown in groves.js.
    if (pine)
      for (let j = 0; j < (far ? 14 : 32); j++) {
        const b = group(crown)
        b.rotation.y = j * 2.4
        const shades = ['#236942', '#428139', '#739e2a', '#125941', '#93b52d']
        const tip = (t, v = 0) => [t * 1.35, t * ((j % 6) * 0.36 + 1.14) - t * t * 2.42 - abs(v) * 0.56, v]
        for (let k = 0; k < 9; k += far ? 3 : 1) {
          const t = k / 9,
            w = (k + (far ? 3 : 1)) / 9
          for (const side of [-1, 1]) {
            const d = side * (0.06 + sin((t + 0.06) * 3.14) * 0.052)
            cloth(
              b,
              shades[(j + (side > 0 ? 1 : 0)) % 5],
              [tip(t), tip(w), tip(w + 0.05, d * 0.72), tip(t + 0.081, d)],
              [[0, 1, 2, 0, 2, 3]],
            )
          }
        }
      }
    if (!pine && !far)
      for (let j = 0; j < 6; j++)
        oval(
          crown,
          fan ? '#533022' : '#ac952d',
          sin(j) * 0.27,
          -0.21,
          cos(j) * 0.27,
          0.163,
          0.23,
          0.16,
          true,
        )
  } else {
    const mango = name === 'mango',
      h = mango ? 4.88 : 2.71
    rod(tree, '#674234', [0, -0.51, 0], [0.14, h * 0.64, 0], mango ? 0.46 : 0.23, 0.158, 8)
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4,
        w = (mango ? 2.08 : 1.56) * (j % 3 ? 0.99 : 0.37)
      const c = [w * cos(a), h + (j % 3 === 0 ? 1.15 : 0.22 * sin(j)), w * sin(a)]
      const b = [c[0] * 0.52, h * 0.66, c[2] * 0.51]
      rod(tree, '#714c3b', [0.14, h * (0.34 + 0.04 * (j % 5)), 0], b, 0.138, 0.095)
      rod(tree, '#604134', b, c, 0.104, 0.044)
      if (!far && mango)
        for (let l = 0; l < 14; l++) {
          const a = l * 2.4 + j,
            x = c[0] + cos(a) * (mango ? 1.36 : 0.88),
            z = c[2] + sin(a) * (mango ? 1.34 : 0.82),
            y = c[1] + 0.12 + 0.4 * sin(a * 5)
          const w = mango ? 0.16 : 0.08
          const tip = [x + cos(a) * 0.67, y - (mango ? 0.64 : 0.27), z + sin(a) * 0.65]
          cloth(
            tree,
            l % 2 ? '#588a3c' : '#357443',
            [
              [x, y, z],
              [x + w * sin(a) + 0.29 * cos(a), y - 0.12, z - w * cos(a) + 0.29 * sin(a)],
              tip,
              [x - w * sin(a) + 0.29 * cos(a), y - 0.12, z + w * cos(a) + 0.29 * sin(a)],
            ],
            [[0, 1, 2, 2, 3, 0]],
          )
        }
      if (!far && name !== 'kandi')
        for (let k = 0; k < 3; k++)
          oval(
            tree,
            mango ? '#efac35' : '#f5cd4c',
            c[0] + 0.35 * cos(k * 4),
            c[1] - (mango ? 0.95 : 0.34),
            c[2] + 0.42 * sin(k * 4),
            mango ? 0.111 : 0.059,
            mango ? 0.18 : 0.058,
            0.08,
            true,
          )
    }
  }
  bake(tree)
  return tree.children[0]
}
function silhouette(type) {
  const g = new T.Group(),
    palm = type === 'coconut' || type === 'palmyra',
    pine = type === 'pandanus',
    fruit = type === 'mango'
  const h = palm ? (type === 'coconut' ? 6.6 : 7.44) : pine ? 1 : fruit ? 4.94 : 2.84
  const x = type === 'coconut' ? 1.03 : 0.12
  rod(g, '#644434', [0, -0.36, 0], [x, h, 0], 0.27, 0.14, 5)
  if (palm || pine) {
    for (let j = 0; j < 11; j++) {
      const a = j * 2.4,
        r = pine ? 1.11 : 2.71,
        w = pine ? 0.19 : 0.59
      const p = (l, v, y) => [x + r * cos(a) * l - v * sin(a), h + y, r * sin(a) * l + v * cos(a)]
      const rise = (0.24 + 0.21 * (j % 5)) * (pine ? 0.61 : 1)
      cloth(
        g,
        j % 2 ? '#30713e' : '#649040',
        [
          p(0, 0, 0),
          p(0.61, w, rise),
          p(0.66, 0, rise + 0.18),
          p(0.61, -w, rise),
          p(1, 0, rise - (pine ? 0.95 : 1.68)),
        ],
        [[0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 3]],
      )
    }
  } else
    for (let j = 0; j < 4; j++) {
      const r = fruit ? 2.05 : 1.4
      const m = mesh(
        g,
        new T.IcosahedronGeometry(1, 0),
        fruit
          ? ['#255438', '#3e7934', '#517f36', '#649538'][j]
          : ['#637037', '#779246', '#73762f', '#a9a947'][j],
        (j === 3 ? 0 : r * 0.76) * cos(2.1 * j),
        h + (j === 3 ? r * 0.54 : 0),
        (j === 3 ? 0 : r * 0.76) * sin(2.1 * j),
      )
      m.scale.set(r, fruit ? 1.32 : 0.61, r)
    }
  bake(g)
  return g.children[0].geometry
}
function woodland(scene, focus) {
  const foliage = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    side: T.DoubleSide,
    alphaToCoverage: !handheld,
  })
  foliage.onBeforeCompile = (shader) => {
    shader.uniforms.focus = focus
    shader.uniforms.windTime = breeze
    shader.uniforms.bluster = bluster
    shader.uniforms.leaf = { value: swatch('grass') }
    shader.vertexShader =
      treeShader(shader) +
      'uniform float windTime,bluster;varying vec3 stem;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      stem=(instanceMatrix*vec4(position,1.)).xyz;
      if(shakeCount>0) transformed+=localBend(shiver(instanceMatrix[3].xz,stem,smoothstep(.46,1.24,length(position.xz)),.1));
      transformed.x+=.043*bluster*sin(stem.x*2.+stem.y*3.+windTime*1.77)*smoothstep(1.,4.,position.y);
    `,
      )
    shader.fragmentShader =
      'varying vec3 stem;uniform vec3 focus;uniform sampler2D leaf;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 ray=focus-cameraPosition;
      float fraction=dot(stem-cameraPosition,ray)/max(.01,dot(ray,ray));
      float d=length(stem-cameraPosition-ray*fraction);
      if(fraction<1.015)${dissolve('smoothstep(.71,1.85,d)*smoothstep(1.9,3.88,length(stem-cameraPosition))')}
      float bark=step(vColor.g*1.15,vColor.r);
      float fibres=sin(stem.y*28.+sin(stem.x*7.4+stem.z*2.6));
      diffuseColor.rgb*=1.-bark*(.143+.21*smoothstep(.78,.96,fibres));
      float veins=texture2D(leaf,stem.xy*.85+stem.z*vec2(.5,.7)).g;
      diffuseColor.rgb*=.64+.91*veins+.095*sin(stem.y*45.+sin(stem.x*22.));
    `,
      )
  }

  const batches = [],
    types = {},
    grids = new Map()
  for (let i = 0; i < 3; i++)
    for (const q of vegetation(i)) {
      const key = [q.type, Math.floor(q.x / 23), Math.floor(q.z / 23)].join(':')
      if (!grids.has(key)) grids.set(key, [])
      grids.get(key).push(q)
    }
  const obj = new T.Object3D()
  for (const list of grids.values()) {
    const type = list[0].type,
      source = (types[type] ??= specimen(type))
    const far = (types[type + 'Far'] ??= specimen(type, true))
    const m = new T.InstancedMesh(source.geometry, foliage, list.length)
    m.userData.species = flora[type]
    m.userData.trees = list
    list.forEach((a, j) => {
      obj.position.set(a.x, a.y, a.z)
      obj.rotation.y = a.rot
      obj.scale.setScalar(a.scale)
      obj.updateMatrix()
      m.setMatrixAt(j, obj.matrix)
      m.setColorAt(j, new T.Color().setRGB(0.91 + 0.14 * sin(j), 0.9 + 0.16 * cos(j), 0.82 + 0.25 * sin(j)))
    })
    m.receiveShadow = true
    m.computeBoundingSphere()
    scene.add(m)
    batches.push({
      m,
      full: source.geometry,
      far: far.geometry,
      tiny: (types[type + 'Tiny'] ??= silhouette(type)),
      x: m.boundingSphere.center.x,
      z: m.boundingSphere.center.z,
      r: m.boundingSphere.radius,
    })
  }
  return batches
}

function brush(scene, i) {
  const tufts = new T.PlaneGeometry(1, 1, 1, 2).translate(0, 0.46, 0)
  const m = new T.MeshLambertMaterial({
    map: swatch('leaves'),
    alphaTest: 0.47,
    alphaToCoverage: !handheld,
    side: T.DoubleSide,
  })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.wind = breeze
    shader.uniforms.bluster = bluster
    shader.uniforms.walker = walker
    shader.vertexShader =
      plantShader(shader) +
      'uniform float wind,bluster;uniform vec2 walker;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec2 root=instanceMatrix[3].xz;
      vec2 segment=walker-cameraPosition.xz;
      float k=clamp(dot(root-cameraPosition.xz,segment)/max(.01,dot(segment,segment)),0.,1.);
      float d=length(root-(cameraPosition.xz+k*segment));
      float clear=smoothstep(.37,1.34,d);
      transformed.x+=position.y*.044*bluster*sin(wind*2.5+root.x+root.y*3.);
      ${bendPlane}
      transformed.y*=.28+.72*mix(clear,1.,smoothstep(.72,.99,k));
    `,
      )
  }
  const bundle = group(scene)
  const buckets = new Map(),
    obj = new T.Object3D()
  let n = 0
  const { rocks, blades } = scatter(i)
  // Give the far slopes their own bounds. The rocks above the terraces
  // otherwise draw in full, even at the opposite end of the road on a phone.
  const slopes = new Map()
  for (const { x, z, y, w, turn } of rocks) {
    const key = handheld ? Math.floor(dist({ x, z }, ports[i]) / 54) : 0
    if (!slopes.has(key)) slopes.set(key, group(bundle))
    oval(
      slopes.get(key),
      surface('rock', i === 2 ? '#ffa967' : '#c7bb9f'),
      x,
      y - 0.22 * w,
      z,
      w,
      0.69 * w,
      w * 0.86,
      true,
    ).rotation.y = turn
  }
  for (const b of blades) {
    const key = Math.floor(b.x / 28) * 1024 + Math.floor(b.z / 28)
    if (!buckets.has(key)) buckets.set(key, [])
    buckets.get(key).push(b)
  }
  bundle.userData.slopes = slopes
  for (const rock of slopes.values()) bake(rock)
  const patches = []
  for (const list of buckets.values()) {
    n = 0
    const grass = new T.InstancedMesh(tufts, m, list.length)
    for (const { x, z, y, h, angle, tilt } of list) {
      obj.position.set(x, y - 0.08, z)
      obj.rotation.set(-0.21, angle, tilt, 'YXZ')
      obj.scale.set(h * 1.32, h, 1)
      obj.updateMatrix()
      grass.setMatrixAt(n, obj.matrix)
      grass.setColorAt(n++, new T.Color(i === 2 ? '#f4b178' : i === 1 ? '#9edabf' : '#ffe998'))
    }
    grass.count = n
    grass.receiveShadow = true
    grass.computeBoundingSphere()
    bundle.add(grass)
    patches.push(grass)
  }
  bundle.userData.tufts = patches
  return bundle
}

function passage(scene, i) {
  const [u, v] = defile[i]
  const centre = location(i, [u, v]),
    g = stands(group(scene, centre.x, centre.y, centre.z))
  g.rotation.y = i === 1 ? Math.PI : -Math.PI / 2
  const stone = surface('rock', i === 1 ? '#848787' : '#cf8c67', 1.3, 1.1)
  const roof = group(g)
  for (let j = -4; j <= 4; j++) {
    for (const a of [-1, 1]) {
      oval(roof, stone, j * 2, -1.36, a * 4.88, 2.73, 4.11, 2.23, true).rotation.z = 0.25 * sin(j)
      oval(roof, stone, j * 2, 1.72, a * 4.38, 2.09, 3.56, 1.78, true).rotation.x = -a * 0.21
      oval(roof, stone, j * 2, 4.95, a * 2.92, 1.84, 2.08, 2.52, true).rotation.x = a * 0.14
    }
    oval(roof, stone, j * 2, 6.58, 0, 2.35, 2.73, 4.63, true).rotation.z = 0.17 * sin(j)
    for (let a of [-1, 1])
      cyl(roof, stone, j * 1.91, 3.96, a * (1.62 + 0.49 * cos(j)), 0.44, 0.027, 0.69 + 0.56 * cos(j * 7), 6)
  }
  // Small stones and hanging roots are invisible from the waterfront.
  const fringe = group(g)
  const random = rng(217 + i)
  for (const side of [-1, 1]) {
    for (let j = 0; j < 48; j++) {
      const l = 8.2 + random() * 2.7,
        a = side * (2.12 + random() * 2.71),
        w = 0.086 + random() ** 3 * 0.58
      oval(fringe, stone, -l, -0.09, a, w, w * 0.84, w * 0.91, true)
      oval(fringe, stone, l, -0.09, a, w, w * 0.84, w * 0.91, true)
    }
    if (i === 1)
      for (let j = 0; j < 18; j++) {
        const x = -10.02 + random() * 0.32,
          z = side * (0.42 + random() * 2.25),
          length = 1.06 + random() * 2.84
        rod(fringe, '#674128', [x, 6.14, z], [x + 0.19, 6.14 - length, z], 0.022, 0.014)
        for (let k = 0; k < length * 5; k++) {
          const a = k % 2 ? 1 : -1
          oval(
            fringe,
            k % 3 ? '#336332' : '#73933c',
            x + (0.066 * k) / 5,
            6.14 - k * 0.2,
            z + a * 0.091,
            0.07,
            0.16,
            0.082,
            true,
          ).rotation.x = -a * 0.78
        }
      }
  }
  bake(roof)
  bake(fringe)
  return { roof, fringe, ...centre, i }
}

function cataract(scene, u, v, noise) {
  const i = 1,
    p = site(i, u, v),
    base = u === 77 ? 2.15 : 14.98,
    top = base + (u === 77 ? 14 : 10)
  const g = stands(group(scene, p.x, base, p.z)),
    h = top - base
  const R = rng(u)
  // Mesh ribbons curl out from the lip. Fine mist catches the light below.
  const geo = new T.PlaneGeometry(6.5, h, 32, 26)
  const pos = geo.attributes.position
  for (let j = 0; j < pos.count; j++) {
    const a = pos.getX(j),
      f = max(0, 0.5 - pos.getY(j) / h)
    pos.setXYZ(
      j,
      a,
      h * (1 - f) - 0.08,
      -2.82 + 7.62 * Math.sqrt(f) + 0.44 * sin(a * 4) + 0.26 * sin(a * 10),
    )
  }
  geo.computeVertexNormals()
  const uniforms = { time: breeze, noiseMap: { value: noise } }
  const m = new PaintedMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec2 coord;uniform float time;
    void main(){
      coord=uv;
      vec3 p=position;
      p.z+=.091*sin(uv.x*39.+uv.y*16.+time*5.)*(1.-uv.y);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `varying vec2 coord; uniform float time; uniform sampler2D noiseMap;
    void main(){
      float u=coord.x;
      float t=sqrt(1.01-coord.y);
      vec2 q=vec2(u*1.85,t*-2.8+time*.97);
      vec4 flow=texture2D(noiseMap,q*vec2(1.36,.35));
      vec4 lacy=texture2D(noiseMap,q*vec2(3.3,.88)+flow.gb*.058);
      float path=u+.025*(flow.b-.5)+.014*(lacy.g-.5);
      float speed=texture2D(noiseMap,vec2(path*2.18,.153)).b;
      float ribs=smoothstep(.21,.89,.55*speed+.26*flow.r+.34*lacy.b);
      float breaks=smoothstep(.41,.91,lacy.b+.19*lacy.a);
      float edge=smoothstep(.012,.105,min(path,1.-path)-.036*(flow.g-.5));
      float spray=smoothstep(.69,1.07,t)*(.56+.52*breaks);
      vec3 base=mix(vec3(.079,.365,.396),vec3(.53,.846,.836),ribs);
      vec3 white=vec3(.92,.979,.947);
      vec3 c=mix(base,white,clamp(.60*breaks+.23*ribs+spray*.87,0.,1.));
      gl_FragColor=vec4(c,clamp(.18+.61*ribs+.37*breaks+spray,0.,.97)*edge);
    }`,
  })
  const sheet = mesh(g, geo, m)
  sheet.castShadow = false
  sheet.rotation.y = Math.PI / 2
  const pool = mesh(
    g,
    new T.PlaneGeometry(13.5, 13.5),
    new PaintedMaterial({
      uniforms,
      transparent: true,
      side: T.DoubleSide,
      vertexShader: `varying vec2 st;void main(){st=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float time;uniform sampler2D noiseMap;varying vec2 st;
      void main(){
        vec2 p=st+vec2(1.61,0.);
        float a=length(p*vec2(1.,.49));
        vec4 chop=texture2D(noiseMap,p*.114-time*vec2(.024,.017));
        vec4 fizz=texture2D(noiseMap,p*.41+.023*chop.rg+vec2(-.054,.031)*time);
        float bank=length(st*vec2(.965,1.21))+.26*sin(st.x*3.)+.24*cos(st.y*2.)+.26*(chop.r-.5);
        if(bank>5.93)discard;
        float w=.35*sin(a*9.-time*6.+6.*chop.b+3.*fizz.b)+.92*(chop.g-.5)+.62*(fizz.r-.5);
        float foam=smoothstep(.52,1.08,.57*chop.b+.62*fizz.b+.29*fizz.a+.15*w)*(1.-smoothstep(.7,3.63,a));
        float highlight=smoothstep(.70,1.07,.42*w+.64*fizz.g+.22*chop.g);
        vec3 c=mix(vec3(.027,.202,.214),vec3(.126,.533,.474),.22+.37*chop.b+.26*fizz.g+.107*w);
        c+=vec3(.68,.78,.738)*(highlight*.57+foam);
        c+=vec3(.24,.32,.257)*smoothstep(3.,5.7,bank);
        gl_FragColor=vec4(c,.91*(1.-smoothstep(4.02,5.89,bank)));
      }`,
    }),
    6,
    0,
    0,
  )
  pool.rotation.x = -Math.PI / 2
  pool.castShadow = false
  const boulders = group(g)
  const stone = surface('rock', '#b0a798')
  for (const sign of [-1, 1])
    for (let j = 0; j < 21; j++) {
      const a = j * 0.18,
        dx = 6 + 5.62 * cos(a),
        dz = sign * (4.7 * sin(a) + 0.27 * R())
      if (j > 11 || j < 3) continue
      const r = 0.23 + R() ** 2 * (j > 10 ? 1.35 : 0.59)
      oval(
        boulders,
        stone,
        dx,
        height(i, u - dx, v + dz) - base - 0.17 * r,
        dz,
        r,
        0.87 * r,
        r * 1.14,
        true,
      ).rotation.y = R() * 6
    }
  bake(boulders)
  const mist = []
  for (let j = 0; j < 142; j++) mist.push(4 + R() * 2 + R() ** 2 * 2, R(), R() * 6.6 - 3.3)
  const foam = new T.BufferGeometry()
  foam.setAttribute('position', new T.Float32BufferAttribute(mist, 3))
  const spray = new T.Points(
    foam,
    new PaintedMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying float fine;void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        fine=step(.31,fract(13.851*float(gl_VertexID)));
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(mix(394.,31.,fine)/max(1.,-v.z),1.,92.);
      }`,
      fragmentShader: `varying float fine;void main(){
        float rad=length(2.*gl_PointCoord-1.);
        gl_FragColor=vec4(.88,.99,.94,(1.-smoothstep(.07,1.,rad))*mix(.135,.72,fine));
      }`,
    }),
  )
  spray.renderOrder = 2
  g.add(spray)
  return (s, t, light) => {
    g.visible = dist(s, p) < (light ? 64 : 99)
    if (!g.visible) return
    for (let j = 0; j < 142; j++) {
      const f = (t * 0.92 + j * 0.618) % 1
      foam.attributes.position.setY(j, 4 * f * (1 - f) * (0.49 + sin(j * 13) ** 2 * 1.64))
    }
    foam.attributes.position.needsUpdate = true
  }
}

export function landscape(scene) {
  const background = riverland(scene)
  const horizon = farther(scene)
  const ground = ports.flatMap((_, i) => terrain(scene, i))
  const focus = { value: new T.Vector3() }
  const plants = woodland(scene, focus)
  const cover = ports.map((_, i) => ({ m: brush(scene, i), origin: ports[i], ...site(i, 105, 0) }))
  const sprayNoise = ripples()
  const waters = falls.map(([u, v]) => cataract(scene, u, v, sprayNoise))
  const defiles = [passage(scene, 1), passage(scene, 2)]
  const mouths = ports.map((_, i) => {
    const at = mouthOf(i)
    return { ...at, g: caveMouth(scene, at, (x, z) => landHeight(i, x, z)) }
  })
  const falling = (s, t, light) => {
    for (const water of waters) water(s, t, light)
    for (const c of defiles) {
      const d = dist(c, s)
      c.roof.visible = d < 112
      c.fringe.visible = d < (light ? 36 : 82)
    }
    for (const m of mouths) m.g.visible = dist(m, s) < (light ? 76 : 150)
  }
  const seen = { x: Infinity, z: 0 }
  const ray = new T.Raycaster()
  const pointer = new T.Vector2()
  return {
    identify(cam, x, y, buildings = []) {
      pointer.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2)
      ray.setFromCamera(pointer, cam)
      ray.far = 42
      const hit = ray.intersectObjects(
        plants.filter((p) => p.m.visible && dist(p, cam.position) < p.r + 42).map((p) => p.m),
        false,
      )[0]
      if (!hit) return
      ray.far = hit.distance
      if (
        ray.intersectObjects(
          buildings.filter((g) => g.visible),
          true,
        ).length
      )
        return
      if (
        ray.intersectObjects(
          ground.filter((p) => p.m?.visible && dist(p, cam.position) < 75).map((p) => p.m),
          false,
        ).length
      )
        return
      return hit.object.userData.species
    },
    // A ripple is only a few pixels wide in the reflection buffer. Use the
    // existing tree silhouettes and skip the individual blades in that pass.
    mirror(on) {
      for (const tree of plants) {
        if (!tree.m.visible) continue
        if (on) tree.saved = tree.m.geometry
        tree.m.geometry = on ? tree.tiny : tree.saved
      }
      for (const patch of cover) {
        if (on) patch.saved = patch.m.visible
        patch.m.visible = on ? false : patch.saved
      }
    },
    update(s, t, light, wide = 0) {
      this.canopy = background(s, regionOf(s), wide, light)
      horizon(s, t)
      focus.value.set(s.x, s.y + 1.19, s.z)
      for (const p of ground) {
        const d = dist(p, s)
        if (d < (light ? 132 : 168) && !p.loaded) {
          p.build()
          p.loaded = true
        }
        if (!p.m) continue
        if (d > 225) {
          for (const m of [p.m, p.strand])
            if (m) {
              scene.remove(m)
              m.geometry.dispose()
            }
          if (p.strand) p.strand.material.dispose()
          p.m = p.strand = null
          p.loaded = false
          continue
        }
        p.m.visible = wide <= 0.48 && d < (light ? (s.y > 4.5 ? 58 : 76) : 158)
        if (p.strand) p.strand.visible = wide <= 0.48 && d < (light ? 43 : 59)
      }
      // What grows in view changes only as the player walks or the eye draws back.
      if (seen.light === light && seen.wide === wide && dist(seen, s) < 0.5) return falling(s, t, light)
      Object.assign(seen, { x: s.x, z: s.z, wide, light })
      for (const p of plants) {
        const d = dist(p, s) - p.r
        const mango =
          p.m.userData.species === flora.kandi ||
          p.m.userData.species === flora.babul ||
          p.m.userData.species === flora.mango ||
          p.m.userData.species === flora.coconut ||
          p.m.userData.species === flora.palmyra
        p.m.visible = d < (mango ? (light ? 15 : 32) : light ? 61 : 113)
        if (wide > (light ? 0.36 : 0.49) && mango) p.m.visible = false
        p.m.castShadow = d < 21
        p.m.geometry =
          wide > 0.39 || (!mango && d > (light ? 26 : 54)) ? p.tiny : d > (light ? 3 : 17) ? p.far : p.full
      }
      for (const p of cover) {
        p.m.visible = wide <= (light ? 0.35 : 0.48) && dist(p, s) < (light ? 136 : 160)
        if (p.m.visible) {
          if (handheld) {
            const r = dist(s, p.origin)
            for (const [j, slope] of p.m.userData.slopes)
              slope.visible = !light || Math.abs(r - (j + 0.5) * 54) < 89
          }
          for (const tuft of p.m.userData.tufts)
            tuft.visible = dist(tuft.boundingSphere.center, s) < (light ? 33 : 68)
        }
      }
      falling(s, t, light)
    },
  }
}

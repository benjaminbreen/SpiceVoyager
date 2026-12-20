import { PaintedMaterial } from './finish.js'
import * as T from 'three'
import { clearance } from './caves.js'
import { clamp, wrap } from './world.js'

// Each pair of fins shares a leading edge and a thin trailing lip. The wave
// travels from the shoulders to the tips and rolls back along each fin.
const vertex = `
uniform float beat;
varying vec3 chart;
const float tau=6.2831853;
void main(){
  chart=position;
  float u=position.x, v=position.y, part=abs(position.z), side=sign(position.z);
  vec3 p;
  if(part<1.5){
    float r=abs(u);
    float wave=sin(beat-2.28*r-1.46*v);
    float front=-.249+.317*pow(r,1.55);
    float back=.305-.269*pow(r,.71)+.032*r*r;
    float belly=(.014+.072*exp(-19.*r*r)) * pow(max(0.,sin(v*3.14159)),.63)*(1.-r*r);
    p=vec3(u*(.598-.075*wave*wave*r),.24*wave*r*r+side*belly,mix(front,back,v));
    p.y+=.03*r+.036*exp(-12.*r*r)*(1.-v);
  }else if(part<2.5){
    float w=.019*(1.-v)+.005+.012*exp(-1050.*(v-.957)*(v-.957));
    p=vec3(.168*v*sin(beat*.72-v*4.25)+w*cos(tau*u),
           -.18*v+.074*v*sin(beat-4.*v)+w*sin(tau*u),.251+.769*v);
  }else if(part<3.5){
    float w=.038*(1.-.84*v);
    p=vec3(side*(.103+.055*sin(v*3.61))+w*cos(tau*u),
           .014+.089*v*v+w*sin(tau*u),-.16-.197*v);
  }else if(part<4.5){
    float a=tau*u,b=(v-.5)*3.14159;
    p=vec3(side*.133+.031*cos(a)*cos(b),.046+.029*sin(b),-.148+.031*sin(a)*cos(b));
  }else{
    p=vec3(.016*side*(1.-v),.011+.102*v,.148+.111*u+.057*v);
  }
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`

const fragment = `
varying vec3 chart;
uniform float beat;
float star(vec2 p,vec2 center,float radius){
  vec2 d=abs(p-center);
  float k=length(d)/radius;
  float rays=min(d.x,d.y)*3.5/radius + .41*k;
  return 1.-smoothstep(.69,1.21,min(k,rays));
}
void main(){
  float u=chart.x,v=chart.y,part=abs(chart.z);
  vec3 white=vec3(.85,1.,.99), jade=vec3(.04,.99,.88), blue=vec3(.015,.21,.41);
  vec3 gold=vec3(1.,.76,.16);
  vec3 color;
  if(part<1.5){
    float r=abs(u);
    vec2 p=vec2(r,v);
    float edge=min(min(v,1.-v)*(1.-.65*r),1.-r);
    float band=abs(v-.57+.13*sin(5.4*r));
    float flash=.5+.5*sin(beat*.76-7.*v-5.*r);
    color=mix(blue,jade,.18+.74*r+.13*flash-.16*exp(-band*band*110.));
    color+=vec3(.02,.32,.3)*(1.-smoothstep(.0,.035,abs(v-.16-.08*cos(r*6.))));
    color+=vec3(.035,.32,.32)*(1.-smoothstep(.0,.035,abs(v-.81+.13*sin(r*6.))));
    if(chart.z<0.) color=mix(jade,white,.74-.39*r);
    float marks=star(p,vec2(.13,.41),.039)+star(p,vec2(.267,.63),.027)
      +star(p,vec2(.391,.40),.043)+star(p,vec2(.546,.49),.027)
      +star(p,vec2(.67,.34),.049)+star(p,vec2(.77,.63),.032)
      +star(p,vec2(.015,.70),.036);
    color=mix(color,gold+vec3(0.,.1,.27)*flash,min(1.,marks));
    color=mix(color,white,1.-smoothstep(.017,.059,edge));
  }else if(part<2.5){
    color=mix(mix(blue,jade,.59+.37*sin(beat-8.*v)),gold,smoothstep(.88,.937,v));
  }else if(part<3.5){
    color=mix(jade,white,.39+.32*sin(u*6.28));
  }else if(part<4.5){
    color=mix(vec3(.01,.05,.14),gold,smoothstep(.24,.32,abs(v-.5)));
    color=mix(color,white,star(vec2(u,v),vec2(chart.z>0.?.886:.61,.66),.09));
  }else color=mix(blue,jade,v);
  gl_FragColor=vec4(color,1.);
}`

// Pack the mantle, tail, cephalic fins, eyes and dorsal fin in one mesh.
// Coordinates are parameters for the moving surface, including its markings.
function mantle() {
  const vertices = [],
    faces = []
  function patch(part, columns, rows) {
    const start = vertices.length / 3
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= columns; i++) {
        const u = i / columns,
          v = j / rows
        vertices.push(Math.abs(part) === 1 ? u * 2 - 1 : u, v, part)
        if (i && j) {
          const k = start + j * (columns + 1) + i
          faces.push(k, k - 1, k - columns - 2, k, k - columns - 2, k - columns - 1)
        }
      }
    }
  }
  for (const side of [-1, 1]) {
    patch(side, 32, 12)
    patch(side * 3, 8, 9)
    patch(side * 4, 10, 7)
    patch(side * 5, 1, 1)
  }
  patch(2, 7, 27)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setIndex(faces)
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), 1.2)
  return geometry
}

export function starRay(scene, layout) {
  const beat = { value: 0 }
  const material = new PaintedMaterial({
    uniforms: { beat },
    vertexShader: vertex,
    fragmentShader: fragment,
    side: T.DoubleSide,
  })
  const ray = new T.Mesh(mantle(), material)
  scene.add(ray)
  const glow = new PaintedMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 q;
      void main(){
        q=uv-.5;
        vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
        p.xy+=q*vec2(1.53,.87);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `varying vec2 q;
      void main(){gl_FragColor=vec4(.08,.93,1.,.38*exp(-15.*dot(q,q)));}`,
  })
  const halo = new T.Mesh(new T.PlaneGeometry(), glow)
  ray.add(halo)
  let last,
    yaw,
    side = -1,
    shoulder = -1,
    pace = 0
  return {
    update(t, player, speed = 0) {
      const dt = clamp(t - (last ?? t), 0, 0.12)
      const smooth = 1 - Math.exp(-dt * 7)
      const { x, z } = player
      const a = player.yaw,
        c = Math.cos(a),
        s = Math.sin(a)
      // In portrait the companion swims a little farther ahead, keeping
      // both wingtips and its trailing tail within the narrow view.
      const aspect = (globalThis.innerWidth ?? 1) / (globalThis.innerHeight ?? 1)
      const portrait = clamp((0.81 - aspect) * 3.8, 0, 1)
      const spread = 1.1 - 0.24 * portrait
      const room = (sign) => clearance(layout, x + c * sign * spread, z + s * sign * spread)
      if (room(side) < 0.52 && room(-side) > 1.04) side = -side
      if (last == null) {
        shoulder = side
        yaw = a
      }
      pace += (Math.min(1, Math.abs(speed) / 7) - pace) * smooth
      beat.value += dt * (3.16 + pace * 2.3)
      const turn = wrap(a - yaw)
      yaw += turn * smooth
      shoulder += (side - shoulder) * (1 - Math.exp(-dt * 4.5))
      const lift = 1 - Math.abs(shoulder)
      const reach = shoulder * (spread + 0.05 * Math.sin(t * 1.21))
      const lead = 0.28 - 0.45 * pace + 0.1 * Math.cos(t * 1.38) + 0.55 * portrait
      ray.scale.setScalar(1 - 0.19 * portrait)
      ray.position.set(
        x + c * reach + s * lead,
        1.59 + 0.75 * lift + 0.103 * Math.sin(beat.value - 1.4) + 0.061 * Math.sin(t * 1.62),
        z + s * reach - c * lead,
      )
      ray.rotation.set(
        0.18 + 0.061 * Math.sin(beat.value),
        -yaw + 0.21 * shoulder + 0.18 * Math.sin(t * 0.88),
        0.19 * Math.cos(t * 1.45) - clamp(turn, -0.62, 0.62),
        'YXZ',
      )
      last = t
    },
    dispose() {
      ray.removeFromParent()
      ray.geometry.dispose()
      material.dispose()
      halo.geometry.dispose()
      glow.dispose()
    },
  }
}

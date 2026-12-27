import * as T from 'three'
import { wrap, clamp } from './world.js'
import { handheld } from './mesh.js'
import { dissolve } from './finish.js'
const damp = T.MathUtils.damp

// In a fight between houses the view climbs until it has room behind you. reach(tilt)
// is how far back the eye can go at that angle; was is the angle now, or null to cut.
export function overWalls(reach, was, dt) {
  let tilt = 0.43,
    room = 0
  for (const t of [0.43, 0.7, 0.95, 1.15]) {
    const r = reach(t)
    if (r > room + 0.4) {
      room = r
      tilt = t
    }
    if (room > 5.2) break
  }
  return was == null ? tilt : damp(was, tilt, 5, dt)
}
// Retain the user's aim as the control basis. Ease only the view around it.
export class Chase {
  constructor() {
    this.lead = new T.Vector3()
    this.axis = new T.Vector3()
    this.sight = { value: new T.Vector4() }
    this.materials = new Map()
  }
  follow(s, g, dt, pitch, snap, aim) {
    const climbing = g.motion?.edge,
      air = g.jumpCount || g.motion
    const tilt = climbing ? (g.motion.kind === 'pull' ? 0.235 : 0.087) : pitch
    if (snap) {
      this.yaw = s.yaw
      this.pitch = tilt
      this.lead.set(0, 0, 0)
      this.turn = 0
    }
    const d = wrap(s.yaw - this.yaw)
    // Ease a large lock-on rotation. Small manual adjustments stay responsive.
    const limit = 4.35
    if (Math.abs(d) > 0.36 || Math.abs(this.turn) > 0.1) {
      const rate = clamp(d * 10, -limit, limit)
      this.turn = damp(this.turn, rate, 24, dt)
      if (this.turn * d <= 0) this.turn = 0
      this.yaw += clamp(this.turn * dt, -Math.abs(d), Math.abs(d))
    } else this.yaw += clamp(d * (1 - Math.exp(-23 * dt)), -limit * dt, limit * dt)
    this.pitch = damp(this.pitch, tilt, 14, dt)
    const amount = g.fight || g.motion || g.street?.held ? 0 : Math.min(0.67, g.speed * 0.095)
    this.axis.set(Math.sin(s.heading) * amount, 0, -Math.cos(s.heading) * amount)
    this.lead.lerp(this.axis, 1 - Math.exp(-dt * (air ? 6 : 10)))
    aim.add(this.lead)
    return this.yaw
  }

  // Where the traveller stands, and how wide a gap may be opened to show them. A
  // boat needs a wider one, to be seen past the ship she has just left.
  spy(s, open) {
    this.sight.value.set(s.x, s.y + 1.06, s.z, !open ? 0 : s.skiff ? 3 : s.port >= 0 && s.y < 4.9 ? 1 : 0)
  }
  // A near obstruction can occupy the space between the camera and the
  // traveller. Open just that sightline, without popping a whole building.
  screen(group) {
    group.traverse((o) => {
      if (!o.isMesh || !o.material?.isMeshStandardMaterial || o.isInstancedMesh) return
      const base = o.material
      if (!this.materials.has(base)) {
        const m = base.clone()
        const key = base.customProgramCacheKey()
        m.customProgramCacheKey = () => key + '-sight'
        m.alphaToCoverage = !handheld
        m.onBeforeCompile = (shader) => {
          base.onBeforeCompile(shader)
          shader.uniforms.sightTarget = this.sight
          shader.fragmentShader =
            'uniform vec4 sightTarget;\n' +
            shader.fragmentShader.replace(
              '#include <clipping_planes_fragment>',
              `
            #include <clipping_planes_fragment>
            if(sightTarget.w>.5 && cameraPosition.y>0.){
              vec3 target=(viewMatrix*vec4(sightTarget.xyz,1.)).xyz;
              vec3 delta=-vViewPosition;
              float depth=dot(delta,target)/max(.001,dot(target,target));
              if(depth<.973){
                vec3 gap=delta-target*depth;
                float radius=length(gap*vec3(1.,.69,1.));
                float wide=sightTarget.w;
                float aperture=smoothstep(.77*wide,1.47*wide,radius)*smoothstep(1.05*wide,2.22*wide,length(delta));
                // The ground underfoot is never in the way. Leave it whole.
                float high=(inverse(viewMatrix)*vec4(-vViewPosition,1.)).y-sightTarget.y+(wide>1.?3.:1.06);
                aperture=mix(1.,aperture,smoothstep(.16,.62,high));
                ${dissolve('aperture')}
              }
            }
          `,
            )
        }
        this.materials.set(base, m)
      }
      o.material = this.materials.get(base)
    })
  }
}

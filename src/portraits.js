// Round portraits. Each one is a photograph of the person's own 3D figure,
// taken once and kept, so the face on a page is the face on the deck.
import * as T from 'three'
import { traveller } from './people.js'
import { people } from './world.js'
import { retire } from './citizen.js'
import { beast, lookOf } from './crewArt.js'
import { group, handheld } from './mesh.js'

const size = handheld ? 168 : 232
// key: picture address, and key: who is still waiting for one.
const printed = new Map(),
  waiting = new Map()
const pet = (p) => p.role === 'monkey' || p.role === 'parrot'
const keyOf = (p) =>
  p.hero != null
    ? [p.moods ? 'mood' : 'hero', p.hero, ...Object.values(p.kit ?? {})].join('-')
    : pet(p)
      ? p.key
      : lookOf(p).key

// A number between 0 and 1 that stays the same for one person.
const trait = (key) => [...key].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7) / 997

// `p` is a crew member, anyone with a look, or { hero, kit } for the player.
export function face(p) {
  const key = keyOf(p),
    src = printed.get(key),
    name = p.hero != null ? people[p.hero]?.name : p.name,
    init = (name || '?').slice(0, 1).toUpperCase()
  if (!src) waiting.set(key, p)
  return `<i class="face${p.moods ? ' faceMood' : ''}${src ? ' in' : ''}" data-face="${key}" data-init="${init}" aria-hidden="true" data-back="${Math.floor(trait(key) * 5)}" style="--wait:${(-9 * trait(key)).toFixed(1)}s${src ? `;--face:url(${src})` : ''}"></i>`
}

// 7-expression reactive strip for the Astrolabe HUD portrait medallion:
// 0 calm, 1 blink, 2 happy, 3 grimace, 4 fierce, 5 sneak, 6 awe.
export function moodFace(hero, kit) {
  return face({ hero, kit, moods: true })
}

let studio, busy
function build() {
  const scene = new T.Scene()
  const key = new T.DirectionalLight('#fff0d8', 3.2),
    rim = new T.DirectionalLight('#8fdcff', 1.5)
  key.position.set(-1.6, 1.9, 3)
  rim.position.set(2.4, 1.2, -1.6)
  scene.add(new T.HemisphereLight('#fff1e0', '#a07c78', 2.2), key, rim)
  const target = new T.WebGLRenderTarget(size, size, { colorSpace: T.SRGBColorSpace, samples: 4 })
  return { scene, target, cam: new T.PerspectiveCamera(17, 1, 0.1, 20) }
}
// Three expressions: at rest, eyes shut, and pleased to see you.
function sitter(scene, p, key) {
  const turn = trait(key) < 0.5 ? -0.3 : 0.3
  if (pet(p)) {
    const root = group(scene),
      move = beast(root, p)
    const poses = [0.42, 0.9, 2.3]
    return {
      head: root.children[1],
      pose(i) {
        root.position.set(0, 0, 0)
        root.rotation.y = turn * 0.5
        move(poses[i])
      },
      done() {
        root.traverse((m) => m.geometry?.dispose())
        root.removeFromParent()
      },
    }
  }
  const look = p.hero != null ? people[p.hero] : lookOf(p)
  const npc = traveller(scene, look, p.hero ?? look.id, p.hero != null ? 0 : look.seed)
  if (p.kit) npc.wear(p.kit)
  const { head, eyes, brows, pupils, articulate } = npc.rig
  const open = eyes.map((e) => e.scale.y),
    level = brows.map((b) => b.position.y),
    browZ = brows.map((b) => b.rotation.z),
    pupilX = pupils.map((u) => u.position.x),
    pupilY = pupils.map((u) => u.position.y)
  return {
    head,
    frames: p.moods ? 7 : 3,
    pose(i) {
      npc.actor.rotation.y = p.moods ? -0.22 : turn
      npc.animate(0.4, 0, 0, false, 0, 0, true)
      brows.forEach((b, j) => {
        b.position.y = level[j]
        b.rotation.z = browZ[j]
      })
      pupils.forEach((u, j) => {
        u.position.x = pupilX[j]
        u.position.y = pupilY[j]
      })
      if (!p.moods) {
        head.rotation.set(i === 2 ? -0.05 : 0.02, -turn * 0.62, i === 2 ? turn * 0.36 : 0)
        eyes.forEach((e, j) => (e.scale.y = i === 1 ? 0.09 : i === 2 ? open[j] * 0.8 : open[j]))
        brows.forEach((b, j) => (b.position.y = level[j] + (i === 2 ? 0.009 : 0)))
        articulate(i === 2 ? 0.34 : 0, i === 2 ? 1.5 : 0.5, 0)
        return
      }
      // 0 calm, 1 blink, 2 happy, 3 grimace, 4 fierce, 5 sneak, 6 awe
      if (i === 0) {
        head.rotation.set(0.01, 0.14, 0)
        eyes.forEach((e, j) => (e.scale.y = open[j]))
        articulate(0, 0.32, 0)
      } else if (i === 1) {
        head.rotation.set(0.02, 0.14, 0)
        eyes.forEach((e) => (e.scale.y = 0.08))
        articulate(0, 0.32, 0)
      } else if (i === 2) {
        head.rotation.set(-0.07, 0.18, -0.09)
        eyes.forEach((e, j) => (e.scale.y = open[j] * 0.78))
        brows.forEach((b, j) => {
          b.position.y = level[j] + 0.012
          b.rotation.z = browZ[j] + (j ? -0.06 : 0.06)
        })
        articulate(0.36, 1.95, 0)
      } else if (i === 3) {
        head.rotation.set(0.08, 0.04, 0.12)
        eyes.forEach((e, j) => (e.scale.y = open[j] * 0.3))
        brows.forEach((b, j) => {
          b.position.y = level[j] - 0.004
          b.rotation.z = browZ[j] + (j ? -0.24 : 0.24)
        })
        articulate(0.46, -1.6, 0.28)
      } else if (i === 4) {
        head.rotation.set(0.09, 0.22, -0.03)
        eyes.forEach((e, j) => (e.scale.y = open[j] * 0.64))
        brows.forEach((b, j) => {
          b.position.y = level[j] - 0.009
          b.rotation.z = browZ[j] + (j ? 0.3 : -0.3)
        })
        articulate(0.14, -0.82, 0.1)
      } else if (i === 5) {
        head.rotation.set(0.04, -0.08, -0.05)
        eyes.forEach((e, j) => (e.scale.y = open[j] * 0.58))
        brows[0].position.y = level[0] + 0.011
        brows[0].rotation.z = browZ[0] - 0.12
        brows[1].position.y = level[1] - 0.005
        brows[1].rotation.z = browZ[1] + 0.12
        pupils.forEach((u, j) => (u.position.x = pupilX[j] + 0.008))
        articulate(0.04, 0.85, 0)
      } else {
        head.rotation.set(-0.09, 0.16, 0.03)
        eyes.forEach((e, j) => (e.scale.y = open[j] * 1.18))
        brows.forEach((b, j) => (b.position.y = level[j] + 0.016))
        pupils.forEach((u, j) => (u.position.y = pupilY[j] + 0.004))
        articulate(0.38, 0.55, 0.55)
      }
    },
    done: () => retire(npc),
  }
}
// Cloth is painted from pictures that may still be on their way.
async function dressed(scene) {
  const maps = new Set()
  scene.traverse((m) => m.material?.map && maps.add(m.material.map))
  for (let n = 0; n < 16 && [...maps].some((m) => !m.image || m.image.complete === false); n++)
    await new Promise((r) => setTimeout(r, 40))
}
const box = new T.Box3(),
  mid = new T.Vector3()
async function take(renderer, key, p) {
  const { scene, cam, target } = (studio ??= build())
  const who = sitter(scene, p, key)
  who.pose(0)
  scene.updateMatrixWorld(true)
  box.setFromObject(who.head)
  who.head.getWorldPosition(mid)
  // From the shoulders to a little above whatever is on the head.
  const top = box.max.y + 0.035,
    base = pet(p) ? box.min.y - 0.12 : mid.y - 0.335,
    half = Math.max((top - base) / 2, (box.max.x - box.min.x) * 0.5)
  const far = half / Math.tan((cam.fov * Math.PI) / 360)
  cam.position.set(mid.x, base + half + far * 0.05, mid.z + far)
  cam.lookAt(mid.x, base + half, mid.z)
  await Promise.all([dressed(scene), renderer.compileAsync(scene, cam)])
  const shots = []
  const before = renderer.getRenderTarget(),
    ground = renderer.getClearColor(new T.Color()),
    alpha = renderer.getClearAlpha()
  renderer.setClearColor(0, 0)
  const frames = who.frames ?? 3
  try {
    for (let i = 0; i < frames; i++) {
      who.pose(i)
      const px = new Uint8Array(size * size * 4)
      renderer.setRenderTarget(target)
      renderer.render(scene, cam)
      shots.push(renderer.readRenderTargetPixelsAsync(target, 0, 0, size, size, px).then(() => px))
    }
  } finally {
    renderer.setRenderTarget(before)
    renderer.setClearColor(ground, alpha)
    who.done()
  }
  const strip = document.createElement('canvas')
  strip.width = size * frames
  strip.height = size
  const ink = strip.getContext('2d')
  for (const [i, px] of (await Promise.all(shots)).entries()) {
    const picture = ink.createImageData(size, size)
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const from = ((size - 1 - y) * size + x) * 4,
          to = (y * size + x) * 4,
          a = px[from + 3]
        // Soft edges come back already darkened by their own cover.
        const lift = a ? (255 / a) ** 0.45 : 0
        for (let k = 0; k < 3; k++) picture.data[to + k] = px[from + k] * lift
        picture.data[to + 3] = a
      }
    ink.putImageData(picture, i * size, 0)
  }
  const file = await new Promise((r) => strip.toBlob(r, 'image/webp', 0.92))
  return URL.createObjectURL(file)
}
const shown = (el) => {
  const r = el.getBoundingClientRect()
  return r.width && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth
}
// Called every frame. Takes one portrait at a time, for faces on the page now.
export async function develop(renderer) {
  if (busy || !waiting.size) return
  const frames = [...document.querySelectorAll('.face:not(.in)')]
  if (!frames.length) return waiting.clear()
  const visible = frames.filter((f) => waiting.has(f.dataset.face) && shown(f))
  if (!visible.length) return
  busy = true
  try {
    for (const el of visible.slice(0, 4)) {
      const key = el.dataset.face
      if (!waiting.has(key)) continue
      try {
        printed.set(key, await take(renderer, key, waiting.get(key)))
        for (const f of document.querySelectorAll(`[data-face="${CSS.escape(key)}"]`)) {
          f.style.setProperty('--face', `url(${printed.get(key)})`)
          f.classList.add('in')
        }
      } catch (e) {
        console.warn('No portrait for ' + key, e)
      }
      waiting.delete(key)
    }
  } finally {
    busy = false
  }
}

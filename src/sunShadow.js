// The shadow map follows the player. If it slides by less than one of its own
// cells, every shadow edge is drawn from a new set of samples and shimmers.
// Moving it in whole cells, measured from a point nearby that seldom changes,
// keeps the edges still while the sun itself moves on smoothly.
import * as T from 'three'
import { handheld } from './mesh.js'
const { round } = Math

// Some of the merged masonry is wound inside out. Lift each point off its own
// surface towards the light, whichever way its normal happens to face, or the
// surface stripes itself with its own shadow.
const chunk = T.ShaderChunk
const swap = (name, from, to) => {
  if (!chunk[name].includes(from)) throw new Error('The shadow code in three has changed: ' + name)
  chunk[name] = chunk[name].replace(from, to)
}
swap(
  'shadowmap_vertex',
  'shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );',
  `shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias * ( dot( shadowWorldNormal, vec3( directionalShadowMatrix[ i ][ 0 ][ 2 ], directionalShadowMatrix[ i ][ 1 ][ 2 ], directionalShadowMatrix[ i ][ 2 ][ 2 ] ) ) > 0.0 ? - 1.0 : 1.0 ), 0 );`,
)
// Four fixed reads give a smooth edge with no grain in it.
{
  const from = chunk.shadowmap_pars_fragment.indexOf(
      'float phi = interleavedGradientNoise( gl_FragCoord.xy )',
    ),
    end = ') * 0.2;'
  const to = chunk.shadowmap_pars_fragment.indexOf(end, from)
  if (from < 0 || to < 0) throw new Error('The shadow code in three has changed')
  const read = (x, y) =>
    `texture( shadowMap, vec3( shadowCoord.xy + vec2( ${x}, ${y} ) * radius, shadowCoord.z ) )`
  chunk.shadowmap_pars_fragment =
    chunk.shadowmap_pars_fragment.slice(0, from) +
    `shadow = ( ${read(0.75, 0.27)} + ${read(-0.27, 0.75)} + ${read(-0.75, -0.27)} + ${read(0.27, -0.75)} ) * 0.25;` +
    chunk.shadowmap_pars_fragment.slice(to + end.length)
}
// A second light may carry a wide map of the whole town. It gives no light. The
// first light reads it past the edge of the sharp map around the player.
swap(
  'lights_fragment_begin',
  `		directionalLight = directionalLights[ i ];
`,
  `		#if NUM_DIR_LIGHT_SHADOWS < 2 || UNROLLED_LOOP_INDEX != 1
		directionalLight = directionalLights[ i ];
`,
)
swap(
  'lights_fragment_begin',
  `		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];`,
  `		#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1 && UNROLLED_LOOP_INDEX == 0
		if ( receiveShadow ) {
			vec2 rim = abs( vDirectionalShadowCoord[ 0 ].xy - 0.5 );
			float wide = smoothstep( 0.43, 0.49, max( rim.x, rim.y ) ), sunlit = 1.0;
			if ( wide < 1.0 ) sunlit = getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, 1.0, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
			if ( wide > 0.0 ) sunlit = mix( sunlit, getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, 1.0, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] ), wide );
			directLight.color *= sunlit;
		}
		#elif defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];`,
)
{
  const at = chunk.lights_fragment_begin.indexOf('directionalLight = directionalLights[ i ];'),
    call =
      'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );'
  const end = chunk.lights_fragment_begin.indexOf(call, at) + call.length
  chunk.lights_fragment_begin =
    chunk.lights_fragment_begin.slice(0, end) + '\n\t\t#endif' + chunk.lights_fragment_begin.slice(end)
}
const x = new T.Vector3(),
  y = new T.Vector3(),
  z = new T.Vector3(),
  d = new T.Vector3()
const FAR = 24

export function plantSun(sun, pos, toSun) {
  const { left, right } = sun.shadow.camera
  const cell = (right - left) / sun.shadow.mapSize.x
  const anchor = (sun.userData.anchor ??= pos.clone())
  if (anchor.distanceToSquared(pos) > FAR * FAR) anchor.copy(pos)
  // The same axes as the light's own camera, which looks back along z.
  z.copy(toSun).normalize()
  x.set(0, 1, 0).cross(z).normalize()
  y.copy(z).cross(x)
  d.subVectors(pos, anchor)
  const a = round(d.dot(x) / cell) * cell,
    b = round(d.dot(y) / cell) * cell,
    c = d.dot(z)
  sun.target.position.copy(anchor).addScaledVector(x, a).addScaledVector(y, b).addScaledVector(z, c)
  sun.position.copy(sun.target.position).add(toSun)
}
// The wide map holds still over the town. It is drawn again only when the sun
// has moved far enough to show, or the player has walked out of its middle.
const WIDE = 130,
  MIDDLE = 44
export function townShadow() {
  const light = new T.DirectionalLight(0xffffff, 0),
    { shadow, target } = light
  light.castShadow = true
  shadow.autoUpdate = false
  shadow.mapSize.setScalar(handheld ? 1024 : 2048)
  Object.assign(shadow.camera, { left: -WIDE, right: WIDE, bottom: -WIDE, top: WIDE, near: 1, far: WIDE * 4 })
  shadow.normalBias = (WIDE / shadow.mapSize.x) * 3
  shadow.bias = -0.0004
  shadow.radius = 1.2
  const way = new T.Vector3()
  let town
  light.follow = (plan, pos, toSun) => {
    d.copy(toSun).normalize()
    const still = Math.max(Math.abs(pos.x - target.position.x), Math.abs(pos.z - target.position.z)) < MIDDLE
    if (town === plan && still && way.dot(d) > 0.99985) return
    town = plan
    way.copy(d)
    if (!still) target.position.set(pos.x, 0, pos.z)
    light.position.copy(target.position).addScaledVector(way, WIDE * 2)
    target.updateMatrixWorld()
    shadow.needsUpdate = true
  }
  return light
}

// Stable casting by address. A character's face and clothes survive port reloads,
// dialogue cuts and changing the graphics setting. Passersby vary with the voyage.
const ports = [
  // Cloth, borders, local cuts and headwear, with room for travelling merchants.
  ['#964233 #205561 #efc878 #7d2541', '#efb841 #75b69a', 'drape wrap', 'knot hair scarf'],
  ['#503258 #c66d32 #1c595e #ae3840', '#f3cc73 #ea896b', 'jacket drape coat', 'hair knot cap'],
  ['#8a2523 #303862 #aa7239 #275755', '#ffd67f #e38b52', 'cross robe wrap', 'scarf scarf cap'],
  ['#296664 #b64627 #602c43 #f1cc83', '#ffb54a #fcddd1', 'wrap drape coat', 'knot cap scarf'],
  ['#21646d #93384b #c36733 #31344d', '#f8bd50 #f7e6b2', 'wrap robe drape', 'cap scarf knot'],
  ['#942e26 #693e31 #204f53 #dbc6a5', '#e79843 #ffffd8', 'robe cross', 'scarf scarf cap'],
  ['#f4dbb9 #73422f #823533 #315163', '#e89132 #facd9c', 'robe robe wrap', 'scarf cap scarf'],
  ['#923331 #243d61 #a55822 #42304b', '#f0b743 #ef9a67', 'cross drape wrap', 'scarf knot scarf'],
  ['#a13322 #235364 #d08230 #673252', '#ffd667 #9fd2bd', 'drape wrap', 'knot scarf hair'],
  ['#92302d #323b62 #1f5946 #a06b2f', '#ea9b4d #ffdb63', 'wrap jacket', 'straw knot scarf'],
  ['#2b555b #9c332b #bb7232 #5a2f4b', '#ecb453 #98d0ab', 'jacket wrap', 'straw cap knot'],
  ['#315064 #7f2837 #965328 #434634', '#e8b879 #b9deb7', 'wrap jacket coat', 'cap straw hair'],
].map((row) => row.map((v) => v.split(' ')))
const models = ['544554', '53545', '465', '65', '64', '54', '54', '56', '54', '46', '56', '54']
const market = [5, 5, 6, 5, 5, 6, 6, 4, 6, 5, 4, 4]
// Some of the overseas traders keep the cut of their home port.
const origins = {
  '3-0': 7,
  '3-3': 7,
  '3-4': 1,
  '4-1': 1,
  '5-1': 7,
  '5-4': 7,
  '6-1': 7,
  '6-7': 7,
  '9-1': 8,
  '10-1': 1,
  '10-3': 1,
  '11-4': 1,
}
const merchants = {
  '3-1': ['jacket', 'hair'],
  '4-0': ['robe', 'scarf'],
  '4-1': ['coat', 'hair'],
  '5-m': ['cross', 'scarf'],
  '6-m': ['robe', 'scarf'],
  '7-1': ['coat', 'cap'],
  '8-1': ['coat', 'brim'],
  '10-m': ['jacket', 'cap'],
  '10-2': ['jacket', 'cap'],
  '11-m': ['jacket', 'cap'],
  '11-2': ['jacket', 'cap'],
  '11-1': ['coat', 'brim'],
  '11-7': ['coat', 'brim'],
}
function hash(key) {
  let v = 2166136261
  for (const c of key) v = Math.imul(v ^ c.charCodeAt(0), 16777619)
  return v >>> 0
}
export function appearance({ port, key, model, craft = '', country = false, kind, load }) {
  const seed = (hash(key) % 1000003) + 1
  let state = hash('cloth/' + key)
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const pick = (a) => a[Math.floor(random() * a.length)]
  const place = origins[key] ?? port
  const [colors, edges, cuts, hats] = ports[place]
  const slot = key.split('-')[1]
  const id = model ?? (slot === 'm' ? market[port] : slot === 'b' ? 3 : Number(models[port][slot]) || 4)
  const woman = id === 5
  const elder = id === 3 || random() < 0.185
  const dye = pick(colors)
  const pale = pick(['#f8e3bc', '#fff1cd', '#efd5b2', '#e6caa0'])
  let cut = pick(cuts),
    head = pick(hats)
  if (woman) {
    cut = [0, 7, 8].includes(place)
      ? 'drape'
      : [5, 6].includes(place)
        ? 'robe'
        : pick(['wrap', 'drape', 'jacket'])
    head = [5, 6].includes(place) ? 'veil' : pick(['hair', 'hair', 'knot', 'veil'])
  } else if (cut === 'drape') cut = 'wrap'
  if (country && place >= 8 && random() < 0.65) head = 'straw'
  if (merchants[key]) [cut, head] = merchants[key]
  if (id === 3) {
    cut = 'cassock'
    head = 'hair'
  }
  const edge = pick(edges)
  const dark = pick(['#272035', '#4b2524', '#173439', '#322432'])
  const skin = pick(['#874124', '#ac6039', '#6e381f', '#b46e42', '#96502b', '#ca8354', '#7a4028', '#ab5a31'])
  const hair = elder
    ? pick(['#59504b', '#746456', '#928072'])
    : pick(['#25191a', '#2c1913', '#231923', '#3e2520'])
  const work =
    load ||
    (/dhow|sail|rope|canoe|boat|pilot|net |ship|cord|ferryman/.test(craft)
      ? 'coil'
      : /water|pack|date|gard|fish|rice|palm/.test(craft)
        ? 'gourd'
        : kind === 'drugs' || /aromatic|perfume|resin|apothecary/.test(craft)
          ? 'vials'
          : /bead|pearl|gold|jewel/.test(craft)
            ? 'pearls'
            : /scribe|letter|credit|clerk|interpreter|printer|book/.test(craft)
              ? 'papers'
              : 'none')
  const pattern =
    place === 7 || place === 2
      ? 'ajrak'
      : place === 8 || place === 0
        ? 'madder'
        : place === 5 || place === 6
          ? 'pinstripe'
          : place >= 9
            ? 'ikat'
            : 'rosette'
  const shirt =
    id === 3
      ? '#332938'
      : cut === 'robe' || (cut === 'wrap' && !woman) || (cut === 'cross' && random() < 0.44)
        ? pale
        : dye
  const hem =
    id === 3
      ? 0.698
      : cut === 'coat'
        ? 0.24
        : cut === 'cross'
          ? 0.49
          : cut === 'robe'
            ? 0.705
            : woman
              ? 0.68
              : country
                ? 0.395
                : 0.56
  return {
    key,
    port,
    seed,
    id,
    skin,
    hair,
    elder,
    cut,
    head,
    hem,
    dye,
    edge,
    pale,
    dark,
    pattern,
    work,
    shirt,
    coat: shirt,
    sash: edge,
    band: pick([dye, dark, pale]),
    haircut: pick(['curls', 'sweep', 'plait']),
    scale: [
      (woman ? 0.91 : 1) * (0.93 + 0.19 * random()),
      (woman ? 0.9 : 0.94) + random() * 0.116,
      0.93 + random() * 0.16,
    ],
    kit: { coat: cut === 'coat' ? 'pilot' : cut === 'jacket' ? 'broker' : 'home', head, item: work },
  }
}
export function passerby(port, slot, country = false, voyage = 1679, bearer = false, shopping = 0) {
  const key = [port, bearer ? 'porter' : country ? 'field' : 'street', slot, voyage].join('-')
  const model =
    shopping === 1
      ? port % 2
        ? 6
        : 5
      : shopping === -1
        ? port % 2
          ? 5
          : 4
        : [5, 4, 6, 4, 5, 6, 5][(slot + port) % 7]
  const load =
    shopping === 1
      ? [7, 8, 10].includes(port)
        ? 'bolt'
        : 'basket'
      : bearer
        ? 'bale'
        : ['basket', 'none', 'coil', 'papers', 'none', 'gourd', 'basket', 'none', 'bolt'][
            (slot + port * 3) % 9
          ]
  return appearance({ key, port, country, model, load })
}

// A person who steps aboard or comes to greet us leaves their goods
// behind. Preserve the street appearance for the next time we meet.
export function unladen(look) {
  if (!['basket', 'bolt', 'bale'].includes(look.work)) return look
  return { ...look, work: 'none', kit: { ...look.kit, item: 'none' } }
}

// Compare routes that share the same stretch of street. If silhouettes
// repeat, pick another bolt and cut from the same wardrobe.
export function streetCast(plan, seed) {
  const cast = []
  for (const [slot, line] of plan.walks.entries()) {
    const [x, z, u, v, shopping] = line
    const nearby = cast.filter((_, j) => {
      const [a, b, c, d] = plan.walks[j]
      return Math.hypot((x + u - a - c) / 2, (z + v - b - d) / 2) < 21
    })
    const first = passerby(plan.i, slot, plan.country, seed, false, shopping)
    let p = first,
      best = Infinity
    for (let n = 0; n < 12; n++) {
      const alt = n ? passerby(plan.i, slot, plan.country, seed + '_' + n, false, shopping) : first
      let penalty = 0
      for (const other of nearby) {
        const sameDye = other.dye === alt.dye,
          sameCut = other.cut === alt.cut
        const sameHead = other.head === alt.head
        penalty += (sameDye ? 3 : 0) + (sameCut ? 1 : 0) + (sameHead ? 1 : 0)
        if (sameDye && sameCut) penalty += 8
        if (sameHead && other.shirt === alt.shirt) penalty += 6
      }
      if (penalty < best) {
        p = { ...alt, key: first.key }
        best = penalty
      }
      if (!penalty) break
    }
    cast.push(p)
  }
  return cast
}

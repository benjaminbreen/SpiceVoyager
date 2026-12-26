// What is in each cave: its shape, its stone, the old drawings on its walls,
// and the old thing that may lie in it. The caves themselves are the game's
// own. What is drawn in them follows real sites on the same coast, named in
// source with what was changed. Where no old wall art is known, as in the
// Laccadives, the walls are bare.
import { rng } from './world.js'
import { shapeOf, clearance, waterDepth, wallFor, floorAt } from './caveShape.js'

const { hypot, max, min } = Math

// A mark on a wall: what it is, where, how big, and anything out of the usual.
const m = (kind, x, y, size = 0.6, more = {}) => ({ kind, x, y, size, ...more })
const all = (more, list) => list.map((q) => ({ ...more, ...q }))

const list = {
  'port-0': {
    name: 'Coral-stone cave',
    shape: { run: 'sea', seed: 3, drip: 0.75 },
    look: { stone: 'coral', living: 0.9, sea: 1 },
    outside: 'sea',
    relic: 'beads',
    walls: [
      {
        room: 'hall',
        wide: 4,
        high: 2.1,
        label: 'Look at the drawings in ash',
        name: 'Hunters and spotted deer',
        about:
          'Someone has drawn these with a fingertip and pale ash: a man with a bow, a spotted deer, leopards, an elephant, and rows of dots. The Vedda people of the forest make drawings like them.',
        source: {
          text: 'After the drawings at Tantirimale and Pihilegoda. Nobody has dated them. Vedda women were still making such drawings around 1900.',
          url: 'https://bradshawfoundation.com/sri_lanka/rock_paintings_engraving_sites/index.php',
        },
        marks: all({ ink: 'ash', way: 'line', pen: 1.35 }, [
          m('hunter', 0.62, 0.55, 0.72),
          m('deer', 1.42, 0.62, 0.66, { spots: 'ash' }),
          m('leopard', 2.42, 1.12, 0.62, { spots: 'soot', way: 'fill' }),
          m('leopard', 3.24, 0.72, 0.5, { spots: 'soot', way: 'fill', flip: true }),
          m('elephant', 2.42, 0.3, 0.66),
          m('people', 3.36, 0.24, 0.36),
          m('dotRow', 0.86, 1.52, 0.62),
          m('dotRow', 3.2, 1.4, 0.44),
        ]),
      },
    ],
  },
  'port-1': {
    name: 'Red-stone cave',
    shape: { run: 'gallery', seed: 8, drip: 0.35, flip: true, sky: true },
    look: { stone: 'laterite', living: 0, glow: 0.35, after: '#6fe0b0' },
    outside: 'hill',
    relic: 'aureus',
    walls: [
      {
        room: 'hall',
        wide: 4.2,
        high: 2.1,
        label: 'Look at the carvings',
        name: 'Bulls and a maze',
        about:
          'Humped bulls are cut into the red stone, all facing one way. Beside them are a dancer, a peacock, two feet, and a maze coiled as tight as a sleeping snake.',
        source: {
          text: 'After the carvings at Usgalimal, which lie flat in a river bed inland from Goa and were under mud until 1993. Their age is disputed.',
          url: 'https://livehistoryindia.com/story/eras/ancient-rock-doodling-goas-petroglyphs',
        },
        cut: 1.5,
        marks: all({ way: 'peck', ink: 'cut' }, [
          m('labyrinth', 0.82, 0.62, 0.96),
          m('bull', 1.86, 1.12, 0.66),
          m('bull', 2.62, 0.92, 0.6),
          m('bull', 1.9, 0.34, 0.56),
          m('dancer', 3.4, 0.72, 0.72),
          m('peacock', 2.86, 0.28, 0.46),
          m('foot', 3.58, 0.2, 0.34),
          m('foot', 3.82, 0.2, 0.34, { flip: true }),
        ]),
      },
    ],
  },
  'port-2': {
    name: 'Sandstone cave',
    shape: { run: 'gallery', seed: 5, drip: 0.4 },
    look: { stone: 'sandstone', living: 0, glow: 0.45, after: '#8fd8ff' },
    outside: 'hill',
    relic: 'unicorn',
    walls: [
      {
        room: 'hall',
        wide: 4,
        high: 2,
        label: 'Look at the carvings',
        name: 'Ibex and a bull',
        about:
          'Ibex with horns that reach back over their tails, a square-bodied bull, six women hand in hand, and the prints of a big cat walking in a line.',
        source: {
          text: 'After carvings in the Seeta and Makhi valleys and at Lahut Tar in the hills of Sindh. Their age is disputed.',
          url: 'https://thefridaytimes.com/01-May-2020/ancient-rock-art-of-the-seeta-valley',
        },
        cut: 0.9,
        marks: all({ way: 'peck', ink: 'cut' }, [
          m('ibex', 0.66, 1.0, 0.56),
          m('ibex', 1.36, 1.16, 0.46),
          m('ibex', 0.72, 0.3, 0.42),
          m('bull', 2.3, 0.94, 0.72),
          m('sixwomen', 2.62, 0.26, 0.46),
          ...[0, 1, 2, 3, 4].map((k) => m('paw', 3.2 + k * 0.12, 0.72 + k * 0.23, 0.17, { turn: -0.4 })),
        ]),
      },
      {
        room: 'deep',
        wide: 2.6,
        high: 1.7,
        label: 'Look at the red signs',
        name: 'Red tridents',
        about: 'Three-pronged signs in red and black paint, some with two dots between the prongs.',
        source: {
          text: 'After the painted shelter at Lahaut, in the same hills.',
          url: 'https://www.dawn.com/news/1200288/cave-painting-demons-and-depictions',
        },
        marks: [
          m('trident', 0.5, 0.52, 0.52),
          m('trident', 1.0, 0.72, 0.5, { ink: 'soot' }),
          m('trident', 1.5, 0.5, 0.56),
          m('trident', 2.04, 0.66, 0.46),
          m('dotRow', 1.2, 0.22, 0.4),
        ],
      },
    ],
  },
  'port-3': {
    name: 'Cave under the granite',
    shape: { run: 'sea', seed: 12, drip: 0.3, flip: true },
    look: { stone: 'granite', living: 0.8, sea: 1, glow: 0.3 },
    outside: 'sea',
    relic: 'bluebeads',
    walls: [
      {
        room: 'hall',
        wide: 3.6,
        high: 1.9,
        label: 'Look at the red marks',
        name: 'Rings and dots',
        about:
          'Red marks put on with a fingertip: long rows of dots, arcs, and rings with three lines leaving them like fingers.',
        source: {
          text: 'After a painted rock on Nkopola hill in northern Mozambique. The rest of the wall follows the older red paintings of the same region.',
          url: 'https://dancingwiththewildbeast.blogspot.com/2010/07/niassa-rock-art.html',
        },
        marks: [
          m('fingers', 0.72, 0.92, 0.56),
          m('fingers', 1.7, 0.7, 0.7),
          m('fingers', 2.8, 1.02, 0.52, { flip: true }),
          m('dotRow', 0.92, 0.54, 0.66),
          m('dotRow', 2.5, 0.34, 0.74),
          m('dotArc', 1.7, 1.28, 0.7),
          m('dotArc', 2.86, 0.62, 0.42),
          m('rings', 0.66, 0.14, 0.42, { ink: 'dark' }),
        ],
      },
    ],
  },
  'port-4': {
    name: 'Coral cave on the creek',
    shape: { run: 'sea', seed: 7, drip: 0.6 },
    look: { stone: 'coral', living: 1, sea: 1 },
    outside: 'sea',
    relic: 'kilwa',
    walls: [
      {
        room: 'entry',
        wide: 3.6,
        high: 2,
        label: 'Look at the ships',
        name: 'Ships cut by sailors',
        about:
          'Crews waiting for the wind have cut their ships into the wall. The bows curve like a swan’s neck, and the sails are square and made of matting.',
        source: {
          text: 'After ships cut into the plaster of houses and mosques at Kilwa, Songo Mnara and Gedi. Those are in towns. Ships cut in a cave here are the game’s own.',
          url: 'https://www.ancientportsantiques.com/wp-content/uploads/Documents/PLACES/IndOc-Gulf/Kilwa-Pollard2016.pdf',
        },
        cut: 0.8,
        marks: all({ way: 'peck', ink: 'cut', pen: 0.8 }, [
          m('mtepe', 0.98, 0.58, 1.02),
          m('mtepe', 2.36, 0.9, 0.7, { flip: true }),
          m('mtepe', 2.94, 0.24, 0.52),
        ]),
      },
    ],
  },
  'port-5': {
    name: 'Mountain cave',
    shape: { run: 'gallery', seed: 14, drip: 0.45, flip: true },
    look: { stone: 'sandstone', living: 0, glow: 0.45, after: '#a6b8ff' },
    outside: 'hill',
    relic: 'burner',
    walls: [
      {
        room: 'hall',
        wide: 4.3,
        high: 2.2,
        label: 'Look at the wild ox',
        name: 'A wild ox and a caravan',
        about:
          'A wild ox as tall as a man, with horns curving forward. Ibex and dogs run under it. Much later someone added camels, and above them a line of old letters that nobody in Mocha can read.',
        source: {
          text: 'After rock carvings of the Yemen highlands. The oxen may be eight thousand years old and the camels less than four. The letters copy the shapes of the old script and spell nothing.',
          url: 'https://books.openedition.org/cefas/1599',
        },
        cut: 1.1,
        marks: all({ way: 'peck', ink: 'cut' }, [
          m('aurochs', 1.28, 0.58, 1.3),
          m('ibex', 2.5, 0.96, 0.5),
          m('dog', 2.94, 0.96, 0.3, { flip: true }),
          m('dog', 3.2, 1.06, 0.26, { flip: true }),
          m('camel', 2.62, 0.24, 0.52),
          m('camel', 3.2, 0.24, 0.52),
          m('camel', 3.76, 0.26, 0.5),
          {
            script: 'musnad',
            words: ['w', 'd', 'b', 'h', 'l', 'm', 'r', 'y', 'th'],
            x: 3.0,
            y: 1.62,
            size: 0.17,
            cut: 1,
            pen: 0.2,
            ink: 'cut',
          },
        ]),
      },
      {
        room: 'deep',
        wide: 2.6,
        high: 1.7,
        label: 'Look at the hands',
        name: 'Hands and cattle',
        about:
          'Hands held to the rock while red paint was blown over them, and small red cattle with horns like a lyre.',
        source: {
          text: 'After painted shelters of the same highlands.',
          url: 'https://books.openedition.org/cefas/1639',
        },
        marks: [
          m('hand', 0.5, 0.86, 0.3),
          m('hand', 1.0, 0.98, 0.29, { turn: 0.2, flip: true }),
          m('hand', 0.8, 0.3, 0.28, { turn: -0.2 }),
          m('zebu', 1.72, 0.86, 0.42),
          m('zebu', 2.16, 0.52, 0.34, { ink: 'dark' }),
          m('zebu', 1.62, 0.36, 0.32),
        ],
      },
    ],
  },
  'port-6': {
    name: 'Limestone cave',
    shape: { run: 'gallery', seed: 1, drip: 0.95 },
    look: { stone: 'limestone', living: 0.35 },
    outside: 'hill',
    relic: 'softstone',
    walls: [
      {
        room: 'hall',
        wide: 4,
        high: 2.1,
        label: 'Look at the carvings',
        name: 'A turtle and a tall ship',
        about:
          'Turtles, ibex with dogs after them, a sun with long rays, and two people holding hands. Newer and paler than the rest are a camel rider and a ship.',
        source: {
          text: 'After carvings in the northern mountains of Oman, made over some seven thousand years.',
          url: 'https://www.ccsp.it/wp-content/uploads/2024/02/VCS2015_Fossati.pdf',
        },
        cut: 0.9,
        marks: all({ way: 'peck', ink: 'cut' }, [
          m('turtle', 0.62, 1.08, 0.64, { turn: 0.5 }),
          m('turtle', 0.7, 0.34, 0.44, { turn: -0.3 }),
          m('ibex', 1.42, 0.98, 0.52, { hatch: 0.05 }),
          m('dog', 1.98, 1.0, 0.26, { flip: true }),
          m('sun', 2.52, 1.08, 0.68),
          m('people', 2.52, 0.62, 0.36),
          m('camel', 1.5, 0.3, 0.48),
          m('hoqship', 3.3, 0.5, 0.8),
        ]),
      },
    ],
  },
  'port-7': {
    name: 'Dark-stone cave',
    shape: { run: 'sink', seed: 4, drip: 0.35 },
    look: { stone: 'basalt', living: 0.2, glow: 0.4, after: '#7fd0ff' },
    outside: 'hill',
    relic: 'gulfseal',
    walls: [
      {
        room: 'side',
        wide: 3.8,
        high: 2.1,
        label: 'Look at the paintings',
        name: 'Stupas and horsemen',
        about:
          'Domes on square terraces, outlined in red and filled with white, each under an umbrella with flags. Below them ride men with swords, and deer run ahead.',
        source: {
          text: 'After painted shelters at Gambhirpur, dated by their writing to the 4th or 5th century, and at Sebalpani and Tarsang, all in Gujarat.',
          url: 'https://jainqq.org/booktext/Gambhirpur_Rock_Paintings/250100',
        },
        marks: [
          ...[0.62, 1.44, 2.26].map((x, k) =>
            m('stupa', x, 0.92 + (k % 2) * 0.08, 0.66, { way: 'fill', ink: 'ash', weight: 0.8 }),
          ),
          ...[0.62, 1.44, 2.26].map((x, k) => m('stupa', x, 0.92 + (k % 2) * 0.08, 0.66, { way: 'line' })),
          m('rider', 0.8, 0.22, 0.46, { ink: 'ash' }),
          m('rider', 1.5, 0.24, 0.46, { ink: 'ash' }),
          m('deer', 2.3, 0.26, 0.42, { way: 'line' }),
          m('deer', 2.9, 0.34, 0.4, { way: 'line' }),
          { script: 'brahmi', words: ['sa', 'ya', 'da', 'ma', 'na'], x: 2.86, y: 1.4, size: 0.12, pen: 0.17 },
        ],
      },
    ],
  },
  'port-8': {
    name: 'Granite cave',
    shape: { run: 'sink', seed: 9, drip: 0.3, flip: true },
    look: { stone: 'granite', living: 0.6, sea: 1, glow: 0.35 },
    outside: 'hill',
    relic: 'gem',
    walls: [
      {
        room: 'side',
        wide: 4,
        high: 2.1,
        label: 'Look at the red figures',
        name: 'Men with beaks',
        about:
          'Three red figures with beaks like birds. One rides a horse, one holds its bridle, and one spreads his arms. Four people cross water in a boat, under a sun with seventeen rays.',
        source: {
          text: 'After the painted rock at Kilvalai, south-west of Madras, thought to be about three thousand years old.',
          url: 'https://en.wikipedia.org/wiki/Kilvalai',
        },
        marks: [
          m('rider', 1.34, 0.82, 0.78),
          m('beaked', 2.16, 0.84, 0.72, { flip: true }),
          m('beaked', 0.56, 0.86, 0.72),
          m('ferry', 2.94, 0.3, 0.66),
          m('sun', 3.34, 1.28, 0.6),
          m('zigzag', 0.7, 0.34, 0.44),
          m('grid', 1.4, 0.24, 0.34),
        ],
      },
    ],
  },
  'port-9': {
    name: 'Cave above the beach',
    shape: { run: 'sea', seed: 21, drip: 0.95, flip: true },
    look: { stone: 'limestone', living: 1, sea: 1 },
    outside: 'sea',
    relic: 'pasai',
    walls: [
      {
        room: 'hall',
        wide: 3.4,
        high: 1.8,
        label: 'Look at the charcoal people',
        name: 'Little people in charcoal',
        about:
          'Dozens of people, none longer than a hand, drawn with a burnt stick. Their bodies are triangles and ovals. Some wear sashes and carry swords.',
        source: {
          text: 'After the drawings at Bukit Bulan in Jambi, Sumatra. They may be only a few hundred years old.',
          url: 'https://walennae.unhas.ac.id/index.php/walennae/article/download/525/569/1986',
        },
        marks: Array.from({ length: 26 }, (_, k) => {
          const r = rng(k * 77 + 5)
          r()
          return m(
            ['swordsman', 'swordsman', 'people', 'bather', 'hunter'][Math.floor(r() * 5)],
            0.36 + ((k * 0.43) % 2.7),
            0.28 + Math.floor((k * 0.43) / 2.7) * 0.27 + r() * 0.1,
            0.2 + r() * 0.11,
            { ink: r() < 0.16 ? 'ash' : 'soot', flip: r() < 0.5, pen: 1.2, way: r() < 0.4 ? 'line' : 'fill' },
          )
        }),
      },
    ],
  },
  'port-10': {
    name: 'Limestone hill cave',
    shape: { run: 'sink', seed: 16, drip: 1 },
    look: { stone: 'limestone', living: 0.5 },
    outside: 'hill',
    relic: 'bell',
    walls: [
      {
        room: 'side',
        wide: 4.2,
        high: 2.2,
        label: 'Look at the paintings',
        name: 'Beasts painted in red',
        about:
          'A deer with its ribs showing, a turtle, a long sea-beast with small fins, and people with round bellies and raised arms, in red, orange and purple laid one over another.',
        source: {
          text: 'After Gua Tambun in Perak, where some 640 figures cover a limestone cliff. They have no certain date.',
          url: 'https://journals.lib.washington.edu/index.php/BIPPA/article/view/9967/11883',
        },
        marks: [
          m('deer', 1.0, 0.34, 1.02, { ink: 'orange', weight: 0.62 }),
          m('xray', 2.3, 0.92, 0.92, { way: 'line', pen: 1.1 }),
          m('bulan', 1.02, 1.42, 0.94, { ink: 'purple' }),
          m('turtle', 3.36, 1.28, 0.52, { ink: 'orange', turn: 0.4 }),
          m('bather', 3.0, 0.36, 0.6),
          m('bather', 3.56, 0.44, 0.52, { ink: 'purple' }),
          m('zigzag', 2.24, 0.3, 0.5, { ink: 'orange' }),
          m('dotRow', 2.0, 1.86, 0.46),
        ],
      },
    ],
  },
  'port-11': {
    name: 'Cave behind the falls',
    shape: { run: 'gallery', seed: 23, drip: 0.6, flip: true },
    look: { stone: 'basalt', living: 0.7, sea: 1, glow: 0.6 },
    outside: 'hill',
    relic: 'adze',
    walls: [
      {
        room: 'hall',
        wide: 3.8,
        high: 2,
        label: 'Look at the footprints',
        name: 'A king’s footprints',
        about:
          'Two bare feet cut into the rock side by side, with curling letters beside them like shells. Below are the round prints of an elephant.',
        source: {
          text: 'After two river boulders of the 5th century near Bogor. Their writing says the feet are King Purnawarman’s, and the prints his elephant’s. The game has moved them into a cave.',
          url: 'https://en.wikipedia.org/wiki/Ciaruteun_inscription',
        },
        cut: 1.4,
        marks: all({ way: 'peck', ink: 'cut' }, [
          m('foot', 1.0, 0.86, 0.72),
          m('foot', 1.52, 0.86, 0.72, { flip: true }),
          m('shell', 2.5, 0.98, 0.76),
          m('shell', 3.2, 1.06, 0.5, { flip: true }),
          m('elefoot', 1.2, 0.22, 0.52),
          m('elefoot', 1.9, 0.22, 0.52),
        ]),
      },
    ],
  },
  'isl-0': {
    name: 'Cave in the reef',
    shape: { run: 'sea', seed: 18, drip: 0.7, flip: true },
    look: { stone: 'coral', living: 1, sea: 1, after: '#5cf0e0' },
    outside: 'sea',
    relic: 'hadrian',
    walls: [],
  },
  'isl-1': {
    name: 'Hoq cave',
    shape: { run: 'gallery', seed: 11, drip: 1 },
    look: { stone: 'limestone', living: 0.3 },
    outside: 'sea',
    relic: 'tablet',
    walls: [
      {
        room: 'deep',
        wide: 3.8,
        high: 2,
        label: 'Look at the sailors’ writing',
        name: 'Names left by sailors',
        about:
          'Men came this far in with torches and wrote on the walls in charcoal and mud. There is a ship with two steering oars, a domed shrine, and many lines in a script like those on the oldest stones of India.',
        source: {
          text: 'After Hoq cave on Socotra, where more than two hundred texts were left between the 1st and 6th centuries. The longer line here copies one that begins with the word for a sea captain.',
          url: 'https://www.ancientportsantiques.com/wp-content/uploads/Documents/PLACES/IndOc-Gulf/SocotraHoq-Evers2015.pdf',
        },
        marks: [
          m('hoqship', 0.94, 0.72, 1.0, { ink: 'soot' }),
          m('stupa', 3.14, 0.3, 0.66, { ink: 'mud', way: 'line' }),
          m('tridentSign', 2.5, 0.34, 0.5, { ink: 'soot' }),
          {
            script: 'brahmi',
            words: ['na:aa', 'va:i', 'ka', 'ha:u', 'ma:i', 'ya', 'ka', 'pa:u'],
            x: 1.72,
            y: 1.42,
            size: 0.17,
            ink: 'soot',
          },
          { script: 'brahmi', words: ['sa:m', 'gha'], x: 2.0, y: 1.08, size: 0.16, ink: 'mud' },
          {
            script: 'brahmi',
            words: ['da', 'ra', 'ma', 'ga', 'ta'],
            x: 0.44,
            y: 0.32,
            size: 0.13,
            ink: 'soot',
          },
        ],
      },
    ],
  },
  'isl-2': {
    name: 'Wreckers’ cave',
    shape: { run: 'sea', seed: 26, drip: 0.5 },
    look: { stone: 'coral', living: 1, sea: 1, after: '#7ad8ff' },
    outside: 'sea',
    relic: 'rouletted',
    walls: [],
  },
  'isl-3': {
    name: 'Cave of cold springs',
    shape: { run: 'sink', seed: 13, drip: 1, flip: true },
    look: { stone: 'limestone', living: 0.6 },
    outside: 'sea',
    relic: 'changsha',
    walls: [
      {
        room: 'side',
        wide: 3.4,
        high: 1.8,
        label: 'Look at the patterns',
        name: 'Lines and patterns',
        about:
          'Bands of short strokes, nets and waves, faded almost to the colour of the rock. There is not one person or animal among them.',
        source: {
          text: 'After Gua Harimau in south Sumatra, whose drawings are all geometric. The exact patterns and the colour here are guesses.',
          url: 'https://en.wikipedia.org/wiki/Harimau_Cave',
        },
        marks: all({ ink: 'dark', weight: 0.8 }, [
          m('grid', 0.66, 0.9, 0.5),
          m('waves', 1.5, 0.92, 0.72),
          m('comb', 2.3, 0.88, 0.5),
          m('zigzag', 2.8, 0.42, 0.6),
          m('ladder', 0.6, 0.18, 0.44, { turn: -0.4 }),
          m('comb', 1.5, 0.3, 0.44),
        ]),
      },
    ],
  },
  'isl-4': {
    name: 'Cave of the drift',
    shape: { run: 'sea', seed: 29, drip: 0.6, flip: true },
    look: { stone: 'coral', living: 1, sea: 1 },
    outside: 'sea',
    relic: 'mtambwe',
    walls: [
      {
        room: 'entry',
        wide: 2.8,
        high: 1.8,
        label: 'Look at the ship',
        name: 'A ship cut in the wall',
        about:
          'Someone stranded here has cut a sewn boat into the wall, with every line of its matting sail.',
        source: {
          text: 'After ships cut in plaster on the Swahili coast.',
          url: 'https://www.mdpi.com/2571-9408/6/12/386/html',
        },
        cut: 0.8,
        marks: [m('mtepe', 1.4, 0.36, 1.06, { way: 'peck', ink: 'cut', pen: 0.8 })],
      },
    ],
  },
}
export const caveKeys = Object.keys(list)
export const caveName = (key) => list[key].name
export const caveLies = (key) => (list[key].outside === 'sea' ? 'By the shore' : 'In the hills')
// For the notes on sources.
export const caveNotes = () =>
  caveKeys.flatMap((key) => list[key].walls.map((q) => ({ cave: key, name: q.name, ...q.source })))

// Good ground in a room: the driest and widest place for which none are near.
function placeIn(c, room, { near = null, wall = null, keep = [], apart = 3 } = {}) {
  const r = c.room[room]
  let best = null
  for (let x = r.x - r.r; x <= r.x + r.r; x += 0.5)
    for (let z = r.z - r.r; z <= r.z + r.r; z += 0.5) {
      const free = clearance(c, x, z)
      if (free < 0.9 || keep.some((q) => hypot(q.x - x, q.z - z) < (q.r ?? apart))) continue
      let score = -9 * max(0, waterDepth(c, x, z) - 0.02) - 0.02 * hypot(x - r.x, z - r.z)
      score += wall === null ? min(free, 6) : -Math.abs(free - wall)
      if (near) score -= 0.3 * hypot(near.x - x, near.z - z)
      if (!best || score > best.score) best = { x, z, score }
    }
  return { x: best.x, z: best.z }
}

const made = new Map()
// Everything about one cave, worked out once: the ways about it and where the
// people, the goods and the pictures are.
export function caveOf(w) {
  const key = w.key in list ? w.key : 'port-0'
  if (made.has(key)) return made.get(key)
  const q = list[key],
    c = shapeOf(q.shape)
  const walls = []
  q.walls.forEach((p, n) => {
    const at = wallFor(c, p.room, { y: p.high / 2 + 0.62, wide: p.wide, avoid: walls })
    if (!at) return
    walls.push({
      ...p,
      ...at,
      id: n,
      // What the card and the camera need.
      X: at.x,
      Z: at.z,
      w: p.wide,
      d: 0.4,
      top: p.high,
      // White ash and pale cuts need a dark ground.
      dark: !!p.cut || p.marks.filter((m) => m.ink === 'ash').length > p.marks.length / 2,
      key: key + '-wall-' + n,
      goal: key + '-wall-' + n,
      point: at.stand,
    })
  })
  const stands = walls.map((p) => ({ ...p.stand, r: 4.2 }))
  const at = { exit: { x: 0, z: 7.6 } }
  at.guard = placeIn(c, 'hall', { keep: stands.map((p) => ({ ...p, r: 5.5 })) })
  at.cache = placeIn(c, 'side', { wall: 1.5, keep: stands })
  at.stash = placeIn(c, 'deep', { wall: 2.2, near: c.room.deep, keep: [...stands, { ...at.guard, r: 7 }] })
  // Beside the pictures where there are some, and otherwise far in.
  const art = walls.at(-1)
  at.find = placeIn(c, art?.room ?? 'deep', {
    wall: 1.25,
    near: art?.stand,
    keep: [
      { ...at.stash, r: 4.5 },
      { ...at.cache, r: 4 },
      ...walls.map((p) => ({ ...p.stand, r: 3.1 })),
      ...(art?.room === 'hall' ? [{ ...at.guard, r: 4 }] : []),
    ],
  })
  // Where someone beaten comes round: on the way back to the daylight.
  const a = c.room.entry,
    dx = a.x - at.guard.x,
    dz = a.z - at.guard.z,
    l = hypot(dx, dz)
  at.retreat = { x: a.x, z: a.z }
  for (let d = 7; d < l; d += 0.5) {
    const x = at.guard.x + (dx / l) * d,
      z = at.guard.z + (dz / l) * d
    if (clearance(c, x, z) < 1.2 || waterDepth(c, x, z) > 0.1) continue
    at.retreat = { x, z }
    break
  }
  const cave = {
    key,
    name: q.name,
    outside: q.outside,
    look: { ...q.look, drip: q.shape.drip },
    relic: q.relic,
    shape: c,
    walls,
    at,
    // What stands on the floor and cannot be walked through.
    stands: [
      { ...at.stash, r: 1.25 },
      { ...at.cache, r: 0.8 },
    ],
    height: (x, z) => floorAt(c, x, z),
  }
  made.set(key, cave)
  return cave
}
// Six caves of the seventeen hold something very old, and which six depends on
// the voyage. The rest have only what smugglers left.
const HELD = 6
export function relicFor(s, key) {
  const r = rng(((s.seed ?? 1) ^ 0x5eed1e5) >>> 0)
  for (let k = 0; k < 5; k++) r()
  const order = caveKeys.map((k) => [r(), k]).sort((a, b) => a[0] - b[0])
  return order.slice(0, HELD).some(([, k]) => k === key) ? list[key].relic : null
}

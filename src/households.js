import { household } from './neighbours.js'
// Names and conversations are fictional. Each clipping belongs to a physical room.
export const households = [
  [
    [
      'The diving family',
      'Mari',
      'The line ran slack and I thought I’d lost my brother. Then up came the basket with a crab hanging on to the rim. He still swears he meant to catch it.',
      'A diver’s stone',
      'A stone could carry a diver down quickly. The rope connected a worker on the bottom to the crew who hauled the load back up.',
    ],
    [
      'House of the pilot',
      'Arul',
      'See that dark line out past the boats? That’s a bank. You can sail over it in the rains. Try that now and you’ll spend the night pushing.',
      'A patch of dark water',
      'The pearl grounds lay on scattered beds in the Gulf of Mannar. Finding a productive bed took local knowledge.',
    ],
    [
      'Net mender’s house',
      'Ravi',
      'My daughter can mend a net faster than I can find a hole. She wants my place in the boat next season.',
      'A knot of coir',
      'Coconut husk fibre went into rope. A coast full of boats also needed people who could make, inspect and mend lines.',
    ],
    [
      'The shell court',
      'Meena',
      'There’s money in that empty shell too. My cousin wants a whole sack of them for inlay.',
      'Mother of pearl',
      'The lustrous inner shell of a pearl oyster was itself a valuable material, cut into pieces for decorative work.',
    ],
    [
      'House of the bookkeeper',
      'Sofia',
      'The Company clerk has room for boats and baskets in his book. Ask him where he writes the names of the men who dive.',
      'A folded tally',
      'The Dutch East India Company sought control of the Gulf fisheries. Its records of boats and revenue give only a partial view of coastal labour.',
    ],
    [
      'Boatman’s house',
      'Selvan',
      'Last season we waited weeks. One look at the oysters and the men sent us home. This time I’ve brought work for the idle days.',
      'An empty season',
      'The fishery was seasonal. A profitable harvest depended on the age and abundance of oysters.',
    ],
  ],
  [
    [
      'The goldsmith’s house',
      'Isabel',
      'Look through the lid at the light. One slip of the file and the whole vine breaks. Help me line up the pierced bands.',
      'A pierced case',
      'Some surviving cases for Goa stones are elaborate works of filigree or pierced metal. The container could be a treasure in its own right.',
    ],
    [
      'College dispensary',
      'Tomás',
      'The stone in the case came from a workshop. The one in the drawer came from an animal. I’d rather you knew before we settled a price.',
      'Two kinds of stone',
      'In late seventeenth-century Goa, Jesuits made compound stones to imitate natural bezoars. Buyers attributed protective powers to both.',
    ],
    [
      'House of the printer',
      'Luzia',
      'The binder sent these pages back out of order. Listen to the two doctors talking and you can tell which leaf follows which.',
      'A page from 1563',
      'Garcia da Orta’s book on drugs was printed in Goa in 1563. It sets out much of its argument through conversations with a visitor named Ruano.',
    ],
    [
      'The river warehouse',
      'Manuel',
      'When I was a boy I could tell the sound of a chest of silver from a chest of glass. This one has been packed much too well.',
      'A cargo of belief',
      'Goa stones circulated far from their workshops. Elaborate cases and their contents entered European collections.',
    ],
    [
      'House of the letter writer',
      'Filipa',
      'Bento won’t let me break his sister’s seal. He will let me practise reading the address. I can spell Bahia with my eyes shut.',
      'A packet of bark',
      'Cinchona is Andean. The name Jesuit’s bark reflects one network through which knowledge and specimens circulated. This particular shipment is imagined.',
    ],
  ],
  [
    [
      'The dyer’s courtyard',
      'Yusuf',
      'The river took my drying line this morning. Now somewhere downstream a fisherman has a very fine set of curtains.',
      'A strip of blue',
      'Cotton goods and indigo drew overseas merchants to Sindh. Thatta was a major centre of the textile trade.',
    ],
    [
      'House of the block cutter',
      'Rehmat',
      'Each edge of the block must meet the last impression. My mother could spot a crooked join from the doorway.',
      'A repeat in red',
      'A hand-carved printing block can repeat across a single length of cloth. The pattern game simplifies the many stages of work on a dyed textile.',
    ],
    [
      'The boat broker’s house',
      'Amina',
      'Your sea boat stays here. My nephew can get the bales up to Thatta in a smaller craft. You may trust him with the cloth. Count the change yourself.',
      'From ship to riverboat',
      'At Lahari Bandar, merchandise could pass from ocean-going ships to small boats or pack animals for the onward journey to Thatta.',
    ],
  ],
]
export const occupations = ['Pearl diver', 'Case maker', 'Cloth printer']
export const crafts = ['Dive the oyster bank', 'Fit the pierced case', 'Print the cotton']
export const lots = ['pearl sample', 'cased Goa stone', 'bolt of printed cotton']
export const resident = (s) => {
  if (s.port < 3) return households[s.port][s.room.id]
  const a = household(s)
  return [a.place, a.name, a.line, a.object, a.detail]
}
export const address = (p, i) => p + '-' + i
export const desk = { x: -2.65, z: -1.7 },
  shelf = { x: 3.25, z: -1.75 },
  threshold = { x: 0, z: 3.45 }
export function indoors(r) {
  if (Math.hypot(r.x - desk.x, r.z - desk.z) < 2.15) return 'host'
  if (Math.hypot(r.x - shelf.x, r.z - shelf.z) < 1.87) return 'shelf'
  if (Math.hypot(r.x, r.z - threshold.z) < 1.37) return 'exit'
}
export function freeSpace(x, z, side) {
  if (Math.abs(x) > 4.45 || z < -3.12 || z > 3.72) return false
  if (z < -0.98 && (x < -1.17 || x > 2.25)) return false
  if (z < -2.61 && Math.abs(x) < 2.6) return false
  if (x * side > 2.82 && z > 0.48) return false

  return true
}

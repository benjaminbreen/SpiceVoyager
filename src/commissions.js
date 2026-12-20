// Fictional commissions. The quoted terms belong to these contracts,
// not to a uniform schedule of historical duties, weights or wages.
import { rng } from './world.js'

export const portsOfCall = [
  {
    name: 'The Pearl Banks',
    place: 'Mannar',
    client: 'Selvan',
    first: 'tide',
    brief:
      'A squall overturned a supply boat before the divers could inspect the oyster beds. Recover its parcels, check the pepper bought on credit and chart a safe return.',
    receipt:
      'Selvan lays out the parcels in the sand. The crew can go out to sample the banks in the morning. A shell merchant offers you a load of chanks for the crossing.',
    records: ['The boat register', 'The divers’ accounts', 'The sample ledger'],
    stores: ['The shell heaps', 'The rope shed', 'The net loft'],
    pumps: ['The water carrier', 'The palm shelter'],
    runner: [
      'The outgoing boats',
      'The divers need the revised boat list before the crews push off.',
      'Collect the boat list',
      'Deliver the list',
      'The last man aboard reads the names aloud. The crew makes room for a diver who had been left off.',
    ],
    errands: [
      [
        'Mari',
        'a pair of copper earrings',
        'I put them in the lining of our sail when we went over. My sister lent them to me.',
        'The sailmaker’s initials are in the hem. His bill still lists the sail as lost.',
        'Have the sailmaker correct his bill',
        'Mari takes out the earrings and folds the sail. The sailmaker has struck the charge off her account.',
      ],
      [
        'Selvan',
        'a lead sounding weight',
        'My father put a notch in it for each boat he worked on.',
        'There is tallow in the hollow, with grains of black sand caught in it. A pilot might know the ground.',
        'Show the sand to the pilot',
        'The pilot rubs the sand on his palm. He knows the patch and agrees to take the crew there at first light.',
      ],
      [
        'Antony',
        'a diver’s pay tally',
        'A wave scattered our belongings. Without that tally my brother loses a week’s pay.',
        'A second family has put the same mark on its basket. The clerk keeps an older roll of names.',
        'Check the old roll',
        'The clerk finds two brothers listed under one name. Both families collect their share.',
      ],
    ],
  },
  {
    name: 'The Customs Yard',
    place: 'Goa',
    client: 'Leonor',
    first: 'echo',
    brief:
      'Rain came through the warehouse roof. Leonor needs a sound lot of pepper, the packets lost over the quay and a pilot’s course down the Mandovi.',
    receipt:
      'Leonor puts the sample beside the shipping papers. The buyer accepts the lot, and the broker sets aside a sack of black pepper for your ship.',
    records: ['The duty ledger', 'The notary’s table', 'The weigh house'],
    stores: ['The pepper store', 'The cordage yard', 'The packing shed'],
    pumps: ['The well court', 'The water jars'],
    runner: [
      'Before the ferry sails',
      'Take a corrected bill of lading across the yard before the last ferry leaves.',
      'Collect the bill',
      'Hand over the bill',
      'The ferryman folds the bill inside his cap. The broker on the far bank will have it tonight.',
    ],
    errands: [
      [
        'Isabel',
        'a packet of letters',
        'Three voyages’ worth of mail came ashore in a single sack. Look for the little red hand.',
        'A line on the wrapper asks that a copy be made for a widow whose husband signed the bill.',
        'Ask the notary for a copy',
        'Isabel sends the second copy upriver. The widow now has her own proof of the debt.',
      ],
      [
        'Bento',
        'a pilot’s notebook',
        'Look for an oilskin cover held shut with a lace from a shoe.',
        'Two hands have marked different depths beside the same spit of sand. A tide note might explain it.',
        'Compare the pilot’s tide notes',
        'One sounding was taken on the flood, the other at low water. Bento keeps both on the chart.',
      ],
      [
        'Leonor',
        'the keys to a chest of samples',
        'The porters set my basket down to help a boy out of the river.',
        'One key has been put back on a new string. The clerk keeps a list of every chest opened on the quay.',
        'Look up the chest number',
        'The clerk shows the entry for a routine weighing. Leonor pays the porters and sends a meal to the boy.',
      ],
    ],
  },
  {
    name: 'The Indus Landing',
    place: 'Lahari Bandar',
    client: 'Zainab',
    first: 'prism',
    brief:
      'Zainab’s ship must transfer its cargo to river boats for Thatta. Find a channel, check the pepper and recover the parcels that slipped between the hulls.',
    receipt:
      'The river boats leave in single file. Zainab shows you a strip of blue and white cloth. A matching bale from Thatta waits at the market.',
    records: ['The boatmen’s roll', 'The river pilot', 'The freight office'],
    stores: ['The dye shed', 'The cotton stacks', 'The landing steps'],
    pumps: ['The boatmen’s well', 'The water boat'],
    runner: [
      'A change of tide',
      'The river pilot has changed the loading order. Carry it to the boatmen before the channel shoals.',
      'Take the new order',
      'Reach the first boat',
      'The lightest boat goes first. Its pilot calls the depth back to the loaded hulls.',
    ],
    errands: [
      [
        'Zainab',
        'a printing block',
        'It is the last piece of my grandmother’s border pattern. Look for a chip in one corner.',
        'A second family has claimed the block. A cloth sample in the records will settle the question.',
        'Compare the cloth border',
        'The missing corner left a white crescent on the sample. It fits. Zainab wraps the block in cotton.',
      ],
      [
        'Rafiq',
        'a spool of red silk',
        'The spindle is hollow. Bring it back without breaking the wax.',
        'A note tied to the spool asks for the boat number to be entered in a second ledger.',
        'Have the boat number entered',
        'Rafiq shows the receipt to his partner. They can now follow the consignment all the way upriver.',
      ],
      [
        'Jiva',
        'a book of advances',
        'The red thread marks the page where I entered the boatmen’s wages.',
        'One name has been washed clean away. The landing register has a second list of the crew.',
        'Find the missing name',
        'The youngest boatman comes forward at the reading of his name. His wages have been waiting since the last tide.',
      ],
    ],
  },
]

const pick = (random, list) => list[Math.floor(random() * list.length)]

// Both documents are generated from the same transaction. Alternative bids
// follow particular readings of them, so the clerk can explain each mistake.
export function hearing(layout) {
  const random = rng(layout.seed ^ 0x54aa2),
    port = layout.port
  const number = (n, m) => n + Math.floor(random() * (m - n + 1))
  const count = number(4, 8),
    rate = number(2, 5),
    extra = number(1, 2)
  const clerk = pick(
    random,
    [
      ['Antony', 'Mari'],
      ['Isabel', 'Bento'],
      ['Jiva', 'Rafiq'],
    ][port],
  )
  const lot = number(11, 89)
  const wet = random() < 0.5
  const pack = number(8, 13)
  const total = count * pack
  const charge = (count - extra) * rate
  const fee = count * extra
  const records = [
    {
      title: 'A diver’s share',
      clerk,
      story:
        'The crew disputes the buyer’s count. Read the landing tally and the agreement, then name a fair payment.',
      actions: ['Copy the landing tally', 'Read the buyer’s terms', 'Settle the diver’s share'],
      papers: [
        ['Landing tally', count + ' baskets of shells. ' + extra + ' set aside as samples.'],
        ['Buyer’s terms', rate + ' silver for each basket sold. Samples bring nothing.'],
      ],
      question: 'What does the buyer owe the crew?',
      answer: charge,
      wrong: [count * rate, (count - extra - 1) * rate],
      reason: 'Take out the sample baskets before multiplying by the price of each basket.',
      ending: 'The buyer counts the silver into a bowl. Each family sends someone to watch the division.',
    },
    {
      title: 'The disputed weight',
      clerk,
      story:
        'The broker’s copy gives a gross weight. The clerk wants to charge for every unit. Find the contract before agreeing to a sum.',
      actions: ['Copy the scale ticket', 'Find the tare allowance', 'Challenge the assessment'],
      papers: [
        [
          'Scale ticket',
          count + ' sacks of pepper weigh ' + total + ' measures together, including the sacking.',
        ],
        [
          'Signed allowance',
          'Deduct ' +
            extra +
            (extra === 1 ? ' measure' : ' measures') +
            ' for each sack. Pay one silver per ' +
            (wet ? 'two measures' : 'measure') +
            ' of pepper.' +
            (wet ? ' Round up once at the end.' : ''),
        ],
      ],
      question: 'How much is due under this agreement?',
      answer: Math.ceil((total - fee) / (wet ? 2 : 1)),
      wrong: [Math.ceil(total / (wet ? 2 : 1)), Math.ceil((total - 2 * fee) / (wet ? 2 : 1))],
      reason: 'Deduct the cloth of every sack from the gross weight, then apply the agreed rate.',
      ending:
        'The clerk weighs an empty sack and signs beside the correction. A porter carries the pepper to the boat.',
    },
    {
      title: 'Two boats, one bill',
      clerk,
      story:
        'A boatman says the agent charged for the same cotton twice. Compare the loading slip with the delivery note.',
      actions: ['Copy the first loading slip', 'Check the transfer note', 'Agree the freight charge'],
      papers: [
        [
          'Loading slip',
          count + ' bales on the first boat. Freight is ' + rate + ' silver a bale, payable once.',
        ],
        [
          'Transfer note',
          extra + ' of those bales moved to the second boat. ' + (extra + 1) + ' new bales added there.',
        ],
      ],
      question: 'What is the freight for the two boats together?',
      answer: (count + extra + 1) * rate,
      wrong: [(count + extra * 2 + 1) * rate, count * rate],
      reason: 'Count the transferred bales once. Only the new bales increase the total.',
      ending:
        'The agent cancels the duplicate line. The boatmen turn the bales so the marks face the quay for the next count.',
    },
  ]
  const record = records[port]
  record.lot = lot
  const options = [...record.wrong]
  options.splice(number(0, 2), 0, record.answer)
  record.offers = options
  return record
}

export function jobsFor(layout, detour = false) {
  const random = rng(layout.seed ^ 0xc4ea)
  const sites = (kind) => layout.rooms.filter((r) => r.kind === kind)
  const port = portsOfCall[layout.port]
  const [owner, item, letter, clue, extra, result] = pick(random, port.errands)
  const locker = pick(random, sites('cache')),
    marker = pick(random, sites('relic'))
  const other = sites('relic').find((r) => r !== marker),
    store = sites('cache').find((r) => r !== locker)
  const pool = pick(random, sites('spring'))
  const goal = pick(random, [store, other, layout.rooms[1]])
  const meters = layout.distance[goal.id][pool.id]
  const [title, story, start, end, ending] = port.runner
  const bonus = 12 + 4 * marker.depth
  const hearingRecord = hearing(layout)
  const evidence = random() < 0.5 ? [marker, store, other] : [other, store, marker]
  return [
    {
      title: owner + '’s request',
      owner,
      item,
      clue,
      bonus,
      marker: marker.id,
      story: '“Please bring back ' + item + '. ' + letter + '”',
      pay: 28 + locker.depth * 4 + (detour ? bonus : 0),
      route: detour ? [locker.id, marker.id, 0] : [locker.id, 0],
      actions: ['Recover ' + item, ...(detour ? [extra] : []), 'Return the find to ' + owner],
      ending: detour
        ? result
        : owner +
          ' checks the wrapping, pays you and asks the clerk to cross the item off the list of losses.',
    },
    {
      title,
      story,
      route: [pool.id, goal.id],
      limit: Math.ceil(meters / 6.4) + 5,
      actions: [start, end],
      pay: 32 + Math.round(meters / 3),
      ending,
    },
    { ...hearingRecord, route: evidence.map((r) => r.id), pay: 43 + other.depth * 4 },
  ]
}

// Two people tell different versions of a local story. Their accounts are
// invented, like the merchants' letters. The only tangible clue is a price.
const gossip = [
  [
    [
      'The fourth light',
      'Three boats were out. I counted four lanterns, and the fourth kept pace with us all the way in.',
      'That night I tied my lamp to a float. I wanted to find the edge of the bank again in the morning.',
      'He says his float washed up on the sand. Then why was the light out there again last night?',
    ],
    [
      'A name in the swell',
      'I heard my father calling from under our hull. We buried him three rains ago.',
      'We lost an empty jar overboard. The neck of a jar makes a strange sound in a swell.',
      'I have heard a jar whistle. I have never heard one use a man’s name.',
    ],
  ],
  [
    [
      'The late bell',
      'When the river flooded the yard the old ferry bell began to ring again. There was nobody on the landing.',
      'The boy on watch saw a mooring line draw tight across the bell rope.',
      'They took the bell ashore on Monday. It was Wednesday when the boy came running.',
    ],
    [
      'A mark in red',
      'My brother’s mark turned up on a sack last night. His ship has been missing two years.',
      'We use the same sacking until you can see daylight through it. A little rain brings out the old ink.',
      'The mark did look old. The knot was the one my brother taught me.',
    ],
  ],
  [
    [
      'The pilot on the bank',
      'We followed a white turban along the bank for half a mile. It led us through a channel none of us knew.',
      'A strip of cotton on a pole marks the channel. From a moving boat it looks as though it is walking.',
      'We went back by daylight. There was mud to the horizon and no pole.',
    ],
    [
      'The boat that came back',
      'The boat came upriver by itself with every lamp still burning. No one here will take it out.',
      'The crew stepped ashore for water. The tide turned while they were away.',
      'Ask them why they left their sandals in a row on the bank and never came back.',
    ],
  ],
]

export function dockTalk(layout) {
  const random = rng(layout.seed ^ 0x6a45)
  const [title, ...tale] = pick(random, gossip[layout.port])
  const opening = 4 + Math.floor(4 * random())
  const last = opening + 4 + Math.floor(random() * 6)
  const ceiling = last + Math.floor(random() * 5) - 1
  const quotes = [opening, opening + 4, opening + 8, opening + 12]
  return { title, tale, opening, last, ceiling, quotes }
}

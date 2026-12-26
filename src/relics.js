// Very old things that turn up in caves. Each is a kind of object that has been
// dug up at a real site round the Indian Ocean, moved here to a cave of the
// game's own near by. name and about say what a trader of 1679 would see.
// real says what it is and where one was found, from the source named.
//
// Prices are the game's own except the stone axe: Rumphius paid ten rijksdaalders
// for a long one at Makassar, about a hundred silver in this game's money.
// The coins go by the weight of their metal.
export const relics = {
  beads: {
    name: 'Handful of old beads',
    silver: 55,
    about: 'Small beads of glass and red stone, rubbed smooth, with the holes worn wide.',
    real: 'One trench at Mantai, the old port facing Mannar, gave 1,580 beads in 2009 and 2010. Most were made in Sri Lanka.',
    source: [
      'Mantai excavations, 2009–10',
      'https://www.cambridge.org/core/product/57A710C9438E73D78C21494A9E99A1E7/core-reader',
    ],
    shape: 'beads',
    tints: ['#a8391f', '#c4562c', '#7f2317', '#23607a', '#3f8f6d', '#c7a23b', '#1f2a2e', '#c9beab'],
    wide: 0.09,
  },
  aureus: {
    name: 'Gold coin with the head cut',
    silver: 48,
    about:
      'A heavy gold piece with a man’s head and letters round it. Someone has cut a deep line across the face.',
    real: 'Roman coins found in 1898 in the Raja of Pudukkottai’s lands. Nearly all had the emperor’s head cut with a file or chisel, 461 of them. This one is of Claudius’s time.',
    source: [
      'G. F. Hill, Numismatic Chronicle, 1898',
      'https://archive.org/stream/numismaticser3v18royauoft/numismaticser3v18royauoft_djvu.txt',
    ],
    shape: 'coin',
    face: 'emperor',
    metal: 'gold',
    count: 1,
    wide: 0.07,
  },
  unicorn: {
    name: 'Small square seal',
    silver: 52,
    about:
      'A square of white burnt stone. A one-horned beast is cut into it, with a line of signs that nobody in Sindh can read.',
    real: 'A seal of the Indus cities, more than four thousand years old. Seals like it were dug up at Allahdino, east of Karachi. The drawing here follows those of Mohenjo-daro.',
    source: ['Allahdino', 'https://en.wikipedia.org/wiki/Allahdino'],
    shape: 'seal',
    wide: 0.07,
  },
  bluebeads: {
    name: 'Handful of blue beads',
    silver: 42,
    about:
      'Short cut tubes of blue and yellow glass with streaks along them, some gone white on the outside.',
    real: 'Chibuene, on the coast of Mozambique, gave over 2,800 glass beads. Those of this kind came by sea from the 8th century on.',
    source: ['Chibuene beads', 'https://journals.openedition.org/afriques/1782?lang=en'],
    shape: 'beads',
    long: true,
    tints: ['#1d4f9c', '#27619f', '#1a3f86', '#3b77ad', '#d0a637', '#c9cfc9'],
    wide: 0.09,
  },
  kilwa: {
    name: 'Old copper coins',
    silver: 18,
    about:
      'Thin copper pieces with writing on both sides. A mosque teacher could read you a sultan’s name on them.',
    real: 'Coins of the sultans of Kilwa. One side names Ali ibn al-Hasan. Scholars disagree about which Ali, and so about the date.',
    source: [
      'British Museum, C_1905-0204-7',
      'https://www.britishmuseum.org/collection/object/C_1905-0204-7',
    ],
    shape: 'coin',
    face: 'letters',
    metal: 'copper',
    count: 9,
    wide: 0.1,
  },
  burner: {
    name: 'Stone incense box',
    silver: 60,
    about:
      'A little square trough of limestone on four feet, black inside from old smoke. Four short words are painted on it.',
    real: 'A South Arabian incense burner of the 3rd to 1st century BC, after one eight centimetres high in Philadelphia. The words name the scents burned in it.',
    source: ['Penn Museum, 30-47-31', 'https://collections.penn.museum/collections/object/238395'],
    shape: 'burner',
    wide: 0.13,
  },
  softstone: {
    name: 'Carved stone pot',
    silver: 34,
    about: 'A small lidded pot of soft grey stone, cut all over with rings, each with a dot in it.',
    real: 'Pots of this kind were made in the mountains of Oman between about 2300 and 1900 BC, at places such as al-Maysar, and buried with the dead.',
    source: ['Sharjah Archaeology Authority, Tell Abraq', 'https://saa.shj.ae/?p=6316'],
    shape: 'pot',
    wide: 0.13,
  },
  gulfseal: {
    name: 'Round stone seal',
    silver: 50,
    about: 'A round button of white stone. A dragon is cut into it with a leaping gazelle on each side.',
    real: 'Found at Lothal, near the Gulf of Cambay. It is of the kind made at Bahrain, and shows that ships crossed between the two about four thousand years ago.',
    source: [
      'S. R. Rao, Antiquity 37, 1963',
      'https://www.cambridge.org/core/journals/antiquity/article/abs/persian-gulf-seal-from-lothal/719ED5EFE163A8B363481514EBD9593B',
    ],
    shape: 'seal',
    round: true,
    wide: 0.07,
  },
  gem: {
    name: 'Ring stone with a head',
    silver: 120,
    about:
      'A clear stone no bigger than a fingernail with a man’s head cut into it. Jewellers will reset an old stone like this in a new ring.',
    real: 'A gem with a man’s head was found at Arikamedu, near Pondicherry, a port that took in Roman goods. It was called a portrait of Augustus in 1937.',
    source: ['Arikamedu', 'https://en.wikipedia.org/wiki/Arikamedu'],
    shape: 'gem',
    wide: 0.05,
  },
  pasai: {
    name: 'Tiny gold coins',
    silver: 64,
    about: 'A dozen gold pieces no wider than a fingertip, with a sultan’s name on one side.',
    real: 'Gold of Samudra Pasai, the first Muslim kingdom of Sumatra. One struck for Muhammad Malik al-Zahir, who ruled from 1297 to 1326, weighs six tenths of a gram.',
    source: ['Samudera Pasai', 'https://en.wikipedia.org/wiki/Samudera_Pasai_Sultanate'],
    shape: 'coin',
    face: 'letters',
    metal: 'gold',
    count: 12,
    small: true,
    wide: 0.08,
  },
  bell: {
    name: 'Tall bronze bell',
    silver: 130,
    about:
      'A narrow bronze bell as long as an arm, green with age, covered in curling lines. It has no clapper.',
    real: 'Villagers at Kampung Pencu, near Muar, dug one out of white sand in 1963. It is 58 centimetres high and about eighteen hundred years old.',
    source: ['Klang and Muar bells', 'https://en.wikipedia.org/wiki/Klang_Bell'],
    shape: 'bell',
    wide: 0.42,
  },
  adze: {
    name: 'Thunder tooth',
    silver: 70,
    about:
      'A polished stone blade, half clear like honey. The Malays call such stones gigi guntur, and say they fall with the lightning. Men carry them into battle for luck.',
    real: 'A chalcedony adze made in Java before anyone there had metal. The National Museum in Jakarta has one from Sukabumi. Rumphius collected stones like it on Ambon.',
    source: ['Museum Nasional, Jakarta', 'https://www.museumnasional.or.id/577/'],
    shape: 'adze',
    wide: 0.1,
  },
  hadrian: {
    name: 'Clump of old coins',
    silver: 62,
    about: 'Dark coins stuck together by the damp, each with a bearded man’s head and a figure on the back.',
    real: 'More than four hundred Roman coins, struck between AD 119 and 138, were found on Kadmat in the Laccadives, on the way from Arabia to Malabar.',
    source: [
      'S. Tripati, Antiquity, 1999',
      'https://malikaddu.blogspot.com/2014/01/marine-investigations-in-lakshadweep.html',
    ],
    shape: 'coin',
    face: 'beard',
    metal: 'silver',
    count: 14,
    wide: 0.11,
  },
  tablet: {
    name: 'Board with old writing',
    silver: 95,
    about:
      'A wooden board as long as a forearm with lines of writing cut into it. A priest at Goa might pay to have it.',
    real: 'A traveller from Palmyra, in Syria, left a board like this in Hoq cave on Socotra in July of the year 258. It was found there in 2001.',
    source: ['Hoq cave', 'https://en.wikipedia.org/wiki/Hoq_Cave'],
    shape: 'tablet',
    wide: 0.4,
  },
  rouletted: {
    name: 'Black dish with fine rings',
    silver: 26,
    about: 'A flat black dish as glossy as lacquer. Rings of tiny pricks run round the middle of it.',
    real: 'Rouletted ware, made in India about two thousand years ago. Dishes like it have been found from Arikamedu to Java, so potsherds show where the ships went.',
    source: [
      'Penn Museum, on rouletting',
      'https://www.penn.museum/sites/expedition/rouletting-and-chattering/',
    ],
    shape: 'dish',
    wide: 0.28,
  },
  changsha: {
    name: 'Old China bowl',
    silver: 74,
    about: 'A straw-coloured bowl with a bird painted in brown and green, and four brown patches on the rim.',
    real: 'Made at Changsha about the year 826. A ship that sank off Belitung was carrying some 55,000 of them west.',
    source: [
      'Belitung wreck',
      'https://www.roots.gov.sg/stories-landing/stories/sunken-treasure-a-ninth-century-shipwreck/story',
    ],
    shape: 'bowl',
    wide: 0.2,
  },
  mtambwe: {
    name: 'Tiny silver coins',
    silver: 40,
    about:
      'A clot of silver pieces as small as lentils. Each has a name on one side and a prayer on the other.',
    real: 'Struck by the first Muslim rulers of Pemba, in the 11th century. Hundreds were found under the floor of a hut at Mtambwe Mkuu.',
    source: ['Mtambwe Mkuu', 'https://en.wikipedia.org/wiki/Mtambwe_Mkuu'],
    shape: 'coin',
    face: 'letters',
    metal: 'silver',
    count: 22,
    small: true,
    wide: 0.09,
  },
}
export const relicOf = (lot) => relics[lot?.relic] ?? null

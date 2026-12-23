// Early modern Indian Ocean trade catalog (56 goods across 12 ports).
// Indices 0–26 preserve original manifests and warrants; 27–55 expand the
// regional pharmacopoeia, spices, aromatics, and specialty wares.
export const categories = {
  spice: 'Spices & Aromatics',
  drug: 'Drugs & Medicines',
  rarity: 'Rarities & Gems',
  ware: 'Cloth & Wares',
}

// [name, cost, home, outlets, category, note, fixedCoastal?]
const raw = [
  // 0–5: Mannar, Goa, Lahari Bandar staples
  ['Seed pearls', 42, 0, [1, 7], 'rarity', 'Small lustrous pearls from the Mannar banks, sorted by size for Indian jewellers and apothecaries.', [0, 96, 77]],
  ['Coir rope', 18, 0, [8, 9], 'ware', 'Salt-resistant coconut-husk cordage laid along the strand for rigging and anchor cables.', [0, 44, 40]],
  ['Printed cotton', 36, 1, [0, 3], 'ware', 'Block-printed cloth patterned with madder and indigo, traded down the Swahili coast and islands.', [87, 0, 66]],
  ['Bottled cordials', 57, 1, [2, 6], 'drug', 'Distilled spiced waters and medicinal elixirs bottled in Goan dispensaries.', [104, 0, 120]],
  ['Indigo cakes', 31, 2, [7, 8], 'ware', 'Pressed cakes of deep blue dye fermented from Sindhi leaves and dried in the sun.', [62, 82, 0]],
  ['Cotton yarn', 19, 2, [1, 8], 'ware', 'Spun Indus cotton hanks bound for looms along the western and Coromandel coasts.', [56, 41, 0]],
  // 6–8: Warrant goods (unlocked by commissions)
  ['Chank shells', 32, 0, [1, 7], 'rarity', 'Heavy white conch shells harvested off Mannar, sawn into bangles and ritual horns.', [0, 88, 84]],
  ['Black pepper', 56, 1, [2, 5], 'spice', 'Sun-dried Malabar peppercorns, the pungent staple that drew every fleet into the Indian Ocean.', [125, 0, 136]],
  ['Thatta cloth', 44, 2, [6, 3], 'ware', 'Fine woven Sindh textiles brought downriver to Lahari Bandar for the Gulf and Africa.', [112, 108, 0]],
  // 9–26: Original overseas exports
  ['Ivory tusks', 65, 3, [1, 7], 'rarity', 'East African elephant tusks carried across the channel for Indian bangles and carved shrines.'],
  ['Coir hawsers', 22, 3, [4, 8], 'ware', 'Heavy braided cables prized by shipmasters refitting after the Mozambique Channel.'],
  ['Mangrove poles', 29, 4, [6, 5], 'ware', 'Dense termite-proof boriti rafters cut from Swahili creeks and shipped north to Arabia.'],
  ['Copal resin', 24, 4, [7, 1], 'drug', 'Hard golden tree resin dug along the coast for fine varnish and temple incense.'],
  ['Yemeni coffee', 47, 5, [7, 8], 'spice', 'Highland Mocha beans carried down to the Red Sea quay for coffeehouses from Cairo to Surat.'],
  ['Myrrh', 28, 5, [1, 2], 'drug', 'Bitter reddish gum tears bled from thorny Arabian trees for salves, tonics, and incense.'],
  ['Frankincense', 38, 6, [7, 8], 'drug', 'Pale aromatic olibanum resin from Dhofar, burned in churches, mosques, and temples alike.'],
  ['Dried dates', 16, 6, [0, 4], 'ware', 'Pressed baskets of Omani dates, sweet shipboard fare and steady coastal cargo.'],
  ['Gujarat calico', 44, 7, [5, 3], 'ware', 'Crisp woven cotton from Surat looms, accepted as currency from the Red Sea to the Spice Islands.'],
  ['Gum lac', 24, 7, [9, 11], 'drug', 'Crimson resin secreted on inland trees, refined into brilliant dye and sealing wax.'],
  ['Painted chintz', 42, 8, [9, 3], 'ware', 'Hand-drawn Coromandel cotton patterned in fast reds and blues for Indonesian and court buyers.'],
  ['Indigo-blue cloth', 30, 8, [9, 11], 'ware', 'Deep vat-dyed Madras cotton prized across Sumatra and Java as everyday trade currency.'],
  ['Sumatran pepper', 43, 9, [8, 10], 'spice', 'Sharp Acehnese peppercorns carried downriver from hillside gardens in woven sacks.'],
  ['Benzoin resin', 29, 9, [1, 10], 'drug', 'Sweet balsamic gum benjamin from Sumatran forests; finest lumps break to reveal pale almond tears.'],
  ['Tin ingots', 37, 10, [8, 11], 'ware', 'Cast Perak and Linggi tin slabs stamped at the strait scales for bronze and coinage.'],
  ['Rattan', 17, 10, [9, 1], 'ware', 'Supple forest cane lashed in bundles for ship mats, baskets, and furniture.'],
  ['Banda nutmeg', 62, 11, [7, 1], 'spice', 'Fragrant wrinkled kernels grown on tiny volcanic islands, worth their weight in silver abroad.'],
  ['Cane sugar', 26, 11, [5, 8], 'ware', 'Refined cones of Javanese sugar packed dry in baskets for Persian and Indian buyers.'],

  // 27–55: Expanded early modern spices, drugs, medicines, and rarities
  ['Ceylon cinnamon', 48, 0, [1, 5, 7], 'spice', 'Paper-thin golden quills peeled from Ceylon shoots — sweet and warm, often counterfeited with coarse cassia.'],
  ['Betel nut', 21, 0, [1, 8, 9], 'drug', 'Sliced areca nuts wrapped in palm leaf, chewed with lime across every Indian Ocean bazaar.'],
  ['Lapis de Goa', 74, 1, [3, 7, 11], 'drug', 'Gilded artificial bezoars compounded by Goan apothecaries from musk, ambergris, and ground gems.'],
  ['Cardamom', 46, 1, [5, 6, 7], 'spice', 'Aromatic green pods gathered in the Malabar hills for cordials, feasts, and stomach remedies.'],
  ['Malabar ginger', 26, 1, [5, 6, 2], 'spice', 'Dried fibrous rhizomes prized by physicians to warm the humors and steady seasick stomachs.'],
  ['Kashmiri saffron', 72, 2, [1, 6, 7], 'spice', 'Crimson crocus stigmas packed in oiled skins; tested on damp paper against dyed safflower.'],
  ['Bhang', 34, 2, [7, 8, 1], 'drug', 'Pungent green paste of crushed cannabis leaves and flowers sold for cordials and physic along the Indus.'],
  ['Cassia fistula', 27, 2, [5, 6, 1], 'drug', 'Long dark pods filled with sweet black pulp, praised by apothecaries as a gentle reliable purge.'],
  ['Ambergris', 68, 3, [1, 7, 10], 'rarity', 'Waxy sea-cast whale amber washed up on channel beaches; sought as perfume fixative and cordial.'],
  ['Tamarind', 20, 3, [5, 6, 1], 'drug', 'Pressed sour pods carried on long voyages to cool fevers and stave off scurvy at sea.'],
  ['Socotrine aloe', 36, 4, [1, 7, 5], 'drug', 'Dark glossy bitter sap dried in goat skins, a cornerstone of Galenic and Ayurvedic purgatives.'],
  ['Red coral', 52, 4, [1, 7, 8], 'rarity', 'Branching crimson Mediterranean coral shipped south for Indian talismans, beads, and powders.'],
  ['Dragon’s blood', 58, 5, [1, 7, 11], 'drug', 'Deep ruby resin from Socotra’s dragon trees; shatters like crimson glass for medicine and varnish.'],
  ['Mumia', 64, 5, [1, 3, 11], 'drug', 'Dark bituminous embalming drug traded down the Red Sea — eagerly bought, notoriously faked with pitch.'],
  ['Quicksilver', 54, 5, [7, 10, 11], 'drug', 'Heavy liquid mercury sealed in thick leather flasks for refining gold and compounding salves.'],
  ['Persian rose water', 33, 6, [1, 7, 8], 'drug', 'Fragrant Shiraz rose distillation in stoppered glass flasks for feasts, shrines, and cooling drafts.'],
  ['Rhubarb root', 59, 6, [1, 5, 11], 'drug', 'Yellow-marbled mountain roots brought over Persian caravans; prized across empires as a sovereign purge.'],
  ['Malwa opium', 61, 7, [9, 10, 11], 'drug', 'Dark resinous cakes of dried poppy sap packed in poppy petals for physicians and eastern ports.'],
  ['Cured tobacco', 35, 7, [5, 6, 9], 'drug', 'Twisted rolls of fragrant leaf, a New World novelty spreading rapidly through ports and bazaars.'],
  ['Wootz steel', 49, 8, [5, 6, 4], 'ware', 'Crucible-forged Deccan steel cakes prized from Muscat to Damascus for watered sword blades.'],
  ['Sandalwood', 45, 8, [7, 10, 11], 'rarity', 'Fragrant pale heartwood billets carved for shrines and ground into cooling pastes and incense.'],
  ['Bornean camphor', 70, 9, [7, 1, 10], 'drug', 'Translucent crystalline flakes from Barus forests; far dearer than Chinese camphor for physic and ritual.'],
  ['Aloeswood', 63, 9, [5, 6, 10], 'rarity', 'Dense resin-darkened agarwood heartwood that sinks in water and scents royal courts with sweet smoke.'],
  ['China root', 41, 10, [1, 7, 5], 'drug', 'Knotted reddish roots shipped south from China and acclaimed across Goa as a cure for the pox.'],
  ['Chinese porcelain', 55, 10, [7, 6, 5], 'ware', 'Thin blue-and-white Jingdezhen bowls packed tight in straw for noble tables and gifts.'],
  ['Star anise', 38, 10, [7, 1, 5], 'spice', 'Eight-pointed woody stars of sweet liquorice aroma carried down the strait on trading junks.'],
  ['Moluccan cloves', 66, 11, [7, 1, 5], 'spice', 'Dark pungent flower buds from tiny spice islands, fiercely guarded and treasured in every port.'],
  ['Banda mace', 69, 11, [7, 1, 6], 'spice', 'Lacy scarlet aril peeled from the nutmeg seed — rarer and costlier by weight than the nut itself.'],
  ['Chinese tea', 47, 11, [7, 1, 8], 'spice', 'Tightly rolled Fujian leaves sealed in lead-lined caddies, a prized curiosity from the China trade.'],
]

export const catalog = raw.map(([name, cost, home, outlets, category, note, fixed], id) => ({
  id,
  name,
  cost,
  home,
  outlets,
  category,
  note,
  fixed,
}))

const byPort = Array.from({ length: 12 }, () => [])
for (const g of catalog) {
  if (g.id >= 6 && g.id < 9) continue
  byPort[g.home].push(g.id)
}

export const goodInfo = (k) => catalog[k]
export const goodsOfPort = (i) => (byPort[i] ? [...byPort[i]] : [])
export const homePortOf = (k) => catalog[k]?.home ?? 0
export const outletsOf = (k) => catalog[k]?.outlets ?? []

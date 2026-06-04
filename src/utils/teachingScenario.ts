import type { Commodity } from './commodities';
import type { Nationality } from '../store/gameStore';

export type ClassroomScenarioId = 'drugs-trust-trade-1612';

export type TeachingSourceKind = 'primary' | 'secondary';

export interface TeachingSourceCard {
  id: string;
  kind: TeachingSourceKind;
  title: string;
  citation: string;
  context?: string;
  excerpt?: string;
  quote?: string;
  quoteContext?: string;
  note: string;
  analysisQuestion: string;
  commodities: Commodity[];
  sourceTextUrl?: string;
  url?: string;
}

export interface ClassroomPathway {
  id: 'knowledge' | 'risk' | 'movement' | 'sale' | 'source' | 'claim';
  label: string;
  target: number;
  measure: string;
  rationale: string;
}

export interface TeachingClaim {
  id: string;
  title: string;
  claim: string;
  sourceCardIds: string[];
  pathwayIds: ClassroomPathway['id'][];
}

export interface TeachingRoutePathway {
  id: string;
  title: string;
  subtitle: string;
  routePortIds: string[];
  portEvidence: TeachingRoutePortEvidence[];
  commodities: Commodity[];
  sourceCardIds: string[];
  claimIds: string[];
  teachingUse: string;
  classTime: 'short' | 'medium' | 'long';
}

export interface TeachingRoutePortEvidence {
  portId: string;
  focus: string;
  evidenceTask: string;
  sourceCardIds: string[];
  commodities: Commodity[];
}

export interface InstructorPacket {
  durationMinutes: number;
  learningObjectives: string[];
  classFlow: string[];
  assessmentCriteria: string[];
  instructorNotes: string[];
}

export interface ClassroomScenarioDefinition {
  id: ClassroomScenarioId;
  title: string;
  subtitle: string;
  courseFrame: string;
  start: {
    faction: Nationality;
    portId: string;
    gold: number;
    provisions: number;
  };
  focusCommodities: Commodity[];
  pathways: ClassroomPathway[];
  routePathways: TeachingRoutePathway[];
  claims: TeachingClaim[];
  instructorPacket: InstructorPacket;
  reflectionPrompts: string[];
  sourceCardIds: string[];
}

export type TeachingScenarioEventType =
  | 'started'
  | 'route'
  | 'knowledge'
  | 'buy'
  | 'sell'
  | 'travel'
  | 'fraud'
  | 'source'
  | 'claim'
  | 'completed';

export interface TeachingScenarioEvent {
  id: string;
  type: TeachingScenarioEventType;
  day: number;
  portName?: string;
  commodity?: Commodity;
  amount?: number;
  detail: string;
  source?: string;
  sourceCardId?: string;
  claimId?: string;
  routeId?: string;
}

export interface ClassroomScenarioProgress {
  id: ClassroomScenarioId;
  active: boolean;
  completed: boolean;
  debriefOpen: boolean;
  startedDay: number;
  completedDay?: number;
  activeRouteId?: string;
  visitedPorts: string[];
  knowledgeCommodities: Commodity[];
  boughtCommodities: Commodity[];
  soldCommodities: Commodity[];
  fraudReveals: number;
  sourceCardIds: string[];
  claimIds: string[];
  events: TeachingScenarioEvent[];
  reflections: string[];
}

export interface ClassroomArgumentReport {
  title: string;
  thesis: string;
  route: string;
  gameplayEvidence: TeachingScenarioEvent[];
  sourceEvidence: TeachingSourceCard[];
  sourceGaps: TeachingSourceCard[];
  limitations: string[];
}

export type EvidenceRubricStatus = 'ready' | 'developing' | 'missing';

export interface EvidenceRubricItem {
  id: string;
  title: string;
  status: EvidenceRubricStatus;
  detail: string;
}

export interface ClaimEvidenceSource {
  card: TeachingSourceCard;
  marked: boolean;
  routeSource: boolean;
}

export interface ClaimEvidenceMatrixItem {
  claim: TeachingClaim;
  selected: boolean;
  routeClaim: boolean;
  markedSourceCount: number;
  totalSourceCount: number;
  primarySourceCount: number;
  secondarySourceCount: number;
  status: EvidenceRubricStatus;
  sources: ClaimEvidenceSource[];
}

export const TEACHING_SOURCE_CARDS: TeachingSourceCard[] = [
  {
    id: 'orta-pepper-malabar',
    kind: 'primary',
    title: 'Pepper as field knowledge',
    citation: 'Garcia de Orta, Colloquies on the Simples and Drugs of India, Goa, 1563; English ed. 1913, Colloquy 46.',
    quote: 'In Malabar the plant is of two kinds',
    quoteContext: 'Orta describes pepper from field reports and handling, but the black/white distinction also shows how observation can carry mistaken inference.',
    note: 'Orta treats pepper as something learned from place, growers, merchants, and handling, not from books alone.',
    analysisQuestion: 'What evidence would a trader or physician need to separate plant knowledge from processing knowledge?',
    commodities: ['Black Pepper'],
    sourceTextUrl: '/sources/teaching/orta-colloquies-1913.txt',
    url: 'https://dl.uc.pt/html/10316.2/22598/P158.html',
  },
  {
    id: 'orta-cinnamon-cassia',
    kind: 'primary',
    title: 'Cinnamon and substitution',
    citation: 'Garcia de Orta, Colloquies on the Simples and Drugs of India, Goa, 1563; English ed. 1913, Colloquy 15.',
    quote: 'The trees are about the size of olives or rather smaller',
    quoteContext: 'The passage moves from ancient authorities to tree, bark, fruit, and preparation: cinnamon becomes a material object to inspect.',
    note: 'Cinnamon is a material problem: bark, place of origin, look, smell, and adulteration all matter to trade.',
    analysisQuestion: 'What does a buyer need to know beyond the commodity name cinnamon?',
    commodities: ['Cinnamon'],
    sourceTextUrl: '/sources/teaching/orta-colloquies-1913.txt',
    url: 'https://dl.uc.pt/html/10316.2/22598/P158.html',
  },
  {
    id: 'orta-apothecary-method',
    kind: 'secondary',
    title: 'How Orta made drug knowledge',
    citation: 'Rui Manuel Loureiro, "Local knowledge in Portuguese words," HOST: Journal of History of Science and Technology, 2013.',
    context: 'Secondary framing for Orta. Use this only to name the method: comparison among books, handling, informants, and local practice.',
    excerpt: 'bookish knowledge, personal experiences and local traditions',
    quote: 'bookish knowledge, personal experiences and local traditions',
    quoteContext: 'Loureiro frames the Colloquies as a mixed method: texts, observation, informants, and local expertise are all in play.',
    note: 'This is the method the scenario asks students to notice: authority comes from comparing texts, witnesses, practice, and local expertise.',
    analysisQuestion: 'Which parts of your voyage count as bookish, experiential, or local knowledge?',
    commodities: ['Opium', 'Camphor', 'Bezoar Stones', 'Rhubarb', 'China Root'],
    url: 'https://www.johost.eu/vol8_fall_2013/vol8_3.htm',
  },
  {
    id: 'orta-camphor-fraud',
    kind: 'primary',
    title: 'Camphor and merchant secrecy',
    citation: 'Garcia de Orta, Colloquies on the Simples and Drugs of India, Goa, 1563; English ed. 1913, Colloquy 12, pp. 92-93.',
    context: 'Orta distinguishes rare Borneo/Sumatran camphor from cheaper Chinese camphor. The classroom issue is not just fraud, but who has enough local and material knowledge to detect substitution.',
    excerpt: 'mix a little of it with a quantity from China, and call it all falsely camphor of Borneo',
    quote: 'call it all falsely camphor of Borneo',
    quoteContext: 'Orta reports Banians of Cambay describing how scarce Borneo camphor could be mixed with Chinese camphor and sold under the better name.',
    note: 'This is not generic fraud. It is a concrete problem of origin, grade, scarcity, trader knowledge, and private disclosure.',
    analysisQuestion: 'Who knows enough to detect the substitution: physician, broker, buyer, or local merchant?',
    commodities: ['Camphor'],
    sourceTextUrl: '/sources/teaching/orta-colloquies-1913.txt',
    url: 'https://archive.org/stream/colloquiesonsimp00orta/colloquiesonsimp00orta_djvu.txt',
  },
  {
    id: 'orta-bezoar-dose',
    kind: 'primary',
    title: 'Bezoar as dose and antidote',
    citation: 'Garcia de Orta, Colloquies on the Simples and Drugs of India, Goa, 1563; English ed. 1913, Colloquy 17, p. 160.',
    context: 'Bezoar stones were expensive antidotes. The useful teaching question is how a rare object became medical evidence: dose, cases, witness, and price all mattered.',
    excerpt: 'But the best medicine of all is three grains of bezar stone, which the Persians call pazar.',
    quote: 'three grains of bezar stone',
    quoteContext: 'Orta presents bezoar as a measured antidote in poisonous illness, tying efficacy to dose, witness, and reported patient response.',
    note: 'Bezoar is useful for teaching medicine as practice: a rare stone becomes a remedy through dosage, cases, testimony, and price.',
    analysisQuestion: 'What makes this claim medical evidence rather than only a luxury-stone story?',
    commodities: ['Bezoar Stones'],
    sourceTextUrl: '/sources/teaching/orta-colloquies-1913.txt',
    url: 'https://archive.org/stream/colloquiesonsimp00orta/colloquiesonsimp00orta_djvu.txt',
  },
  {
    id: 'monardes-tobacco-medicine',
    kind: 'primary',
    title: 'Tobacco as medicine',
    citation: 'Nicolas Monardes, Joyfull Newes out of the Newe Founde World, English trans. John Frampton, London, 1577.',
    quote: 'heale griefes of the head',
    quoteContext: 'The Library of Congress presents Monardes as part of a European rush to classify New World plants as medicines.',
    note: 'Tobacco entered European medicine before it became a routine global habit. The game treats it as a contested drug, not just a cash crop.',
    analysisQuestion: 'How does a medical claim help turn a plant into a global commodity?',
    commodities: ['Tobacco', 'Virginia Tobacco'],
    url: 'https://www.loc.gov/exhibits/exploring-the-early-americas/documenting-new-knowledge.html',
  },
  {
    id: 'james-tobacco-attack',
    kind: 'primary',
    title: 'A courtly attack on tobacco',
    citation: 'James VI and I, A Counterblaste to Tobacco, London, 1604.',
    quote: 'lothsome to the eye, hatefull to the Nose',
    quoteContext: 'James attacks tobacco as sensory corruption, false medicine, social fashion, and foreign novelty; the original also uses hostile colonial language.',
    note: 'The point is disagreement: the same substance could be praised as medicine and condemned as corrupting smoke.',
    analysisQuestion: 'Is James arguing against tobacco as a drug, a habit, a social practice, or all three?',
    commodities: ['Tobacco', 'Virginia Tobacco'],
    sourceTextUrl: '/sources/teaching/counterblaste-gutenberg.txt',
    url: 'https://www.laits.utexas.edu/poltheory/james/blaste/',
  },
  {
    id: 'breen-intoxicants-frame',
    kind: 'secondary',
    title: 'Drugs as ordinary trade goods',
    citation: 'Benjamin Breen, The Age of Intoxication: Origins of the Global Drug Trade, University of Pennsylvania Press, 2019.',
    quoteContext: 'Course-frame card: use this alongside an assigned excerpt rather than treating the game text as a substitute for the book.',
    note: 'Use this as the course frame: drugs, spices, medicines, and intoxicants moved through the same commercial and imperial systems.',
    analysisQuestion: 'What changes when opium, tobacco, coffee, and spices are treated as one connected commodity history?',
    commodities: ['Opium', 'Tobacco', 'Bhang', 'Coffee', 'Cacao'],
  },
  {
    id: 'pires-malacca-venice',
    kind: 'primary',
    title: 'Chokepoints and spice routes',
    citation: 'Tomé Pires, Suma Oriental, written c. 1512-1515; English trans. Armando Cortesão, Hakluyt Society, 1944.',
    quote: 'lord of Malacca has his hand on the throat of Venice',
    quoteContext: 'This famous line makes a route argument: command of a strait changes prices, access, and political leverage far away.',
    note: 'Pires makes geography into political economy: ports and straits shape who can profit from Asian drugs and spices.',
    analysisQuestion: 'What does a chokepoint let rulers, brokers, or companies know and control?',
    commodities: ['Black Pepper', 'Cloves', 'Nutmeg'],
    url: 'https://biblioasia.nlb.gov.sg/vol-5/issue-3/oct-2009/malacca-early-european-modern-period/',
  },
  {
    id: 'orta-indigo-commodity',
    kind: 'primary',
    title: 'Medicine and commodity were not separate boxes',
    citation: 'Garcia de Orta, Colóquios dos simples e drogas, Goa, 1563, quoted and discussed in Rui Manuel Loureiro, HOST, 2013.',
    quote: 'not a medical drug, but a commodity',
    quoteContext: 'Orta draws a boundary around indigo, but Loureiro uses the passage to show how often commerce returned to the medical text.',
    note: 'This source is useful precisely because it draws a boundary. The scenario asks when that boundary holds and when it collapses.',
    analysisQuestion: 'When does a substance stop being medical knowledge and become trade knowledge?',
    commodities: ['Indigo', 'Opium', 'Camphor'],
    url: 'https://www.johost.eu/vol8_fall_2013/vol8_3.htm',
  },
  {
    id: 'cook-accurate-information',
    kind: 'secondary',
    title: 'Commerce as a habit of description',
    citation: 'Harold J. Cook, Matters of Exchange: Commerce, Medicine, and Science in the Dutch Golden Age, Yale University Press, 2007.',
    quote: 'objectivity, accumulation, and description',
    quoteContext: 'This is a compact summary phrase for Cook\'s argument: commercial exchange rewarded portable, comparable descriptions of things.',
    note: 'Cook is a useful secondary frame for students: commercial exchange rewarded portable facts about things.',
    analysisQuestion: 'Which parts of the game reward portable description: price, name, origin, smell, risk, or route?',
    commodities: ['Camphor', 'Opium', 'Tea', 'Chinese Porcelain'],
    url: 'https://books.google.com/books/about/Matters_of_Exchange.html?id=L_0xBQAAQBAJ',
  },
  {
    id: 'rauwolf-coffee-chaube',
    kind: 'primary',
    title: 'Coffee as public drink and remedy',
    citation: 'Leonhard Rauwolf, Aigentliche Beschreibung der Raiß inn die Morgenländerin, 1582; English trans. in William H. Ukers, All About Coffee, 1922.',
    context: 'Rauwolf is one of the early European observers of coffee drinking in Ottoman lands. The passage matters because coffee appears at once as public habit, travel observation, remedy, and commodity knowledge.',
    excerpt: 'almost as black as ink, and very good in illness, chiefly that of the stomach',
    quote: 'very good in illness, chiefly that of the stomach',
    quoteContext: 'Rauwolf describes coffee in Aleppo as a common public drink and also as a remedy, using medical judgment and street observation together.',
    note: 'Coffee enters the scenario as a drug, beverage, market good, and social practice at once.',
    analysisQuestion: 'What kind of evidence is Rauwolf using: medical effect, public custom, commercial availability, or all three?',
    commodities: ['Coffee'],
    sourceTextUrl: '/sources/teaching/coffee-treatise-1791.txt',
    url: 'https://www.literature.com/book-gut.php?id=all_about_coffee_28500&p=57',
  },
  {
    id: 'alpini-coffee-botany',
    kind: 'primary',
    title: 'Coffee as botanical evidence',
    citation: 'Prospero Alpini, De plantis Aegypti liber, Venice, 1592, f. 26r; translation quoted by MUMAC.',
    context: 'Alpini links the plant, seed, preparation, and public sale. Use it after Rauwolf to separate social observation from botanical-medical description.',
    excerpt: 'they drink instead of wine',
    quote: 'they drink instead of wine',
    quoteContext: 'Alpini links the coffee plant, its seeds, the decoction called Caova, public sale, and Arabian supply in one botanical-medical description.',
    note: 'This is coffee as materia medica and natural history: the plant, local names, preparation, and route matter as much as the drink.',
    analysisQuestion: 'How does naming the plant Bon and the drink Caova change what a European reader can know about coffee?',
    commodities: ['Coffee'],
    sourceTextUrl: '/sources/teaching/coffee-treatise-1791.txt',
    url: 'https://www.mumac.it/en/news/de-plantis-aegypti-en',
  },
];

export const CLASSROOM_SCENARIOS: Record<ClassroomScenarioId, ClassroomScenarioDefinition> = {
  'drugs-trust-trade-1612': {
    id: 'drugs-trust-trade-1612',
    title: 'Drugs, Trust, and Trade, 1612',
    subtitle: 'A short voyage about materia medica, fraud, and practical expertise.',
    courseFrame: 'Science and medicine here are not laboratory abstractions. They are carried in bodies, cargo holds, ledgers, ports, witnesses, and arguments over trustworthy evidence.',
    start: {
      faction: 'English',
      portId: 'goa',
      gold: 520,
      provisions: 45,
    },
    focusCommodities: ['Black Pepper', 'Cinnamon', 'Opium', 'Camphor', 'Bezoar Stones', 'Tobacco', 'Coffee'],
    pathways: [
      {
        id: 'knowledge',
        label: 'Identify two drugs or spices',
        target: 2,
        measure: 'knowledge events',
        rationale: 'Students should see knowledge as acquired, partial, and socially mediated.',
      },
      {
        id: 'risk',
        label: 'Buy one focus cargo',
        target: 1,
        measure: 'purchase',
        rationale: 'Buying before mastery makes uncertainty economically visible.',
      },
      {
        id: 'movement',
        label: 'Visit a second port',
        target: 2,
        measure: 'ports visited',
        rationale: 'Place changes price, supply, authority, and available expertise.',
      },
      {
        id: 'sale',
        label: 'Sell one focus cargo',
        target: 1,
        measure: 'sale',
        rationale: 'The lesson closes when knowledge is tested in the market.',
      },
      {
        id: 'source',
        label: 'Use two source cards',
        target: 2,
        measure: 'sources',
        rationale: 'The voyage report should cite evidence, not just retell play events.',
      },
      {
        id: 'claim',
        label: 'Choose one historical claim',
        target: 1,
        measure: 'claim',
        rationale: 'The final report should make an argument about science, medicine, and trade.',
      },
    ],
    claims: [
      {
        id: 'knowledge-is-social',
        title: 'Expertise was social',
        claim: 'Reliable knowledge about drugs and spices came from people, places, handling, and comparison, not from a single authoritative book.',
        sourceCardIds: ['orta-pepper-malabar', 'orta-apothecary-method'],
        pathwayIds: ['knowledge', 'source'],
      },
      {
        id: 'medicine-commerce-overlap',
        title: 'Medicine and commerce overlapped',
        claim: 'Materia medica in 1612 was both therapeutic substance and cargo; its value depended on medical reputation, market demand, and trust.',
        sourceCardIds: ['orta-bezoar-dose', 'orta-indigo-commodity', 'breen-intoxicants-frame', 'cook-accurate-information'],
        pathwayIds: ['risk', 'sale', 'source'],
      },
      {
        id: 'substitution-as-knowledge-problem',
        title: 'Fraud was an epistemic problem',
        claim: 'Adulteration and substitution made trade a test of material knowledge: smell, form, source, and witness mattered economically.',
        sourceCardIds: ['orta-camphor-fraud', 'orta-cinnamon-cassia', 'orta-apothecary-method'],
        pathwayIds: ['knowledge', 'risk', 'sale'],
      },
      {
        id: 'routes-made-medicine-global',
        title: 'Routes made medicines global',
        claim: 'Ports and chokepoints turned local materia medica into global commodities, changing who could know, price, and control them.',
        sourceCardIds: ['pires-malacca-venice', 'cook-accurate-information'],
        pathwayIds: ['movement', 'source'],
      },
      {
        id: 'drugs-were-contested',
        title: 'Drugs were contested',
        claim: 'The same substance could be praised as medicine and condemned as danger; disagreement was part of early modern drug knowledge.',
        sourceCardIds: ['monardes-tobacco-medicine', 'james-tobacco-attack', 'breen-intoxicants-frame'],
        pathwayIds: ['source', 'claim'],
      },
      {
        id: 'stimulants-were-medical-and-social',
        title: 'Stimulants were medical and social',
        claim: 'Coffee and tobacco show that stimulants could be medicine, habit, sociability, commerce, and moral problem at the same time.',
        sourceCardIds: ['rauwolf-coffee-chaube', 'alpini-coffee-botany', 'monardes-tobacco-medicine', 'james-tobacco-attack'],
        pathwayIds: ['knowledge', 'movement', 'source', 'claim'],
      },
    ],
    routePathways: [
      {
        id: 'malabar-inspection',
        title: 'Malabar inspection',
        subtitle: 'Goa to Calicut',
        routePortIds: ['goa', 'calicut'],
        portEvidence: [
          {
            portId: 'goa',
            focus: 'Method before movement',
            evidenceTask: 'Use Goa as the starting point for Orta-style mixed evidence: texts, handling, informants, and local market knowledge.',
            sourceCardIds: ['orta-apothecary-method'],
            commodities: ['Black Pepper', 'Cinnamon'],
          },
          {
            portId: 'calicut',
            focus: 'Field knowledge and substitution',
            evidenceTask: 'Compare pepper and cinnamon as material things: plant, bark, place, preparation, and possible substitution.',
            sourceCardIds: ['orta-pepper-malabar', 'orta-cinnamon-cassia'],
            commodities: ['Black Pepper', 'Cinnamon'],
          },
        ],
        commodities: ['Black Pepper', 'Cinnamon'],
        sourceCardIds: ['orta-pepper-malabar', 'orta-cinnamon-cassia', 'orta-apothecary-method'],
        claimIds: ['knowledge-is-social', 'substitution-as-knowledge-problem'],
        teachingUse: 'Best short run for showing field knowledge: ports, brokers, handling, and substitution make pepper and bark into epistemic problems.',
        classTime: 'short',
      },
      {
        id: 'gujarat-materia-medica',
        title: 'Gujarat materia medica',
        subtitle: 'Goa to Surat',
        routePortIds: ['goa', 'surat'],
        portEvidence: [
          {
            portId: 'goa',
            focus: 'Apothecary starting point',
            evidenceTask: 'Identify at least one medical commodity before buying; compare Orta-style method with a concrete dose claim for bezoar.',
            sourceCardIds: ['orta-apothecary-method', 'orta-bezoar-dose'],
            commodities: ['Opium', 'Camphor', 'Bezoar Stones'],
          },
          {
            portId: 'surat',
            focus: 'Medicine as cargo and substitution',
            evidenceTask: 'At Surat, test whether medical reputation, price, origin, and trustworthy description are acting together or separately.',
            sourceCardIds: ['orta-camphor-fraud', 'orta-indigo-commodity', 'cook-accurate-information'],
            commodities: ['Opium', 'Camphor', 'Bezoar Stones'],
          },
        ],
        commodities: ['Opium', 'Camphor', 'Bezoar Stones'],
        sourceCardIds: ['orta-apothecary-method', 'orta-bezoar-dose', 'orta-camphor-fraud', 'orta-indigo-commodity', 'cook-accurate-information'],
        claimIds: ['knowledge-is-social', 'medicine-commerce-overlap', 'substitution-as-knowledge-problem'],
        teachingUse: 'Best balanced route for medicine and trade: students can test how apothecary knowledge, market trust, and cargo value overlap.',
        classTime: 'short',
      },
      {
        id: 'malacca-chokepoint',
        title: 'Malacca chokepoint',
        subtitle: 'Goa to Malacca or Bantam',
        routePortIds: ['goa', 'malacca', 'bantam'],
        portEvidence: [
          {
            portId: 'goa',
            focus: 'Departure from Estado networks',
            evidenceTask: 'Start with pepper as a known good, then ask how its value changes when routes lengthen and information passes through ports.',
            sourceCardIds: ['orta-pepper-malabar'],
            commodities: ['Black Pepper'],
          },
          {
            portId: 'malacca',
            focus: 'Chokepoint power',
            evidenceTask: 'Use Malacca to connect route geography to who can know, tax, delay, or redirect Asian drugs and spices.',
            sourceCardIds: ['pires-malacca-venice', 'cook-accurate-information'],
            commodities: ['Black Pepper', 'Cloves', 'Nutmeg', 'Camphor'],
          },
          {
            portId: 'bantam',
            focus: 'Pepper beyond Malabar',
            evidenceTask: 'Compare Javanese pepper traffic with Malabar evidence: which facts travel with the commodity, and which stay local?',
            sourceCardIds: ['pires-malacca-venice', 'orta-pepper-malabar'],
            commodities: ['Black Pepper', 'Cloves', 'Nutmeg'],
          },
        ],
        commodities: ['Black Pepper', 'Cloves', 'Nutmeg', 'Camphor'],
        sourceCardIds: ['pires-malacca-venice', 'cook-accurate-information', 'orta-pepper-malabar'],
        claimIds: ['routes-made-medicine-global', 'medicine-commerce-overlap'],
        teachingUse: 'Best map-centered route: a strait turns local drugs and spices into global commodities by concentrating information, risk, and power.',
        classTime: 'medium',
      },
      {
        id: 'atlantic-tobacco-controversy',
        title: 'Atlantic tobacco controversy',
        subtitle: 'Goa around the Cape toward London and Jamestown',
        routePortIds: ['goa', 'zanzibar', 'cape', 'lisbon', 'london', 'jamestown'],
        portEvidence: [
          {
            portId: 'goa',
            focus: 'Indian Ocean baseline',
            evidenceTask: 'Begin with drugs and spices as ordinary cargo so tobacco can be compared later as another contested drug-commodity.',
            sourceCardIds: ['breen-intoxicants-frame', 'orta-indigo-commodity'],
            commodities: ['Opium', 'Black Pepper'],
          },
          {
            portId: 'zanzibar',
            focus: 'Coastal brokerage',
            evidenceTask: 'Use the East African coast to track how route knowledge depends on intermediaries before Atlantic comparison.',
            sourceCardIds: ['cook-accurate-information'],
            commodities: ['Ambergris', 'Black Pepper'],
          },
          {
            portId: 'cape',
            focus: 'Passage evidence',
            evidenceTask: 'Treat the Cape as route evidence: distance and provisioning shape which medicines and reports can move reliably.',
            sourceCardIds: ['cook-accurate-information'],
            commodities: ['Tobacco'],
          },
          {
            portId: 'lisbon',
            focus: 'Imperial sorting house',
            evidenceTask: 'Compare the Indian Ocean drug trade with Atlantic goods entering Iberian commercial and medical circuits.',
            sourceCardIds: ['breen-intoxicants-frame', 'monardes-tobacco-medicine'],
            commodities: ['Tobacco', 'Opium'],
          },
          {
            portId: 'london',
            focus: 'Printed controversy',
            evidenceTask: 'Use London to put Monardes and James I against each other: medicine, fashion, and moral disgust are competing claims.',
            sourceCardIds: ['monardes-tobacco-medicine', 'james-tobacco-attack'],
            commodities: ['Tobacco'],
          },
          {
            portId: 'jamestown',
            focus: 'Colonial commodity experiment',
            evidenceTask: 'Use Jamestown as a late-route comparison: tobacco is becoming plantation cargo while remaining medically and morally contested.',
            sourceCardIds: ['monardes-tobacco-medicine', 'james-tobacco-attack', 'breen-intoxicants-frame'],
            commodities: ['Tobacco', 'Virginia Tobacco'],
          },
        ],
        commodities: ['Tobacco', 'Virginia Tobacco'],
        sourceCardIds: ['monardes-tobacco-medicine', 'james-tobacco-attack', 'breen-intoxicants-frame'],
        claimIds: ['drugs-were-contested', 'medicine-commerce-overlap'],
        teachingUse: 'Best follow-up discussion rather than a short in-class voyage: tobacco lets students compare praise, condemnation, medicine, and colonial commerce.',
        classTime: 'long',
      },
      {
        id: 'red-sea-coffee',
        title: 'Red Sea coffee',
        subtitle: 'Goa to Surat to Mocha',
        routePortIds: ['goa', 'surat', 'mocha'],
        portEvidence: [
          {
            portId: 'goa',
            focus: 'Drug-commerce baseline',
            evidenceTask: 'Start from known Indian Ocean medicines, then ask what changes when the focus commodity is a public drink.',
            sourceCardIds: ['breen-intoxicants-frame', 'orta-indigo-commodity'],
            commodities: ['Opium', 'Camphor', 'Coffee'],
          },
          {
            portId: 'surat',
            focus: 'Description before arrival',
            evidenceTask: 'Use Surat as a comparison point: coffee may be demanded before students have seen its source port, so information travels ahead of cargo.',
            sourceCardIds: ['cook-accurate-information', 'alpini-coffee-botany'],
            commodities: ['Coffee', 'Opium', 'Camphor'],
          },
          {
            portId: 'mocha',
            focus: 'Stimulant, remedy, and route',
            evidenceTask: 'At Mocha, connect coffee to Red Sea supply, public drinking, stomach remedy claims, and the problem of botanical identification.',
            sourceCardIds: ['rauwolf-coffee-chaube', 'alpini-coffee-botany'],
            commodities: ['Coffee', 'Frankincense', 'Myrrh'],
          },
        ],
        commodities: ['Coffee', 'Opium', 'Camphor', 'Frankincense', 'Myrrh'],
        sourceCardIds: ['rauwolf-coffee-chaube', 'alpini-coffee-botany', 'cook-accurate-information', 'breen-intoxicants-frame'],
        claimIds: ['stimulants-were-medical-and-social', 'medicine-commerce-overlap', 'routes-made-medicine-global'],
        teachingUse: 'Best medicine-and-sociability route: coffee lets students compare remedy claims, plant description, public consumption, and Red Sea trade geography.',
        classTime: 'medium',
      },
    ],
    instructorPacket: {
      durationMinutes: 45,
      learningObjectives: [
        'Explain how early modern medical knowledge depended on trade, testimony, and material inspection.',
        'Identify one case where commerce and medicine overlap in the same commodity.',
        'Use at least two source cards to support a historical claim from the voyage.',
      ],
      classFlow: [
        '5 min: Start scenario and preview the source cards.',
        '20 min: Play toward the pathway goals: identify, buy, travel, sell, and mark sources.',
        '10 min: Select one historical claim and add a brief reflection note.',
        '10 min: Copy the voyage report and discuss evidence, uncertainty, and tradeoffs.',
      ],
      assessmentCriteria: [
        'The report cites at least two source cards.',
        'The selected claim is supported by at least one gameplay event and one source.',
        'The reflection distinguishes evidence from speculation.',
        'The student connects commodity movement to medicine or natural knowledge.',
      ],
      instructorNotes: [
        'Combat and ship systems remain available, but the scenario is completable without fighting.',
        'The point is not to maximize profit; it is to make uncertainty and expertise visible.',
        'If students stall, direct them to source cards and the market for focus commodities.',
      ],
    },
    reflectionPrompts: [
      'Which evidence did you trust most: crew expertise, local conversation, price, physical inspection, or a written source?',
      'Where did medicine and commerce become hard to separate?',
      'What did the simulation make visible about empire that a static map would miss?',
    ],
    sourceCardIds: [
      'orta-pepper-malabar',
      'orta-cinnamon-cassia',
      'orta-apothecary-method',
      'orta-camphor-fraud',
      'orta-bezoar-dose',
      'monardes-tobacco-medicine',
      'james-tobacco-attack',
      'breen-intoxicants-frame',
      'pires-malacca-venice',
      'orta-indigo-commodity',
      'cook-accurate-information',
      'rauwolf-coffee-chaube',
      'alpini-coffee-botany',
    ],
  },
};

export function createClassroomScenarioProgress(
  id: ClassroomScenarioId,
  startedDay: number,
  startPortName: string,
): ClassroomScenarioProgress {
  return {
    id,
    active: true,
    completed: false,
    debriefOpen: false,
    startedDay,
    visitedPorts: [startPortName],
    knowledgeCommodities: [],
    boughtCommodities: [],
    soldCommodities: [],
    fraudReveals: 0,
    sourceCardIds: [],
    claimIds: [],
    reflections: [],
    events: [{
      id: `teaching:${startedDay}:started`,
      type: 'started',
      day: startedDay,
      portName: startPortName,
      detail: `Scenario opened at ${startPortName}.`,
    }],
  };
}

export function teachingScenarioSourceCards(definition: ClassroomScenarioDefinition) {
  const wanted = new Set(definition.sourceCardIds);
  return TEACHING_SOURCE_CARDS.filter((card) => wanted.has(card.id));
}

export function teachingRouteSourceCards(
  definition: ClassroomScenarioDefinition,
  route: TeachingRoutePathway | null,
): TeachingSourceCard[] {
  if (!route) return [];
  const sourceCards = teachingScenarioSourceCards(definition);
  return route.sourceCardIds
    .map((sourceId) => sourceCards.find((card) => card.id === sourceId))
    .filter((card): card is TeachingSourceCard => Boolean(card));
}

export function teachingRouteClaims(
  definition: ClassroomScenarioDefinition,
  route: TeachingRoutePathway | null,
): TeachingClaim[] {
  if (!route) return [];
  return route.claimIds
    .map((claimId) => definition.claims.find((claim) => claim.id === claimId))
    .filter((claim): claim is TeachingClaim => Boolean(claim));
}

export function activeTeachingRoute(
  definition: ClassroomScenarioDefinition,
  progress: ClassroomScenarioProgress,
): TeachingRoutePathway | null {
  return definition.routePathways.find((route) => route.id === progress.activeRouteId) ?? null;
}

export function teachingRoutePortNames(route: TeachingRoutePathway): string[] {
  return route.routePortIds.map((portId) => getTeachingRoutePortName(portId));
}

export function getTeachingRoutePortName(portId: string): string {
  const words = portId.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1));
  if (portId === 'goa') return 'Goa';
  if (portId === 'diu') return 'Diu';
  return words.join(' ');
}

export function nextTeachingRoutePortId(
  route: TeachingRoutePathway,
  currentPortId: string | null,
  visitedPortNames: string[],
): string | null {
  const visited = new Set(visitedPortNames.map((name) => name.toLowerCase()));
  const currentIndex = currentPortId ? route.routePortIds.indexOf(currentPortId) : -1;
  for (let i = Math.max(0, currentIndex + 1); i < route.routePortIds.length; i++) {
    const portId = route.routePortIds[i];
    if (!visited.has(getTeachingRoutePortName(portId).toLowerCase())) return portId;
  }
  return route.routePortIds.find((portId) => !visited.has(getTeachingRoutePortName(portId).toLowerCase())) ?? null;
}

export function currentTeachingRoutePortEvidence(
  route: TeachingRoutePathway | null,
  currentPortId: string | null,
): TeachingRoutePortEvidence | null {
  if (!route || !currentPortId) return null;
  return route.portEvidence.find((entry) => entry.portId === currentPortId) ?? null;
}

export function teachingRouteProgress(
  progress: ClassroomScenarioProgress,
  route: TeachingRoutePathway,
): { visited: number; total: number; complete: boolean } {
  const routePortNames = teachingRoutePortNames(route);
  const visited = routePortNames.filter((portName) => progress.visitedPorts.includes(portName)).length;
  return {
    visited,
    total: routePortNames.length,
    complete: visited >= routePortNames.length,
  };
}

export function routeMarkedSourceCount(
  progress: ClassroomScenarioProgress,
  route: TeachingRoutePathway,
): number {
  return route.sourceCardIds.filter((sourceId) => progress.sourceCardIds.includes(sourceId)).length;
}

export function routeSelectedClaimCount(
  progress: ClassroomScenarioProgress,
  route: TeachingRoutePathway,
): number {
  return route.claimIds.filter((claimId) => progress.claimIds.includes(claimId)).length;
}

export function isTeachingFocusCommodity(
  definition: ClassroomScenarioDefinition,
  commodity: string,
): commodity is Commodity {
  return definition.focusCommodities.includes(commodity as Commodity);
}

export function pathwayProgress(progress: ClassroomScenarioProgress, pathway: ClassroomPathway): number {
  switch (pathway.id) {
    case 'knowledge':
      return progress.knowledgeCommodities.length;
    case 'risk':
      return progress.boughtCommodities.length;
    case 'movement':
      return progress.visitedPorts.length;
    case 'sale':
      return progress.soldCommodities.length;
    case 'source':
      return progress.sourceCardIds.length;
    case 'claim':
      return progress.claimIds.length;
  }
}

export function pathwayComplete(progress: ClassroomScenarioProgress, pathway: ClassroomPathway): boolean {
  return pathwayProgress(progress, pathway) >= pathway.target;
}

export function scenarioReadyForDebrief(
  definition: ClassroomScenarioDefinition,
  progress: ClassroomScenarioProgress,
): boolean {
  return definition.pathways.every((pathway) => pathwayComplete(progress, pathway));
}

export function recordTeachingScenarioEvent(
  definition: ClassroomScenarioDefinition,
  progress: ClassroomScenarioProgress | null,
  event: Omit<TeachingScenarioEvent, 'id'>,
): ClassroomScenarioProgress | null {
  if (!progress?.active || progress.completed) return progress;

  const focusCommodity = event.commodity && isTeachingFocusCommodity(definition, event.commodity)
    ? event.commodity
    : undefined;
  const validRouteEvent = event.type === 'route'
    && event.routeId
    && definition.routePathways.some((route) => route.id === event.routeId)
    && event.routeId !== progress.activeRouteId;
  const shouldRecord = validRouteEvent
    || event.type === 'travel'
    || event.type === 'fraud'
    || event.type === 'source'
    || event.type === 'claim'
    || Boolean(focusCommodity);
  if (!shouldRecord) return progress;

  const next: ClassroomScenarioProgress = {
    ...progress,
    events: [
      ...progress.events,
      { ...event, id: `teaching:${event.day}:${event.type}:${progress.events.length}` },
    ].slice(-20),
  };

  if (event.type === 'travel' && event.portName && !next.visitedPorts.includes(event.portName)) {
    next.visitedPorts = [...next.visitedPorts, event.portName];
  }
  if (focusCommodity && event.type === 'knowledge' && !next.knowledgeCommodities.includes(focusCommodity)) {
    next.knowledgeCommodities = [...next.knowledgeCommodities, focusCommodity];
  }
  if (focusCommodity && event.type === 'buy' && !next.boughtCommodities.includes(focusCommodity)) {
    next.boughtCommodities = [...next.boughtCommodities, focusCommodity];
  }
  if (focusCommodity && event.type === 'sell' && !next.soldCommodities.includes(focusCommodity)) {
    next.soldCommodities = [...next.soldCommodities, focusCommodity];
  }
  if (event.type === 'fraud') {
    next.fraudReveals += 1;
  }
  if (event.type === 'source' && event.sourceCardId && !next.sourceCardIds.includes(event.sourceCardId)) {
    next.sourceCardIds = [...next.sourceCardIds, event.sourceCardId];
  }
  if (event.type === 'claim' && event.claimId && !next.claimIds.includes(event.claimId)) {
    next.claimIds = [...next.claimIds, event.claimId];
  }
  if (validRouteEvent) {
    next.activeRouteId = event.routeId;
  }

  return next;
}

export function selectedTeachingClaims(
  definition: ClassroomScenarioDefinition,
  progress: ClassroomScenarioProgress,
): TeachingClaim[] {
  const wanted = new Set(progress.claimIds);
  return definition.claims.filter((claim) => wanted.has(claim.id));
}

export function buildArgumentReport(
  definition: ClassroomScenarioDefinition,
  progress: ClassroomScenarioProgress,
): ClassroomArgumentReport {
  const route = activeTeachingRoute(definition, progress);
  const claims = selectedTeachingClaims(definition, progress);
  const primaryClaim = claims[0] ?? null;
  const wantedSourceIds = new Set([
    ...(primaryClaim?.sourceCardIds ?? []),
    ...(route?.sourceCardIds ?? []),
  ]);
  const markedSourceIds = new Set(progress.sourceCardIds);
  const allCards = teachingScenarioSourceCards(definition);
  const sourceEvidence = allCards.filter((card) => markedSourceIds.has(card.id));
  const sourceGaps = allCards.filter((card) => wantedSourceIds.has(card.id) && !markedSourceIds.has(card.id));
  const gameplayEvidence = progress.events.filter((event) =>
    event.type === 'knowledge'
    || event.type === 'buy'
    || event.type === 'sell'
    || event.type === 'travel'
    || event.type === 'fraud'
  );
  const limitations = [
    ...(sourceEvidence.length < 2 ? ['Use at least two source cards before treating the argument as supported.'] : []),
    ...(primaryClaim ? [] : ['Select a historical claim before using this as a finished argument.']),
    ...(route ? [] : ['Choose a route pathway so the evidence has a spatial frame.']),
    ...(gameplayEvidence.length === 0 ? ['Add at least one gameplay event: identify, buy, sell, travel, or reveal substitution.'] : []),
  ];

  return {
    title: `${definition.title} Argument Report`,
    thesis: primaryClaim?.claim ?? 'No historical claim selected yet.',
    route: route ? `${route.title}: ${teachingRoutePortNames(route).join(' -> ')}` : 'No route selected.',
    gameplayEvidence,
    sourceEvidence,
    sourceGaps,
    limitations,
  };
}

export function buildEvidenceRubric(
  definition: ClassroomScenarioDefinition,
  progress: ClassroomScenarioProgress,
): EvidenceRubricItem[] {
  const argument = buildArgumentReport(definition, progress);
  const route = activeTeachingRoute(definition, progress);
  const claims = selectedTeachingClaims(definition, progress);
  const primaryClaim = claims[0] ?? null;
  const routeProgress = route ? teachingRouteProgress(progress, route) : null;
  const routeSourceCount = route ? routeMarkedSourceCount(progress, route) : 0;
  const sourceKinds = new Set(argument.sourceEvidence.map((card) => card.kind));
  const claimSourceCount = primaryClaim
    ? primaryClaim.sourceCardIds.filter((sourceId) => progress.sourceCardIds.includes(sourceId)).length
    : 0;

  return [
    {
      id: 'route-frame',
      title: 'Route frame',
      status: routeProgress?.complete ? 'ready' : route ? 'developing' : 'missing',
      detail: route
        ? `${route.title}: ${routeProgress?.visited ?? 0}/${routeProgress?.total ?? route.routePortIds.length} evidence ports reached.`
        : 'No route selected yet.',
    },
    {
      id: 'play-evidence',
      title: 'Evidence from play',
      status: argument.gameplayEvidence.length >= 3 ? 'ready' : argument.gameplayEvidence.length > 0 ? 'developing' : 'missing',
      detail: `${argument.gameplayEvidence.length} identify, trade, travel, or substitution events recorded.`,
    },
    {
      id: 'route-sources',
      title: 'Route source base',
      status: routeSourceCount >= 2 ? 'ready' : routeSourceCount > 0 ? 'developing' : 'missing',
      detail: route ? `${routeSourceCount}/${route.sourceCardIds.length} route sources marked.` : 'Choose a route before source coverage can be judged.',
    },
    {
      id: 'source-balance',
      title: 'Primary/secondary balance',
      status: sourceKinds.has('primary') && sourceKinds.has('secondary')
        ? 'ready'
        : argument.sourceEvidence.length > 0
          ? 'developing'
          : 'missing',
      detail: sourceKinds.size > 0
        ? `Marked source kinds: ${Array.from(sourceKinds).join(', ')}.`
        : 'No source cards marked yet.',
    },
    {
      id: 'claim-support',
      title: 'Claim support',
      status: primaryClaim && claimSourceCount > 0 ? 'ready' : primaryClaim ? 'developing' : 'missing',
      detail: primaryClaim
        ? `${claimSourceCount}/${primaryClaim.sourceCardIds.length} sources marked for "${primaryClaim.title}".`
        : 'No historical claim selected yet.',
    },
    {
      id: 'limits',
      title: 'Limits and gaps',
      status: argument.limitations.length === 0 && argument.sourceGaps.length === 0
        ? 'ready'
        : argument.limitations.length + argument.sourceGaps.length <= 2
          ? 'developing'
          : 'missing',
      detail: argument.limitations.length === 0 && argument.sourceGaps.length === 0
        ? 'No required route or claim gaps remain.'
        : `${argument.limitations.length + argument.sourceGaps.length} gaps still need acknowledgement or evidence.`,
    },
  ];
}

export function buildClaimEvidenceMatrix(
  definition: ClassroomScenarioDefinition,
  progress: ClassroomScenarioProgress,
): ClaimEvidenceMatrixItem[] {
  const route = activeTeachingRoute(definition, progress);
  const selectedClaimIds = new Set(progress.claimIds);
  const routeClaimIds = new Set(route?.claimIds ?? []);
  const routeSourceIds = new Set(route?.sourceCardIds ?? []);
  const sourceCards = teachingScenarioSourceCards(definition);
  const sourceById = new Map(sourceCards.map((card) => [card.id, card]));
  const claims = selectedClaimIds.size > 0
    ? definition.claims.filter((claim) => selectedClaimIds.has(claim.id))
    : teachingRouteClaims(definition, route);

  return claims.map((claim) => {
    const sources = claim.sourceCardIds
      .map((sourceId) => sourceById.get(sourceId))
      .filter((card): card is TeachingSourceCard => Boolean(card))
      .map((card) => ({
        card,
        marked: progress.sourceCardIds.includes(card.id),
        routeSource: routeSourceIds.has(card.id),
      }));
    const markedSourceCount = sources.filter((source) => source.marked).length;
    const primarySourceCount = sources.filter((source) => source.marked && source.card.kind === 'primary').length;
    const secondarySourceCount = sources.filter((source) => source.marked && source.card.kind === 'secondary').length;
    const status: EvidenceRubricStatus = markedSourceCount >= Math.min(2, sources.length)
      ? 'ready'
      : markedSourceCount > 0
        ? 'developing'
        : 'missing';

    return {
      claim,
      selected: selectedClaimIds.has(claim.id),
      routeClaim: routeClaimIds.has(claim.id),
      markedSourceCount,
      totalSourceCount: sources.length,
      primarySourceCount,
      secondarySourceCount,
      status,
      sources,
    };
  });
}

export function buildInstructorPacketReport(definition: ClassroomScenarioDefinition): string {
  return [
    `${definition.title} Instructor Packet`,
    `Suggested duration: ${definition.instructorPacket.durationMinutes} minutes`,
    '',
    'Route pathways:',
    ...definition.routePathways.map((route, index) => {
      const minutes = route.classTime === 'short' ? '20 min' : route.classTime === 'medium' ? '45 min' : '75 min';
      return `${index + 1}. ${minutes}: ${route.title} (${teachingRoutePortNames(route).join(' -> ')}). ${route.teachingUse}`;
    }),
    '',
    'Learning objectives:',
    ...definition.instructorPacket.learningObjectives.map((item, index) => `${index + 1}. ${item}`),
    '',
    'Class flow:',
    ...definition.instructorPacket.classFlow.map((item, index) => `${index + 1}. ${item}`),
    '',
    'Assessment criteria:',
    ...definition.instructorPacket.assessmentCriteria.map((item, index) => `${index + 1}. ${item}`),
    '',
    'Instructor notes:',
    ...definition.instructorPacket.instructorNotes.map((item, index) => `${index + 1}. ${item}`),
  ].join('\n');
}

export function completeTeachingScenario(
  progress: ClassroomScenarioProgress,
  day: number,
): ClassroomScenarioProgress {
  return {
    ...progress,
    active: false,
    completed: true,
    debriefOpen: true,
    completedDay: day,
    events: [
      ...progress.events,
      {
        id: `teaching:${day}:completed:${progress.events.length}`,
        type: 'completed' as const,
        day,
        detail: 'Scenario closed for debrief.',
      },
    ].slice(-20),
  };
}

export function buildClassroomScenarioReport(
  definition: ClassroomScenarioDefinition,
  progress: ClassroomScenarioProgress,
): string {
  const argument = buildArgumentReport(definition, progress);
  const rubric = buildEvidenceRubric(definition, progress);
  const claimMatrix = buildClaimEvidenceMatrix(definition, progress);
  const lines = [
    argument.title,
    '',
    'Thesis:',
    argument.thesis,
    '',
    'Route frame:',
    argument.route,
    '',
    'Evidence from play:',
    ...(argument.gameplayEvidence.length > 0
      ? argument.gameplayEvidence.map((event) => {
        const where = event.portName ? ` at ${event.portName}` : '';
        const commodity = event.commodity ? ` (${event.commodity})` : '';
        return `- Day ${event.day}: ${event.type}${commodity}${where}. ${event.detail}`;
      })
      : ['- No gameplay evidence recorded yet.']),
    '',
    'Source evidence:',
    ...(argument.sourceEvidence.length > 0
      ? argument.sourceEvidence.map((card) => {
        const quote = card.quote ? ` "${card.quote}."` : '';
        const url = card.url ? ` ${card.url}` : '';
        return `- ${card.kind.toUpperCase()}: ${card.title}. ${card.citation}${quote} Question: ${card.analysisQuestion}${url}`;
      })
      : ['- No source cards marked yet.']),
    '',
    'Needed source checks:',
    ...(argument.sourceGaps.length > 0
      ? argument.sourceGaps.map((card) => `- ${card.title}: ${card.analysisQuestion}`)
      : ['- No route or claim source gaps recorded.']),
    '',
    'Limits:',
    ...(argument.limitations.length > 0
      ? argument.limitations.map((item) => `- ${item}`)
      : ['- Argument has a selected claim, route frame, gameplay evidence, and at least two marked source cards.']),
    '',
    'Evidence rubric:',
    ...rubric.map((item) => `- ${item.status.toUpperCase()}: ${item.title}. ${item.detail}`),
    '',
    'Claim evidence matrix:',
    ...(claimMatrix.length > 0
      ? claimMatrix.flatMap((item) => [
        `- ${item.status.toUpperCase()}: ${item.claim.title}. ${item.markedSourceCount}/${item.totalSourceCount} claim sources marked; primary ${item.primarySourceCount}, secondary ${item.secondarySourceCount}.`,
        ...item.sources.map((source) => {
          const marker = source.marked ? '[USED]' : '[MISSING]';
          const routeMarker = source.routeSource ? ' route source' : '';
          return `  ${marker} ${source.card.kind.toUpperCase()}${routeMarker}: ${source.card.title}. ${source.card.citation}`;
        }),
      ])
      : ['- Select a route or claim before claim-source alignment can be checked.']),
    '',
    'Scenario log:',
    `Days: ${progress.startedDay}-${progress.completedDay ?? 'open'}`,
    `Active route: ${activeTeachingRoute(definition, progress)?.title ?? 'none selected'}`,
    `Ports visited: ${progress.visitedPorts.join(', ') || 'none'}`,
    `Knowledge gained: ${progress.knowledgeCommodities.join(', ') || 'none recorded'}`,
    `Focus cargo bought: ${progress.boughtCommodities.join(', ') || 'none recorded'}`,
    `Focus cargo sold: ${progress.soldCommodities.join(', ') || 'none recorded'}`,
    `Fraud or substitution reveals: ${progress.fraudReveals}`,
    `Sources used: ${progress.sourceCardIds.length || 'none recorded'}`,
    `Claims selected: ${selectedTeachingClaims(definition, progress).map((claim) => claim.title).join(', ') || 'none recorded'}`,
    '',
    'Evidence log:',
    ...progress.events.map((event) => {
      const where = event.portName ? ` at ${event.portName}` : '';
      const commodity = event.commodity ? ` (${event.commodity})` : '';
      return `Day ${event.day}: ${event.type}${commodity}${where}. ${event.detail}`;
    }),
    '',
    'Reflection prompts:',
    ...definition.reflectionPrompts.map((prompt, idx) => `${idx + 1}. ${prompt}`),
    '',
    'Historical claims:',
    ...selectedTeachingClaims(definition, progress).map((claim, idx) => {
      const sources = claim.sourceCardIds
        .filter((sourceId) => progress.sourceCardIds.includes(sourceId))
        .join(', ') || 'no marked source yet';
      return `${idx + 1}. ${claim.claim} Sources used: ${sources}.`;
    }),
    '',
    'Route evidence:',
    ...definition.routePathways.map((route, idx) => {
      const routeProgress = teachingRouteProgress(progress, route);
      const sourceCount = routeMarkedSourceCount(progress, route);
      const claimCount = routeSelectedClaimCount(progress, route);
      return `${idx + 1}. ${route.title}: ${teachingRoutePortNames(route).join(' -> ')}. Ports reached ${routeProgress.visited}/${routeProgress.total}; sources marked ${sourceCount}/${route.sourceCardIds.length}; claims selected ${claimCount}/${route.claimIds.length}. ${route.teachingUse}`;
    }),
    ...(progress.reflections.length > 0 ? ['', 'Student notes:', ...progress.reflections.map((note, idx) => `${idx + 1}. ${note}`)] : []),
    '',
    'Source frame:',
    ...teachingScenarioSourceCards(definition).map((card) => {
      const quote = card.quote ? ` "${card.quote}."` : '';
      const context = card.quoteContext ? ` Context: ${card.quoteContext}` : '';
      const question = ` Question: ${card.analysisQuestion}`;
      const used = progress.sourceCardIds.includes(card.id) ? ' [USED]' : '';
      const url = card.url ? ` ${card.url}` : '';
      return `${card.kind.toUpperCase()}${used}: ${card.citation}${quote}${context}${question}${url}`;
    }),
  ];

  return lines.join('\n');
}

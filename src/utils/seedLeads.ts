// Leads seeded at game start. Currently just the opening commission.

import type { Lead, LeadHint } from '../types/leads';
import type { Nationality } from '../store/gameStore';
import type { Commodity, PortTradeRole } from './commodities';
import { ALL_COMMODITIES_FULL, COMMODITY_DEFS, PORT_TRADE_PROFILES, getTradeRole } from './commodities';
import { getReachableWorldPortIds, getWorldPortById } from './worldPorts';

export const STARTER_LEAD_ID = 'starter-first-profit';

type StarterIssuer = {
  name: string;
  role: string;
};

interface StarterLeadContext {
  cargo?: Partial<Record<Commodity, number>>;
}

type StarterCommission = {
  toPortId: string;
  commodity?: Commodity;
  reason: string;
  intelligenceOnly?: boolean;
};

const NON_TRADE_STARTER_GOODS = new Set<Commodity>([
  'Rice',
  'Small Shot',
  'Cannon Shot',
  'Salted Meat',
  'War Rockets',
]);

const STARTER_ISSUERS: Partial<Record<Nationality, StarterIssuer[]>> = {
  English: [
    { name: 'Thomas Elkington', role: 'East India Company agent' },
    { name: 'Nicholas Withers', role: 'company broker' },
  ],
  Portuguese: [
    { name: 'Joao Rodrigues', role: 'Portuguese factor' },
    { name: 'Manuel de Sequeira', role: 'casado broker' },
  ],
  Dutch: [
    { name: 'Hendrik van der Velde', role: 'VOC factor' },
    { name: 'Cornelis van der Meer', role: 'company clerk' },
  ],
  Spanish: [
    { name: 'Diego de Avila', role: 'royal factor' },
    { name: 'Francisco de Mesa', role: 'galleon clerk' },
  ],
  Venetian: [
    { name: 'Marco Bembo', role: 'spice broker' },
    { name: 'Alvise Contarini', role: 'warehouse agent' },
  ],
  Omani: [
    { name: 'Yusuf ibn Salim', role: 'harbor broker' },
    { name: 'Ahmed ibn Rashid', role: 'customs broker' },
  ],
  Chinese: [
    { name: 'Li Wenqing', role: 'licensed merchant' },
    { name: 'Chen Yusheng', role: 'warehouse broker' },
  ],
  Gujarati: [
    { name: 'Abdul Rahim Bohra', role: 'merchant-broker' },
    { name: 'Shantidas Jhaveri', role: 'shroff' },
  ],
  Pirate: [
    { name: 'Marya al-Suqutri', role: 'prize broker' },
    { name: 'Gaspar Nunes', role: 'freebooter agent' },
  ],
};

const STARTER_OVERRIDES: Partial<Record<`${Nationality}:${string}`, StarterCommission>> = {
  'Portuguese:goa': {
    toPortId: 'calicut',
    commodity: 'Black Pepper',
    reason: 'the Malabar brokers set the pepper price before the Estado factors can bargain well',
  },
  'Portuguese:macau': {
    toPortId: 'nagasaki',
    commodity: 'Chinese Porcelain',
    reason: 'the Japan voyage depends on knowing what Chinese goods will clear for silver',
  },
  'Portuguese:malacca': {
    toPortId: 'bantam',
    commodity: 'Cloves',
    reason: 'Bantam pepper and island spices are drawing buyers away from Malacca',
  },
  'Dutch:bantam': {
    toPortId: 'malacca',
    commodity: 'Cloves',
    reason: 'VOC factors need to know how Portuguese Malacca is pricing island spices',
  },
  'Dutch:amsterdam': {
    toPortId: 'lisbon',
    commodity: 'Iron',
    reason: 'Lisbon prices still shape the Cape route calculations',
  },
  'English:london': {
    toPortId: 'jamestown',
    commodity: 'Iron',
    reason: 'the Virginia Company wants stores carried where tobacco and sassafras may answer for them',
  },
  'English:surat': {
    toPortId: 'hormuz',
    commodity: 'Indigo',
    reason: 'the new English factory needs a clean reading of Gulf demand',
  },
  'Spanish:manila': {
    toPortId: 'nagasaki',
    commodity: 'Chinese Porcelain',
    reason: 'silver from Japan is watched closely by Manila brokers',
  },
  'Spanish:havana': {
    toPortId: 'cartagena',
    commodity: 'Tobacco',
    reason: 'fleet officers want a sober price before the next convoy assembles',
  },
  'Venetian:venice': {
    toPortId: 'lisbon',
    reason: 'the spice houses want to know how much Cape-route cargo is weakening the old Levant trade',
    intelligenceOnly: true,
  },
  'Omani:muscat': {
    toPortId: 'mocha',
    commodity: 'Frankincense',
    reason: 'Red Sea buyers are weighing resin and coffee against Gulf freight',
  },
  'Chinese:macau': {
    toPortId: 'nagasaki',
    commodity: 'Chinese Porcelain',
    reason: 'the Nagasaki houses pay in silver when Chinese cargo is well chosen',
  },
  'Chinese:manila': {
    toPortId: 'macau',
    commodity: 'Star Anise',
    reason: 'Sangley merchants need a price check before committing larger cargo',
  },
  'Gujarati:surat': {
    toPortId: 'mocha',
    commodity: 'Indigo',
    reason: 'Arabian brokers are taking cloth-dye cargo against coffee and specie',
  },
  'Gujarati:calicut': {
    toPortId: 'surat',
    commodity: 'Black Pepper',
    reason: 'Gujarati brokers watch the Malabar pepper price from both ends of the coast',
  },
  'Pirate:socotra': {
    toPortId: 'aden',
    reason: 'a quiet report on Aden traffic is safer than showing a prize too early',
    intelligenceOnly: true,
  },
  'Pirate:zanzibar': {
    toPortId: 'mombasa',
    reason: 'the coast is close enough to test without drawing every fort gun',
    intelligenceOnly: true,
  },
};

function stableIndex(key: string, size: number): number {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash) % size;
}

function starterIssuer(faction: Nationality, homePortId: string): StarterIssuer {
  const pool = STARTER_ISSUERS[faction] ?? [
    { name: 'Yusuf ibn Karim', role: 'harbor broker' },
    { name: 'Mansur al-Bazaz', role: 'warehouse agent' },
  ];
  return pool[stableIndex(`${faction}:${homePortId}`, pool.length)];
}

function roleScore(role: PortTradeRole | null): number {
  if (role === 'demands') return 3;
  if (role === 'trades') return 1;
  return 0;
}

function tierScore(commodity: Commodity): number {
  return 6 - COMMODITY_DEFS[commodity].tier;
}

function validOverride(faction: Nationality, homePortId: string): StarterCommission | null {
  const override = STARTER_OVERRIDES[`${faction}:${homePortId}`];
  if (!override) return null;
  if (!getReachableWorldPortIds(homePortId).includes(override.toPortId)) return null;
  if (override.commodity && NON_TRADE_STARTER_GOODS.has(override.commodity)) return null;
  return override;
}

function commodityCandidateScore(
  homePortId: string,
  toPortId: string,
  commodity: Commodity,
  cargo?: Partial<Record<Commodity, number>>,
): number {
  if (NON_TRADE_STARTER_GOODS.has(commodity)) return -1;

  const carried = cargo?.[commodity] ?? 0;
  const homeRole = getTradeRole(homePortId, commodity);
  const toRole = getTradeRole(toPortId, commodity);
  const canSource = carried > 0 || homeRole === 'produces' || homeRole === 'trades';
  const canSell = toRole === 'demands' || toRole === 'trades';
  if (!canSource || !canSell) return -1;

  const sourceScore = carried > 0 ? 4 : homeRole === 'produces' ? 3 : 2;
  return roleScore(toRole) * 100 + sourceScore * 20 + tierScore(commodity) * 6 + Math.min(carried, 8);
}

function bestCommodityForRoute(
  homePortId: string,
  toPortId: string,
  cargo?: Partial<Record<Commodity, number>>,
): { commodity: Commodity; score: number } | null {
  let best: { commodity: Commodity; score: number } | null = null;
  for (const commodity of ALL_COMMODITIES_FULL) {
    const score = commodityCandidateScore(homePortId, toPortId, commodity, cargo);
    if (score < 0) continue;
    if (!best || score > best.score || (score === best.score && commodity < best.commodity)) {
      best = { commodity, score };
    }
  }
  return best;
}

function destinationFallbackScore(portId: string): number {
  const profile = PORT_TRADE_PROFILES[portId];
  if (!profile) return 0;
  const valuableDemand = profile.demands.filter((commodity) => !NON_TRADE_STARTER_GOODS.has(commodity)).length;
  const valuableTrade = profile.trades.filter((commodity) => !NON_TRADE_STARTER_GOODS.has(commodity)).length;
  return valuableDemand * 2 + valuableTrade;
}

function bestDerivedCommission(homePortId: string, cargo?: Partial<Record<Commodity, number>>): StarterCommission | null {
  let best: { toPortId: string; commodity?: Commodity; score: number } | null = null;
  for (const toPortId of getReachableWorldPortIds(homePortId)) {
    const commodity = bestCommodityForRoute(homePortId, toPortId, cargo);
    const score = (commodity?.score ?? 0) + destinationFallbackScore(toPortId);
    if (!best || score > best.score || (score === best.score && toPortId < best.toPortId)) {
      best = { toPortId, commodity: commodity?.commodity, score };
    }
  }

  if (!best) return null;
  return {
    toPortId: best.toPortId,
    commodity: best.commodity,
    reason: best.commodity
      ? 'the price will tell whether this route deserves a larger cargo'
      : 'the house wants a report before risking a larger cargo',
    intelligenceOnly: !best.commodity,
  };
}

function starterCommission(faction: Nationality, homePortId: string, context?: StarterLeadContext): StarterCommission {
  const override = validOverride(faction, homePortId);
  if (override) return override;
  const derived = bestDerivedCommission(homePortId, context?.cargo);
  if (derived) return derived;

  const fallbackDestination = getReachableWorldPortIds(homePortId)[0] ?? homePortId;
  return {
    toPortId: fallbackDestination,
    reason: 'the next harbor is close enough for a first market report',
    intelligenceOnly: true,
  };
}

function instructionBody(
  homePortId: string,
  commission: StarterCommission,
): string {
  const homeName = getWorldPortById(homePortId)?.name ?? homePortId;
  const destinationName = getWorldPortById(commission.toPortId)?.name ?? commission.toPortId;
  if (commission.commodity && !commission.intelligenceOnly) {
    return `Sail from ${homeName} to ${destinationName}. Check the ${commission.commodity} price there, then sell if the margin is sound or report your findings.`;
  }
  return `Sail from ${homeName} to ${destinationName} and report the market conditions before taking on a larger venture.`;
}

function shortInstructionBody(commission: StarterCommission): string {
  const destinationName = getWorldPortById(commission.toPortId)?.name ?? commission.toPortId;
  if (commission.commodity && !commission.intelligenceOnly) {
    return `Check the ${commission.commodity} price at ${destinationName}, then sell if the margin is sound or report your findings.`;
  }
  return `Report the market conditions at ${destinationName} before taking on a larger venture.`;
}

function starterHint(homePortId: string, commission: StarterCommission): LeadHint {
  return {
    title: 'First instructions',
    commodity: commission.commodity,
    fromPort: homePortId,
    toPort: commission.toPortId,
    body: shortInstructionBody(commission),
  };
}

/**
 * Opening commission — auto-added on new game. This is a small, grounded first
 * errand that points the player at one direct sea lane and one existing trade
 * hook without creating a separate quest framework.
 */
export function createStarterLead(
  currentDay: number,
  homePortId: string,
  faction: Nationality,
  context?: StarterLeadContext,
): Lead {
  const issuer = starterIssuer(faction, homePortId);
  const homePortName = getWorldPortById(homePortId)?.name ?? homePortId;
  const commission = starterCommission(faction, homePortId, context);
  const destinationName = getWorldPortById(commission.toPortId)?.name ?? commission.toPortId;
  const hint = starterHint(homePortId, commission);
  const task = instructionBody(homePortId, commission);
  const title = commission.commodity
    ? `${commission.commodity} for ${destinationName}`
    : `Report from ${destinationName}`;

  return {
    id: STARTER_LEAD_ID,
    source: 'governor',
    template: 'commodity',
    title,
    task,
    sourceQuote: `Begin with ${destinationName}. ${commission.reason}.`,
    giverName: `${issuer.name}, ${issuer.role} at ${homePortName}`,
    giverPort: homePortId,
    target: {
      port: commission.toPortId,
      commodity: commission.commodity,
    },
    hint,
    offeredOnDay: currentDay,
    deadlineDay: currentDay + 60,
    reward: faction === 'Pirate'
      ? { gold: 180 }
      : { gold: 180, rep: { faction, amount: 2 } },
    status: 'active',
  };
}

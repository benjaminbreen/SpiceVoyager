import { describe, expect, it } from 'vitest';
import { FACTION_SPAWN_WEIGHTS, type Nationality } from '../store/gameStore';
import { getTradeRole, type Commodity } from '../utils/commodities';
import { canDirectlySail, getWorldPortById } from '../utils/worldPorts';
import { saleResolvesStarterLead } from '../utils/leadResolution';
import { createStarterLead } from '../utils/seedLeads';

const EXCLUDED_STARTER_GOODS = new Set<Commodity>([
  'Rice',
  'Small Shot',
  'Cannon Shot',
  'Salted Meat',
  'War Rockets',
]);

describe('starter commissions', () => {
  it('creates a reachable opening commission for every configured faction start', () => {
    for (const [faction, starts] of Object.entries(FACTION_SPAWN_WEIGHTS) as [Nationality, { portId: string }[]][]) {
      for (const { portId } of starts) {
        const lead = createStarterLead(1, portId, faction);

        expect(lead.id, `${faction}:${portId}`).toBe('starter-first-profit');
        expect(lead.source, `${faction}:${portId}`).toBe('governor');
        expect(lead.title.trim(), `${faction}:${portId}`).not.toBe('');
        expect(lead.task.trim(), `${faction}:${portId}`).not.toBe('');
        expect(lead.giverName.trim(), `${faction}:${portId}`).not.toBe('');
        expect(lead.deadlineDay, `${faction}:${portId}`).toBe(61);
        expect(lead.reward.gold, `${faction}:${portId}`).toBeGreaterThan(0);
        expect(lead.target.port, `${faction}:${portId}`).toBeTruthy();
        expect(getWorldPortById(lead.target.port ?? null), `${faction}:${portId}`).toBeTruthy();
        expect(canDirectlySail(portId, lead.target.port!), `${faction}:${portId}->${lead.target.port}`).toBe(true);
        expect(lead.target.port, `${faction}:${portId}`).not.toBe(portId);
        if (lead.target.commodity) {
          expect(EXCLUDED_STARTER_GOODS.has(lead.target.commodity as Commodity), `${faction}:${portId}`).toBe(false);
          expect(getTradeRole(lead.target.port!, lead.target.commodity as Commodity), `${faction}:${portId}->${lead.target.port} ${lead.target.commodity}`).not.toBeNull();
          expect(getTradeRole(portId, lead.target.commodity as Commodity), `${faction}:${portId} ${lead.target.commodity}`).not.toBeNull();
        }
        expect(lead.hint?.toPort, `${faction}:${portId}`).toBe(lead.target.port);
      }
    }
  });

  it('uses hand-authored anchors for the strongest historical starts', () => {
    const goa = createStarterLead(1, 'goa', 'Portuguese');
    expect(goa.target).toMatchObject({ port: 'calicut', commodity: 'Black Pepper' });

    const surat = createStarterLead(1, 'surat', 'Gujarati');
    expect(surat.target).toMatchObject({ port: 'mocha', commodity: 'Indigo' });

    const macau = createStarterLead(1, 'macau', 'Chinese');
    expect(macau.target).toMatchObject({ port: 'nagasaki', commodity: 'Chinese Porcelain' });
  });

  it('only auto-resolves a target-specific starter sale at the target port', () => {
    const lead = createStarterLead(1, 'goa', 'Portuguese');

    expect(saleResolvesStarterLead(lead, {
      commodity: 'Black Pepper',
      amount: 1,
      sellPort: 'calicut',
      acquiredPort: 'goa',
      netProfit: 12,
    })).toBe(true);

    expect(saleResolvesStarterLead(lead, {
      commodity: 'Black Pepper',
      amount: 1,
      sellPort: 'surat',
      acquiredPort: 'goa',
      netProfit: 12,
    })).toBe(false);

    expect(saleResolvesStarterLead(lead, {
      commodity: 'Cardamom',
      amount: 1,
      sellPort: 'calicut',
      acquiredPort: 'goa',
      netProfit: 12,
    })).toBe(false);
  });
});

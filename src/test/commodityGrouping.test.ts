import { describe, expect, it } from 'vitest';
import {
  ALL_COMMODITIES_FULL,
  COMMODITIES_BY_GROUP,
  COMMODITY_GROUPS,
  CORE_TRADE_COMMODITIES,
  getCommodityGroup,
  type Commodity,
} from '../utils/commodities';
import { calculateCargoWeight, cargoUnitWeight } from '../utils/cargoWeight';

describe('commodity grouping', () => {
  it('assigns every cargo-tracked commodity to exactly one display group', () => {
    const grouped = Object.values(COMMODITIES_BY_GROUP).flat();
    const groupedSet = new Set(grouped);

    expect(groupedSet.size).toBe(grouped.length);
    expect(groupedSet).toEqual(new Set(ALL_COMMODITIES_FULL));
    expect(Object.keys(COMMODITY_GROUPS).sort()).toEqual([...ALL_COMMODITIES_FULL].sort());
  });

  it('keeps the core trade catalog focused at 30 goods', () => {
    expect(CORE_TRADE_COMMODITIES).toHaveLength(30);
    expect(getCommodityGroup('Black Pepper')).toBe('coreTrade');
    expect(getCommodityGroup('Lapis de Goa')).toBe('coreTrade');
    expect(getCommodityGroup('Theriac')).toBe('regionalSpecial');
  });

  it('keeps support and hunting goods outside normal hold weight where appropriate', () => {
    expect(getCommodityGroup('Small Shot')).toBe('support');
    expect(getCommodityGroup('Cannon Shot')).toBe('support');
    expect(getCommodityGroup('War Rockets')).toBe('support');
    expect(getCommodityGroup('Salted Meat')).toBe('hunting');
    expect(cargoUnitWeight('Small Shot')).toBe(0);
    expect(cargoUnitWeight('Cannon Shot')).toBe(0);
    expect(cargoUnitWeight('War Rockets')).toBe(0);

    const cargo = {
      'Small Shot': 20,
      'Cannon Shot': 10,
      'Black Pepper': 3,
    } as Partial<Record<Commodity, number>>;

    expect(calculateCargoWeight(cargo)).toBe(3);
  });
});


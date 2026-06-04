import { describe, expect, it } from 'vitest';
import {
  activeTeachingRoute,
  CLASSROOM_SCENARIOS,
  createClassroomScenarioProgress,
  currentTeachingRoutePortEvidence,
  nextTeachingRoutePortId,
  recordTeachingScenarioEvent,
  teachingRouteSourceCards,
  teachingScenarioSourceCards,
} from '../utils/teachingScenario';

describe('teachingScenario', () => {
  it('keeps classroom mode focused on one source-backed route', () => {
    const definition = CLASSROOM_SCENARIOS['drugs-trust-trade-1612'];
    const route = definition.routePathways.find((entry) => entry.id === 'red-sea-coffee')!;
    const sources = teachingRouteSourceCards(definition, route);

    expect(definition.title).toBe('Drugs, Trust, and Trade, 1612');
    expect(route.routePortIds).toEqual(['goa', 'surat', 'mocha']);
    expect(route.portEvidence).toHaveLength(route.routePortIds.length);
    expect(sources.map((source) => source.id)).toEqual([
      'rauwolf-coffee-chaube',
      'alpini-coffee-botany',
      'cook-accurate-information',
      'breen-intoxicants-frame',
    ]);
    expect(sources.some((source) => source.kind === 'primary')).toBe(true);
    expect(sources.every((source) => source.citation.length > 20)).toBe(true);
    expect(sources.filter((source) => source.kind === 'primary').every((source) => source.excerpt || source.quote)).toBe(true);
    expect(sources.filter((source) => source.kind === 'primary').every((source) => source.sourceTextUrl)).toBe(true);
  });

  it('tracks route travel and source reading without grading state', () => {
    const definition = CLASSROOM_SCENARIOS['drugs-trust-trade-1612'];
    const route = definition.routePathways.find((entry) => entry.id === 'red-sea-coffee')!;
    let progress = createClassroomScenarioProgress(definition.id, 1, 'Goa');

    progress = recordTeachingScenarioEvent(definition, progress, {
      type: 'route',
      day: 1,
      portName: 'Goa',
      detail: 'Selected the Red Sea coffee route.',
      routeId: route.id,
    })!;
    progress = recordTeachingScenarioEvent(definition, progress, {
      type: 'travel',
      day: 8,
      portName: 'Surat',
      detail: 'Reached Surat.',
    })!;
    progress = recordTeachingScenarioEvent(definition, progress, {
      type: 'source',
      day: 8,
      detail: 'Read Rauwolf on coffee.',
      sourceCardId: 'rauwolf-coffee-chaube',
    })!;

    expect(activeTeachingRoute(definition, progress)?.id).toBe('red-sea-coffee');
    expect(progress.visitedPorts).toEqual(['Goa', 'Surat']);
    expect(progress.sourceCardIds).toEqual(['rauwolf-coffee-chaube']);
    expect(progress.claimIds).toEqual([]);
    expect(nextTeachingRoutePortId(route, 'surat', progress.visitedPorts)).toBe('mocha');
    expect(currentTeachingRoutePortEvidence(route, 'mocha')?.focus).toBe('Stimulant, remedy, and route');
  });

  it('defines source packet entries with full-source links', () => {
    const definition = CLASSROOM_SCENARIOS['drugs-trust-trade-1612'];
    const sources = teachingScenarioSourceCards(definition);
    const coffee = sources.find((source) => source.id === 'rauwolf-coffee-chaube');
    const camphor = sources.find((source) => source.id === 'orta-camphor-fraud');

    expect(coffee?.url).toBeTruthy();
    expect(coffee?.sourceTextUrl).toBe('/sources/teaching/coffee-treatise-1791.txt');
    expect(coffee?.excerpt).toContain('almost as black as ink');
    expect(camphor?.url).toBeTruthy();
    expect(camphor?.sourceTextUrl).toBe('/sources/teaching/orta-colloquies-1913.txt');
    expect(camphor?.excerpt).toContain('camphor of Borneo');
  });
});

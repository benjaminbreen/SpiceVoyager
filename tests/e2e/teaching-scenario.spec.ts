import { expect, test, type Page } from '@playwright/test';

const TEST_WORLD_URL = '/?testMode=1&fastWorld=1&skipOpening=1&showPerformance=1&seed=1612&port=goa&time=9';

async function bootTestWorld(page: Page) {
  await page.goto(TEST_WORLD_URL);
  await page.waitForFunction(
    () => Boolean(window.__SPICE_VOYAGER_TEST__),
    null,
    { timeout: 30_000 },
  );
}

async function seedActiveClassroomScenario(page: Page, overrides = {}) {
  await page.evaluate((extra) => {
    const api = window.__SPICE_VOYAGER_TEST__!;
    api.setState({
      activeCrewTrouble: null,
      currentWorldPortId: 'goa',
      classroomScenario: {
        id: 'drugs-trust-trade-1612',
        active: true,
        completed: false,
        debriefOpen: false,
        startedDay: 1,
        activeRouteId: 'red-sea-coffee',
        visitedPorts: ['Goa'],
        knowledgeCommodities: [],
        boughtCommodities: [],
        soldCommodities: [],
        fraudReveals: 0,
        sourceCardIds: [],
        claimIds: [],
        reflections: [],
        events: [{
          id: 'e2e-class-start',
          type: 'started',
          day: 1,
          portName: 'Goa',
          detail: 'Scenario opened at Goa.',
        }],
        ...extra,
      },
      paused: false,
    });
  }, overrides);
}

test('class notebook cannot start or reset a live game', async ({ page }) => {
  await bootTestWorld(page);

  await page.getByTitle('Class scenario').click();
  await expect(page.getByTestId('classroom-scenario-panel')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('class-notebook-start')).toContainText('Choose Classroom Mode from the opening screen.');
  await expect(page.getByTestId('start-selected-class-route')).toHaveCount(0);
  await expect(page.getByText('Instructor Notes')).toHaveCount(0);
});

test('active class notebook shows route, sources, and notes without rubric UI', async ({ page }) => {
  await bootTestWorld(page);
  await seedActiveClassroomScenario(page);

  await page.getByTitle('Class scenario').click();
  const panel = page.getByTestId('classroom-scenario-panel');
  await expect(panel).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('class-notebook-active')).toBeVisible();
  await expect(page.getByText('Red Sea coffee')).toBeVisible();
  await expect(page.getByText('Next evidence port: Surat.')).toBeVisible();
  await expect(page.getByTestId('route-itinerary-map')).toBeVisible();

  await page.getByRole('button', { name: 'sources' }).click();
  await expect(page.getByTestId('class-notebook-sources')).toBeVisible();
  await expect(page.getByTestId('source-reader')).toContainText('Coffee as public drink and remedy');
  await expect(page.getByTestId('source-reader')).toContainText('Key Passage');
  await expect(page.getByTestId('source-reader')).toContainText('almost as black as ink');
  await expect(page.getByTestId('source-reader')).toContainText('Full Source Text');
  await expect(page.getByTestId('full-source-text')).toContainText('Leonhart Rauwolff');
  await page.getByRole('button', { name: 'Mark Read' }).click();

  const sourceState = await page.evaluate(() => window.__SPICE_VOYAGER_TEST__!.getState().classroomScenario?.sourceCardIds ?? []);
  expect(sourceState).toContain('rauwolf-coffee-chaube');

  await page.getByRole('button', { name: 'notes' }).click();
  await page.getByTestId('class-notes-textarea').fill('Coffee is both observed practice and medical claim.');
  await page.getByRole('button', { name: 'Save Note' }).dispatchEvent('click');
  await expect(page.getByText('Coffee is both observed practice and medical claim.')).toBeVisible();

  await expect(page.getByText('Evidence Rubric')).toHaveCount(0);
  await expect(page.getByText('Claim Evidence Matrix')).toHaveCount(0);
  await expect(page.getByText('Argument Draft')).toHaveCount(0);
  await expect(page.getByText('Copy Report')).toHaveCount(0);

  const box = await panel.boundingBox();
  const viewport = page.viewportSize();
  expect(box).not.toBeNull();
  expect(viewport).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewport!.width + 1);
  expect(box!.y + box!.height).toBeLessThanOrEqual(viewport!.height + 1);
});

test('selected class route appears on the world map and selects the next port', async ({ page }) => {
  await bootTestWorld(page);
  await seedActiveClassroomScenario(page);

  await page.evaluate(() => window.__SPICE_VOYAGER_TEST__!.openWorldMap());

  await expect(page.getByTestId('world-map-modal')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('world-map-class-route')).toBeVisible();
  await expect(page.getByText('Red Sea coffee')).toBeVisible();
  await expect(page.getByText('Next evidence port: Surat.')).toBeVisible();

  const nextRouteButton = page.getByTestId('world-map-class-route-next');
  await expect(nextRouteButton).toHaveText('Select Next Port');
  await expect(nextRouteButton).toBeEnabled();
  await nextRouteButton.click();
  await expect(page.getByTestId('world-route-port-surat')).toHaveAttribute('aria-selected', 'true');
});

test('port modal does not inject class route evidence into place tabs', async ({ page }) => {
  await bootTestWorld(page);

  await page.evaluate(() => {
    const api = window.__SPICE_VOYAGER_TEST__!;
    const state = api.getState();
    const port = (state.ports.find((entry) => entry.id === 'goa') ?? {
      id: 'goa',
      name: 'Goa',
      culture: 'European',
      scale: 'Huge',
      position: [0, 0, 0],
      inventory: {},
      baseInventory: {},
      basePrices: {},
      prices: {},
      buildings: [],
    }) as typeof state.ports[number];
    api.setState({
      activeCrewTrouble: null,
      currentWorldPortId: 'goa',
      activePort: port,
      classroomScenario: {
        id: 'drugs-trust-trade-1612',
        active: true,
        completed: false,
        debriefOpen: false,
        startedDay: 1,
        activeRouteId: 'red-sea-coffee',
        visitedPorts: ['Goa'],
        knowledgeCommodities: [],
        boughtCommodities: [],
        soldCommodities: [],
        fraudReveals: 0,
        sourceCardIds: [],
        claimIds: [],
        reflections: [],
        events: [],
      },
      paused: false,
    });
  });

  await expect(page.getByTestId('port-modal')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('port-class-evidence')).toHaveCount(0);
});

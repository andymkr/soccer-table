import { createPinia, setActivePinia } from 'pinia'
import PrimeVue from 'primevue/config'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import type {
  AppState,
  League,
  Match,
  RandomTiebreakerLock,
  Season,
} from '@/domain/models'
import { persistenceService } from '@/services/storage'
import { useLeagueStore } from '@/stores/league'

import SeasonTableView from './SeasonTableView.vue'

const DestinationView = { template: '<h1>Destination</h1>' }

describe('season table view', () => {
  let state: AppState
  const originalInnerWidth = window.innerWidth

  beforeEach(() => {
    setViewportWidth(2560)
    state = { leagues: [createLeague()], seasons: [createSeason()] }
    vi.spyOn(persistenceService, 'load').mockImplementation(() =>
      cloneState(state),
    )
  })

  afterEach(() => {
    cleanup()
    setViewportWidth(originalInnerWidth)
    vi.restoreAllMocks()
  })

  /**
   * GIVEN a season with played and unplayed fixtures
   * WHEN its standings page opens in Overall mode
   * THEN the required columns, ranked statistics, and two-decimal average are shown
   */
  it('renders the complete standings column set and overall values', async () => {
    await renderView()

    expect(
      screen.getAllByRole('columnheader').map((header) => header.textContent),
    ).toEqual(['POS', 'Team', 'PLD', 'W', 'D', 'L', 'SF', 'SA', 'SD', 'PTS'])
    expect(rowText('Northside FC')).toBe('1Northside FC21105324')
    expect(rowText('City Rovers')).toBe('2City Rovers10102201')
    expect(rowText('Riverside United')).toBe('3Riverside United100113-20')
    expect(screen.getByText('Average total:').parentElement).toHaveTextContent(
      'Average total:4.00',
    )
    expect(
      screen.getByRole('region', { name: 'Scrollable standings table' }),
    ).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('table')).toHaveAccessibleName('Season standings')
    expect(screen.getByRole('table')).toHaveTextContent(
      'Overall standings for 2026/27',
    )
  })

  /**
   * GIVEN results with different home and away performance
   * WHEN the user switches from Overall to Home only and Away only
   * THEN every visible statistic and average is recalculated for the active mode
   */
  it('switches between independently filtered home and away tables', async () => {
    await renderView()

    await fireEvent.click(screen.getByRole('button', { name: 'Home only' }))
    expect(screen.getByRole('button', { name: 'Home only' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Home only' })).toHaveAttribute(
      'aria-controls',
      'season-standings-tables',
    )
    expect(rowText('Northside FC')).toBe('1Northside FC11003123')
    expect(rowText('Riverside United')).toBe('3Riverside United00000000')
    expect(screen.getByText('Average total:').parentElement).toHaveTextContent(
      'Average total:5.00',
    )

    await fireEvent.click(screen.getByRole('button', { name: 'Away only' }))
    expect(rowText('Northside FC')).toBe('1Northside FC10102201')
    expect(rowText('Riverside United')).toBe('3Riverside United100113-20')
    expect(screen.getByText('Average total:').parentElement).toHaveTextContent(
      'Average total:3.00',
    )
  })

  /**
   * GIVEN an incomplete season where every team remains fully tied
   * WHEN standings are rendered before the final fixture is played
   * THEN teams share position 1 and the no-results average is N/A
   */
  it('renders shared competition positions while the season is incomplete', async () => {
    state.seasons = [createSeason({ matches: [] })]
    await renderView()

    expect(rowText('Northside FC')).toMatch(/^1Northside FC/)
    expect(rowText('Riverside United')).toMatch(/^1Riverside United/)
    expect(rowText('City Rovers')).toMatch(/^1City Rovers/)
    expect(screen.getByText('Average total:').parentElement).toHaveTextContent(
      'Average total:N/A',
    )
  })

  /**
   * GIVEN a completed season whose fully tied teams have a persisted random order
   * WHEN the final standings are rendered
   * THEN the locked order is reused and positions become unique
   */
  it('renders the locked final order for a completed season', async () => {
    const lock: RandomTiebreakerLock = {
      mode: 'overall',
      teamIds: ['team-1', 'team-2'],
      orderedTeamIds: ['team-2', 'team-1'],
    }
    state.seasons = [
      createSeason({
        teams: [
          { id: 'team-1', name: 'Northside FC' },
          { id: 'team-2', name: 'Riverside United' },
        ],
        matches: [
          createMatch({
            homeTeamId: 'team-1',
            awayTeamId: 'team-2',
            homeScore: 0,
            awayScore: 0,
          }),
        ],
        randomTiebreakerLocks: [lock],
      }),
    ]
    await renderView()

    const bodyRows = screen.getAllByRole('row').slice(1)
    expect(bodyRows.map((row) => row.textContent)).toEqual([
      '1Riverside United10100001',
      '2Northside FC10100001',
    ])
  })

  /**
   * GIVEN standings rosters around every column threshold and with even and uneven splits
   * WHEN the standings page renders each roster
   * THEN it creates balanced contiguous table segments in left-to-right reading order
   */
  it.each([
    { teamCount: 14, expectedSizes: [14] },
    { teamCount: 20, expectedSizes: [20] },
    { teamCount: 21, expectedSizes: [11, 10] },
    { teamCount: 24, expectedSizes: [12, 12] },
    { teamCount: 40, expectedSizes: [20, 20] },
    { teamCount: 41, expectedSizes: [14, 14, 13] },
    { teamCount: 64, expectedSizes: [22, 21, 21] },
  ])(
    'splits $teamCount teams into $expectedSizes standings rows',
    async ({ teamCount, expectedSizes }) => {
      state.seasons = [
        createSeason({
          teams: createTeams(teamCount),
          matches: [],
        }),
      ]
      await renderView()

      const tables = screen.getAllByRole('table', {
        name: 'Season standings',
      })
      expect(tables).toHaveLength(expectedSizes.length)
      expect(
        tables.map((table) => within(table).getAllByRole('rowheader').length),
      ).toEqual(expectedSizes)
      expect(
        tables.flatMap((table) =>
          within(table)
            .getAllByRole('rowheader')
            .map((cell) => cell.textContent),
        ),
      ).toEqual(createTeams(teamCount).map((team) => team.name))
      expect(screen.getAllByRole('columnheader')).toHaveLength(
        expectedSizes.length * 10,
      )
    },
  )

  /**
   * GIVEN a roster that uses multiple standings columns on a wide viewport
   * WHEN the viewport narrows until only one table fits
   * THEN the rows recombine into one continuous table with one column-header row
   */
  it.each([21, 24, 41, 64])(
    'recombines %i standings rows into one narrow table without an intermediate header',
    async (teamCount) => {
      state.seasons = [
        createSeason({
          teams: createTeams(teamCount),
          matches: [],
        }),
      ]
      await renderView()

      expect(
        screen.getAllByRole('table', { name: 'Season standings' }),
      ).toHaveLength(teamCount <= 40 ? 2 : 3)

      setViewportWidth(1024)
      fireEvent(window, new Event('resize'))

      await waitFor(() => {
        expect(
          screen.getAllByRole('table', { name: 'Season standings' }),
        ).toHaveLength(1)
      })
      expect(screen.getAllByRole('columnheader')).toHaveLength(10)
      expect(screen.getAllByRole('rowheader')).toHaveLength(teamCount)
    },
  )

  /**
   * GIVEN a 41- or 64-team roster whose intended three columns do not all fit
   * WHEN the viewport has room for exactly two standings tables
   * THEN the rankings are recombined into two balanced contiguous ranges
   */
  it.each([
    { teamCount: 41, expectedSizes: [21, 20] },
    { teamCount: 64, expectedSizes: [32, 32] },
  ])(
    'recombines $teamCount standings rows into two fitting ranges',
    async ({ teamCount, expectedSizes }) => {
      setViewportWidth(1440)
      state.seasons = [
        createSeason({
          teams: createTeams(teamCount),
          matches: [],
        }),
      ]
      await renderView()

      const tables = screen.getAllByRole('table', {
        name: 'Season standings',
      })
      expect(
        tables.map((table) => within(table).getAllByRole('rowheader').length),
      ).toEqual(expectedSizes)
      expect(
        tables.flatMap((table) =>
          within(table)
            .getAllByRole('rowheader')
            .map((cell) => cell.textContent),
        ),
      ).toEqual(createTeams(teamCount).map((team) => team.name))
    },
  )
})

async function renderView(
  path = '/leagues/league-1/seasons/season-1/table',
): Promise<void> {
  const pinia = createPinia()
  setActivePinia(pinia)
  useLeagueStore().load()

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'dashboard', component: DestinationView },
      {
        path: '/leagues/:leagueId/seasons/:seasonId',
        name: 'season-overview',
        component: DestinationView,
      },
      {
        path: '/leagues/:leagueId/seasons/:seasonId/table',
        name: 'season-table',
        component: SeasonTableView,
      },
    ],
  })
  await router.push(path)
  await router.isReady()

  render(SeasonTableView, {
    global: { plugins: [pinia, router, PrimeVue] },
  })
}

function rowText(teamName: string): string {
  return within(screen.getByRole('row', { name: new RegExp(teamName) }))
    .getByRole('rowheader')
    .closest('tr')!.textContent!
}

function createLeague(): League {
  return {
    id: 'league-1',
    name: 'Premier League',
    createdAt: '2026-07-13T10:00:00.000Z',
    updatedAt: '2026-07-13T10:00:00.000Z',
  }
}

function createSeason(overrides: Partial<Season> = {}): Season {
  return {
    id: 'season-1',
    leagueId: 'league-1',
    name: '2026/27',
    teams: [
      { id: 'team-1', name: 'Northside FC' },
      { id: 'team-2', name: 'Riverside United' },
      { id: 'team-3', name: 'City Rovers' },
    ],
    matches: [
      createMatch({
        id: 'match-1',
        homeTeamId: 'team-1',
        awayTeamId: 'team-2',
        homeScore: 3,
        awayScore: 1,
      }),
      createMatch({
        id: 'match-2',
        homeTeamId: 'team-3',
        awayTeamId: 'team-1',
        homeScore: 2,
        awayScore: 2,
      }),
      createMatch({
        id: 'match-3',
        homeTeamId: 'team-2',
        awayTeamId: 'team-3',
      }),
    ],
    legCount: 1,
    randomTiebreakerLocks: [],
    createdAt: '2026-07-13T10:00:00.000Z',
    updatedAt: '2026-07-13T10:00:00.000Z',
    ...overrides,
  }
}

function createTeams(count: number): Season['teams'] {
  return Array.from({ length: count }, (_, index) => ({
    id: `threshold-team-${String(index + 1).padStart(2, '0')}`,
    name: `Threshold Team ${String(index + 1).padStart(2, '0')}`,
  }))
}

function createMatch(overrides: Partial<Match> = {}): Match {
  return {
    id: 'match',
    leg: 1,
    round: 1,
    homeTeamId: 'team-1',
    awayTeamId: 'team-2',
    homeScore: null,
    awayScore: null,
    homeYellowCards: 0,
    awayYellowCards: 0,
    homeRedCards: 0,
    awayRedCards: 0,
    ...overrides,
  }
}

function cloneState(source: AppState): AppState {
  return JSON.parse(JSON.stringify(source)) as AppState
}

function setViewportWidth(width: number): void {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    value: width,
  })
}

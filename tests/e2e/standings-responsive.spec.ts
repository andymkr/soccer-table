import { expect, test } from '@playwright/test'

const STORAGE_KEY = 'round-robin-tournament-manager:v1'
const NOW = '2026-12-02T00:00:00.000Z'

for (const teamCount of [21, 24, 41, 64]) {
  test.describe(`${teamCount}-team responsive standings`, () => {
    test.beforeEach(async ({ context }) => {
      await context.addInitScript(
        ({ count, now, storageKey }) => {
          const teams = Array.from({ length: count }, (_, index) => ({
            id: `team-${index + 1}`,
            name: `Team ${String(index + 1).padStart(2, '0')}`,
          }))

          localStorage.setItem(
            storageKey,
            JSON.stringify({
              version: 1,
              state: {
                leagues: [
                  {
                    id: 'league-responsive',
                    name: 'Responsive League',
                    createdAt: now,
                    updatedAt: now,
                  },
                ],
                seasons: [
                  {
                    id: 'season-responsive',
                    leagueId: 'league-responsive',
                    name: '2026/27',
                    teams,
                    matches: [],
                    legCount: 1,
                    randomTiebreakerLocks: [],
                    createdAt: now,
                    updatedAt: now,
                  },
                ],
              },
            }),
          )
        },
        { count: teamCount, now: NOW, storageKey: STORAGE_KEY },
      )
    })

    /**
     * GIVEN standings that use multiple columns whenever enough width is available
     * WHEN the viewport crosses the wide, intermediate, and narrow fit thresholds
     * THEN tables recombine without repeated headers, misalignment, or page overflow
     */
    test('recombines only when the intended table columns do not fit', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 2560, height: 900 })
      await page.goto(
        '/leagues/league-responsive/seasons/season-responsive/table',
      )

      await expectResponsiveLayout(
        page,
        teamCount <= 40 ? 2 : 3,
        teamCount,
        false,
      )

      if (teamCount > 40) {
        await page.setViewportSize({ width: 1440, height: 900 })
        await expectResponsiveLayout(page, 2, teamCount, false)
      }

      await page.setViewportSize({ width: 1024, height: 900 })
      await expectResponsiveLayout(page, 1, teamCount, false)

      await page.setViewportSize({ width: 375, height: 812 })
      await expectResponsiveLayout(page, 1, teamCount, true)
    })
  })
}

async function expectResponsiveLayout(
  page: import('@playwright/test').Page,
  expectedTableCount: number,
  expectedRowCount: number,
  expectSegmentScroll: boolean,
): Promise<void> {
  const tables = page.getByRole('table', { name: 'Season standings' })
  await expect(tables).toHaveCount(expectedTableCount)
  await expect(page.getByRole('columnheader')).toHaveCount(
    expectedTableCount * 10,
  )
  await expect(page.getByRole('rowheader')).toHaveCount(expectedRowCount)

  const geometry = await page.evaluate(() => {
    const board = document.querySelector('.standings-board')
    const header = document.querySelector('.page-header')
    const boardRect = board?.getBoundingClientRect()
    const headerRect = header?.getBoundingClientRect()

    return {
      boardLeft: boardRect?.left,
      boardWidth: boardRect?.width,
      hasPageOverflow:
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
      headerLeft: headerRect?.left,
      headerWidth: headerRect?.width,
      segmentScroll: Array.from(
        document.querySelectorAll<HTMLElement>('.table-scroll'),
      ).map((segment) => ({
        clientWidth: segment.clientWidth,
        overflowX: getComputedStyle(segment).overflowX,
        scrollWidth: segment.scrollWidth,
      })),
    }
  })

  expect(geometry.hasPageOverflow).toBe(false)
  expect(geometry.headerLeft).toBeCloseTo(geometry.boardLeft ?? 0, 0)
  expect(geometry.headerWidth).toBeCloseTo(geometry.boardWidth ?? 0, 0)
  expect(
    geometry.segmentScroll.every(({ overflowX, scrollWidth, clientWidth }) =>
      expectSegmentScroll
        ? overflowX === 'auto' && scrollWidth > clientWidth
        : overflowX === 'clip' && scrollWidth <= clientWidth,
    ),
  ).toBe(true)
}

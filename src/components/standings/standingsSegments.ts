import type { StandingsRow } from '@/domain/standings'

export interface StandingsSegment {
  endPosition: number
  rows: StandingsRow[]
  startPosition: number
}

export const STANDINGS_SEGMENT_WIDTH_PX = 648

const DESKTOP_PAGE_GUTTER_PX = 64
const MOBILE_PAGE_GUTTER_PX = 32
const MOBILE_GUTTER_BREAKPOINT_PX = 640
const SEGMENT_DIVIDER_WIDTH_PX = 1

export function getStandingsSegmentCount(teamCount: number): number {
  if (teamCount <= 20) return 1
  if (teamCount <= 40) return 2
  return 3
}

export function getResponsiveStandingsSegmentCount(
  teamCount: number,
  viewportWidth: number,
): number {
  const intendedCount = getStandingsSegmentCount(teamCount)
  const pageGutter =
    viewportWidth <= MOBILE_GUTTER_BREAKPOINT_PX
      ? MOBILE_PAGE_GUTTER_PX
      : DESKTOP_PAGE_GUTTER_PX
  const availableWidth = Math.max(0, viewportWidth - pageGutter)
  const fittingCount = Math.max(
    1,
    Math.floor(
      (availableWidth + SEGMENT_DIVIDER_WIDTH_PX) /
        (STANDINGS_SEGMENT_WIDTH_PX + SEGMENT_DIVIDER_WIDTH_PX),
    ),
  )

  return Math.min(intendedCount, fittingCount)
}

export function splitStandingsRows(
  rows: readonly StandingsRow[],
  requestedSegmentCount = getStandingsSegmentCount(rows.length),
): StandingsSegment[] {
  const segmentCount = Math.max(
    1,
    Math.min(requestedSegmentCount, getStandingsSegmentCount(rows.length)),
  )
  const baseSize = Math.floor(rows.length / segmentCount)
  const remainder = rows.length % segmentCount
  let start = 0

  return Array.from({ length: segmentCount }, (_, segmentIndex) => {
    const size = baseSize + (segmentIndex < remainder ? 1 : 0)
    const segmentRows = rows.slice(start, start + size)
    const startPosition = start + 1
    start += size

    return {
      endPosition: start,
      rows: segmentRows,
      startPosition,
    }
  })
}

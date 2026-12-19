export const BOARD_COLS = 10
export const BOARD_ROWS = 20

export const LINES_PER_LEVEL = 10
export const LINE_CLEAR_SCORES = [0, 100, 300, 500, 800] as const

export const BASE_DROP_INTERVAL = 1000
export const MIN_DROP_INTERVAL = 80
export const DROP_INTERVAL_STEP = 90

export function getDropInterval(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level))
  return Math.max(
    MIN_DROP_INTERVAL,
    BASE_DROP_INTERVAL - (safeLevel - 1) * DROP_INTERVAL_STEP,
  )
}

export function getLevelForLines(lines: number): number {
  return Math.floor(Math.max(0, lines) / LINES_PER_LEVEL) + 1
}

export interface WallKickOffset {
  dx: number
  dy: number
}

export const WALL_KICKS: readonly WallKickOffset[] = [
  { dx: 0, dy: 0 },
  { dx: -1, dy: 0 },
  { dx: 1, dy: 0 },
  { dx: -2, dy: 0 },
  { dx: 2, dy: 0 },
  { dx: 0, dy: -1 },
  { dx: -1, dy: -1 },
  { dx: 1, dy: -1 },
]

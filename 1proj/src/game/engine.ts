import {
  BOARD_COLS,
  BOARD_ROWS,
  LINE_CLEAR_SCORES,
  WALL_KICKS,
  getLevelForLines,
} from './constants'
import {
  TETROMINO_TYPES,
  getPieceMatrix,
  getSpawnPosition,
  type TetrominoType,
} from './tetrominoes'
import type { ActivePiece, Board, CellValue, GameState } from './types'

type RandomSource = () => number

export function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_ROWS }, () =>
    Array<CellValue>(BOARD_COLS).fill(null),
  )
}

export function shuffle<T>(items: readonly T[], random: RandomSource = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    const tmp = result[i]
    result[i] = result[j]
    result[j] = tmp
  }
  return result
}

export function createBag(random: RandomSource = Math.random): TetrominoType[] {
  return shuffle(TETROMINO_TYPES, random)
}

function drawFromBag(
  bag: readonly TetrominoType[],
  random: RandomSource,
): { type: TetrominoType; bag: TetrominoType[] } {
  const nextBag = bag.length > 0 ? [...bag] : createBag(random)
  const type = nextBag.pop() as TetrominoType
  return { type, bag: nextBag }
}

export function spawnPiece(type: TetrominoType): ActivePiece {
  return {
    type,
    rotation: 0,
    position: getSpawnPosition(type),
  }
}

export function collides(board: Board, piece: ActivePiece): boolean {
  const matrix = getPieceMatrix(piece.type, piece.rotation)
  for (let row = 0; row < matrix.length; row += 1) {
    for (let col = 0; col < matrix[row].length; col += 1) {
      if (!matrix[row][col]) continue
      const x = piece.position.x + col
      const y = piece.position.y + row
      if (x < 0 || x >= BOARD_COLS || y >= BOARD_ROWS) return true
      if (y >= 0 && board[y][x] !== null) return true
    }
  }
  return false
}

export function createInitialState(random: RandomSource = Math.random): GameState {
  const first = drawFromBag(createBag(random), random)
  return {
    board: createEmptyBoard(),
    active: null,
    next: first.type,
    bag: first.bag,
    score: 0,
    level: 1,
    lines: 0,
    status: 'idle',
  }
}

export function createNewGame(random: RandomSource = Math.random): GameState {
  const first = drawFromBag(createBag(random), random)
  const second = drawFromBag(first.bag, random)
  const board = createEmptyBoard()
  const active = spawnPiece(first.type)
  const base: GameState = {
    board,
    active,
    next: second.type,
    bag: second.bag,
    score: 0,
    level: 1,
    lines: 0,
    status: 'playing',
  }
  if (collides(board, active)) {
    return { ...base, active: null, status: 'gameover' }
  }
  return base
}

function withPosition(piece: ActivePiece, dx: number, dy: number): ActivePiece {
  return {
    ...piece,
    position: { x: piece.position.x + dx, y: piece.position.y + dy },
  }
}

export function moveLeft(state: GameState): GameState {
  if (state.status !== 'playing' || !state.active) return state
  const candidate = withPosition(state.active, -1, 0)
  if (collides(state.board, candidate)) return state
  return { ...state, active: candidate }
}

export function moveRight(state: GameState): GameState {
  if (state.status !== 'playing' || !state.active) return state
  const candidate = withPosition(state.active, 1, 0)
  if (collides(state.board, candidate)) return state
  return { ...state, active: candidate }
}

export function rotateClockwise(state: GameState): GameState {
  if (state.status !== 'playing' || !state.active) return state
  const rotated: ActivePiece = {
    ...state.active,
    rotation: (state.active.rotation + 1) % 4,
  }
  for (const kick of WALL_KICKS) {
    const candidate = withPosition(rotated, kick.dx, kick.dy)
    if (!collides(state.board, candidate)) {
      return { ...state, active: candidate }
    }
  }
  return state
}

function moveDown(state: GameState, random: RandomSource): GameState {
  if (state.status !== 'playing' || !state.active) return state
  const candidate = withPosition(state.active, 0, 1)
  if (!collides(state.board, candidate)) {
    return { ...state, active: candidate }
  }
  return lockPiece(state, state.active, random)
}

export function softDrop(state: GameState, random: RandomSource = Math.random): GameState {
  return moveDown(state, random)
}

export function tick(state: GameState, random: RandomSource = Math.random): GameState {
  return moveDown(state, random)
}

export function hardDrop(state: GameState, random: RandomSource = Math.random): GameState {
  if (state.status !== 'playing' || !state.active) return state
  let active = state.active
  let candidate = withPosition(active, 0, 1)
  while (!collides(state.board, candidate)) {
    active = candidate
    candidate = withPosition(active, 0, 1)
  }
  return lockPiece(state, active, random)
}

export function clearFullLines(board: Board): {
  board: Board
  cleared: number
} {
  const remaining = board
    .filter((row) => row.some((cell) => cell === null))
    .map((row) => [...row])
  const cleared = BOARD_ROWS - remaining.length
  for (let i = 0; i < cleared; i += 1) {
    remaining.unshift(Array<CellValue>(BOARD_COLS).fill(null))
  }
  return { board: remaining, cleared }
}

function lockPiece(
  state: GameState,
  piece: ActivePiece,
  random: RandomSource,
): GameState {
  const lockedBoard = state.board.map((row) => [...row])
  const matrix = getPieceMatrix(piece.type, piece.rotation)
  for (let row = 0; row < matrix.length; row += 1) {
    for (let col = 0; col < matrix[row].length; col += 1) {
      if (!matrix[row][col]) continue
      const x = piece.position.x + col
      const y = piece.position.y + row
      if (y >= 0 && y < BOARD_ROWS && x >= 0 && x < BOARD_COLS) {
        lockedBoard[y][x] = piece.type
      }
    }
  }

  const { board, cleared } = clearFullLines(lockedBoard)
  const lines = state.lines + cleared
  const level = getLevelForLines(lines)
  const baseScore = LINE_CLEAR_SCORES[cleared] ?? 0
  const score = state.score + baseScore * state.level

  const drawn = drawFromBag(state.bag, random)
  const active = spawnPiece(state.next)
  const nextState: GameState = {
    ...state,
    board,
    active,
    next: drawn.type,
    bag: drawn.bag,
    score,
    lines,
    level,
  }

  if (collides(board, active)) {
    return { ...nextState, active: null, status: 'gameover' }
  }
  return nextState
}

export function getVisibleBoard(state: GameState): Board {
  const visible = state.board.map((row) => [...row])
  if (!state.active) return visible
  const matrix = getPieceMatrix(state.active.type, state.active.rotation)
  for (let row = 0; row < matrix.length; row += 1) {
    for (let col = 0; col < matrix[row].length; col += 1) {
      if (!matrix[row][col]) continue
      const x = state.active.position.x + col
      const y = state.active.position.y + row
      if (y >= 0 && y < BOARD_ROWS && x >= 0 && x < BOARD_COLS) {
        visible[y][x] = state.active.type
      }
    }
  }
  return visible
}

export function togglePause(state: GameState): GameState {
  if (state.status === 'playing') return { ...state, status: 'paused' }
  if (state.status === 'paused') return { ...state, status: 'playing' }
  return state
}

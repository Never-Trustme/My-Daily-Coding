import type { TetrominoType } from './tetrominoes'

export type CellValue = TetrominoType | null
export type Board = CellValue[][]

export type GameStatus = 'idle' | 'playing' | 'paused' | 'gameover'

export interface Position {
  x: number
  y: number
}

export interface ActivePiece {
  type: TetrominoType
  rotation: number
  position: Position
}

export interface GameState {
  board: Board
  active: ActivePiece | null
  next: TetrominoType
  bag: TetrominoType[]
  score: number
  level: number
  lines: number
  status: GameStatus
}

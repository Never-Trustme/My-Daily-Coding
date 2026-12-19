import { BOARD_COLS } from './constants'
import type { Position } from './types'

export type TetrominoType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L'

export const TETROMINO_TYPES: readonly TetrominoType[] = [
  'I',
  'O',
  'T',
  'S',
  'Z',
  'J',
  'L',
]

export const TETROMINO_COLORS: Record<TetrominoType, string> = {
  I: '#00f0f0',
  O: '#f0f000',
  T: '#a000f0',
  S: '#00f000',
  Z: '#f00000',
  J: '#0000f0',
  L: '#f0a000',
}

export const TETROMINO_NAMES: Record<TetrominoType, string> = {
  I: 'I 形',
  O: 'O 形',
  T: 'T 形',
  S: 'S 形',
  Z: 'Z 形',
  J: 'J 形',
  L: 'L 形',
}

type Matrix = number[][]

const BASE_SHAPES: Record<TetrominoType, Matrix> = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
}

function rotateMatrixCW(matrix: Matrix): Matrix {
  const size = matrix.length
  return matrix.map((_, row) =>
    matrix.map((__, col) => matrix[size - 1 - col][row]),
  )
}

function buildRotations(matrix: Matrix): readonly Matrix[] {
  const rotations: Matrix[] = [matrix]
  for (let i = 1; i < 4; i += 1) {
    rotations.push(rotateMatrixCW(rotations[i - 1]))
  }
  return rotations
}

const ROTATIONS: Record<TetrominoType, readonly Matrix[]> = {
  I: buildRotations(BASE_SHAPES.I),
  O: buildRotations(BASE_SHAPES.O),
  T: buildRotations(BASE_SHAPES.T),
  S: buildRotations(BASE_SHAPES.S),
  Z: buildRotations(BASE_SHAPES.Z),
  J: buildRotations(BASE_SHAPES.J),
  L: buildRotations(BASE_SHAPES.L),
}

export function getPieceMatrix(type: TetrominoType, rotation: number): Matrix {
  const states = ROTATIONS[type]
  const index = ((rotation % states.length) + states.length) % states.length
  return states[index]
}

export function getSpawnPosition(type: TetrominoType): Position {
  const size = getPieceMatrix(type, 0).length
  return {
    x: Math.floor((BOARD_COLS - size) / 2),
    y: 0,
  }
}

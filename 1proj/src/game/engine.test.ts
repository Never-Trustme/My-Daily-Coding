import { describe, expect, it } from 'vitest'
import {
  BOARD_COLS,
  BOARD_ROWS,
  TETROMINO_TYPES,
  collides,
  createBag,
  createEmptyBoard,
  createInitialState,
  createNewGame,
  getDropInterval,
  getLevelForLines,
  getPieceMatrix,
  getVisibleBoard,
  hardDrop,
  moveLeft,
  moveRight,
  rotateClockwise,
  softDrop,
  tick,
  togglePause,
} from './index'
import type { ActivePiece, Board, GameState } from './index'

function makeState(overrides: Partial<GameState> = {}): GameState {
  return {
    board: createEmptyBoard(),
    active: { type: 'T', rotation: 0, position: { x: 3, y: 0 } },
    next: 'T',
    bag: ['S', 'Z', 'J', 'L', 'I', 'O'],
    score: 0,
    level: 1,
    lines: 0,
    status: 'playing',
    ...overrides,
  }
}

function filledBoard(rows: number[], cols: number[]): Board {
  const board = createEmptyBoard()
  for (const y of rows) {
    for (const x of cols) board[y][x] = 'J'
  }
  return board
}

function range(start: number, end: number): number[] {
  return Array.from({ length: end - start }, (_, i) => start + i)
}

function seededRandom(seed: number): () => number {
  let value = seed
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296
    return value / 4294967296
  }
}

describe('方块定义', () => {
  it('包含 7 种经典方块，每个旋转状态占 4 格', () => {
    expect(TETROMINO_TYPES).toHaveLength(7)
    for (const type of TETROMINO_TYPES) {
      expect(new Set([0, 1, 2, 3].map((r) => JSON.stringify(getPieceMatrix(type, r)))).size)
        .toBeGreaterThanOrEqual(type === 'O' ? 1 : 2)
      for (let r = 0; r < 4; r += 1) {
        const cells = getPieceMatrix(type, r).flat().filter(Boolean)
        expect(cells).toHaveLength(4)
      }
    }
  })

  it('I 形旋转 4 次回到初始状态', () => {
    expect(getPieceMatrix('I', 4)).toEqual(getPieceMatrix('I', 0))
  })
})

describe('7-bag 随机', () => {
  it('每袋包含 7 种方块各一次', () => {
    const bag = createBag(seededRandom(42))
    expect([...bag].sort()).toEqual([...TETROMINO_TYPES].sort())
  })
})

describe('左右移动与碰撞检测', () => {
  it('左移和右移各一格', () => {
    const state = makeState()
    expect(moveLeft(state).active!.position.x).toBe(2)
    expect(moveRight(state).active!.position.x).toBe(4)
  })

  it('碰到左墙无法继续左移', () => {
    const state = makeState({
      active: { type: 'I', rotation: 0, position: { x: 0, y: 5 } },
    })
    expect(moveLeft(state).active!.position.x).toBe(0)
  })

  it('碰到右墙无法继续右移', () => {
    const state = makeState({
      active: { type: 'O', rotation: 0, position: { x: 8, y: 5 } },
    })
    expect(moveRight(state).active!.position.x).toBe(8)
  })

  it('与已锁定方块重叠时判定为碰撞', () => {
    const board = filledBoard([5], [4])
    const piece: ActivePiece = {
      type: 'O',
      rotation: 0,
      position: { x: 4, y: 5 },
    }
    expect(collides(board, piece)).toBe(true)
  })

  it('越过底部边界判定为碰撞', () => {
    const board = createEmptyBoard()
    const piece: ActivePiece = {
      type: 'O',
      rotation: 0,
      position: { x: 4, y: BOARD_ROWS - 1 },
    }
    expect(collides(board, piece)).toBe(true)
  })
})

describe('旋转与墙踢', () => {
  it('贴左墙的竖 I 旋转时通过墙踢右移成功', () => {
    const state = makeState({
      active: { type: 'I', rotation: 1, position: { x: -2, y: 5 } },
    })
    const rotated = rotateClockwise(state)
    expect(rotated.active!.rotation).toBe(2)
    expect(rotated.active!.position.x).toBe(0)
  })

  it('空间完全被堵住时旋转失败保持原状', () => {
    const board = createEmptyBoard()
    for (let y = 3; y <= 8; y += 1) {
      for (let x = 0; x < BOARD_COLS; x += 1) board[y][x] = 'Z'
    }
    // 清空当前 T 方块占据的格子
    board[5][4] = null
    board[6][3] = null
    board[6][4] = null
    board[6][5] = null
    const state = makeState({
      board,
      active: { type: 'T', rotation: 0, position: { x: 3, y: 5 } },
    })
    const rotated = rotateClockwise(state)
    expect(rotated).toBe(state)
  })
})

describe('下落与锁定', () => {
  it('软降和 tick 各下落一格', () => {
    const state = makeState()
    const afterSoft = softDrop(state)
    expect(afterSoft.active!.position.y).toBe(1)
    const afterTick = tick(afterSoft)
    expect(afterTick.active!.position.y).toBe(2)
  })

  it('硬降直接落底并锁定，同时生成新方块', () => {
    const state = makeState({
      active: { type: 'O', rotation: 0, position: { x: 4, y: 0 } },
      next: 'T',
    })
    const result = hardDrop(state)
    expect(result.board[BOARD_ROWS - 1][4]).toBe('O')
    expect(result.board[BOARD_ROWS - 1][5]).toBe('O')
    expect(result.board[BOARD_ROWS - 2][4]).toBe('O')
    expect(result.board[BOARD_ROWS - 2][5]).toBe('O')
    expect(result.active).not.toBeNull()
    expect(result.active!.type).toBe('T')
    expect(result.active!.position.y).toBe(0)
    expect(result.score).toBe(0)
  })

  it('软降到底会自动锁定', () => {
    const state = makeState({
      active: { type: 'O', rotation: 0, position: { x: 4, y: BOARD_ROWS - 2 } },
      next: 'L',
    })
    const result = softDrop(state)
    expect(result.board[BOARD_ROWS - 1][4]).toBe('O')
    expect(result.active!.type).toBe('L')
  })

  it('getVisibleBoard 合并当前方块且不修改原棋盘', () => {
    const state = makeState({
      active: { type: 'O', rotation: 0, position: { x: 4, y: 0 } },
    })
    const visible = getVisibleBoard(state)
    expect(visible[0][4]).toBe('O')
    expect(visible[1][5]).toBe('O')
    expect(state.board[0][4]).toBeNull()
  })
})

describe('消行与计分', () => {
  it('单行消除得 100 分', () => {
    const board = filledBoard([BOARD_ROWS - 1], [...range(0, 3), ...range(7, 10)])
    const state = makeState({
      board,
      active: { type: 'I', rotation: 0, position: { x: 3, y: BOARD_ROWS - 2 } },
    })
    const result = hardDrop(state)
    expect(result.score).toBe(100)
    expect(result.lines).toBe(1)
    expect(result.board.flat().every((cell) => cell === null)).toBe(true)
  })

  it('双行消除得 300 分', () => {
    const board = filledBoard(
      [BOARD_ROWS - 2, BOARD_ROWS - 1],
      [...range(0, 4), ...range(6, 10)],
    )
    const state = makeState({
      board,
      active: { type: 'O', rotation: 0, position: { x: 4, y: BOARD_ROWS - 3 } },
    })
    const result = hardDrop(state)
    expect(result.score).toBe(300)
    expect(result.lines).toBe(2)
    expect(result.board.flat().every((cell) => cell === null)).toBe(true)
  })

  it('三行消除得 500 分', () => {
    const board = filledBoard(
      [BOARD_ROWS - 3, BOARD_ROWS - 2, BOARD_ROWS - 1],
      range(1, 10),
    )
    const state = makeState({
      board,
      active: { type: 'I', rotation: 1, position: { x: -2, y: BOARD_ROWS - 4 } },
    })
    const result = hardDrop(state)
    expect(result.score).toBe(500)
    expect(result.lines).toBe(3)
    expect(result.board[BOARD_ROWS - 1][0]).toBe('I')
  })

  it('四行 Tetris 得 800 分并清空棋盘', () => {
    const board = filledBoard(
      range(BOARD_ROWS - 4, BOARD_ROWS),
      range(1, 10),
    )
    const state = makeState({
      board,
      active: { type: 'I', rotation: 1, position: { x: -2, y: BOARD_ROWS - 4 } },
    })
    const result = hardDrop(state)
    expect(result.score).toBe(800)
    expect(result.lines).toBe(4)
    expect(result.board.flat().every((cell) => cell === null)).toBe(true)
  })

  it('得分按当前等级倍率计算', () => {
    const board = filledBoard(
      range(BOARD_ROWS - 4, BOARD_ROWS),
      range(1, 10),
    )
    const state = makeState({
      board,
      level: 2,
      lines: 10,
      active: { type: 'I', rotation: 1, position: { x: -2, y: BOARD_ROWS - 4 } },
    })
    const result = hardDrop(state)
    expect(result.score).toBe(1600)
  })
})

describe('等级与速度', () => {
  it('每消除 10 行提升一级', () => {
    expect(getLevelForLines(0)).toBe(1)
    expect(getLevelForLines(9)).toBe(1)
    expect(getLevelForLines(10)).toBe(2)
    expect(getLevelForLines(25)).toBe(3)
  })

  it('消除行数达到阈值后等级提升且下落加速', () => {
    const board = filledBoard([BOARD_ROWS - 1], [...range(0, 3), ...range(7, 10)])
    const state = makeState({
      board,
      lines: 9,
      level: 1,
      active: { type: 'I', rotation: 0, position: { x: 3, y: BOARD_ROWS - 2 } },
    })
    const result = hardDrop(state)
    expect(result.lines).toBe(10)
    expect(result.level).toBe(2)
    expect(getDropInterval(2)).toBeLessThan(getDropInterval(1))
  })

  it('下落间隔存在下限', () => {
    expect(getDropInterval(100)).toBeGreaterThanOrEqual(80)
    expect(getDropInterval(1)).toBe(1000)
  })
})

describe('游戏状态与 Game Over', () => {
  it('初始状态为空闲，新游戏立即进行中', () => {
    const initial = createInitialState(seededRandom(1))
    expect(initial.status).toBe('idle')
    expect(initial.active).toBeNull()
    const game = createNewGame(seededRandom(2))
    expect(game.status).toBe('playing')
    expect(game.active).not.toBeNull()
    expect(game.board.flat().every((cell) => cell === null)).toBe(true)
  })

  it('暂停与继续切换', () => {
    const game = makeState()
    expect(togglePause(game).status).toBe('paused')
    expect(togglePause(togglePause(game)).status).toBe('playing')
    expect(togglePause(createInitialState()).status).toBe('idle')
  })

  it('暂停时无法移动或下落', () => {
    const paused = togglePause(makeState())
    expect(moveLeft(paused)).toBe(paused)
    expect(softDrop(paused)).toBe(paused)
    expect(hardDrop(paused)).toBe(paused)
    expect(rotateClockwise(paused)).toBe(paused)
  })

  it('新方块生成即碰撞时触发 Game Over', () => {
    const board = createEmptyBoard()
    for (let x = 0; x < BOARD_COLS; x += 1) {
      if (x !== 4 && x !== 5) board[1][x] = 'T'
    }
    const state = makeState({
      board,
      active: { type: 'O', rotation: 0, position: { x: 4, y: 0 } },
      next: 'T',
    })
    const result = hardDrop(state)
    expect(result.status).toBe('gameover')
    expect(result.active).toBeNull()
  })
})

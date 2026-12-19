import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import {
  BOARD_COLS,
  BOARD_ROWS,
  TETROMINO_COLORS,
  createInitialState,
  createNewGame,
  getDropInterval,
  getPieceMatrix,
  getVisibleBoard,
  hardDrop,
  moveLeft,
  moveRight,
  rotateClockwise,
  softDrop,
  tick,
  togglePause,
} from './game'
import type { GameState } from './game'
import './App.css'

const PREVIEW_SIZE = 4

function cellStyle(type: keyof typeof TETROMINO_COLORS | null): CSSProperties | undefined {
  return type ? ({ '--cell-color': TETROMINO_COLORS[type] } as CSSProperties) : undefined
}

function buildPreviewCells(next: GameState['next']): (GameState['next'] | null)[] {
  const matrix = getPieceMatrix(next, 0)
  const offset = Math.floor((PREVIEW_SIZE - matrix.length) / 2)
  return Array.from({ length: PREVIEW_SIZE * PREVIEW_SIZE }, (_, index) => {
    const row = Math.floor(index / PREVIEW_SIZE) - offset
    const col = (index % PREVIEW_SIZE) - offset
    const filled =
      row >= 0 &&
      row < matrix.length &&
      col >= 0 &&
      col < matrix.length &&
      matrix[row][col] === 1
    return filled ? next : null
  })
}

interface TouchButtonProps {
  label: string
  caption: string
  className: string
  repeat?: boolean
  disabled?: boolean
  onTrigger: () => void
}

function TouchButton({
  label,
  caption,
  className,
  repeat = false,
  disabled = false,
  onTrigger,
}: TouchButtonProps) {
  const delayTimer = useRef<number | null>(null)
  const repeatTimer = useRef<number | null>(null)

  const stop = () => {
    if (delayTimer.current !== null) {
      window.clearTimeout(delayTimer.current)
      delayTimer.current = null
    }
    if (repeatTimer.current !== null) {
      window.clearInterval(repeatTimer.current)
      repeatTimer.current = null
    }
  }

  useEffect(() => stop, [])

  const handlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault()
    if (disabled) return
    event.currentTarget.setPointerCapture(event.pointerId)
    onTrigger()
    if (repeat) {
      delayTimer.current = window.setTimeout(() => {
        repeatTimer.current = window.setInterval(onTrigger, 85)
      }, 200)
    }
  }

  return (
    <button
      type="button"
      className={`touch-btn ${className}`}
      disabled={disabled}
      aria-label={caption}
      onPointerDown={handlePointerDown}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
      onLostPointerCapture={stop}
      onContextMenu={(event) => event.preventDefault()}
    >
      <span className="touch-btn__label">{label}</span>
      <span className="touch-btn__caption">{caption}</span>
    </button>
  )
}

function App() {
  const [game, setGame] = useState<GameState>(() => createInitialState())

  useEffect(() => {
    if (game.status !== 'playing') return
    const timer = window.setInterval(() => {
      setGame((current) => tick(current))
    }, getDropInterval(game.level))
    return () => window.clearInterval(timer)
  }, [game.status, game.level])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      switch (event.key) {
        case 'ArrowLeft':
          event.preventDefault()
          setGame(moveLeft)
          break
        case 'ArrowRight':
          event.preventDefault()
          setGame(moveRight)
          break
        case 'ArrowDown':
          event.preventDefault()
          setGame((current) => softDrop(current))
          break
        case 'ArrowUp':
        case 'x':
        case 'X':
          event.preventDefault()
          setGame(rotateClockwise)
          break
        case ' ':
          event.preventDefault()
          setGame((current) => hardDrop(current))
          break
        case 'p':
        case 'P':
        case 'Escape':
          setGame(togglePause)
          break
        default:
          break
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const visibleBoard = getVisibleBoard(game)
  const previewCells = buildPreviewCells(game.next)
  const isActive = game.status === 'playing' || game.status === 'paused'
  const isPlaying = game.status === 'playing'

  return (
    <div className="app">
      <div className="app__glow app__glow--cyan" aria-hidden="true" />
      <div className="app__glow app__glow--magenta" aria-hidden="true" />

      <header className="app__header">
        <h1 className="app__title">
          <span>TETRIS</span>
        </h1>
        <p className="app__subtitle">经典俄罗斯方块 · 现代霓虹版</p>
      </header>

      <main className="game-layout">
        <section className="board-panel" aria-label="游戏主网格">
          <div className="board-frame">
            <div
              className="board"
              role="grid"
              aria-label="10 乘 20 游戏区域"
              style={{
                gridTemplateColumns: `repeat(${BOARD_COLS}, 1fr)`,
                gridTemplateRows: `repeat(${BOARD_ROWS}, 1fr)`,
              }}
            >
              {visibleBoard.flatMap((row, y) =>
                row.map((cell, x) => (
                  <div
                    key={`${x}-${y}`}
                    className={cell ? 'board__cell board__cell--filled' : 'board__cell'}
                    role="gridcell"
                    style={cellStyle(cell)}
                  />
                )),
              )}
            </div>

            {game.status !== 'playing' && (
              <div className="board-overlay" role="status" aria-live="polite">
                {game.status === 'idle' && (
                  <>
                    <p className="board-overlay__title">准备好了吗？</p>
                    <p className="board-overlay__text">点击「开始」进入游戏</p>
                  </>
                )}
                {game.status === 'paused' && (
                  <>
                    <p className="board-overlay__title">已暂停</p>
                    <p className="board-overlay__text">按 P 或点击「继续」恢复</p>
                  </>
                )}
                {game.status === 'gameover' && (
                  <>
                    <p className="board-overlay__title board-overlay__title--danger">
                      GAME OVER
                    </p>
                    <p className="board-overlay__text">最终得分：{game.score}</p>
                    <p className="board-overlay__text">点击「重新开始」再来一局</p>
                  </>
                )}
              </div>
            )}
          </div>
        </section>

        <aside className="side-panel">
          <section className="panel-card" aria-label="下一个方块预览">
            <h2 className="panel-card__title">下一个</h2>
            <div
              className="preview-grid"
              style={{
                gridTemplateColumns: `repeat(${PREVIEW_SIZE}, 1fr)`,
                gridTemplateRows: `repeat(${PREVIEW_SIZE}, 1fr)`,
              }}
            >
              {previewCells.map((cell, index) => (
                <div
                  key={index}
                  className={
                    cell ? 'preview-grid__cell preview-grid__cell--filled' : 'preview-grid__cell'
                  }
                  style={cellStyle(cell)}
                />
              ))}
            </div>
          </section>

          <section className="panel-card stats" aria-label="游戏数据">
            <div className="stat">
              <span className="stat__label">分数</span>
              <span className="stat__value">{game.score}</span>
            </div>
            <div className="stat">
              <span className="stat__label">等级</span>
              <span className="stat__value">{game.level}</span>
            </div>
            <div className="stat">
              <span className="stat__label">消除行数</span>
              <span className="stat__value">{game.lines}</span>
            </div>
          </section>

          <section className="panel-card controls" aria-label="游戏控制">
            <button
              type="button"
              className="btn btn--primary"
              disabled={isActive}
              onClick={() => setGame(createNewGame())}
            >
              开始
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              disabled={!isActive}
              onClick={() => setGame(togglePause)}
            >
              {game.status === 'paused' ? '继续' : '暂停'}
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setGame(createNewGame())}
            >
              重新开始
            </button>
          </section>

          <section className="panel-card keys-hint" aria-label="键盘操作说明">
            <p className="keys-hint__row"><kbd>←</kbd><kbd>→</kbd> 左右移动</p>
            <p className="keys-hint__row"><kbd>↓</kbd> 软降</p>
            <p className="keys-hint__row"><kbd>空格</kbd> 硬降</p>
            <p className="keys-hint__row"><kbd>↑</kbd> / <kbd>X</kbd> 顺时针旋转</p>
            <p className="keys-hint__row"><kbd>P</kbd> 暂停 / 继续</p>
          </section>
        </aside>
      </main>

      <section className="touch-controls" aria-label="触屏操作">
        <TouchButton
          className="touch-btn--rotate"
          label="↻"
          caption="旋转"
          disabled={!isPlaying}
          onTrigger={() => setGame(rotateClockwise)}
        />
        <TouchButton
          className="touch-btn--hard"
          label="⤓"
          caption="硬降"
          disabled={!isPlaying}
          onTrigger={() => setGame((current) => hardDrop(current))}
        />
        <TouchButton
          className="touch-btn--left"
          label="←"
          caption="左移"
          repeat
          disabled={!isPlaying}
          onTrigger={() => setGame(moveLeft)}
        />
        <TouchButton
          className="touch-btn--down"
          label="↓"
          caption="软降"
          repeat
          disabled={!isPlaying}
          onTrigger={() => setGame((current) => softDrop(current))}
        />
        <TouchButton
          className="touch-btn--right"
          label="→"
          caption="右移"
          repeat
          disabled={!isPlaying}
          onTrigger={() => setGame(moveRight)}
        />
      </section>
    </div>
  )
}

export default App

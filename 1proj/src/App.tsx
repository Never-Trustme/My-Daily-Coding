import './App.css'

const BOARD_COLS = 10
const BOARD_ROWS = 20
const PREVIEW_SIZE = 4

function App() {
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
              {Array.from({ length: BOARD_COLS * BOARD_ROWS }, (_, i) => (
                <div key={i} className="board__cell" role="gridcell" />
              ))}
            </div>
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
              {Array.from({ length: PREVIEW_SIZE * PREVIEW_SIZE }, (_, i) => (
                <div key={i} className="preview-grid__cell" />
              ))}
            </div>
          </section>

          <section className="panel-card stats" aria-label="游戏数据">
            <div className="stat">
              <span className="stat__label">分数</span>
              <span className="stat__value">0</span>
            </div>
            <div className="stat">
              <span className="stat__label">等级</span>
              <span className="stat__value">1</span>
            </div>
            <div className="stat">
              <span className="stat__label">消除行数</span>
              <span className="stat__value">0</span>
            </div>
          </section>

          <section className="panel-card controls" aria-label="游戏控制">
            <button type="button" className="btn btn--primary">
              开始
            </button>
            <button type="button" className="btn btn--ghost">
              暂停
            </button>
            <button type="button" className="btn btn--ghost">
              重新开始
            </button>
          </section>
        </aside>
      </main>
    </div>
  )
}

export default App

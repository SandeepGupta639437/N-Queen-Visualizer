import { useEffect, useMemo, useState } from 'react'
import './App.css'

const MIN_SIZE = 4
const MAX_SIZE = 12
const DEFAULT_SIZE = 8

function getConflictRows(board, row, col) {
  const conflicts = []

  for (let previousRow = 0; previousRow < row; previousRow += 1) {
    const previousCol = board[previousRow]

    if (
      previousCol === col ||
      Math.abs(previousRow - row) === Math.abs(previousCol - col)
    ) {
      conflicts.push(previousRow)
    }
  }

  return conflicts
}

function buildTrace(size) {
  const start = performance.now()
  const board = Array(size).fill(-1)
  const steps = []
  const solutions = []

  const pushStep = (type, payload = {}) => {
    steps.push({
      type,
      board: [...board],
      ...payload,
    })
  }

  const solve = (row) => {
    if (row === size) {
      const solution = [...board]
      solutions.push(solution)
      pushStep('solution', {
        row,
        col: null,
        message: `Solution ${solutions.length} found`,
        solution,
        conflictRows: [],
      })
      return
    }

    for (let col = 0; col < size; col += 1) {
      const conflictRows = getConflictRows(board, row, col)

      pushStep('try', {
        row,
        col,
        conflictRows,
        message:
          conflictRows.length > 0
            ? `Checking row ${row + 1}, column ${col + 1}`
            : `Column ${col + 1} looks safe for row ${row + 1}`,
      })

      if (conflictRows.length > 0) {
        pushStep('conflict', {
          row,
          col,
          conflictRows,
          message: `Conflict detected at row ${row + 1}, column ${col + 1}`,
        })
        continue
      }

      board[row] = col

      pushStep('place', {
        row,
        col,
        conflictRows: [],
        message: `Placed queen at row ${row + 1}, column ${col + 1}`,
      })

      solve(row + 1)

      board[row] = -1

      pushStep('remove', {
        row,
        col,
        conflictRows: [],
        message: `Backtracking from row ${row + 1}, column ${col + 1}`,
      })
    }
  }

  pushStep('start', {
    row: 0,
    col: null,
    conflictRows: [],
    message: `Starting search for ${size}-queen solutions`,
  })

  solve(0)

  return {
    steps,
    solutions,
    buildTimeMs: performance.now() - start,
  }
}

function formatSolutionsList(solutions) {
  if (solutions.length === 0) {
    return 'No solutions found.'
  }

  return solutions
    .map((solution, index) => {
      const columns = solution.map((column) => column + 1).join(', ')
      return `${index + 1}. [${columns}]`
    })
    .join('\n')
}

function App() {
  const [size, setSize] = useState(DEFAULT_SIZE)
  const [speed, setSpeed] = useState(220)
  const [isPlaying, setIsPlaying] = useState(true)
  const [currentStep, setCurrentStep] = useState(0)
  const trace = useMemo(() => buildTrace(size), [size])

  useEffect(() => {
    if (!isPlaying || trace.steps.length === 0) {
      return undefined
    }

    if (currentStep >= trace.steps.length - 1) {
      return undefined
    }

    const timeoutId = window.setTimeout(() => {
      setCurrentStep((step) => {
        const nextStep = Math.min(step + 1, trace.steps.length - 1)

        if (nextStep >= trace.steps.length - 1) {
          setIsPlaying(false)
        }

        return nextStep
      })
    }, speed)

    return () => window.clearTimeout(timeoutId)
  }, [currentStep, isPlaying, speed, trace.steps.length])

  const currentEvent = trace.steps[currentStep] ?? trace.steps[trace.steps.length - 1]

  const board = useMemo(() => currentEvent?.board ?? Array(size).fill(-1), [
    currentEvent,
    size,
  ])

  const currentMessage = currentEvent?.message ?? 'Ready to begin.'
  const currentSolutionList = useMemo(() => formatSolutionsList(trace.solutions), [trace])

  const handleTogglePlay = () => {
    if (currentStep >= trace.steps.length - 1) {
      setCurrentStep(0)
    }

    setIsPlaying((playing) => !playing)
  }

  const handleRestart = () => {
    setCurrentStep(0)
    setIsPlaying(true)
  }

  const handleSizeChange = (event) => {
    setSize(Number(event.target.value))
    setCurrentStep(0)
    setIsPlaying(true)
  }

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <div className="hero-copy">
          <span className="eyebrow">N-Queen Solver</span>
          <h1>N-Queen Visualizer</h1>
          <p>
            Explore recursive backtracking step by step, watch conflicts light up,
            and inspect every valid arrangement for boards from 4 to 12.
          </p>
        </div>

        <div className="hero-metrics">
          <article>
            <span>Solutions</span>
            <strong>{trace.solutions.length}</strong>
          </article>
          <article>
            <span>Trace steps</span>
            <strong>{trace.steps.length}</strong>
          </article>
          <article>
            <span>Build time</span>
            <strong>{trace.buildTimeMs.toFixed(2)} ms</strong>
          </article>
        </div>
      </section>

      <section className="controls-panel">
        <label className="control">
          <span>Board size: {size}</span>
          <input
            type="range"
            min={MIN_SIZE}
            max={MAX_SIZE}
            step="1"
            value={size}
            onChange={handleSizeChange}
          />
        </label>

        <label className="control">
          <span>Animation speed: {speed} ms</span>
          <input
            type="range"
            min="60"
            max="600"
            step="10"
            value={speed}
            onChange={(event) => setSpeed(Number(event.target.value))}
          />
        </label>

        <div className="button-row">
          <button type="button" className="primary-button" onClick={handleTogglePlay}>
            {isPlaying ? 'Pause' : 'Resume'}
          </button>
          <button type="button" className="secondary-button" onClick={handleRestart}>
            Restart
          </button>
        </div>
      </section>

      <section className="workspace">
        <div className="board-card">
          <div className="card-header">
            <div>
              <span className="card-label">Current move</span>
              <h2>{currentMessage}</h2>
            </div>

            <div className="step-chip">
              Step {Math.min(currentStep + 1, trace.steps.length)} / {trace.steps.length}
            </div>
          </div>

          <div
            className="board"
            style={{
              gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: size }).map((_, row) =>
              Array.from({ length: size }).map((__, col) => {
                const queenColumn = board[row]
                const hasQueen = queenColumn === col
                const isActiveAttempt =
                  currentEvent?.row === row && currentEvent?.col === col &&
                  currentEvent.type !== 'start'
                const isConflictCell = currentEvent?.conflictRows?.includes(row)
                const isCurrentRow = currentEvent?.row === row

                const cellClassName = [
                  'cell',
                  (row + col) % 2 === 0 ? 'light' : 'dark',
                  hasQueen ? 'queen' : '',
                  isActiveAttempt ? 'active' : '',
                  isConflictCell && hasQueen ? 'conflict' : '',
                  isCurrentRow ? 'current-row' : '',
                ]
                  .filter(Boolean)
                  .join(' ')

                return (
                  <div key={`${row}-${col}`} className={cellClassName}>
                    {hasQueen ? (
                      <span aria-hidden="true" className="queen-icon">
                        ♛
                      </span>
                    ) : null}
                    {isActiveAttempt && !hasQueen ? <span className="attempt-dot" /> : null}
                  </div>
                )
              }),
            )}
          </div>
        </div>

        <aside className="sidebar">
          <section className="info-card">
            <h3>Search status</h3>
            <ul className="stats-list">
              <li>
                <span>Playing</span>
                <strong>{isPlaying ? 'Yes' : 'No'}</strong>
              </li>
              <li>
                <span>Current row</span>
                <strong>{Math.min((currentEvent?.row ?? 0) + 1, size)}</strong>
              </li>
              <li>
                <span>Solutions found</span>
                <strong>{trace.solutions.length}</strong>
              </li>
            </ul>
          </section>

          <section className="info-card solutions-card">
            <h3>All solutions</h3>
            <p>Columns are listed from left to right using 1-based positions.</p>
            <pre className="solutions-output">{currentSolutionList}</pre>
          </section>
        </aside>
      </section>
    </main>
  )
}

export default App

import { Fragment, useState } from 'react'
import { signed } from '../../shell/format'

// Of the daily returns over the last 60 days.
const NAMES = ['NVDA', 'AAPL', 'TSLA', 'JPM', 'XOM', 'SPX', 'BTC', 'EUR']
const UPPER = [
  [1, 0.62, 0.55, 0.31, -0.08, 0.81, 0.42, 0.11], [1, 0.48, 0.36, 0.05, 0.77, 0.29, 0.14], [1, 0.22, -0.02, 0.58, 0.47, 0.06],
  [1, 0.44, 0.69, 0.18, -0.21], [1, 0.27, -0.12, -0.34], [1, 0.38, 0.09], [1, 0.16], [1],
]
const value = (r: number, c: number): number => (c >= r ? UPPER[r][c - r] : UPPER[c][r - c])

export default function Correlation() {
  const [at, setAt] = useState<[number, number] | null>(null)
  return (
    <div className="panel heat">
      <p className="panel-head muted">{at ? <>{NAMES[at[0]]} and {NAMES[at[1]]}: <strong>{signed(value(...at))}</strong></> : 'Daily returns, 60 days'}</p>
      <div className="heat__grid" style={{ '--columns': NAMES.length }} onPointerLeave={() => setAt(null)}>
        <span />{NAMES.map((name) => <span key={name} className="heat__label">{name}</span>)}
        {NAMES.map((row, r) => (
          <Fragment key={row}>
            <span className="heat__label heat__label--row">{row}</span>
            {NAMES.map((column, c) => {
              const v = value(r, c)
              return (
                <span key={column} className="heat__cell" data-near={at ? at[0] === r || at[1] === c : undefined} onPointerEnter={() => setAt([r, c])}
                  style={{ '--heat': `${r === c ? 0 : Math.abs(v) * 78}%`, '--tone': `var(--${v < 0 ? 'down' : 'up'})` }}>
                  {r === c ? '' : signed(v)}
                </span>
              )
            })}
          </Fragment>
        ))}
      </div>
    </div>
  )
}

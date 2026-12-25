import { Fragment } from 'react'
import { num } from '../../shell/format'
import { useMarket } from '../desk'

const STRIKES = ['80 %', '90 %', '95 %', '100 %', '105 %', '110 %', '120 %']
const TERMS = ['1W', '2W', '1M', '2M', '3M', '6M', '1Y']

/** Out of the money costs more, on the way down most of all, and less so with time. */
function volatility(strike: number, term: number, base: number): number {
  const away = [-0.22, -0.105, -0.05, 0, 0.05, 0.095, 0.18][strike]
  const years = [0.02, 0.04, 0.083, 0.17, 0.25, 0.5, 1][term]
  return base * (1 + (away * away * 5 - away * 1.1) / Math.sqrt(1 + years * 9)) + Math.sqrt(years) * 3
}

export default function Surface() {
  const market = useMarket()
  const { symbol, vol } = market.get(market.selected())
  const base = 14 + vol * 14000
  const rows = TERMS.map((_, t) => STRIKES.map((_, s) => volatility(s, t, base)))
  const all = rows.flat()
  const low = Math.min(...all)
  const range = Math.max(...all) - low
  return (
    <div className="panel heat">
      <p className="panel-head muted"><span><strong>{symbol}</strong> implied volatility in %, by strike and term</span></p>
      <div className="heat__grid" style={{ '--columns': STRIKES.length }}>
        <span />{STRIKES.map((s) => <span key={s} className="heat__label">{s}</span>)}
        {rows.map((row, t) => (
          <Fragment key={TERMS[t]}>
            <span className="heat__label heat__label--row">{TERMS[t]}</span>
            {row.map((v, s) => <span key={s} className="heat__cell" style={{ '--heat': `${6 + ((v - low) / range) * 66}%`, '--tone': 'var(--accent)' }}>{num(v, 1)}</span>)}
          </Fragment>
        ))}
      </div>
    </div>
  )
}

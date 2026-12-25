import { Fragment } from 'react'
import { Spark } from '../../shell/canvas'
import { num, percent, tone } from '../../shell/format'
import { Tick } from '../../shell/parts'
import { useMarket } from '../desk'
import type { Group } from '../market'

const GROUPS: Group[] = ['Equities', 'Indices', 'Crypto', 'FX']

export default function Watchlist() {
  const market = useMarket()
  return (
    <div className="scroll panel watch" role="listbox" aria-label="Instruments">
      {GROUPS.map((group) => (
        <Fragment key={group}>
          <h3>{group}</h3>
          {market.instruments().filter((i) => i.group === group).map((i) => {
            const change = i.last / i.open - 1
            return (
              <button key={i.symbol} type="button" role="option" aria-selected={market.selected() === i.symbol} onClick={() => market.select(i.symbol)}>
                <span className="watch__name"><strong>{i.symbol}</strong><small>{i.name}</small></span>
                <span className="watch__spark"><Spark values={i.trail} tone={tone(change)} /></span>
                <span className="watch__price num">
                  <Tick value={i.last}>{num(i.last, i.digits)}</Tick>
                  <small className={tone(change)}>{percent(change)}</small>
                </span>
              </button>
            )
          })}
        </Fragment>
      ))}
    </div>
  )
}

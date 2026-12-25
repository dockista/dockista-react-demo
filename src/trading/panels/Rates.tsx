import { Spark } from '../../shell/canvas'
import { num, percent, tone } from '../../shell/format'
import { useMarket } from '../desk'

/** The part of a rate that matters stands out: 1.17 42 5 */
function Rate({ value, digits, side }: { value: number; digits: number; side: string }) {
  const text = num(value, digits)
  return <span className="rate"><small>{side}</small><span>{text.slice(0, -3)}<b>{text.slice(-3, -1)}</b><sup>{text.slice(-1)}</sup></span></span>
}

export default function Rates() {
  const market = useMarket()
  return (
    <div className="scroll rates">
      {market.instruments().filter((i) => i.group === 'FX').map((i) => {
        const change = i.last / i.open - 1
        const half = 10 ** -i.digits * 4
        return (
          <article key={i.symbol} className="rates__tile">
            <header>
              <strong>{i.symbol.slice(0, 3)} / {i.symbol.slice(3)}</strong>
              <span className={tone(change)}>{percent(change)}</span>
            </header>
            <div className="rates__spark"><Spark values={i.trail} tone={tone(change)} /></div>
            <div className="rates__sides">
              <button type="button" onClick={() => market.submit({ symbol: i.symbol, side: 'sell', type: 'market', quantity: 100000 })}><Rate side="Sell" value={i.last - half} digits={i.digits} /></button>
              <button type="button" onClick={() => market.submit({ symbol: i.symbol, side: 'buy', type: 'market', quantity: 100000 })}><Rate side="Buy" value={i.last + half} digits={i.digits} /></button>
            </div>
          </article>
        )
      })}
    </div>
  )
}

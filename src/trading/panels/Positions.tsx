import { num, short, signed, tone } from '../../shell/format'
import { useMarket } from '../desk'

export default function Positions() {
  const market = useMarket()
  const open = market.positions().filter((p) => p.quantity !== 0)
  if (open.length === 0) return <div className="empty">No open positions. Send an order from the ticket.</div>
  return (
    <div className="scroll panel">
      <table className="data">
        <thead><tr><th>Symbol</th><th className="num">Quantity</th><th className="num">Average</th><th className="num">Last</th><th className="num">Value</th><th className="num">Profit</th></tr></thead>
        <tbody>
          {open.map((p) => {
            const { last, digits } = market.get(p.symbol)
            const pnl = p.realized + p.quantity * (last - p.average)
            return (
              <tr key={p.symbol} tabIndex={0} onClick={() => market.select(p.symbol)} onKeyDown={(e) => { if (e.key === 'Enter') market.select(p.symbol) }}>
                <td className="strong">{p.symbol}</td>
                <td className="num">{signed(p.quantity, 0)}</td>
                <td className="num muted">{num(p.average, digits)}</td>
                <td className="num">{num(last, digits)}</td>
                <td className="num">{short(p.quantity * last)}</td>
                <td className={`num strong ${tone(pnl)}`}>{signed(pnl, 0)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

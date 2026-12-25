import { clock, num } from '../../shell/format'
import { useMarket } from '../desk'

export default function Trades() {
  const market = useMarket()
  const { symbol, digits } = market.get(market.selected())
  return (
    <div className="scroll panel">
      <table className="data">
        <thead><tr><th>Time</th><th className="num">Price</th><th className="num">Size</th></tr></thead>
        <tbody>
          {market.trades(symbol).map((t) => (
            <tr key={t.id}>
              <td className="muted num" style={{ textAlign: 'left' }}>{clock(t.time)}</td>
              <td className={`num ${t.side === 'buy' ? 'up' : 'down'}`}>{num(t.price, digits)}</td>
              <td className="num">{num(t.size, 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

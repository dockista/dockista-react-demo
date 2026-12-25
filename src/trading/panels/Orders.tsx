import { clock, num } from '../../shell/format'
import { useMarket } from '../desk'

const TONE = { working: 'accent', partial: 'warn', filled: 'up', cancelled: 'none' } as const

export default function Orders() {
  const market = useMarket()
  return (
    <div className="scroll panel">
      <table className="data">
        <thead>
          <tr><th>Time</th><th>Symbol</th><th>Side</th><th className="num">Quantity</th><th className="num">Price</th><th>Filled</th><th>Status</th><th><span hidden>Action</span></th></tr>
        </thead>
        <tbody>
          {market.orders().map((o) => (
            <tr key={o.id}>
              <td className="muted">{clock(o.time)}</td>
              <td className="strong">{o.symbol}</td>
              <td className={o.side === 'buy' ? 'up' : 'down'}>{o.side === 'buy' ? 'Buy' : 'Sell'}</td>
              <td className="num">{num(o.quantity, 0)}</td>
              <td className="num">{num(o.price, market.get(o.symbol).digits)}</td>
              <td><span className="meter" style={{ '--share': o.filled / o.quantity }}><i /></span><span className="muted">{num((o.filled / o.quantity) * 100, 0)} %</span></td>
              <td><span className={`pill pill--${TONE[o.status]}`}>{o.status[0].toUpperCase() + o.status.slice(1)}</span></td>
              <td className="num">
                {(o.status === 'working' || o.status === 'partial') && <button type="button" className="button button--quiet button--small" onClick={() => market.cancel(o.id)}>Cancel</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

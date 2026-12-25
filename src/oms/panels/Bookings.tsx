import { clock, num } from '../../shell/format'
import { bookingPrice } from '../data/allocation'
import { useBook } from '../desk'
import { SideLabel } from '../parts'

export default function Bookings() {
  const book = useBook()
  const rows = book.orders()
    .flatMap((order) => (order.allocation ?? []).map((share) => ({ order, share, price: bookingPrice(order.average), time: order.events.findLast((e) => e.kind === 'allocated')!.time })))
    .sort((a, b) => b.time - a.time)
  return (
    <div className="scroll panel">
      <table className="data">
        <thead><tr><th className="from-s">Booked</th><th>Symbol</th><th>Side</th><th>Account</th><th className="from-l">Client</th><th className="num">Shares</th><th className="num from-m">Price</th><th className="num from-m">Value, €</th></tr></thead>
        <tbody>
          {rows.map(({ order, share, price, time }) => (
            <tr key={`${order.id} ${share.account}`} aria-selected={order === book.selected()}>
              <td className="muted from-s">{clock(time, false)}</td>
              <td><button type="button" className="link strong" aria-label={`Show order ${order.id}, ${order.symbol}`} onClick={() => book.select(order.id)}>{order.symbol}</button></td>
              <td><SideLabel side={order.side} /></td>
              <td>{share.account}</td>
              <td className="muted from-l">{order.client}</td>
              <td className="num">{num(share.quantity, 0)}</td>
              <td className="num from-m">{num(price, 4)}</td>
              <td className="num from-m">{num(share.quantity * price)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

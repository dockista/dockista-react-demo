import { num, short } from '../../shell/format'
import { isDone } from '../data/orders'
import { TRADERS } from '../data/reference'
import { useBook } from '../desk'
import { initials, millions } from '../parts'

export default function Workload() {
  const book = useBook()
  const orders = book.orders()
  const nobody = orders.filter((o) => !o.trader && !isDone(o.status)).length
  return (
    <div className="scroll panel workload">
      {Object.entries(TRADERS).map(([name, most]) => {
        const own = orders.filter((o) => o.trader === name)
        const open = own.filter((o) => !isDone(o.status))
        const value = book.openValue(name)
        const load = value / most
        const traded = own.reduce((sum, o) => sum + o.filled * o.average, 0)
        return (
          <button key={name} type="button" aria-pressed={book.trader() === name} onClick={() => book.showTrader(name)}>
            <span className="face" aria-hidden>{initials(name)}</span>
            <span className="workload__name"><strong>{name}</strong><span className="muted">{open.length} open, {own.length - open.length} done</span></span>
            <span className="workload__load" data-full={load > 0.8}>
              <span className="meter" aria-hidden><i style={{ '--share': Math.min(1, load) }} /></span>
              <span><b>{num(load * 100, 0)} %</b> <span className="muted">of €{short(most)}{load > 0.8 && ', nearly full'}</span></span>
            </span>
            <span className="workload__value num"><strong>{millions(value)}</strong><span className="muted">open</span></span>
            <span className="workload__value num from-m"><strong>{millions(traded)}</strong><span className="muted">traded</span></span>
          </button>
        )
      })}
      <p className="muted">{nobody ? `${nobody} open orders have no trader. Pick them in the order list to assign them.` : 'Every open order has a trader.'}</p>
    </div>
  )
}

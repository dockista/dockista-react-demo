import { clock, num } from '../../shell/format'
import { isDone } from '../data/orders'
import type { Order } from '../data/orders'
import { useBook } from '../desk'
import { Meter, filledShare, millions } from '../parts'

export default function Blocks() {
  const book = useBook()
  const orders = book.orders()
  const due = orders.filter(book.canAllocate)
  const value = due.reduce((sum, o) => sum + o.filled * o.average, 0)

  const group = (title: string, list: readonly Order[], note: (o: Order) => string) => list.length > 0 && (
    <section>
      <h3>{title}<small>{list.length}</small></h3>
      {list.map((o) => (
        <button key={o.id} type="button" aria-pressed={o === book.selected()} onClick={() => book.select(o.id)}>
          <span><strong className="strong">{o.symbol}</strong><span className="num">{num(o.filled, 0)}</span></span>
          <span className="muted"><span>{o.client}</span><span className="num">{note(o)}</span></span>
          {!isDone(o.status) && <Meter share={o.filled / o.quantity} />}
        </button>
      ))}
    </section>
  )

  return (
    <div className="scroll panel blocks">
      <header><strong>{millions(value)}</strong><span className="muted">{due.length ? `to allocate from ${due.length} order${due.length === 1 ? '' : 's'}` : 'left to allocate'}</span></header>
      {group('Ready to allocate', due, (o) => `done ${clock(o.ended!, false)}`)}
      {group('Still trading', orders.filter((o) => !isDone(o.status) && o.filled > 0), filledShare)}
      {group('Allocated today', orders.filter((o) => o.allocation), (o) => `${o.allocation!.length} accounts`)}
    </div>
  )
}

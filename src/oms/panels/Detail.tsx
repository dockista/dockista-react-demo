import { useState } from 'react'
import { clock, num, short } from '../../shell/format'
import { can, isDone, remaining } from '../data/orders'
import type { Event, Order } from '../data/orders'
import { TRADERS, instrument } from '../data/reference'
import { shell, useBook } from '../desk'
import { Meter, StatusLabel, filledShare } from '../parts'

const STEPS: [label: string, kind: Event['kind']][] = [['Received', 'received'], ['Checked', 'checked'], ['Released', 'released'], ['Filled', 'filled'], ['Allocated', 'allocated']]

export default function Detail() {
  const book = useBook()
  const order = book.selected()
  const last = book.prices.last(order.symbol)
  return (
    // The key closes an open question when another order is shown.
    <div className="scroll panel detail" key={order.id}>
      <header>
        <div className="detail__top"><span className="muted">Order {order.id}</span><StatusLabel status={order.status} /></div>
        <h2>{order.side === 'buy' ? 'Buy' : 'Sell'} {num(order.quantity, 0)} {order.symbol}</h2>
        <p className="muted">{instrument(order.symbol).name} for {order.client}</p>
      </header>
      <div className="detail__progress">
        <Meter share={order.filled / order.quantity} />
        <div><span>{num(order.filled, 0)} filled, {filledShare(order)}</span>{remaining(order) > 0 && <span className="muted">{num(remaining(order), 0)} {isDone(order.status) ? 'not traded' : 'to go'}</span>}</div>
      </div>
      <Actions order={order} />
      <dl className="facts">
        <div><dt>Average</dt><dd>{order.filled ? num(order.average) : '–'}</dd></div>
        <div><dt>Limit</dt><dd>{order.limit ? num(order.limit) : 'Market'}</dd></div>
        <div><dt>On arrival</dt><dd>{num(order.arrival)}</dd></div>
        <div><dt>Last price</dt><dd>{num(last)}</dd></div>
        <div><dt>Value</dt><dd>€{short(order.quantity * (order.average || last), 2)}</dd></div>
        <div><dt>Strategy</dt><dd>{order.strategy}</dd></div>
      </dl>
      <Steps order={order} />
      <h3>History</h3>
      <ol className="history">
        {order.events.toReversed().map((e, i) => (
          <li key={order.events.length - i} data-kind={e.kind}><span>{e.text}</span><time>{clock(e.time)}</time></li>
        ))}
      </ol>
    </div>
  )
}

function Actions({ order }: { order: Order }) {
  const book = useBook()
  // Null before the question, so that the focus only comes back to the button from an answer.
  const [asking, setAsking] = useState<boolean | null>(null)
  if (asking && can(order.status, 'cancel')) {
    return (
      <div className="detail__actions" role="group" aria-label="Cancel order">
        <span>Cancel the open {num(remaining(order), 0)} shares?</span>
        <button type="button" autoFocus className="button button--quiet button--small" onClick={() => setAsking(false)}>Keep</button>
        <button type="button" className="button button--small button--stop" onClick={() => { book.cancel([order.id]); setAsking(false) }}>Cancel order</button>
      </div>
    )
  }
  if (isDone(order.status) && !book.canAllocate(order)) return null
  return (
    <div className="detail__actions">
      {can(order.status, 'release') && <button type="button" className="button button--small" onClick={() => book.release([order.id])}>Release</button>}
      {book.canAllocate(order) && <button type="button" className="button button--small" onClick={() => shell.openPanel('allocation')}>Allocate</button>}
      {!isDone(order.status) && (
        <select className="input" aria-label="Trader" value={order.trader ?? ''} onChange={(e) => book.assign([order.id], e.target.value)}>
          {!order.trader && <option value="" disabled>Nobody yet</option>}
          {Object.keys(TRADERS).map((name) => <option key={name}>{name}</option>)}
        </select>
      )}
      {can(order.status, 'cancel') && <button type="button" className="button button--quiet button--small" autoFocus={asking === false} onClick={() => setAsking(true)}>Cancel</button>}
    </div>
  )
}

/** The way of the order at a glance. The history below has every detail. */
function Steps({ order }: { order: Order }) {
  const ended = order.events.find((e) => e.kind === 'rejected' || e.kind === 'cancelled')
  let steps = STEPS.map(([label, kind]) => ({ label, event: order.events.find((e) => e.kind === kind) }))
  // An order that was stopped shows only what has happened, and the allocation if there is one to do.
  if (ended) {
    steps = [...steps.filter((s) => s.event || (s.label === 'Allocated' && order.filled > 0)), { label: ended.kind === 'rejected' ? 'Rejected' : 'Cancelled', event: ended }]
      .sort((a, b) => (a.event?.time ?? Infinity) - (b.event?.time ?? Infinity))
  }
  const next = steps.findIndex((s) => !s.event)
  return (
    <ol className="steps" aria-label="Progress">
      {steps.map(({ label, event }, i) => (
        <li key={label} data-state={event && event === ended ? 'ended' : event ? 'done' : i === next ? 'next' : 'later'}>
          <span>{label}</span><time>{event ? clock(event.time, false) : label === 'Filled' && order.filled ? filledShare(order) : '–'}</time>
        </li>
      ))}
    </ol>
  )
}

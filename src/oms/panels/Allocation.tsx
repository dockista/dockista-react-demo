import { useId } from 'react'
import { usePanelState } from '@dockista/react'
import { num, short } from '../../shell/format'
import { balance, bookingPrice, parsePercent, problem, split } from '../data/allocation'
import { isDone } from '../data/orders'
import { client } from '../data/reference'
import { useBook } from '../desk'

const twoDigits = (percent: number): string => percent.toFixed(2)

export default function Allocation() {
  const book = useBook()
  const id = useId()
  // What was typed, per order, so that nothing is lost when another order is looked at.
  const [stored, setState] = usePanelState<{ drafts?: Record<string, string[]> } | null>()
  const order = book.selected()
  const { accounts } = client(order.client)
  const names = Object.keys(accounts)
  const usual = Object.values(accounts).map(twoDigits)
  const booked = order.allocation
  const texts = booked ? booked.map((a) => twoDigits(a.percent)) : stored?.drafts?.[order.id] ?? usual
  const shares = texts.map(parsePercent)
  const error = problem(shares)
  const numbers = shares.map((s) => s ?? 0)
  const total = numbers.reduce((a, b) => a + b, 0)

  const isOpen = !isDone(order.status)
  // While the order is open this is a plan for all of it. Then what was filled is divided.
  const quantity = isOpen ? order.quantity : order.filled
  const price = bookingPrice(order.average) || order.limit || book.prices.last(order.symbol)
  // With a wrong sum each account shows its own share, not one of a wrong whole.
  const quantities = error ? numbers.map((n) => Math.floor((quantity * n) / 100)) : split(quantity, numbers)
  const given = quantities.reduce((a, b) => a + b, 0)
  // Rounded one by one, the values would not add up to the total.
  const values = split(Math.round(given * price), quantities)
  const edit = (next: string[]) => setState({ drafts: { ...stored?.drafts, [order.id]: next } })

  if (quantity === 0) {
    return <div className="empty"><div className="none"><strong>Nothing to allocate</strong><span>Order {order.id} ended without a fill.</span></div></div>
  }
  return (
    <form
      className="scroll panel allocation"
      onSubmit={(e) => {
        e.preventDefault()
        if (!error && book.canAllocate(order)) book.allocate(order.id, Object.fromEntries(names.map((name, i) => [name, numbers[i]])))
      }}
    >
      <header>
        <div>
          <h2>{num(quantity, 0)} {order.symbol}</h2>
          <p className="muted">{isOpen ? (order.side === 'buy' ? 'Buying' : 'Selling') : order.side === 'buy' ? 'Bought' : 'Sold'} for {order.client}, order {order.id}</p>
        </div>
        <dl>
          <div><dt>{order.filled ? 'Average price' : 'Price'}</dt><dd>{num(price, order.filled ? 4 : 2)}</dd></div>
          <div><dt>Value</dt><dd>€{short(quantity * price, 2)}</dd></div>
        </dl>
      </header>
      <div className="flow flow--tall" aria-hidden>
        {names.map((name, i) => numbers[i] > 0 && <i key={name} style={{ flexGrow: numbers[i], '--step': i }} />)}
        {total < 100 && <i className="flow__rest" style={{ flexGrow: 100 - total }} />}
      </div>
      <table className="data">
        <thead><tr><th>Account</th><th className="num">Share, %</th><th className="num">Shares</th><th className="num from-s">Value, €</th></tr></thead>
        <tbody>
          {names.map((name, i) => (
            <tr key={name}>
              <td><label htmlFor={`${id}${i}`}><i className="key" style={{ '--step': i }} aria-hidden />{name}</label></td>
              <td className="num">
                <input
                  id={`${id}${i}`} className="input num" inputMode="decimal" autoComplete="off" value={texts[i]} readOnly={booked !== undefined}
                  aria-label={`Share of ${name} in percent`} aria-invalid={shares[i] === null} aria-describedby={`${id}e`}
                  onChange={(e) => edit(texts.with(i, e.target.value))}
                />
              </td>
              <td className="num strong">{num(quantities[i], 0)}</td>
              <td className="num from-s">{num(values[i], 0)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr><th scope="row">Total</th><td className="num" data-wrong={error !== null}>{num(total)}</td><td className="num">{num(given, 0)}</td><td className="num from-s">{num(given * price, 0)}</td></tr>
        </tfoot>
      </table>
      <footer>
        <p id={`${id}e`} role="status" className={error ? 'error' : 'muted'}>
          {booked ? 'Allocated and booked.' : error ?? (isOpen ? 'This is the plan. It can be booked when the order is done.' : `All ${num(quantity, 0)} shares are allocated.`)}
        </p>
        {!booked && (
          <div>
            {error
              ? <button type="button" className="button button--quiet" disabled={total === 0} onClick={() => edit(balance(numbers).map(twoDigits))}>Balance to 100 %</button>
              : <button type="button" className="button button--quiet" disabled={texts.every((t, i) => t === usual[i])} onClick={() => edit(usual)}>Usual split</button>}
            <button className="button" disabled={error !== null || isOpen}>Book allocation</button>
          </div>
        )}
      </footer>
    </form>
  )
}

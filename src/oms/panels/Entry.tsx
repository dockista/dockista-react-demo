import { useId, useState } from 'react'
import { usePanelState } from '@dockista/react'
import { num } from '../../shell/format'
import { Segmented } from '../../shell/parts'
import { isBlocked } from '../data/compliance'
import type { Check, Draft } from '../data/compliance'
import { can } from '../data/orders'
import type { Order } from '../data/orders'
import { parsePrice, parseQuantity } from '../data/input'
import { CLIENTS, INSTRUMENTS, STRATEGIES } from '../data/reference'
import { useBook } from '../desk'

interface Form { side: 'Buy' | 'Sell'; symbol: string; quantity: string; limit: string; client: string; strategy: string }
const EMPTY: Form = { side: 'Buy', symbol: 'HELX', quantity: '45,000', limit: '', client: CLIENTS[0].name, strategy: 'VWAP' }
const WORDS: Record<Check['result'], string> = { pass: 'Passed', note: 'Note', block: 'Blocked' }

export default function Entry() {
  const book = useBook()
  const id = useId()
  const [stored, setForm] = usePanelState<Partial<Form> | null>()
  const form = { ...EMPTY, ...stored }
  const [created, setCreated] = useState<Order | null>(null)
  const set = (change: Partial<Form>) => { setForm({ ...form, ...change }); setCreated(null) }

  const last = book.prices.last(form.symbol)
  const quantity = parseQuantity(form.quantity)
  const isLimit = form.limit.trim() !== ''
  const limit = isLimit ? parsePrice(form.limit) : 0
  const quantityError = quantity === null ? 'Enter whole shares, for example 45,000.' : ''
  const limitError = limit === null ? 'Enter a price in euros, or nothing for a market order.' : ''
  const draft: Draft | null = quantity === null || limit === null ? null
    : { symbol: form.symbol, side: form.side === 'Buy' ? 'buy' : 'sell', type: isLimit ? 'limit' : 'market', limit, quantity, client: form.client }
  const checks = draft && book.check(draft)
  const blocks = checks?.filter((c) => c.result === 'block').length ?? 0

  return (
    <form
      className="scroll panel entry"
      onSubmit={(e) => {
        e.preventDefault()
        if (!draft || !checks || isBlocked(checks)) return
        const order = book.submit(draft, form.strategy)
        book.select(order.id)
        setCreated(order)
      }}
    >
      <Segmented label="Side" options={['Buy', 'Sell']} value={form.side} onChange={(side) => set({ side })} />
      <div className="field">
        <label htmlFor={`${id}s`}>Instrument</label>
        <select id={`${id}s`} className="input" value={form.symbol} onChange={(e) => set({ symbol: e.target.value, limit: '' })}>
          {INSTRUMENTS.map((i) => <option key={i.symbol} value={i.symbol}>{i.symbol}, {i.name}</option>)}
        </select>
      </div>
      <div className="entry__pair">
        <div className="field">
          <label htmlFor={`${id}q`}>Shares</label>
          <input id={`${id}q`} className="input num" inputMode="numeric" autoComplete="off" value={form.quantity} aria-invalid={quantityError !== ''} aria-describedby={`${id}qe`} onChange={(e) => set({ quantity: e.target.value })} onBlur={() => draft && num(draft.quantity, 0) !== form.quantity && set({ quantity: num(draft.quantity, 0) })} />
        </div>
        <div className="field">
          <label htmlFor={`${id}l`}>Limit</label>
          <input id={`${id}l`} className="input num" inputMode="decimal" autoComplete="off" placeholder={`Market, ${num(last)}`} value={form.limit} aria-invalid={limitError !== ''} aria-describedby={`${id}le`} onChange={(e) => set({ limit: e.target.value })} />
        </div>
      </div>
      <p id={`${id}qe`} className="error">{quantityError}</p>
      <p id={`${id}le`} className="error">{limitError}</p>
      <div className="field">
        <label htmlFor={`${id}c`}>Client</label>
        <select id={`${id}c`} className="input" value={form.client} onChange={(e) => set({ client: e.target.value })}>
          {CLIENTS.map((c) => <option key={c.name}>{c.name}</option>)}
        </select>
      </div>
      <div className="field">
        <span className="label">Strategy</span>
        <Segmented small label="Strategy" options={Object.keys(STRATEGIES)} value={form.strategy} onChange={(strategy) => set({ strategy })} />
      </div>
      <section className="checks" aria-label="Checks before the trade">
        <h3>Checks</h3>
        {checks ? (
          <ul>
            {checks.map((c) => (
              <li key={c.rule} data-result={c.result}>
                <div><strong>{c.rule}</strong><span>{WORDS[c.result]}</span></div>
                <p>{c.text}</p>
                {c.fix && (
                  <button type="button" className="button button--quiet button--small" onClick={() => set(c.fix!.quantity ? { quantity: num(c.fix!.quantity, 0) } : { limit: String(c.fix!.limit) })}>{c.fix.label}</button>
                )}
              </li>
            ))}
          </ul>
        ) : <p className="muted">They run as soon as the order is complete.</p>}
      </section>
      <footer>
        {created ? (
          <div className="entry__done" role="status">
            <span>Order {created.id} is {can(created.status, 'release') ? 'ready' : 'released'}</span>
            {can(created.status, 'release') && <button type="button" className="button button--small" onClick={() => book.release([created.id])}>Release now</button>}
          </div>
        ) : (
          <button className="button" disabled={!checks || blocks > 0}>
            {blocks ? `Blocked by ${blocks === 1 ? 'a check' : `${blocks} checks`}` : draft ? `Create order, ${draft.side} ${num(draft.quantity, 0)} ${draft.symbol}` : 'Create order'}
          </button>
        )}
      </footer>
    </form>
  )
}

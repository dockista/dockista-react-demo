import { useId, useState } from 'react'
import { usePanelState } from '@dockista/react'
import { num, short } from '../../shell/format'
import { Segmented } from '../../shell/parts'
import { useMarket } from '../desk'

interface Draft { side: 'Buy' | 'Sell'; type: 'Market' | 'Limit'; quantity: string; price: string }
const EMPTY: Draft = { side: 'Buy', type: 'Limit', quantity: '100', price: '' }

export default function Ticket() {
  const market = useMarket()
  const id = useId()
  // Kept in the layout, so it goes along when the panel moves to another window.
  const [stored, setDraft] = usePanelState<Partial<Draft> | null>()
  const draft = { ...EMPTY, ...stored }
  const set = (change: Partial<Draft>) => setDraft({ ...draft, ...change })
  const [message, setMessage] = useState('')

  const { symbol, last, digits } = market.get(market.selected())
  const { bids, asks } = market.book(symbol)
  const quantity = Number(draft.quantity)
  const price = draft.type === 'Market' || !draft.price ? (draft.side === 'Buy' ? asks[0].price : bids[0].price) : Number(draft.price)
  const badQuantity = !Number.isInteger(quantity) || quantity <= 0
  const badPrice = !(price > 0)

  return (
    <form
      className="scroll panel ticket"
      onSubmit={(e) => {
        e.preventDefault()
        if (badQuantity || badPrice) return
        const order = market.submit({ symbol, side: draft.side === 'Buy' ? 'buy' : 'sell', type: draft.type === 'Market' ? 'market' : 'limit', quantity, price })
        setMessage(order.status === 'filled' ? `Filled ${num(quantity, 0)} ${symbol} at ${num(order.price, digits)}` : `Order ${order.id} is working`)
      }}
    >
      <div className="sides" role="group" aria-label="Side">
        {(['Buy', 'Sell'] as const).map((side) => (
          <button key={side} type="button" aria-pressed={draft.side === side} data-side={side} onClick={() => set({ side })}>
            <span>{side}</span><strong>{num(side === 'Buy' ? asks[0].price : bids[0].price, digits)}</strong>
          </button>
        ))}
      </div>
      <Segmented small label="Order type" options={['Limit', 'Market']} value={draft.type} onChange={(type) => set({ type })} />
      <div className="field">
        <label htmlFor={`${id}q`}>Quantity</label>
        <input id={`${id}q`} className="input" inputMode="numeric" value={draft.quantity} aria-invalid={badQuantity} onChange={(e) => set({ quantity: e.target.value })} />
        <div className="presets">
          {[100, 500, 1000].map((n) => <button key={n} type="button" className="button button--quiet button--small" onClick={() => set({ quantity: String(n) })}>{num(n, 0)}</button>)}
        </div>
      </div>
      {draft.type === 'Limit' && (
        <div className="field">
          <label htmlFor={`${id}p`}>Limit price</label>
          <input id={`${id}p`} className="input" inputMode="decimal" placeholder={num(last, digits)} value={draft.price} aria-invalid={badPrice} onChange={(e) => set({ price: e.target.value })} />
        </div>
      )}
      <button className="button" data-side={draft.side} disabled={badQuantity || badPrice}>
        {draft.side} {badQuantity ? '' : num(quantity, 0)} {symbol}
      </button>
      <p className="ticket__note" role="status">
        {badQuantity ? 'Enter a whole number above zero.' : badPrice ? 'Enter a price above zero.' : message || `About $${short(quantity * price, 2)}`}
      </p>
    </form>
  )
}

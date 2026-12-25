import { usePanelState } from '@dockista/react'
import { Segmented } from '../../shell/parts'
import { useBook } from '../desk'
import { Only, Points } from '../parts'

export default function Cost() {
  const book = useBook()
  const [stored, setState] = usePanelState<{ against?: 'Arrival' | 'VWAP' } | null>()
  const against = stored?.against ?? 'Arrival'
  const trader = book.trader()
  const rows = book.orders()
    .filter((o) => o.filled > 0 && (trader === null || o.trader === trader))
    .map((order) => ({ order, value: book.quality(order)[against === 'Arrival' ? 'againstArrival' : 'againstVwap']!, weight: order.filled * order.average }))
    .sort((a, b) => a.value - b.value)
  const weight = rows.reduce((sum, r) => sum + r.weight, 0)
  const average = weight ? rows.reduce((sum, r) => sum + r.value * r.weight, 0) / weight : null
  const most = Math.max(...rows.map((r) => Math.abs(r.value)), 1)

  return (
    <div className="panel">
      <div className="cost__head">
        <div><strong><Points value={average} /></strong><span className="muted">basis points against {against === 'VWAP' ? 'the market average' : 'the price on arrival'}, weighted by value</span></div>
        <Only onClear={() => book.showTrader(null)}>{trader}</Only>
        <Segmented small label="Compare with" options={['Arrival', 'VWAP']} value={against} onChange={(next) => setState({ against: next })} />
      </div>
      <div className="cost__axis" aria-hidden><span><i>Worse</i><i>Better</i></span></div>
      <div className="scroll cost">
        {rows.map(({ order, value }) => (
          <button key={order.id} type="button" aria-pressed={order === book.selected()} onClick={() => book.select(order.id)}>
            <span className="strong">{order.symbol}</span>
            <span className="muted from-s">{order.id}</span>
            <span className="cost__bar" aria-hidden><i data-tone={value < 0 ? 'down' : 'up'} style={{ '--share': Math.abs(value) / most }} /></span>
            <span className="num"><Points value={value} /></span>
          </button>
        ))}
        {rows.length === 0 && <div className="none"><strong>Nothing to compare</strong><span>No order here has a fill yet.</span></div>}
      </div>
    </div>
  )
}

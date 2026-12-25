import { usePanelState } from '@dockista/react'
import { clock, num } from '../../shell/format'
import { Segmented } from '../../shell/parts'
import { useBook } from '../desk'
import { Only, SideLabel } from '../parts'

const SHOWN = 150

export default function Executions() {
  const book = useBook()
  const [stored, setState] = usePanelState<{ scope?: 'All orders' | 'This order' } | null>()
  const scope = stored?.scope ?? 'All orders'
  const { id, symbol } = book.selected()
  const venue = book.venue()
  const rows = book.executions().filter((e) => (scope === 'All orders' || e.order === id) && (venue === null || e.venue === venue))
  return (
    <div className="panel">
      <div className="panel-head tools">
        <Segmented small label="Orders" options={['All orders', 'This order']} value={scope} onChange={(next) => setState({ scope: next })} />
        <Only onClear={() => book.showVenue(null)}>{venue}</Only>
        <span className="muted from-s">{num(rows.length, 0)} fills{scope === 'This order' && ` of ${symbol}`}</span>
      </div>
      <div className="scroll">
        <table className="data">
          <thead><tr><th className="from-s">Time</th><th>Symbol</th><th>Side</th><th className="num">Shares</th><th className="num">Price</th><th className="from-s">Venue</th><th className="from-m">Order</th></tr></thead>
          <tbody>
            {rows.slice(0, SHOWN).map((e) => (
              <tr key={e.id} aria-selected={scope === 'All orders' && e.order === id}>
                <td className="muted from-s">{clock(e.time)}</td>
                <td><button type="button" className="link strong" aria-label={`Show order ${e.order}, ${e.symbol}`} onClick={() => book.select(e.order)}>{e.symbol}</button></td>
                <td><SideLabel side={e.side} /></td>
                <td className="num">{num(e.quantity, 0)}</td>
                <td className="num">{num(e.price)}</td>
                <td className="from-s">{e.venue}</td>
                <td className="muted from-m">{e.order}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <div className="none"><strong>No fills yet</strong><span>{venue ? `Nothing from ${venue} here.` : `Order ${id} is waiting for its first one.`}</span></div>}
      </div>
    </div>
  )
}

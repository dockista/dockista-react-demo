import { usePanelState } from '@dockista/react'
import { num, short } from '../../shell/format'
import { Segmented } from '../../shell/parts'
import { split } from '../data/allocation'
import { advantage, isDone } from '../data/orders'
import { VENUES } from '../data/reference'
import { useBook } from '../desk'
import { Meter, Points } from '../parts'

export default function Routing() {
  const book = useBook()
  const [stored, setState] = usePanelState<{ scope?: 'All orders' | 'This order' } | null>()
  const scope = stored?.scope ?? 'All orders'
  const selected = book.selected()
  const slices = (scope === 'All orders' ? book.orders() : [selected]).flatMap((o) => o.slices)
  const fills = book.executions().filter((e) => scope === 'All orders' || e.order === selected.id)
  const rows = VENUES.map(({ name, kind }) => {
    const here = slices.filter((s) => s.venue === name)
    // What is still on its way neither counts for nor against a venue.
    const sent = here.reduce((sum, s) => sum + (isDone(s.status) ? s.quantity : s.filled), 0)
    const filled = here.reduce((sum, s) => sum + s.filled, 0)
    const own = fills.filter((e) => e.venue === name)
    const volume = own.reduce((sum, e) => sum + e.quantity, 0)
    const edge = own.reduce((sum, e) => sum + e.quantity * advantage(e.side, e.price, book.prices.at(e.symbol, e.time)), 0)
    return { name, kind, sent, filled, edge: volume ? edge / volume : null }
  })
  const total = rows.reduce((sum, r) => sum + r.filled, 0)
  const shares = split(100, rows.map((r) => r.filled))

  return (
    <div className="panel">
      <div className="panel-head tools">
        <Segmented small label="Orders" options={['All orders', 'This order']} value={scope} onChange={(next) => setState({ scope: next })} />
        <span className="muted from-s">{short(total)} shares filled{scope === 'This order' && ` of ${selected.symbol}`}</span>
      </div>
      <div className="flow" aria-hidden>
        {rows.map((r, i) => r.filled > 0 && <i key={r.name} data-dim={book.venue() !== null && book.venue() !== r.name} style={{ flexGrow: r.filled, '--step': i }} />)}
      </div>
      <div className="scroll">
        <table className="data">
          <thead><tr><th>Venue</th><th className="num from-xs">Share</th><th className="num from-s">Sent</th><th>Fill rate</th><th className="num" title="Basis points better or worse than the last price at that moment">Price, bp</th></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.name} aria-selected={book.venue() === r.name}>
                <td><button type="button" className="link" aria-pressed={book.venue() === r.name} onClick={() => book.showVenue(r.name)}><i className="key" style={{ '--step': i }} aria-hidden /><span className="strong">{r.name}</span><span className="muted from-m name">{r.kind}</span></button></td>
                <td className="num from-xs">{shares[i]} %</td>
                <td className="num from-s">{num(r.sent, 0)}</td>
                <td>{r.sent ? <><span className="from-xs"><Meter share={r.filled / r.sent} /></span>{num((r.filled / r.sent) * 100, 0)} %</> : <span className="muted">–</span>}</td>
                <td className="num"><Points value={r.edge} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

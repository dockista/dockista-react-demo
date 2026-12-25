import { Fragment, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { openMenu } from '@dockista/dom'
import { usePanelState } from '@dockista/react'
import { clock, num, short } from '../../shell/format'
import { Icon } from '../../shell/parts'
import { can, isDone, remaining } from '../data/orders'
import type { Order, Status } from '../data/orders'
import { TRADERS, instrument } from '../data/reference'
import { useBook } from '../desk'
import { Meter, Only, SideLabel, StatusLabel, filledShare } from '../parts'

const VIEWS: Record<string, Status[] | null> = {
  All: null, New: ['new'], Ready: ['checked'], Working: ['working', 'partial'], Filled: ['filled'], Stopped: ['cancelled', 'rejected'],
}
/** Numbers start with the largest, names with A. */
const SORTS: Record<string, (o: Order) => number | string> = {
  Order: (o) => o.id, Symbol: (o) => o.symbol, Quantity: (o) => o.quantity, Filled: (o) => o.filled / o.quantity, Client: (o) => o.client, Trader: (o) => o.trader ?? '~',
}
const startsDown = (name: string): boolean => ['Order', 'Quantity', 'Filled'].includes(name)
interface State { view: string; search: string; sort: string; reverse: boolean; open: number[]; picked: number[] }
const EMPTY: State = { view: 'All', search: '', sort: 'Order', reverse: false, open: [], picked: [] }

const toggle = (list: number[], id: number): number[] => (list.includes(id) ? list.filter((i) => i !== id) : [...list, id])
const plural = (count: number): string => `${count} order${count === 1 ? '' : 's'}`

export default function Orders() {
  const book = useBook()
  const [stored, setState] = usePanelState<Partial<State> | null>()
  const state = { ...EMPTY, ...stored }
  const set = (change: Partial<State>) => setState({ ...state, ...change })

  const all = book.orders()
  const trader = book.trader()
  const words = state.search.toLowerCase().trim()
  const inView = (o: Order, view: string) => VIEWS[view]?.includes(o.status) ?? true
  const found = all.filter((o) =>
    (trader === null || o.trader === trader) &&
    (!words || `${o.id} ${o.symbol} ${instrument(o.symbol).name} ${o.client} ${o.trader ?? 'nobody'} ${o.side}`.toLowerCase().includes(words)))
  const value = SORTS[state.sort]
  const isDown = startsDown(state.sort) !== state.reverse
  const rows = found.filter((o) => inView(o, state.view)).sort((a, b) => {
    const [x, y] = [value(a), value(b)]
    return (x < y ? -1 : x > y ? 1 : 0) * (isDown ? -1 : 1) || b.id - a.id
  })
  const current = book.selected()
  // One row can be reached with Tab, the others with the arrow keys.
  const stop = rows.includes(current) ? current : rows[0]
  const body = useRef<HTMLTableSectionElement>(null)
  // Other panels can choose an order as well. Its row comes into view.
  useEffect(() => {
    body.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [current.id])
  // Only what is shown: nobody should cancel an order that a filter hides.
  const picked = rows.filter((o) => state.picked.includes(o.id))
  const allPicked = rows.length > 0 && picked.length === rows.length

  function onKeyDown(e: KeyboardEvent<HTMLTableRowElement>, order: Order) {
    if (e.target !== e.currentTarget) return
    const isOpen = state.open.includes(order.id)
    const go = (row: Element | null) => {
      if (!(row instanceof e.currentTarget.ownerDocument.defaultView!.HTMLElement)) return
      row.focus()
      book.select(Number(row.dataset.order))
    }
    if (e.key === 'ArrowDown') go(e.currentTarget.nextElementSibling)
    else if (e.key === 'ArrowUp') go(e.currentTarget.previousElementSibling)
    else if (e.key === 'ArrowRight' && !isOpen && order.slices.length) set({ open: [...state.open, order.id] })
    else if (e.key === 'ArrowLeft' && isOpen) set({ open: toggle(state.open, order.id) })
    else if (e.key === ' ') set({ picked: toggle(state.picked, order.id) })
    else return
    e.preventDefault()
  }

  const head = (name: string, className = '') => (
    <th className={className} aria-sort={state.sort === name ? (isDown ? 'descending' : 'ascending') : undefined}>
      <button type="button" onClick={() => set({ sort: name, reverse: state.sort === name && !state.reverse })}>
        {name}<span className="sort" aria-hidden>{state.sort === name ? (isDown ? '↓' : '↑') : ''}</span>
      </button>
    </th>
  )

  return (
    <div className="panel orders">
      <div className="orders__tools">
        <div className="segmented segmented--small" role="group" aria-label="Status">
          {Object.keys(VIEWS).map((view) => (
            <button key={view} type="button" aria-pressed={state.view === view} onClick={() => set({ view })}>
              {view}<small>{found.filter((o) => inView(o, view)).length}</small>
            </button>
          ))}
        </div>
        <Only onClear={() => book.showTrader(null)}>{trader}</Only>
        <label className="search">
          <Icon name="search" size={13} />
          <input type="search" placeholder="Symbol, client, trader" aria-label="Search orders" value={state.search} onChange={(e) => set({ search: e.target.value })} />
        </label>
      </div>
      <div className="scroll" data-picked={picked.length > 0}>
        <table className="data" role="treegrid" aria-label="Orders">
          <thead>
            <tr>
              <th className="pick"><input type="checkbox" aria-label="Pick all orders shown" ref={(el) => { if (el) el.indeterminate = picked.length > 0 && !allPicked }} checked={allPicked} onChange={() => set({ picked: allPicked ? [] : rows.map((o) => o.id) })} /></th>
              {head('Order', 'expand')}
              <th className="from-l">Time</th>
              {head('Symbol')}
              <th>Side</th>
              {head('Quantity', 'num from-s')}
              {head('Filled', 'from-m')}
              <th>Status</th>
              <th className="num from-l">Average</th>
              <th className="num from-l">Limit</th>
              {head('Client', 'from-xl')}
              {head('Trader', 'from-m')}
            </tr>
          </thead>
          <tbody ref={body}>
            {rows.map((o) => {
              const isOpen = state.open.includes(o.id)
              const row = { 'data-order': o.id, onClick: () => book.select(o.id), onKeyDown: (e: KeyboardEvent<HTMLTableRowElement>) => onKeyDown(e, o) }
              return (
                <Fragment key={o.id}>
                  <tr {...row} tabIndex={o === stop ? 0 : -1} aria-level={1} aria-selected={o === current} aria-expanded={o.slices.length ? isOpen : undefined}>
                    <td className="pick"><input type="checkbox" tabIndex={-1} aria-label={`Pick order ${o.id}`} checked={state.picked.includes(o.id)} onClick={(e) => e.stopPropagation()} onChange={() => set({ picked: toggle(state.picked, o.id) })} /></td>
                    <td className="expand muted">
                      <button type="button" tabIndex={-1} aria-label={`${isOpen ? 'Hide' : 'Show'} the parts of order ${o.id}`} disabled={!o.slices.length} onClick={(e) => { e.stopPropagation(); set({ open: toggle(state.open, o.id) }) }}>
                        <Icon name="back" size={12} />
                      </button>
                      <span>{o.id}</span>
                    </td>
                    <td className="from-l muted">{clock(o.time, false)}</td>
                    <td><strong className="strong">{o.symbol}</strong><span className="from-xl muted name">{instrument(o.symbol).name}</span></td>
                    <td><SideLabel side={o.side} /></td>
                    <td className="num from-s">{num(o.quantity, 0)}</td>
                    <td className="from-m"><Meter share={o.filled / o.quantity} /><span className="muted share">{filledShare(o)}</span></td>
                    <td><StatusLabel status={o.status} /></td>
                    <td className="num from-l">{o.filled ? num(o.average) : <span className="muted">–</span>}</td>
                    <td className="num from-l">{o.limit ? num(o.limit) : <span className="muted">Market</span>}</td>
                    <td className="from-xl">{o.client}</td>
                    <td className="from-m">{o.trader ?? <span className="muted">Nobody</span>}</td>
                  </tr>
                  {isOpen && o.slices.map((s) => (
                    <tr key={s.id} {...row} className="part" tabIndex={-1} aria-level={2}>
                      <td className="pick" />
                      <td className="expand muted"><span>{s.id.slice(5)}</span></td>
                      <td className="from-l muted">{clock(s.time, false)}</td>
                      <td colSpan={2} className="muted">{s.venue}</td>
                      <td className="num from-s">{num(s.quantity, 0)}</td>
                      <td className="from-m"><Meter share={s.filled / s.quantity} /><span className="muted share">{filledShare(s)}</span></td>
                      <td><StatusLabel status={s.status} /></td>
                      <td className="num from-l">{s.filled ? num(s.average) : <span className="muted">–</span>}</td>
                      <td className="from-l" />
                      <td className="from-xl" />
                      <td className="from-m" />
                    </tr>
                  ))}
                </Fragment>
              )
            })}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="none">
            <strong>No orders match</strong>
            <button type="button" className="button button--quiet button--small" onClick={() => { set({ view: 'All', search: '' }); book.showTrader(null) }}>Show all orders</button>
          </div>
        )}
      </div>
      <Bulk
        picked={picked}
        clear={() => {
          set({ picked: [] })
          // The bar with the button goes away, so the focus returns to the list.
          body.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true })
        }}
      />
    </div>
  )
}

/** What can be done with all picked orders at once. */
function Bulk({ picked, clear }: { picked: Order[]; clear: () => void }) {
  const book = useBook()
  // Null before the question, so that the focus only comes back to the button from an answer.
  const [asking, setAsking] = useState<boolean | null>(null)
  if (!picked.length && asking !== null) setAsking(null)
  const [message, setMessage] = useState('')
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 5000)
    return () => clearTimeout(timer)
  }, [message])

  const ids = picked.map((o) => o.id)
  const ready = picked.filter((o) => can(o.status, 'release')).length
  const stoppable = picked.filter((o) => can(o.status, 'cancel'))
  const open = stoppable.reduce((sum, o) => sum + remaining(o), 0)
  const finish = (text: string) => { setMessage(text); clear() }

  if (!picked.length) return <div role="status">{message && <div className="bulk"><Icon name="check" /><span>{message}</span></div>}</div>
  return (
    <div className="bulk" role="group" aria-label="Picked orders">
      {asking ? (
        // With a key each, or React takes one button for another and the focus is lost.
        <Fragment key="question">
          <span>Cancel {plural(stoppable.length)}? {short(open)} shares are still open.</span>
          <button type="button" autoFocus className="button button--quiet button--small" onClick={() => setAsking(false)}>Keep</button>
          <button type="button" className="button button--small button--stop" onClick={() => finish(`${plural(book.cancel(ids).done)} cancelled`)}>Cancel {plural(stoppable.length)}</button>
        </Fragment>
      ) : (
        <Fragment key="actions">
          <strong>{picked.length} picked</strong>
          <button type="button" className="button button--small" disabled={!ready} onClick={() => finish(`${plural(book.release(ids).done)} released`)}>Release{ready ? ` ${ready}` : ''}</button>
          <button
            type="button" className="button button--quiet button--small" disabled={picked.every((o) => isDone(o.status))} aria-haspopup="menu"
            onClick={(e) => openMenu(
              Object.keys(TRADERS).map((name) => ({ label: name, run: () => finish(`${plural(book.assign(ids, name).done)} assigned to ${name}`) })),
              { label: 'Assign to', at: e.currentTarget, container: e.currentTarget.closest<HTMLElement>('.dk-root')! },
            )}
          >
            Assign
          </button>
          <button type="button" className="button button--quiet button--small" autoFocus={asking === false} disabled={!stoppable.length} onClick={() => setAsking(true)}>Cancel{stoppable.length ? ` ${stoppable.length}` : ''}</button>
          <button type="button" className="only" aria-label="Pick none" onClick={clear}><span aria-hidden>×</span></button>
        </Fragment>
      )}
    </div>
  )
}

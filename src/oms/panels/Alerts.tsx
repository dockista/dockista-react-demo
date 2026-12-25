import { useId, useState } from 'react'
import { usePanelState } from '@dockista/react'
import { clock } from '../../shell/format'
import { Segmented } from '../../shell/parts'
import type { Alert } from '../data/book'
import { useBook } from '../desk'

const LEVELS: Record<Alert['level'], string> = { high: 'High', medium: 'Medium', low: 'Low' }

interface State { view: 'Open' | 'Done'; writing: number | null; note: string }
const EMPTY: State = { view: 'Open', writing: null, note: '' }

export default function Alerts() {
  const book = useBook()
  const [stored, setState] = usePanelState<Partial<State> | null>()
  const state = { ...EMPTY, ...stored }
  const alerts = book.alerts()
  const shown = alerts.filter((a) => (state.view === 'Open') === !a.seen)
  const high = shown.filter((a) => a.level === 'high').length

  return (
    <div className="panel">
      <div className="panel-head tools">
        <Segmented small label="Alerts" options={['Open', 'Done']} value={state.view} onChange={(view) => setState({ ...state, view, writing: null })} />
        <span className="muted">{shown.length} {state.view === 'Open' ? 'open' : 'done'}{high > 0 && `, ${high} high`}</span>
      </div>
      <ul className="scroll alerts">
        {shown.map((a) => (
          <li key={a.id} data-level={a.level}>
            <div className="alerts__top"><span className="level">{LEVELS[a.level]}</span><strong>{a.rule}</strong><time className="muted">{clock(a.time, false)}</time></div>
            <p>{a.text}</p>
            {a.seen ? <p className="muted">{clock(a.seen.time, false)}: {a.seen.note}</p> : state.writing === a.id ? (
              <Acknowledge
                note={state.note} onNote={(note) => setState({ ...state, note })}
                onClose={() => setState({ ...state, writing: null, note: '' })}
                onSave={() => { book.acknowledge(a.id, state.note.trim()); setState({ ...state, writing: null, note: '' }) }}
              />
            ) : (
              <div className="alerts__actions">
                <button type="button" className="button button--quiet button--small" onClick={() => setState({ ...state, writing: a.id, note: '' })}>Acknowledge</button>
                <button type="button" className="button button--quiet button--small" aria-pressed={a.order === book.selected()} onClick={() => book.select(a.order.id)}>{a.order.symbol} {a.order.id}</button>
              </div>
            )}
          </li>
        ))}
        {shown.length === 0 && <li className="none"><strong>{state.view === 'Open' ? 'Nothing is open' : 'Nothing is done yet'}</strong><span>{state.view === 'Open' ? 'New alerts appear here.' : 'Acknowledged alerts appear here.'}</span></li>}
      </ul>
    </div>
  )
}

function Acknowledge({ note, onNote, onClose, onSave }: { note: string; onNote: (note: string) => void; onClose: () => void; onSave: () => void }) {
  const id = useId()
  const [isMissing, setMissing] = useState(false)
  return (
    <form className="alerts__form" onSubmit={(e) => { e.preventDefault(); if (note.trim()) onSave(); else setMissing(true) }}>
      <label htmlFor={id}>What was done about it?</label>
      <input id={id} className="input" autoFocus autoComplete="off" value={note} aria-invalid={isMissing && !note.trim()} aria-describedby={`${id}e`} onChange={(e) => onNote(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && onClose()} />
      <p id={`${id}e`} className="error" role="alert">{isMissing && !note.trim() && 'Write a note. The audit needs it.'}</p>
      <div className="alerts__actions">
        <button className="button button--small">Save</button>
        <button type="button" className="button button--quiet button--small" onClick={onClose}>Back</button>
      </div>
    </form>
  )
}

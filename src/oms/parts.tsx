import type { ReactNode } from 'react'
import { num, signed } from '../shell/format'
import type { Side, Status } from './data/orders'

/** One shape per state, so that they can be told apart without colour. */
const SHAPES: Record<Status, ReactNode> = {
  new: <circle cx="7" cy="7" r="5.2" strokeDasharray="2 2.08" />,
  checked: <><circle cx="7" cy="7" r="5.2" /><path d="M4.8 7.100l1.600 1.600L9.300 5.500" /></>,
  working: <><circle cx="7" cy="7" r="5.2" /><circle cx="7" cy="7" r="1.6" fill="currentColor" stroke="none" /></>,
  partial: <><circle cx="7" cy="7" r="5.2" /><path d="M7 4.200a2.800 2.800 0 010 5.600z" fill="currentColor" stroke="none" /></>,
  filled: <><circle cx="7" cy="7" r="5.8" fill="currentColor" stroke="none" /><path d="M4.700 7.200l1.600 1.600 3-3.300" stroke="var(--card)" /></>,
  cancelled: <><circle cx="7" cy="7" r="5.2" /><path d="M4.500 7h5" /></>,
  rejected: <><circle cx="7" cy="7" r="5.2" /><path d="M5.200 5.200l3.600 3.600M8.800 5.200L5.200 8.800" /></>,
}
const NAMES: Record<Status, string> = { new: 'New', checked: 'Ready', working: 'Working', partial: 'Partly filled', filled: 'Filled', cancelled: 'Cancelled', rejected: 'Rejected' }

export function StatusLabel({ status }: { status: Status }) {
  return (
    <span className="status" data-status={status} title={NAMES[status]}>
      <svg viewBox="0 0 14 14" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{SHAPES[status]}</svg>
      <span>{NAMES[status]}</span>
    </span>
  )
}

export const SideLabel = ({ side }: { side: Side }) => <span className={`side side--${side}`}>{side === 'buy' ? 'Buy' : 'Sell'}</span>

export const Meter = ({ share }: { share: number }) => <span className="meter" aria-hidden><i style={{ '--share': Math.min(1, share) }} /></span>

/** Basis points with a word, because the sign alone leaves open what is good. */
export function Points({ value, word }: { value: number | null; word?: boolean }) {
  if (value === null) return <span className="muted">–</span>
  const rounded = Number(value.toFixed(1))
  const text = rounded === 0 ? 'even' : rounded > 0 ? 'better' : 'worse'
  return <span className={rounded > 0 ? 'up' : rounded < 0 ? 'down' : 'muted'}>{signed(value, 1)}{word && ` bp ${text}`}</span>
}

/** Says that a panel shows only a part, and shows everything again. */
export function Only({ children, onClear }: { children: string | null; onClear: () => void }) {
  if (children === null) return null
  return <button type="button" className="only" onClick={onClear} aria-label={`Only ${children}. Show all`}>{children}<span aria-hidden>×</span></button>
}

/** Rounded down: 100 % is only what is complete. */
export const filledShare = (o: { filled: number; quantity: number }): string => `${Math.floor((o.filled * 100) / o.quantity)} %`
/** Always one decimal, so that a running sum keeps its width. */
export const millions = (value: number): string => `€${num(value / 1e6, 1)}M`
export const initials = (name: string): string => name.split(' ').map((part) => part[0]).join('')

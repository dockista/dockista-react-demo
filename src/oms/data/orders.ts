// What an order is, and how it may change. Both a client order and each of its parts at a venue go
// through the same states.

export type Side = 'buy' | 'sell'
export type Status = 'new' | 'checked' | 'working' | 'partial' | 'filled' | 'cancelled' | 'rejected'
export type Action = 'approve' | 'reject' | 'release' | 'fill' | 'complete' | 'cancel'

/** Every change that is allowed. What is not here cannot happen. */
export const TRANSITIONS: Record<Status, Partial<Record<Action, Status>>> = {
  new: { approve: 'checked', reject: 'rejected', cancel: 'cancelled' },
  checked: { release: 'working', cancel: 'cancelled' },
  working: { fill: 'partial', complete: 'filled', cancel: 'cancelled' },
  partial: { fill: 'partial', complete: 'filled', cancel: 'cancelled' },
  filled: {},
  cancelled: {},
  rejected: {},
}

export const can = (status: Status, action: Action): boolean => TRANSITIONS[status][action] !== undefined
export const isDone = (status: Status): boolean => Object.keys(TRANSITIONS[status]).length === 0

export function advance(status: Status, action: Action): Status {
  const next = TRANSITIONS[status][action]
  if (!next) throw new Error(`Cannot ${action} an order that is ${status}`)
  return next
}

interface Fillable { quantity: number; filled: number; average: number; status: Status }

export const remaining = ({ quantity, filled }: Fillable): number => quantity - filled

/** Books a fill: filled quantity, average price and state change together. */
export function fill(item: Fillable, quantity: number, price: number): void {
  if (!(quantity > 0) || quantity > remaining(item)) throw new Error(`Cannot fill ${quantity} of ${remaining(item)}`)
  const status = advance(item.status, quantity === remaining(item) ? 'complete' : 'fill')
  item.average = (item.filled * item.average + quantity * price) / (item.filled + quantity)
  item.filled += quantity
  item.status = status
}

/** Basis points better (+) or worse (−) than a price to compare with. */
export const advantage = (side: Side, average: number, benchmark: number): number =>
  ((side === 'buy' ? benchmark - average : average - benchmark) / benchmark) * 10_000

export interface Slice extends Fillable {
  id: string
  order: number
  venue: string
  time: number
}

export interface Event {
  time: number
  kind: 'received' | 'checked' | 'rejected' | 'assigned' | 'released' | 'routed' | 'fill' | 'filled' | 'expired' | 'cancelled' | 'allocated'
  text: string
}

export interface Share { account: string; percent: number; quantity: number }

export interface Order extends Fillable {
  id: number
  time: number
  symbol: string
  side: Side
  type: 'market' | 'limit'
  /** Zero for a market order. */
  limit: number
  client: string
  strategy: string
  trader: string | null
  /** The price when the order came in. */
  arrival: number
  released?: number
  ended?: number
  slices: Slice[]
  events: Event[]
  allocation?: Share[]
}

export interface Execution {
  id: number
  time: number
  order: number
  symbol: string
  side: Side
  venue: string
  quantity: number
  price: number
}

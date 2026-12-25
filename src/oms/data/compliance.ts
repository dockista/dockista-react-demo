// The checks an order passes before it may go to the market. Each one says in words what it found.
import { num, short } from '../../shell/format.ts'
import { client, holding, instrument } from './reference.ts'
import { isDone } from './orders.ts'
import type { Order } from './orders.ts'

export type Draft = Pick<Order, 'symbol' | 'side' | 'type' | 'limit' | 'quantity' | 'client'>

export interface Check {
  rule: string
  result: 'pass' | 'note' | 'block'
  text: string
  /** The change that would let the order pass. */
  fix?: { label: string; quantity?: number; limit?: number }
}

const COLLAR = 0.05
/** A limit this far on the other side is a typing error too. */
const UNREACHABLE = 0.2
const NOTE_LIQUIDITY = 0.05
const BLOCK_LIQUIDITY = 0.25
const REPEAT_MINUTES = 15

/** Rounded down to hundreds, as nobody orders 71,317 shares. */
const hundreds = (quantity: number): number => Math.floor(quantity / 100) * 100

/** @param earlier orders already in the book: one may be the same, others may sell the same shares */
export function check(draft: Draft, last: number, earlier: readonly Order[], now: number): Check[] {
  const { symbol, side, quantity } = draft
  const { name, volume, restricted } = instrument(symbol)
  const { limit: mandate } = client(draft.client)
  const checks: Check[] = []
  const add = (rule: string, result: Check['result'], text: string, fix?: Check['fix']): void => { checks.push({ rule, result, text, ...(fix && { fix }) }) }
  const reduce = (to: number): Check['fix'] => (to > 0 ? { label: `Reduce to ${num(to, 0)}`, quantity: to } : undefined)

  if (restricted) add('Restricted list', 'block', `${name} may not be traded for clients, because ${restricted}.`)
  else add('Restricted list', 'pass', `${name} is free to trade.`)

  const price = draft.type === 'limit' ? draft.limit : last
  const value = quantity * price
  if (value > mandate) add('Order value', 'block', `The order is worth €${short(value, 2)}. The mandate allows €${short(mandate, 2)} per order.`, reduce(hundreds(mandate / price)))
  else add('Order value', 'pass', `€${short(value, 2)} of €${short(mandate, 2)} allowed per order.`)

  if (side === 'sell') {
    const held = holding(draft.client, symbol)
    const promised = earlier.filter((o) => o.client === draft.client && o.symbol === symbol && o.side === 'sell')
      .reduce((sum, o) => sum + (isDone(o.status) ? o.filled : o.quantity), 0)
    const free = held - promised
    const text = `The client holds ${num(held, 0)} shares${promised ? `, ${num(promised, 0)} of them in other sell orders today` : ''}.`
    if (quantity > free) add('Holdings', 'block', `${text} It cannot sell ${num(quantity, 0)}, because short sales are not agreed.`, reduce(free))
    else add('Holdings', 'pass', text)
  }

  if (draft.type === 'limit') {
    const away = side === 'buy' ? draft.limit / last - 1 : 1 - draft.limit / last
    const at = Number(last.toFixed(2))
    const most = away > 0 ? COLLAR : UNREACHABLE
    const where = away > 0 === (side === 'buy') ? 'above' : 'below'
    if (Math.abs(away) > most) add('Limit price', 'block', `The limit is ${num(Math.abs(away) * 100, 1)} % ${where} the last price. More than ${most * 100} % counts as a typing error.`, { label: `Use ${num(at)}`, limit: at })
    else add('Limit price', 'pass', away > 0 ? 'The limit can be filled at once.' : `The limit is ${num(-away * 100, 1)} % away from the last price.`)
  }

  const share = quantity / volume
  const shareText = `${num(share * 100, 1)} % of the volume of an average day`
  if (share > BLOCK_LIQUIDITY) add('Liquidity', 'block', `The order is ${shareText}. Above ${BLOCK_LIQUIDITY * 100} % the desk head has to agree.`, reduce(hundreds(volume * BLOCK_LIQUIDITY)))
  else if (share > NOTE_LIQUIDITY) add('Liquidity', 'note', `The order is ${shareText}. Expect it to move the price.`)
  else add('Liquidity', 'pass', `${shareText}.`)

  const twin = earlier.find((o) => o.client === draft.client && o.symbol === symbol && o.side === side && o.quantity === quantity && now - o.time < REPEAT_MINUTES * 60_000 && o.status !== 'cancelled' && o.status !== 'rejected')
  if (twin) add('Sent twice', 'note', `Order ${twin.id} is the same and came ${Math.max(1, Math.round((now - twin.time) / 60_000))} min ago.`)

  return checks
}

export const isBlocked = (checks: readonly Check[]): boolean => checks.some((c) => c.result === 'block')

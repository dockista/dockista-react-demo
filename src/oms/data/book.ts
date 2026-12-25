// The order book of the desk: takes orders, checks, routes, fills and allocates them. Plain objects
// and one version number, so that every window can read it.
import { num } from '../../shell/format.ts'
import { random } from '../../trading/market.ts'
import { split } from './allocation.ts'
import { check, isBlocked } from './compliance.ts'
import type { Check, Draft } from './compliance.ts'
import { MORNING } from './morning.ts'
import type { Seed } from './morning.ts'
import { advance, advantage, can, fill, isDone, remaining } from './orders.ts'
import type { Event, Execution, Order, Share, Slice } from './orders.ts'
import { createPrices } from './prices.ts'
import { CLIENTS, INSTRUMENTS, STRATEGIES, TRADERS, VENUES } from './reference.ts'

export interface Alert {
  id: number
  time: number
  level: 'high' | 'medium' | 'low'
  rule: string
  text: string
  order: Order
  /** Who has seen it, and what they say about it. */
  seen?: { time: number; note: string }
}

/** What a bulk action did: how many it changed, and what it left alone. */
export interface Outcome { done: number; skipped: number }

/** Basis points better (+) or worse (−) than each benchmark, or null before the first fill. */
export interface Quality { arrival: number; vwap: number; againstArrival: number | null; againstVwap: number | null }

const MAX_ORDERS = 120
const MAX_EXECUTIONS = 600
/** An order that costs more basis points than this is worth an alert. */
const COSTLY = 25

export type Book = ReturnType<typeof createBook>

export function createBook(start = Date.now(), seed = 21) {
  const rnd = random(seed)
  const pick = <T>(list: readonly T[], weights: readonly number[]): T => {
    let at = rnd() * weights.reduce((a, b) => a + b, 0)
    return list[Math.max(0, weights.findIndex((w) => (at -= w) < 0))]
  }
  const listeners = new Set<() => void>()
  let version = 0
  let timer: ReturnType<typeof setInterval> | undefined
  const notify = (): void => {
    version++
    for (const listener of [...listeners]) listener()
  }

  const prices = createPrices(rnd, start)
  let now = start
  let nextOrder = 4101
  let nextId = 1
  let orders: Order[] = []
  let executions: Execution[] = []
  let alerts: Alert[] = []
  let selected = 0
  let trader: string | null = null
  let venue: string | null = null

  const find = (id: number): Order | undefined => orders.find((o) => o.id === id)
  const log = (order: Order, kind: Event['kind'], text: string, time = now): void => { order.events.push({ kind, text, time }) }
  function raise(order: Order, level: Alert['level'], rule: string, text: string, time = now): void {
    alerts = [{ id: nextId++, order, level, rule, text, time }, ...alerts]
  }

  // ---- the life of an order

  function receive(draft: Draft, strategy: string, person: string | null, time = now): Order {
    const order: Order = {
      ...draft, id: nextOrder++, time, strategy, trader: person, arrival: prices.at(draft.symbol, time),
      filled: 0, average: 0, status: 'new', slices: [], events: [],
    }
    log(order, 'received', `Received from ${draft.client}`, time)
    orders = [order, ...orders]
    if (orders.length > MAX_ORDERS) orders = orders.filter((o, i) => i < MAX_ORDERS || !isDone(o.status))
    return order
  }

  function examine(order: Order, time = now): Check[] {
    const checks = check(order, prices.at(order.symbol, time), orders.filter((o) => o.id < order.id), time)
    const blocked = checks.filter((c) => c.result === 'block')
    order.status = advance(order.status, blocked.length ? 'reject' : 'approve')
    if (blocked.length) {
      order.ended = time
      log(order, 'rejected', `Rejected. ${blocked[0].text}`, time)
      for (const c of blocked) raise(order, 'high', c.rule, c.text, time)
    } else {
      const notes = checks.filter((c) => c.result === 'note')
      log(order, 'checked', notes.length ? `Passed the checks with ${notes.length === 1 ? 'a note' : `${notes.length} notes`}` : 'Passed all checks', time)
      for (const c of notes) raise(order, 'medium', c.rule, c.text, time)
    }
    return checks
  }

  function release(order: Order, time = now): void {
    order.status = advance(order.status, 'release')
    order.released = time
    order.trader ??= leastBusy()
    log(order, 'released', `Released with ${order.strategy} by ${order.trader}`, time)
  }

  function route(order: Order, quantity: number, time = now): Slice {
    const to = pick(VENUES, STRATEGIES[order.strategy])
    const slice: Slice = { id: `${order.id}-${order.slices.length + 1}`, order: order.id, venue: to.name, time, quantity, filled: 0, average: 0, status: 'working' }
    order.slices.push(slice)
    log(order, 'routed', `${num(quantity, 0)} sent to ${to.name}`, time)
    return slice
  }

  function trade(order: Order, slice: Slice, quantity: number, time = now): void {
    const { edge } = VENUES.find((v) => v.name === slice.venue)!
    const better = ((edge + (rnd() - 0.5) * 3) / 10_000) * (order.side === 'buy' ? -1 : 1)
    let price = Number((prices.at(order.symbol, time) * (1 + better)).toFixed(2))
    if (order.type === 'limit') price = order.side === 'buy' ? Math.min(price, order.limit) : Math.max(price, order.limit)
    fill(slice, quantity, price)
    fill(order, quantity, price)
    executions.unshift({ id: nextId++, time, order: order.id, symbol: order.symbol, side: order.side, venue: slice.venue, quantity, price })
    if (executions.length > MAX_EXECUTIONS) executions.pop()
    log(order, 'fill', `${num(quantity, 0)} filled at ${num(price)}, ${slice.venue}`, time)
    if (order.status !== 'filled') return
    order.ended = time
    log(order, 'filled', `Complete at an average of ${num(order.average)}`, time)
    const cost = -advantage(order.side, order.average, order.arrival)
    if (cost > COSTLY) raise(order, 'low', 'Execution cost', `The average price is ${num(cost, 0)} basis points worse than the price on arrival. Explain it for the client report.`, time)
  }

  function expire(order: Order, slice: Slice, time = now): void {
    slice.status = advance(slice.status, 'cancel')
    log(order, 'expired', `${num(remaining(slice), 0)} came back from ${slice.venue}`, time)
  }

  function cancel(order: Order, time = now): void {
    for (const slice of order.slices) if (can(slice.status, 'cancel')) slice.status = advance(slice.status, 'cancel')
    order.status = advance(order.status, 'cancel')
    order.ended = time
    log(order, 'cancelled', order.filled ? `Cancelled the rest of ${num(remaining(order), 0)}` : 'Cancelled before a fill', time)
  }

  function allocate(order: Order, percents: Record<string, number>, time = now): void {
    const accounts = Object.keys(percents)
    const quantities = split(order.filled, Object.values(percents))
    order.allocation = accounts.map((account, i): Share => ({ account, percent: percents[account], quantity: quantities[i] }))
    log(order, 'allocated', `Allocated to ${accounts.length} accounts`, time)
  }

  // ---- figures

  const price = (order: Order): number => order.average || order.limit || prices.last(order.symbol)
  const openValue = (name: string): number =>
    orders.filter((o) => o.trader === name && !isDone(o.status)).reduce((sum, o) => sum + remaining(o) * price(o), 0)
  const leastBusy = (): string => Object.keys(TRADERS).sort((a, b) => openValue(a) / TRADERS[a] - openValue(b) / TRADERS[b])[0]
  /** Shares of an order that are neither filled nor on their way. */
  const waiting = (order: Order): number =>
    remaining(order) - order.slices.reduce((sum, s) => sum + (isDone(s.status) ? 0 : remaining(s)), 0)

  function quality(order: Order): Quality {
    const vwap = prices.vwap(order.symbol, order.released ?? order.time, order.ended ?? now)
    return {
      vwap, arrival: order.arrival,
      againstArrival: order.filled ? advantage(order.side, order.average, order.arrival) : null,
      againstVwap: order.filled ? advantage(order.side, order.average, vwap) : null,
    }
  }

  // ---- the morning, played through once

  function replay({ minutesAgo, symbol, side, quantity, client, strategy, trader: person, done, limit, end }: Seed): void {
    const time = start - minutesAgo * 60_000
    const at = prices.at(symbol, time)
    const order = receive({ symbol, side, quantity, client, type: limit === undefined ? 'market' : 'limit', limit: limit === undefined ? 0 : Number((at * (1 + limit / 100)).toFixed(2)) }, strategy, person, time)
    if (end === 'new' || isBlocked(examine(order, time + 4_000)) || done === undefined) return
    const released = time + 90_000 + rnd() * 120_000
    release(order, released)
    // Orders that are complete took between half an hour and two hours.
    const until = done === 1 || end ? Math.min(start - 60_000, released + (30 + rnd() * 90) * 60_000) : start - 20_000
    const target = Math.round((quantity * done) / 100) * 100
    const count = 5 + Math.floor(rnd() * 5)
    const span = (until - released) / (count + 1)
    for (let i = 0; order.filled < target; i++) {
      const sent = released + i * span
      const rest = target - order.filled
      const wanted = i >= count - 1 ? rest : Math.min(rest, Math.max(100, Math.round((target / count) * (0.7 + rnd() * 0.9) / 100) * 100))
      const slice = route(order, wanted, sent)
      const { chance } = VENUES.find((v) => v.name === slice.venue)!
      // The last one is always filled, so that the order ends where it should.
      const filled = i === count || rnd() < chance ? wanted : Math.round((wanted * rnd() * chance) / 10) * 10
      const half = filled < 400 ? 0 : Math.round(filled / 20) * 10
      if (half > 0) trade(order, slice, half, sent + span * 0.25)
      if (filled > half) trade(order, slice, filled - half, sent + span * 0.6)
      if (!isDone(slice.status)) expire(order, slice, sent + span * 0.8)
    }
    if (end === 'cancelled') cancel(order, until)
    else if (order.status !== 'filled') route(order, Math.min(waiting(order), Math.max(100, Math.round(quantity / 1_000) * 100)), start - 15_000)
    if (end === 'allocated') allocate(order, CLIENTS.find((c) => c.name === client)!.accounts, order.ended! + 6 * 60_000)
  }

  // The checks compare with earlier orders, so they have to come in one after the other.
  for (const entry of MORNING) replay(entry)
  executions.sort((a, b) => b.time - a.time)
  alerts.sort((a, b) => b.time - a.time)
  for (const alert of alerts.filter((a) => start - a.time > 250 * 60_000)) alert.seen = { time: alert.time + 9 * 60_000, note: 'Client informed, order withdrawn' }
  selected = orders.find((o) => o.symbol === 'LUMA' && o.status === 'partial')!.id

  // ---- the rest of the day

  function step(time = Date.now()): void {
    now = time
    prices.step(now)
    for (const order of orders) {
      if (order.status === 'new' && now - order.time > 4_000) examine(order)
      // The traders of the desk pick up what comes in during the day.
      if (order.status === 'checked' && order.trader && order.time > start && now - order.time > 30_000 && rnd() < 0.03) release(order)
      if (order.status !== 'working' && order.status !== 'partial') continue
      const last = prices.last(order.symbol)
      const inLimit = order.type === 'market' || (order.side === 'buy' ? last <= order.limit : last >= order.limit)
      for (const slice of order.slices) {
        if (isDone(slice.status) || !inLimit) continue
        const { chance } = VENUES.find((v) => v.name === slice.venue)!
        const rest = remaining(slice)
        if (rnd() < chance * 0.12) trade(order, slice, rnd() < 0.5 ? rest : Math.min(rest, Math.ceil((rest * rnd()) / 100) * 100))
        else if (rnd() < (1 - chance) * 0.05) expire(order, slice)
      }
      const left = waiting(order)
      if (left > 0 && rnd() < 0.12 && order.slices.filter((s) => !isDone(s.status)).length < 2) {
        route(order, Math.min(left, Math.max(100, Math.round((order.quantity * (0.03 + rnd() * 0.05)) / 100) * 100)))
      }
    }
    if (rnd() < 0.02) arrive()
    notify()
  }

  /** A client sends an order. */
  function arrive(): void {
    const { symbol, volume } = INSTRUMENTS[Math.floor(rnd() * INSTRUMENTS.length)]
    const { name } = CLIENTS[Math.floor(rnd() * CLIENTS.length)]
    const quantity = Math.max(100, Math.round((volume * (0.003 + rnd() * 0.03)) / 100) * 100)
    receive({ symbol, side: rnd() < 0.5 ? 'buy' : 'sell', quantity, client: name, type: 'market', limit: 0 }, pick(Object.keys(STRATEGIES), [3, 2, 1]), leastBusy())
  }

  /** Does something to every order it is possible for, and counts the others. */
  function each(ids: readonly number[], possible: (order: Order) => boolean, run: (order: Order) => void): Outcome {
    const found = ids.map(find).filter((o) => o !== undefined)
    const able = found.filter(possible)
    now = Date.now()
    able.forEach((order) => run(order))
    if (able.length) notify()
    return { done: able.length, skipped: found.length - able.length }
  }

  return {
    orders: (): readonly Order[] => orders,
    executions: (): readonly Execution[] => executions,
    alerts: (): readonly Alert[] => alerts,
    find, quality, waiting, openValue, prices,
    now: () => now,
    check: (draft: Draft): Check[] => check(draft, prices.last(draft.symbol), orders, Date.now()),

    /** Takes an order from the desk. It is checked at once. */
    submit(draft: Draft, strategy: string): Order {
      now = Date.now()
      const order = receive(draft, strategy, null)
      examine(order)
      notify()
      return order
    },
    release: (ids: readonly number[]): Outcome => each(ids, (o) => can(o.status, 'release'), (o) => release(o)),
    cancel: (ids: readonly number[]): Outcome => each(ids, (o) => can(o.status, 'cancel'), (o) => cancel(o)),
    assign: (ids: readonly number[], name: string): Outcome =>
      each(ids, (o) => !isDone(o.status) && o.trader !== name, (o) => {
        log(o, 'assigned', o.trader ? `Handed over from ${o.trader} to ${name}` : `Assigned to ${name}`)
        o.trader = name
      }),
    canAllocate: (order: Order): boolean => isDone(order.status) && order.filled > 0 && !order.allocation,
    allocate(id: number, percents: Record<string, number>): void {
      each([id], (o) => isDone(o.status) && o.filled > 0 && !o.allocation, (o) => allocate(o, percents))
    },
    acknowledge(id: number, note: string): void {
      const alert = alerts.find((a) => a.id === id)
      if (!alert || alert.seen) return
      alert.seen = { time: Date.now(), note }
      notify()
    },

    // What is looked at, the same in all panels and windows.
    selected: (): Order => find(selected) ?? orders[0],
    select(id: number): void {
      selected = id
      notify()
    },
    trader: () => trader,
    /** Shows only one trader. The same name again shows all. */
    showTrader(name: string | null): void {
      trader = name === trader ? null : name
      notify()
    },
    venue: () => venue,
    showVenue(name: string | null): void {
      venue = name === venue ? null : name
      notify()
    },

    version: (): number => version,
    subscribe(listener: () => void): () => void {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    step,
    start(ms = 1000): void { timer ??= setInterval(step, ms) },
    stop(): void {
      clearInterval(timer)
      timer = undefined
    },
  }
}

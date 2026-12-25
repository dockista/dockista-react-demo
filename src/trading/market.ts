// A simulated market: prices, order book, trades, orders and positions. No network, and plain
// objects, so every window and every framework can read it.

export type Side = 'buy' | 'sell'
export type Group = 'Equities' | 'Indices' | 'Crypto' | 'FX'

export interface Instrument {
  symbol: string
  name: string
  group: Group
  sector: string
  /** Billions, for the size of a tile in the market map. */
  cap: number
  digits: number
  /** Standard deviation of one step, as a share of the price. */
  vol: number
  open: number
  last: number
  previous: number
  /** The latest prices, oldest first, for the small chart. */
  trail: number[]
}

export interface Candle { open: number; high: number; low: number; close: number; volume: number; time: number }
export interface Level { price: number; size: number; total: number }
export interface Trade { id: number; time: number; price: number; size: number; side: Side }
export interface Order {
  id: number; time: number; symbol: string; side: Side; type: 'market' | 'limit'
  quantity: number; filled: number; price: number; status: 'working' | 'partial' | 'filled' | 'cancelled'
}
export interface Position { symbol: string; quantity: number; average: number; realized: number }
export interface News { time: string; symbol: string; tone: -1 | 0 | 1; text: string; source: string }

type Seed = [symbol: string, name: string, group: Group, sector: string, cap: number, price: number, digits: number, vol: number]
const SEEDS: Seed[] = [
  ['NVDA', 'NVIDIA', 'Equities', 'Technology', 3400, 187.42, 2, 0.0012],
  ['AAPL', 'Apple', 'Equities', 'Technology', 3900, 262.18, 2, 0.0007],
  ['MSFT', 'Microsoft', 'Equities', 'Technology', 3600, 486.9, 2, 0.0007],
  ['AMZN', 'Amazon', 'Equities', 'Consumer', 2400, 226.35, 2, 0.0009],
  ['TSLA', 'Tesla', 'Equities', 'Consumer', 1400, 431.7, 2, 0.0018],
  ['JPM', 'JPMorgan Chase', 'Equities', 'Financials', 850, 309.44, 2, 0.0006],
  ['GS', 'Goldman Sachs', 'Equities', 'Financials', 260, 842.1, 2, 0.0008],
  ['V', 'Visa', 'Equities', 'Financials', 680, 348.02, 2, 0.0005],
  ['LLY', 'Eli Lilly', 'Equities', 'Health', 900, 1012.5, 2, 0.0009],
  ['UNH', 'UnitedHealth', 'Equities', 'Health', 320, 351.6, 2, 0.0009],
  ['XOM', 'Exxon Mobil', 'Equities', 'Energy', 500, 117.28, 2, 0.0006],
  ['CVX', 'Chevron', 'Equities', 'Energy', 300, 151.9, 2, 0.0006],
  ['SPX', 'S&P 500', 'Indices', 'Index', 0, 6842.5, 2, 0.0003],
  ['NDX', 'Nasdaq 100', 'Indices', 'Index', 0, 25310.2, 1, 0.0005],
  ['BTC', 'Bitcoin', 'Crypto', 'Crypto', 0, 98420, 0, 0.0012],
  ['ETH', 'Ether', 'Crypto', 'Crypto', 0, 3512.6, 1, 0.0015],
  ['EURUSD', 'Euro / US dollar', 'FX', 'FX', 0, 1.1742, 5, 0.00012],
  ['GBPUSD', 'Pound / US dollar', 'FX', 'FX', 0, 1.3388, 5, 0.00013],
  ['USDJPY', 'US dollar / Yen', 'FX', 'FX', 0, 156.218, 3, 0.00014],
  ['USDCHF', 'US dollar / Franc', 'FX', 'FX', 0, 0.7954, 5, 0.00012],
  ['AUDUSD', 'Aussie / US dollar', 'FX', 'FX', 0, 0.6617, 5, 0.00014],
  ['USDCAD', 'US dollar / Loonie', 'FX', 'FX', 0, 1.3784, 5, 0.0001],
]

const NEWS: News[] = [
  { time: '14:42', symbol: 'NVDA', tone: 1, source: 'Wire', text: 'Data centre demand outpaces supply for a fifth quarter, suppliers say' },
  { time: '14:31', symbol: 'SPX', tone: 0, source: 'Desk', text: 'Rate decision tomorrow: options price a move of 0.9\u00a0% in either direction' },
  { time: '14:18', symbol: 'TSLA', tone: -1, source: 'Wire', text: 'Deliveries in Europe fall for the third month in a row' },
  { time: '13:57', symbol: 'JPM', tone: 1, source: 'Filing', text: 'Bank lifts its full-year outlook for net interest income' },
  { time: '13:40', symbol: 'XOM', tone: -1, source: 'Wire', text: 'Crude slips below 64 dollars after inventories rise' },
  { time: '13:22', symbol: 'BTC', tone: 1, source: 'Desk', text: 'Spot funds take in 610 million dollars in a single day' },
  { time: '12:58', symbol: 'LLY', tone: 1, source: 'Filing', text: 'Regulator grants priority review for the weekly tablet' },
  { time: '12:30', symbol: 'EURUSD', tone: 0, source: 'Desk', text: 'Euro area inflation in line with the first estimate at 2.1\u00a0%' },
]

const MAX_TRADES = 60
const TRAIL = 48
const CANDLES = 220

/** Repeatable random numbers, so that the first picture is the same after every reload. */
export function random(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A position after a fill. Only the part that reduces it makes a profit or a loss. */
export function applyFill(position: Position, side: Side, quantity: number, price: number): Position {
  const signed = side === 'buy' ? quantity : -quantity
  const before = position.quantity
  const after = before + signed
  if (before === 0 || Math.sign(before) === Math.sign(signed)) {
    const average = (Math.abs(before) * position.average + quantity * price) / Math.abs(after)
    return { ...position, quantity: after, average }
  }
  const closed = Math.min(Math.abs(before), quantity)
  const realized = position.realized + closed * (price - position.average) * Math.sign(before)
  // Past zero the rest is a new position at this price.
  const average = after === 0 ? 0 : Math.sign(after) === Math.sign(before) ? position.average : price
  return { ...position, quantity: after, average, realized }
}

export type Market = ReturnType<typeof createMarket>

export function createMarket(seed = 7) {
  const rnd = random(seed)
  const normal = (): number => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())
  const listeners = new Set<() => void>()
  let version = 0
  let selected = 'NVDA'
  let nextId = 1
  let timer: ReturnType<typeof setInterval> | undefined

  const instruments: Instrument[] = SEEDS.map(([symbol, name, group, sector, cap, price, digits, vol]) => {
    const trail: number[] = []
    let p = price * (1 + normal() * vol * 9)
    for (let i = 0; i < TRAIL; i++) trail.push((p *= 1 + normal() * vol * 1.6))
    return { symbol, name, group, sector, cap, digits, vol, open: trail[0], last: p, previous: p, trail }
  })
  const bySymbol = new Map(instruments.map((i) => [i.symbol, i]))
  const get = (symbol: string): Instrument => bySymbol.get(symbol) ?? instruments[0]
  const round = (value: number, digits: number): number => Number(value.toFixed(digits))

  const candles = new Map<string, Candle[]>()
  const trades = new Map<string, Trade[]>()
  const books = new Map<string, { bids: Level[]; asks: Level[] }>()
  let orders: Order[] = []
  let positions: Position[] = []

  function candlesOf(symbol: string, minutes: number): Candle[] {
    const key = `${symbol} ${minutes}`
    let list = candles.get(key)
    if (!list) {
      const { last, vol } = get(symbol)
      const step = vol * Math.sqrt(minutes) * 1.8
      const now = Math.floor(Date.now() / (minutes * 60_000)) * minutes * 60_000
      list = []
      let close = last
      // Backwards from the current price, so that the series ends at it.
      for (let i = 0; i < CANDLES; i++) {
        const open = close / (1 + normal() * step + Math.sin(i / 17) * step * 0.35)
        const wick = (): number => 1 + Math.abs(normal()) * step * 0.6
        list.unshift({
          open, close, high: Math.max(open, close) * wick(), low: Math.min(open, close) / wick(),
          volume: (0.4 + rnd()) * (1 + Math.abs(close / open - 1) / step), time: now - i * minutes * 60_000,
        })
        close = open
      }
      candles.set(key, list)
    }
    return list
  }

  function bookOf(symbol: string): { bids: Level[]; asks: Level[] } {
    let book = books.get(symbol)
    if (!book) books.set(symbol, (book = buildBook(symbol)))
    return book
  }
  function buildBook(symbol: string): { bids: Level[]; asks: Level[] } {
    const { last, digits } = get(symbol)
    const tick = Math.max(10 ** -digits, round(last * 0.00006, digits))
    const old = books.get(symbol)
    const side = (direction: 1 | -1, before?: Level[]): Level[] => {
      let total = 0
      return Array.from({ length: 16 }, (_, i) => {
        // Most of a level stays from one step to the next, otherwise it would only flicker.
        const size = before ? before[i].size * (0.86 + rnd() * 0.28) : Math.round((0.3 + rnd()) * (160 + i * 45))
        total += size
        return { price: round(last + direction * tick * (i + 0.5), digits), size: Math.max(5, Math.min(1600, Math.round(size))), total }
      })
    }
    return { bids: side(-1, old?.bids), asks: side(1, old?.asks) }
  }

  function print(instrument: Instrument): void {
    const list = trades.get(instrument.symbol) ?? []
    const side: Side = instrument.last >= instrument.previous ? 'buy' : 'sell'
    trades.set(instrument.symbol, [
      { id: nextId++, time: Date.now(), price: round(instrument.last, instrument.digits), size: Math.ceil(rnd() ** 3 * 900), side }, ...list,
    ].slice(0, MAX_TRADES))
  }

  function fill(order: Order, quantity: number): Order {
    const { last, digits } = get(order.symbol)
    const price = order.type === 'limit' ? order.price : round(last, digits)
    const position = positions.find((p) => p.symbol === order.symbol) ?? { symbol: order.symbol, quantity: 0, average: 0, realized: 0 }
    const next = applyFill(position, order.side, quantity, price)
    positions = positions.includes(position) ? positions.map((p) => (p === position ? next : p)) : [...positions, next]
    const filled = order.filled + quantity
    return { ...order, price, filled, status: filled >= order.quantity ? 'filled' : 'partial' }
  }

  function submit(order: Pick<Order, 'symbol' | 'side' | 'type' | 'quantity'> & { price?: number }): Order {
    const created: Order = { ...order, id: 1000 + nextId++, time: Date.now(), filled: 0, price: order.price ?? get(order.symbol).last, status: 'working' }
    const done = order.type === 'market' ? fill(created, order.quantity) : created
    orders = [done, ...orders].slice(0, 200)
    notify()
    return done
  }

  function step(): void {
    for (const instrument of instruments) {
      instrument.previous = instrument.last
      if (rnd() < 0.45) continue
      instrument.last *= 1 + normal() * instrument.vol * 0.5
      instrument.trail = [...instrument.trail.slice(1), instrument.last]
      for (const [key, list] of candles) {
        if (!key.startsWith(`${instrument.symbol} `)) continue
        const candle = list[list.length - 1]
        candle.close = instrument.last
        candle.high = Math.max(candle.high, instrument.last)
        candle.low = Math.min(candle.low, instrument.last)
        candle.volume += rnd() * 0.02
      }
    }
    const shown = get(selected)
    print(shown)
    books.set(selected, buildBook(selected))
    orders = orders.map((order) => {
      if (order.status !== 'working' && order.status !== 'partial') return order
      const { last } = get(order.symbol)
      const crosses = order.side === 'buy' ? last <= order.price : last >= order.price
      return crosses && rnd() < 0.5 ? fill(order, Math.min(order.quantity - order.filled, Math.ceil(order.quantity * (0.2 + rnd() * 0.5)))) : order
    })
    notify()
  }

  function notify(): void {
    version++
    for (const listener of [...listeners]) listener()
  }

  // A morning's work, so that nothing is empty at the start.
  const morning: [string, Side, number][] = [['NVDA', 'buy', 1200], ['AAPL', 'buy', 800], ['TSLA', 'sell', 450], ['JPM', 'buy', 600], ['XOM', 'sell', 1500], ['BTC', 'buy', 3], ['LLY', 'buy', 120]]
  for (const [symbol, side, quantity] of morning) {
    const { open, last } = get(symbol)
    const order = submit({ symbol, side, type: 'limit', quantity, price: round(open + (last - open) * rnd(), get(symbol).digits) })
    orders = orders.map((o) => (o === order ? { ...fill(o, quantity), time: Date.now() - Math.round(rnd() * 9e6) } : o))
  }
  for (const [symbol, side, quantity, away] of [['MSFT', 'buy', 300, 0.994], ['AMZN', 'sell', 500, 1.006], ['NVDA', 'sell', 400, 1.008]] as const) {
    submit({ symbol, side, type: 'limit', quantity, price: round(get(symbol).last * away, 2) })
  }
  orders.sort((a, b) => b.time - a.time)
  for (let i = 0; i < 30; i++) {
    const shown = get(selected)
    shown.previous = shown.last * (1 + normal() * 0.0002)
    print(shown)
  }
  trades.set(selected, trades.get(selected)!.map((t, i) => ({ ...t, time: Date.now() - i * 1300, price: round(t.price * (1 + normal() * 0.0002), 2) })))

  return {
    instruments: (): readonly Instrument[] => instruments,
    get, candles: candlesOf, book: bookOf, submit,
    trades: (symbol: string): readonly Trade[] => trades.get(symbol) ?? [],
    orders: (): readonly Order[] => orders,
    positions: (): readonly Position[] => positions,
    news: (): readonly News[] => NEWS,
    cancel(id: number): void {
      orders = orders.map((o) => (o.id === id && (o.status === 'working' || o.status === 'partial') ? { ...o, status: 'cancelled' } : o))
      notify()
    },
    selected: (): string => selected,
    select(symbol: string): void {
      if (!bySymbol.has(symbol) || symbol === selected) return
      selected = symbol
      if (!trades.has(symbol)) for (let i = 0; i < 12; i++) print(get(symbol))
      notify()
    },
    /** Profit and loss since the open, and the sum of all positions without their sign. */
    account(): { pnl: number; exposure: number } {
      let pnl = 0
      let exposure = 0
      for (const { symbol, quantity, average, realized } of positions) {
        const { last } = get(symbol)
        pnl += realized + quantity * (last - average)
        exposure += Math.abs(quantity * last)
      }
      return { pnl, exposure }
    },
    /** Changes with every notification. For useSyncExternalStore. */
    version: (): number => version,
    subscribe(listener: () => void): () => void {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    step,
    start(ms = 450): void { timer ??= setInterval(step, ms) },
    stop(): void {
      clearInterval(timer)
      timer = undefined
    },
  }
}

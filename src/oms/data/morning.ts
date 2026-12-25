// The orders that are already in the book when the desk opens.
import type { Side } from './orders.ts'

export interface Seed {
  minutesAgo: number
  symbol: string
  side: Side
  quantity: number
  client: string
  strategy: string
  trader: string | null
  /** How much of it is filled, from 0 to 1. Without it the order has not been released. */
  done?: number
  /** A limit so far from the price at that time, in percent. Without it a market order. */
  limit?: number
  end?: 'cancelled' | 'allocated' | 'new'
}

const [northlake, helvig, castellane, brightwater, marisol] = ['Northlake Asset Management', 'Helvig Pension', 'Castellane Partners', 'Brightwater Insurance', 'Marisol Family Office']
const [mara, tobias, ines, owen] = ['Mara Lindqvist', 'Tobias Renner', 'Ines Carvalho', 'Owen Hale']

const seed = (minutesAgo: number, symbol: string, side: Side, quantity: number, client: string, strategy: string, trader: string | null, rest: Pick<Seed, 'done' | 'limit' | 'end'> = {}): Seed =>
  ({ minutesAgo, symbol, side, quantity, client, strategy, trader, ...rest })

export const MORNING: Seed[] = [
  seed(338, 'FJRD', 'buy', 180_000, northlake, 'VWAP', mara, { done: 1, end: 'allocated' }),
  seed(326, 'MERI', 'sell', 14_000, helvig, 'Arrival', tobias, { done: 1, end: 'allocated' }),
  seed(311, 'AUBR', 'buy', 42_500, brightwater, 'VWAP', ines, { done: 1, limit: 0.8 }),
  seed(297, 'KRON', 'buy', 9_800, castellane, 'Liquidity', owen, { done: 1, end: 'allocated' }),
  seed(284, 'SOLM', 'buy', 60_000, helvig, 'VWAP', null),
  seed(271, 'NORD', 'sell', 120_000, brightwater, 'VWAP', mara, { done: 1 }),
  seed(256, 'LUMA', 'buy', 11_400, helvig, 'Arrival', tobias, { done: 1, limit: 0.6, end: 'allocated' }),
  seed(240, 'CALA', 'sell', 25_000, marisol, 'Liquidity', owen, { done: 0.46, end: 'cancelled' }),
  seed(228, 'VARD', 'buy', 96_000, northlake, 'VWAP', mara, { done: 1, limit: 0.9 }),
  seed(214, 'OPAL', 'sell', 9_000, castellane, 'VWAP', ines),
  seed(203, 'QUAY', 'buy', 66_000, helvig, 'Liquidity', ines, { done: 0.88, limit: 1.1 }),
  seed(188, 'RIVA', 'sell', 38_000, northlake, 'Arrival', tobias, { done: 1 }),
  seed(171, 'HELX', 'buy', 22_500, brightwater, 'VWAP', ines, { done: 1, limit: 0.7 }),
  seed(154, 'TERR', 'buy', 47_000, northlake, 'Liquidity', owen, { done: 0.64, limit: 1.2 }),
  seed(141, 'FJRD', 'sell', 95_000, helvig, 'VWAP', mara, { done: 0.91 }),
  seed(127, 'MERI', 'buy', 28_600, brightwater, 'VWAP', tobias, { done: 0.77, limit: 0.9 }),
  seed(112, 'KRON', 'sell', 5_600, castellane, 'Arrival', owen, { done: 1 }),
  seed(96, 'NORD', 'buy', 210_000, northlake, 'VWAP', mara, { done: 0.52 }),
  seed(81, 'AUBR', 'sell', 17_500, marisol, 'VWAP', ines, { done: 0.4, limit: -0.9 }),
  seed(66, 'LUMA', 'buy', 24_000, northlake, 'Liquidity', tobias, { done: 0.31, limit: 0.8 }),
  seed(54, 'VARD', 'sell', 31_000, brightwater, 'Arrival', mara, { done: 0.22 }),
  seed(43, 'RIVA', 'buy', 26_000, helvig, 'VWAP', owen, { done: 0 }),
  seed(37, 'LUMA', 'buy', 20_000, castellane, 'Arrival', null),
  seed(31, 'CALA', 'buy', 58_000, marisol, 'VWAP', ines, { limit: 0.4 }),
  seed(24, 'HELX', 'sell', 34_000, northlake, 'VWAP', tobias, { limit: -0.5 }),
  seed(17, 'OPAL', 'buy', 12_400, helvig, 'Arrival', null, { limit: 0.5 }),
  seed(11, 'QUAY', 'sell', 74_000, brightwater, 'Liquidity', mara),
  seed(9, 'QUAY', 'sell', 74_000, brightwater, 'Liquidity', null),
  seed(6, 'TERR', 'buy', 18_200, helvig, 'VWAP', null, { limit: 0.6 }),
  seed(1, 'NORD', 'sell', 45_000, helvig, 'VWAP', null, { end: 'new' }),
]

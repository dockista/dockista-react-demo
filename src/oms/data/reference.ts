// Instruments, clients, venues and people. All of them are invented.

export interface Instrument {
  symbol: string
  name: string
  price: number
  /** Shares traded on an average day. */
  volume: number
  /** Why no client order may be taken. */
  restricted?: string
}

export const INSTRUMENTS: Instrument[] = [
  { symbol: 'AUBR', name: 'Aubrac Foods', price: 68.35, volume: 1_450_000 },
  { symbol: 'CALA', name: 'Calanova Retail', price: 45.12, volume: 2_100_000 },
  { symbol: 'FJRD', name: 'Fjordbank', price: 24.76, volume: 5_200_000 },
  { symbol: 'HELX', name: 'Helixa Biotech', price: 142.6, volume: 820_000 },
  { symbol: 'KRON', name: 'Kronwerk Automation', price: 212.4, volume: 640_000 },
  { symbol: 'LUMA', name: 'Lumara Semiconductors', price: 318.5, volume: 1_150_000 },
  { symbol: 'MERI', name: 'Meridia Insurance', price: 188.25, volume: 910_000 },
  { symbol: 'NORD', name: 'Nordkap Telecom', price: 31.48, volume: 3_900_000 },
  { symbol: 'OPAL', name: 'Opaline Cosmetics', price: 271.3, volume: 480_000 },
  { symbol: 'QUAY', name: 'Quayline Logistics', price: 39.64, volume: 1_700_000 },
  { symbol: 'RIVA', name: 'Rivanti Automotive', price: 118.9, volume: 1_320_000 },
  { symbol: 'SOLM', name: 'Solmar Energy', price: 57.9, volume: 2_600_000, restricted: 'the bank advises on a merger' },
  { symbol: 'TERR', name: 'Terranord Cement', price: 96.8, volume: 560_000 },
  { symbol: 'VARD', name: 'Vardal Shipping', price: 84.2, volume: 1_900_000 },
]

export interface Client {
  name: string
  /** The largest value of one order, in euros. */
  limit: number
  /** Accounts, and the usual share of each in percent. */
  accounts: Record<string, number>
  /** Shares held. Of everything that is not listed there are plenty. */
  holdings: Record<string, number>
}

export const CLIENTS: Client[] = [
  { name: 'Northlake Asset Management', limit: 12_000_000, accounts: { 'Europe Equity': 42.5, Balanced: 27.5, 'Pension Reserve': 18, 'Small Companies': 12 }, holdings: { TERR: 21_000, HELX: 34_000 } },
  { name: 'Helvig Pension', limit: 8_000_000, accounts: { Core: 50, Growth: 30, 'Low Carbon': 20 }, holdings: { FJRD: 160_000, LUMA: 9_000 } },
  { name: 'Castellane Partners', limit: 5_000_000, accounts: { Alpha: 65, 'Market Neutral': 35 }, holdings: { KRON: 6_400, OPAL: 3_000 } },
  { name: 'Brightwater Insurance', limit: 10_000_000, accounts: { 'General Account': 55, 'Unit Linked': 33.34, Reserve: 11.66 }, holdings: { NORD: 240_000, VARD: 52_000 } },
  { name: 'Marisol Family Office', limit: 3_000_000, accounts: { Trust: 70, Foundation: 30 }, holdings: { AUBR: 18_000, CALA: 25_000 } },
]

export interface Venue {
  name: string
  kind: string
  /** How likely an order sent there is filled. */
  chance: number
  /** Basis points its prices are better than the last one on average. */
  edge: number
}

export const VENUES: Venue[] = [
  { name: 'Primary exchange', kind: 'Lit', chance: 0.94, edge: -0.8 },
  { name: 'Lit book B', kind: 'Lit', chance: 0.84, edge: -0.3 },
  { name: 'Periodic auction', kind: 'Auction', chance: 0.62, edge: 0.6 },
  { name: 'Dark pool', kind: 'Dark', chance: 0.44, edge: 1.7 },
  { name: 'Block venue', kind: 'Dark', chance: 0.31, edge: 2.4 },
]

/** Where a strategy sends its parts, as weights in the order of VENUES. */
export const STRATEGIES: Record<string, number[]> = {
  VWAP: [5, 3, 2, 1, 0],
  Arrival: [6, 4, 1, 1, 0],
  Liquidity: [2, 2, 2, 4, 3],
}

/** Traders, and the value each can work at a time, in euros. */
export const TRADERS: Record<string, number> = {
  'Mara Lindqvist': 24_000_000,
  'Tobias Renner': 20_000_000,
  'Ines Carvalho': 16_000_000,
  'Owen Hale': 12_000_000,
}

export const instrument = (symbol: string): Instrument => INSTRUMENTS.find((i) => i.symbol === symbol)!
export const client = (name: string): Client => CLIENTS.find((c) => c.name === name)!
export const holding = (name: string, symbol: string): number => client(name).holdings[symbol] ?? 400_000

// Prices of the day, simulated: one point every two minutes with the volume traded in it.
import { INSTRUMENTS } from './reference.ts'

export interface Point { time: number; price: number; volume: number }

const POINTS = 180
export const STEP = 120_000
/** Standard deviation from one point to the next, as a share of the price. */
const NOISE = 0.0007

export type Prices = ReturnType<typeof createPrices>

export function createPrices(random: () => number, now: number) {
  const normal = (): number => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
  const all = new Map(INSTRUMENTS.map(({ symbol, price, volume }) => {
    const drift = normal() * 0.00005
    let last = price
    const points = Array.from({ length: POINTS }, (_, i): Point => {
      last *= 1 + drift + normal() * NOISE
      // Most is traded in the morning and before the close.
      const busy = 0.6 + 1.6 * (i / POINTS - 0.5) ** 2 * 4
      return { time: now - (POINTS - 1 - i) * STEP, price: last, volume: Math.round(((volume * 0.7) / POINTS) * busy * (0.5 + random())) }
    })
    return [symbol, points]
  }))

  const points = (symbol: string): readonly Point[] => all.get(symbol)!
  return {
    points,
    last: (symbol: string): number => points(symbol).at(-1)!.price,
    /** The price at a time, between the two nearest points. */
    at(symbol: string, time: number): number {
      const list = points(symbol)
      const i = Math.max(0, Math.min(list.length - 1, (time - list[0].time) / STEP))
      const before = list[Math.floor(i)].price
      return before + (list[Math.ceil(i)].price - before) * (i % 1)
    },
    /** The average price of the market between two times, weighted by volume. */
    vwap(symbol: string, from: number, to: number): number {
      const list = points(symbol).filter((p) => p.time >= from - STEP && p.time <= to + STEP)
      const volume = list.reduce((sum, p) => sum + p.volume, 0)
      return volume ? list.reduce((sum, p) => sum + p.price * p.volume, 0) / volume : this.at(symbol, to)
    },
    step(time: number): void {
      for (const list of all.values()) {
        const last = list.at(-1)!
        const price = last.price * (1 + normal() * NOISE * 0.15)
        if (time - last.time >= STEP) {
          list.push({ time: last.time + STEP, price, volume: 0 })
          list.shift()
        } else {
          last.price = price
          last.volume += Math.round(random() * 40)
        }
      }
    },
  }
}

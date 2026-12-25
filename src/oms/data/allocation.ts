// Divides the shares of a block order between accounts.

/** Whole numbers in the ratio of the weights that always add up to the total. Those that lost
 * most by rounding down get one more. */
export function split(total: number, weights: readonly number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0)
  if (!(sum > 0)) return weights.map(() => 0)
  const exact = weights.map((w) => (total * w) / sum)
  const result = exact.map(Math.floor)
  const byLoss = exact.map((_, i) => i).filter((i) => weights[i] > 0).sort((a, b) => exact[b] - result[b] - (exact[a] - result[a]))
  let missing = total - result.reduce((a, b) => a + b, 0)
  for (let i = 0; missing > 0; i++, missing--) result[byLoss[i % byLoss.length]]++
  return result
}

/** Accounts are booked at a price of four decimals, so that shares times price is the value. */
export const bookingPrice = (average: number): number => Number(average.toFixed(4))

/** Percentages are compared in hundredths, because 0.1 + 0.2 is not 0.3. */
const hundredths = (percent: number): number => Math.round(percent * 100)

export function parsePercent(text: string): number | null {
  if (!/^\d+([.,]\d+)?$/.test(text.trim())) return null
  const value = Number(text.trim().replace(',', '.'))
  return value <= 100 ? value : null
}

/** What is wrong with these shares, in words, or null. */
export function problem(shares: readonly (number | null)[]): string | null {
  if (shares.some((s) => s === null)) return 'Every percentage has to be a number from 0 to 100.'
  const rest = 10_000 - shares.reduce<number>((sum, s) => sum + hundredths(s!), 0)
  if (rest === 0) return null
  const text = `${Math.abs(rest) / 100} %`
  return rest > 0 ? `The percentages add up to ${(10_000 - rest) / 100} %. ${text} is not allocated yet.` : `The percentages add up to ${(10_000 - rest) / 100} %. Take away ${text}.`
}

/** The same ratio, but adding up to exactly 100. */
export const balance = (shares: readonly number[]): number[] => split(10_000, shares.map(hundredths)).map((h) => h / 100)

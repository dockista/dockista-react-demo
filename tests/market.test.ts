import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyFill, createMarket } from '../src/trading/market.ts'

const flat = { symbol: 'X', quantity: 0, average: 0, realized: 0 }

test('a fill averages, realizes only what it closes, and turns a position around', () => {
  const long = applyFill(applyFill(flat, 'buy', 100, 10), 'buy', 100, 20)
  assert.deepEqual([long.quantity, long.average, long.realized], [200, 15, 0])
  const less = applyFill(long, 'sell', 50, 25)
  assert.deepEqual([less.quantity, less.average, less.realized], [150, 15, 500])
  const short = applyFill(less, 'sell', 200, 10)
  assert.deepEqual([short.quantity, short.average, short.realized], [-50, 10, -250])
  assert.equal(applyFill(short, 'buy', 50, 8).realized, -150)
})

test('the market is the same after every start, and a market order is filled at once', () => {
  const a = createMarket()
  assert.equal(a.get('NVDA').last, createMarket().get('NVDA').last)
  const before = a.positions().find((p) => p.symbol === 'NVDA')!.quantity
  assert.equal(a.submit({ symbol: 'NVDA', side: 'buy', type: 'market', quantity: 10 }).status, 'filled')
  assert.equal(a.positions().find((p) => p.symbol === 'NVDA')!.quantity, before + 10)
})

test('a cancelled order stays cancelled, and the book never crosses', () => {
  const market = createMarket()
  const { id } = market.submit({ symbol: 'NVDA', side: 'buy', type: 'limit', quantity: 10, price: 1 })
  market.cancel(id)
  for (let i = 0; i < 200; i++) market.step()
  assert.equal(market.orders().find((o) => o.id === id)?.status, 'cancelled')
  const { bids, asks } = market.book('NVDA')
  assert.ok(bids[0].price < asks[0].price)
  assert.ok(bids.every((level, i) => i === 0 || level.price <= bids[i - 1].price))
})

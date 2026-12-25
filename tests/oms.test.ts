import assert from 'node:assert/strict'
import { test } from 'node:test'
import { balance, parsePercent, problem, split } from '../src/oms/data/allocation.ts'
import { createBook } from '../src/oms/data/book.ts'
import { check, isBlocked } from '../src/oms/data/compliance.ts'
import type { Draft } from '../src/oms/data/compliance.ts'
import { parsePrice, parseQuantity } from '../src/oms/data/input.ts'
import { TRANSITIONS, advance, advantage, can, fill, isDone } from '../src/oms/data/orders.ts'
import type { Order, Status } from '../src/oms/data/orders.ts'

const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0)

test('an order goes its way step by step and never leaves a final state', () => {
  assert.equal(advance('new', 'approve'), 'checked')
  assert.equal(advance('checked', 'release'), 'working')
  assert.equal(advance('working', 'fill'), 'partial')
  assert.equal(advance('partial', 'complete'), 'filled')
  assert.throws(() => advance('new', 'release'), /new/, 'nothing goes to the market unchecked')
  assert.throws(() => advance('rejected', 'approve'))
  assert.deepEqual((Object.keys(TRANSITIONS) as Status[]).filter(isDone), ['filled', 'cancelled', 'rejected'])
})

test('a fill keeps quantity, average and state together, and never fills too much', () => {
  const item = { quantity: 300, filled: 0, average: 0, status: 'working' as Status }
  fill(item, 100, 10)
  assert.deepEqual(item, { quantity: 300, filled: 100, average: 10, status: 'partial' })
  assert.throws(() => fill(item, 201, 10))
  fill(item, 200, 13)
  assert.deepEqual(item, { quantity: 300, filled: 300, average: 12, status: 'filled' })
  assert.equal(advantage('buy', 99, 100), 100)
  assert.equal(advantage('sell', 99, 100), -100)
})

test('an allocation always adds up, whatever the shares are', () => {
  assert.deepEqual(split(100, [1, 1, 1]), [34, 33, 33])
  assert.deepEqual(split(1, [50, 50]), [1, 0])
  assert.deepEqual(split(7, [0, 100]), [0, 7])
  for (let total = 0; total < 400; total++) {
    for (const weights of [[42.5, 27.5, 18, 12], [55, 33.34, 11.66], [0.01, 99.99], [33.33, 33.33, 33.34]]) {
      const parts = split(total, weights)
      assert.equal(sum(parts), total)
      assert.ok(parts.every((p, i) => Number.isInteger(p) && Math.abs(p - (total * weights[i]) / 100) < 1))
    }
  }
})

test('shares that do not add up are explained, and can be balanced', () => {
  assert.equal(problem([33.33, 33.33, 33.34]), null)
  assert.match(problem([50, 47])!, /add up to 97 %\. 3 % is not allocated/)
  assert.match(problem([60, 60])!, /Take away 20 %/)
  assert.match(problem([null, 100])!, /number/)
  assert.deepEqual([parsePercent('12,5'), parsePercent(''), parsePercent('x'), parsePercent('101'), parsePercent('0x10')], [12.5, null, null, null, null])
  assert.equal(problem(balance([50, 47, 1.11])), null)
})

test('a typed number is read as it is meant, or not at all', () => {
  assert.deepEqual(['45000', '45,000', ' 1 250 000 '].map(parseQuantity), [45_000, 45_000, 1_250_000])
  assert.deepEqual(['45.000', '4,5', '45,00', '1e5', '-5', '0', ''].map(parseQuantity), Array(7).fill(null))
  assert.deepEqual(['84.2', '84,20', '1,084.20', '84'].map(parsePrice), [84.2, 84.2, 1084.2, 84])
  assert.deepEqual(['1.084,20', '84.2.1', 'x', '0', '-1'].map(parsePrice), Array(5).fill(null))
})

const draft: Draft = { symbol: 'VARD', side: 'buy', type: 'limit', limit: 84, quantity: 10_000, client: 'Northlake Asset Management' }
const blockedBy = (change: Partial<Draft>, last = 84): string[] =>
  check({ ...draft, ...change }, last, [], 0).filter((c) => c.result === 'block').map((c) => c.rule)

test('compliance blocks what is not allowed and says why', () => {
  assert.deepEqual(blockedBy({}), [])
  assert.deepEqual(blockedBy({ symbol: 'SOLM', limit: 58 }, 58), ['Restricted list'])
  assert.deepEqual(blockedBy({ limit: 90 }), ['Limit price'])
  assert.deepEqual(blockedBy({ side: 'sell', limit: 78 }), ['Limit price'])
  assert.deepEqual(blockedBy({ side: 'sell', limit: 92 }), [], 'a sell order may wait for a better price')
  assert.deepEqual(blockedBy({ side: 'sell', limit: 8420, quantity: 100 }), ['Limit price'])
  assert.deepEqual(blockedBy({ symbol: 'TERR', side: 'sell', limit: 97, quantity: 30_000 }, 97), ['Holdings'])
  assert.deepEqual(blockedBy({ symbol: 'NORD', limit: 0.5, quantity: 1_000_000 }, 0.5), ['Liquidity'])
})

test('the suggested change lets the order pass', () => {
  const checks = check({ ...draft, quantity: 200_000 }, 84, [], 0)
  const { fix } = checks.find((c) => c.rule === 'Order value')!
  assert.ok(!isBlocked(check({ ...draft, quantity: fix!.quantity! }, 84, [], 0)))
})

test('shares can only be sold once', () => {
  const sell: Draft = { ...draft, symbol: 'TERR', side: 'sell', limit: 97, quantity: 6_000 }
  const holdings = (status: Status, filled: number) =>
    check(sell, 97, [{ ...sell, id: 9, time: 0, quantity: 20_000, status, filled } as Order], 3_600_000).find((c) => c.rule === 'Holdings')!
  assert.equal(holdings('working', 0).result, 'block')
  assert.equal(holdings('working', 0).fix!.quantity, 1_000)
  assert.equal(holdings('cancelled', 5_000).result, 'pass')
  assert.equal(holdings('rejected', 0).result, 'pass')
})

test('the same order twice is noticed', () => {
  const twin = { ...draft, id: 9, time: 0, status: 'working' } as Order
  assert.ok(check(draft, 84, [twin], 60_000).some((c) => c.rule === 'Sent twice'))
  assert.ok(!check(draft, 84, [twin], 3_600_000).some((c) => c.rule === 'Sent twice'))
})

test('the book stays consistent while it runs', () => {
  const start = Date.now()
  const book = createBook(start)
  assert.equal(book.orders().length, createBook(start).orders().length)
  const waiting = book.orders().filter((o) => can(o.status, 'release')).map((o) => o.id)
  assert.deepEqual(book.release([...waiting, book.orders().find((o) => o.status === 'filled')!.id]), { done: waiting.length, skipped: 1 })
  for (let i = 1; i < 3_000; i++) book.step(start + i * 1000)
  for (const order of book.orders()) {
    assert.equal(sum(order.slices.map((s) => s.filled)), order.filled)
    assert.ok(book.waiting(order) >= 0 && order.filled <= order.quantity)
    assert.ok(order.events.every((e, i, all) => i === 0 || e.time >= all[i - 1].time), `the events of ${order.id} are in order`)
    if (order.type === 'limit' && order.filled) assert.ok(order.side === 'buy' ? order.average <= order.limit + 1e-9 : order.average >= order.limit - 1e-9)
  }
  const done = book.orders().find(book.canAllocate)!
  book.allocate(done.id, { A: 33.33, B: 33.33, C: 33.34 })
  assert.equal(sum(done.allocation!.map((a) => a.quantity)), done.filled)
})

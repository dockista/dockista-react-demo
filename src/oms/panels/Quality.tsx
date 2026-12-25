import { useState } from 'react'
import { Canvas } from '../../shell/canvas'
import { clock, num } from '../../shell/format'
import { isDone } from '../data/orders'
import { useBook } from '../desk'
import { Points } from '../parts'

const AXIS = 104
const FOOT = 22
const MARGIN = 15 * 60_000

export default function Quality() {
  const book = useBook()
  const [pointer, setPointer] = useState<number | null>(null)
  const order = book.selected()
  const { arrival, vwap, againstArrival, againstVwap } = book.quality(order)
  const fills = book.executions().filter((e) => e.order === order.id)
  const from = order.time - MARGIN
  const to = Math.max(order.time + 4 * MARGIN, order.ended ? Math.min(book.now(), order.ended + MARGIN) : book.now())
  const points = book.prices.points(order.symbol).filter((p) => p.time >= from && p.time <= to)
  const under = pointer === null ? null : points[Math.round(pointer * (points.length - 1))]

  return (
    <div className="panel quality">
      <div className="quality__head">
        <h2>{order.symbol}<small>{order.side === 'buy' ? 'Buy' : 'Sell'} {num(order.quantity, 0)}, order {order.id}</small></h2>
        <dl>
          <div><dt>Against arrival</dt><dd><Points word value={againstArrival} /></dd></div>
          <div><dt>Against VWAP</dt><dd><Points word value={againstVwap} /></dd></div>
        </dl>
      </div>
      <div className="fill">
        <Canvas
          label={`Price of ${order.symbol} while the order was worked. Arrival ${num(arrival)}, market average ${num(vwap)}, ${order.filled ? `our average ${num(order.average)} from ${fills.length} fills` : 'no fills yet'}`}
          onPointerMove={(e) => {
            const box = e.currentTarget.getBoundingClientRect()
            setPointer(Math.max(0, Math.min(1, (e.clientX - box.left) / (box.width - AXIS))))
          }}
          onPointerLeave={() => setPointer(null)}
          draw={({ ctx, width, height, color }) => {
            if (points.length < 2) return
            const right = width - AXIS
            const bottom = height - FOOT
            const values = [...points.map((p) => p.price), ...fills.map((f) => f.price), arrival]
            const low = Math.min(...values)
            const high = Math.max(...values)
            const x = (time: number) => ((time - from) / (to - from)) * right
            const y = (price: number) => 12 + ((high - price) / (high - low || 1)) * (bottom * 0.84 - 12)

            const most = Math.max(...points.map((p) => p.volume))
            ctx.fillStyle = color('text-3')
            ctx.globalAlpha = 0.16
            const bar = Math.max(1, (right / points.length) * 0.62)
            for (const p of points) {
              const h = (p.volume / most) * bottom * 0.14
              const left = x(p.time) - bar / 2
              ctx.fillRect(left, bottom - h, Math.min(bar, right - left), h)
            }
            ctx.globalAlpha = 1

            // The time the order was in the market.
            if (order.released) {
              ctx.fillStyle = color('accent')
              ctx.globalAlpha = 0.05
              ctx.fillRect(x(order.released), 0, x(order.ended ?? to) - x(order.released), bottom)
              ctx.globalAlpha = 1
            }

            const line = (at: number, tone: string, dash: number[]) => {
              ctx.setLineDash(dash)
              ctx.strokeStyle = color(tone)
              ctx.lineWidth = 1.25
              ctx.beginPath(); ctx.moveTo(x(order.time), at); ctx.lineTo(right, at); ctx.stroke()
              ctx.setLineDash([])
            }
            const marks = [{ text: 'Arrival', price: arrival, tone: 'text-2', dash: [2, 4] }]
            if (order.filled) marks.push({ text: 'VWAP', price: vwap, tone: 'warn', dash: [6, 4] }, { text: 'Our price', price: order.average, tone: 'accent', dash: [] })
            for (const m of marks) line(y(m.price), m.tone, m.dash)

            ctx.beginPath()
            for (const p of points) ctx.lineTo(x(p.time), y(p.price))
            ctx.strokeStyle = color('text-3')
            ctx.lineWidth = 1.5
            ctx.lineJoin = 'round'
            ctx.stroke()

            for (const f of fills) {
              ctx.beginPath()
              ctx.arc(x(f.time), y(f.price), 2.5 + Math.sqrt(f.quantity / order.quantity) * 9, 0, 7)
              ctx.globalAlpha = 0.3
              ctx.fillStyle = color('accent')
              ctx.fill()
              ctx.globalAlpha = 1
              ctx.lineWidth = 1.25
              ctx.strokeStyle = color('accent')
              ctx.stroke()
            }
            if (under) {
              ctx.strokeStyle = color('line-strong')
              ctx.beginPath(); ctx.moveTo(x(under.time), 0); ctx.lineTo(x(under.time), bottom); ctx.stroke()
              ctx.fillStyle = color('text')
              ctx.textBaseline = 'top'
              const isLeft = x(under.time) > right / 2
              ctx.textAlign = isLeft ? 'right' : 'left'
              ctx.fillText(`${clock(under.time, false)}  ${num(under.price)}`, x(under.time) + (isLeft ? -6 : 6), 2)
            }

            // Labels beside the lines, moved apart where they would lie on each other.
            ctx.textBaseline = 'middle'
            let free = 8
            for (const m of marks.toSorted((a, b) => b.price - a.price)) {
              const at = Math.max(free, y(m.price))
              ctx.fillStyle = color(m.tone)
              ctx.textAlign = 'left'
              ctx.fillText(m.text, right + 8, at)
              ctx.textAlign = 'right'
              ctx.fillText(num(m.price), width - 12, at)
              free = at + 16
            }
            ctx.fillStyle = color('text-3')
            ctx.textAlign = 'center'
            const step = [10, 15, 30, 60, 120].map((m) => m * 60_000).find((s) => x(from + s) >= 64) ?? 240 * 60_000
            for (let time = Math.ceil(from / step) * step; time < to; time += step) {
              if (x(time) > 18 && x(time) < right - 18) ctx.fillText(clock(time, false), x(time), height - FOOT / 2)
            }
          }}
        />
      </div>
      {!order.filled && <p className="quality__note muted">{isDone(order.status) ? 'This order never reached the market.' : 'No fills yet. The comparison starts with the first one.'}</p>}
    </div>
  )
}

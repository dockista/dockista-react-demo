import { useState } from 'react'
import { percent } from '../../shell/format'
import { useMarket } from '../desk'

interface Box { x: number; y: number; w: number; h: number }

/** Cuts a box into parts that are as large as their weights and as square as possible. */
function treemap<T>(items: { item: T; weight: number }[], box: Box): { item: T; box: Box }[] {
  if (items.length === 0) return []
  if (items.length === 1) return [{ item: items[0].item, box }]
  const total = items.reduce((sum, i) => sum + i.weight, 0)
  let half = 0
  let at = 0
  while (at < items.length - 1 && (at === 0 || half + items[at].weight / 2 < total / 2)) half += items[at++].weight
  const share = half / total
  const [a, b] = box.w > box.h
    ? [{ ...box, w: box.w * share }, { ...box, x: box.x + box.w * share, w: box.w * (1 - share) }]
    : [{ ...box, h: box.h * share }, { ...box, y: box.y + box.h * share, h: box.h * (1 - share) }]
  return [...treemap(items.slice(0, at), a), ...treemap(items.slice(at), b)]
}

export default function MarketMap() {
  const market = useMarket()
  const [size, setSize] = useState({ w: 16, h: 9 })
  const equities = market.instruments().filter((i) => i.cap > 0)
  const sectors = [...new Set(equities.map((i) => i.sector))]
    .map((item) => ({ item, weight: equities.filter((i) => i.sector === item).reduce((sum, i) => sum + i.cap ** 0.75, 0) }))
    .sort((a, b) => b.weight - a.weight)
  const tiles = treemap(sectors, { x: 0, y: 0, ...size }).flatMap(({ item: sector, box }) =>
    treemap(equities.filter((i) => i.sector === sector).map((item) => ({ item, weight: item.cap ** 0.75 })).sort((a, b) => b.weight - a.weight), box))

  return (
    <div className="map" ref={(el) => {
      if (!el) return
      const observer = new ResizeObserver(([entry]) => {
        const { width: w, height: h } = entry.contentRect
        if (w && h) setSize((old) => (old.w === w && old.h === h ? old : { w, h }))
      })
      observer.observe(el)
      return () => observer.disconnect()
    }}>
      {tiles.map(({ item: i, box }) => {
        const change = i.last / i.open - 1
        const area = Math.sqrt(box.w * box.h)
        return (
          <button
            key={i.symbol} type="button" aria-pressed={market.selected() === i.symbol} title={i.name} onClick={() => market.select(i.symbol)}
            style={{ left: box.x, top: box.y, width: box.w, height: box.h, fontSize: Math.max(11, Math.min(30, area / 6)), '--heat': `${Math.min(58, 14 + Math.abs(change) * 2600)}%`, '--tone': `var(--${change < 0 ? 'down' : 'up'})` }}
          >
            <strong>{i.symbol}</strong><span>{percent(change)}</span>
          </button>
        )
      })}
    </div>
  )
}

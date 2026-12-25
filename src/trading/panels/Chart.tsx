import { useState } from 'react'
import { Canvas } from '../../shell/canvas'
import { clock, num, percent, short, signed, tone } from '../../shell/format'
import { Segmented } from '../../shell/parts'
import { useMarket } from '../desk'

const FRAMES = { '1m': 1, '5m': 5, '1h': 60, '1d': 1440 } as const
type Frame = keyof typeof FRAMES
const AXIS = 62
const FOOT = 22

/** The average that gives the latest values more weight. */
function average(values: number[], length: number): number[] {
  const k = 2 / (length + 1)
  let last = values[0]
  return values.map((v) => (last += (v - last) * k))
}

export default function Chart() {
  const market = useMarket()
  const [frame, setFrame] = useState<Frame>('5m')
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null)
  const [step, setStep] = useState(9)
  const instrument = market.get(market.selected())
  const candles = market.candles(instrument.symbol, FRAMES[frame])
  const change = instrument.last - instrument.open
  const { digits } = instrument
  const under = pointer && candles[candles.length - 1 - Math.floor(pointer.x / step)]
  const shown = under ?? candles[candles.length - 1]

  return (
    <div className="panel">
      <div className="panel-head quote">
        <h2>{instrument.symbol}<small>{instrument.name}</small></h2>
        <strong className="quote__price">{num(instrument.last, digits)}</strong>
        <span className={`pill pill--${tone(change)}`}>{signed(change, digits)} · {percent(change / instrument.open)}</span>
        <Segmented small label="Time frame" options={Object.keys(FRAMES) as Frame[]} value={frame} onChange={setFrame} />
      </div>
      <dl className="ohlc">
        {(['open', 'high', 'low', 'close'] as const).map((k) => <div key={k}><dt>{k[0].toUpperCase()}</dt><dd>{num(shown[k], digits)}</dd></div>)}
        <div><dt>Vol</dt><dd>{short(shown.volume * 1e6)}</dd></div>
      </dl>
      <div className="fill">
        <Canvas
          label={`${instrument.name}, ${frame} candles, last price ${num(instrument.last, digits)}`}
          style={{ cursor: 'crosshair', touchAction: 'pan-y' }}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            const x = r.width - AXIS - (e.clientX - r.left)
            setPointer(x > 0 ? { x, y: e.clientY - r.top } : null)
          }}
          onPointerLeave={() => setPointer(null)}
          onWheel={(e) => setStep((s) => Math.max(4, Math.min(26, s * (e.deltaY > 0 ? 0.92 : 1.08))))}
          draw={({ ctx, width, height, color }) => {
            const right = width - AXIS
            const bottom = height - FOOT
            const count = Math.min(candles.length, Math.ceil(right / step) + 1)
            const visible = candles.slice(-count)
            const fast = average(candles.map((c) => c.close), 21).slice(-count)
            const high = Math.max(...visible.map((c) => c.high))
            const low = Math.min(...visible.map((c) => c.low))
            const pad = (high - low) * 0.08 || 1
            const y = (price: number) => 8 + ((high + pad - price) / (high - low + 2 * pad)) * (bottom - 8)
            const x = (i: number) => right - (visible.length - 1 - i) * step - step / 2

            // Round prices for the grid.
            const raw = (high - low + 2 * pad) / Math.max(2, bottom / 56)
            const unit = 10 ** Math.floor(Math.log10(raw))
            const grid = [1, 2, 5, 10].map((m) => m * unit).find((g) => g >= raw)!
            ctx.textBaseline = 'middle'
            ctx.fillStyle = color('text-3')
            ctx.strokeStyle = color('line-soft')
            ctx.lineWidth = 1
            for (let price = Math.ceil((low - pad) / grid) * grid; price < high + pad; price += grid) {
              const at = Math.round(y(price)) + 0.5
              ctx.beginPath(); ctx.moveTo(0, at); ctx.lineTo(right, at); ctx.stroke()
              ctx.fillText(num(price, digits), right + 8, at)
            }
            const every = Math.ceil(84 / step)
            ctx.textAlign = 'center'
            for (let i = visible.length - 1 - (every >> 1); i > 0; i -= every) {
              const date = new Date(visible[i].time)
              const text = frame === '1d' ? date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : clock(visible[i].time, false)
              if (x(i) > 24) ctx.fillText(text, x(i), height - FOOT / 2)
            }
            ctx.textAlign = 'left'

            ctx.save()
            ctx.beginPath(); ctx.rect(0, 0, right, bottom); ctx.clip()
            const most = Math.max(...visible.map((c) => c.volume))
            const body = Math.max(1, Math.floor(step * 0.66))
            const up = color('up')
            const down = color('down')
            visible.forEach((c, i) => {
              const isUp = c.close >= c.open
              ctx.fillStyle = ctx.strokeStyle = isUp ? up : down
              const h = (c.volume / most) * bottom * 0.16
              ctx.globalAlpha = 0.2
              ctx.fillRect(x(i) - body / 2, bottom - h, body, h)
              ctx.globalAlpha = 1
              ctx.beginPath(); ctx.moveTo(x(i), y(c.high)); ctx.lineTo(x(i), y(c.low)); ctx.stroke()
              const top = y(Math.max(c.open, c.close))
              ctx.beginPath()
              ctx.roundRect(x(i) - body / 2, top, body, Math.max(1, y(Math.min(c.open, c.close)) - top), Math.min(1.5, body / 4))
              ctx.fill()
            })
            ctx.beginPath()
            fast.forEach((v, i) => ctx.lineTo(x(i), y(v)))
            ctx.strokeStyle = color('accent')
            ctx.lineWidth = 1.5
            ctx.stroke()
            ctx.restore()

            const label = (text: string, at: number, back: string, front: string) => {
              ctx.fillStyle = back
              ctx.beginPath(); ctx.roundRect(right + 2, at - 9, AXIS - 4, 18, 5); ctx.fill()
              ctx.fillStyle = front
              ctx.fillText(text, right + 8, at)
            }
            const last = visible[visible.length - 1].close
            ctx.setLineDash([2, 4])
            ctx.strokeStyle = ctx.fillStyle = change < 0 ? down : up
            ctx.lineWidth = 1
            ctx.beginPath(); ctx.moveTo(0, y(last)); ctx.lineTo(right, y(last)); ctx.stroke()
            if (pointer && pointer.y < bottom) {
              const at = right - (Math.floor(pointer.x / step) + 0.5) * step
              ctx.strokeStyle = color('text-3')
              ctx.beginPath(); ctx.moveTo(at, 0); ctx.lineTo(at, bottom); ctx.moveTo(0, pointer.y); ctx.lineTo(right, pointer.y); ctx.stroke()
            }
            ctx.setLineDash([])
            label(num(last, digits), y(last), change < 0 ? down : up, color('card'))
            if (pointer && pointer.y < bottom) {
              label(num(high + pad - ((pointer.y - 8) / (bottom - 8)) * (high - low + 2 * pad), digits), pointer.y, color('thumb'), color('text'))
            }
          }}
        />
      </div>
    </div>
  )
}

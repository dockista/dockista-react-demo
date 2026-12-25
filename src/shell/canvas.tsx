import { useEffect, useRef } from 'react'
import type { ComponentProps } from 'react'

export interface Picture {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  /** A colour of the theme, for example `color('up')`. */
  color: (name: string) => string
}

interface Props extends Omit<ComponentProps<'canvas'>, 'ref'> {
  /** Draws everything. Called when it changes, and with every new size and theme. */
  draw: (picture: Picture) => void
  /** Says in words what can be seen. */
  label: string
}

/** A canvas that is sharp on every screen and always as large as its place. */
export function Canvas({ draw, label, ...props }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const latest = useRef(draw)
  const paint = useRef(() => {})

  useEffect(() => {
    const canvas = ref.current!
    paint.current = () => {
      const { clientWidth: width, clientHeight: height } = canvas
      const ctx = canvas.getContext('2d')
      if (!ctx || !width || !height) return
      const ratio = canvas.ownerDocument.defaultView?.devicePixelRatio ?? 1
      const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)]
      if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h })
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.clearRect(0, 0, width, height)
      const style = getComputedStyle(canvas)
      ctx.font = `11px ${style.fontFamily}`
      ctx.globalAlpha = 1
      latest.current({ ctx, width, height, color: (name) => style.getPropertyValue(`--${name}`) })
    }
    const resized = new ResizeObserver(() => paint.current())
    resized.observe(canvas)
    const themed = new MutationObserver(() => paint.current())
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => {
      resized.disconnect()
      themed.disconnect()
    }
  }, [])

  useEffect(() => {
    latest.current = draw
    paint.current()
  }, [draw])

  return <canvas ref={ref} role="img" aria-label={label} {...props} />
}

/** A line over an area that fades out. */
export function Spark({ values, tone }: { values: readonly number[]; tone: 'up' | 'down' | 'accent' }) {
  return (
    <Canvas
      label="Recent prices"
      draw={({ ctx, width, height, color }) => {
        const low = Math.min(...values)
        const range = Math.max(...values) - low || 1
        const y = (v: number) => height - 3 - ((v - low) / range) * (height - 6)
        ctx.beginPath()
        values.forEach((v, i) => ctx.lineTo((i / (values.length - 1)) * width, y(v)))
        ctx.strokeStyle = color(tone)
        ctx.lineWidth = 1.5
        ctx.lineJoin = 'round'
        ctx.stroke()
        ctx.lineTo(width, height)
        ctx.lineTo(0, height)
        const fade = ctx.createLinearGradient(0, 0, 0, height)
        fade.addColorStop(0, color(tone))
        fade.addColorStop(1, 'transparent')
        ctx.globalAlpha = 0.18
        ctx.fillStyle = fade
        ctx.fill()
      }}
    />
  )
}

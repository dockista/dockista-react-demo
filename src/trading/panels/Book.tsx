import { num, short } from '../../shell/format'
import { useMarket } from '../desk'
import type { Level } from '../market'

export default function Book() {
  const market = useMarket()
  const { symbol, last, previous, digits } = market.get(market.selected())
  const { bids, asks } = market.book(symbol)
  const most = Math.max(bids[bids.length - 1].total, asks[asks.length - 1].total)
  const share = bids[bids.length - 1].total / (bids[bids.length - 1].total + asks[asks.length - 1].total)
  const rows = (levels: Level[], side: 'up' | 'down') => levels.map((level, i) => (
    <div key={i} className="book__row" style={{ '--depth': level.total / most }} data-side={side}>
      <span className={side}>{num(level.price, digits)}</span>
      <span>{num(level.size, 0)}</span>
      <span className="muted">{short(level.total)}</span>
    </div>
  ))
  return (
    <div className="panel book">
      <div className="book__row book__head"><span>Price</span><span>Size</span><span>Total</span></div>
      <div className="book__asks">{rows(asks, 'down')}</div>
      <div className="book__mid">
        <strong className={last >= previous ? 'up' : 'down'}>{num(last, digits)}</strong>
        <span className="muted">Spread {num(asks[0].price - bids[0].price, digits)}</span>
      </div>
      <div className="book__bids">{rows(bids, 'up')}</div>
      <div className="book__balance" role="img" aria-label={`${num(share * 100, 0)} percent of the volume are bids`}>
        <span className="up">{num(share * 100, 0)} %</span><i style={{ '--share': share }} /><span className="down">{num(100 - share * 100, 0)} %</span>
      </div>
    </div>
  )
}

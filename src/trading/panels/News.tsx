import { useMarket } from '../desk'

export default function News() {
  const market = useMarket()
  return (
    <ol className="scroll panel news">
      {market.news().map((n) => (
        <li key={n.time}>
          <div>
            <button type="button" className={`pill pill--${n.tone > 0 ? 'up' : n.tone < 0 ? 'down' : 'accent'}`} onClick={() => market.select(n.symbol)}>{n.symbol}</button>
            <span className="muted">{n.source}</span><time className="muted">{n.time}</time>
          </div>
          <p>{n.text}</p>
        </li>
      ))}
    </ol>
  )
}

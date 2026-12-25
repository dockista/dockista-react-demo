import { useMarket } from '../desk'

const SPANS = { Hour: 6, Day: 20, Trend: 47 }

export default function Signals() {
  const market = useMarket()
  return (
    <div className="scroll panel">
      <table className="data signals">
        <thead><tr><th>Symbol</th>{Object.keys(SPANS).map((s) => <th key={s}>{s}</th>)}</tr></thead>
        <tbody>
          {market.instruments().filter((i) => i.group !== 'FX').map((i) => (
            <tr key={i.symbol}>
              <td className="strong">{i.symbol}</td>
              {Object.entries(SPANS).map(([name, span]) => {
                const move = (i.last / i.trail[i.trail.length - 1 - span] - 1) / (i.vol * Math.sqrt(span))
                const text = move > 0.35 ? 'Long' : move < -0.35 ? 'Short' : 'Flat'
                return <td key={name}><span className={`pill pill--${text === 'Long' ? 'up' : text === 'Short' ? 'down' : 'none'}`}>{text === 'Long' ? '▲' : text === 'Short' ? '▼' : '–'} {text}</span></td>
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

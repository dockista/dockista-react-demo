import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { DockistaProvider, DockistaView } from '@dockista/react'
import type { PanelComponent } from '@dockista/react'
import '@dockista/dom/base.css'
import '../shell/shell.css'
import './theme.css'
import './trading.css'

import { short, signed, tone } from '../shell/format'
import { Toolbar } from '../shell/parts'
import { shell, useMarket } from './desk'
import type { PanelType } from './desk'
import Book from './panels/Book'
import Chart from './panels/Chart'
import Correlation from './panels/Correlation'
import MarketMap from './panels/MarketMap'
import News from './panels/News'
import Orders from './panels/Orders'
import Positions from './panels/Positions'
import Rates from './panels/Rates'
import Signals from './panels/Signals'
import Surface from './panels/Surface'
import Ticket from './panels/Ticket'
import Trades from './panels/Trades'
import Watchlist from './panels/Watchlist'

const panels: Record<PanelType, PanelComponent> = {
  watchlist: Watchlist, chart: Chart, book: Book, trades: Trades, ticket: Ticket, orders: Orders, positions: Positions,
  map: MarketMap, rates: Rates, correlation: Correlation, surface: Surface, news: News, signals: Signals,
}

function Account() {
  const { pnl, exposure } = useMarket().account()
  return (
    <div className="kpis">
      <div className="kpi"><span>Profit today</span><strong className={tone(pnl)}>{signed(pnl, 0)}</strong></div>
      <div className="kpi"><span>Exposure</span><strong>{short(exposure, 2)}</strong></div>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DockistaProvider engine={shell.engine} renderer={shell.renderer} panels={panels}>
      {!shell.isChild && (
        <>
          <Toolbar shell={shell} name="Trading"><Account /></Toolbar>
          <main className="layout"><DockistaView /></main>
        </>
      )}
    </DockistaProvider>
  </StrictMode>,
)

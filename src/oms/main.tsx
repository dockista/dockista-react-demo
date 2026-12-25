import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { DockistaProvider, DockistaView } from '@dockista/react'
import type { PanelComponent } from '@dockista/react'
import '@dockista/dom/base.css'
import '../shell/shell.css'
import './theme.css'
import './oms.css'

import { num } from '../shell/format'
import { Toolbar } from '../shell/parts'
import { isDone, remaining } from './data/orders'
import { shell, useBook } from './desk'
import { millions } from './parts'
import type { PanelType } from './desk'
import Alerts from './panels/Alerts'
import Allocation from './panels/Allocation'
import Blocks from './panels/Blocks'
import Bookings from './panels/Bookings'
import Cost from './panels/Cost'
import Detail from './panels/Detail'
import Entry from './panels/Entry'
import Executions from './panels/Executions'
import Orders from './panels/Orders'
import Quality from './panels/Quality'
import Routing from './panels/Routing'
import Workload from './panels/Workload'

const panels: Record<PanelType, PanelComponent> = {
  orders: Orders, detail: Detail, entry: Entry, executions: Executions, quality: Quality, cost: Cost, routing: Routing,
  blocks: Blocks, allocation: Allocation, bookings: Bookings, alerts: Alerts, workload: Workload,
}

function Today() {
  const orders = useBook().orders()
  const open = orders.filter((o) => !isDone(o.status))
  const done = orders.reduce((sum, o) => sum + o.filled * o.average, 0)
  const left = open.reduce((sum, o) => sum + remaining(o) * (o.average || o.arrival), 0)
  return (
    <div className="kpis">
      <div className="kpi"><span>Open orders</span><strong>{num(open.length, 0)}</strong></div>
      <div className="kpi"><span>Still to trade</span><strong>{millions(left)}</strong></div>
      <div className="kpi"><span>Traded today</span><strong>{millions(done)}</strong></div>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DockistaProvider engine={shell.engine} renderer={shell.renderer} panels={panels}>
      {!shell.isChild && (
        <>
          <Toolbar shell={shell} name="Order management"><Today /></Toolbar>
          <main className="layout"><DockistaView /></main>
        </>
      )}
    </DockistaProvider>
  </StrictMode>,
)

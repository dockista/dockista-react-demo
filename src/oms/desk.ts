import { useSyncExternalStore } from 'react'
import { accordion } from '@dockista/dom'
import type { LayoutConfig, PanelNodeConfig, StackNodeConfig } from '@dockista/core'
import { createShell } from '../shell/shell'
import type { PanelInfo } from '../shell/shell'
import { createBook } from './data/book'

export const PANELS = {
  orders: { title: 'Orders', icon: 'list' },
  detail: { title: 'Order details', icon: 'clock' },
  entry: { title: 'New order', icon: 'ticket' },
  executions: { title: 'Executions', icon: 'tape' },
  quality: { title: 'Execution quality', icon: 'line' },
  cost: { title: 'Slippage', icon: 'book' },
  routing: { title: 'Routing', icon: 'signal' },
  blocks: { title: 'To allocate', icon: 'layers' },
  allocation: { title: 'Allocation', icon: 'grid' },
  bookings: { title: 'Bookings', icon: 'wallet' },
  alerts: { title: 'Compliance', icon: 'shield' },
  workload: { title: 'Traders', icon: 'users' },
} satisfies Record<string, PanelInfo>
export type PanelType = keyof typeof PANELS

const panel = (type: PanelType, extra: Partial<PanelNodeConfig> = {}): PanelNodeConfig => ({ type: 'panel', id: type, panelType: type, ...PANELS[type], ...extra })
const stack = (types: PanelType[], extra: Partial<StackNodeConfig> = {}): StackNodeConfig => ({ type: 'stack', children: types.map((t) => panel(t)), ...extra })

const workspaces: Record<string, LayoutConfig> = {
  Orders: {
    root: {
      type: 'row', sizes: [1, { size: 376, unit: 'px' }],
      children: [
        {
          type: 'column', sizes: [8, 5],
          children: [
            { type: 'stack', fill: true, children: [panel('orders', { pinned: true })] },
            { type: 'row', sizes: [1, 1], children: [stack(['quality'], { snap: true }), stack(['executions', 'routing'], { snap: true })] },
          ],
        },
        stack(['detail', 'entry']),
      ],
    },
    edges: { right: { size: 424, collapsed: true, autoHide: true, stack: stack(['alerts', 'workload']) } },
  },
  Allocation: {
    root: {
      type: 'row', sizes: [{ size: 300, unit: 'px' }, 1, { size: 352, unit: 'px' }],
      children: [
        stack(['blocks'], { snap: true }),
        { type: 'column', sizes: [{ size: 424, unit: 'px' }, 1], children: [stack(['allocation']), stack(['bookings', 'executions'], { fill: true })] },
        stack(['detail', 'quality'], { mode: 'accordion', open: ['detail', 'quality'] }),
      ],
    },
  },
  Oversight: {
    root: {
      type: 'row', sizes: [{ size: 384, unit: 'px' }, 1, 1],
      children: [
        stack(['alerts']),
        { type: 'column', sizes: [8, 5], children: [stack(['cost']), stack(['workload'])] },
        {
          type: 'column', sizes: [8, 5],
          children: [
            stack(['quality', 'detail']),
            {
              type: 'stack', groups: [{ id: 'flow', title: 'Flow', color: 'var(--accent)' }],
              children: [panel('routing', { groupId: 'flow' }), panel('executions', { groupId: 'flow' })],
            },
          ],
        },
      ],
    },
  },
  Focus: {
    root: { type: 'stack', fill: true, children: [panel('orders', { pinned: true })] },
    floating: [{ x: 28, y: 28, anchorX: 'right', anchorY: 'bottom', width: 348, height: 640, root: stack(['entry']) }],
    edges: { left: { size: 380, collapsed: true, autoHide: true, stack: stack(['detail', 'quality', 'alerts']) } },
  },
}

export const shell = createShell({
  id: 'oms', panels: PANELS, workspaces, theme: 'light', features: [accordion()],
  createData() {
    const book = createBook()
    book.start()
    return book
  },
})

export const book = shell.data

// The tab of the alerts shows how many are open, also when its panel is folded away.
function showOpenAlerts(): void {
  const node = shell.engine.findNode('alerts')
  const badge = String(book.alerts().filter((a) => !a.seen).length || '') || undefined
  if (node?.type === 'panel' && node.badge !== badge) shell.engine.dispatch({ type: 'updatePanel', nodeId: 'alerts', patch: { badge } })
}
showOpenAlerts()
book.subscribe(showOpenAlerts)
// Another workspace is another layout, which knows nothing of the badge.
shell.engine.subscribe(showOpenAlerts)

/** Renders the component again with every change in the book. */
export function useBook(): typeof book {
  useSyncExternalStore(book.subscribe, book.version)
  return book
}

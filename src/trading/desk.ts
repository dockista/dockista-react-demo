import { useSyncExternalStore } from 'react'
import type { LayoutConfig, PanelNodeConfig, StackNodeConfig } from '@dockista/core'
import { createShell } from '../shell/shell'
import type { PanelInfo } from '../shell/shell'
import { createMarket } from './market'

export const PANELS = {
  watchlist: { title: 'Watchlist', icon: 'list' },
  chart: { title: 'Chart', icon: 'chart' },
  book: { title: 'Order book', icon: 'book' },
  trades: { title: 'Trades', icon: 'tape' },
  ticket: { title: 'Ticket', icon: 'ticket' },
  orders: { title: 'Orders', icon: 'check' },
  positions: { title: 'Positions', icon: 'wallet' },
  map: { title: 'Market map', icon: 'layers' },
  rates: { title: 'FX rates', icon: 'line' },
  correlation: { title: 'Correlation', icon: 'grid' },
  surface: { title: 'Volatility', icon: 'surface' },
  news: { title: 'News', icon: 'news' },
  signals: { title: 'Signals', icon: 'signal' },
} satisfies Record<string, PanelInfo>
export type PanelType = keyof typeof PANELS

const panel = (type: PanelType, extra: Partial<PanelNodeConfig> = {}): PanelNodeConfig => ({ type: 'panel', id: type, panelType: type, ...PANELS[type], ...extra })
const stack = (types: PanelType[], extra: Partial<StackNodeConfig> = {}): StackNodeConfig => ({ type: 'stack', children: types.map((t) => panel(t)), ...extra })

const workspaces: Record<string, LayoutConfig> = {
  Trade: {
    root: {
      type: 'row', sizes: [{ size: 280, unit: 'px' }, 1, { size: 300, unit: 'px' }],
      children: [
        { type: 'column', sizes: [3, 2], children: [stack(['watchlist'], { snap: true }), stack(['news'], { snap: true })] },
        { type: 'column', sizes: [5, 3], children: [stack(['chart', 'map'], { fill: true }), stack(['orders', 'positions'], { snap: true })] },
        { type: 'column', sizes: [3, 2.4], children: [stack(['book', 'trades']), stack(['ticket'])] },
      ],
    },
    edges: { right: { size: 420, collapsed: true, autoHide: true, stack: stack(['correlation', 'signals']) } },
  },
  Macro: {
    root: {
      type: 'row', sizes: [5, 4],
      children: [
        { type: 'column', sizes: [4, 3], children: [stack(['map']), stack(['rates'])] },
        { type: 'column', sizes: [4, 3], children: [stack(['correlation', 'surface']), { type: 'row', sizes: [1, 1], children: [stack(['signals']), stack(['news'])] }] },
      ],
    },
  },
  Focus: {
    root: { type: 'row', sizes: [1, { size: 300, unit: 'px' }], children: [stack(['chart'], { fill: true }), { type: 'column', sizes: [1, 1], children: [stack(['ticket']), stack(['positions'])] }] },
    floating: [{ x: 48, y: 96, width: 300, height: 320, root: stack(['book', 'trades']) }],
  },
}

export const shell = createShell({
  id: 'trading', panels: PANELS, workspaces, theme: 'dark',
  createData() {
    const market = createMarket()
    market.start()
    return market
  },
})

export const market = shell.data

/** Renders the component again with every step of the market. */
export function useMarket(): typeof market {
  useSyncExternalStore(market.subscribe, market.version)
  return market
}

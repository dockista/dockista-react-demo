# Add a panel or a desk

## A panel

1. Write it, one file per panel:

```tsx
// src/trading/panels/Spread.tsx
import { num } from '../../shell/format'
import { useMarket } from '../desk'

export default function Spread() {
  const market = useMarket()
  const { bids, asks } = market.book(market.selected())
  return <div className="empty">{num(asks[0].price - bids[0].price)}</div>
}
```

2. Give it a title and an icon in `PANELS` in `src/trading/desk.ts`: `spread: { title: 'Spread', icon: 'line' },`
3. Add the component to `panels` in `src/trading/main.tsx`: `spread: Spread,`. TypeScript complains until you do.

It is in the menu behind every + now. To show it from the start, put its name into a `stack([...])` of a workspace in
`desk.ts`. A workspace you have changed is stored in the browser: press the reset button in the toolbar to see the new one.

**What the user types belongs to the layout.** `usePanelState()` from `@dockista/react` works like `useState`, but the value is saved with the layout and goes along into another
window. See `src/trading/panels/Ticket.tsx`.

## A desk

1. Copy `src/trading` and the folder `trading/` with its `index.html`, and change the paths in it.
2. Give it an `id` of its own in `createShell`, or both desks share their saved layouts.
3. Add a card to the start page `index.html`.

Vite finds every folder with an `index.html` by itself.

## Colours

`theme.css` sets the same variables for light and dark. `src/shell/shell.css` hands them on to dockista. Text needs a
contrast of 4.5 to 1, also `--text-2` and `--text-3` on `--card`, and green and red never stand alone: there is always a
sign, a word or an arrow.

# dockista demos for React

Two finance desks built with [dockista](https://github.com/dockista/dockista) and React: a trading cockpit for one person who has to be
fast, and an order management system for a team that has to be right. All data is simulated in the browser.

**[Try it in the browser](https://dockista.github.io/dockista-react-demo/)** · [Run it](#run-it) · [What to try](#what-to-try) · [Documentation](docs/README.md) · [dockista](https://github.com/dockista/dockista)

[![CI](https://github.com/dockista/dockista-react-demo/actions/workflows/ci.yml/badge.svg)](https://github.com/dockista/dockista-react-demo/actions/workflows/ci.yml)

### Trading

[![Trading: watchlist, candles, orders, order book and ticket](public/trading.webp)](https://dockista.github.io/dockista-react-demo/trading/)

### Order management

[![Order management: order list, details, execution quality and executions](public/oms.webp)](https://dockista.github.io/dockista-react-demo/oms/)

## Run it

```bash
pnpm install
pnpm dev       # http://localhost:5173
pnpm test
pnpm build     # static files in ./dist, for any path on any web server
```

You need Node.js 22.18 or newer and pnpm 10.

## What to try

- Drag a tab: onto a field of the compass, between two tabs, onto a splitter, or with Shift to let it float.
- Move a floating window until it touches another one. They become one window.
- Pop a panel out into a browser window. Send more panels there from the menu of their tab.
- Switch between the workspaces. Each one remembers how you left it.
- Ctrl+K finds a panel, Ctrl+F7 docks the current one with the arrow keys.

## Use it for your own app

1. Copy `src/shell`. It wires everything dockista can do: windows, workspaces, theme, undo, search, menus.
2. Write a `desk` with your panels and layouts, as in `src/trading/desk.ts`.
3. Set your colours in a `theme.css`.

[Add a panel or a desk](docs/add-a-panel.md) shows each step. Working with an AI agent? It finds what it needs in
[AGENTS.md](AGENTS.md).

Besides dockista and React there are no runtime dependencies: the charts are drawn on a canvas, the icons are
paths, and the fonts are those of the system.

## License

[MIT](LICENSE)

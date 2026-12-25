import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { iconPath } from './icons'
import type { Shell } from './shell'

export function Icon({ name, size = 16 }: { name: string; size?: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={iconPath(name)} />
    </svg>
  )
}

export function Segmented<T extends string>({ label, options, value, onChange, small }: {
  label: string; options: readonly T[]; value: T; onChange: (value: T) => void; small?: boolean
}) {
  return (
    <div className={`segmented${small ? ' segmented--small' : ''}`} role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option} type="button" aria-pressed={option === value} onClick={() => onChange(option)}>{option}</button>
      ))}
    </div>
  )
}

/** A number that lights up when it changes. */
export function Tick({ value, children, className = '' }: { value: number; children: ReactNode; className?: string }) {
  const before = useRef(value)
  const [change, setChange] = useState({ tone: '', count: 0 })
  useEffect(() => {
    if (before.current === value) return
    const tone = value > before.current ? 'tick-up' : 'tick-down'
    before.current = value
    setChange((c) => ({ tone, count: c.count + 1 }))
  }, [value])
  // With a new key the animation starts again.
  return <span key={change.count} className={`${className} ${change.tone}`}>{children}</span>
}

/** The bar above the layout. */
export function Toolbar<Data>({ shell, name, children }: { shell: Shell<Data>; name: string; children?: ReactNode }) {
  const { history } = shell
  const canUndo = useSyncExternalStore(history.subscribe, () => history.canUndo)
  const canRedo = useSyncExternalStore(history.subscribe, () => history.canRedo)
  const workspace = useSyncExternalStore(shell.subscribe, shell.workspace)
  const theme = useSyncExternalStore(shell.subscribe, shell.theme)
  const isMac = navigator.platform.startsWith('Mac')
  const button = (label: string, icon: string, run: (at: HTMLElement) => void, disabled = false) => (
    <button type="button" className="icon-button" title={label} aria-label={label} disabled={disabled} onClick={(e) => run(e.currentTarget)}>
      <Icon name={icon} />
    </button>
  )
  return (
    <header className="bar">
      <div className="bar__side">
        <div className="brand">
          <a href="../" aria-label="All demos"><Mark /></a>
          <span>{name}</span>
        </div>
        <button type="button" className="search-button" onClick={shell.search}>
          <Icon name="search" size={14} /><span>Find a panel</span><kbd>{isMac ? '⌘' : 'Ctrl'} K</kbd>
        </button>
      </div>
      <Segmented label="Workspace" options={shell.workspaces} value={workspace} onChange={shell.openWorkspace} />
      <div className="bar__side bar__side--end">
        {children}
        {button('Undo', 'undo', () => history.undo(), !canUndo)}
        {button('Redo', 'redo', () => history.redo(), !canRedo)}
        {button('Reset this workspace', 'reset', shell.resetWorkspace)}
        <span className="divider" />
        {button('Panels', 'plus', shell.openPanelMenu)}
        {button(theme === 'dark' ? 'Light appearance' : 'Dark appearance', theme === 'dark' ? 'sun' : 'moon', () => shell.setTheme(theme === 'dark' ? 'light' : 'dark'))}
      </div>
    </header>
  )
}

function Mark() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden>
      <path fill="#3b74e8" d="M22 5a3 3 0 0 1 3-3h2a3 3 0 0 1 3 3v22a3 3 0 0 1-3 3H8a6 6 0 0 1-6-6h17a3 3 0 0 0 3-3z" />
      <path fill="#f28c28" d="M8 8h9a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H2v-8a6 6 0 0 1 6-6z" />
    </svg>
  )
}

/** Small shared UI primitives for the builder page. */

import type { ReactNode } from 'react'

export function SectionCard({
  title,
  hint,
  children,
}: {
  title: string
  hint?: string
  children: ReactNode
}) {
  return (
    <section className="sec">
      <div className="sec-title">
        {title}
        {hint ? <span className="sec-hint">{hint}</span> : null}
      </div>
      {children}
    </section>
  )
}

export function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button type="button" className={`chip${on ? ' on' : ''}`} onClick={onClick}>
      {children}
    </button>
  )
}

export function Toggle({
  checked,
  onChange,
  label,
  sub,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
  sub?: string
}) {
  return (
    <label className="toggle-row">
      <span className="toggle-text">
        <span className="tl">{label}</span>
        {sub ? <span className="ts">{sub}</span> : null}
      </span>
      <span className="switch">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="slider" />
      </span>
    </label>
  )
}

export function RowLabel({ children }: { children: ReactNode }) {
  return <div className="row-label">{children}</div>
}

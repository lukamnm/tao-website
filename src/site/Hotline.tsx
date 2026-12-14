'use client'
import React, { useEffect, useRef, useState } from 'react'
import { Icon } from '@/ds/Icon'
import { useSite } from './SiteProvider'

/* Background colour under a point, skipping the hotline itself and transparent layers. */
function bgAt(x: number, y: number): number[] | null {
  const els = document.elementsFromPoint(x, y)
  for (const el of els) {
    if (el.closest('.tao-hot')) continue
    for (let n: Element | null = el; n; n = n.parentElement) {
      const m = getComputedStyle(n).backgroundColor.match(/[\d.]+/g)
      if (m && (m.length < 4 || +m[3] > 0.5)) return m.map(Number)
    }
    return null
  }
  return null
}
const isBlue = (c: number[] | null) => !!c && c[2] > 150 && c[2] - c[0] > 80 && c[2] - c[1] > 60

/**
 * Client hotline (design v13): floating button at the bottom right of every page. Hover (desktop) or tap opens
 * the list of organisations with their hotline numbers; the list is edited in Settings > ცხელი ხაზი.
 * Over a blue section the button turns white so it stays visible.
 */
export function Hotline() {
  const { t, settings } = useSite()
  const list = settings.hotlines
  const [open, setOpen] = useState(false)
  const [onBlue, setOnBlue] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const btn = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus() } }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc) }
  }, [open])

  useEffect(() => {
    if (!list.length) return
    let q = 0
    const check = () => {
      q = 0
      const b = btn.current
      if (!b) return
      const r = b.getBoundingClientRect()
      if (!r.width) return
      setOnBlue(isBlue(bgAt(r.left + r.width / 2, r.top + r.height / 2)) || isBlue(bgAt(r.left + 12, r.bottom - 6)) || isBlue(bgAt(r.right - 12, r.top + 6)))
    }
    const sched = () => { if (!q) q = requestAnimationFrame(check) }
    window.addEventListener('scroll', sched, { passive: true, capture: true })
    window.addEventListener('resize', sched)
    const iv = window.setInterval(check, 1000) // page content can move without a scroll (carousels, accordions)
    sched()
    return () => {
      window.removeEventListener('scroll', sched, { capture: true })
      window.removeEventListener('resize', sched)
      window.clearInterval(iv)
      if (q) cancelAnimationFrame(q)
    }
  }, [list.length])

  if (!list.length) return null
  const title = t('კლიენტების ცხელი ხაზი')
  return (
    <div ref={root} className={'tao-hot' + (open ? ' is-open' : '') + (onBlue ? ' tao-hot--on-blue' : '')}>
      <div className="tao-hot__panel" id="tao-hot-panel" role="region" aria-label={title}>
        <p className="tao-caps" style={{ margin: 0, fontSize: 12, fontWeight: 500, letterSpacing: '0.08em', color: 'var(--text-muted)' }}>{title}</p>
        <p style={{ margin: '6px 0 8px', fontSize: 14, lineHeight: 1.45, color: 'var(--text-secondary)' }}>{t('დარეკე შენი ორგანიზაციის ცხელ ხაზზე')}</p>
        <ul className="tao-hot__list" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', borderTop: '1px solid var(--border)' }}>
          {list.map((h, i) => (
            <li key={i}>
              <a href={h.href} className="tao-hot__row">
                <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontSize: 15, fontWeight: 500, lineHeight: 1.35 }}>{h.name}</span>
                  <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 20, lineHeight: 1.2, color: 'var(--link)', whiteSpace: 'nowrap' }}>{h.phone}</span>
                </span>
                <span className="tao-hot__call" aria-hidden="true"><Icon name="call-calling" size={18} /></span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <button ref={btn} type="button" className="tao-hot__btn" aria-label={title} aria-expanded={open} aria-controls="tao-hot-panel" onClick={() => setOpen((o) => !o)}>
        <span className="tao-hot__ic"><Icon name="call-calling" size={22} /></span>
        <span>{t('ცხელი ხაზი')}</span>
      </button>
    </div>
  )
}

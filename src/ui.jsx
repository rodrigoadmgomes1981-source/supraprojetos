import { useEffect, useRef, useState } from 'react'
import { STATUS } from './store'

export const fmt = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '—'
export const fmtShort = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '—'
export const today = () => new Date().toISOString().slice(0, 10)
export const daysTo = d => Math.round((new Date(d + 'T00:00') - new Date(today() + 'T00:00')) / 864e5)
export const isLate = it => it.date && it.status !== 'Concluído' && daysTo(it.date) < 0
export const statusColor = s => STATUS.find(x => x.id === s)?.color || '#c4c4c4'
const AV = ['#6161ff', '#00a9ff', '#e2445c', '#00c875', '#fdab3d', '#a25ddc', '#ff642e', '#037f4c']

export function Avatar({ user, size = 28 }) {
  if (!user) return <span className="av av-empty" style={{ width: size, height: size }} title="Sem responsável">+</span>
  const ini = user.name.split(' ').filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase()
  const c = AV[[...user.id].reduce((a, ch) => a + ch.charCodeAt(0), 0) % AV.length]
  return <span className="av" style={{ width: size, height: size, background: c, fontSize: size * 0.4 }} title={user.name}>{ini}</span>
}

export function Pop({ trigger, children, disabled, className = '' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef()
  useEffect(() => {
    if (!open) return
    const f = e => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const k = e => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', f); document.addEventListener('keydown', k)
    return () => { document.removeEventListener('pointerdown', f); document.removeEventListener('keydown', k) }
  }, [open])
  return (
    <div className={'pop ' + className} ref={ref}>
      {trigger({ open, toggle: () => !disabled && setOpen(o => !o) })}
      {open && <div className="pop-menu" role="menu">{children(() => setOpen(false))}</div>}
    </div>
  )
}

export function StatusCell({ value, onChange, disabled }) {
  return (
    <Pop disabled={disabled} className="full" trigger={({ toggle }) => (
      <button className="status" style={{ background: statusColor(value) }} onClick={toggle} disabled={disabled} aria-label={'Status: ' + value}>{value}</button>
    )}>
      {close => STATUS.map(s => (
        <button key={s.id} className="status opt" style={{ background: s.color }} onClick={() => { onChange(s.id); close() }}>{s.id}</button>
      ))}
    </Pop>
  )
}

export function PersonCell({ users, value, onChange, disabled }) {
  const u = users.find(x => x.id === value)
  return (
    <Pop disabled={disabled} trigger={({ toggle }) => (
      <button className="person" onClick={toggle} disabled={disabled} aria-label={'Responsável: ' + (u?.name || 'ninguém')}><Avatar user={u} /></button>
    )}>
      {close => <>
        <button className="menu-item" onClick={() => { onChange(null); close() }}><Avatar user={null} size={24} /> Sem responsável</button>
        {users.filter(x => x.active).map(x => (
          <button key={x.id} className="menu-item" onClick={() => { onChange(x.id); close() }}><Avatar user={x} size={24} /> {x.name}</button>
        ))}
      </>}
    </Pop>
  )
}

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const k = e => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="overlay" onPointerDown={e => e.target === e.currentTarget && onClose()}>
      <div className={'modal' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-h"><h3>{title}</h3><button className="icon-btn" onClick={onClose} aria-label="Fechar">✕</button></div>
        <div className="modal-b">{children}</div>
      </div>
    </div>
  )
}

export function InlineText({ value, onSave, disabled, className = '' }) {
  const [edit, setEdit] = useState(false)
  const [v, setV] = useState(value)
  useEffect(() => setV(value), [value])
  if (!edit || disabled) return <span className={'inline ' + className} onDoubleClick={() => !disabled && setEdit(true)} title={disabled ? '' : 'Clique duas vezes para editar'}>{value}</span>
  const done = () => { setEdit(false); if (v.trim() && v !== value) onSave(v.trim()); else setV(value) }
  return <input className={'inline-input ' + className} autoFocus value={v} onChange={e => setV(e.target.value)} onBlur={done} onKeyDown={e => { if (e.key === 'Enter') done(); if (e.key === 'Escape') { setV(value); setEdit(false) } }} />
}

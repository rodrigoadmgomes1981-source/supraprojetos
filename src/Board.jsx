import { useMemo, useState } from 'react'
import { STATUS, TIPOS, addGroup, addItem, can, deleteGroup, nivel, NIVEIS, updateBoard, updateGroup, updateItem, GROUP_COLORS } from './store'
import { Avatar, InlineText, PersonCell, Pop, StatusCell, fmt, fmtShort, isLate, daysTo, statusColor } from './ui'
import ItemDrawer from './ItemDrawer'

const VIEWS = [['tabela', 'Tabela'], ['kanban', 'Kanban'], ['timeline', 'Linha do tempo'], ['painel', 'Painel']]

export default function Board({ board, user, users }) {
  const [view, setView] = useState('tabela')
  const [q, setQ] = useState('')
  const [fStatus, setFStatus] = useState('')
  const [fPerson, setFPerson] = useState('')
  const [openId, setOpenId] = useState(null)
  const manage = can.manage(user, board)
  const items = useMemo(() => board.items.filter(i =>
    (!q || (i.name + ' ' + i.area + ' ' + i.notes).toLowerCase().includes(q.toLowerCase())) &&
    (!fStatus || (fStatus === 'atrasado' ? isLate(i) : i.status === fStatus)) &&
    (!fPerson || (fPerson === 'eu' ? i.ownerId === user.id : fPerson === 'ninguem' ? !i.ownerId : i.ownerId === fPerson))
  ).sort((a, b) => (a.date || '').localeCompare(b.date || '')), [board.items, q, fStatus, fPerson, user.id])
  const open = board.items.find(i => i.id === openId)
  const props = { board, user, users, items, onOpen: setOpenId }
  const lvl = NIVEIS.find(n => n.id === nivel(user, board.id))?.label

  return (
    <div className="page board">
      <div className="board-h">
        <div className="grow">
          <h1><span>{board.icon}</span> <InlineText value={board.name} disabled={!manage} onSave={name => updateBoard(board.id, { name })} /></h1>
          {board.description && <p className="muted">{board.description}</p>}
        </div>
        <span className="lvl" title="Seu nível de acesso neste quadro">{lvl}</span>
      </div>
      <div className="views" role="tablist">
        {VIEWS.map(([id, l]) => <button key={id} role="tab" aria-selected={view === id} className={'tab' + (view === id ? ' on' : '')} onClick={() => setView(id)}>{l}</button>)}
      </div>
      <div className="toolbar">
        {can.create(user, board) && <button className="btn primary" onClick={() => addItem(board.id, board.groups[0]?.id, 'Novo item')} disabled={!board.groups.length}>Novo item</button>}
        <input className="search" type="search" placeholder="Buscar" value={q} onChange={e => setQ(e.target.value)} aria-label="Buscar itens" />
        <select value={fPerson} onChange={e => setFPerson(e.target.value)} aria-label="Filtrar por pessoa">
          <option value="">Todas as pessoas</option><option value="eu">Meus itens</option><option value="ninguem">Sem responsável</option>
          {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        <select value={fStatus} onChange={e => setFStatus(e.target.value)} aria-label="Filtrar por status">
          <option value="">Todos os status</option><option value="atrasado">Vencidos</option>
          {STATUS.map(s => <option key={s.id}>{s.id}</option>)}
        </select>
        <span className="muted tiny">{items.length} de {board.items.length}</span>
      </div>
      {view === 'tabela' && <Table {...props} manage={manage} />}
      {view === 'kanban' && <Kanban {...props} />}
      {view === 'timeline' && <Timeline {...props} />}
      {view === 'painel' && <Dashboard {...props} />}
      {open && <ItemDrawer board={board} item={open} user={user} users={users} onClose={() => setOpenId(null)} />}
    </div>
  )
}

/* ---------------- Tabela ---------------- */
function Table({ board, user, users, items, onOpen, manage }) {
  const [adding, setAdding] = useState({})
  return (
    <div className="groups">
      {board.groups.map(g => {
        const list = items.filter(i => i.groupId === g.id)
        const counts = STATUS.map(s => [s, list.filter(i => i.status === s.id).length]).filter(x => x[1])
        return (
          <section key={g.id} className="group" style={{ '--gc': g.color }}>
            <div className="group-h">
              <button className="icon-btn sm" onClick={() => updateGroup(board.id, g.id, { collapsed: !g.collapsed })} aria-label={g.collapsed ? 'Expandir' : 'Recolher'}>{g.collapsed ? '▸' : '▾'}</button>
              <h2><InlineText value={g.name} disabled={!manage} onSave={name => updateGroup(board.id, g.id, { name })} /></h2>
              <span className="muted tiny">{list.length} itens</span>
              {manage && (
                <Pop className="ml" trigger={({ toggle }) => <button className="icon-btn sm" onClick={toggle} aria-label="Opções do grupo">⋯</button>}>
                  {close => <>
                    <div className="swatches">{GROUP_COLORS.map(c => <button key={c} style={{ background: c }} aria-label={'Cor ' + c} onClick={() => { updateGroup(board.id, g.id, { color: c }); close() }} />)}</div>
                    <button className="menu-item danger" onClick={() => { if (confirm(`Excluir o grupo "${g.name}" e seus ${list.length} itens?`)) deleteGroup(board.id, g.id); close() }}>Excluir grupo</button>
                  </>}
                </Pop>
              )}
            </div>
            {!g.collapsed && (
              <div className="tbl" role="table">
                <div className="tr th" role="row">
                  <span>Item</span><span>Responsável</span><span>Status</span><span>Data</span><span>Tipo</span><span>Área</span><span className="c-u">💬</span>
                </div>
                {list.map(i => {
                  const ed = can.edit(user, board, i)
                  return (
                    <div className="tr" role="row" key={i.id}>
                      <span className="c-name">
                        <button className="name-btn" onClick={() => onOpen(i.id)}>{i.name}</button>
                      </span>
                      <span className="c-p"><PersonCell users={users} value={i.ownerId} disabled={!can.create(user, board)} onChange={ownerId => updateItem(board.id, i.id, { ownerId })} /></span>
                      <span className="c-s"><StatusCell value={i.status} disabled={!ed} onChange={status => updateItem(board.id, i.id, { status })} /></span>
                      <span className="c-d">
                        {ed ? <input type="date" className={'date-in' + (isLate(i) ? ' late' : '')} value={i.date} onChange={e => updateItem(board.id, i.id, { date: e.target.value })} aria-label="Data" />
                          : <span className={isLate(i) ? 'late' : ''}>{fmt(i.date)}</span>}
                      </span>
                      <span className="c-t">
                        {ed ? <select className="cell-sel" value={i.tipo} onChange={e => updateItem(board.id, i.id, { tipo: e.target.value })} aria-label="Tipo">{TIPOS.map(t => <option key={t}>{t}</option>)}</select> : i.tipo}
                      </span>
                      <span className="c-a ell muted">{i.area}</span>
                      <span className="c-u"><button className="icon-btn sm" onClick={() => onOpen(i.id)} aria-label="Atualizações">{i.updates.length || ''}💬</button></span>
                    </div>
                  )
                })}
                {can.create(user, board) && (
                  <form className="tr add" onSubmit={e => { e.preventDefault(); const v = (adding[g.id] || '').trim(); if (v) { addItem(board.id, g.id, v); setAdding({ ...adding, [g.id]: '' }) } }}>
                    <input placeholder="＋ Adicionar item" value={adding[g.id] || ''} onChange={e => setAdding({ ...adding, [g.id]: e.target.value })} aria-label={'Adicionar item em ' + g.name} />
                  </form>
                )}
                {!!counts.length && <div className="sumbar" aria-label="Resumo de status">{counts.map(([s, n]) => <i key={s.id} style={{ background: s.color, flex: n }} title={`${s.id}: ${n}`} />)}</div>}
              </div>
            )}
          </section>
        )
      })}
      {manage && <button className="btn ghost" onClick={() => addGroup(board.id)}>＋ Novo grupo</button>}
    </div>
  )
}

/* ---------------- Kanban ---------------- */
function Kanban({ board, user, users, items, onOpen }) {
  const [over, setOver] = useState(null)
  return (
    <div className="kanban">
      {STATUS.map(s => {
        const list = items.filter(i => i.status === s.id)
        return (
          <div key={s.id} className={'kcol' + (over === s.id ? ' over' : '')}
            onDragOver={e => { e.preventDefault(); setOver(s.id) }} onDragLeave={() => setOver(null)}
            onDrop={e => { const id = e.dataTransfer.getData('text'); const it = board.items.find(x => x.id === id); setOver(null); if (it && can.edit(user, board, it)) updateItem(board.id, id, { status: s.id }) }}>
            <div className="kcol-h" style={{ background: s.color }}>{s.id} <span>{list.length}</span></div>
            <div className="kcol-b">
              {list.map(i => {
                const g = board.groups.find(x => x.id === i.groupId)
                return (
                  <div key={i.id} className="kcard" draggable={can.edit(user, board, i)} onDragStart={e => e.dataTransfer.setData('text', i.id)} onClick={() => onOpen(i.id)} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && onOpen(i.id)}>
                    <span className="kg" style={{ color: g?.color }}>{g?.name}</span>
                    <b>{i.name}</b>
                    <div className="row"><Avatar user={users.find(u => u.id === i.ownerId)} size={22} /><span className={'tiny' + (isLate(i) ? ' late' : ' muted')}>{fmt(i.date)}</span><span className="tag">{i.tipo}</span></div>
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* ---------------- Linha do tempo ---------------- */
function Timeline({ board, items, onOpen }) {
  const dated = items.filter(i => i.date)
  if (!dated.length) return <p className="muted">Nenhum item com data.</p>
  const ds = dated.map(i => i.date).sort()
  const start = new Date(ds[0].slice(0, 7) + '-01T00:00'); const endD = new Date(ds[ds.length - 1] + 'T00:00')
  const months = []; for (let d = new Date(start); d <= endD; d.setMonth(d.getMonth() + 1)) months.push(new Date(d))
  const end = new Date(months[months.length - 1]); end.setMonth(end.getMonth() + 1)
  const span = end - start, X = d => ((new Date(d + 'T00:00') - start) / span) * 100
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  const t = new Date(); const tp = ((t - start) / span) * 100
  const W = Math.max(900, months.length * 70)
  return (
    <div className="tl-wrap">
      <div className="tl" style={{ width: W }}>
        <div className="tl-months">{months.map((m, k) => <span key={k} style={{ left: (k / months.length) * 100 + '%', width: 100 / months.length + '%' }}>{MES[m.getMonth()]}/{String(m.getFullYear()).slice(2)}</span>)}</div>
        {tp > 0 && tp < 100 && <div className="tl-today" style={{ left: tp + '%' }}><i>hoje</i></div>}
        {board.groups.map(g => {
          const list = dated.filter(i => i.groupId === g.id); if (!list.length) return null
          const a = list[0].date, b = list[list.length - 1].date
          return (
            <div key={g.id} className="tl-g">
              <div className="tl-gbar" style={{ left: X(a) + '%', width: Math.max(0.6, X(b) - X(a)) + '%', background: g.color }}><span>{g.name}</span></div>
              {list.map(i => (
                <button key={i.id} className="tl-item" style={{ left: X(i.date) + '%' }} onClick={() => onOpen(i.id)} title={`${fmt(i.date)} · ${i.name}`}>
                  <i style={{ background: statusColor(i.status) }} />
                  <span className={X(i.date) > 70 ? 'lft' : ''}>{fmtShort(i.date)} {i.name}</span>
                </button>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ---------------- Painel ---------------- */
function Dashboard({ board, users, items }) {
  const total = items.length || 1
  const late = items.filter(isLate)
  const next = items.filter(i => i.status !== 'Concluído' && daysTo(i.date) >= 0 && daysTo(i.date) <= 30)
  const done = items.filter(i => i.status === 'Concluído').length
  const byPerson = [...users.filter(u => items.some(i => i.ownerId === u.id)).map(u => [u, items.filter(i => i.ownerId === u.id)]), [null, items.filter(i => !i.ownerId)]]
  return (
    <div className="dash">
      <div className="kpis">
        <div className="kpi"><b>{items.length}</b><span>Itens</span></div>
        <div className="kpi"><b>{Math.round(done / total * 100)}%</b><span>Concluídos</span></div>
        <div className="kpi bad"><b>{late.length}</b><span>Vencidos</span></div>
        <div className="kpi"><b>{next.length}</b><span>Próximos 30 dias</span></div>
      </div>
      <div className="dgrid">
        <div className="panel">
          <h3>Status</h3>
          {STATUS.map(s => { const n = items.filter(i => i.status === s.id).length; return (
            <div key={s.id} className="hbar"><span>{s.id}</span><div><i style={{ width: n / total * 100 + '%', background: s.color }} /></div><b>{n}</b></div>) })}
        </div>
        <div className="panel">
          <h3>Por grupo</h3>
          {board.groups.map(g => { const l = items.filter(i => i.groupId === g.id); const d = l.filter(i => i.status === 'Concluído').length; return (
            <div key={g.id} className="hbar"><span className="ell">{g.name}</span><div><i style={{ width: (l.length ? d / l.length * 100 : 0) + '%', background: g.color }} /></div><b>{d}/{l.length}</b></div>) })}
        </div>
        <div className="panel">
          <h3>Carga por pessoa</h3>
          {byPerson.filter(x => x[1].length).map(([u, l]) => (
            <div key={u?.id || 'none'} className="hbar"><span className="row"><Avatar user={u} size={20} /> <span className="ell">{u?.name || 'Sem responsável'}</span></span><div><i style={{ width: l.length / total * 100 + '%', background: '#6161ff' }} /></div><b>{l.length}</b></div>
          ))}
        </div>
        <div className="panel">
          <h3>Vencidos</h3>
          {late.length ? late.slice(0, 8).map(i => <div key={i.id} className="li"><span className="ell">{i.name}</span><span className="late tiny">{fmt(i.date)}</span></div>) : <p className="muted tiny">Nenhum item vencido.</p>}
        </div>
      </div>
    </div>
  )
}

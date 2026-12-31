import { useEffect, useState } from 'react'
import { TIPOS, addUpdate, can, deleteItem, updateItem } from './store'
import { Avatar, PersonCell, StatusCell, fmt, isLate } from './ui'

export default function ItemDrawer({ board, item, user, users, onClose }) {
  const ed = can.edit(user, board, item)
  const [tab, setTab] = useState('upd')
  const [txt, setTxt] = useState('')
  const [src, setSrc] = useState({ label: '', url: '' })
  const up = patch => updateItem(board.id, item.id, patch)
  useEffect(() => { const k = e => e.key === 'Escape' && onClose(); document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k) }, [onClose])

  return (
    <div className="overlay drawer-o" onPointerDown={e => e.target === e.currentTarget && onClose()}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={item.name}>
        <div className="drawer-h">
          <button className="icon-btn" onClick={onClose} aria-label="Fechar">✕</button>
          {ed ? <textarea className="title-in" rows={2} value={item.name} onChange={e => up({ name: e.target.value })} aria-label="Nome do item" /> : <h2>{item.name}</h2>}
          {!ed && <p className="tiny muted">Você tem acesso só de leitura a este item.</p>}
        </div>
        <div className="props">
          <label>Status<StatusCell value={item.status} disabled={!ed} onChange={status => up({ status })} /></label>
          <label>Responsável<div className="row"><PersonCell users={users} value={item.ownerId} disabled={!can.create(user, board)} onChange={ownerId => up({ ownerId })} /><span>{users.find(u => u.id === item.ownerId)?.name || '—'}</span></div></label>
          <label>Data{ed ? <input type="date" value={item.date} onChange={e => up({ date: e.target.value })} /> : <span className={isLate(item) ? 'late' : ''}>{fmt(item.date)}</span>}</label>
          <label>Grupo{ed ? <select value={item.groupId} onChange={e => up({ groupId: e.target.value })}>{board.groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select> : <span>{board.groups.find(g => g.id === item.groupId)?.name}</span>}</label>
          <label>Tipo{ed ? <select value={item.tipo} onChange={e => up({ tipo: e.target.value })}>{TIPOS.map(t => <option key={t}>{t}</option>)}</select> : <span>{item.tipo}</span>}</label>
          <label>Área responsável{ed ? <input value={item.area} onChange={e => up({ area: e.target.value })} /> : <span>{item.area || '—'}</span>}</label>
        </div>
        <div className="views">
          <button className={'tab' + (tab === 'upd' ? ' on' : '')} onClick={() => setTab('upd')}>Atualizações ({item.updates.length})</button>
          <button className={'tab' + (tab === 'det' ? ' on' : '')} onClick={() => setTab('det')}>Detalhes e fontes</button>
        </div>
        {tab === 'upd' ? (
          <div className="upd">
            {can.view(user, board) && (
              <form onSubmit={e => { e.preventDefault(); if (txt.trim()) { addUpdate(board.id, item.id, txt.trim()); setTxt('') } }}>
                <textarea rows={3} placeholder="Escreva uma atualização…" value={txt} onChange={e => setTxt(e.target.value)} aria-label="Nova atualização" />
                <div className="row end"><button className="btn primary sm" disabled={!txt.trim()}>Publicar</button></div>
              </form>
            )}
            {item.updates.map(u => { const a = users.find(x => x.id === u.userId); return (
              <div key={u.id} className="upd-item"><div className="row"><Avatar user={a} size={26} /><b>{a?.name || 'Usuário removido'}</b><span className="tiny muted">{new Date(u.at).toLocaleString('pt-BR')}</span></div><p>{u.text}</p></div>) })}
            {!item.updates.length && <p className="muted tiny">Nenhuma atualização ainda.</p>}
          </div>
        ) : (
          <div className="det">
            <label>Detalhes{ed ? <textarea rows={5} value={item.notes} onChange={e => up({ notes: e.target.value })} /> : <p>{item.notes || '—'}</p>}</label>
            <h4>Fontes nos documentos da licitação</h4>
            {item.sources.map((s, k) => (
              <div key={k} className="src"><a href={s.url} target="_blank" rel="noopener noreferrer">📄 {s.label}</a>
                {ed && <button className="icon-btn sm" aria-label="Remover fonte" onClick={() => up({ sources: item.sources.filter((_, j) => j !== k) })}>✕</button>}</div>
            ))}
            {!item.sources.length && <p className="muted tiny">Nenhuma fonte.</p>}
            {ed && (
              <form className="row wrap" onSubmit={e => { e.preventDefault(); if (src.label && /^https?:\/\//.test(src.url)) { up({ sources: [...item.sources, src] }); setSrc({ label: '', url: '' }) } }}>
                <input placeholder="Documento e cláusula" value={src.label} onChange={e => setSrc({ ...src, label: e.target.value })} aria-label="Descrição da fonte" />
                <input placeholder="https://…" value={src.url} onChange={e => setSrc({ ...src, url: e.target.value })} aria-label="Link da fonte" />
                <button className="btn ghost sm">Adicionar</button>
              </form>
            )}
            {can.manage(user, board) && <button className="btn danger sm" onClick={() => { if (confirm('Excluir este item?')) { deleteItem(board.id, item.id); onClose() } }}>Excluir item</button>}
          </div>
        )}
      </aside>
    </div>
  )
}

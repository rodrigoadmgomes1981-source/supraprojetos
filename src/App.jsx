import { useEffect, useState } from 'react'
import { can, createBoard, currentUser, logout, useStore } from './store'
import { Avatar, Modal, fmt, daysTo, isLate, statusColor } from './ui'
import Login from './Login'
import logo from './assets/logo-supramed.png'
import simbolo from './assets/simbolo-supramed.png'
import Board from './Board'
import Admin from './Admin'
import ItemDrawer from './ItemDrawer'

export default function App() {
  const { state } = useStore()
  const user = currentUser()
  const [route, setRoute] = useState({ page: 'home' })
  const [menu, setMenu] = useState(false)
  const [newBoard, setNewBoard] = useState(null)
  const [open, setOpen] = useState(null)
  useEffect(() => setMenu(false), [route])

  if (!user) return <Login />
  const boards = state.boards.filter(b => can.view(user, b))
  const board = route.page === 'board' && boards.find(b => b.id === route.id)

  return (
    <div className={'shell' + (menu ? ' menu-open' : '')}>
      <aside className="side">
        <div className="brand-side"><img src={logo} alt="Supramed Saúde" /><span>SupraProjetos</span></div>
        <nav>
          <button className={'nav' + (route.page === 'home' ? ' on' : '')} onClick={() => setRoute({ page: 'home' })}>🏠 Meu trabalho</button>
          {can.admin(user) && <button className={'nav' + (route.page === 'admin' ? ' on' : '')} onClick={() => setRoute({ page: 'admin' })}>🛡️ Administração</button>}
          <div className="nav-h">Quadros
            {can.admin(user) && <button className="icon-btn sm" onClick={() => setNewBoard('')} aria-label="Novo quadro">＋</button>}
          </div>
          {boards.map(b => (
            <button key={b.id} className={'nav' + (board?.id === b.id ? ' on' : '')} onClick={() => setRoute({ page: 'board', id: b.id })}>
              <span>{b.icon}</span> <span className="ell">{b.name}</span>
            </button>
          ))}
          {!boards.length && <p className="muted tiny pad">Nenhum quadro liberado. Peça acesso ao administrador.</p>}
        </nav>
        <div className="me">
          <Avatar user={user} size={34} />
          <div className="ell"><b className="ell">{user.name}</b><span className="tiny muted">{user.role === 'admin' ? 'Administrador' : 'Usuário'}</span></div>
          <button className="btn ghost sm" onClick={logout}>Sair</button>
        </div>
      </aside>
      <div className="scrim" onClick={() => setMenu(false)} />
      <div className="main">
        <header className="topbar">
          <button className="icon-btn burger" onClick={() => setMenu(true)} aria-label="Abrir menu">☰</button>
          <img className="top-mark" src={simbolo} alt="" /><b className="ell">{board ? board.name : route.page === 'admin' ? 'Administração' : 'Meu trabalho'}</b>
          <Avatar user={user} />
        </header>
        {board ? <Board key={board.id} board={board} user={user} users={state.users} />
          : route.page === 'admin' && can.admin(user) ? <Admin />
          : <Home user={user} boards={boards} users={state.users} go={id => setRoute({ page: 'board', id })} openItem={setOpen} />}
      </div>
      {newBoard !== null && (
        <Modal title="Novo quadro" onClose={() => setNewBoard(null)}>
          <form onSubmit={e => { e.preventDefault(); if (newBoard.trim()) { const id = createBoard(newBoard.trim()); setNewBoard(null); setRoute({ page: 'board', id }) } }}>
            <label>Nome do quadro<input autoFocus value={newBoard} onChange={e => setNewBoard(e.target.value)} /></label>
            <div className="row end"><button type="button" className="btn ghost" onClick={() => setNewBoard(null)}>Cancelar</button><button className="btn primary">Criar quadro</button></div>
          </form>
        </Modal>
      )}
      {open && (() => {
        const b = state.boards.find(x => x.id === open.boardId); const it = b?.items.find(i => i.id === open.itemId)
        return it ? <ItemDrawer board={b} item={it} user={user} users={state.users} onClose={() => setOpen(null)} /> : null
      })()}
    </div>
  )
}

function Home({ user, boards, users, go, openItem }) {
  const all = boards.flatMap(b => b.items.map(i => ({ ...i, board: b })))
  const mine = user.role === 'admin' ? all : all.filter(i => i.ownerId === user.id)
  const open = mine.filter(i => i.status !== 'Concluído').sort((a, b) => a.date.localeCompare(b.date))
  const late = open.filter(isLate)
  const week = open.filter(i => !isLate(i) && daysTo(i.date) <= 7)
  const later = open.filter(i => !isLate(i) && daysTo(i.date) > 7).slice(0, 15)
  const Sec = ({ t, list, tone }) => (
    <section className="mw-sec">
      <h3 className={tone}>{t} <span className="count">{list.length}</span></h3>
      {list.length ? list.map(i => (
        <button key={i.id} className="mw-row" onClick={() => openItem({ boardId: i.board.id, itemId: i.id })}>
          <span className="bar" style={{ background: statusColor(i.status) }} />
          <span className="ell grow">{i.name}<small className="muted ell">{i.board.icon} {i.board.name}</small></span>
          <Avatar user={users.find(u => u.id === i.ownerId)} size={24} />
          <span className={'date' + (isLate(i) ? ' late' : '')}>{fmt(i.date)}</span>
        </button>
      )) : <p className="muted tiny">Nada aqui.</p>}
    </section>
  )
  return (
    <div className="page">
      <div className="page-h">
        <h1>Olá, {user.name.split(' ')[0]}</h1>
        <p className="muted">{user.role === 'admin' ? 'Visão de todos os itens dos quadros.' : 'Itens em que você é o responsável.'}</p>
      </div>
      <div className="cards">
        {boards.map(b => {
          const done = b.items.filter(i => i.status === 'Concluído').length
          return (
            <button key={b.id} className="bcard" onClick={() => go(b.id)}>
              <span className="bicon">{b.icon}</span><b>{b.name}</b>
              <span className="muted tiny">{b.items.length} itens · {b.items.filter(isLate).length} atrasados</span>
              <span className="prog"><i style={{ width: (b.items.length ? done / b.items.length * 100 : 0) + '%' }} /></span>
            </button>
          )
        })}
      </div>
      <Sec t="Atrasados" list={late} tone="t-late" />
      <Sec t="Próximos 7 dias" list={week} />
      <Sec t="Depois" list={later} />
    </div>
  )
}

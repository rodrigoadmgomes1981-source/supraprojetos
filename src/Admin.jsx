import { useState } from 'react'
import { NIVEIS, currentUser, deleteBoard, deleteUser, nivel, resetDemo, saveUser, setPerm, updateBoard, useStore } from './store'
import { Avatar, Modal } from './ui'

export default function Admin() {
  const { state } = useStore()
  const me = currentUser()
  const [tab, setTab] = useState('users')
  const [edit, setEdit] = useState(null)
  const T = [['users', 'Usuários'], ['perms', 'Permissões'], ['boards', 'Quadros'], ['log', 'Atividade']]
  return (
    <div className="page">
      <div className="page-h"><h1>Administração</h1><p className="muted">Crie usuários e defina o que cada um pode ver e editar em cada quadro.</p></div>
      <div className="views">{T.map(([id, l]) => <button key={id} className={'tab' + (tab === id ? ' on' : '')} onClick={() => setTab(id)}>{l}</button>)}</div>

      {tab === 'users' && (
        <div className="panel">
          <div className="row between"><h3>{state.users.length} usuários</h3><button className="btn primary" onClick={() => setEdit({ name: '', email: '', password: '', role: 'user', active: true })}>Novo usuário</button></div>
          <div className="ulist">
            {state.users.map(u => (
              <div key={u.id} className={'urow' + (u.active ? '' : ' off')}>
                <Avatar user={u} size={34} />
                <div className="grow ell"><b>{u.name}</b><span className="tiny muted ell">{u.email}</span></div>
                <span className={'tag' + (u.role === 'admin' ? ' adm' : '')}>{u.role === 'admin' ? 'Administrador' : 'Usuário'}</span>
                {!u.active && <span className="tag">Desativado</span>}
                <span className="tiny muted hide-sm">{u.lastLogin ? 'Último acesso ' + new Date(u.lastLogin).toLocaleDateString('pt-BR') : 'Nunca entrou'}</span>
                <button className="btn ghost sm" onClick={() => setEdit({ ...u, password: '' })}>Editar</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'perms' && (
        <div className="panel">
          <h3>Acesso por quadro</h3>
          <p className="tiny muted">Administradores gerenciam todos os quadros. "Editar só os meus" permite mudar apenas itens em que a pessoa é responsável. "Gerenciar" inclui grupos, exclusões e o nome do quadro.</p>
          <div className="matrix-wrap">
            <table className="matrix">
              <thead><tr><th>Usuário</th>{state.boards.map(b => <th key={b.id}>{b.icon} {b.name}</th>)}</tr></thead>
              <tbody>
                {state.users.map(u => (
                  <tr key={u.id}>
                    <td><span className="row"><Avatar user={u} size={24} /> <span className="ell">{u.name}</span></span></td>
                    {state.boards.map(b => (
                      <td key={b.id}>
                        {u.role === 'admin' ? <span className="tag adm">Administrador</span> : (
                          <select value={nivel(u, b.id)} onChange={e => setPerm(u.id, b.id, e.target.value)} aria-label={`Acesso de ${u.name} a ${b.name}`}>
                            {NIVEIS.map(n => <option key={n.id} value={n.id}>{n.label}</option>)}
                          </select>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'boards' && (
        <div className="panel">
          <h3>Quadros</h3>
          {state.boards.map(b => (
            <div key={b.id} className="brow">
              <input className="emoji" value={b.icon} maxLength={2} onChange={e => updateBoard(b.id, { icon: e.target.value })} aria-label="Ícone" />
              <div className="grow">
                <input value={b.name} onChange={e => updateBoard(b.id, { name: e.target.value })} aria-label="Nome do quadro" />
                <input value={b.description} placeholder="Descrição" onChange={e => updateBoard(b.id, { description: e.target.value })} aria-label="Descrição" />
              </div>
              <span className="tiny muted">{b.items.length} itens</span>
              <button className="btn danger sm" onClick={() => confirm(`Excluir o quadro "${b.name}" e todos os itens?`) && deleteBoard(b.id)}>Excluir</button>
            </div>
          ))}
          <hr />
          <button className="btn danger sm" onClick={() => confirm('Apagar todos os dados (usuários, quadros e permissões) deste navegador?') && resetDemo()}>Apagar todos os dados</button>
        </div>
      )}

      {tab === 'log' && (
        <div className="panel">
          <h3>Atividade recente</h3>
          {state.log.slice(0, 100).map(l => <div key={l.id} className="li"><span>{l.text}</span><span className="tiny muted">{new Date(l.at).toLocaleString('pt-BR')}</span></div>)}
        </div>
      )}

      {edit && <UserForm u={edit} me={me} onClose={() => setEdit(null)} />}
    </div>
  )
}

function UserForm({ u, me, onClose }) {
  const [f, setF] = useState(u)
  const [err, setErr] = useState('')
  const self = u.id === me.id
  const up = k => e => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  async function submit(e) {
    e.preventDefault(); setErr('')
    if (!u.id && f.password.length < 8) return setErr('A senha inicial precisa ter pelo menos 8 caracteres.')
    if (u.id && f.password && f.password.length < 8) return setErr('A nova senha precisa ter pelo menos 8 caracteres.')
    try { await saveUser(f); onClose() } catch (x) { setErr(x.message) }
  }
  return (
    <Modal title={u.id ? 'Editar usuário' : 'Novo usuário'} onClose={onClose}>
      <form onSubmit={submit}>
        <label>Nome<input required value={f.name} onChange={up('name')} /></label>
        <label>E-mail<input required type="email" value={f.email} onChange={up('email')} autoComplete="off" /></label>
        <label>{u.id ? 'Nova senha (deixe em branco para manter)' : 'Senha inicial'}<input type="password" value={f.password} onChange={up('password')} autoComplete="new-password" /></label>
        <label>Perfil<select value={f.role} onChange={up('role')} disabled={self}><option value="user">Usuário</option><option value="admin">Administrador</option></select></label>
        {u.id && !self && <label className="check"><input type="checkbox" checked={f.active} onChange={up('active')} /> Usuário ativo</label>}
        {err && <div className="err" role="alert">{err}</div>}
        <div className="row between">
          {u.id && !self ? <button type="button" className="btn danger sm" onClick={() => { if (confirm(`Excluir ${u.name}?`)) { deleteUser(u.id); onClose() } }}>Excluir</button> : <span />}
          <div className="row"><button type="button" className="btn ghost" onClick={onClose}>Cancelar</button><button className="btn primary">Salvar</button></div>
        </div>
      </form>
    </Modal>
  )
}

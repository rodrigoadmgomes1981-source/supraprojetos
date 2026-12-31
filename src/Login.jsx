import { useState } from 'react'
import { login, setupAdmin, useStore } from './store'
import logo from './assets/logo-supramed.png'
import simbolo from './assets/simbolo-supramed.png'

export default function Login() {
  const { state } = useStore()
  const first = state.users.length === 0
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const up = k => e => setF({ ...f, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault(); setErr('')
    if (first) {
      if (f.password.length < 8) return setErr('A senha precisa ter pelo menos 8 caracteres.')
      if (f.password !== f.confirm) return setErr('As senhas não conferem.')
    }
    setBusy(true)
    try { first ? await setupAdmin(f) : await login(f.email, f.password) }
    catch (x) { setErr(x.message) }
    setBusy(false)
  }

  return (
    <div className="login">
      <div className="login-art" aria-hidden="true">
        <div className="art-mark"><img src={simbolo} alt="" /></div>
        <h2>SupraProjetos</h2><h3>Gestão de projetos da carteira de PPPs e concessões em saúde</h3>
        <p>Quadros, prazos, responsáveis e status em um só lugar, com acesso definido pelo administrador.</p>
      </div>
      <form className="login-card" onSubmit={submit}>
        <div className="brand-login"><img src={logo} alt="Supramed Saúde" /><span>SupraProjetos</span></div>
        <h1>{first ? 'Criar conta de administrador' : 'Entrar'}</h1>
        <p className="muted">{first ? 'Primeiro acesso: esta conta poderá criar usuários e definir as permissões de cada quadro.' : 'Use o e-mail e a senha cadastrados pelo administrador.'}</p>
        {first && <label>Nome<input required value={f.name} onChange={up('name')} autoComplete="name" /></label>}
        <label>E-mail<input required type="email" value={f.email} onChange={up('email')} autoComplete="username" /></label>
        <label>Senha<input required type="password" value={f.password} onChange={up('password')} autoComplete={first ? 'new-password' : 'current-password'} /></label>
        {first && <label>Confirmar senha<input required type="password" value={f.confirm} onChange={up('confirm')} autoComplete="new-password" /></label>}
        {err && <div className="err" role="alert">{err}</div>}
        <button className="btn primary big" disabled={busy}>{busy ? 'Aguarde…' : first ? 'Criar e entrar' : 'Entrar'}</button>
        <p className="tiny muted">Versão de demonstração: os dados ficam salvos neste navegador.</p>
      </form>
    </div>
  )
}

import { useSyncExternalStore } from 'react'
import seed from './seedData.json'

/* ---------- Configuração ---------- */
export const STATUS = [
  { id: 'A fazer', color: '#c4c4c4' },
  { id: 'Em andamento', color: '#fdab3d' },
  { id: 'Concluído', color: '#00c875' },
  { id: 'Atrasado', color: '#e2445c' },
  { id: 'Parado', color: '#784bd1' },
]
export const TIPOS = ['Prazo', 'Meta', 'Cenário', 'Referência', 'Tarefa']
export const NIVEIS = [
  { id: 'nenhum', label: 'Sem acesso' },
  { id: 'ver', label: 'Ver' },
  { id: 'editar_meus', label: 'Editar só os meus' },
  { id: 'editar', label: 'Editar' },
  { id: 'gerenciar', label: 'Gerenciar quadro' },
]
const ORDEM = NIVEIS.map(n => n.id)
export const GROUP_COLORS = ['#7547ff', '#4f8ff7', '#2eacaf', '#f0607f', '#f59575', '#3fbfa4', '#9b7bff', '#1f7f86']
export const PNCP = 'https://pncp.gov.br/app/editais/10377679000196/2026/94'

const KEY = 'gestor-projetos-v1'
const SESSION = 'gestor-projetos-sessao'
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
const now = () => new Date().toISOString()

/* ---------- Dados iniciais ---------- */
function seedBoard() {
  const fases = ['Preparação e assinatura', 'Condições de eficácia', 'Setup', 'Obras', 'Aceite e liberação', 'Operação inicial']
  const groups = fases.map((n, i) => ({ id: 'g' + (i + 1), name: `${i + 1}. ${n}`, color: GROUP_COLORS[i], collapsed: false }))
  const items = seed.map(m => ({
    id: uid(), groupId: 'g' + m.f, name: m.e, ownerId: null, area: m.r, status: 'A fazer', tipo: m.t,
    date: m.d, notes: m.x, sources: m.s.map(([label, page]) => ({ label: `${label} (p. ${page})`, url: PNCP })),
    updates: [], createdAt: now(),
  }))
  return {
    id: 'ppp-jaboatao', name: 'PPP Jaboatão dos Guararapes', icon: '🏥',
    description: 'Cronograma de implantação da PPP da Rede de Atenção Primária. Assinatura em 03/02/2027.',
    groups, items, createdAt: now(),
  }
}
function initial() {
  return { users: [], boards: [seedBoard()], perms: {}, log: [] }
}

/* ---------- Store ---------- */
let state
try { state = JSON.parse(localStorage.getItem(KEY)) || initial() } catch { state = initial() }
let session = null
try { session = localStorage.getItem(SESSION) } catch { /* sem storage */ }
const subs = new Set()
let snap = { state, session }
function emit() {
  snap = { state, session }
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* cheio ou bloqueado */ }
  subs.forEach(f => f())
}
export function useStore() {
  return useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => snap)
}
function set(fn) { const c = structuredClone(state); state = fn(c) || c; emit() }
function log(s, text) { s.log.unshift({ id: uid(), at: now(), userId: session, text }); s.log = s.log.slice(0, 300) }

/* ---------- Autenticação ---------- */
async function hash(pw, salt) {
  const data = new TextEncoder().encode(salt + ':' + pw)
  if (crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', data)
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('')
  }
  let h = 0; for (const b of data) h = (h * 31 + b) | 0; return 'x' + h
}
export const currentUser = () => state.users.find(u => u.id === session && u.active) || null

export async function setupAdmin({ name, email, password }) {
  if (state.users.length) throw new Error('O administrador já foi criado.')
  const salt = uid()
  const u = { id: uid(), name, email: email.trim().toLowerCase(), role: 'admin', active: true, salt, pw: await hash(password, salt), createdAt: now() }
  set(s => { s.users.push(u); log(s, `Administrador ${name} criado`) })
  return login(email, password)
}
export async function login(email, password) {
  const u = state.users.find(x => x.email === email.trim().toLowerCase())
  if (!u || u.pw !== (await hash(password, u.salt))) throw new Error('E-mail ou senha incorretos.')
  if (!u.active) throw new Error('Usuário desativado. Fale com o administrador.')
  session = u.id
  try { localStorage.setItem(SESSION, u.id) } catch { /* */ }
  set(s => { s.users.find(x => x.id === u.id).lastLogin = now(); log(s, `${u.name} entrou`) })
}
export function logout() {
  session = null
  try { localStorage.removeItem(SESSION) } catch { /* */ }
  emit()
}

/* ---------- Permissões ---------- */
export function nivel(user, boardId) {
  if (!user) return 'nenhum'
  if (user.role === 'admin') return 'gerenciar'
  return state.perms[user.id]?.[boardId] || 'nenhum'
}
const ge = (a, b) => ORDEM.indexOf(a) >= ORDEM.indexOf(b)
export const can = {
  view: (u, b) => ge(nivel(u, b.id), 'ver'),
  edit: (u, b, item) => {
    const n = nivel(u, b.id)
    return ge(n, 'editar') || (n === 'editar_meus' && item && item.ownerId === u.id)
  },
  create: (u, b) => ge(nivel(u, b.id), 'editar'),
  manage: (u, b) => ge(nivel(u, b.id), 'gerenciar'),
  admin: u => u?.role === 'admin',
}

/* ---------- Ações: usuários ---------- */
export async function saveUser(data) {
  const email = data.email.trim().toLowerCase()
  if (state.users.some(u => u.email === email && u.id !== data.id)) throw new Error('Já existe um usuário com esse e-mail.')
  let pw = null, salt = null
  if (data.password) { salt = uid(); pw = await hash(data.password, salt) }
  set(s => {
    if (data.id) {
      const u = s.users.find(x => x.id === data.id)
      Object.assign(u, { name: data.name, email, role: data.role, active: data.active })
      if (pw) Object.assign(u, { pw, salt })
      log(s, `Usuário ${data.name} atualizado`)
    } else {
      if (!pw) throw new Error('Defina uma senha inicial.')
      s.users.push({ id: uid(), name: data.name, email, role: data.role, active: true, salt, pw, createdAt: now() })
      log(s, `Usuário ${data.name} criado`)
    }
  })
}
export function setPerm(userId, boardId, n) {
  set(s => { s.perms[userId] = { ...(s.perms[userId] || {}), [boardId]: n } })
}
export function deleteUser(id) {
  set(s => {
    const u = s.users.find(x => x.id === id)
    s.users = s.users.filter(x => x.id !== id); delete s.perms[id]
    s.boards.forEach(b => b.items.forEach(i => { if (i.ownerId === id) i.ownerId = null }))
    log(s, `Usuário ${u?.name} excluído`)
  })
}

/* ---------- Ações: quadros e itens ---------- */
const B = (s, id) => s.boards.find(b => b.id === id)
export function createBoard(name) {
  const id = uid()
  set(s => {
    s.boards.push({ id, name, icon: '📋', description: '', createdAt: now(), items: [],
      groups: [{ id: uid(), name: 'Novo grupo', color: GROUP_COLORS[0], collapsed: false }] })
    log(s, `Quadro ${name} criado`)
  })
  return id
}
export function updateBoard(id, patch) { set(s => { Object.assign(B(s, id), patch) }) }
export function deleteBoard(id) { set(s => { s.boards = s.boards.filter(b => b.id !== id); log(s, 'Quadro excluído') }) }
export function addGroup(boardId) {
  set(s => { const b = B(s, boardId); b.groups.push({ id: uid(), name: 'Novo grupo', color: GROUP_COLORS[b.groups.length % GROUP_COLORS.length], collapsed: false }) })
}
export function updateGroup(boardId, gid, patch) { set(s => { Object.assign(B(s, boardId).groups.find(g => g.id === gid), patch) }) }
export function deleteGroup(boardId, gid) {
  set(s => { const b = B(s, boardId); b.groups = b.groups.filter(g => g.id !== gid); b.items = b.items.filter(i => i.groupId !== gid) })
}
export function addItem(boardId, groupId, name) {
  const u = currentUser()
  set(s => {
    B(s, boardId).items.push({ id: uid(), groupId, name, ownerId: u?.role === 'admin' ? null : u?.id, area: '', status: 'A fazer',
      tipo: 'Tarefa', date: new Date().toISOString().slice(0, 10), notes: '', sources: [], updates: [], createdAt: now() })
    log(s, `${u?.name} criou "${name}"`)
  })
}
export function updateItem(boardId, itemId, patch) {
  const u = currentUser()
  set(s => {
    const it = B(s, boardId).items.find(i => i.id === itemId)
    if (patch.status && patch.status !== it.status) log(s, `${u?.name} mudou "${it.name}" para ${patch.status}`)
    Object.assign(it, patch)
  })
}
export function deleteItem(boardId, itemId) { set(s => { const b = B(s, boardId); b.items = b.items.filter(i => i.id !== itemId) }) }
export function addUpdate(boardId, itemId, text) {
  set(s => { B(s, boardId).items.find(i => i.id === itemId).updates.unshift({ id: uid(), userId: session, text, at: now() }) })
}
export function resetDemo() { state = initial(); session = null; try { localStorage.removeItem(SESSION) } catch { /* */ } emit() }

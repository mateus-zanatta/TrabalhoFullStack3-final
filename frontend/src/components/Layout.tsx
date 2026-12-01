import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Building2, FolderKanban, LayoutDashboard, ListTodo, LogOut, Menu, Moon, Sun, Users, X } from 'lucide-react'
import { ehGestor, useAuth } from '../stores/authStore'
import { useTema } from '../contexts/ThemeContext'
import { ROTULO_PERFIL } from '../utils/formatadores'
import { Avatar } from './ui'

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <img src="/favicon.svg" alt="" className="h-8 w-8" />
      <div className="leading-tight">
        <p className="text-base font-bold tracking-tight">ProjetaTI</p>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">Gestão de Projetos de TI</p>
      </div>
    </div>
  )
}

export function Layout() {
  const usuario = useAuth((estado) => estado.usuario)
  const deslogar = useAuth((estado) => estado.deslogar)
  const { tema, alternarTema } = useTema()
  const navigate = useNavigate()
  const [menuAberto, setMenuAberto] = useState(false)

  if (!usuario) return null
  const gestor = ehGestor(usuario)

  const links = [
    ...(gestor ? [{ para: '/', rotulo: 'Dashboard', icone: LayoutDashboard }] : []),
    { para: '/projetos', rotulo: 'Projetos', icone: FolderKanban },
    { para: '/minhas-tarefas', rotulo: 'Minhas tarefas', icone: ListTodo },
    { para: '/clientes', rotulo: 'Clientes', icone: Building2 },
    ...(gestor ? [{ para: '/equipe', rotulo: 'Equipe', icone: Users }] : []),
  ]

  const sair = () => {
    deslogar()
    navigate('/login', { replace: true })
  }

  const navegacao = (
    <nav className="flex flex-col gap-1" aria-label="Menu principal">
      {links.map(({ para, rotulo, icone: Icone }) => (
        <NavLink
          key={para}
          to={para}
          end={para === '/'}
          onClick={() => setMenuAberto(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
              isActive
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
            }`
          }
        >
          <Icone className="h-4 w-4" aria-hidden />
          {rotulo}
        </NavLink>
      ))}
    </nav>
  )

  const rodapeUsuario = (
    <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
      <div className="flex items-center gap-3">
        <Avatar nome={usuario.nome} foto={usuario.foto} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{usuario.nome}</p>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">{ROTULO_PERFIL[usuario.perfil]}</p>
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={alternarTema}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label={tema === 'claro' ? 'Ativar tema escuro' : 'Ativar tema claro'}
        >
          {tema === 'claro' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
          {tema === 'claro' ? 'Escuro' : 'Claro'}
        </button>
        <button
          type="button"
          onClick={sair}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
        >
          <LogOut className="h-3.5 w-3.5" /> Sair
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen lg:flex">
      {/* Menu lateral (desktop) */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between border-r border-slate-200 bg-white p-4 lg:flex dark:border-slate-800 dark:bg-slate-900">
        <div className="space-y-6">
          <Logo />
          {navegacao}
        </div>
        {rodapeUsuario}
      </aside>

      {/* Barra superior (celular) */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden dark:border-slate-800 dark:bg-slate-900">
        <Logo />
        <button
          type="button"
          onClick={() => setMenuAberto((aberto) => !aberto)}
          className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu'}
        >
          {menuAberto ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>
      {menuAberto && (
        <div className="space-y-4 border-b border-slate-200 bg-white p-4 lg:hidden dark:border-slate-800 dark:bg-slate-900">
          {navegacao}
          {rodapeUsuario}
        </div>
      )}

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-7xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

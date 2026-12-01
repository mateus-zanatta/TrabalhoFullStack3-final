import { lazy, Suspense } from 'react'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { RotaProtegida } from './components/RotaProtegida'
import Login from './pages/Login'
import Cadastro from './pages/Cadastro'
import Projetos from './pages/Projetos'
import ProjetoForm from './pages/ProjetoForm'
import ProjetoDetalhe from './pages/ProjetoDetalhe'
import MinhasTarefas from './pages/MinhasTarefas'
import Clientes from './pages/Clientes'
import Equipe from './pages/Equipe'
import { Carregando } from './components/ui'
import type { Perfil } from './types'

// O Dashboard usa o Recharts (biblioteca pesada): ele é carregado só quando a página é aberta
// (code splitting), deixando o carregamento inicial do sistema mais leve.
const Dashboard = lazy(() => import('./pages/Dashboard'))

const GESTORES: Perfil[] = ['ADMIN', 'GERENTE']

function NaoEncontrada() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-6xl font-bold text-indigo-600">404</p>
      <p className="text-slate-500">Página não encontrada.</p>
      <Link to="/" className="font-semibold text-indigo-600 hover:underline">Voltar ao início</Link>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/cadastro" element={<Cadastro />} />

        <Route
          element={
            <RotaProtegida>
              <Layout />
            </RotaProtegida>
          }
        >
          <Route
            index
            element={
              <RotaProtegida perfis={GESTORES}>
                <Suspense fallback={<Carregando texto="Carregando dashboard..." />}>
                  <Dashboard />
                </Suspense>
              </RotaProtegida>
            }
          />
          <Route path="projetos" element={<Projetos />} />
          <Route path="projetos/novo" element={<RotaProtegida perfis={GESTORES}><ProjetoForm /></RotaProtegida>} />
          <Route path="projetos/:id" element={<ProjetoDetalhe />} />
          <Route path="projetos/:id/editar" element={<RotaProtegida perfis={GESTORES}><ProjetoForm /></RotaProtegida>} />
          <Route path="minhas-tarefas" element={<MinhasTarefas />} />
          <Route path="clientes" element={<Clientes />} />
          <Route path="equipe" element={<RotaProtegida perfis={GESTORES}><Equipe /></RotaProtegida>} />
        </Route>

        <Route path="*" element={<NaoEncontrada />} />
      </Routes>
    </BrowserRouter>
  )
}

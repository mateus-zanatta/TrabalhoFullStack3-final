import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { BrainCircuit, ChartNoAxesCombined, Eye, EyeOff, ListChecks } from 'lucide-react'
import { api, mensagemErro } from '../services/api'
import { paginaInicial, useAuth } from '../stores/authStore'
import { BotaoGoogle } from '../components/BotaoGoogle'
import { classeBotaoPrimario, classeErroCampo, classeInput, classeLabel } from '../components/ui'
import type { UsuarioLogado } from '../types'

interface Campos {
  email: string
  senha: string
  manter: boolean
}

const MODO_DEMO = import.meta.env.VITE_MODO_DEMO !== 'false'
const CONTAS_DEMO = [
  { rotulo: 'Administrador', email: 'admin@projetati.dev', senha: 'Admin@123' },
  { rotulo: 'Gerente', email: 'carla.mendes@projetati.dev', senha: 'Senha@123' },
  { rotulo: 'Colaborador', email: 'joao.pereira@projetati.dev', senha: 'Senha@123' },
]

export function PainelMarca() {
  const recursos = [
    { icone: ChartNoAxesCombined, texto: 'Dashboard gerencial com prazos, custos e carga da equipe' },
    { icone: BrainCircuit, texto: 'Análise de risco dos projetos com Inteligência Artificial' },
    { icone: ListChecks, texto: 'Planejamento de tarefas sugerido pela IA' },
  ]
  return (
    <div className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-700 p-10 text-white lg:flex">
      <div className="flex items-center gap-2">
        <img src="/favicon.svg" alt="" className="h-9 w-9 rounded-lg ring-2 ring-white/30" />
        <span className="text-lg font-bold">ProjetaTI</span>
      </div>
      <div className="max-w-md space-y-6">
        <h1 className="text-4xl font-bold leading-tight">Gestão empresarial de projetos de TI</h1>
        <p className="text-indigo-100">
          Controle clientes, projetos, tarefas, horas e orçamento em um só lugar, com apoio de IA para antecipar riscos.
        </p>
        <ul className="space-y-3">
          {recursos.map(({ icone: Icone, texto }) => (
            <li key={texto} className="flex items-center gap-3 text-sm">
              <span className="rounded-lg bg-white/15 p-2">
                <Icone className="h-4 w-4" aria-hidden />
              </span>
              {texto}
            </li>
          ))}
        </ul>
      </div>
      <p className="text-xs text-indigo-200">Programação Full Stack · Trabalho com IA</p>
    </div>
  )
}

export default function Login() {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<Campos>({ defaultValues: { email: '', senha: '', manter: true } })
  const usuario = useAuth((estado) => estado.usuario)
  const logar = useAuth((estado) => estado.logar)
  const navigate = useNavigate()
  const location = useLocation()
  const [verSenha, setVerSenha] = useState(false)

  if (usuario) return <Navigate to={paginaInicial(usuario)} replace />

  async function entrar(campos: Campos) {
    try {
      const logado = await api<UsuarioLogado>('/login', 'POST', { email: campos.email, senha: campos.senha })
      logar(logado, campos.manter)
      toast.success(`Bem-vindo(a), ${logado.nome.split(' ')[0]}!`)
      const origem = (location.state as { de?: string } | null)?.de
      navigate(origem && origem !== '/login' ? origem : paginaInicial(logado), { replace: true })
    } catch (erro) {
      toast.error(mensagemErro(erro))
    }
  }

  return (
    <div className="flex min-h-screen">
      <PainelMarca />
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Entrar</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Acesse com seu e-mail ou com a conta Google.</p>
          </div>

          <form onSubmit={handleSubmit(entrar)} className="space-y-4" noValidate>
            <div>
              <label htmlFor="email" className={classeLabel}>E-mail</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                className={classeInput}
                {...register('email', { required: 'Informe o e-mail' })}
              />
              {errors.email && <p className={classeErroCampo}>{errors.email.message}</p>}
            </div>
            <div>
              <label htmlFor="senha" className={classeLabel}>Senha</label>
              <div className="relative">
                <input
                  id="senha"
                  type={verSenha ? 'text' : 'password'}
                  autoComplete="current-password"
                  className={`${classeInput} pr-10`}
                  {...register('senha', { required: 'Informe a senha' })}
                />
                <button
                  type="button"
                  onClick={() => setVerSenha((v) => !v)}
                  className="absolute inset-y-0 right-0 px-3 text-slate-400 hover:text-slate-600"
                  aria-label={verSenha ? 'Esconder senha' : 'Mostrar senha'}
                >
                  {verSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.senha && <p className={classeErroCampo}>{errors.senha.message}</p>}
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
              <input type="checkbox" className="h-4 w-4 rounded accent-indigo-600" {...register('manter')} />
              Manter conectado
            </label>
            <button type="submit" disabled={isSubmitting} className={`${classeBotaoPrimario} w-full`}>
              {isSubmitting ? 'Entrando...' : 'Entrar'}
            </button>
          </form>

          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" /> ou <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
          </div>

          <BotaoGoogle manterConectado={watch('manter')} />

          <p className="text-center text-sm text-slate-500 dark:text-slate-400">
            Ainda não tem conta?{' '}
            <Link to="/cadastro" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
              Cadastre-se
            </Link>
          </p>

          {MODO_DEMO && (
            <div className="rounded-xl border border-dashed border-slate-300 p-3 dark:border-slate-700">
              <p className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">Contas de demonstração (dados do seed)</p>
              <div className="flex flex-wrap gap-2">
                {CONTAS_DEMO.map((conta) => (
                  <button
                    key={conta.email}
                    type="button"
                    onClick={() => {
                      setValue('email', conta.email)
                      setValue('senha', conta.senha)
                    }}
                    className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-indigo-500/15"
                  >
                    {conta.rotulo}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

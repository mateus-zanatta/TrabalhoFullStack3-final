import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, ListChecks, Plus, Search } from 'lucide-react'
import { useApi } from '../hooks/useApi'
import { ehGestor, useAuth } from '../stores/authStore'
import {
  Avatar,
  Badge,
  Carregando,
  EstadoVazio,
  MensagemErro,
  TituloPagina,
  classeBotaoPrimario,
  classeCartao,
  classeInput,
} from '../components/ui'
import { IndicadoresResumidos, textoPrazo } from '../components/IndicadoresProjeto'
import type { Projeto } from '../types'
import {
  COR_PRIORIDADE,
  COR_RISCO,
  COR_STATUS_PROJETO,
  PRIORIDADES,
  ROTULO_PRIORIDADE,
  ROTULO_RISCO,
  ROTULO_STATUS_PROJETO,
  STATUS_PROJETO,
} from '../utils/formatadores'

function CartaoProjeto({ projeto }: { projeto: Projeto }) {
  const m = projeto.metricas
  const prazo = textoPrazo(m, projeto.status, projeto.dataPrevistaFim, projeto.dataConclusao)

  return (
    <Link
      to={`/projetos/${projeto.id}`}
      className={`${classeCartao} group flex flex-col gap-4 transition hover:border-indigo-300 hover:shadow-md dark:hover:border-indigo-500/50`}
    >
      <div className="flex flex-wrap gap-1.5">
        <Badge classe={COR_STATUS_PROJETO[projeto.status]}>{ROTULO_STATUS_PROJETO[projeto.status]}</Badge>
        <Badge classe={COR_PRIORIDADE[projeto.prioridade]}>{ROTULO_PRIORIDADE[projeto.prioridade]}</Badge>
        {projeto.riscoNivel && <Badge classe={COR_RISCO[projeto.riscoNivel]}>Risco {ROTULO_RISCO[projeto.riscoNivel].toLowerCase()}</Badge>}
      </div>
      <div>
        <h2 className="font-semibold leading-snug group-hover:text-indigo-700 dark:group-hover:text-indigo-300">{projeto.nome}</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">{projeto.cliente.nome}</p>
      </div>
      <IndicadoresResumidos m={m} />
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span className="flex items-center gap-2">
          <Avatar nome={projeto.gerente.nome} foto={projeto.gerente.foto} tamanho="sm" />
          {projeto.gerente.nome.split(' ')[0]}
        </span>
        <span className="flex items-center gap-1" title="Tarefas concluídas">
          <ListChecks className="h-3.5 w-3.5" aria-hidden /> {m.tarefasConcluidas}/{m.totalTarefas}
        </span>
        <span className={`flex items-center gap-1 ${prazo.alerta ? 'font-semibold text-rose-600 dark:text-rose-400' : ''}`}>
          <CalendarDays className="h-3.5 w-3.5" aria-hidden /> {prazo.texto.split(' · ')[0]}
        </span>
      </div>
    </Link>
  )
}

export default function Projetos() {
  const usuario = useAuth((estado) => estado.usuario)
  const gestor = ehGestor(usuario)
  const [busca, setBusca] = useState('')
  const [buscaAplicada, setBuscaAplicada] = useState('')
  const [status, setStatus] = useState('')
  const [prioridade, setPrioridade] = useState('')

  // Espera o usuário parar de digitar (400 ms) antes de consultar a API
  useEffect(() => {
    const espera = setTimeout(() => setBuscaAplicada(busca.trim()), 400)
    return () => clearTimeout(espera)
  }, [busca])

  const filtros = new URLSearchParams()
  if (buscaAplicada) filtros.set('busca', buscaAplicada)
  if (status) filtros.set('status', status)
  if (prioridade) filtros.set('prioridade', prioridade)
  const consulta = filtros.toString()

  const { dados: projetos, carregando, erro, recarregar } = useApi<Projeto[]>(`/projetos${consulta ? `?${consulta}` : ''}`)

  return (
    <>
      <TituloPagina
        titulo="Projetos"
        subtitulo={gestor ? 'Carteira de projetos da empresa' : 'Projetos em que você tem tarefas'}
        acoes={
          gestor && (
            <Link to="/projetos/novo" className={classeBotaoPrimario}>
              <Plus className="h-4 w-4" /> Novo projeto
            </Link>
          )
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por projeto, cliente ou tecnologia"
            className={`${classeInput} pl-9`}
            aria-label="Buscar projetos"
          />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={classeInput} aria-label="Filtrar por status">
          <option value="">Todos os status</option>
          {STATUS_PROJETO.map((s) => (
            <option key={s} value={s}>{ROTULO_STATUS_PROJETO[s]}</option>
          ))}
        </select>
        <select value={prioridade} onChange={(e) => setPrioridade(e.target.value)} className={classeInput} aria-label="Filtrar por prioridade">
          <option value="">Todas as prioridades</option>
          {PRIORIDADES.map((p) => (
            <option key={p} value={p}>{ROTULO_PRIORIDADE[p]}</option>
          ))}
        </select>
      </div>

      {carregando && !projetos ? (
        <Carregando />
      ) : erro ? (
        <MensagemErro mensagem={erro} aoTentarDeNovo={recarregar} />
      ) : !projetos?.length ? (
        <EstadoVazio
          titulo="Nenhum projeto encontrado"
          descricao={consulta ? 'Tente outros filtros de busca.' : 'Cadastre o primeiro projeto da carteira.'}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projetos.map((projeto) => (
            <CartaoProjeto key={projeto.id} projeto={projeto} />
          ))}
        </div>
      )}
    </>
  )
}

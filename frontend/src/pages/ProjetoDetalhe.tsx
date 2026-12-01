import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, Clock, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import { api, mensagemErro } from '../services/api'
import { useApi } from '../hooks/useApi'
import { ehGestor, useAuth } from '../stores/authStore'
import { PainelRiscoIA } from '../components/PainelRiscoIA'
import { ModalSugestoesIA } from '../components/ModalSugestoesIA'
import { FormularioAndamento, FormularioTarefa } from '../components/TarefaModais'
import { LinhaIndicador, corOrcamento, textoPrazo } from '../components/IndicadoresProjeto'
import {
  Avatar,
  Badge,
  Carregando,
  MensagemErro,
  Modal,
  classeBotaoIA,
  classeBotaoPrimario,
  classeBotaoSecundario,
  classeCartao,
} from '../components/ui'
import type { Projeto, ResultadoAnaliseRisco, Tarefa, Usuario } from '../types'
import {
  COR_PRIORIDADE,
  COR_STATUS_PROJETO,
  ROTULO_METODOLOGIA,
  ROTULO_PRIORIDADE,
  ROTULO_STATUS_PROJETO,
  ROTULO_STATUS_TAREFA,
  STATUS_TAREFA,
  dataCurta,
  moeda,
} from '../utils/formatadores'

type EstadoModal =
  | { tipo: 'nova' }
  | { tipo: 'editar'; tarefa: Tarefa }
  | { tipo: 'andamento'; tarefa: Tarefa }
  | null

const COR_COLUNA = {
  A_FAZER: 'bg-slate-400',
  EM_ANDAMENTO: 'bg-indigo-500',
  EM_REVISAO: 'bg-violet-500',
  CONCLUIDA: 'bg-emerald-500',
} as const

function CartaoTarefa({
  tarefa,
  podeMover,
  aoAbrir,
  aoMover,
}: {
  tarefa: Tarefa
  podeMover: boolean
  aoAbrir?: () => void
  aoMover: (direcao: -1 | 1) => void
}) {
  const indice = STATUS_TAREFA.indexOf(tarefa.status)
  const hoje = new Date().toLocaleDateString('en-CA') // aaaa-mm-dd no fuso do navegador
  const vencida = tarefa.status !== 'CONCLUIDA' && tarefa.dataLimite !== null && tarefa.dataLimite.slice(0, 10) < hoje

  return (
    <article className="space-y-2 rounded-lg border border-slate-200 bg-white p-3 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-800">
      {aoAbrir ? (
        <button type="button" onClick={aoAbrir} className="text-left font-medium leading-snug hover:text-indigo-700 hover:underline dark:hover:text-indigo-300">
          {tarefa.titulo}
        </button>
      ) : (
        <p className="font-medium leading-snug">{tarefa.titulo}</p>
      )}
      <div className="flex flex-wrap gap-1">
        <Badge classe={COR_PRIORIDADE[tarefa.prioridade]}>{ROTULO_PRIORIDADE[tarefa.prioridade]}</Badge>
        {tarefa.geradaPorIA && (
          <Badge classe="bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300">
            <Sparkles className="h-3 w-3" aria-hidden /> IA
          </Badge>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span className="flex min-w-0 items-center gap-1.5">
          {tarefa.responsavel ? (
            <>
              <Avatar nome={tarefa.responsavel.nome} foto={tarefa.responsavel.foto} tamanho="sm" />
              <span className="truncate">{tarefa.responsavel.nome.split(' ')[0]}</span>
            </>
          ) : (
            <span className="italic">Sem responsável</span>
          )}
        </span>
        <span className="flex shrink-0 items-center gap-1 tabular-nums" title="Horas trabalhadas / estimadas">
          <Clock className="h-3 w-3" aria-hidden /> {tarefa.horasTrabalhadas}/{tarefa.horasEstimadas} h
        </span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className={`flex items-center gap-1 text-xs ${vencida ? 'font-semibold text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'}`}>
          <CalendarDays className="h-3 w-3" aria-hidden /> {dataCurta(tarefa.dataLimite)}
          {vencida && ' · vencida'}
        </span>
        {podeMover && (
          <span className="flex gap-1">
            <button
              type="button"
              onClick={() => aoMover(-1)}
              disabled={indice === 0}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:invisible dark:hover:bg-slate-700"
              aria-label={`Mover "${tarefa.titulo}" para ${ROTULO_STATUS_TAREFA[STATUS_TAREFA[indice - 1]] ?? ''}`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => aoMover(1)}
              disabled={indice === STATUS_TAREFA.length - 1}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:invisible dark:hover:bg-slate-700"
              aria-label={`Mover "${tarefa.titulo}" para ${ROTULO_STATUS_TAREFA[STATUS_TAREFA[indice + 1]] ?? ''}`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </span>
        )}
      </div>
    </article>
  )
}

export default function ProjetoDetalhe() {
  const { id } = useParams()
  const navigate = useNavigate()
  const usuario = useAuth((estado) => estado.usuario)
  const gestor = ehGestor(usuario)

  const { dados: projeto, setDados, carregando, erro, recarregar } = useApi<Projeto>(`/projetos/${id}`)
  const equipe = useApi<Usuario[]>(gestor ? '/usuarios' : null)
  const [modal, setModal] = useState<EstadoModal>(null)
  const [sugestoesAbertas, setSugestoesAbertas] = useState(false)
  const fecharModal = useCallback(() => setModal(null), [])
  const fecharSugestoes = useCallback(() => setSugestoesAbertas(false), [])

  if (carregando && !projeto) return <Carregando />
  if (erro || !projeto) return <MensagemErro mensagem={erro ?? 'Projeto não encontrado'} aoTentarDeNovo={recarregar} />

  const m = projeto.metricas
  const prazo = textoPrazo(m, projeto.status, projeto.dataPrevistaFim, projeto.dataConclusao)
  const tarefas = projeto.tarefas ?? []
  const podeAtualizar = (t: Tarefa) => gestor || t.responsavelId === usuario?.id

  async function moverTarefa(tarefa: Tarefa, direcao: -1 | 1) {
    const novoStatus = STATUS_TAREFA[STATUS_TAREFA.indexOf(tarefa.status) + direcao]
    if (!novoStatus) return
    try {
      await api(`/tarefas/${tarefa.id}/andamento`, 'PATCH', { status: novoStatus })
      recarregar() // atualiza também progresso, custo e atrasos
    } catch (e) {
      toast.error(mensagemErro(e))
    }
  }

  async function excluirProjeto() {
    if (!window.confirm(`Excluir o projeto "${projeto!.nome}" e todas as suas tarefas?`)) return
    try {
      await api(`/projetos/${projeto!.id}`, 'DELETE')
      toast.success('Projeto excluído')
      navigate('/projetos')
    } catch (e) {
      toast.error(mensagemErro(e))
    }
  }

  const aoAtualizarRisco = (analise: ResultadoAnaliseRisco) =>
    setDados((atual) => (atual ? { ...atual, ...analise } : atual))

  const aoSalvarTarefa = () => {
    setModal(null)
    recarregar()
  }

  return (
    <>
      <Link to="/projetos" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">
        <ArrowLeft className="h-4 w-4" /> Projetos
      </Link>

      {/* Cabeçalho */}
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5">
            <Badge classe={COR_STATUS_PROJETO[projeto.status]}>{ROTULO_STATUS_PROJETO[projeto.status]}</Badge>
            <Badge classe={COR_PRIORIDADE[projeto.prioridade]}>Prioridade {ROTULO_PRIORIDADE[projeto.prioridade].toLowerCase()}</Badge>
            {m.atrasado && <Badge classe="bg-rose-600 text-white">Atrasado</Badge>}
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{projeto.nome}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {projeto.cliente.nome}
            {projeto.cliente.segmento ? ` · ${projeto.cliente.segmento}` : ''} · {ROTULO_METODOLOGIA[projeto.metodologia]}
          </p>
        </div>
        {gestor && (
          <div className="flex flex-wrap gap-2">
            <Link to={`/projetos/${projeto.id}/editar`} className={classeBotaoSecundario}>
              <Pencil className="h-4 w-4" /> Editar
            </Link>
            {usuario?.perfil === 'ADMIN' && (
              <button type="button" onClick={excluirProjeto} className={`${classeBotaoSecundario} text-rose-600 dark:text-rose-400`}>
                <Trash2 className="h-4 w-4" /> Excluir
              </button>
            )}
          </div>
        )}
      </div>

      {/* Indicadores */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className={`${classeCartao} space-y-3`}>
          <p className="text-sm text-slate-500 dark:text-slate-400">Progresso</p>
          <p className="text-3xl font-bold tabular-nums">{m.progresso}%</p>
          <LinhaIndicador rotulo="Tarefas concluídas" valor={`${m.tarefasConcluidas} de ${m.totalTarefas}`} percentual={m.progresso} />
        </div>
        <div className={`${classeCartao} space-y-3`}>
          <p className="text-sm text-slate-500 dark:text-slate-400">Prazo</p>
          <div>
            <p className={`text-lg font-bold ${prazo.alerta ? 'text-rose-600 dark:text-rose-400' : ''}`}>{prazo.texto.split(' · ')[0]}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {dataCurta(projeto.dataInicio)} → {dataCurta(projeto.dataPrevistaFim)}
            </p>
          </div>
          <LinhaIndicador
            rotulo="Prazo decorrido"
            valor={`${m.percentualPrazo}%`}
            percentual={m.percentualPrazo}
            cor={m.atrasado ? 'bg-rose-500' : 'bg-sky-500'}
          />
        </div>
        <div className={`${classeCartao} space-y-3`}>
          <p className="text-sm text-slate-500 dark:text-slate-400">Custo realizado</p>
          <p className="text-2xl font-bold tabular-nums">{moeda(m.custoRealizado)}</p>
          <LinhaIndicador
            rotulo={`Orçamento: ${moeda(m.orcamento)}`}
            valor={`${m.percentualOrcamento.toLocaleString('pt-BR')}%`}
            percentual={m.percentualOrcamento}
            cor={corOrcamento(m.percentualOrcamento)}
          />
        </div>
        <div className={`${classeCartao} space-y-3`}>
          <p className="text-sm text-slate-500 dark:text-slate-400">Horas</p>
          <p className="text-2xl font-bold tabular-nums">
            {m.horasTrabalhadas.toLocaleString('pt-BR')} <span className="text-base font-medium text-slate-400">/ {m.horasEstimadas.toLocaleString('pt-BR')} h</span>
          </p>
          <p className={`text-xs ${m.tarefasAtrasadas ? 'font-semibold text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'}`}>
            {m.tarefasAtrasadas ? `${m.tarefasAtrasadas} tarefa(s) com prazo vencido` : 'Nenhuma tarefa com prazo vencido'}
          </p>
        </div>
      </div>

      {/* Sobre o projeto + análise de risco */}
      <div className="mb-6 grid gap-4 xl:grid-cols-3">
        <section className={`${classeCartao} space-y-4`} aria-labelledby="titulo-sobre">
          <h2 id="titulo-sobre" className="font-semibold">Sobre o projeto</h2>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{projeto.descricao}</p>
          {projeto.tecnologias && (
            <div className="flex flex-wrap gap-1.5">
              {projeto.tecnologias.split(',').map((t) => (
                <span key={t} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {t.trim()}
                </span>
              ))}
            </div>
          )}
          <div className="flex items-center gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <Avatar nome={projeto.gerente.nome} foto={projeto.gerente.foto} />
            <div className="text-sm">
              <p className="font-medium">{projeto.gerente.nome}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Gerente do projeto</p>
            </div>
          </div>
        </section>
        <div className="xl:col-span-2">
          <PainelRiscoIA projeto={projeto} podeAnalisar={gestor} aoAtualizar={aoAtualizarRisco} />
        </div>
      </div>

      {/* Quadro Kanban das tarefas */}
      <section aria-labelledby="titulo-tarefas">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="titulo-tarefas" className="text-lg font-semibold">Tarefas</h2>
          {gestor && (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setSugestoesAbertas(true)} className={classeBotaoIA}>
                <Sparkles className="h-4 w-4" /> Sugerir tarefas com IA
              </button>
              <button type="button" onClick={() => setModal({ tipo: 'nova' })} className={classeBotaoPrimario}>
                <Plus className="h-4 w-4" /> Nova tarefa
              </button>
            </div>
          )}
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {STATUS_TAREFA.map((status) => {
            const daColuna = tarefas.filter((t) => t.status === status)
            return (
              <div key={status} className="rounded-xl bg-slate-100 p-3 dark:bg-slate-900/60">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                  <span className={`h-2 w-2 rounded-full ${COR_COLUNA[status]}`} aria-hidden />
                  {ROTULO_STATUS_TAREFA[status]}
                  <span className="ml-auto rounded-full bg-white px-2 text-xs text-slate-500 dark:bg-slate-800">{daColuna.length}</span>
                </h3>
                <div className="space-y-2">
                  {daColuna.length === 0 && <p className="py-4 text-center text-xs text-slate-400">Nenhuma tarefa</p>}
                  {daColuna.map((tarefa) => (
                    <CartaoTarefa
                      key={tarefa.id}
                      tarefa={tarefa}
                      podeMover={podeAtualizar(tarefa)}
                      aoMover={(direcao) => moverTarefa(tarefa, direcao)}
                      aoAbrir={
                        gestor
                          ? () => setModal({ tipo: 'editar', tarefa })
                          : podeAtualizar(tarefa)
                            ? () => setModal({ tipo: 'andamento', tarefa })
                            : undefined
                      }
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <Modal
        aberto={modal !== null}
        titulo={modal?.tipo === 'nova' ? 'Nova tarefa' : modal?.tipo === 'editar' ? 'Editar tarefa' : (modal?.tarefa.titulo ?? '')}
        aoFechar={fecharModal}
      >
        {modal?.tipo === 'andamento' ? (
          <FormularioAndamento tarefa={modal.tarefa} aoSalvar={aoSalvarTarefa} aoCancelar={fecharModal} />
        ) : modal ? (
          <FormularioTarefa
            key={modal.tipo === 'editar' ? modal.tarefa.id : 'nova'}
            projetoId={projeto.id}
            tarefa={modal.tipo === 'editar' ? modal.tarefa : undefined}
            equipe={equipe.dados ?? []}
            aoSalvar={aoSalvarTarefa}
            aoCancelar={fecharModal}
          />
        ) : null}
      </Modal>

      {gestor && (
        <ModalSugestoesIA
          projetoId={projeto.id}
          equipe={equipe.dados ?? []}
          aberto={sugestoesAbertas}
          aoFechar={fecharSugestoes}
          aoAdicionar={recarregar}
        />
      )}
    </>
  )
}

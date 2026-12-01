import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Clock, Sparkles } from 'lucide-react'
import { useApi } from '../hooks/useApi'
import { useAuth } from '../stores/authStore'
import { FormularioAndamento } from '../components/TarefaModais'
import { Badge, Carregando, EstadoVazio, MensagemErro, Modal, TituloPagina, classeCartao } from '../components/ui'
import type { Tarefa } from '../types'
import { COR_PRIORIDADE, COR_STATUS_TAREFA, ROTULO_PRIORIDADE, ROTULO_STATUS_TAREFA, dataCurta } from '../utils/formatadores'

type Filtro = 'abertas' | 'concluidas' | 'todas'

export default function MinhasTarefas() {
  const usuario = useAuth((estado) => estado.usuario)
  const { dados: tarefas, carregando, erro, recarregar } = useApi<Tarefa[]>('/tarefas?minhas=true')
  const [filtro, setFiltro] = useState<Filtro>('abertas')
  const [selecionada, setSelecionada] = useState<Tarefa | null>(null)
  const fechar = useCallback(() => setSelecionada(null), [])

  if (carregando && !tarefas) return <Carregando />
  if (erro || !tarefas) return <MensagemErro mensagem={erro ?? 'Erro ao carregar'} aoTentarDeNovo={recarregar} />

  const hoje = new Date().toLocaleDateString('en-CA')
  const vencida = (t: Tarefa) => t.status !== 'CONCLUIDA' && t.dataLimite !== null && t.dataLimite.slice(0, 10) < hoje
  const abertas = tarefas.filter((t) => t.status !== 'CONCLUIDA')
  const horasRestantes = abertas.reduce((soma, t) => soma + Math.max(t.horasEstimadas - t.horasTrabalhadas, 0), 0)

  const visiveis = tarefas.filter((t) =>
    filtro === 'abertas' ? t.status !== 'CONCLUIDA' : filtro === 'concluidas' ? t.status === 'CONCLUIDA' : true,
  )

  const resumo = [
    { rotulo: 'Tarefas abertas', valor: abertas.length },
    { rotulo: 'Com prazo vencido', valor: abertas.filter(vencida).length, alerta: true },
    { rotulo: 'Horas restantes (estimadas)', valor: Math.round(horasRestantes) },
  ]

  return (
    <>
      <TituloPagina
        titulo="Minhas tarefas"
        subtitulo={`Olá, ${usuario?.nome.split(' ')[0]}! Atualize o status e lance as horas trabalhadas.`}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {resumo.map((item) => (
          <div key={item.rotulo} className={classeCartao}>
            <p className="text-sm text-slate-500 dark:text-slate-400">{item.rotulo}</p>
            <p className={`mt-1 text-3xl font-bold tabular-nums ${item.alerta && item.valor > 0 ? 'text-rose-600 dark:text-rose-400' : ''}`}>
              {item.valor}
            </p>
          </div>
        ))}
      </div>

      <div className="mb-4 inline-flex rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900" role="tablist">
        {(['abertas', 'concluidas', 'todas'] as Filtro[]).map((opcao) => (
          <button
            key={opcao}
            type="button"
            role="tab"
            aria-selected={filtro === opcao}
            onClick={() => setFiltro(opcao)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize transition ${
              filtro === opcao ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {opcao === 'concluidas' ? 'Concluídas' : opcao}
          </button>
        ))}
      </div>

      {visiveis.length === 0 ? (
        <EstadoVazio titulo="Nenhuma tarefa aqui" descricao="Quando um gerente atribuir tarefas a você, elas aparecerão nesta lista." />
      ) : (
        <ul className="space-y-3">
          {visiveis.map((tarefa) => (
            <li key={tarefa.id}>
              <button
                type="button"
                onClick={() => setSelecionada(tarefa)}
                className={`${classeCartao} flex w-full flex-col gap-3 text-left transition hover:border-indigo-300 sm:flex-row sm:items-center sm:justify-between dark:hover:border-indigo-500/50`}
              >
                <div className="min-w-0 space-y-1">
                  <p className="font-medium">{tarefa.titulo}</p>
                  {tarefa.projeto && (
                    <Link
                      to={`/projetos/${tarefa.projeto.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="text-sm text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      {tarefa.projeto.nome}
                    </Link>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  {tarefa.geradaPorIA && (
                    <Badge classe="bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300">
                      <Sparkles className="h-3 w-3" aria-hidden /> IA
                    </Badge>
                  )}
                  <Badge classe={COR_PRIORIDADE[tarefa.prioridade]}>{ROTULO_PRIORIDADE[tarefa.prioridade]}</Badge>
                  <span className={`flex items-center gap-1 ${vencida(tarefa) ? 'font-semibold text-rose-600 dark:text-rose-400' : ''}`}>
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden /> {dataCurta(tarefa.dataLimite)}
                  </span>
                  <span className="flex items-center gap-1 tabular-nums">
                    <Clock className="h-3.5 w-3.5" aria-hidden /> {tarefa.horasTrabalhadas}/{tarefa.horasEstimadas} h
                  </span>
                  <Badge classe={COR_STATUS_TAREFA[tarefa.status]}>{ROTULO_STATUS_TAREFA[tarefa.status]}</Badge>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Modal aberto={selecionada !== null} titulo={selecionada?.titulo ?? ''} aoFechar={fechar}>
        {selecionada && (
          <FormularioAndamento
            tarefa={selecionada}
            aoCancelar={fechar}
            aoSalvar={() => {
              fechar()
              recarregar()
            }}
          />
        )}
      </Modal>
    </>
  )
}

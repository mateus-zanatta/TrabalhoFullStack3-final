import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Info, LoaderCircle, Sparkles } from 'lucide-react'
import { api, mensagemErro } from '../services/api'
import type { SugestaoTarefas, TarefaSugerida, Usuario } from '../types'
import { COR_PRIORIDADE, ROTULO_PRIORIDADE } from '../utils/formatadores'
import { Badge, Modal, SeloOrigemIA, classeBotaoIA, classeBotaoSecundario, classeInput } from './ui'

interface ItemSugerido extends TarefaSugerida {
  selecionada: boolean
  responsavelId: string
}

/**
 * "O usuário informa poucos dados e o sistema completa o restante" (aula Consulta com IA):
 * a partir do nome/descrição do projeto, a IA sugere as tarefas; o gerente revisa,
 * escolhe as que quer, define responsáveis e só então elas são gravadas.
 */
export function ModalSugestoesIA({
  projetoId,
  equipe,
  aberto,
  aoFechar,
  aoAdicionar,
}: {
  projetoId: number
  equipe: Usuario[]
  aberto: boolean
  aoFechar: () => void
  aoAdicionar: () => void
}) {
  const [carregando, setCarregando] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [resposta, setResposta] = useState<SugestaoTarefas | null>(null)
  const [itens, setItens] = useState<ItemSugerido[]>([])
  const fecharRef = useRef(aoFechar)
  useEffect(() => {
    fecharRef.current = aoFechar
  })

  // Consulta a IA uma única vez a cada abertura do modal
  useEffect(() => {
    if (!aberto) return
    let ativo = true
    setCarregando(true)
    setResposta(null)
    api<SugestaoTarefas>(`/projetos/${projetoId}/sugestoes-tarefas`, 'POST')
      .then((r) => {
        if (!ativo) return
        setResposta(r)
        setItens(r.tarefas.map((t) => ({ ...t, selecionada: true, responsavelId: '' })))
      })
      .catch((erro) => {
        if (!ativo) return
        toast.error(mensagemErro(erro))
        fecharRef.current()
      })
      .finally(() => ativo && setCarregando(false))
    return () => {
      ativo = false
    }
  }, [aberto, projetoId])

  const selecionadas = itens.filter((i) => i.selecionada)
  const horasSelecionadas = selecionadas.reduce((soma, i) => soma + i.horasEstimadas, 0)

  const atualizar = (indice: number, mudanca: Partial<ItemSugerido>) =>
    setItens((lista) => lista.map((item, i) => (i === indice ? { ...item, ...mudanca } : item)))

  async function adicionar() {
    setSalvando(true)
    try {
      const r = await api<{ quantidade: number }>('/tarefas/lote', 'POST', {
        projetoId,
        tarefas: selecionadas.map(({ selecionada: _s, ...t }) => t),
      })
      toast.success(`${r.quantidade} tarefa(s) adicionada(s) ao projeto`)
      aoAdicionar()
      aoFechar()
    } catch (erro) {
      toast.error(mensagemErro(erro))
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Modal aberto={aberto} titulo="Tarefas sugeridas pela IA" aoFechar={aoFechar} largura="max-w-3xl">
      {carregando || !resposta ? (
        <div className="flex flex-col items-center gap-3 py-12 text-sm text-slate-500">
          <LoaderCircle className="h-6 w-6 animate-spin text-violet-600" />
          A IA está planejando as tarefas do projeto...
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <SeloOrigemIA origem={resposta.origem} modelo={resposta.modelo} />
            <span className="text-xs text-slate-500">Revise, desmarque o que não quiser e defina os responsáveis.</span>
          </div>
          {resposta.aviso && (
            <p className="flex gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
              <Info className="h-4 w-4 shrink-0" /> {resposta.aviso}
            </p>
          )}

          {itens.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">Nenhuma tarefa nova a sugerir: o projeto já cobre as etapas principais.</p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {itens.map((item, indice) => (
                <li key={item.titulo} className={`flex gap-3 p-3 ${item.selecionada ? '' : 'opacity-50'}`}>
                  <input
                    type="checkbox"
                    checked={item.selecionada}
                    onChange={(e) => atualizar(indice, { selecionada: e.target.checked })}
                    className="mt-1 h-4 w-4 shrink-0 accent-violet-600"
                    aria-label={`Incluir a tarefa ${item.titulo}`}
                  />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{item.titulo}</span>
                      <Badge classe={COR_PRIORIDADE[item.prioridade]}>{ROTULO_PRIORIDADE[item.prioridade]}</Badge>
                      <span className="text-xs tabular-nums text-slate-500">{item.horasEstimadas} h</span>
                    </div>
                    {item.descricao && <p className="text-sm text-slate-500 dark:text-slate-400">{item.descricao}</p>}
                    <select
                      value={item.responsavelId}
                      onChange={(e) => atualizar(indice, { responsavelId: e.target.value })}
                      disabled={!item.selecionada}
                      className={`${classeInput} max-w-xs py-1.5 text-xs`}
                      aria-label={`Responsável pela tarefa ${item.titulo}`}
                    >
                      <option value="">Sem responsável</option>
                      {equipe.filter((u) => u.ativo).map((u) => (
                        <option key={u.id} value={u.id}>{u.nome}</option>
                      ))}
                    </select>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-col gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <span className="text-sm text-slate-500">
              {selecionadas.length} tarefa(s) · {horasSelecionadas} h estimadas
            </span>
            <div className="flex gap-2">
              <button type="button" onClick={aoFechar} className={classeBotaoSecundario}>Cancelar</button>
              <button type="button" onClick={adicionar} disabled={salvando || selecionadas.length === 0} className={classeBotaoIA}>
                <Sparkles className="h-4 w-4" />
                {salvando ? 'Adicionando...' : `Adicionar ${selecionadas.length} tarefa(s)`}
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}

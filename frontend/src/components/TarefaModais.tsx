import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Trash2 } from 'lucide-react'
import { api, mensagemErro } from '../services/api'
import type { Prioridade, StatusTarefa, Tarefa, Usuario } from '../types'
import { PRIORIDADES, ROTULO_PRIORIDADE, ROTULO_STATUS_TAREFA, STATUS_TAREFA, paraInputData } from '../utils/formatadores'
import {
  classeBotaoPrimario,
  classeBotaoSecundario,
  classeErroCampo,
  classeInput,
  classeLabel,
} from './ui'

interface CamposTarefa {
  titulo: string
  descricao: string
  responsavelId: string
  status: StatusTarefa
  prioridade: Prioridade
  horasEstimadas: string
  horasTrabalhadas: string
  dataLimite: string
}

/** Formulário completo da tarefa (gerente/admin): criar, editar e excluir. */
export function FormularioTarefa({
  projetoId,
  tarefa,
  equipe,
  aoSalvar,
  aoCancelar,
}: {
  projetoId: number
  tarefa?: Tarefa
  equipe: Usuario[]
  aoSalvar: () => void
  aoCancelar: () => void
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CamposTarefa>({
    defaultValues: {
      titulo: tarefa?.titulo ?? '',
      descricao: tarefa?.descricao ?? '',
      responsavelId: tarefa?.responsavelId ?? '',
      status: tarefa?.status ?? 'A_FAZER',
      prioridade: tarefa?.prioridade ?? 'MEDIA',
      horasEstimadas: String(tarefa?.horasEstimadas ?? 8),
      horasTrabalhadas: String(tarefa?.horasTrabalhadas ?? 0),
      dataLimite: paraInputData(tarefa?.dataLimite),
    },
  })

  async function salvar(campos: CamposTarefa) {
    const corpo = {
      ...campos,
      projetoId,
      horasEstimadas: Number(campos.horasEstimadas),
      horasTrabalhadas: Number(campos.horasTrabalhadas),
    }
    try {
      if (tarefa) await api(`/tarefas/${tarefa.id}`, 'PUT', corpo)
      else await api('/tarefas', 'POST', corpo)
      toast.success(tarefa ? 'Tarefa atualizada' : 'Tarefa criada')
      aoSalvar()
    } catch (erro) {
      toast.error(mensagemErro(erro))
    }
  }

  async function excluir() {
    if (!tarefa || !window.confirm(`Excluir a tarefa "${tarefa.titulo}"?`)) return
    try {
      await api(`/tarefas/${tarefa.id}`, 'DELETE')
      toast.success('Tarefa excluída')
      aoSalvar()
    } catch (erro) {
      toast.error(mensagemErro(erro))
    }
  }

  return (
    <form onSubmit={handleSubmit(salvar)} className="grid gap-4 sm:grid-cols-2" noValidate>
      <div className="sm:col-span-2">
        <label htmlFor="titulo" className={classeLabel}>Título</label>
        <input id="titulo" className={classeInput} {...register('titulo', { required: 'Informe o título', minLength: { value: 3, message: 'Mínimo de 3 caracteres' } })} />
        {errors.titulo && <p className={classeErroCampo}>{errors.titulo.message}</p>}
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="descricao" className={classeLabel}>Descrição</label>
        <textarea id="descricao" rows={2} className={classeInput} {...register('descricao')} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="responsavelId" className={classeLabel}>Responsável</label>
        <select id="responsavelId" className={classeInput} {...register('responsavelId')}>
          <option value="">Sem responsável</option>
          {equipe.filter((u) => u.ativo).map((u) => (
            <option key={u.id} value={u.id}>{u.nome}{u.cargo ? ` — ${u.cargo}` : ''}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="status" className={classeLabel}>Status</label>
        <select id="status" className={classeInput} {...register('status')}>
          {STATUS_TAREFA.map((s) => (
            <option key={s} value={s}>{ROTULO_STATUS_TAREFA[s]}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="prioridade" className={classeLabel}>Prioridade</label>
        <select id="prioridade" className={classeInput} {...register('prioridade')}>
          {PRIORIDADES.map((p) => (
            <option key={p} value={p}>{ROTULO_PRIORIDADE[p]}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="horasEstimadas" className={classeLabel}>Horas estimadas</label>
        <input id="horasEstimadas" type="number" min="0" step="0.5" className={classeInput} {...register('horasEstimadas')} />
      </div>
      <div>
        <label htmlFor="horasTrabalhadas" className={classeLabel}>Horas trabalhadas</label>
        <input id="horasTrabalhadas" type="number" min="0" step="0.5" className={classeInput} {...register('horasTrabalhadas')} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="dataLimite" className={classeLabel}>Data limite</label>
        <input id="dataLimite" type="date" className={classeInput} {...register('dataLimite')} />
      </div>
      <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:col-span-2 sm:flex-row sm:items-center dark:border-slate-800">
        {tarefa && (
          <button type="button" onClick={excluir} className="mr-auto inline-flex items-center gap-1 text-sm font-medium text-rose-600 hover:underline">
            <Trash2 className="h-4 w-4" /> Excluir
          </button>
        )}
        <button type="button" onClick={aoCancelar} className={classeBotaoSecundario}>Cancelar</button>
        <button type="submit" disabled={isSubmitting} className={classeBotaoPrimario}>
          {isSubmitting ? 'Salvando...' : 'Salvar'}
        </button>
      </div>
    </form>
  )
}

/** Formulário simplificado para o responsável atualizar o andamento (status e horas). */
export function FormularioAndamento({
  tarefa,
  aoSalvar,
  aoCancelar,
}: {
  tarefa: Tarefa
  aoSalvar: () => void
  aoCancelar: () => void
}) {
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<{ status: StatusTarefa; horasTrabalhadas: string }>({
    defaultValues: { status: tarefa.status, horasTrabalhadas: String(tarefa.horasTrabalhadas) },
  })

  async function salvar(campos: { status: StatusTarefa; horasTrabalhadas: string }) {
    try {
      await api(`/tarefas/${tarefa.id}/andamento`, 'PATCH', {
        status: campos.status,
        horasTrabalhadas: Number(campos.horasTrabalhadas),
      })
      toast.success('Andamento atualizado')
      aoSalvar()
    } catch (erro) {
      toast.error(mensagemErro(erro))
    }
  }

  return (
    <form onSubmit={handleSubmit(salvar)} className="space-y-4">
      {tarefa.descricao && <p className="text-sm text-slate-600 dark:text-slate-300">{tarefa.descricao}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="andamento-status" className={classeLabel}>Status</label>
          <select id="andamento-status" className={classeInput} {...register('status')}>
            {STATUS_TAREFA.map((s) => (
              <option key={s} value={s}>{ROTULO_STATUS_TAREFA[s]}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="andamento-horas" className={classeLabel}>
            Horas trabalhadas <span className="font-normal text-slate-400">(estimadas: {tarefa.horasEstimadas} h)</span>
          </label>
          <input id="andamento-horas" type="number" min="0" step="0.5" className={classeInput} {...register('horasTrabalhadas')} />
        </div>
      </div>
      <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
        <button type="button" onClick={aoCancelar} className={classeBotaoSecundario}>Cancelar</button>
        <button type="submit" disabled={isSubmitting} className={classeBotaoPrimario}>
          {isSubmitting ? 'Salvando...' : 'Salvar'}
        </button>
      </div>
    </form>
  )
}

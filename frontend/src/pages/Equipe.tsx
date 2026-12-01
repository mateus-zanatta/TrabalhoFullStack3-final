import { useCallback, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Pencil } from 'lucide-react'
import { api, mensagemErro } from '../services/api'
import { useApi } from '../hooks/useApi'
import { useAuth } from '../stores/authStore'
import {
  Avatar,
  Badge,
  Carregando,
  MensagemErro,
  Modal,
  TituloPagina,
  classeBotaoPrimario,
  classeBotaoSecundario,
  classeInput,
  classeLabel,
} from '../components/ui'
import type { Perfil, Usuario } from '../types'
import { ROTULO_PERFIL, moeda } from '../utils/formatadores'

const COR_PERFIL: Record<Perfil, string> = {
  ADMIN: 'bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300',
  GERENTE: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300',
  COLABORADOR: 'bg-slate-200 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300',
}

interface CamposUsuario {
  cargo: string
  perfil: Perfil
  valorHora: string
  ativo: boolean
}

function FormularioUsuario({ usuario, aoSalvar, aoCancelar }: { usuario: Usuario; aoSalvar: () => void; aoCancelar: () => void }) {
  const ehVoceMesmo = useAuth((estado) => estado.usuario?.id) === usuario.id
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<CamposUsuario>({
    defaultValues: {
      cargo: usuario.cargo ?? '',
      perfil: usuario.perfil,
      valorHora: String(Number(usuario.valorHora ?? 0)),
      ativo: usuario.ativo,
    },
  })

  async function salvar(campos: CamposUsuario) {
    try {
      await api(`/usuarios/${usuario.id}`, 'PUT', { ...campos, valorHora: Number(campos.valorHora) })
      toast.success('Usuário atualizado')
      aoSalvar()
    } catch (erro) {
      toast.error(mensagemErro(erro))
    }
  }

  return (
    <form onSubmit={handleSubmit(salvar)} className="space-y-4">
      <div className="flex items-center gap-3">
        <Avatar nome={usuario.nome} foto={usuario.foto} tamanho="lg" />
        <div>
          <p className="font-semibold">{usuario.nome}</p>
          <p className="text-sm text-slate-500">{usuario.email}</p>
        </div>
      </div>
      <div>
        <label htmlFor="cargo" className={classeLabel}>Cargo</label>
        <input id="cargo" className={classeInput} {...register('cargo')} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="perfil" className={classeLabel}>Perfil de acesso</label>
          <select id="perfil" disabled={ehVoceMesmo} className={classeInput} {...register('perfil')}>
            {(Object.keys(ROTULO_PERFIL) as Perfil[]).map((p) => (
              <option key={p} value={p}>{ROTULO_PERFIL[p]}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="valorHora" className={classeLabel}>Valor/hora (R$)</label>
          <input id="valorHora" type="number" min="0" step="0.01" className={classeInput} {...register('valorHora')} />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" disabled={ehVoceMesmo} className="h-4 w-4 accent-indigo-600" {...register('ativo')} />
        Usuário ativo (desmarque para bloquear o acesso)
      </label>
      {ehVoceMesmo && <p className="text-xs text-slate-500">Você não pode alterar o seu próprio perfil nem se desativar.</p>}
      <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
        <button type="button" onClick={aoCancelar} className={classeBotaoSecundario}>Cancelar</button>
        <button type="submit" disabled={isSubmitting} className={classeBotaoPrimario}>{isSubmitting ? 'Salvando...' : 'Salvar'}</button>
      </div>
    </form>
  )
}

export default function Equipe() {
  const admin = useAuth((estado) => estado.usuario?.perfil) === 'ADMIN'
  const { dados: equipe, carregando, erro, recarregar } = useApi<Usuario[]>('/usuarios')
  const [editando, setEditando] = useState<Usuario | null>(null)
  const fechar = useCallback(() => setEditando(null), [])

  if (carregando && !equipe) return <Carregando />
  if (erro || !equipe) return <MensagemErro mensagem={erro ?? 'Erro ao carregar'} aoTentarDeNovo={recarregar} />

  return (
    <>
      <TituloPagina
        titulo="Equipe"
        subtitulo={admin ? 'Perfis de acesso, cargos e valor/hora (usado no cálculo de custo dos projetos)' : 'Pessoas da empresa e seus custos por hora'}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {equipe.map((pessoa) => (
          <article
            key={pessoa.id}
            className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 ${pessoa.ativo ? '' : 'opacity-60'}`}
          >
            <div className="flex items-start gap-3">
              <Avatar nome={pessoa.nome} foto={pessoa.foto} tamanho="lg" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{pessoa.nome}</p>
                <p className="truncate text-sm text-slate-500 dark:text-slate-400">{pessoa.cargo ?? 'Cargo não informado'}</p>
                <p className="truncate text-xs text-slate-400">{pessoa.email}</p>
              </div>
              {admin && (
                <button type="button" onClick={() => setEditando(pessoa)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800" aria-label={`Editar ${pessoa.nome}`}>
                  <Pencil className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Badge classe={COR_PERFIL[pessoa.perfil]}>{ROTULO_PERFIL[pessoa.perfil]}</Badge>
              {!pessoa.ativo && <Badge classe="bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">Desativado</Badge>}
              {pessoa.valorHora !== undefined && <span className="tabular-nums">{moeda(pessoa.valorHora)}/h</span>}
              <span>· {pessoa._count?.tarefas ?? 0} tarefa(s)</span>
              {(pessoa._count?.projetosGerenciados ?? 0) > 0 && <span>· gerencia {pessoa._count?.projetosGerenciados}</span>}
            </div>
          </article>
        ))}
      </div>

      <Modal aberto={editando !== null} titulo="Editar usuário" aoFechar={fechar}>
        {editando && (
          <FormularioUsuario
            key={editando.id}
            usuario={editando}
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

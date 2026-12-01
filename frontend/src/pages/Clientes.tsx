import { useCallback, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { api, mensagemErro } from '../services/api'
import { useApi } from '../hooks/useApi'
import { ehGestor, useAuth } from '../stores/authStore'
import {
  Carregando,
  EstadoVazio,
  MensagemErro,
  Modal,
  TituloPagina,
  classeBotaoPrimario,
  classeBotaoSecundario,
  classeErroCampo,
  classeInput,
  classeLabel,
} from '../components/ui'
import type { Cliente } from '../types'
import { moeda } from '../utils/formatadores'

type CamposCliente = Omit<Cliente, 'id' | 'valorContratado' | '_count'>

function FormularioCliente({ cliente, aoSalvar, aoCancelar }: { cliente?: Cliente; aoSalvar: () => void; aoCancelar: () => void }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CamposCliente>({
    defaultValues: {
      nome: cliente?.nome ?? '',
      cnpj: cliente?.cnpj ?? '',
      email: cliente?.email ?? '',
      telefone: cliente?.telefone ?? '',
      segmento: cliente?.segmento ?? '',
      cidade: cliente?.cidade ?? '',
    },
  })

  async function salvar(campos: CamposCliente) {
    try {
      if (cliente) await api(`/clientes/${cliente.id}`, 'PUT', campos)
      else await api('/clientes', 'POST', campos)
      toast.success(cliente ? 'Cliente atualizado' : 'Cliente cadastrado')
      aoSalvar()
    } catch (erro) {
      toast.error(mensagemErro(erro))
    }
  }

  return (
    <form onSubmit={handleSubmit(salvar)} className="grid gap-4 sm:grid-cols-2" noValidate>
      <div className="sm:col-span-2">
        <label htmlFor="nome" className={classeLabel}>Nome / razão social</label>
        <input id="nome" className={classeInput} {...register('nome', { required: 'Informe o nome' })} />
        {errors.nome && <p className={classeErroCampo}>{errors.nome.message}</p>}
      </div>
      <div>
        <label htmlFor="cnpj" className={classeLabel}>CNPJ</label>
        <input
          id="cnpj"
          placeholder="00.000.000/0000-00"
          className={classeInput}
          {...register('cnpj', {
            pattern: { value: /^(\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})?$/, message: 'Use o formato 00.000.000/0000-00' },
          })}
        />
        {errors.cnpj && <p className={classeErroCampo}>{errors.cnpj.message}</p>}
      </div>
      <div>
        <label htmlFor="segmento" className={classeLabel}>Segmento</label>
        <input id="segmento" placeholder="Ex.: Saúde, Varejo" className={classeInput} {...register('segmento')} />
      </div>
      <div>
        <label htmlFor="email" className={classeLabel}>E-mail</label>
        <input id="email" type="email" className={classeInput} {...register('email')} />
      </div>
      <div>
        <label htmlFor="telefone" className={classeLabel}>Telefone</label>
        <input id="telefone" className={classeInput} {...register('telefone')} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="cidade" className={classeLabel}>Cidade</label>
        <input id="cidade" className={classeInput} {...register('cidade')} />
      </div>
      <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 sm:col-span-2 dark:border-slate-800">
        <button type="button" onClick={aoCancelar} className={classeBotaoSecundario}>Cancelar</button>
        <button type="submit" disabled={isSubmitting} className={classeBotaoPrimario}>{isSubmitting ? 'Salvando...' : 'Salvar'}</button>
      </div>
    </form>
  )
}

export default function Clientes() {
  const gestor = ehGestor(useAuth((estado) => estado.usuario))
  const { dados: clientes, carregando, erro, recarregar } = useApi<Cliente[]>('/clientes')
  const [busca, setBusca] = useState('')
  const [edicao, setEdicao] = useState<{ cliente?: Cliente } | null>(null)
  const fechar = useCallback(() => setEdicao(null), [])

  async function excluir(cliente: Cliente) {
    if (!window.confirm(`Excluir o cliente "${cliente.nome}"?`)) return
    try {
      await api(`/clientes/${cliente.id}`, 'DELETE')
      toast.success('Cliente excluído')
      recarregar()
    } catch (e) {
      toast.error(mensagemErro(e))
    }
  }

  if (carregando && !clientes) return <Carregando />
  if (erro || !clientes) return <MensagemErro mensagem={erro ?? 'Erro ao carregar'} aoTentarDeNovo={recarregar} />

  const termo = busca.trim().toLowerCase()
  const filtrados = clientes.filter((c) =>
    [c.nome, c.segmento, c.cidade].some((campo) => campo?.toLowerCase().includes(termo)),
  )

  return (
    <>
      <TituloPagina
        titulo="Clientes"
        subtitulo="Empresas atendidas e valor contratado em projetos"
        acoes={
          gestor && (
            <button type="button" onClick={() => setEdicao({})} className={classeBotaoPrimario}>
              <Plus className="h-4 w-4" /> Novo cliente
            </button>
          )
        }
      />

      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar cliente" className={`${classeInput} pl-9`} aria-label="Buscar cliente" />
      </div>

      {filtrados.length === 0 ? (
        <EstadoVazio titulo="Nenhum cliente encontrado" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-semibold">Cliente</th>
                <th className="px-4 py-3 font-semibold">Segmento</th>
                <th className="px-4 py-3 font-semibold">Contato</th>
                <th className="px-4 py-3 text-right font-semibold">Projetos</th>
                <th className="px-4 py-3 text-right font-semibold">Valor contratado</th>
                {gestor && <th className="px-4 py-3"><span className="sr-only">Ações</span></th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtrados.map((cliente) => (
                <tr key={cliente.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <p className="font-medium">{cliente.nome}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{[cliente.cnpj, cliente.cidade].filter(Boolean).join(' · ')}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{cliente.segmento ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    <p>{cliente.email ?? '—'}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{cliente.telefone}</p>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{cliente._count?.projetos ?? 0}</td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">{moeda(cliente.valorContratado ?? 0)}</td>
                  {gestor && (
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button type="button" onClick={() => setEdicao({ cliente })} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800" aria-label={`Editar ${cliente.nome}`}>
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => excluir(cliente)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10" aria-label={`Excluir ${cliente.nome}`}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal aberto={edicao !== null} titulo={edicao?.cliente ? 'Editar cliente' : 'Novo cliente'} aoFechar={fechar}>
        {edicao && (
          <FormularioCliente
            key={edicao.cliente?.id ?? 'novo'}
            cliente={edicao.cliente}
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

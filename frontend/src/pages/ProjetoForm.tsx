import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ArrowLeft, Sparkles } from 'lucide-react'
import { api, mensagemErro } from '../services/api'
import { useApi } from '../hooks/useApi'
import { useAuth } from '../stores/authStore'
import {
  Carregando,
  MensagemErro,
  TituloPagina,
  classeBotaoPrimario,
  classeBotaoSecundario,
  classeCartao,
  classeErroCampo,
  classeInput,
  classeLabel,
} from '../components/ui'
import type { Cliente, Metodologia, Prioridade, Projeto, StatusProjeto, Usuario } from '../types'
import {
  METODOLOGIAS,
  PRIORIDADES,
  ROTULO_METODOLOGIA,
  ROTULO_PRIORIDADE,
  ROTULO_STATUS_PROJETO,
  STATUS_PROJETO,
  paraInputData,
} from '../utils/formatadores'

interface Campos {
  nome: string
  descricao: string
  tecnologias: string
  metodologia: Metodologia
  status: StatusProjeto
  prioridade: Prioridade
  orcamento: string
  dataInicio: string
  dataPrevistaFim: string
  clienteId: string
  gerenteId: string
}

export default function ProjetoForm() {
  const { id } = useParams()
  const editando = Boolean(id)
  const navigate = useNavigate()
  const usuario = useAuth((estado) => estado.usuario)

  const clientes = useApi<Cliente[]>('/clientes')
  const equipe = useApi<Usuario[]>('/usuarios')
  const projeto = useApi<Projeto>(editando ? `/projetos/${id}` : null)

  const {
    register,
    handleSubmit,
    reset,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<Campos>({
    defaultValues: {
      metodologia: 'SCRUM',
      status: 'PLANEJAMENTO',
      prioridade: 'MEDIA',
      gerenteId: usuario?.id ?? '',
    },
  })

  // Ao editar, preenche o formulário com os dados do projeto
  useEffect(() => {
    const p = projeto.dados
    if (!p) return
    reset({
      nome: p.nome,
      descricao: p.descricao,
      tecnologias: p.tecnologias ?? '',
      metodologia: p.metodologia,
      status: p.status,
      prioridade: p.prioridade,
      orcamento: String(Number(p.orcamento)),
      dataInicio: paraInputData(p.dataInicio),
      dataPrevistaFim: paraInputData(p.dataPrevistaFim),
      clienteId: String(p.clienteId),
      gerenteId: p.gerenteId,
    })
  }, [projeto.dados, reset])

  const gerentes = (equipe.dados ?? []).filter((u) => u.ativo && u.perfil !== 'COLABORADOR')

  async function salvar(campos: Campos) {
    const corpo = { ...campos, orcamento: Number(campos.orcamento), clienteId: Number(campos.clienteId) }
    try {
      const salvo = editando
        ? await api<Projeto>(`/projetos/${id}`, 'PUT', corpo)
        : await api<Projeto>('/projetos', 'POST', corpo)
      toast.success(editando ? 'Projeto atualizado' : 'Projeto cadastrado! Que tal pedir à IA uma sugestão de tarefas?')
      navigate(`/projetos/${salvo.id}`)
    } catch (erro) {
      toast.error(mensagemErro(erro))
    }
  }

  if (clientes.carregando || equipe.carregando || (editando && projeto.carregando)) return <Carregando />
  const erroCarga = clientes.erro ?? equipe.erro ?? projeto.erro
  if (erroCarga) return <MensagemErro mensagem={erroCarga} />

  return (
    <>
      <Link to={editando ? `/projetos/${id}` : '/projetos'} className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">
        <ArrowLeft className="h-4 w-4" /> Voltar
      </Link>
      <TituloPagina
        titulo={editando ? 'Editar projeto' : 'Novo projeto'}
        subtitulo={editando ? projeto.dados?.nome : 'Depois de salvar, você poderá pedir à IA uma sugestão de tarefas.'}
      />

      {!clientes.dados?.length && (
        <div className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
          Nenhum cliente cadastrado. <Link to="/clientes" className="font-semibold underline">Cadastre um cliente</Link> antes de criar o projeto.
        </div>
      )}

      <form onSubmit={handleSubmit(salvar)} className={`${classeCartao} grid gap-5 md:grid-cols-2`} noValidate>
        <div className="md:col-span-2">
          <label htmlFor="nome" className={classeLabel}>Nome do projeto</label>
          <input id="nome" className={classeInput} {...register('nome', { required: 'Informe o nome', minLength: { value: 3, message: 'Mínimo de 3 caracteres' } })} />
          {errors.nome && <p className={classeErroCampo}>{errors.nome.message}</p>}
        </div>

        <div>
          <label htmlFor="clienteId" className={classeLabel}>Cliente</label>
          <select id="clienteId" className={classeInput} {...register('clienteId', { required: 'Selecione o cliente' })}>
            <option value="">Selecione...</option>
            {clientes.dados?.map((c) => (
              <option key={c.id} value={c.id}>{c.nome}</option>
            ))}
          </select>
          {errors.clienteId && <p className={classeErroCampo}>{errors.clienteId.message}</p>}
        </div>

        <div>
          <label htmlFor="gerenteId" className={classeLabel}>Gerente do projeto</label>
          <select id="gerenteId" className={classeInput} {...register('gerenteId', { required: 'Selecione o gerente' })}>
            <option value="">Selecione...</option>
            {gerentes.map((g) => (
              <option key={g.id} value={g.id}>{g.nome}</option>
            ))}
          </select>
          {errors.gerenteId && <p className={classeErroCampo}>{errors.gerenteId.message}</p>}
        </div>

        <div className="md:col-span-2">
          <label htmlFor="descricao" className={classeLabel}>Descrição e escopo</label>
          <textarea
            id="descricao"
            rows={4}
            placeholder="Descreva o objetivo e o escopo: a IA usa este texto para sugerir tarefas e avaliar riscos."
            className={classeInput}
            {...register('descricao', { required: 'Descreva o projeto', minLength: { value: 10, message: 'Mínimo de 10 caracteres' } })}
          />
          {errors.descricao && <p className={classeErroCampo}>{errors.descricao.message}</p>}
        </div>

        <div className="md:col-span-2">
          <label htmlFor="tecnologias" className={classeLabel}>Tecnologias (separadas por vírgula)</label>
          <input id="tecnologias" placeholder="Ex.: React, Node.js, PostgreSQL" className={classeInput} {...register('tecnologias')} />
        </div>

        <div>
          <label htmlFor="metodologia" className={classeLabel}>Metodologia</label>
          <select id="metodologia" className={classeInput} {...register('metodologia')}>
            {METODOLOGIAS.map((m) => (
              <option key={m} value={m}>{ROTULO_METODOLOGIA[m]}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="status" className={classeLabel}>Status</label>
            <select id="status" className={classeInput} {...register('status')}>
              {STATUS_PROJETO.map((s) => (
                <option key={s} value={s}>{ROTULO_STATUS_PROJETO[s]}</option>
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
        </div>

        <div>
          <label htmlFor="orcamento" className={classeLabel}>Orçamento (R$)</label>
          <input
            id="orcamento"
            type="number"
            min="0"
            step="0.01"
            className={classeInput}
            {...register('orcamento', { required: 'Informe o orçamento', validate: (v) => Number(v) > 0 || 'O orçamento deve ser maior que zero' })}
          />
          {errors.orcamento && <p className={classeErroCampo}>{errors.orcamento.message}</p>}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="dataInicio" className={classeLabel}>Início</label>
            <input id="dataInicio" type="date" className={classeInput} {...register('dataInicio', { required: 'Informe o início' })} />
            {errors.dataInicio && <p className={classeErroCampo}>{errors.dataInicio.message}</p>}
          </div>
          <div>
            <label htmlFor="dataPrevistaFim" className={classeLabel}>Término previsto</label>
            <input
              id="dataPrevistaFim"
              type="date"
              className={classeInput}
              {...register('dataPrevistaFim', {
                required: 'Informe o término',
                validate: (fim) => fim >= getValues('dataInicio') || 'Deve ser igual ou posterior ao início',
              })}
            />
            {errors.dataPrevistaFim && <p className={classeErroCampo}>{errors.dataPrevistaFim.message}</p>}
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end md:col-span-2 dark:border-slate-800">
          <Link to={editando ? `/projetos/${id}` : '/projetos'} className={classeBotaoSecundario}>Cancelar</Link>
          <button type="submit" disabled={isSubmitting} className={classeBotaoPrimario}>
            {!editando && <Sparkles className="h-4 w-4" />}
            {isSubmitting ? 'Salvando...' : editando ? 'Salvar alterações' : 'Cadastrar projeto'}
          </button>
        </div>
      </form>
    </>
  )
}

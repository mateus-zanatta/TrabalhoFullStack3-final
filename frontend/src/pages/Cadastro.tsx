import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Check, X } from 'lucide-react'
import { api, mensagemErro } from '../services/api'
import { classeBotaoPrimario, classeErroCampo, classeInput, classeLabel } from '../components/ui'
import { PainelMarca } from './Login'

interface Campos {
  nome: string
  email: string
  cargo: string
  senha: string
  confirmacao: string
}

// As mesmas regras validadas pelo Zod no back-end
const REGRAS_SENHA = [
  { texto: 'Mínimo de 8 caracteres', teste: (s: string) => s.length >= 8 },
  { texto: 'Letra minúscula', teste: (s: string) => /[a-z]/.test(s) },
  { texto: 'Letra maiúscula', teste: (s: string) => /[A-Z]/.test(s) },
  { texto: 'Número', teste: (s: string) => /[0-9]/.test(s) },
  { texto: 'Símbolo (ex.: @ # !)', teste: (s: string) => /[^A-Za-z0-9]/.test(s) },
]

export default function Cadastro() {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<Campos>({ defaultValues: { nome: '', email: '', cargo: '', senha: '', confirmacao: '' } })
  const navigate = useNavigate()
  const senha = watch('senha')

  async function cadastrar({ confirmacao: _confirmacao, ...dados }: Campos) {
    try {
      await api('/usuarios', 'POST', dados)
      toast.success('Cadastro realizado! Agora é só entrar.')
      navigate('/login')
    } catch (erro) {
      toast.error(mensagemErro(erro))
    }
  }

  return (
    <div className="flex min-h-screen">
      <PainelMarca />
      <div className="flex flex-1 items-center justify-center p-6">
        <form onSubmit={handleSubmit(cadastrar)} className="w-full max-w-sm space-y-4" noValidate>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Criar conta</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Novas contas entram como Colaborador; o administrador pode alterar o perfil.
            </p>
          </div>
          <div>
            <label htmlFor="nome" className={classeLabel}>Nome completo</label>
            <input id="nome" className={classeInput} {...register('nome', { required: 'Informe o nome', minLength: { value: 3, message: 'Mínimo de 3 caracteres' } })} />
            {errors.nome && <p className={classeErroCampo}>{errors.nome.message}</p>}
          </div>
          <div>
            <label htmlFor="email" className={classeLabel}>E-mail</label>
            <input id="email" type="email" autoComplete="email" className={classeInput} {...register('email', { required: 'Informe o e-mail' })} />
            {errors.email && <p className={classeErroCampo}>{errors.email.message}</p>}
          </div>
          <div>
            <label htmlFor="cargo" className={classeLabel}>Cargo (opcional)</label>
            <input id="cargo" placeholder="Ex.: Desenvolvedor Back-end" className={classeInput} {...register('cargo')} />
          </div>
          <div>
            <label htmlFor="senha" className={classeLabel}>Senha</label>
            <input
              id="senha"
              type="password"
              autoComplete="new-password"
              className={classeInput}
              {...register('senha', { validate: (s) => REGRAS_SENHA.every((r) => r.teste(s)) || 'A senha não atende às regras abaixo' })}
            />
            <ul className="mt-2 grid grid-cols-2 gap-1 text-xs">
              {REGRAS_SENHA.map((regra) => {
                const ok = regra.teste(senha)
                return (
                  <li key={regra.texto} className={`flex items-center gap-1 ${ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>
                    {ok ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />} {regra.texto}
                  </li>
                )
              })}
            </ul>
            {errors.senha && <p className={classeErroCampo}>{errors.senha.message}</p>}
          </div>
          <div>
            <label htmlFor="confirmacao" className={classeLabel}>Confirme a senha</label>
            <input
              id="confirmacao"
              type="password"
              autoComplete="new-password"
              className={classeInput}
              {...register('confirmacao', { validate: (c) => c === senha || 'As senhas não conferem' })}
            />
            {errors.confirmacao && <p className={classeErroCampo}>{errors.confirmacao.message}</p>}
          </div>
          <button type="submit" disabled={isSubmitting} className={`${classeBotaoPrimario} w-full`}>
            {isSubmitting ? 'Cadastrando...' : 'Cadastrar'}
          </button>
          <p className="text-center text-sm text-slate-500 dark:text-slate-400">
            Já tem conta?{' '}
            <Link to="/login" className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
              Entrar
            </Link>
          </p>
        </form>
      </div>
    </div>
  )
}

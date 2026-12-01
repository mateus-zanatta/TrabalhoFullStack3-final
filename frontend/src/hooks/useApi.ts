import { useCallback, useEffect, useState } from 'react'
import { api, mensagemErro } from '../services/api'

/** Busca dados da API (GET) e controla os estados de carregamento e erro. */
export function useApi<T>(caminho: string | null) {
  const [dados, setDados] = useState<T | null>(null)
  const [carregando, setCarregando] = useState(Boolean(caminho))
  const [erro, setErro] = useState<string | null>(null)
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    if (!caminho) return
    let ativo = true // evita atualizar o estado de um componente que já saiu da tela
    setCarregando(true)
    api<T>(caminho)
      .then((resposta) => {
        if (!ativo) return
        setDados(resposta)
        setErro(null)
      })
      .catch((e) => ativo && setErro(mensagemErro(e)))
      .finally(() => ativo && setCarregando(false))
    return () => {
      ativo = false
    }
  }, [caminho, versao])

  const recarregar = useCallback(() => setVersao((v) => v + 1), [])

  return { dados, setDados, carregando, erro, recarregar }
}

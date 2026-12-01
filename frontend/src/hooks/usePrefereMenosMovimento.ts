import { useEffect, useState } from 'react'

const CONSULTA = '(prefers-reduced-motion: reduce)'

/**
 * Acessibilidade: respeita a configuração "reduzir movimento" do sistema operacional.
 * Quando ativada, os gráficos aparecem prontos, sem animação.
 */
export function usePrefereMenosMovimento(): boolean {
  const [reduzir, setReduzir] = useState(() => window.matchMedia?.(CONSULTA).matches ?? false)

  useEffect(() => {
    const midia = window.matchMedia?.(CONSULTA)
    if (!midia) return
    const aoMudar = (e: MediaQueryListEvent) => setReduzir(e.matches)
    midia.addEventListener('change', aoMudar)
    return () => midia.removeEventListener('change', aoMudar)
  }, [])

  return reduzir
}

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

type Tema = 'claro' | 'escuro'

interface ValorTema {
  tema: Tema
  alternarTema: () => void
}

// Context API (aula de Contextos): o tema é um estado global simples, lido por
// vários componentes (layout, gráficos, botão do Google) sem passar props.
const ThemeContext = createContext<ValorTema | null>(null)

function temaInicial(): Tema {
  try {
    const salvo = localStorage.getItem('projetati-tema')
    if (salvo === 'claro' || salvo === 'escuro') return salvo
  } catch {
    // navegador sem acesso ao localStorage (ex.: janela anônima restrita)
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [tema, setTema] = useState<Tema>(temaInicial)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', tema === 'escuro')
    try {
      localStorage.setItem('projetati-tema', tema)
    } catch {
      // ignora: o tema só não fica salvo
    }
  }, [tema])

  const valor = useMemo(
    () => ({ tema, alternarTema: () => setTema((atual) => (atual === 'claro' ? 'escuro' : 'claro')) }),
    [tema],
  )

  return <ThemeContext.Provider value={valor}>{children}</ThemeContext.Provider>
}

// Hook customizado (boa prática da aula): useTema() em vez de useContext(ThemeContext)
// eslint-disable-next-line react-refresh/only-export-components
export function useTema() {
  const contexto = useContext(ThemeContext)
  if (!contexto) throw new Error('useTema deve ser usado dentro do <ThemeProvider>')
  return contexto
}

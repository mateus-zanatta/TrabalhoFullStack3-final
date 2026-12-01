import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Toaster } from 'sonner'
import App from './App'
import { ThemeProvider, useTema } from './contexts/ThemeContext'
import { ProvedorGoogle } from './components/BotaoGoogle'
import './index.css'

function Notificacoes() {
  const { tema } = useTema()
  return <Toaster richColors position="top-right" theme={tema === 'escuro' ? 'dark' : 'light'} />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <ProvedorGoogle>
        <App />
        <Notificacoes />
      </ProvedorGoogle>
    </ThemeProvider>
  </StrictMode>,
)

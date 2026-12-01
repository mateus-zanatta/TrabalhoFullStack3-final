import 'dotenv/config' // carrega o .env antes de qualquer outro módulo
import { app } from './app.js'

const PORT = Number(process.env.PORT) || 3000

app.listen(PORT, () => {
  console.log(`API ProjetaTI rodando na porta ${PORT}`)
})

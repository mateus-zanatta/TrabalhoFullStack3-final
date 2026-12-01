import { useTema } from '../contexts/ThemeContext'

/**
 * Paleta dos gráficos (padrão "dataviz" validado):
 * - categórica: 8 cores em ordem fixa (a ordem é o que garante a separação para daltônicos);
 * - ordinal: um único tom de azul, do claro ao escuro, para etapas em sequência;
 * - status: bom/alerta/sério/crítico, sempre acompanhados de ícone e texto.
 * Validada com o script validate_palette.js contra as superfícies reais do app
 * (branco no tema claro e slate-900 #0f172a no escuro).
 */
export interface PaletaGrafico {
  superficie: string
  textoPrimario: string
  textoSecundario: string
  grade: string
  eixo: string
  serie: string[]
  textoSobreSerie: string[]
  ordinal: string[]
  textoSobreOrdinal: string[]
  status: { bom: string; alerta: string; serio: string; critico: string; neutro: string }
}

const STATUS = { bom: '#0aac23', alerta: '#fbb315', serio: '#f18a59', critico: '#dc3c3d' }

export const PALETAS: Record<'claro' | 'escuro', PaletaGrafico> = {
  claro: {
    superficie: '#ffffff',
    textoPrimario: '#0f172a',
    textoSecundario: '#64748b',
    grade: '#e2e8f0',
    eixo: '#cbd5e1',
    serie: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'],
    textoSobreSerie: ['#ffffff', '#ffffff', '#ffffff', '#0b0b0b', '#ffffff', '#ffffff', '#ffffff', '#ffffff'],
    ordinal: ['#84b9f3', '#338ced', '#1b64be', '#0e3d7e'],
    textoSobreOrdinal: ['#0b0b0b', '#ffffff', '#ffffff', '#ffffff'],
    status: { ...STATUS, neutro: '#94a3b8' },
  },
  escuro: {
    superficie: '#0f172a',
    textoPrimario: '#f1f5f9',
    textoSecundario: '#94a3b8',
    grade: '#1e293b',
    eixo: '#334155',
    serie: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'],
    textoSobreSerie: ['#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff'],
    // no escuro a ordem inverte: a etapa mais "próxima" da superfície é a mais escura
    ordinal: ['#1757ac', '#257de0', '#6aabf1', '#b6d5f8'],
    textoSobreOrdinal: ['#ffffff', '#ffffff', '#0b0b0b', '#0b0b0b'],
    status: { ...STATUS, neutro: '#475569' },
  },
}

/** Texto sobre cores de status: branco, exceto quase-preto sobre "alerta" (amarelo). */
export const textoSobreStatus = (cor: string) => (cor === STATUS.alerta ? '#0b0b0b' : '#ffffff')

/** Paleta do tema atual (lida do ThemeContext). */
export function usePaleta(): PaletaGrafico {
  const { tema } = useTema()
  return PALETAS[tema]
}

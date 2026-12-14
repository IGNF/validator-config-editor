// Options par défaut d'un modèle (`defaultOptions`) : seuils écrits comme en ligne de commande
// (« [[a, b, c], [a, b, c]] »), lus et réécrits sans en changer le sens. Ici, aucune dépendance à l'interface.
import { setOrRemove } from './operations'

export interface ThresholdOption {
  key: 'complexity-tolerance' | 'min-size-tolerance'
  title: string
  /** Libellé de chaque valeur d'un niveau (avertissement, puis erreur). */
  columns: string[]
  /** Valeurs proposées à l'activation (celles du standard PPR). */
  defaults: [string[], string[]]
}

export const THRESHOLD_OPTIONS: ThresholdOption[] = [
  {
    key: 'complexity-tolerance',
    title: 'Seuils de complexité',
    columns: ['Sommets', 'Parties', 'Anneaux', 'Densité', 'Sommets de contrôle de la densité'],
    defaults: [['50000', '500', '500', '0.1', '50000'], ['200000', '1000', '1000', '1', '50000']],
  },
  {
    key: 'min-size-tolerance',
    title: 'Taille minimale des géométries',
    columns: ['Périmètre (m)', 'Longueur (m)', 'Aire (m²)'],
    defaults: [['-1', '-1', '-1'], ['1', '1', '25']],
  },
]

/** Plugins connus du validator ; d'autres noms restent acceptés. */
/** Encodages proposés ; d'autres noms de jeu de caractères restent acceptés. */
export const KNOWN_ENCODINGS = ['UTF-8', 'LATIN1']

export const KNOWN_PLUGINS = ['CNIG', 'DGPR', 'PCRS']

const SHAPE = /^\[\s*\[([^[\]]*)\]\s*,\s*\[([^[\]]*)\]\s*\]$/

/** Deux niveaux de `width` valeurs, ou `undefined` si le texte n'a pas cette forme. */
export function parseThresholds(text: string | undefined, width: number): [string[], string[]] | undefined {
  const m = SHAPE.exec(text ?? '')
  if (!m) return undefined
  const levels = [m[1]!, m[2]!].map((g) => g.split(',').map((v) => v.trim()))
  return levels.every((l) => l.length === width) ? (levels as [string[], string[]]) : undefined
}

export const formatThresholds = (levels: [string[], string[]]): string => `[[${levels[0].join(', ')}], [${levels[1].join(', ')}]]`

/** Plugins d'une valeur `CNIG,DGPR`. */
export const parsePlugins = (text: string | undefined): string[] => (text ?? '').split(',').map((p) => p.trim()).filter((p) => p !== '')

/**
 * Écrit (ou retire, si la valeur est vide) une option par défaut. Les autres options sont gardées ;
 * `defaultOptions` disparaît quand il ne reste rien.
 */
export function setDefaultOption<T extends { defaultOptions?: Record<string, string> }>(doc: T, key: string, value: string | undefined): T {
  const next = setOrRemove(doc, `/defaultOptions/${key}`, value)
  return next.defaultOptions && Object.keys(next.defaultOptions).length === 0 ? setOrRemove(next, '/defaultOptions', undefined) : next
}

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { validateDocument, validateTable, type SchemaValidator } from '@core/schemas/generated/validate.js'

const fixtures = join(import.meta.dirname, '../../fixtures/config')

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : [path]
  })
}

// Associe chaque fichier JSON de configuration au validateur de son schéma.
function validatorFor(path: string): SchemaValidator | undefined {
  if (path.endsWith('/files.json')) return validateDocument
  if (/\/types\/[^/]+\.json$/.test(path)) return validateTable
  return undefined
}

function nonConformant(root: string): string[] {
  const failures: string[] = []
  for (const path of walk(root)) {
    const validate = validatorFor(path)
    if (!validate) continue
    if (!validate(JSON.parse(readFileSync(path, 'utf8')))) {
      failures.push(`${relative(root, path)} ${JSON.stringify(validate.errors?.slice(0, 3))}`)
    }
  }
  return failures
}

const id = '7833f9f88c20ca7b5a63cc0ad198a9a2'
const column = { id, name: 'TYPEZONE', type: 'String', constraints: { required: true } }
const table = { id, name: 'ZONE_URBA', columns: [column] }
const file = { id, name: 'ZONE_URBA', type: 'table', path: 'x', mandatory: 'ERROR' }
const document = { id, name: 'cnig_PLU_2017', files: [file], codes: [{ id, name: 'Liste', data: './codes/Liste.csv' }] }

describe('JSON Schema', () => {
  it('acceptent tous les fichiers des fixtures réelles', () => {
    expect(nonConformant(fixtures)).toEqual([])
  })

  it.skipIf(!process.env.VCE_CONFIG_DIR)('acceptent toute la configuration de VCE_CONFIG_DIR', () => {
    expect(nonConformant(process.env.VCE_CONFIG_DIR!)).toEqual([])
  })

  it('acceptent les cas minimaux valides', () => {
    expect(validateDocument(document)).toBe(true)
    expect(validateTable(table)).toBe(true)
  })

  it('acceptent maxLength = -1 (pas de limite pour le validator)', () => {
    expect(validateTable({ ...table, columns: [{ ...column, constraints: { maxLength: -1 } }] })).toBe(true)
  })

  it('acceptent l\'absence d\'id et des valeurs enum numériques (configurations ppr, naviforest)', () => {
    const { id: _id, ...noId } = column
    expect(validateTable({ name: 'T', columns: [{ ...noId, constraints: { enum: [0, 1, -1] } }] })).toBe(true)
    expect(validateDocument({ name: 'D', files: [{ name: 'F', type: 'pdf', path: 'x' }], codes: [{ name: 'L', data: './codes/L.csv' }] })).toBe(true)
  })

  it('acceptent enumSeparator (validator >= 4.7.2, ex. DESTOUI « 10-20 »)', () => {
    expect(validateTable({ ...table, columns: [{ ...column, constraints: { enum: ['10', '20'], enumSeparator: '-' } }] })).toBe(true)
  })

  it.each([
    [{ 'min-size-tolerance': '[[-1, -1, -1], [1, 1, 25]]' }],
    [{ 'min-size-tolerance': '[[-1, 5, 100], [-1, 1, 25.5]]' }],
    [{ 'complexity-tolerance': '[[-1, 500, 500, 0.1, 50000], [200000, 1000, 1000, 10, 50000]]' }],
    [{ 'complexity-tolerance': '[[50000, 500, 500, 0.1, 50000], [200000, 1000, 1000, 1, 50000]]', 'min-size-tolerance': '[[-1, -1, -1], [1, 1, 25]]' }],
    // option inconnue : ignorée par le validator
    [{ 'future-option': 'x' }],
    [{}],
  ])('acceptent defaultOptions (validator >= 4.7.5) : %j', (defaultOptions) => {
    expect(validateDocument({ ...document, defaultOptions })).toBe(true)
  })

  it('acceptent les propriétés inconnues (principe II)', () => {
    expect(validateDocument({ ...document, extension: 1 })).toBe(true)
    expect(validateTable({ ...table, columns: [{ ...column, extension: true }] })).toBe(true)
  })

  it.each([
    ['type de colonne inconnu', validateTable, { ...table, columns: [{ ...column, type: 'Texte' }] }, '/columns/0/type'],
    ['type URL du schéma historique', validateTable, { ...table, columns: [{ ...column, type: 'URL' }] }, '/columns/0/type'],
    ['columns absent', validateTable, { id, name: 'T' }, ''],
    ['enum objet', validateTable, { ...table, columns: [{ ...column, constraints: { enum: [{}] } }] }, '/columns/0/constraints/enum/0'],
    ['enumSeparator vide', validateTable, { ...table, columns: [{ ...column, constraints: { enum: ['A'], enumSeparator: '' } }] }, '/columns/0/constraints/enumSeparator'],
    ['enumSeparator non textuel', validateTable, { ...table, columns: [{ ...column, constraints: { enum: ['A'], enumSeparator: 1 } }] }, '/columns/0/constraints/enumSeparator'],
    ['maxLength inférieur à -1', validateTable, { ...table, columns: [{ ...column, constraints: { maxLength: -2 } }] }, '/columns/0/constraints/maxLength'],
    ['mandatory inconnu', validateDocument, { ...document, files: [{ ...file, mandatory: 'YES' }] }, '/files/0/mandatory'],
    ['type de fichier inconnu', validateDocument, { ...document, files: [{ ...file, type: 'zip' }] }, '/files/0/type'],
    ['id mal formé', validateDocument, { ...document, id: 'abc' }, '/id'],
    ['code sans data', validateDocument, { ...document, codes: [{ id, name: 'Liste' }] }, '/codes/0'],
    ['seuils de taille : valeur non numérique', validateDocument, { ...document, defaultOptions: { 'min-size-tolerance': '[[NaN, -1, -1], [1, 1, 25]]' } }, '/defaultOptions/min-size-tolerance'],
    ['seuils de taille : valeur manquante', validateDocument, { ...document, defaultOptions: { 'min-size-tolerance': '[[-1, -1], [1, 1, 25]]' } }, '/defaultOptions/min-size-tolerance'],
    ['seuils de taille : une seule valeur', validateDocument, { ...document, defaultOptions: { 'min-size-tolerance': '25' } }, '/defaultOptions/min-size-tolerance'],
    ['seuils de taille : exposant', validateDocument, { ...document, defaultOptions: { 'min-size-tolerance': '[[-1, -1, -1], [1, 1, 1e3]]' } }, '/defaultOptions/min-size-tolerance'],
    ['seuils de complexité : comptage décimal', validateDocument, { ...document, defaultOptions: { 'complexity-tolerance': '[[-1, 500.5, 500, 0.1, 50000], [200000, 1000, 1000, 10, 50000]]' } }, '/defaultOptions/complexity-tolerance'],
    ['seuils de complexité : valeur manquante', validateDocument, { ...document, defaultOptions: { 'complexity-tolerance': '[[-1, 500, 500, 0.1], [200000, 1000, 1000, 10, 50000]]' } }, '/defaultOptions/complexity-tolerance'],
    ['seuils non textuels', validateDocument, { ...document, defaultOptions: { 'min-size-tolerance': [[-1, -1, -1], [1, 1, 25]] } }, '/defaultOptions/min-size-tolerance'],
    ['defaultOptions non objet', validateDocument, { ...document, defaultOptions: 'x' }, '/defaultOptions'],
    ['option inconnue non textuelle', validateDocument, { ...document, defaultOptions: { 'future-option': 1 } }, '/defaultOptions/future-option'],
    ['fichier sans chemin', validateDocument, { ...document, files: [{ name: 'F', type: 'pdf' }] }, '/files/0'],
  ] as const)('refusent : %s', (_label, validate, data, instancePath) => {
    expect(validate(data)).toBe(false)
    expect(validate.errors?.map((e) => e.instancePath)).toContain(instancePath)
  })
})

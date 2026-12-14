import { describe, expect, it } from 'vitest'
import { formatThresholds, parsePlugins, parseThresholds, setDefaultOption, THRESHOLD_OPTIONS } from '@core/edit/default-options'
import { validateDocument } from '@core/schemas/generated/validate.js'

describe('seuils', () => {
  it('lit et réécrit sans changer le sens', () => {
    const levels = parseThresholds('[[-1, 5, 100], [-1, 1, 25]]', 3)
    expect(levels).toEqual([['-1', '5', '100'], ['-1', '1', '25']])
    expect(formatThresholds(levels!)).toBe('[[-1, 5, 100], [-1, 1, 25]]')
  })
  it('refuse une autre forme', () => {
    expect(parseThresholds('25', 3)).toBeUndefined()
    expect(parseThresholds('[[1, 2], [1, 2, 3]]', 3)).toBeUndefined()
    expect(parseThresholds(undefined, 3)).toBeUndefined()
  })
  it.each(THRESHOLD_OPTIONS)('valeurs par défaut de $key conformes au schéma', (o) => {
    const doc = { name: 'M', files: [], defaultOptions: { [o.key]: formatThresholds(o.defaults) } }
    expect(validateDocument(doc)).toBe(true)
  })
})

describe('setDefaultOption', () => {
  const base: { name: string; files: never[]; defaultOptions?: Record<string, string> } = { name: 'M', files: [] }
  it('crée defaultOptions et garde les autres options', () => {
    const a = setDefaultOption(base, 'plugins', 'CNIG')
    expect(a.defaultOptions).toEqual({ plugins: 'CNIG' })
    expect(setDefaultOption({ ...a, defaultOptions: { ...a.defaultOptions, x: '1' } }, 'plugins', undefined).defaultOptions).toEqual({ x: '1' })
  })
  it('retire defaultOptions quand il ne reste rien', () => {
    const a = setDefaultOption(base, 'plugins', 'CNIG')
    expect('defaultOptions' in setDefaultOption(a, 'plugins', '')).toBe(false)
  })
})

describe('plugins', () => {
  it('lit une liste', () => expect(parsePlugins('CNIG, PCRS')).toEqual(['CNIG', 'PCRS']))
  it.each([['CNIG', true], ['CNIG,DGPR', true], ['NONE', false], ['cnig,none', false], ['CNIG, DGPR', false], ['', false]])('schéma : %j → %s', (plugins, ok) => {
    expect(validateDocument({ name: 'M', files: [], defaultOptions: { plugins } })).toBe(ok)
  })
})

describe('autres options', () => {
  it.each([
    [{ encoding: 'LATIN1' }, true], [{ 'string-all': 'LATIN1' }, true], [{ 'string-all': 'a b' }, false], [{ encoding: 'UTF-8' }, true], [{ encoding: '' }, false], [{ encoding: 'a b' }, false],
    [{ 'dgpr-tolerance': '10' }, true], [{ 'dgpr-simplify': '0.5' }, true], [{ 'dgpr-tolerance': '1e3' }, false], [{ 'dgpr-simplify': '-1' }, false],
    [{ 'dgpr-skip-inclusion': 'true' }, true], [{ 'dgpr-skip-graph-topology': 'false' }, true], [{ 'dgpr-skip-inclusion': 'oui' }, false],
  ])('schéma : %j → %s', (defaultOptions, ok) => {
    expect(validateDocument({ name: 'M', files: [], defaultOptions })).toBe(ok)
  })
})

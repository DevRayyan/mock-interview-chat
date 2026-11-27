import { describe, expect, it } from 'vitest'
import { MAX_LANGUAGES, addLanguage, cleanLanguage, removeLanguage } from './languages'

describe('addLanguage', () => {
  it('adds a new language', () => {
    const r = addLanguage([], 'Dart')
    expect(r).toEqual({ ok: true, list: ['Dart'], name: 'Dart' })
  })

  it('uses the known spelling', () => {
    const r = addLanguage([], 'javascript')
    expect(r.ok && r.name).toBe('JavaScript')
  })

  it('does not add the same language twice, whatever the case', () => {
    const r = addLanguage(['Python'], ' python ')
    expect(r.ok).toBe(false)
  })

  it('rejects empty input', () => {
    expect(addLanguage([], '   ').ok).toBe(false)
  })

  it('stops at the maximum', () => {
    const full = Array.from({ length: MAX_LANGUAGES }, (_, i) => `L${i}`)
    expect(addLanguage(full, 'Extra').ok).toBe(false)
  })
})

describe('helpers', () => {
  it('cleans spaces and length', () => {
    expect(cleanLanguage('  Visual   Basic ')).toBe('Visual Basic')
    expect(cleanLanguage('x'.repeat(80))).toHaveLength(30)
  })

  it('removes ignoring case', () => {
    expect(removeLanguage(['Go', 'Rust'], 'go')).toEqual(['Rust'])
  })
})

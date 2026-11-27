import { describe, expect, it } from 'vitest'
import { buildMessages, buildSystemPrompt, extractJson, formatTranscript, parseReport, progressNote, scoreTone, type InterviewConfig } from './interview'

const cfg: InterviewConfig = { role: 'Frontend Developer', level: 'Junior', kind: 'Technical', count: 5, languages: [], focus: '' }

describe('prompts', () => {
  it('puts the role, level and question count in the system prompt', () => {
    const p = buildSystemPrompt(cfg)
    expect(p).toContain('Junior Frontend Developer')
    expect(p).toContain('5 questions')
  })

  it('adds the focus text only when given', () => {
    expect(buildSystemPrompt(cfg)).not.toContain('Focus the questions')
    expect(buildSystemPrompt({ ...cfg, focus: 'React hooks' })).toContain('React hooks')
  })

  it('lists the chosen languages and tells the interviewer to stay within them', () => {
    expect(buildSystemPrompt(cfg)).not.toContain('chose these languages')
    const p = buildSystemPrompt({ ...cfg, languages: ['JavaScript', 'Python', ' '] })
    expect(p).toContain('JavaScript, Python')
    expect(p).toContain('not on this list')
  })

  it('asks for the next question until the last answer', () => {
    expect(progressNote(2, 5)).toContain('question 3 of 5')
    expect(progressNote(5, 5)).toContain('Do NOT ask another question')
  })

  it('appends a progress note only after an answer', () => {
    const opening = [{ role: 'user' as const, content: 'Start' }]
    expect(buildMessages(cfg, opening, 0)).toHaveLength(2)
    const after = buildMessages(cfg, [...opening, { role: 'assistant' as const, content: 'Q1' }, { role: 'user' as const, content: 'A1' }], 1)
    expect(after[after.length - 1].role).toBe('system')
  })
})

describe('formatTranscript', () => {
  it('labels both sides', () => {
    expect(formatTranscript([{ role: 'assistant', content: 'Hi' }, { role: 'user', content: 'Hello' }])).toBe('Interviewer: Hi\n\nCandidate: Hello')
  })
})

describe('parseReport', () => {
  const good = {
    overall_score: 72,
    verdict: 'Solid.',
    questions: [{ question: 'What is a closure?', score: 8, feedback: 'Clear.' }],
    strengths: ['Clear'],
    improvements: ['Depth'],
    next_steps: ['Practise'],
  }

  it('reads a full report', () => {
    const r = parseReport(JSON.stringify(good))
    expect(r.overall).toBe(72)
    expect(r.questions[0].score).toBe(8)
    expect(r.nextSteps).toEqual(['Practise'])
  })

  it('clamps scores into range', () => {
    const r = parseReport(JSON.stringify({ ...good, overall_score: 400, questions: [{ question: 'Q', score: 99 }] }))
    expect(r.overall).toBe(100)
    expect(r.questions[0].score).toBe(10)
  })

  it('falls back to the question average when the overall score is missing', () => {
    const r = parseReport(JSON.stringify({ questions: [{ question: 'A', score: 6 }, { question: 'B', score: 8 }] }))
    expect(r.overall).toBe(70)
  })

  it('reads JSON wrapped in a code fence', () => {
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ a: 1 })
  })

  it('throws on non-JSON', () => {
    expect(() => parseReport('nope')).toThrow()
  })
})

describe('scoreTone', () => {
  it('bands scores', () => {
    expect(scoreTone(80)).toBe('good')
    expect(scoreTone(60)).toBe('ok')
    expect(scoreTone(3, 10)).toBe('bad')
  })
})

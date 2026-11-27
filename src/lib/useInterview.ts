import { useCallback, useEffect, useRef, useState } from 'react'
import { buildReport, openingPrompt, streamInterviewer, type InterviewConfig, type Report, type Turn } from './interview'

export type Phase = 'setup' | 'chat' | 'reporting' | 'report'

interface Run {
  turns: Turn[]
  answered: number
}

/** Owns the whole interview: the conversation, streaming, errors and the final report. */
export function useInterview(apiKey: string, model: string) {
  const [phase, setPhase] = useState<Phase>('setup')
  const [cfg, setCfg] = useState<InterviewConfig | null>(null)
  const [turns, setTurns] = useState<Turn[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [report, setReport] = useState<Report | null>(null)

  const abort = useRef<AbortController | null>(null)
  const last = useRef<Run | null>(null)

  useEffect(() => () => abort.current?.abort(), [])

  const fail = (err: unknown) => {
    if ((err as Error)?.name === 'AbortError') return
    setError(err instanceof Error ? err.message : 'Something went wrong. Try again.')
  }

  const run = useCallback(
    async (config: InterviewConfig, base: Turn[], answered: number) => {
      abort.current?.abort()
      const ctl = new AbortController()
      abort.current = ctl
      last.current = { turns: base, answered }
      setBusy(true)
      setError('')
      setTurns([...base, { role: 'assistant', content: '' }])
      let text = ''
      try {
        for await (const chunk of streamInterviewer(apiKey, model, config, base, answered, ctl.signal)) {
          text += chunk
          setTurns([...base, { role: 'assistant', content: text }])
        }
        if (!text.trim()) throw new Error('The interviewer sent an empty reply. Try again.')
      } catch (err) {
        // Keep whatever arrived. If nothing did, drop the empty bubble.
        setTurns(text.trim() ? [...base, { role: 'assistant', content: text }] : base)
        fail(err)
      } finally {
        if (abort.current === ctl) setBusy(false)
      }
    },
    [apiKey, model],
  )

  const start = useCallback(
    (config: InterviewConfig) => {
      setCfg(config)
      setReport(null)
      setPhase('chat')
      void run(config, [{ role: 'user', content: openingPrompt(config) }], 0)
    },
    [run],
  )

  /** Answers given so far. Turn 0 is the hidden opening prompt. */
  const answered = Math.max(0, turns.filter((t) => t.role === 'user').length - 1)

  const send = useCallback(
    (text: string) => {
      if (!cfg || busy || !text.trim()) return
      const base: Turn[] = [...turns.filter((t) => t.content.trim()), { role: 'user', content: text.trim() }]
      void run(cfg, base, base.filter((t) => t.role === 'user').length - 1)
    },
    [cfg, busy, turns, run],
  )

  const retry = useCallback(() => {
    if (cfg && last.current) void run(cfg, last.current.turns, last.current.answered)
  }, [cfg, run])

  const finish = useCallback(async () => {
    if (!cfg) return
    abort.current?.abort()
    const ctl = new AbortController()
    abort.current = ctl
    setBusy(false)
    setError('')
    setPhase('reporting')
    try {
      const visible = turns.filter((t) => t.content.trim())
      setReport(await buildReport(apiKey, model, cfg, visible.slice(1), ctl.signal))
      setPhase('report')
    } catch (err) {
      setPhase('chat')
      fail(err)
    }
  }, [apiKey, model, cfg, turns])

  const reset = useCallback(() => {
    abort.current?.abort()
    setPhase('setup')
    setTurns([])
    setReport(null)
    setError('')
    setBusy(false)
  }, [])

  const lastTurn = turns[turns.length - 1]
  const complete = Boolean(cfg) && answered >= cfg!.count && !busy && lastTurn?.role === 'assistant' && Boolean(lastTurn.content.trim())

  return { phase, cfg, turns, busy, error, report, answered, complete, start, send, retry, finish, reset }
}

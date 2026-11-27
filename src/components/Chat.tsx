import { useEffect, useRef, useState } from 'react'
import type { InterviewConfig, Turn } from '../lib/interview'
import { listen, speechSupported, type Listener } from '../lib/speech'

const base = import.meta.env.BASE_URL

interface Props {
  cfg: InterviewConfig
  /** Includes the hidden opening prompt as turn 0. */
  turns: Turn[]
  busy: boolean
  error: string
  answered: number
  complete: boolean
  onSend: (text: string) => void
  onRetry: () => void
  onFinish: () => void
  onExit: () => void
}

/** Renders **bold** and paragraph breaks. Everything else is plain text. */
function Text({ text }: { text: string }) {
  return (
    <>
      {text.split(/\n{2,}/).map((para, i) => (
        <p key={i} className={i > 0 ? 'mt-2' : ''}>
          {para.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
            part.startsWith('**') && part.endsWith('**') ? <strong key={j}>{part.slice(2, -2)}</strong> : <span key={j}>{part}</span>,
          )}
        </p>
      ))}
    </>
  )
}

function Typing() {
  return (
    <span className="inline-flex items-center gap-1 py-1" role="status" aria-label="The interviewer is typing">
      {[0, 1, 2].map((i) => (
        <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: `${i * 0.15}s` }} />
      ))}
    </span>
  )
}

export default function Chat({ cfg, turns, busy, error, answered, complete, onSend, onRetry, onFinish, onExit }: Props) {
  const [draft, setDraft] = useState('')
  const [listening, setListening] = useState(false)
  const [micError, setMicError] = useState('')
  const listener = useRef<Listener | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const boxRef = useRef<HTMLTextAreaElement>(null)
  const draftBeforeMic = useRef('')

  const visible = turns.slice(1)
  const lastContent = visible[visible.length - 1]?.content ?? ''
  const questionNo = Math.min(answered + 1, cfg.count)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [visible.length, lastContent, error])

  useEffect(() => () => listener.current?.stop(), [])

  // Grow the box with the text, up to a limit.
  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`
  }, [draft])

  function stopMic() {
    listener.current?.stop()
    listener.current = null
    setListening(false)
  }

  function toggleMic() {
    if (listening) return stopMic()
    setMicError('')
    draftBeforeMic.current = draft ? draft.trimEnd() + ' ' : ''
    const l = listen(
      (text) => setDraft(draftBeforeMic.current + text),
      (err) => {
        listener.current = null
        setListening(false)
        if (err) setMicError(err)
      },
    )
    if (l) {
      listener.current = l
      setListening(true)
    }
  }

  function submit() {
    const text = draft.trim()
    if (!text || busy) return
    stopMic()
    setDraft('')
    onSend(text)
  }

  function onKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      submit()
    }
  }

  const failedOnReply = Boolean(error) && !busy

  return (
    <div className="card flex h-[calc(100vh-9rem)] min-h-[480px] flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">
            {cfg.level} {cfg.role}
          </p>
          <p className="truncate text-xs text-gray-500">
            {complete ? 'Interview complete' : `Question ${questionNo} of ${cfg.count}`} · {cfg.kind}
            {cfg.languages.length > 0 && ` · ${cfg.languages.join(', ')}`}
          </p>
        </div>
        <button type="button" className="btn-quiet" onClick={onExit}>
          Exit
        </button>
      </div>
      <div className="h-1 bg-gray-100" role="progressbar" aria-valuemin={0} aria-valuemax={cfg.count} aria-valuenow={Math.min(answered, cfg.count)}>
        <div className="h-full bg-brand-600 transition-all duration-500" style={{ width: `${(Math.min(answered, cfg.count) / cfg.count) * 100}%` }} />
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5" aria-live="polite">
        {visible.map((t, i) =>
          t.role === 'assistant' ? (
            <div key={i} className="flex items-start gap-2.5">
              <img src={`${base}brand/mock-interview-icon.svg`} alt="" className="mt-0.5 h-8 w-8 shrink-0" />
              <div className="max-w-[85%] rounded-xl rounded-tl-sm bg-gray-100 px-3.5 py-2.5 text-[15px] leading-relaxed">
                {t.content ? <Text text={t.content} /> : <Typing />}
              </div>
            </div>
          ) : (
            <div key={i} className="flex justify-end">
              <div className="max-w-[85%] whitespace-pre-wrap rounded-xl rounded-tr-sm bg-brand-600 px-3.5 py-2.5 text-[15px] leading-relaxed text-white">{t.content}</div>
            </div>
          ),
        )}

        {failedOnReply && (
          <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            <span className="flex-1">{error}</span>
            <button type="button" className="btn-ghost !px-3 !py-1.5" onClick={onRetry}>
              Try again
            </button>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {complete ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 bg-gray-50 px-4 py-4">
          <p className="text-sm text-gray-600">That was the last question. Ready for your report?</p>
          <button type="button" className="btn-primary" onClick={onFinish}>
            See my report
          </button>
        </div>
      ) : (
        <div className="border-t border-gray-200 px-3 py-3">
          {micError && (
            <p role="alert" className="mb-2 text-xs text-red-600">
              {micError}
            </p>
          )}
          <div className="flex items-end gap-2">
            <textarea
              ref={boxRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onKey}
              rows={1}
              placeholder={busy ? 'The interviewer is replying…' : 'Type your answer. Enter to send, Shift+Enter for a new line.'}
              aria-label="Your answer"
              className="field max-h-[200px] flex-1 resize-none"
            />
            {speechSupported() && (
              <button
                type="button"
                onClick={toggleMic}
                aria-pressed={listening}
                aria-label={listening ? 'Stop voice input' : 'Answer with your voice'}
                className={`btn !px-3 ${listening ? 'bg-red-600 text-white hover:bg-red-700' : 'border border-gray-300 bg-white text-ink hover:border-ink'}`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <rect x="9" y="3" width="6" height="12" rx="3" />
                  <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                </svg>
              </button>
            )}
            <button type="button" className="btn-primary" onClick={submit} disabled={busy || !draft.trim()}>
              Send
            </button>
          </div>
          {answered > 0 && (
            <div className="mt-2 text-right">
              <button type="button" className="btn-quiet" onClick={onFinish} disabled={busy}>
                End now and get my report
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

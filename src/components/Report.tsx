import { useState } from 'react'
import { formatTranscript, scoreTone, type InterviewConfig, type Report as ReportData, type Turn } from '../lib/interview'

const TONE = {
  good: { ring: 'stroke-green-600', text: 'text-green-700', pill: 'bg-green-100 text-green-800', label: 'Interview ready' },
  ok: { ring: 'stroke-amber-500', text: 'text-amber-700', pill: 'bg-amber-100 text-amber-800', label: 'Almost there' },
  bad: { ring: 'stroke-red-500', text: 'text-red-700', pill: 'bg-red-100 text-red-800', label: 'Needs practice' },
} as const

function Ring({ score }: { score: number }) {
  const r = 52
  const c = 2 * Math.PI * r
  const tone = TONE[scoreTone(score)]
  return (
    <div className="relative h-36 w-36 shrink-0" role="img" aria-label={`Overall score ${score} out of 100`}>
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
        <circle cx="64" cy="64" r={r} fill="none" strokeWidth="10" className="stroke-gray-200" />
        <circle
          cx="64"
          cy="64"
          r={r}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * score) / 100}
          className={`${tone.ring} transition-[stroke-dashoffset] duration-700`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-4xl font-bold tracking-tight ${tone.text}`}>{score}</span>
        <span className="text-xs font-semibold text-gray-500">out of 100</span>
      </div>
    </div>
  )
}

function Bullets({ title, items, dot }: { title: string; items: string[]; dot: string }) {
  if (items.length === 0) return null
  return (
    <section className="card p-5 sm:p-6">
      <h3 className="mb-3 text-lg font-bold tracking-tight">{title}</h3>
      <ul className="space-y-2">
        {items.map((t, i) => (
          <li key={i} className="flex gap-2.5 text-sm leading-relaxed">
            <span className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} aria-hidden />
            <span>{t}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

interface Props {
  cfg: InterviewConfig
  report: ReportData
  turns: Turn[]
  onAgain: () => void
  onNew: () => void
}

export default function Report({ cfg, report, turns, onAgain, onNew }: Props) {
  const [copied, setCopied] = useState(false)
  const tone = TONE[scoreTone(report.overall)]

  async function copy() {
    try {
      await navigator.clipboard.writeText(formatTranscript(turns.slice(1).filter((t) => t.content.trim())))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard is blocked, nothing else to do */
    }
  }

  return (
    <div className="space-y-5">
      <section className="card p-5 sm:p-6">
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <Ring score={report.overall} />
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <span className={`chip ${tone.pill}`}>{tone.label}</span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight">
              {cfg.level} {cfg.role}
            </h2>
            {report.verdict && <p className="mt-1.5 text-[15px] leading-relaxed text-gray-600">{report.verdict}</p>}
          </div>
        </div>
      </section>

      {report.questions.length > 0 && (
        <section className="card p-5 sm:p-6">
          <h3 className="mb-4 text-lg font-bold tracking-tight">Question by question</h3>
          <ol className="divide-y divide-gray-200">
            {report.questions.map((q, i) => {
              const t = TONE[scoreTone(q.score, 10)]
              return (
                <li key={i} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                  <span className={`flex h-8 w-12 shrink-0 items-center justify-center rounded-md text-sm font-bold ${t.pill}`}>{q.score}/10</span>
                  <div className="min-w-0">
                    <p className="font-semibold">{q.question}</p>
                    {q.feedback && <p className="mt-0.5 text-sm text-gray-600">{q.feedback}</p>}
                  </div>
                </li>
              )
            })}
          </ol>
        </section>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <Bullets title="What went well" items={report.strengths} dot="bg-green-600" />
        <Bullets title="What to improve" items={report.improvements} dot="bg-red-500" />
      </div>
      <Bullets title="Practise next" items={report.nextSteps} dot="bg-brand-600" />

      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-primary" onClick={onAgain}>
          Practise again
        </button>
        <button type="button" className="btn-ghost" onClick={onNew}>
          New interview
        </button>
        <button type="button" className="btn-ghost" onClick={copy}>
          {copied ? 'Copied' : 'Copy transcript'}
        </button>
      </div>
    </div>
  )
}

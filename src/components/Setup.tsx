import { useState } from 'react'
import type { InterviewConfig, Kind, Level } from '../lib/interview'
import { readStorage, writeStorage } from '../lib/storage'

const ROLES = ['Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'Data Analyst', 'QA Engineer', 'DevOps Engineer', 'UI/UX Designer', 'Product Manager']
const LEVELS: Level[] = ['Intern', 'Junior', 'Mid-level', 'Senior']
const KINDS: { id: Kind; hint: string }[] = [
  { id: 'Technical', hint: 'Concepts and problem solving' },
  { id: 'Behavioral', hint: 'Past experience and teamwork' },
  { id: 'Mixed', hint: 'A bit of both' },
]
const COUNTS = [5, 8, 10]

function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { id: T; text: string; hint?: string }[]
  onChange: (v: T) => void
}) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => {
          const on = o.id === value
          return (
            <button
              key={String(o.id)}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(o.id)}
              className={`rounded-lg border px-3.5 py-2 text-left text-sm font-semibold transition-colors ${
                on ? 'border-brand-600 bg-brand-600 text-white' : 'border-gray-300 bg-white text-ink hover:border-ink'
              }`}
            >
              {o.text}
              {o.hint && <span className={`block text-xs font-normal ${on ? 'text-brand-100' : 'text-gray-500'}`}>{o.hint}</span>}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

function load(): Partial<InterviewConfig> {
  try {
    return JSON.parse(readStorage('mic-setup') ?? '{}')
  } catch {
    return {}
  }
}

export default function Setup({ onStart, disabled }: { onStart: (cfg: InterviewConfig) => void; disabled: boolean }) {
  const saved = load()
  const [role, setRole] = useState(saved.role ?? '')
  const [level, setLevel] = useState<Level>(saved.level ?? 'Junior')
  const [kind, setKind] = useState<Kind>(saved.kind ?? 'Mixed')
  const [count, setCount] = useState(saved.count ?? 5)
  const [focus, setFocus] = useState('')

  const ready = role.trim().length >= 2

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!ready || disabled) return
    const cfg: InterviewConfig = { role: role.trim(), level, kind, count, focus }
    writeStorage('mic-setup', JSON.stringify({ role: cfg.role, level, kind, count }))
    onStart(cfg)
  }

  return (
    <form onSubmit={submit} className="card space-y-6 p-5 sm:p-7">
      <div>
        <label htmlFor="role" className="text-base font-bold tracking-tight">
          Which role are you interviewing for?
        </label>
        <input
          id="role"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          placeholder="e.g. Frontend Developer"
          autoComplete="off"
          maxLength={80}
          className="field mt-2"
        />
        <div className="mt-2.5 flex flex-wrap gap-2">
          {ROLES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`chip transition-colors ${role === r ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-brand-100 hover:text-brand-800'}`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <Segmented label="Your level" value={level} onChange={setLevel} options={LEVELS.map((l) => ({ id: l, text: l }))} />
      <Segmented label="Interview type" value={kind} onChange={setKind} options={KINDS.map((k) => ({ id: k.id, text: k.id, hint: k.hint }))} />
      <Segmented label="Number of questions" value={count} onChange={setCount} options={COUNTS.map((c) => ({ id: c, text: `${c} questions` }))} />

      <div>
        <label htmlFor="focus" className="label">
          Job description or topics (optional)
        </label>
        <textarea
          id="focus"
          value={focus}
          onChange={(e) => setFocus(e.target.value)}
          rows={4}
          placeholder="Paste a job posting, or list topics like React, REST APIs, system design…"
          className="field mt-2"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-primary !px-6 !py-3 !text-base" disabled={!ready || disabled}>
          Start interview
        </button>
        <span className="text-sm text-gray-500">Type your answers, or use the mic.</span>
      </div>
    </form>
  )
}

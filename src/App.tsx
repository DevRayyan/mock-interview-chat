import Chat from './components/Chat'
import Header from './components/Header'
import Report from './components/Report'
import Setup from './components/Setup'
import { DEFAULT_MODEL } from './lib/groq'
import { useInterview } from './lib/useInterview'

const API_KEY = (import.meta.env.VITE_GROQ_API_KEY as string | undefined)?.trim() ?? ''
const MODEL = (import.meta.env.VITE_GROQ_MODEL as string | undefined)?.trim() || DEFAULT_MODEL

export default function App() {
  const iv = useInterview(API_KEY, MODEL)

  return (
    <>
      <Header />
      <main className="mx-auto max-w-4xl px-4 pb-14 pt-8 sm:px-6 sm:pt-10">
        {iv.phase === 'setup' && (
          <>
            <div className="mb-7 max-w-2xl">
              <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-5xl">Practise the interview before the real one.</h1>
              <p className="mt-3 text-base text-gray-600 sm:text-lg">
                Pick a role and get asked real questions, one at a time. You get feedback after every answer and a full report at the end. Nothing is saved on a server.
              </p>
            </div>
            {!API_KEY && (
              <p role="alert" className="mb-5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                No Groq key was found in this build. Copy <code className="font-mono">.env.example</code> to <code className="font-mono">.env</code>, set{' '}
                <code className="font-mono">VITE_GROQ_API_KEY</code> and restart.
              </p>
            )}
            <Setup onStart={iv.start} disabled={!API_KEY} />
          </>
        )}

        {iv.phase === 'chat' && iv.cfg && (
          <>
            <Chat
              cfg={iv.cfg}
              turns={iv.turns}
              busy={iv.busy}
              error={iv.error}
              answered={iv.answered}
              complete={iv.complete}
              onSend={iv.send}
              onRetry={iv.retry}
              onFinish={iv.finish}
              onExit={iv.reset}
            />
          </>
        )}

        {iv.phase === 'reporting' && (
          <div className="card flex flex-col items-center gap-4 px-6 py-16 text-center" role="status">
            <span className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-brand-600" aria-hidden />
            <p className="text-lg font-bold">Writing your report…</p>
            <p className="text-sm text-gray-500">Reading every answer. This takes a few seconds.</p>
          </div>
        )}

        {iv.phase === 'report' && iv.cfg && iv.report && (
          <Report cfg={iv.cfg} report={iv.report} turns={iv.turns} onAgain={() => iv.start(iv.cfg!)} onNew={iv.reset} />
        )}
      </main>

      <footer className="border-t border-gray-200 py-6 text-center text-sm text-gray-500">
        Built with React, Vite and Groq · Your answers are sent to Groq to generate replies and are not saved by this site.
      </footer>
    </>
  )
}

/** Thin wrapper over the browser's speech recognition. It is not available in every browser. */
interface RecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((e: any) => void) | null
  onerror: ((e: any) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
}

function getCtor(): (new () => RecognitionLike) | null {
  const w = window as any
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export const speechSupported = (): boolean => getCtor() !== null

export interface Listener {
  stop: () => void
}

/**
 * Starts listening. `onText` receives the full transcript so far, so the caller
 * can show it live. `onEnd` runs when listening stops for any reason.
 */
export function listen(onText: (text: string) => void, onEnd: (error?: string) => void, lang = 'en-US'): Listener | null {
  const Ctor = getCtor()
  if (!Ctor) return null
  const rec = new Ctor()
  rec.lang = lang
  rec.continuous = true
  rec.interimResults = true
  let failure: string | undefined

  rec.onresult = (e) => {
    let text = ''
    for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript
    onText(text.trim())
  }
  rec.onerror = (e) => {
    failure = e.error === 'not-allowed' ? 'Microphone access was blocked. Allow it in the browser and try again.' : e.error === 'no-speech' ? undefined : 'Voice input stopped. You can keep typing.'
  }
  rec.onend = () => onEnd(failure)
  rec.start()
  return { stop: () => rec.stop() }
}

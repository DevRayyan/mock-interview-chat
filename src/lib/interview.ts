import { chat, streamChat, type ChatMessage } from './groq'

export type Level = 'Intern' | 'Junior' | 'Mid-level' | 'Senior'
export type Kind = 'Technical' | 'Behavioral' | 'Mixed'

export interface InterviewConfig {
  role: string
  level: Level
  kind: Kind
  count: number
  /** Languages and technologies the candidate chose. Can be empty. */
  languages: string[]
  /** Optional job description or topics to focus on. */
  focus: string
}

export interface Turn {
  role: 'assistant' | 'user'
  content: string
}

export interface QuestionReview {
  question: string
  score: number
  feedback: string
}

export interface Report {
  overall: number
  verdict: string
  questions: QuestionReview[]
  strengths: string[]
  improvements: string[]
  nextSteps: string[]
}

const MAX_FOCUS_CHARS = 4000

export function buildSystemPrompt(cfg: InterviewConfig): string {
  const kindRule: Record<Kind, string> = {
    Technical: 'Ask technical questions: concepts, trade-offs, debugging and short problem-solving. No coding on a whiteboard, the candidate types answers.',
    Behavioral: 'Ask behavioral questions about past experience, teamwork, conflict and ownership. Encourage the STAR method (situation, task, action, result).',
    Mixed: 'Mix technical and behavioral questions, roughly half and half.',
  }
  const focus = cfg.focus.trim()
  const languages = cfg.languages.map((l) => l.trim()).filter(Boolean)
  const languageRule = languages.length
    ? `\nThe candidate chose these languages and technologies: ${languages.join(', ')}. Ask the technical questions about them and rotate between them, so each one comes up. Do not ask about languages or tools that are not on this list.`
    : ''
  return `You are a friendly but rigorous interviewer running a mock interview for a ${cfg.level} ${cfg.role} position.
${kindRule[cfg.kind]}${languageRule}
The interview has ${cfg.count} questions in total.

Rules:
- Ask exactly ONE question at a time, under 40 words. Go from easier to harder.
- After the candidate answers, give brief feedback in 2 or 3 sentences: what was good, what was missing, and one concrete way to improve. Then ask the next question.
- Do not give the full ideal answer, only hints.
- Be honest. Do not praise weak answers. If an answer is empty or off-topic, say so kindly and ask them to try again briefly.
- Plain text only. You may use **bold** for a key term. No headings, no bullet lists.
- The candidate may write in English or Roman Urdu. Always reply in English.${focus ? `\n\nFocus the questions on this job description or topic list:\n"""\n${focus.slice(0, MAX_FOCUS_CHARS)}\n"""` : ''}`
}

/** The hidden message that makes the interviewer open the interview. */
export function openingPrompt(cfg: InterviewConfig): string {
  return `Start the interview. Greet me in one short sentence, then ask question 1 of ${cfg.count}.`
}

/** What the interviewer must do after the candidate's n-th answer. */
export function progressNote(answered: number, count: number): string {
  if (answered >= count) {
    return `The candidate has answered all ${count} questions. This was the final answer. Give brief feedback on it and a one-line closing. Do NOT ask another question.`
  }
  return `The candidate has answered ${answered} of ${count} questions. Give brief feedback on the last answer, then ask question ${answered + 1} of ${count}.`
}

export function buildMessages(cfg: InterviewConfig, turns: Turn[], answered: number): ChatMessage[] {
  const messages: ChatMessage[] = [
    { role: 'system', content: buildSystemPrompt(cfg) },
    ...turns.map((t): ChatMessage => ({ role: t.role, content: t.content })),
  ]
  if (answered > 0) messages.push({ role: 'system', content: progressNote(answered, cfg.count) })
  return messages
}

export function streamInterviewer(
  key: string,
  model: string,
  cfg: InterviewConfig,
  turns: Turn[],
  answered: number,
  signal?: AbortSignal,
): AsyncGenerator<string> {
  return streamChat(key, { model, signal, temperature: 0.6, messages: buildMessages(cfg, turns, answered) })
}

/** Plain-text transcript, used for the report and the copy button. */
export function formatTranscript(turns: Turn[]): string {
  return turns.map((t) => `${t.role === 'assistant' ? 'Interviewer' : 'Candidate'}: ${t.content.trim()}`).join('\n\n')
}

const REPORT_SYSTEM = `You are a senior interviewer writing the final evaluation of a mock interview. Answer with ONE JSON object, no prose, in exactly this shape:
{
  "overall_score": number,          // 0-100
  "verdict": string,                // 2 sentences: how the candidate did and whether they would likely pass a real interview
  "questions": [ { "question": string, "score": number, "feedback": string } ],   // one per question the interviewer asked and the candidate answered. score is 0-10, feedback is 1-2 sentences
  "strengths": [string],            // 3-4 items
  "improvements": [string],         // 3-4 items
  "next_steps": [string]            // 3 concrete things to practise before a real interview
}
Rules:
- Judge only what the candidate actually wrote. Do not invent answers.
- Be honest and specific. Short or empty answers get low scores.
- "question" is a short version of the interviewer's question.`

const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')
const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(str).filter(Boolean) : [])
const clamp = (n: number, max: number): number => Math.max(0, Math.min(max, Math.round(Number.isFinite(n) ? n : 0)))

/** Models sometimes wrap JSON in a code fence or add a sentence around it. */
export function extractJson(raw: string): unknown {
  const text = raw.trim()
  try {
    return JSON.parse(text)
  } catch {
    const start = text.indexOf('{')
    const end = text.lastIndexOf('}')
    if (start >= 0 && end > start) return JSON.parse(text.slice(start, end + 1))
    throw new Error('The model did not return a valid report.')
  }
}

export function parseReport(raw: string): Report {
  const d = extractJson(raw) as Record<string, any>
  const questions: QuestionReview[] = (Array.isArray(d.questions) ? d.questions : [])
    .map((q: any) => ({ question: str(q?.question), score: clamp(Number(q?.score), 10), feedback: str(q?.feedback) }))
    .filter((q: QuestionReview) => q.question)

  // The overall score is the model's view. If it is missing, fall back to the average of the question scores.
  const average = questions.length ? (questions.reduce((s, q) => s + q.score, 0) / questions.length) * 10 : 0
  const given = Number(d.overall_score)

  return {
    overall: clamp(Number.isFinite(given) && given > 0 ? given : average, 100),
    verdict: str(d.verdict),
    questions,
    strengths: list(d.strengths),
    improvements: list(d.improvements),
    nextSteps: list(d.next_steps),
  }
}

export async function buildReport(
  key: string,
  model: string,
  cfg: InterviewConfig,
  turns: Turn[],
  signal?: AbortSignal,
): Promise<Report> {
  const raw = await chat(key, {
    model,
    json: true,
    temperature: 0.2,
    signal,
    messages: [
      { role: 'system', content: REPORT_SYSTEM },
      {
        role: 'user',
        content: `Role: ${cfg.level} ${cfg.role}. Type: ${cfg.kind}.${cfg.languages.length ? ` Languages: ${cfg.languages.join(', ')}.` : ''}\n\nTRANSCRIPT:\n"""\n${formatTranscript(turns)}\n"""`,
      },
    ],
  })
  return parseReport(raw)
}

export function scoreTone(score: number, max = 100): 'good' | 'ok' | 'bad' {
  const pct = (score / max) * 100
  if (pct >= 75) return 'good'
  if (pct >= 50) return 'ok'
  return 'bad'
}

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/mock-interview-logo-light.svg">
    <img src="public/brand/mock-interview-logo.svg" alt="Mock Interview" width="320">
  </picture>
</p>

<p align="center"><strong>Practise the interview before the real one. An AI interviewer asks, you answer, and you get feedback after every answer.</strong></p>

<p align="center">
  <a href="https://devrayyan.github.io/mock-interview-chat/"><strong>Live demo</strong></a> ·
  <a href="https://github.com/DevRayyan/mock-interview-chat/issues">Report an issue</a>
</p>

Mock Interview Chat runs a full practice interview in your browser. Choose a role, a level and a type of interview. The interviewer asks one question at a time, tells you what was good and what was missing, and then asks the next one. At the end you get a score, a verdict and a list of things to practise. There is no backend and no database.

**Try it:** [devrayyan.github.io/mock-interview-chat](https://devrayyan.github.io/mock-interview-chat/). Pick a role such as *Frontend Developer*, press **Start interview** and answer the first question.

## What you get

| Area | What it does |
|---|---|
| **Set up your interview** | Any role, four levels (intern to senior), technical, behavioral or mixed, and 5, 8 or 10 questions |
| **Languages and technologies** | Pick several from a list (JavaScript, Python, PHP, React and more) or add your own. The questions stay within what you chose |
| **Focus on a job** | Optionally paste a job description or a topic list, and the questions follow it |
| **Live chat** | The interviewer's replies stream in as they are written, with a typing indicator and a progress bar |
| **Feedback after every answer** | Two or three sentences: what worked, what was missing, one way to improve |
| **Voice answers** | Press the mic and speak. Your words appear in the box so you can edit before sending |
| **Final report** | Overall score out of 100, a verdict, a score for each question, strengths, improvements and what to practise next |
| **Copy transcript** | Copy the whole conversation to keep or share |
| **Retry on error** | If a reply fails, one button asks again without losing your answers |

## How it works

- The conversation is a plain list of messages sent to [Groq](https://groq.com) with `openai/gpt-oss-120b`. The app keeps count of the answers and tells the model which question comes next, and when the last answer has been given, so the interview always ends after the number of questions you chose.
- Replies are streamed token by token.
- The final report is a separate request in JSON mode. The reply is validated and clamped in [`src/lib/interview.ts`](src/lib/interview.ts), so a bad score from the model cannot break the screen.
- Voice input uses the browser's built-in speech recognition, so no audio is sent to this app. It works in Chrome and Edge. Where it is not available the mic button is hidden.

## Tech stack

- React 18, TypeScript and Vite 5
- Tailwind CSS 3 with Google Sans
- Groq chat completions with streaming and JSON mode
- Web Speech API
- Vitest

## Run it locally

You need Node.js 18 or newer and a Groq API key from [console.groq.com/keys](https://console.groq.com/keys).

```bash
git clone https://github.com/DevRayyan/mock-interview-chat.git
cd mock-interview-chat
npm install
cp .env.example .env
```

Put your key in `.env`:

```
VITE_GROQ_API_KEY=gsk_...
VITE_GROQ_MODEL=openai/gpt-oss-120b
```

```bash
npm run dev      # start the app
npm test         # run the tests
npm run build    # type-check and build to dist/
npm run deploy   # build and publish to the gh-pages branch
```

## A note on the API key

This is a static site, so any `VITE_` value is compiled into the JavaScript that visitors download. Anyone can read it. That is fine for a demo, but if you fork this:

- use your **own** key and set a spend limit in the Groq console, and
- for a real product, put the key behind a small server or serverless function instead.

## Project structure

| Path | Contents |
|---|---|
| `src/lib/interview.ts` | Prompts, message building, and parsing of the report |
| `src/lib/useInterview.ts` | The interview state: streaming, errors, retry and the report |
| `src/lib/groq.ts` | Groq client: chat, streaming and error messages |
| `src/lib/speech.ts` | Voice input |
| `src/components/` | Header, setup form, chat and report |
| `scripts/make-logo.mjs` | Builds the logo SVGs, with the wordmark converted to outlines |
| `scripts/deploy.mjs` | Publishes `dist/` to GitHub Pages |

## License

[MIT](LICENSE)

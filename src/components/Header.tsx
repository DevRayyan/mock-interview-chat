const base = import.meta.env.BASE_URL

export default function Header() {
  return (
    <header className="border-b border-gray-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <a href={base} aria-label="Mock Interview Chat home">
          <img src={`${base}brand/mock-interview-logo.svg`} alt="Mock Interview" className="h-8 w-auto sm:h-9" />
        </a>
        <a href="https://github.com/DevRayyan/mock-interview-chat" target="_blank" rel="noreferrer" className="btn-ghost !px-3 !py-2">
          GitHub
        </a>
      </div>
    </header>
  )
}

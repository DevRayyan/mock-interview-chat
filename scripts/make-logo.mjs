// Builds the brand SVGs. The wordmark is converted to outlines so it renders
// the same everywhere (GitHub README images cannot load web fonts).
import opentype from 'opentype.js'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const buf = readFileSync(new URL('./GoogleSans-700.woff', import.meta.url))
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))

const SIZE = 26
const BASE = 34.5
const TEXT_X = 46

function word(text, x) {
  const p = font.getPath(text, x, BASE, SIZE, { kerning: true })
  return { d: p.toPathData(2), width: font.getAdvanceWidth(text, SIZE, { kerning: true }) }
}

// A speech bubble with a tail, and a smaller reply bubble behind it.
const BUBBLE = 'M20 14 H66 Q74 14 74 22 V48 Q74 56 66 56 H42 L28 70 V56 H20 Q12 56 12 48 V22 Q12 14 20 14 Z'

function mark(id, c) {
  return `<defs><clipPath id="${id}"><path d="${BUBBLE}"/></clipPath></defs>
  <g clip-path="url(#${id})">
    <rect x="0" y="0" width="90" height="26" fill="${c.l1}"/>
    <rect x="0" y="26" width="90" height="14" fill="${c.l2}"/>
    <rect x="0" y="40" width="90" height="40" fill="${c.l3}"/>
  </g>
  <path d="${BUBBLE}" fill="none" stroke="${c.ink}" stroke-width="5" stroke-linejoin="round"/>
  <circle cx="30" cy="35" r="3.6" fill="#FFFFFF"/>
  <circle cx="43" cy="35" r="3.6" fill="#FFFFFF"/>
  <circle cx="56" cy="35" r="3.6" fill="#FFFFFF"/>
  <path d="M52 62 H72 Q80 62 80 70 V76 Q80 82 72 82 H70 L64 88 V82 H52 Q44 82 44 76 V70 Q44 62 52 62 Z" fill="${c.badge}" stroke="${c.ink}" stroke-width="5" stroke-linejoin="round"/>`
}

const light = { ink: '#111827', l1: '#E4DDFE', l2: '#9B73F7', l3: '#5B21B6', accent: '#6D28D9', badge: '#FFFFFF' }
const dark = { ink: '#F9FAFB', l1: '#E4DDFE', l2: '#A78BFA', l3: '#7C3AED', accent: '#A78BFA', badge: '#111827' }

function logo(c, id) {
  const a = word('Mock', TEXT_X)
  const b = word('Interview', TEXT_X + a.width + 7)
  const w = Math.ceil(TEXT_X + a.width + 7 + b.width + 3)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 50" width="${w * 4}" height="200" fill="none" role="img" aria-label="Mock Interview">
  <title>Mock Interview</title>
  <g transform="translate(-4 -3) scale(0.56)">
  ${mark(id, c)}
  </g>
  <path d="${a.d}" fill="${c.ink}"/>
  <path d="${b.d}" fill="${c.accent}"/>
</svg>
`
}

function icon(c, id, bg, border) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="256" height="256" fill="none" role="img" aria-label="Mock Interview">
  <title>Mock Interview</title>
  <rect width="64" height="64" rx="14" fill="${bg}"/>
  <rect x="0.75" y="0.75" width="62.5" height="62.5" rx="13.25" fill="none" stroke="${border}" stroke-opacity="0.14" stroke-width="1.5"/>
  <g transform="translate(9 6) scale(0.56)">
  ${mark(id, c)}
  </g>
</svg>
`
}

mkdirSync(new URL('../public/brand/', import.meta.url), { recursive: true })
const out = (f, s) => writeFileSync(new URL('../public/brand/' + f, import.meta.url), s)
out('mock-interview-logo.svg', logo(light, 'm1'))
out('mock-interview-logo-light.svg', logo(dark, 'm2'))
out('mock-interview-icon.svg', icon(light, 'm3', '#FFFFFF', '#111827'))
writeFileSync(new URL('../public/favicon.svg', import.meta.url), icon(light, 'm4', '#FFFFFF', '#111827'))
console.log('logos written')

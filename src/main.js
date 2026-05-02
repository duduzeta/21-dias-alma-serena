import './style.css'
import { dias } from './data.js'

const app = document.querySelector('#app')
let currentDia = null
let keyHandler = null
let navDirection = 'right' // track swipe/arrow direction for animation

// Theme
function getTheme() {
  const stored = localStorage.getItem('alma-serena-theme')
  if (stored) return stored
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}
function setTheme(theme) {
  localStorage.setItem('alma-serena-theme', theme)
  document.documentElement.classList.toggle('dark', theme === 'dark')
}
function toggleTheme() {
  setTheme(getTheme() === 'dark' ? 'light' : 'dark')
  if (currentDia) renderDia(currentDia, 'none')
  else renderHome()
}
setTheme(getTheme())

// Progress
function getCompleted() {
  try { return JSON.parse(localStorage.getItem('alma-serena-completed') || '[]') }
  catch { return [] }
}
function markCompleted(dia) {
  const c = getCompleted()
  if (!c.includes(dia)) { c.push(dia); localStorage.setItem('alma-serena-completed', JSON.stringify(c)) }
}
function unmarkCompleted(dia) {
  localStorage.setItem('alma-serena-completed', JSON.stringify(getCompleted().filter(d => d !== dia)))
}
function isCompleted(dia) { return getCompleted().includes(dia) }

// Completion messages
const completionMessages = [
  { title: "Dia vivido.", body: "Você deu mais um passo em direção a si mesmo. Descanse, absorva o que sentiu, e volte amanhã com o coração aberto." },
  { title: "Presença cultivada.", body: "Cada dia é uma semente. Você plantou a sua hoje. Agora deixe a noite fazer o resto. Até amanhã." },
  { title: "Mais um passo.", body: "Não existe pressa nessa jornada. O que importa é que você esteve aqui, presente. Tenha um excelente dia." },
  { title: "Dia concluído.", body: "A transformação acontece devagar, em silêncio. Confie no processo. Nos vemos amanhã." },
  { title: "Bem feito.", body: "Você escolheu estar presente hoje. Isso já é muito. Leve essa energia para o resto do seu dia." },
]

function getCompletionMessage(dia) {
  if (dia === 21) {
    return {
      title: "Jornada completa.",
      body: "21 dias. Você chegou até aqui. O que começou como um desafio agora é parte de quem você é. Leve essa presença para todos os dias que virão.",
      isFinal: true,
    }
  }
  return completionMessages[dia % completionMessages.length]
}

// Theme toggle button (fixed position)
const themeBtn = `
  <button id="theme-toggle" class="fixed top-6 right-6 z-50 text-muted-foreground hover:text-foreground transition-colors cursor-pointer p-2 rounded-full bg-card border border-border shadow-sm" title="Alternar tema">
    <svg id="icon-sun" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="hidden"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
    <svg id="icon-moon" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="hidden"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
  </button>
`

function bindThemeToggle() {
  const btn = document.getElementById('theme-toggle')
  const sun = document.getElementById('icon-sun')
  const moon = document.getElementById('icon-moon')
  const isDark = getTheme() === 'dark'
  sun.classList.toggle('hidden', !isDark)
  moon.classList.toggle('hidden', isDark)
  btn.addEventListener('click', toggleTheme)
}

// Completion overlay
function showCompletion(dia) {
  const msg = getCompletionMessage(dia)
  const overlay = document.createElement('div')
  overlay.className = 'completion-overlay fixed inset-0 z-[100] bg-background/80 flex items-center justify-center px-6'
  overlay.innerHTML = `
    <div class="completion-card bg-card border border-border rounded-lg p-8 max-w-sm w-full text-center shadow-lg">
      <div class="mx-auto w-14 h-14 rounded-full bg-success/15 flex items-center justify-center mb-5">
        <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-success animate-check"><path d="M20 6 9 17l-5-5"/></svg>
      </div>
      <h2 class="font-serif text-2xl text-foreground mb-3">${msg.title}</h2>
      <p class="text-foreground/70 text-base leading-relaxed mb-6">${msg.body}</p>
      ${msg.isFinal ? `
        <button id="completion-home" class="w-full py-3 rounded-lg text-base font-serif bg-primary text-primary-foreground hover:opacity-90 transition-all cursor-pointer btn-check">Voltar ao início</button>
      ` : `
        <div class="space-y-3">
          ${dia < 21 ? `<button id="completion-next" class="w-full py-3 rounded-lg text-base font-serif bg-primary text-primary-foreground hover:opacity-90 transition-all cursor-pointer btn-check">Dia ${dia + 1}</button>` : ''}
          <button id="completion-close" class="w-full py-2 rounded-lg text-sm font-serif text-muted-foreground hover:text-foreground transition-all cursor-pointer">Fechar</button>
        </div>
      `}
    </div>
  `
  document.body.appendChild(overlay)

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) dismissCompletion(overlay)
  })
  document.getElementById('completion-next')?.addEventListener('click', () => {
    dismissCompletion(overlay)
    navDirection = 'right'
    renderDia(dia + 1, 'right')
  })
  document.getElementById('completion-close')?.addEventListener('click', () => dismissCompletion(overlay))
  document.getElementById('completion-home')?.addEventListener('click', () => {
    dismissCompletion(overlay)
    renderHome()
  })
}

function dismissCompletion(overlay) {
  overlay.style.opacity = '0'
  overlay.style.transition = 'opacity 0.25s ease'
  setTimeout(() => overlay.remove(), 250)
}

// Render home
function renderHome() {
  currentDia = null
  cleanupKeys()
  const completed = getCompleted()

  app.innerHTML = `
    ${themeBtn}
    <div class="h-dvh flex flex-col items-center justify-center px-6">
      <header class="text-center mb-10 animate-slide-up">
        <h1 class="font-serif text-3xl md:text-4xl text-foreground mb-2">21 Dias</h1>
        <p class="text-muted-foreground text-base md:text-lg max-w-md mb-4">Uma jornada de transformação interior.<br>Escolha o seu dia.</p>
        <p class="text-muted-foreground text-sm">Baseado no livro <a href="https://www.amazon.com.br/Alma-Serena-CONSCI%C3%8ANCIA-paternidade-medita%C3%A7%C3%A3o-ebook/dp/B0GH2CY1JH" target="_blank" rel="noopener" class="text-primary underline underline-offset-2 hover:opacity-80">Alma Serena</a> por <a href="https://www.linkedin.com/in/rodrigo-lasmar-02891217b?originalSubdomain=br" target="_blank" rel="noopener" class="text-primary underline underline-offset-2 hover:opacity-80">Rodrigo Lasmar</a></p>
      </header>

      <div class="grid grid-cols-7 gap-2 md:gap-3 max-w-sm w-full">
        ${dias.map((d, i) => {
          const done = completed.includes(d.dia)
          return `
            <button
              data-dia="${d.dia}"
              class="day-btn aspect-square flex items-center justify-center rounded-lg border text-base md:text-lg font-serif shadow-sm cursor-pointer animate-scale-in stagger-${Math.min(Math.floor(i / 7) + 1, 6)} ${
                done
                  ? 'bg-success-muted border-success-border text-success'
                  : 'bg-card border-border text-foreground hover:bg-primary hover:text-primary-foreground hover:border-primary'
              }"
            >
              ${done ? '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>' : d.dia}
            </button>
          `
        }).join('')}
      </div>

      ${completed.length > 0 ? `
        <p class="mt-6 text-muted-foreground text-sm animate-fade-in stagger-4">${completed.length} de 21 dias vividos</p>
      ` : ''}
    </div>
  `

  bindThemeToggle()
  app.querySelectorAll('.day-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      navDirection = 'right'
      renderDia(parseInt(btn.dataset.dia), 'up')
    })
  })
}

function cleanupKeys() {
  if (keyHandler) { document.removeEventListener('keydown', keyHandler); keyHandler = null }
}

// direction: 'left' | 'right' | 'up' | 'none'
function renderDia(numero, direction = 'right') {
  currentDia = numero
  cleanupKeys()

  const d = dias[numero - 1]
  const done = isCompleted(numero)

  const slideClass = direction === 'none' ? '' :
    direction === 'left' ? 'animate-slide-right' :
    direction === 'up' ? 'animate-slide-up' :
    'animate-slide-left'

  app.innerHTML = `
    ${themeBtn}

    ${numero > 1 ? `<button id="nav-prev" class="nav-arrow fixed left-3 md:left-6 top-1/2 -translate-y-1/2 z-40 w-11 h-11 rounded-full bg-card border border-border shadow-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary cursor-pointer">
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
    </button>` : ''}
    ${numero < 21 ? `<button id="nav-next" class="nav-arrow fixed right-3 md:right-6 top-1/2 -translate-y-1/2 z-40 w-11 h-11 rounded-full bg-card border border-border shadow-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary cursor-pointer">
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
    </button>` : ''}

    <div class="h-dvh flex flex-col px-14 md:px-20 py-6 max-w-2xl mx-auto overflow-hidden ${slideClass}">
      <header class="flex items-center mb-4 shrink-0">
        <button id="voltar" class="text-muted-foreground hover:text-foreground text-base flex items-center gap-1.5 cursor-pointer transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          Home
        </button>
      </header>

      <div class="flex-1 overflow-y-auto min-h-0 scroll-smooth">
        <div class="mb-5">
          <div class="flex items-center gap-2 mb-1">
            <p class="text-primary font-mono text-sm uppercase tracking-widest">Dia ${numero}</p>
            ${done ? '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="text-success"><path d="M20 6 9 17l-5-5"/></svg><span class="text-success text-xs font-serif italic">concluído</span>' : ''}
          </div>
          <h1 class="font-serif text-2xl md:text-3xl text-foreground">${d.titulo}</h1>
        </div>

        <blockquote class="border-l-2 border-primary pl-4 mb-6 ${direction !== 'none' ? 'animate-fade-in stagger-1' : ''}">
          <p class="font-serif italic text-foreground/90 text-lg">"${d.frase.texto}"</p>
          <cite class="text-muted-foreground text-base mt-2 block not-italic">— ${d.frase.autor}</cite>
        </blockquote>

        <div class="space-y-4">
          <section class="bg-card border border-border rounded-lg p-4 shadow-sm ${direction !== 'none' ? 'animate-slide-up stagger-2' : ''}">
            <h2 class="font-serif text-xl text-foreground flex items-center gap-2 mb-3">
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-primary shrink-0"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
              Meditação <span class="text-muted-foreground text-xs font-sans font-normal">(5 min)</span>
            </h2>
            <p class="text-foreground/70 text-sm leading-relaxed">${d.meditacao}</p>
          </section>

          <section class="bg-card border border-border rounded-lg p-4 shadow-sm ${direction !== 'none' ? 'animate-slide-up stagger-3' : ''}">
            <h2 class="font-serif text-xl text-foreground flex items-center gap-2 mb-3">
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-primary shrink-0"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
              Escrita <span class="text-muted-foreground text-xs font-sans font-normal">(10 min)</span>
            </h2>
            <p class="text-foreground/70 text-sm leading-relaxed">${d.escrita}</p>
          </section>

          <section class="bg-card border border-border rounded-lg p-4 shadow-sm ${direction !== 'none' ? 'animate-slide-up stagger-4' : ''}">
            <h2 class="font-serif text-xl text-foreground flex items-center gap-2 mb-3">
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-primary shrink-0"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
              Movimento <span class="text-muted-foreground text-xs font-sans font-normal">(20 min)</span>
            </h2>
            <p class="text-foreground/70 text-sm leading-relaxed">${d.movimento}</p>
          </section>

          <section class="bg-muted rounded-lg p-4 ${direction !== 'none' ? 'animate-slide-up stagger-5' : ''}">
            <h2 class="font-serif text-xl text-foreground flex items-center gap-2 mb-3">
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-primary shrink-0"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/></svg>
              Reflexão final
            </h2>
            <p class="text-foreground/70 text-sm leading-relaxed italic">${d.reflexao}</p>
          </section>
        </div>

        <div class="mt-6 pb-4 ${direction !== 'none' ? 'animate-fade-in stagger-6' : ''}">
          <button id="toggle-check" class="btn-check w-full py-3 rounded-lg text-base font-serif cursor-pointer ${
            done
              ? 'bg-muted text-muted-foreground border border-border hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30'
              : 'bg-success text-success-foreground hover:opacity-90'
          }">
            ${done ? 'Desmarcar como concluído' : 'Marcar como concluído'}
          </button>
        </div>
      </div>
    </div>
  `

  bindThemeToggle()
  document.getElementById('voltar').addEventListener('click', renderHome)
  document.getElementById('nav-prev')?.addEventListener('click', () => renderDia(numero - 1, 'left'))
  document.getElementById('nav-next')?.addEventListener('click', () => renderDia(numero + 1, 'right'))
  document.getElementById('toggle-check').addEventListener('click', () => {
    if (isCompleted(numero)) {
      unmarkCompleted(numero)
      renderDia(numero, 'none')
    } else {
      markCompleted(numero)
      renderDia(numero, 'none')
      setTimeout(() => showCompletion(numero), 300)
    }
  })

  // Swipe
  let touchStartX = 0
  const container = app.querySelector('.overflow-y-auto')
  container.addEventListener('touchstart', (e) => { touchStartX = e.touches[0].clientX }, { passive: true })
  container.addEventListener('touchend', (e) => {
    const diff = e.changedTouches[0].clientX - touchStartX
    if (Math.abs(diff) > 60) {
      if (diff > 0 && numero > 1) renderDia(numero - 1, 'left')
      if (diff < 0 && numero < 21) renderDia(numero + 1, 'right')
    }
  }, { passive: true })

  // Arrow keys
  keyHandler = (e) => {
    if (e.key === 'ArrowLeft' && numero > 1) renderDia(numero - 1, 'left')
    if (e.key === 'ArrowRight' && numero < 21) renderDia(numero + 1, 'right')
    if (e.key === 'Escape') renderHome()
  }
  document.addEventListener('keydown', keyHandler)
}

renderHome()

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js'))
}

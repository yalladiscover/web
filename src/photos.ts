import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const inbound = [
  { x: '0vw', y: '120vh', r: 6 },
  { x: '110vw', y: '8vh', r: 10 },
  { x: '105vw', y: '42vh', r: 8 },
  { x: '-110vw', y: '12vh', r: -9 },
  { x: '-8vw', y: '125vh', r: 5 },
  { x: '115vw', y: '62vh', r: 12 },
  { x: '-108vw', y: '48vh', r: -11 },
  { x: '18vw', y: '130vh', r: -6 },
  { x: '-100vw', y: '72vh', r: -7 },
]

const outbound = inbound.map((_, index) => {
  const angle = (index / 9) * Math.PI * 2 - 0.55
  return {
    x: `${Math.cos(angle) * 128}vw`,
    y: `${Math.sin(angle) * 118}vh`,
    r: (index % 2 ? 22 : -18) + index * 2,
  }
})

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')

function setupMotion(section: HTMLElement, cards: HTMLElement[]) {
  const head = section.querySelector('.photos-head')
  const ctx = gsap.context(() => {
    gsap.set(cards, {
      x: (i) => inbound[i]?.x ?? 0,
      y: (i) => inbound[i]?.y ?? '80vh',
      rotation: (i) => inbound[i]?.r ?? 0,
      autoAlpha: 0,
    })
    if (head) gsap.set(head, { y: 28, autoAlpha: 0 })

    const timeline = gsap.timeline({
      defaults: { ease: 'power3.out' },
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: '+=155%',
        pin: true,
        scrub: 0.35,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate(self) {
          const rest = self.progress > 0.32 && self.progress < 0.68
          section.toggleAttribute('data-photos-live', rest)
        },
      },
    })

    if (head) timeline.to(head, { y: 0, autoAlpha: 1, duration: 0.22 }, 0)
    timeline.to(cards, {
      x: 0,
      y: 0,
      rotation: 0,
      autoAlpha: 1,
      duration: 0.5,
      stagger: { each: 0.022, from: 'start' },
    }, 0)
    timeline.to({}, { duration: 0.55 })
    timeline.to(cards, {
      x: (i) => outbound[i]?.x ?? '80vw',
      y: (i) => outbound[i]?.y ?? '80vh',
      rotation: (i) => outbound[i]?.r ?? 12,
      autoAlpha: 0,
      duration: 0.55,
      ease: 'power2.in',
      stagger: { each: 0.018, from: 'center' },
    })
    if (head) timeline.to(head, { y: -24, autoAlpha: 0, duration: 0.35, ease: 'power2.in' }, '<0.12')
  }, section)

  const refresh = () => ScrollTrigger.refresh()
  window.addEventListener('load', refresh)
  reduceMotion.addEventListener('change', refresh)
  if (import.meta.hot) import.meta.hot.dispose(() => {
    window.removeEventListener('load', refresh)
    ctx.revert()
    delete section.dataset.photosReady
  })
}

function setupLightbox(section: HTMLElement, cards: HTMLButtonElement[]) {
  const dialog = section.querySelector<HTMLDialogElement>('[data-lightbox]')
  const image = dialog?.querySelector<HTMLImageElement>('[data-lightbox-image]')
  const count = dialog?.querySelector<HTMLElement>('[data-lightbox-count]')
  if (!dialog || !image || !count || !cards.length) return
  document.body.append(dialog)

  const sources = cards.map((card) => card.querySelector('img')?.src).filter(Boolean) as string[]
  let index = 0
  let locked = false
  let wheel = 0
  let touchX = 0
  let touchY = 0

  const frame = (dir = 0) => {
    image.src = sources[index]
    count.textContent = `${index + 1} / ${sources.length}`
    const next = sources[(index + 1) % sources.length]
    const prev = sources[(index - 1 + sources.length) % sources.length]
    if (next) new Image().src = next
    if (prev) new Image().src = prev
    if (dir && !reduceMotion.matches) {
      image.animate(
        [{ opacity: 0.35, transform: `translateX(${dir * 36}px)` }, { opacity: 1, transform: 'none' }],
        { duration: 280, easing: 'cubic-bezier(.16,1,.3,1)' },
      )
    }
  }

  const go = (dir: number) => {
    if (locked || !dialog.open) return
    locked = true
    index = (index + dir + sources.length) % sources.length
    frame(dir)
    window.setTimeout(() => { locked = false }, 320)
  }

  const open = (start: number) => {
    if (!section.hasAttribute('data-photos-live') && !reduceMotion.matches) return
    index = start
    frame()
    if (!dialog.open) dialog.showModal()
  }

  cards.forEach((card, i) => card.addEventListener('click', () => open(i)))
  dialog.querySelector('[data-lightbox-close]')?.addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close()
  })
  dialog.addEventListener('wheel', (event) => {
    event.preventDefault()
    wheel += event.deltaY
    if (Math.abs(wheel) < 64) return
    go(wheel > 0 ? 1 : -1)
    wheel = 0
  }, { passive: false })
  document.addEventListener('keydown', (event) => {
    if (!dialog.open) return
    if (event.key === 'ArrowRight') go(1)
    if (event.key === 'ArrowLeft') go(-1)
  })
  dialog.addEventListener('touchstart', (event) => {
    const touch = event.changedTouches[0]
    touchX = touch.clientX
    touchY = touch.clientY
  }, { passive: true })
  dialog.addEventListener('touchmove', (event) => {
    const touch = event.changedTouches[0]
    if (Math.abs(touch.clientX - touchX) > Math.abs(touch.clientY - touchY)) event.preventDefault()
  }, { passive: false })
  dialog.addEventListener('touchend', (event) => {
    const touch = event.changedTouches[0]
    const dx = touch.clientX - touchX
    const dy = touch.clientY - touchY
    if (Math.abs(dx) < 42 || Math.abs(dx) < Math.abs(dy) * 1.15) return
    go(dx < 0 ? 1 : -1)
  })
}

function initPhotos() {
  const section = document.querySelector<HTMLElement>('[data-photos]')
  if (!section || section.dataset.photosReady) return
  section.dataset.photosReady = '1'
  const frames = [...section.querySelectorAll<HTMLElement>('.photos-grid figure')]
  const cards = [...section.querySelectorAll<HTMLButtonElement>('[data-photo-index]')]
  if (reduceMotion.matches) section.setAttribute('data-photos-live', '')
  else setupMotion(section, frames)
  setupLightbox(section, cards)
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initPhotos)
else initPhotos()

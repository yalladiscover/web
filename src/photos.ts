import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import './styles/gallery-motion.css'

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')

function setupGalleryMotion(section: HTMLElement, cards: HTMLButtonElement[]) {
  const photos = [...section.querySelectorAll<HTMLElement>('.photos-grid figure')]
  if (!photos.length) return

  gsap.registerPlugin(ScrollTrigger)
  const media = gsap.matchMedia()
  media.add('(prefers-reduced-motion: no-preference) and (min-height: 480px)', () => {
    section.setAttribute('data-photos-motion', '')

    const angle = (index: number) => (index / photos.length) * Math.PI * 2 - Math.PI / 3
    const flight = (offset: number) => ({
      x: (index: number) => `${Math.cos(angle(index) + offset) * 82}vw`,
      y: (index: number) => `${Math.sin(angle(index) + offset) * 76}svh`,
      rotation: (index: number) => Math.cos(angle(index) + offset) * 14,
      scale: 0.8,
      opacity: 0,
    })
    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: 'top 32%',
        end: 'clamp(bottom 94%)',
        scrub: 0.65,
      },
    })
    timeline.fromTo(photos, flight(0), {
      x: 0, y: 0, rotation: 0, scale: 1, opacity: 1,
      duration: 0.55,
      stagger: { amount: 0.18, from: 'edges' },
      ease: 'power2.out',
    }, 0)

    const showForKeyboard = () => {
      const trigger = timeline.scrollTrigger
      const focused = document.activeElement
      if (!trigger || !cards.some((card) => card === focused && card.matches(':focus-visible'))) return
      if (trigger.progress >= 0.72) return
      window.scrollTo({ top: trigger.start + (trigger.end - trigger.start) * 0.86, behavior: 'instant' })
      ScrollTrigger.update()
      timeline.progress(0.86)
    }
    section.addEventListener('focusin', showForKeyboard)

    return () => {
      section.removeEventListener('focusin', showForKeyboard)
      section.removeAttribute('data-photos-motion')
    }
  })
}

function setupLightbox(section: HTMLElement, cards: HTMLButtonElement[]) {
  const dialog = section.querySelector<HTMLDialogElement>('[data-lightbox]')
  const image = dialog?.querySelector<HTMLImageElement>('[data-lightbox-image]')
  const count = dialog?.querySelector<HTMLElement>('[data-lightbox-count]')
  if (!dialog || !image || !count || !cards.length) return
  document.body.append(dialog)

  const sources = cards.map((card) => card.dataset.photoSrc!)
  let index = 0
  let locked = false
  let wheel = 0
  let touchX = 0
  let touchY = 0

  const frame = (dir = 0) => {
    image.src = sources[index]
    image.alt = cards[index].querySelector('img')?.alt ?? ''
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

function setupClouds(section: HTMLElement) {
  const video = section.querySelector<HTMLVideoElement>('.photos-clouds video')
  if (!video || reduceMotion.matches) return
  const play = () => { video.play().catch(() => {}) }
  const observer = new IntersectionObserver(([entry]) => {
    if (entry?.isIntersecting) play()
    else video.pause()
  }, { threshold: 0.08 })
  observer.observe(section)
  play()
}

function initPhotos() {
  const section = document.querySelector<HTMLElement>('[data-photos]')
  if (!section || section.dataset.photosReady) return
  section.dataset.photosReady = '1'
  const cards = [...section.querySelectorAll<HTMLButtonElement>('[data-photo-src]')]
  setupClouds(section)
  setupLightbox(section, cards)
  setupGalleryMotion(section, cards)
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initPhotos)
else initPhotos()

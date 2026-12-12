import './photos'

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')

const coastPlane = document.querySelector<HTMLImageElement>('[data-coast-plane]')
const coast = coastPlane?.closest<HTMLElement>('.coast')
const heroContent = coast?.querySelector<HTMLElement>('.hero-content')
if (coastPlane && coast && heroContent) {
  let frameId = 0
  let progress: number | undefined
  let previousTime = 0

  const drawFlight = (time: number) => {
    frameId = 0
    const { top, width } = coast.getBoundingClientRect()
    const viewportHeight = window.innerHeight
    const planeWidth = Math.min(width * 0.58, viewportHeight * 0.68, 740)
    const startX = Math.min(width * 0.74, width - planeWidth / 2 - 12)
    const verticalOffset = Math.max(50, Math.min(width * 0.085, 114))
    const startY = Math.max(
      viewportHeight * 0.58,
      heroContent.getBoundingClientRect().bottom - top + planeWidth * 0.16,
    ) + verticalOffset
    const finishX = -planeWidth * 0.26
    const travel = startX - finishX
    const target = reduceMotion.matches ? 0 : Math.max(0, Math.min(1, -top / (viewportHeight * 0.72)))
    const elapsed = Math.min(time - previousTime, 32)
    previousTime = time

    if (progress === undefined || reduceMotion.matches || Math.abs(target - progress) < 0.001) {
      progress = target
    } else {
      progress += (target - progress) * (1 - Math.exp(-elapsed / 85))
      scheduleFlight()
    }

    const x = startX - travel * progress
    const y = startY - travel * progress * (0.22 + 0.13 * progress)
    const scale = 1 - progress * 0.5
    coastPlane.style.width = `${planeWidth}px`
    coastPlane.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${scale}) rotate(${progress * 4}deg)`
    coastPlane.style.opacity = String(Math.min(1, (1 - progress) / 0.2))
  }

  const scheduleFlight = () => {
    if (!frameId) frameId = requestAnimationFrame(drawFlight)
  }

  window.addEventListener('scroll', scheduleFlight, { passive: true })
  window.addEventListener('resize', scheduleFlight)
  reduceMotion.addEventListener('change', scheduleFlight)
  scheduleFlight()
}

const scenes = document.querySelectorAll<HTMLElement>('[data-scene]')
if (scenes.length) {
  let pending = false
  const draw = () => {
    pending = false
    const viewport = window.innerHeight
    for (const scene of scenes) {
      scene.toggleAttribute('data-flying', !reduceMotion.matches)
      if (reduceMotion.matches) {
        scene.style.removeProperty('--pass')
        scene.style.removeProperty('--pass-drop')
        continue
      }
      const bounds = scene.getBoundingClientRect()
      const progress = Math.max(0, Math.min(1, (viewport * .63 - bounds.top) / (viewport * .59 + bounds.height * .24)))
      const west = scene.dataset.scene === 'west'
      scene.style.setProperty('--pass', `${west ? 70 - 198 * progress : -115 + 175 * progress}vw`)
      const drop = Math.min(window.innerWidth * (west ? 0.4 : 0.34), west ? Infinity : 490)
      scene.style.setProperty('--pass-drop', `${progress * drop}px`)
    }
  }
  const schedule = () => { if (!pending) { pending = true; requestAnimationFrame(draw) } }
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule)
  reduceMotion.addEventListener('change', schedule)
  schedule()
}

const form = document.querySelector<HTMLElement>('[data-booking]')
if (form) {
  const select = form.querySelector<HTMLSelectElement>('[name=flight]')!
  const date = form.querySelector<HTMLInputElement>('[name=date]')!
  const guests = form.querySelector<HTMLInputElement>('[name=guests]')!
  const output = form.querySelector<HTMLOutputElement>('output')!
  const chat = form.closest('.booking')?.querySelector<HTMLAnchorElement>('[data-whatsapp-link]')
  date.min = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Cairo', dateStyle: 'short' }).format(new Date())
  const saved = new URLSearchParams(location.search)
  if ([...select.options].some((option) => option.value && option.value === saved.get('flight'))) select.value = saved.get('flight')!
  if (!date.value && saved.has('date')) date.value = saved.get('date')!
  if (saved.has('guests') && /^\d{1,2}$/.test(saved.get('guests')!)) guests.value = saved.get('guests')!

  const update = () => {
    const choice = select.selectedOptions[0]
    guests.max = choice?.dataset.limit || '12'
    const amount = Number(choice?.dataset.price)
    const currency = choice?.dataset.currency
    output.value = currency && amount > 0 && guests.validity.valid
      ? `${form.dataset.group}: ${new Intl.NumberFormat(document.documentElement.lang, { style: 'currency', currency }).format(amount * (choice.dataset.basis === 'guest' ? guests.valueAsNumber : 1))}`
      : ''
    if (chat) {
      const labels = [select, date, guests].map((field) => field.labels?.[0]?.firstChild?.textContent?.trim())
      const details = [select.value ? choice.textContent?.trim() : '', date.validity.valid ? date.value : '', guests.validity.valid ? guests.value : '']
      const message = [form.dataset.whatsappMessage, ...details.flatMap((value, index) => value ? [`${labels[index]}: ${value}`] : [])].join('\n')
      chat.href = `https://wa.me/${form.dataset.whatsapp}?text=${encodeURIComponent(message)}`
    }
    document.querySelectorAll<HTMLAnchorElement>('[data-language-link]').forEach((link) => {
      const target = new URL(link.href)
      for (const [key, value] of [['flight', select.value], ['date', date.value], ['guests', guests.value]]) {
        if (value && (key !== 'guests' || select.value || date.value)) target.searchParams.set(key, value)
        else target.searchParams.delete(key)
      }
      link.href = target.href
    })
  }
  form.addEventListener('input', update)
  update()
  form.hidden = false
}

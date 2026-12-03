import './photos'

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
const mobile = matchMedia('(max-width: 610px)')

const liveCount = document.querySelector<HTMLElement>('[data-live-count]')
if (liveCount) {
  let value = 7
  const show = (next: number) => {
    if (next === value) return
    const previous = value
    value = next
    const incoming = document.createElement('span')
    incoming.textContent = String(next)
    const outgoing = [...liveCount.children]
    if (reduceMotion.matches) {
      liveCount.replaceChildren(incoming)
      return
    }
    liveCount.append(incoming)
    const up = next >= previous
    outgoing.forEach((node) => node.animate(
      [{ transform: 'translateY(0)', opacity: 1 }, { transform: `translateY(${up ? '-120%' : '120%'})`, opacity: 0 }],
      { duration: 480, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' },
    ))
    incoming.animate(
      [{ transform: `translateY(${up ? '120%' : '-120%'})`, opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }],
      { duration: 480, easing: 'cubic-bezier(.16,1,.3,1)' },
    ).finished.finally(() => outgoing.forEach((node) => node.remove()))
  }
  const loop = () => {
    const roll = Math.random()
    const delta = roll < 0.58 ? 1 : roll < 0.78 ? 2 : -1
    show(Math.min(14, Math.max(4, value + delta)))
    window.setTimeout(loop, 5200 + Math.random() * 9000)
  }
  window.setTimeout(loop, 2600 + Math.random() * 2200)
}

const routeCount = document.querySelector<HTMLElement>('[data-route-count]')
const routeSummaries = [...document.querySelectorAll<HTMLElement>('[data-route-summary]')]
if (routeCount && 'IntersectionObserver' in window) {
  const explored = new Set<string>()
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      const id = (entry.target as HTMLElement).dataset.routeSummary
      if (!id || explored.has(id)) continue
      explored.add(id)
      routeCount.textContent = String(explored.size)
      if (!reduceMotion.matches) routeCount.animate(
        [{ transform: 'translateY(35%)', opacity: 0.25 }, { transform: 'translateY(0)', opacity: 1 }],
        { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' },
      )
      observer.unobserve(entry.target)
    }
  }, { threshold: 0.35 })
  routeSummaries.forEach((summary) => observer.observe(summary))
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

const form = document.querySelector<HTMLFormElement>('[data-booking]')
if (form) {
  const select = form.querySelector<HTMLSelectElement>('[name=flight]')!
  const date = form.querySelector<HTMLInputElement>('[name=date]')!
  const guests = form.querySelector<HTMLInputElement>('[name=guests]')!
  const output = form.querySelector<HTMLOutputElement>('output')!
  const chat = form.querySelector<HTMLAnchorElement>('[data-whatsapp-link]')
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
      const details = [select.value ? choice.textContent?.trim() : '', date.value, guests.value]
      const message = ['YALLA DISCOVER EGYPT', ...details.flatMap((value, index) => value ? [`${labels[index]}: ${value}`] : [])].join('\n')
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

  const spots = [...document.querySelectorAll<HTMLAnchorElement>('[data-spot]')]
  const summaries = [...document.querySelectorAll<HTMLElement>('[data-route-summary]')]
  if (spots.length) {
    const pick = (id: string, changeForm = false) => {
      spots.forEach((spot) => {
        if (spot.dataset.spot === id && !mobile.matches) spot.setAttribute('aria-current', 'true')
        else spot.removeAttribute('aria-current')
      })
      summaries.forEach((summary) => { summary.hidden = !mobile.matches && summary.dataset.routeSummary !== id })
      if (changeForm) {
        select.value = id
        update()
      }
    }
    const refresh = () => pick(select.value || spots[0]!.dataset.spot!)
    select.addEventListener('change', refresh)
    mobile.addEventListener('change', refresh)
    spots.forEach((spot) => spot.addEventListener('click', (event) => {
      if (mobile.matches || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || spot.hasAttribute('aria-current')) return
      event.preventDefault()
      pick(spot.dataset.spot!, true)
    }))
    refresh()
  }
}

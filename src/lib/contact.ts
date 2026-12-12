import { whatsapp, type Language } from './catalog'
import { copy } from './copy'

export const hotline = '+201119996995'
export const reservationWhatsApp = whatsapp || hotline.slice(1)

export function availabilityLink(language: Language, flight?: string) {
  const t = copy[language]
  const message = [t.availabilityMessage]
  if (flight) message.push(`${t.route}: ${flight}`)
  return `https://wa.me/${reservationWhatsApp}?text=${encodeURIComponent(message.join('\n'))}`
}

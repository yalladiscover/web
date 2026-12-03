export const languages = ['en', 'ru', 'de'] as const
export type Language = typeof languages[number]
export const isLanguage = (value: unknown): value is Language => languages.some((language) => language === value)

export type Flight = {
  id: string
  media: string
  spot: [number, number]
  name: Record<Language, string>
  summary: Record<Language, string>
  description: Record<Language, string>
  price?: { amount: number; currency: string; basis: 'aircraft' | 'guest' }
  flightMinutes?: number
  tripMinutes?: number
  maxGuests?: number
  departure?: Record<Language, string>
  pickup?: Record<Language, string>
  confirmed?: boolean
}

export const flightDirectories = { en: 'flights', ru: 'polety', de: 'rundfluege' }

const sampleFlights: Flight[] = [
  {
    id: 'el-gouna', media: 'real-el-gouna', spot: [24, 10],
    name: { en: 'El Gouna lagoons', ru: 'Лагуны Эль-Гуны', de: 'Lagunen von El Gouna' },
    summary: { en: 'Winding lagoons and the Red Sea coast.', ru: 'Извилистые лагуны и побережье Красного моря.', de: 'Geschwungene Lagunen und die Küste des Roten Meeres.' },
    description: {
      en: 'See the shapes that give El Gouna its character. Narrow waterways curve around sandy islands, with the open Red Sea on one side and the desert on the other.',
      ru: 'Рассмотрите с воздуха очертания Эль-Гуны. Узкие протоки огибают песчаные островки, за которыми с одной стороны открывается море, а с другой начинается пустыня.',
      de: 'Aus der Luft zeigen sich die Formen, die El Gouna prägen. Schmale Wasserarme winden sich um sandige Inseln. Auf der einen Seite liegt das offene Meer, auf der anderen die Wüste.',
    },
  },
  {
    id: 'hurghada-coast', media: 'coast', spot: [6, 48],
    name: { en: 'Hurghada coast', ru: 'Побережье Хургады', de: 'Küste von Hurghada' },
    summary: { en: 'The city shoreline and the open Red Sea.', ru: 'Городской берег и открытое Красное море.', de: 'Die Küste der Stadt und das offene Rote Meer.' },
    description: {
      en: 'Follow the coastline where the city meets the Red Sea. From above, bands of pale sand and shallow turquoise water give way to the deep blue offshore.',
      ru: 'Линия берега там, где город встречается с Красным морем. С высоты хорошо виден переход от светлого песка и бирюзовых отмелей к открытой синей воде.',
      de: 'Entlang der Küste trifft die Stadt auf das Rote Meer. Von oben geht der helle Sand in türkisfarbenes Flachwasser und schließlich in das tiefe Blau des offenen Meeres über.',
    },
  },
  {
    id: 'sahl-hasheesh', media: 'coast', spot: [38, 72],
    name: { en: 'Sahl Hasheesh bay', ru: 'Бухта Сахль-Хашиша', de: 'Bucht von Sahl Hasheesh' },
    summary: {
      en: 'The Red Sea shoreline around Sahl Hasheesh.',
      ru: 'Побережье Красного моря у Сахль-Хашиша.',
      de: 'Die Küste des Roten Meeres bei Sahl Hasheesh.',
    },
    description: {
      en: 'See the shoreline around Sahl Hasheesh from above. The operator confirms the flight path, duration and meeting details for your chosen date.',
      ru: 'Посмотрите с высоты на побережье у Сахль-Хашиша. Точный маршрут, длительность полёта и место встречи оператор подтвердит для выбранной даты.',
      de: 'Entdecken Sie die Küste bei Sahl Hasheesh aus der Luft. Flugroute, Dauer und Treffpunkt bestätigt der Veranstalter für Ihren Wunschtermin.',
    },
  },
]

export const flights = process.env.SKYFLY_LIVE === '1' ? sampleFlights.filter((flight) => flight.confirmed) : sampleFlights
export const gallery = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `gallery-${n}`)
export const flightPath = (language: Language, id: string) => `/${language}/${flightDirectories[language]}/${id}/`
export const whatsapp = (process.env.SKYFLY_WHATSAPP || '').replace(/\D/g, '')
export const isPreview = process.env.SKYFLY_LIVE !== '1'

export function localDate() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Cairo', dateStyle: 'short' }).format(new Date())
}

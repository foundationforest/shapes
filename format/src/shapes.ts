// The shapes from their files, given as data, and three answers (format/README.md says each one):
//   1. checkEntry: does this entry fit? And checkAnswer: does this one answer fit its field?
//   2. match: do these two answers of one field match?
//   3. ask: what does this market ask this role, and what does People ask?
// And two that need no file: checkHandshake, is this a handshake; and checkMessage, does this
// message's body fit? No check throws on an answer, a body or a handshake of any kind: each answers
// null or why, and match true or false. A field is as ask gives it, and the helpers take this package's
// own data; match and ask throw on the program's own mistake, each in its own words.
// Both entries use it: index.ts reads the files from a checkout, browser.ts takes them from a page. It
// imports nothing and makes no code from strings, so it runs where a content security policy forbids
// eval. Time zones are read through Intl, which every runtime has, and UTF-8 through TextDecoder, which
// browsers and Node have. Words for a screen, such as how an answer reads, are wording/'s, apart from
// the format.

/** The eight types: the questions any listing can answer. A field is one type with a name. */
export const FIELD_TYPES = ['text', 'choice', 'number', 'price', 'place', 'date', 'photo', 'link'] as const
export type FieldType = (typeof FIELD_TYPES)[number]

/** The units a number field may name: measures a program could convert. A count names none. */
export const UNITS = ['minutes', 'hours', 'days', 'years', 'centimetres', 'square-metres'] as const
export type Unit = (typeof UNITS)[number]

export const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const
export type Weekday = (typeof WEEKDAYS)[number]

/** The ways a date's input may open: days, which an app may offer to repeat each week, or from one day to another. */
export const WAYS = ['day', 'from-to'] as const
export type Way = (typeof WAYS)[number]

/** Where an input opens: a place's size, a date's way and whether it asks clock times, a number as a range, and a price per hour. */
export type Start = { radiusKm?: number; way?: Way; hours?: boolean; range?: boolean; per?: typeof HOUR }
/** The words a field asks with, for every role or for one. */
export type Words = { label?: string; question?: string; hint?: string; start?: Start }
/** A field's suggestions: how to ask for it. Never checked against an entry; any program may ignore them. */
export type Ask = Words & {
  as?: { [role: string]: Words }
  long?: true
  labels?: { [value: string]: string }
}

/** A field: one type with a name. Every key but ask is a rule, checked against each entry. */
export type Field = {
  type: FieldType
  /** A list of answers: from every role, or only from the roles it names. */
  several?: true | string[]
  /** The roles whose listings hold it. Left out: every role. */
  roles?: string[]
  when?: { [field: string]: string[] }
  /** For a choice: its own list, or the name of a shared list in lists.json. */
  values?: string[] | string
  unit?: Unit
  /** For a price: it may be per hour. Left out: always for the whole deal. */
  hourly?: true
  ask?: Ask
}
export type Fields = { [name: string]: Field }
export type Role = { role: string; listings: 'offers' | 'requests' }
/**
 * Live: needs no payment between people yet, is polished, and from now on only grows, on its rules.
 * Beta: works, at your own risk, and may still change in any way. A market goes from beta to live, never back.
 */
export type Status = 'live' | 'beta'
/** A market file, markets/<name>.json, as format/market.schema.json defines it. */
export type Market = {
  name: string
  summary: string
  description?: string
  status: Status
  icon?: string
  roles: Role[]
  listing: Fields
  preview?: string[]
  /** A suggestion: when a handshake makes sense here, in one line, for an app to show where people deal. */
  handshake?: string
}
/**
 * People's label: one word, no role and no slash, so no market's label, `<market>/<role>`, is ever it.
 * People is each person's one profile in no market, where they connect with people they know: trust is
 * about a person, not a role, so it lives here. It holds connections and reports, and nothing else.
 */
export const PEOPLE = 'people'
/** People as the directory holds it: its name and its words. */
export type People = { name: typeof PEOPLE; summary: string; description: string }
/** directory.json: People, and every market, with what a list of markets shows. */
export type Directory = { people: People; markets: Array<Pick<Market, 'name' | 'summary' | 'description' | 'status' | 'icon' | 'roles'>> }
/** lists.json: each shared list by name, each value with its English words. */
export type Lists = { [list: string]: { [value: string]: string } }
/**
 * The files the shapes are read from: directory.json, labels.json, lists.json, and each market
 * file the directory lists.
 */
export type Files = { directory: Directory; labels: string[]; lists: Lists; markets: Market[] }

const KINDS = ['listing', 'review', 'report', 'connection'] as const
/** The kinds of entry, each at `<kind>/<id>` in a profile's folder. */
export type Kind = (typeof KINDS)[number]
/** The kinds that fit only in a market profile, each with why. */
const MARKET_ONLY: { [kind in Kind]?: string } = {
  listing: 'a listing fits only in a market profile: it offers or requests as a role in a market',
  review: 'a review fits only in a market profile: ratings stay in a market, and are about skill',
}
/** The kinds that fit only in People, each with why. */
const PEOPLE_ONLY: { [kind in Kind]?: string } = {
  connection: 'a connection fits only in People: trust is about a person, not a role in a market',
}

/**
 * Whom a review, a report or a connection is about, and whom a handshake is for: a verified profile by its
 * profile id, or one with no verification by its folder id. Both are 32 bytes in base58 and look alike, so
 * the one key says which. An index counts by the profile id; a folder only stands in.
 */
export type Subject = { profileId: string } | { folder: string }
/**
 * A review's listing: the folder it is in, and its id there, the one segment after `listing/` in its
 * path. The subject's or the writer's own: a seller reviewing a buyer names the seller's listing.
 */
export type ListingAt = { folder: string; id: string }
/**
 * The name a handshake goes by in a review or a report: the bytes of the one its subject gave its writer.
 * Never a field of a market's, so no form asks it.
 */
export const HANDSHAKE = 'handshake'
/** What each kind holds that the app attaches, never a form: checked by checkEntry, and never in ask. */
const ATTACHED: { [kind in Kind]: readonly string[] } = {
  listing: [],
  review: ['subject', 'listing', HANDSHAKE],
  report: ['subject', HANDSHAKE],
  connection: ['subject'],
}

// How each type is written, for TypeScript programs.
/** One number as decimal text, or from one to another, either end left out for no limit. */
export type NumberValue = string | { from?: string; to?: string }
/** A price: one amount, for the whole deal, or per hour where its field is hourly. In a listing that may hold spots, for one spot. */
export type PriceValue = { amount: string; currency: string; per?: typeof HOUR }
/** The one thing a price may be per: only an hour compares across sellers. */
const HOUR = 'hour'
export type PlaceValue = { lat: string; lon: string; radiusKm: number }
/** A date answer: one day, weekdays every week, or from one day to another; with hours if wanted. */
export type DateValue = ({ on: string } | { every: Weekday[]; from?: string; to?: string } | { from: string; to: string }) & {
  start?: string
  end?: string
  zone?: string
}
/** The listing field the format knows by name for capacity: how many places an offer has, or how many people a request is for. */
const SPOTS = 'spots'

/**
 * The fields a person answers in each kind, wherever it fits, beyond a market's own listing fields: a
 * listing's title and contact, a review's score and words, a report's words, and in a connection none.
 * A market never lists title or contact, and adds nothing to the rest. What the app attaches is
 * ATTACHED's.
 */
export const SHARED: { [kind in Kind]: Fields } = {
  listing: {
    title: {
      type: 'text',
      ask: { label: 'Title', question: 'What is it, in a few words?', hint: "What someone would search for, such as Levi's 501 jeans or Tennis for beginners." },
    },
    contact: {
      type: 'text',
      ask: { label: 'Contact', question: 'How can people reach you outside Forest?', hint: 'A phone, a handle or an email. Anyone can read it, and the same contact on two profiles links them.' },
    },
  },
  review: {
    score: { type: 'number', ask: { label: 'Score', question: 'How did it go, from 1 to 10?' } },
    text: { type: 'text', ask: { label: 'Review', question: 'What would you tell others?', long: true } },
  },
  report: {
    text: { type: 'text', ask: { label: 'Report', question: 'What is fake or a scam about it?', long: true } },
  },
  connection: {},
}

/**
 * A title, shown whole on a card, in a message or in search: one line, not only spaces, of at most 60
 * characters, counted as characters, not code units, by the u flag.
 */
const LINE = { fits: /^(?=[^\r\n]*\S)[^\r\n]{1,60}$/u, takes: 'one line of at most 60 characters' }
/** Spots: one whole number from 0. */
const SPOTS_FITS = /^(0|[1-9][0-9]*)$/
const SPOTS_TAKES = 'one whole number from 0 as decimal text, such as "4", where "0" is full'
/** What a name the format knows takes beyond its type, by kind. */
const MEANS: { [kind in Kind]?: { [name: string]: { fits: RegExp; takes: string } } } = {
  listing: {
    title: LINE,
    [SPOTS]: { fits: SPOTS_FITS, takes: SPOTS_TAKES },
  },
  review: {
    score: { fits: /^(10(\.0)?|[1-9](\.[0-9])?)$/, takes: 'one number from "1" to "10" with at most one decimal, such as "8.5"' },
  },
}
/** What `key` takes beyond its type in a `kind` entry, when it is a name the format knows. */
const meansOf = (kind: Kind, key: string) => {
  const names = MEANS[kind]
  return names && Object.hasOwn(names, key) ? names[key] : undefined
}

/**
 * The names of a market's listing fields that matter first, after title and description, most needed
 * first: its preview, or else price, then its place fields, of those it has.
 */
export function previewOf(market: Market): string[] {
  const { listing } = market
  return market.preview ?? [...['price'].filter((name) => Object.hasOwn(listing, name)), ...Object.keys(listing).filter((name) => listing[name]!.type === 'place')]
}

/** A field as a market asks it of one role, or People asks it, every fallback applied: question 3's answer. */
export type Asked = Field & {
  name: string
  /** Two or three words for showing a value and for a filter: the role's label, or else the field's, or else its name in words. */
  label: string
  /** The role's question, or else the field's, or else its label. */
  question: string
  hint?: string
  /** Where the input opens, for a place, a date, a number and a price: the role's over the field's, over the type's own, key by key. */
  start?: Start
  /** For a price in a listing by a role spots is for: the price is for one spot, and wording/'s read says each. */
  each?: true
  /** For a choice: each value, with how it reads. */
  choices?: Array<{ value: string; label: string }>
  /** How an answer is written, in plain words, as checkEntry says it. */
  takes: string
}
/** A field with its name, as ask gives it and as match takes it. */
export type Named = Field & { name: string }
/** The day to compare in, as YYYY-MM-DD: today by default, in the program's own zone. */
export type Options = { today?: string }

export type Shapes = {
  /** directory.json, as the checkout holds it. */
  directory: Directory
  /**
   * labels.json, as the checkout holds it: every label there has ever been, people first, then each
   * `<market>/<role>` in the order added, those of markets renamed or gone included. It only grows.
   */
  labels: string[]
  /** lists.json, as the checkout holds it. */
  lists: Lists
  /** A market's file, or undefined when the directory lists no such market. */
  market(name: string): Market | undefined
  /**
   * Why `body` does not fit as a `kind` entry in a profile labelled `label`, `<market>/<role>` or
   * people: the first thing that does not, in plain words, or null when it fits. `files` is the list of
   * files the entry names beside its body, each `{ sha256, type, size }`; a photo names one of them. A
   * review's or a report's handshake is checked last.
   */
  checkEntry(label: string, kind: string, body: unknown, files?: unknown): string | null
  /**
   * Why `answer` is not one answer of `field`, as ask gives it, in a `kind` entry, a listing unless said, or
   * null when it is: in the words checkEntry uses for one answer of that field. Its type, and what a name
   * the format knows takes: a listing's title and spots, a review's score. Never several, when, a role's
   * rules, or whether a photo names one of the entry's files: those are the entry's. For a form checking an
   * answer as a person types it, and an index checking a search filter before match.
   */
  checkAnswer(field: Named, answer: unknown, kind?: string): string | null
  /**
   * The fields a profile labelled `label` answers in a `kind` entry, a listing unless said, in order, each
   * with its type, its rules and its words, fallbacks applied. Never what the app attaches: a subject, a
   * listing or a handshake. Throws on a label or a kind that is not one, or a kind that does not fit in that
   * profile.
   */
  ask(label: string, kind?: string): Asked[]
  /**
   * Whether two answers of `field` match, as format/README.md says for each type. `field` holds its name, as
   * ask gives it, since spots is known by its name; without one, match throws. `a` is the offer's and `b` the
   * request's, for a price and for spots. An answer left out matches anything; when both are given, one
   * that does not fit, as checkAnswer says, or more answers than the field takes, matches nothing. It
   * compares one field: how fields combine is each index's choice.
   */
  match(field: Named, a: unknown, b: unknown, options?: Options): boolean
}

/** A plain object, as JSON.parse makes one: never a list, a Date, a Map or an instance of a class. */
const isObject = (v: unknown): v is { [key: string]: unknown } => {
  if (typeof v !== 'object' || v === null) return false
  const proto = Object.getPrototypeOf(v)
  return proto === Object.prototype || proto === null
}
const has = (v: { [key: string]: unknown }, key: string) => Object.hasOwn(v, key)
/** Whether an object holds only these keys. */
const only = (v: { [key: string]: unknown }, keys: readonly string[]) => Object.keys(v).every((key) => keys.includes(key))
/** A list as words do it: "a", "a or b", "a, b or c"; and with and. */
const or = (items: string[], word = 'or') => (items.length > 1 ? `${items.slice(0, -1).join(', ')} ${word} ${items.at(-1)}` : items.join(''))
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** A field's name in words, such as "Foot length" for footLength. */
export const nameWords = (name: string) => capital(name.replace(/([a-z])([A-Z0-9])/g, '$1 $2').toLowerCase())

/** A field's answers as a list: one answer is never a list, so a list is several. */
const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : [value])
/** A field as one role writes it: several when it names that role, or every role. */
const forRole = (field: Field, role: string): Field => {
  if (!Array.isArray(field.several)) return field
  const { several, ...rest } = field
  return several.includes(role) ? { ...rest, several: true } : rest
}

/** Whether two values are the same: lists item by item, objects key by key. */
const equal = (a: unknown, b: unknown): boolean => {
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((item, i) => equal(item, b[i]))
  if (isObject(a)) {
    const keys = Object.keys(a)
    return isObject(b) && keys.length === Object.keys(b).length && keys.every((key) => has(b, key) && equal(a[key], b[key]))
  }
  return a === b
}
/** Whether no two items are the same. */
const distinct = (items: unknown[]): boolean => items.every((item, i) => items.findIndex((other) => equal(other, item)) === i)

// The types, as each is written.

const DECIMAL = /^-?(0|[1-9][0-9]*)(\.[0-9]+)?$/
const AMOUNT = /^(0|[1-9][0-9]*)(\.[0-9]+)?$/
const CURRENCY = /^[A-Z]{3}$/
const LAT = /^-?(90(\.0+)?|[1-8]?[0-9](\.[0-9]+)?)$/
const LON = /^-?(180(\.0+)?|(1[0-7][0-9]|[1-9]?[0-9])(\.[0-9]+)?)$/
const SHA256 = /^[0-9a-f]{64}$/
const LINK = /^https?:\/\/[^\s/?#]+([/?#]\S*)?$/
const DAY = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/
const TIME = /^([01][0-9]|2[0-3]):([0-5][0-9])$/
const ZONE = /^[A-Za-z][A-Za-z0-9_+-]*(\/[A-Za-z0-9_+-]+)*$/
const DAY_MS = 86_400_000

/** A day's number: days since 1970-01-01, or NaN for text that is not a day that exists. */
const dayNumber = (text: unknown): number => {
  const parts = typeof text === 'string' ? DAY.exec(text) : null
  if (!parts) return NaN
  const [year, month, day] = [Number(parts[1]), Number(parts[2]), Number(parts[3])]
  // setUTCFullYear, unlike Date.UTC, reads a year below 100 as itself.
  const date = new Date(0)
  date.setUTCFullYear(year, month - 1, day)
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date.getTime() / DAY_MS : NaN
}
/** A day number's weekday, 0 for Monday: 1970-01-01 was a Thursday. */
const weekdayOf = (n: number) => (((n + 3) % 7) + 7) % 7
/** A time of day's minutes since midnight. */
const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

/** Today's number, as the options give it or in the program's own zone. */
const todayOf = (options?: Options): number => {
  if (options?.today === undefined) {
    const now = new Date()
    const date = new Date(0)
    date.setUTCFullYear(now.getFullYear(), now.getMonth(), now.getDate())
    return date.getTime() / DAY_MS
  }
  const n = dayNumber(options.today)
  // Printed only as text: JSON.stringify throws on a bigint.
  if (Number.isNaN(n)) throw new Error(typeof options.today === 'string' ? `today is ${JSON.stringify(options.today)}, and takes a day as YYYY-MM-DD` : 'today takes a day as YYYY-MM-DD')
  return n
}

/**
 * A formatter for each zone this runtime knows, by its name in lower case, which Intl reads alike: text
 * that is no zone is never kept, and every spelling of one shares one, so whatever text comes, the cache
 * holds no more than the runtime's list of zones.
 */
const formats = new Map<string, Intl.DateTimeFormat>()
/** A formatter that gives the wall clock in `zone`, or null for a zone this runtime does not know. */
const clock = (zone: string): Intl.DateTimeFormat | null => {
  const name = zone.toLowerCase()
  let format = formats.get(name)
  if (format === undefined) {
    try {
      format = new Intl.DateTimeFormat('en-US', { timeZone: name, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
    } catch {
      return null
    }
    formats.set(name, format)
  }
  return format
}
/** Whether a zone is a name, never an offset, that this runtime's time zone database knows. */
const isZone = (zone: unknown): zone is string => typeof zone === 'string' && ZONE.test(zone) && clock(zone) !== null
/** How many minutes `zone` is ahead of UTC at the moment `at`, in milliseconds since 1970 in UTC. */
const offsetAt = (zone: string, at: number): number => {
  const parts: { [type: string]: number } = {}
  for (const part of clock(zone)!.formatToParts(new Date(at))) parts[part.type] = Number(part.value)
  const date = new Date(0)
  date.setUTCFullYear(parts.year!, parts.month! - 1, parts.day!)
  date.setUTCHours(parts.hour!, parts.minute!, parts.second!)
  return Math.round((date.getTime() - Math.floor(at / 1000) * 1000) / 60_000)
}
/**
 * The real moment a wall clock in `zone` shows `minutes` into day `n`. In an hour the clocks skip, the
 * time the clock would show with the offset before; in one they repeat, the first.
 */
const moment = (zone: string, n: number, minutes: number): number => {
  const local = n * DAY_MS + minutes * 60_000
  const before = offsetAt(zone, local - 12 * 3_600_000)
  const after = offsetAt(zone, local + 12 * 3_600_000)
  const fits = [before, after].filter((offset) => offsetAt(zone, local - offset * 60_000) === offset)
  return local - (fits.length ? Math.max(...fits) : before) * 60_000
}

/**
 * The most answers a field with several takes: match pairs each of one side's with each of the other's,
 * so a listing of thousands would hold every search that reads it. A choice takes each of its values
 * once at most, which may be more, such as every country a seller ships to: two choices compare at once.
 */
const MOST = 50
const mostOf = (field: Field, lists: Lists) => (field.type === 'choice' ? valuesOf(field, lists).length : MOST)

/** One answer of a field, as its type writes it. */
const fitsOne = (field: Field, v: unknown, lists: Lists): boolean => {
  switch (field.type) {
    case 'text':
      return typeof v === 'string'
    case 'choice':
      return typeof v === 'string' && valuesOf(field, lists).includes(v)
    case 'number':
      return isNumber(v)
    case 'price':
      return (
        isObject(v) &&
        only(v, ['amount', 'currency', 'per']) &&
        typeof v.amount === 'string' &&
        AMOUNT.test(v.amount) &&
        typeof v.currency === 'string' &&
        CURRENCY.test(v.currency) &&
        (!has(v, 'per') || (field.hourly === true && v.per === HOUR))
      )
    case 'place':
      return isPlace(v)
    case 'date':
      return isDate(v)
    case 'photo':
      return typeof v === 'string' && SHA256.test(v)
    case 'link':
      return typeof v === 'string' && LINK.test(v)
  }
}
const isNumber = (v: unknown): boolean => {
  if (typeof v === 'string') return DECIMAL.test(v)
  if (!isObject(v) || !only(v, ['from', 'to']) || !(has(v, 'from') || has(v, 'to'))) return false
  if (![v.from, v.to].every((end) => end === undefined || (typeof end === 'string' && DECIMAL.test(end)))) return false
  return !(Number(v.from) > Number(v.to))
}
const isPlace = (v: unknown): boolean =>
  isObject(v) &&
  only(v, ['lat', 'lon', 'radiusKm']) &&
  typeof v.lat === 'string' &&
  LAT.test(v.lat) &&
  typeof v.lon === 'string' &&
  LON.test(v.lon) &&
  Number.isSafeInteger(v.radiusKm) &&
  (v.radiusKm as number) >= 0
const isDate = (v: unknown): boolean => {
  if (!isObject(v) || !only(v, ['on', 'from', 'to', 'every', 'start', 'end', 'zone'])) return false
  // The days: one day; weekdays every week, from and to a day if wanted; or from one day to another, both ends held.
  if (has(v, 'on')) {
    if (has(v, 'from') || has(v, 'to') || has(v, 'every') || Number.isNaN(dayNumber(v.on))) return false
  } else {
    const every = has(v, 'every')
    // Weekdays first, so distinct compares only text.
    if (every && !(Array.isArray(v.every) && v.every.length > 0 && v.every.length <= WEEKDAYS.length && v.every.every((d) => (WEEKDAYS as readonly unknown[]).includes(d)) && distinct(v.every))) return false
    const [from, to] = [every && !has(v, 'from') ? -Infinity : dayNumber(v.from), every && !has(v, 'to') ? Infinity : dayNumber(v.to)]
    if (Number.isNaN(from) || Number.isNaN(to) || from > to) return false
  }
  // The hours: a start, or a start and an end, with the zone they are in; or none.
  if (!has(v, 'start')) return !has(v, 'end') && !has(v, 'zone')
  if (typeof v.start !== 'string' || !TIME.test(v.start) || !isZone(v.zone)) return false
  return !has(v, 'end') || (typeof v.end === 'string' && TIME.test(v.end) && v.end !== v.start)
}

/** A choice's values: its own list, or the shared list it names, in `lists`, lists.json. */
export const valuesOf = (field: Field, lists: Lists): string[] =>
  typeof field.values === 'string' ? Object.keys(Object.hasOwn(lists, field.values) ? lists[field.values]! : {}) : (field.values ?? [])
/**
 * How a choice's value reads: the field's label for it, or else its list's, or else its words, each
 * written as it reads inside a sentence, such as food banks, Spanish or XL; with a capital when it is
 * `first` in a list or alone, so a picker never shows a lower-case label.
 */
export const labelOf = (field: Field, value: string, lists: Lists, first = true): string => {
  const labels = field.ask?.labels
  const list = typeof field.values === 'string' && Object.hasOwn(lists, field.values) ? lists[field.values]! : undefined
  const words = labels && Object.hasOwn(labels, value) ? labels[value]! : list && Object.hasOwn(list, value) ? list[value]! : value.replaceAll('-', ' ')
  return first ? capital(words) : words
}

/** How a field's answer is written: a known name's own words when it has them, such as score's, or else its type's. */
const takesOf = (kind: Kind, key: string, field: Field, each: boolean): string => meansOf(kind, key)?.takes ?? takes(field, each)

/** How a field's answer is written, in words; a price for one spot when `each` says it is. */
const takes = (field: Field, each = false): string => {
  const one = (() => {
    switch (field.type) {
      case 'text':
        return 'text'
      case 'choice':
        return typeof field.values === 'string' ? `one of the values in the ${field.values} list` : `one of ${(field.values ?? []).join(', ')}`
      case 'number':
        return 'a number as decimal text, such as "2.5", or { from, to }: two such numbers, from no more than to, either left out for no limit that way'
      case 'price': {
        const what = field.hourly
          ? `{ amount, currency, per }: amount as decimal text, currency a code such as USD, and per "${HOUR}" for a price per hour, or left out for the whole deal`
          : '{ amount, currency }: amount as decimal text and currency a code such as USD, for the whole deal'
        return each ? `${what}; the amount is for one spot` : what
      }
      case 'place':
        return '{ lat, lon, radiusKm }: lat and lon as decimal text, and radiusKm in whole kilometres'
      case 'date':
        return '{ on }, { every, from, to } with from and to if wanted, or { from, to }: days as YYYY-MM-DD, from no later than to, every a list of weekdays, monday to sunday, all seven for hours on any day; and, if wanted, start, and end if wanted, as HH:MM, end not the same as start, with zone, a time zone by name such as Europe/Madrid'
      case 'photo':
        return 'the SHA-256 of one of the files the entry names, in lowercase hex'
      case 'link':
        return 'a web address, starting with https:// or http://'
    }
  })()
  const list = `a list of ${field.type === 'choice' ? 'one or more' : `one to ${MOST}`}, each different, each ${one}`
  if (Array.isArray(field.several)) return `from ${or(field.several)}, ${list}; from any other role, ${one}`
  return field.several ? list : one
}

// What the app attaches: a subject, a listing and a handshake, each spelled as the standards spell it
// (github.com/foundationforest/standards: hosts for entries and folders, conversations for signed text,
// keys for ids and the main key's signature). Read here with no import, so this file still imports
// nothing.

const BASE58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
/** BN254's scalar order: a profile id spells a number below it (keys' BN254_R). */
const BN254_R = 21888242871839275222246405745257275088548364400416034343698204186575808495617n
/**
 * The number 32 bytes in base58 spell, read big-endian, or null for text that is no 32 bytes. Base58 has
 * one spelling for each run of bytes, leading zero bytes as 1s, so a length of 32 is all there is to check.
 */
const id32 = (text: unknown): bigint | null => {
  if (typeof text !== 'string' || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(text)) return null
  let n = 0n
  for (const c of text) n = n * 58n + BigInt(BASE58.indexOf(c))
  const zeros = /^1*/.exec(text)![0].length
  return zeros + (n === 0n ? 0 : Math.ceil(n.toString(16).length / 2)) === 32 ? n : null
}
/** A folder id: a main key's public key, 32 bytes in base58 (hosts, Folders). */
const isFolderId = (v: unknown) => id32(v) !== null
/** A profile id: 32 bytes in base58 that spell a number below BN254's r (keys, The profile id). */
const isProfileId = (v: unknown) => {
  const n = id32(v)
  return n !== null && n < BN254_R
}
/** Whom `v` names, shaped as a subject: one key, profileId or folder. */
const isSubject = (v: unknown): v is Subject =>
  isObject(v) && Object.keys(v).length === 1 && (has(v, 'profileId') ? isProfileId(v.profileId) : has(v, 'folder') && isFolderId(v.folder))
/** The folder a subject names, when it names one: then a handshake's giver is there. */
const folderOf = (subject: unknown): string | undefined => (isSubject(subject) && 'folder' in subject ? subject.folder : undefined)
const SUBJECT_TAKES = 'one key: profileId, its profile id, for a verified profile, or folder, its folder id, for one with no verification; each 32 bytes in base58'
/** One path segment, as hosts writes one: a listing's id, its path listing/<id>. */
const SEGMENT = /^[a-z0-9][a-z0-9._-]{0,63}$/
const LISTING_TAKES = "{ folder, id }: the folder id the listing is in, and its id there, the one segment after listing/ in its path"
/** A listing named by where it is, as a review's listing and a message's are. */
const isListingAt = (v: unknown): v is ListingAt =>
  isObject(v) && only(v, ['folder', 'id']) && isFolderId(v.folder) && typeof v.id === 'string' && SEGMENT.test(v.id)

const BASE64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
/** Bytes from base64url without padding, in their one spelling, or null: no bit left over may be set. */
const fromBase64url = (text: unknown): Uint8Array | null => {
  if (typeof text !== 'string' || !/^[A-Za-z0-9_-]*$/.test(text) || text.length % 4 === 1) return null
  const bytes = new Uint8Array(Math.floor((text.length * 3) / 4))
  let [held, bits, at] = [0, 0, 0]
  for (const c of text) {
    held = (held << 6) | BASE64URL.indexOf(c)
    bits += 6
    if (bits >= 8) {
      bits -= 8
      bytes[at++] = held >> bits
      held &= (1 << bits) - 1
    }
  }
  return held === 0 ? bytes : null
}
/** The blocks of `bytes`, each its length in 4 bytes, big-endian, then its bytes, `count` of them and nothing after; or null. */
const blocksOf = (bytes: Uint8Array, count: number): Uint8Array[] | null => {
  const blocks: Uint8Array[] = []
  let at = 0
  for (let i = 0; i < count; i++) {
    if (at + 4 > bytes.length) return null
    const length = bytes[at]! * 2 ** 24 + (bytes[at + 1]! << 16) + (bytes[at + 2]! << 8) + bytes[at + 3]!
    at += 4
    if (at + length > bytes.length) return null
    blocks.push(bytes.subarray(at, at + length))
    at += length
  }
  return at === bytes.length ? blocks : null
}
/**
 * A global in browsers and Node, which ES2024's types, the browser entry's, do not hold. Made when the file
 * loads: a runtime without one fails there, not by refusing every handshake.
 */
declare const TextDecoder: new (label: 'utf-8', options: { fatal: true; ignoreBOM: true }) => { decode(bytes: Uint8Array): string }
/** Made once: it refuses what is not UTF-8, and keeps a byte order mark. */
const UTF8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
/** UTF-8 to text, strictly, or null. */
const utf8 = (bytes: Uint8Array): string | null => {
  try {
    return UTF8.decode(bytes)
  } catch {
    return null
  }
}
/** A value's canonical text, RFC 8785, for what JSON.parse gives: keys sorted by code unit, no spaces. */
const canonical = (v: unknown): string =>
  Array.isArray(v) ? `[${v.map(canonical).join(',')}]` : isObject(v) ? `{${Object.keys(v).sort().map((key) => `${JSON.stringify(key)}:${canonical(v[key])}`).join(',')}}` : JSON.stringify(v)
/** How long a main key's signature is: SLH-DSA-SHA2-128f's (keys' MAIN_SIGNATURE_LENGTH). */
const MAIN_SIGNATURE_LENGTH = 17_088
/**
 * The value of a handshake's signed text, as conversations frames it, or why it is none: three blocks,
 * the canonical text, an empty one and a main key's signature, 17,088 bytes, the text UTF-8 and an
 * object in its one spelling. The signature's length is read before the text, so an old handshake,
 * signed by an access key in 64 bytes, is refused as that.
 */
const signedValue = (bytes: Uint8Array): { [key: string]: unknown } | string => {
  const blocks = blocksOf(bytes, 3)
  if (!blocks || blocks[1]!.length !== 0 || blocks[2]!.length === 0) {
    return 'signed text: three blocks, each its length in 4 bytes then its bytes, the text, an empty one and a signature'
  }
  if (blocks[2]!.length !== MAIN_SIGNATURE_LENGTH) {
    return "a signature by its giver's main key, of 17,088 bytes: one by an access key, as an old handshake has, does not count"
  }
  const text = utf8(blocks[0]!)
  let value: unknown
  try {
    value = text === null ? undefined : JSON.parse(text)
  } catch {
    value = undefined
  }
  // Depth first, as hosts' parseCanonical checks it: canonical walks the whole value, and text nested
  // thousands deep would run it out of stack. hosts writes none deeper.
  return isObject(value) && !tooDeep(value, 0) && canonical(value) === text ? value : 'its text an object in canonical JSON, as hosts writes an entry\'s'
}
/**
 * The keys of a handshake's text, and nothing else: its own, handshake, keeps it apart from an entry
 * (path), an item (address) and a request (request). It names no key: the folder's main key signs it,
 * and that key's public key is the folder id.
 */
const HANDSHAKE_KEYS = ['v', 'folder', 'time', HANDSHAKE]
const HANDSHAKE_TAKES = "the bytes of a handshake, as signed, in base64url without padding: signed text of { v, folder, time, handshake }, v 1, folder the giver's folder id, time whole milliseconds since 1970, and handshake whom it is for, shaped as a subject, signed by the giver's main key"
/**
 * The longest a handshake can be: its blocks' lengths, 12 bytes; its longest text, 160 bytes, with
 * both ids 44 characters, the most 32 bytes take in base58, a profile id for whom it is for, and the
 * largest time, 16 digits; and its signature. 17,260 bytes, 23,014 characters in base64url. Anything
 * longer is refused before it is decoded, so a check never reads more than a handshake can hold.
 */
const HANDSHAKE_MOST = { bytes: 17_260, characters: 23_014 }
const HANDSHAKE_LONG = `${HANDSHAKE} is longer than a handshake can be: at most 17,260 bytes, 23,014 characters in base64url`
/**
 * Why `value` is no handshake, or null when it is one, all but whether its signature checks: no longer
 * than a handshake can be, signed text with a main key's signature, whose value is { v: 1, folder,
 * time, handshake } and nothing else, for someone other than its giver, and from the subject's folder
 * where `subject` is a folder. `value` is its bytes, or them in base64url. Whether the signature checks, which keys' checkMain answers with
 * the folder id in its text and nothing else, whom it is for, and whether the giver's folder shows a
 * subject's profile id, are each index's.
 */
const handshakeWrong = (value: unknown, subject?: unknown): string | null => {
  if (value instanceof Uint8Array ? value.length > HANDSHAKE_MOST.bytes : typeof value === 'string' && value.length > HANDSHAKE_MOST.characters) return HANDSHAKE_LONG
  const bytes = value instanceof Uint8Array ? value : fromBase64url(value)
  if (!bytes) return `${HANDSHAKE} takes ${HANDSHAKE_TAKES}`
  const signed = signedValue(bytes)
  if (typeof signed === 'string') return `${HANDSHAKE} takes ${signed}`
  if (signed.v !== 1) return `${HANDSHAKE} is of a version this package does not know: v is 1`
  const fits =
    only(signed, HANDSHAKE_KEYS) &&
    isFolderId(signed.folder) &&
    Number.isSafeInteger(signed.time) &&
    (signed.time as number) >= 0 &&
    isSubject(signed[HANDSHAKE])
  if (!fits) return `${HANDSHAKE} takes ${HANDSHAKE_TAKES}`
  if (folderOf(signed[HANDSHAKE]) === signed.folder) return `${HANDSHAKE} is for its giver's own folder: a handshake is given to someone else`
  const from = folderOf(subject)
  if (from !== undefined && signed.folder !== from) return `${HANDSHAKE} is given by the subject: its folder is the subject's`
  return null
}
/**
 * Why `handshake` is no handshake, or null when it is one, all but whether its signature checks, as
 * checkEntry checks a review's or a report's: for an app to check one it is given before it keeps it.
 * `handshake` is its bytes as signed, or them in base64url without padding, as a review carries them.
 * Its signature checks with keys' checkMain: the folder id in its text as the public key, over the first
 * two blocks, and nothing else.
 */
export const checkHandshake = (handshake: Uint8Array | string): string | null => handshakeWrong(handshake)

/** hosts' object keys. */
const KEY = /^[a-z][a-zA-Z0-9]{0,63}$/
/** Half of a surrogate pair alone: with the u flag, a whole pair is one character, and never matches. */
const LONE = /[\uD800-\uDFFF]/u
/**
 * Whether `v` is JSON as hosts narrows it, which hosts refuses to store otherwise: text with no half of a
 * surrogate pair alone, whole numbers within 2^53, lists with no holes, plain objects with keys as hosts
 * spells them; never undefined or anything else. hosts also stops at 16 deep, which no answer that fits
 * reaches, and a handshake not yet read or a message's body may: tooDeep checks that first, so this walk
 * ends. An object found narrow is not read again, so one held many times costs one reading.
 */
const isNarrow = (v: unknown, read = new Set<object>()): boolean => {
  if (v === null || typeof v === 'boolean') return true
  if (typeof v === 'number') return Number.isSafeInteger(v)
  if (typeof v === 'string') return !LONE.test(v)
  if (!Array.isArray(v) && !isObject(v)) return false
  if (read.has(v)) return true
  if (Array.isArray(v)) {
    for (let i = 0; i < v.length; i++) if (!(i in v) || !isNarrow(v[i], read)) return false
  } else if (!Object.entries(v).every(([key, inner]) => KEY.test(key) && isNarrow(inner, read))) return false
  read.add(v)
  return true
}
const NARROW = 'JSON as hosts stores it: text with no half of a surrogate pair alone, whole numbers within 2^53, lists with no holes, plain objects, nothing undefined'
/** How deep hosts nests a signed text: its top object is 0 deep, and anything below 16 is refused. */
const MAX_DEPTH = 16
/**
 * Whether `v`, `depth` deep as hosts counts it, nests deeper than MAX_DEPTH. It walks only lists and plain
 * objects, as JSON.parse makes, and an object again only where it is deeper than it was found to fit: so
 * a value that holds itself stops at MAX_DEPTH, as hosts' own check does, and one that holds an object many
 * times costs its objects at most 17 times each, not its paths.
 */
const tooDeep = (v: unknown, depth: number, fits = new Map<object, number>()): boolean => {
  if (depth > MAX_DEPTH) return true
  if (!Array.isArray(v) && !isObject(v)) return false
  if (depth <= (fits.get(v) ?? -1)) return false
  if (Object.values(v).some((inner) => tooDeep(inner, depth + 1, fits))) return true
  fits.set(v, depth)
  return false
}

/** Why `kind` is not a kind of entry, or null: without printing it when it is not text, which a template cannot. */
const kindWrong = (kind: unknown): string | null =>
  (KINDS as readonly unknown[]).includes(kind) ? null : `${typeof kind === 'string' ? `${kind} is not a kind of entry` : 'the kind is not text'}: the kinds are ${or([...KINDS], 'and')}`
/**
 * Why `v` is not one answer of `field` in a `kind` entry, or null, in checkEntry's words for one answer: a
 * name the format knows takes what it says, any other field its type; then JSON as hosts stores it. Never
 * several, when or roles, which are an entry's, nor whether a photo names one of its files. `field` holds
 * its name, and `each` where ask gives it.
 */
const answerWrong = (kind: Kind, field: Named & { each?: boolean }, v: unknown, lists: Lists): string | null => {
  const means = meansOf(kind, field.name)
  if (means) {
    if (typeof v !== 'string' || !means.fits.test(v)) return `${field.name} takes ${means.takes}`
  } else if (!fitsOne(field, v, lists)) {
    const { several: _several, ...one } = field
    return `${field.name} takes ${takes(one, field.each === true)}`
  }
  // An answer that fits is a few keys deep at most, so this walk ends.
  return isNarrow(v) ? null : `${field.name} is not ${NARROW}`
}

// What a message's body holds: conversations signs a message, { v, address, folder, key, time, body,
// files? }, with any body; this says what two apps put in it, so each reads the other's.

/**
 * A message's body: any of these, and fields a reader does not know, which it skips. A proof is
 * verifiers', as they write one for one reader; files are the message's own, never in its body.
 */
export type MessageBody = {
  /** What the writer wrote. */
  text?: string
  /** A place, as the place type writes one: where to meet, or where the writer is. */
  place?: PlaceValue
  /** The listing the message is about, as a review names one. */
  listing?: ListingAt
  /** A handshake the writer gives the reader: its bytes as signed, in base64url without padding. */
  handshake?: string
  /** The writer asks the reader to connect in People. */
  connect?: true
  /** A facts proof made for the reader, as verifiers writes one, such as one showing the writer's name. */
  factsProof?: { [key: string]: unknown }
  /** A verification proof made for the reader, as verifiers writes one. */
  verificationProof?: { [key: string]: unknown }
  [key: string]: unknown
}
/** The proofs verifiers makes for one reader, each a body field as verifiers writes it. */
const PROOFS = ['factsProof', 'verificationProof']
/** A body's field is 2 deep where conversations signs it: the message is 0 deep, and its body 1. */
const FIELD_DEPTH = 2

/**
 * Why `body` does not fit as a message's body, or null when it fits: the first thing that does not, in
 * plain words, as far as needs no key, so nothing passes that conversations cannot sign. Each other field
 * it knows as MessageBody says, in the body's order; then the body as hosts stores it, fields it does not
 * know included, no deeper than conversations signs; then a handshake, last, as checkHandshake checks
 * one. Of a proof it checks only that it is an object holding its version as text: verifiers checks the
 * rest, version by version. On a body of one field, it says whether that field fits, so a reader can skip
 * one that does not. Whether the message counts, whom a handshake is from and for, and whether a proof
 * holds, are the reader's app's.
 */
export function checkMessage(body: unknown): string | null {
  if (!isObject(body)) return "a message's body is an object of its fields"
  for (const [key, value] of Object.entries(body)) {
    if (key === 'text' && typeof value !== 'string') return 'text takes text'
    if (key === 'place' && !isPlace(value)) return `place takes ${takes({ type: 'place' })}`
    if (key === 'listing' && !isListingAt(value)) return `listing takes ${LISTING_TAKES}`
    // true says yes in one way, and leaving connect out asks nothing.
    if (key === 'connect' && value !== true) return 'connect takes true, and nothing else: leave it out to ask nothing'
    // Every version of a proof holds its version as text; one wrapped twice, { factsProof: { factsProof } }, does not.
    if (PROOFS.includes(key) && !(isObject(value) && typeof value.version === 'string')) {
      return `${key} takes a proof as verifiers writes one: an object that holds its version as text, put in the body as verifiers gives it`
    }
  }
  for (const [key, value] of Object.entries(body)) {
    if (!KEY.test(key)) return `${JSON.stringify(key)} is no field name as hosts spells a key: a lowercase letter, then letters and digits, at most 64`
    // Depth first: it stops, where a value that holds itself would not.
    if (tooDeep(value, FIELD_DEPTH)) return `${key} is nested deeper than conversations signs: at most 16 deep, counted from the message, whose body is 1 deep`
    if (!isNarrow(value)) return `${key} is not ${NARROW}`
  }
  return has(body, HANDSHAKE) ? handshakeWrong(body[HANDSHAKE]) : null
}

// Question 2: do two answers match?

const EARTH_KM = 6371.0088
const radians = (degrees: string) => (Number(degrees) * Math.PI) / 180
/** Whether two places meet: two circles that touch. */
const placesMeet = (a: PlaceValue, b: PlaceValue): boolean => {
  const [lat1, lat2] = [radians(a.lat), radians(b.lat)]
  const h = Math.sin((lat2 - lat1) / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin((radians(b.lon) - radians(a.lon)) / 2) ** 2
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h))) <= a.radiusKm + b.radiusKm
}
/** Whether two number answers overlap, a missing end limiting nothing. */
const numbersMeet = (a: NumberValue, b: NumberValue): boolean => {
  const span = (v: NumberValue) => (typeof v === 'string' ? [Number(v), Number(v)] : [v.from === undefined ? -Infinity : Number(v.from), v.to === undefined ? Infinity : Number(v.to)])
  const [[a1, a2], [b1, b2]] = [span(a), span(b)]
  return a1! <= b2! && b1! <= a2!
}

/** A date answer's first and last day numbers, an end left out as no limit. */
const daysOf = (v: DateValue): [number, number] =>
  'on' in v ? [dayNumber(v.on), dayNumber(v.on)] : [v.from === undefined ? -Infinity : dayNumber(v.from), v.to === undefined ? Infinity : dayNumber(v.to)]
/** A span of real time, [from, to) in milliseconds since 1970 in UTC; a start alone, from equal to to. */
type Span = [number, number]
/**
 * An answer's spans of real time on each of its days from day `first` to day `last`. With hours, each
 * day from its start, to its end, the next day when the end is before the start, or that moment alone;
 * with none, the whole day, in `zone` when given, else as plain days.
 */
const spansOf = (v: DateValue, first: number, last: number, zone: string | undefined): Span[] => {
  const [lo, hi] = daysOf(v)
  const spans: Span[] = []
  for (let n = Math.max(first, lo); n <= Math.min(last, hi); n++) {
    if ('every' in v && !v.every.includes(WEEKDAYS[weekdayOf(n)]!)) continue
    if (v.start !== undefined) {
      const start = moment(v.zone!, n, minutesOf(v.start))
      const end = v.end === undefined ? start : moment(v.zone!, v.end < v.start ? n + 1 : n, minutesOf(v.end))
      spans.push([start, end])
    } else {
      spans.push(zone === undefined ? [n * DAY_MS, (n + 1) * DAY_MS] : [moment(zone, n, 0), moment(zone, n + 1, 0)])
    }
  }
  return spans
}
/** Whether two spans share a moment: a start alone inside the other, or the same start alone. */
const overlap = ([a1, a2]: Span, [b1, b2]: Span): boolean => {
  if (a1 === a2 && b1 === b2) return a1 === b1
  if (a1 === a2) return b1 <= a1 && a1 < b2
  if (b1 === b2) return a1 <= b1 && b1 < a2
  return Math.max(a1, b1) < Math.min(a2, b2)
}
/**
 * Whether two date answers share a real moment. Each is turned into spans of real time through its zone;
 * an answer with no hours has no zone, and its days are read in the other's. Over the days both may hold,
 * with two on each side for zones and hours past midnight, each day is compared; when those days are more
 * than three weeks, or endless, the week of `today` among them stands for all.
 */
const datesMeet = (a: DateValue, b: DateValue, today: number): boolean => {
  const [[a1, a2], [b1, b2]] = [daysOf(a), daysOf(b)]
  const [lo, hi] = [Math.max(a1, b1), Math.min(a2, b2)]
  if (lo - hi > 4) return false
  let [first, last] = [lo - 2, hi + 2]
  if (!(hi - lo <= 21)) {
    let monday = Math.max(today - weekdayOf(today), lo)
    if (monday + 6 > hi) monday = hi - 6
    ;[first, last] = [monday - 2, monday + 8]
  }
  const [zoneA, zoneB] = [a.zone ?? b.zone, b.zone ?? a.zone]
  const spansB = spansOf(b, first, last, zoneB)
  return spansOf(a, first, last, zoneA).some((span) => spansB.some((other) => overlap(span, other)))
}

// Question 3: what does a market ask a role, and what does People ask? Each type's own start, where its input opens.
// A price opens as a total, for the whole deal.
const OWN_START: { [type in FieldType]?: Start } = { place: { radiusKm: 5 }, date: { way: 'day', hours: false }, number: { range: false }, price: {} }

/** The shapes in `files`. */
export function fromFiles({ directory, labels, lists, markets: given }: Files): Shapes {
  const byName = new Map(given.map((market) => [market.name, market]))
  const markets = new Map(
    directory.markets.map(({ name }) => {
      const market = byName.get(name)
      if (!market) throw new Error(`the directory lists ${name}, but no markets/${name}.json was given`)
      return [name, market]
    }),
  )
  /** A kind's fields in a market, its own and the shared ones, in the order a form asks them; in People, the shared ones. */
  const fieldsOf = (market: Market | undefined, kind: Kind): Fields => (market !== undefined && kind === 'listing' ? { ...market.listing, ...SHARED.listing } : SHARED[kind])
  /**
   * The profile a label names and the kind, or why the label or the kind is not one, or the kind does not
   * fit in that profile. People, PEOPLE, has no market and no role.
   */
  const named = (label: unknown, kind: unknown): { market?: Market; role: string; kind: Kind } | string => {
    // Neither is printed unless it is text: a template throws on a symbol or an object with no prototype.
    if (typeof label !== 'string') return `the label is not text: ${PEOPLE}, or <market>/<role>`
    if (label === PEOPLE) return kindWrong(kind) ?? MARKET_ONLY[kind as Kind] ?? { role: '', kind: kind as Kind }
    const parts = label.split('/')
    if (parts.length !== 2) return `${label} is not a label: ${PEOPLE}, or <market>/<role>`
    const [name, role] = parts as [string, string]
    const market = markets.get(name)
    if (!market) return `${name} is not a market in the directory`
    const roles = market.roles.map((r) => r.role)
    if (!roles.includes(role)) return `${role} is not a role in ${name}: its roles are ${roles.join(', ')}`
    return kindWrong(kind) ?? PEOPLE_ONLY[kind as Kind] ?? { market, role, kind: kind as Kind }
  }
  /** Whether a listing by `role` may hold spots, and so its price is for one spot. */
  const holdsSpots = (market: Market, role: string): boolean => {
    const spots = Object.hasOwn(market.listing, SPOTS) ? market.listing[SPOTS] : undefined
    return spots !== undefined && (!spots.roles || spots.roles.includes(role))
  }

  return {
    directory,
    labels,
    lists,
    market: (name) => markets.get(name),

    checkEntry(label, kindName, body, files) {
      const profile = named(label, kindName)
      if (typeof profile === 'string') return profile
      const { market, role, kind } = profile
      if (!isObject(body)) return `a ${kind} is an object of its fields`
      if (kind !== 'listing' && !has(body, 'subject')) return `a ${kind} names its subject: ${SUBJECT_TAKES}`
      const fields = fieldsOf(market, kind)
      const each = kind === 'listing' && holdsSpots(market!, role)
      const fileNames = Array.isArray(files) ? files.map((file: unknown) => (isObject(file) ? file.sha256 : undefined)) : []
      for (const [key, value] of Object.entries(body)) {
        // What the app attaches, each as the standards spell it; a handshake last, below.
        if (ATTACHED[kind].includes(key)) {
          if (key === 'subject' && !isSubject(value)) return `subject takes ${SUBJECT_TAKES}`
          if (key === 'listing' && !isListingAt(value)) return `listing takes ${LISTING_TAKES}`
          continue
        }
        if (!has(fields, key)) return `a ${kind} in ${market ? market.name : 'People'} has no field ${key}`
        const field = kind === 'listing' ? forRole(fields[key]!, role) : fields[key]!
        if (field.roles && !field.roles.includes(role)) return `${key} is for listings by ${field.roles.join(' or ')}`
        // when: each field it names holds one of its values; a field with several, any of them.
        const when = Object.entries(field.when ?? {})
        const applies = when.every(([other, values]) => {
          const held = has(body, other) ? body[other] : undefined
          return listOf(held).some((v) => values.includes(v as string))
        })
        if (!applies) return `${key} is only for a ${kind} whose ${when.map(([other, values]) => `${other} is ${or(values)}`).join(', and whose ')}`
        // A name the format knows, such as score or spots, takes only what it says.
        const means = meansOf(kind, key)
        if (means) {
          if (typeof value !== 'string' || !means.fits.test(value)) return `${key} takes ${means.takes}`
          continue
        }
        // How many before reading any, then each answer's type before distinct compares them: distinct
        // walks a whole answer, and one that fits is a few keys deep at most.
        const answers = field.several === true ? value : [value]
        if (!Array.isArray(answers) || answers.length === 0 || answers.length > mostOf(field, lists) || !answers.every((v) => fitsOne(field, v, lists)) || !distinct(answers)) {
          return `${key} takes ${takes(field, each)}`
        }
        if (field.type === 'photo' && !answers.every((sha256) => fileNames.includes(sha256))) return `${key} names a file the entry does not name`
      }
      // What hosts refuses to store and a field's own check lets through: a hole in a list, half of a
      // surrogate pair alone, an end left undefined. hosts checks an entry's path and its files; this, its body.
      // Depth first, as checkMessage does: a handshake is read nowhere before this, and may be any value.
      for (const [key, value] of Object.entries(body)) if (tooDeep(value, FIELD_DEPTH) || !isNarrow(value)) return `${key} is not ${NARROW}`
      return has(body, HANDSHAKE) && ATTACHED[kind].includes(HANDSHAKE) ? handshakeWrong(body[HANDSHAKE], body.subject) : null
    },

    checkAnswer(field, answer, kind = 'listing') {
      // The field is the program's, as ask gives it: past its name and type, it is read as a market's is.
      if (!isObject(field) || typeof field.name !== 'string' || !(FIELD_TYPES as readonly unknown[]).includes(field.type)) {
        return 'checkAnswer takes a field as ask gives it: with its name, and one of the eight types'
      }
      return kindWrong(kind) ?? answerWrong(kind as Kind, field as Named, answer, lists)
    },

    ask(label, kindName = 'listing') {
      const profile = named(label, kindName)
      if (typeof profile === 'string') throw new Error(profile)
      const { market, role, kind } = profile
      const fields = fieldsOf(market, kind)
      const listing = kind === 'listing'
      const names = Object.keys(fields).filter((key) => !listing || !fields[key]!.roles || fields[key]!.roles!.includes(role))
      // A listing's title first, then its description, then its preview, then the rest as the file has
      // them, contact last, since fieldsOf puts the shared fields after the market's; each after the
      // fields its when names.
      const first = listing ? ['title', 'description', ...previewOf(market!)].filter((key) => names.includes(key)) : []
      const spots = listing && holdsSpots(market!, role)
      const ordered: string[] = []
      const after = (key: string, path: string[] = []) => {
        if (ordered.includes(key) || path.includes(key)) return
        for (const other of Object.keys(fields[key]!.when ?? {})) if (names.includes(other)) after(other, [...path, key])
        ordered.push(key)
      }
      for (const key of [...first, ...names]) after(key)
      return ordered.map((key) => {
        const field = listing ? forRole(fields[key]!, role) : fields[key]!
        const each = spots && field.type === 'price'
        const words = listing && field.ask?.as && Object.hasOwn(field.ask.as, role) ? field.ask.as[role] : undefined
        const label = words?.label ?? field.ask?.label ?? nameWords(key)
        const hint = words?.hint ?? field.ask?.hint
        const own = OWN_START[field.type]
        return {
          ...field,
          name: key,
          label,
          question: words?.question ?? field.ask?.question ?? label,
          ...(hint === undefined ? {} : { hint }),
          // Each key merges: the role's over the field's, the field's over the type's own.
          ...(own ? { start: { ...own, ...field.ask?.start, ...words?.start } } : {}),
          ...(field.type === 'choice' ? { choices: valuesOf(field, lists).map((value) => ({ value, label: labelOf(field, value, lists) })) } : {}),
          ...(each ? { each: true as const } : {}),
          takes: takesOf(kind, key, field, each),
        }
      })
    },

    match(field, a, b, options) {
      if (typeof field?.name !== 'string') throw new Error('match takes a field with its name, as ask gives it')
      if (a === undefined || b === undefined) return true
      // Spots and a price are one answer on each side. A field several for some roles only holds one answer
      // from the others: each side of any other is a list either way.
      const one = field.name === SPOTS || field.type === 'price'
      const [xs, ys] = one ? [[a], [b]] : [listOf(a), listOf(b)]
      // An answer that does not fit, as checkAnswer says, matches nothing, and nor do more than the field
      // takes, counted first: what follows reads each as its type writes it.
      const most = mostOf(field, lists)
      if (xs.length > most || ys.length > most || ![...xs, ...ys].every((v) => answerWrong('listing', field, v, lists) === null)) return false
      // Spots: the offer's are at least the request's.
      if (field.name === SPOTS) return Number(a) >= Number(b)
      if (field.type === 'price') {
        // Prices in different currencies, or one per hour and one not, cannot be compared: they never block.
        const [offer, request] = [a as PriceValue, b as PriceValue]
        return offer.currency !== request.currency || offer.per !== request.per || Number(offer.amount) <= Number(request.amount)
      }
      const today = field.type === 'date' ? todayOf(options) : 0
      const meet = (x: unknown, y: unknown): boolean => {
        switch (field.type) {
          case 'choice':
            return x === y
          case 'number':
            return numbersMeet(x as NumberValue, y as NumberValue)
          case 'place':
            return placesMeet(x as PlaceValue, y as PlaceValue)
          case 'date':
            return datesMeet(x as DateValue, y as DateValue, today)
          default:
            // Text, a photo and a link are read, not matched.
            return true
        }
      }
      return xs.some((x) => ys.some((y) => meet(x, y)))
    },
  }
}

// The package on the test market, knitting.json, which holds every type and every key a field may
// hold: the three answers, checkEntry, match and ask, and the rest the package exports. The test
// market is read from a checkout of its own, with this checkout's lists.json, so these tests hold
// whatever markets/ holds, but for one that names the markets this checkout lists. Every call runs on
// both entries, which must answer the same, and the last tests make each again: with every suggestion
// taken out, and with code from strings disallowed.

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { slh_dsa_sha2_128f } from '@noble/post-quantum/slh-dsa.js'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { checkHandshake as checkGiven, checkMessage as messageGiven, labelOf as labelGiven, loadShapes as loadGiven, previewOf as previewGiven, valuesOf as valuesGiven, type Files } from '../src/browser.ts'
import { HANDSHAKE, PEOPLE, SHARED, checkHandshake, checkMessage, labelOf, loadShapes, nameWords, previewOf, valuesOf, type Shapes, type Market, type Directory, type Named, type Options } from '../src/index.ts'

const ROOT = fileURLToPath(new URL('../../', import.meta.url))
const json = (path: string) => JSON.parse(readFileSync(join(ROOT, path), 'utf8'))
const knitting: Market = JSON.parse(readFileSync(new URL('knitting.json', import.meta.url), 'utf8'))
const lists = json('lists.json')

/** The test market's files, with this checkout's People, and a checkout of them alone, for the Node entry to read. */
const directory: Directory = {
  people: json('directory.json').people,
  markets: [{ name: knitting.name, summary: knitting.summary, description: knitting.description, status: knitting.status, icon: knitting.icon, roles: knitting.roles }],
}
const labels = [PEOPLE, 'knitting/knitter', 'knitting/client']
const given: Files = { directory, labels, lists, markets: [knitting] }
const checkout = mkdtempSync(join(tmpdir(), 'shapes-'))
after(() => rmSync(checkout, { recursive: true, force: true }))
mkdirSync(join(checkout, 'markets'))
writeFileSync(join(checkout, 'lists.json'), JSON.stringify(lists))
writeFileSync(join(checkout, 'directory.json'), JSON.stringify(directory))
writeFileSync(join(checkout, 'labels.json'), JSON.stringify(labels))
writeFileSync(join(checkout, 'markets/knitting.json'), JSON.stringify(knitting))
const shapes = loadShapes(checkout)
const browser = loadGiven(given)

type Method = 'checkEntry' | 'checkAnswer' | 'ask' | 'match'
/** Every call the tests make on both entries, for the last tests to make again. */
const calls: [Method | 'checkMessage', ...unknown[]][] = []
/** A call on the Node entry and the browser entry, which must answer the same. */
const both = <M extends Method>(method: M, ...args: Parameters<Shapes[M]>): ReturnType<Shapes[M]> => {
  const call = (m: Shapes) => (m[method] as (...a: unknown[]) => ReturnType<Shapes[M]>)(...args)
  const answer = call(shapes)
  assert.deepEqual(call(browser), answer, `${method} ${JSON.stringify(args)}: the entries answer differently`)
  // JSON turns undefined into null: a call with an argument left out is not made again.
  if (!args.includes(undefined)) calls.push([method, ...args])
  return answer
}
const check = (...args: Parameters<Shapes['checkEntry']>) => both('checkEntry', ...args)
/** A checkEntry on both entries with what JSON cannot carry, such as a hole or undefined: the last tests do not make it again. */
const direct = (...args: Parameters<Shapes['checkEntry']>) => {
  const answer = shapes.checkEntry(...args)
  assert.equal(browser.checkEntry(...args), answer)
  return answer
}
const ask = (...args: Parameters<Shapes['ask']>) => both('ask', ...args)
const checkOne = (...args: Parameters<Shapes['checkAnswer']>) => both('checkAnswer', ...args)
/** checkMessage, which needs no file, from both entries, which must answer the same. */
const messageDirect = (body: unknown) => {
  const answer = checkMessage(body)
  assert.equal(messageGiven(body), answer)
  return answer
}
/** The same, for a body JSON carries whole: the browser test makes it again. */
const message = (body: unknown) => {
  calls.push(['checkMessage', body])
  return messageDirect(body)
}
const mine = (kind: string, body: unknown) => check(PEOPLE, kind, body)
const askMine = (kind: string) => ask(PEOPLE, kind)
const today = { today: '2026-11-17' }
const match = (field: Named, a: unknown, b: unknown) => both('match', field, a, b, today)

const K = 'knitting'
const [KNITTER, CLIENT] = ['knitting/knitter', 'knitting/client']
const photo = { sha256: '04ea806c667cd600b86061122fb9a7192c76405d58e14d63d29c51825dc7ec86', type: 'image/jpeg', size: 48213 }
const madrid = { lat: '40.4168', lon: '-3.7038', radiusKm: 5 }
const price = { amount: '30', currency: 'EUR', per: 'hour' }
const inPerson = { handover: ['in-person'] }
const kids = { wearer: ['children'] }
/** A listing by `role`, naming `files` beside its body when given. */
const listing = (role: string, body: unknown, files?: unknown) => (files === undefined ? check(`${K}/${role}`, 'listing', body) : check(`${K}/${role}`, 'listing', body, files))

// Ids as the standards spell them: 32 bytes in base58. Two people's, from the pinned handshake below,
// made by the standards' own keys: the giver of a handshake, who is the subject of the review or report
// that carries it, and its receiver, who writes that review or report.
const giver = { folder: '85BTwipqh2UN8puvypzTHRWceXJygudmuRRC3Rb16trv', profileId: '3bXVwUCKZfz7agbZXRdFwXyCtTHMW62SNz9P9kfNNugv' }
const writer = { folder: 'Hhg9jrmRxsetpBGwMuQnoWTEoEDkhad6FbSEssHyzdQ4', profileId: '3JwFXw6ueSANKhJSjmtf9kvzYm44YzfzQA5fVKus2pMR' }
const subject = { profileId: giver.profileId }
const BASE58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
/** Bytes in base58, leading zero bytes as 1s. */
const base58 = (bytes: Uint8Array): string => {
  let n = BigInt(`0x${Buffer.from(bytes).toString('hex') || '0'}`)
  let text = ''
  for (; n > 0n; n /= 58n) text = BASE58[Number(n % 58n)] + text
  for (const byte of bytes) {
    if (byte !== 0) break
    text = `1${text}`
  }
  return text
}
/** The 32 bytes an id spells in base58, as keys reads a folder id back into a main key's public key. */
const unbase58 = (text: string): Buffer => {
  let n = 0n
  for (const c of text) n = n * 58n + BigInt(BASE58.indexOf(c))
  return Buffer.from(n.toString(16).padStart(64, '0'), 'hex')
}
/** A number as 32 bytes, big-endian, in base58. */
const id = (n: bigint) => base58(Buffer.from(n.toString(16).padStart(64, '0'), 'hex'))
/** BN254's scalar order: a profile id spells a number below it. */
const R = 21888242871839275222246405745257275088548364400416034343698204186575808495617n
const SUBJECT_TAKES = 'one key: profileId, its profile id, for a verified profile, or folder, its folder id, for one with no verification; each 32 bytes in base58'

// Signed text as conversations frames it: three blocks, each its length in 4 bytes, big-endian, then its
// bytes: the canonical text, an empty block, and the giver's main key's signature of the first two,
// 17,088 bytes. checkEntry reads only the signature's length, so the handshakes made here carry 17,088
// bytes that are no one's signature; the pinned handshakes show this framing is the standards' own.
const block = (bytes: Uint8Array) => {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(bytes.length)
  return Buffer.concat([length, bytes])
}
/** How long a main key's signature is (keys' MAIN_SIGNATURE_LENGTH). */
const MAIN_SIGNATURE_LENGTH = 17_088
/** Signed text of `text`, its middle block and signature as given, or as conversations makes them, a main key's length. */
const frame = (text: string | Uint8Array, middle: Uint8Array = Buffer.alloc(0), signature: Uint8Array = Buffer.alloc(MAIN_SIGNATURE_LENGTH, 7)) =>
  Buffer.concat([block(typeof text === 'string' ? Buffer.from(text) : text), block(middle), block(signature)])
/** A value with its keys sorted, at every depth: its canonical text is then JSON.stringify's. */
const sorted = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(sorted) : typeof v === 'object' && v !== null ? Object.fromEntries(Object.keys(v).sort().map((key) => [key, sorted((v as { [key: string]: unknown })[key])])) : v
const canonical = (v: unknown) => JSON.stringify(sorted(v))
/** Signed text in base64url without padding, as a review or a report carries it. */
const signedText = (value: unknown) => frame(canonical(value)).toString('base64url')
/** An access key's id, as the standards spell one: what an old handshake, an entry, an item or a request names. */
const KEY_ID = '0123456789abcdef0123456789abcdef'
const T = 1764590400000
/** A handshake's value: given from the giver's folder, for `to`, with `more` if given. */
const shake = (to: object = { folder: writer.folder }, more: object = {}) => ({ v: 1, folder: giver.folder, time: T, [HANDSHAKE]: to, ...more })
const handshake = signedText(shake())
const NARROW = 'JSON as hosts stores it: text with no half of a surrogate pair alone, whole numbers within 2^53, lists with no holes, plain objects, nothing undefined'
const HANDSHAKE_TAKES = `${HANDSHAKE} takes the bytes of a handshake, as signed, in base64url without padding: signed text of { v, folder, time, handshake }, v 1, folder the giver's folder id, time whole milliseconds since 1970, and handshake whom it is for, shaped as a subject, signed by the giver's main key`
const SIGNATURE_TAKES = `${HANDSHAKE} takes a signature by its giver's main key, of 17,088 bytes: one by an access key, as an old handshake has, does not count`
const HANDSHAKE_LONG = `${HANDSHAKE} is longer than a handshake can be: at most 17,260 bytes, 23,014 characters in base64url`
/** How signed text of `value` is refused as a handshake: past 160 bytes of text it is longer than any can be, and read no further. */
const refusal = (value: object) => (Buffer.byteLength(canonical(value)) > 160 ? HANDSHAKE_LONG : HANDSHAKE_TAKES)
/**
 * Two handshakes made by the standards themselves, from the giver to the receiver: the current one,
 * signed by the giver's main key, and an old one, signed by an access key. How each was made is in the
 * test that reads it.
 */
const pinned: { [name in 'current' | 'old']: { text: string; bytes: string } } = JSON.parse(readFileSync(new URL('handshakes.json', import.meta.url), 'utf8'))

test('the package reads a checkout: this one, by default or named, and the test market', () => {
  const here = loadShapes()
  assert.deepEqual(here.directory, json('directory.json'))
  assert.equal(here.directory.people.name, PEOPLE)
  assert.deepEqual(here.labels, json('labels.json'))
  assert.deepEqual(shapes.labels, labels)
  assert.deepEqual(here.lists, lists)
  for (const { name } of here.directory.markets) assert.deepEqual(here.market(name), json(`markets/${name}.json`))
  assert.deepEqual(loadShapes(ROOT).directory, here.directory)
  assert.deepEqual(shapes.directory, directory)
  assert.deepEqual(shapes.market(K), knitting)
  assert.equal(shapes.market('weaving'), undefined)
})

// Which markets this repo takes is the Forest Foundation's call: a pull request that adds, removes or
// renames one changes this list too, so the change is never a side effect.
test('the directory lists exactly the markets this repo takes', () => {
  const markets = ['goods-selling', 'home-repair', 'language-exchange', 'software-development', 'sports-coaching', 'stays-work', 'tours', 'tutoring']
  assert.deepEqual((json('directory.json') as Directory).markets.map(({ name }) => name), markets)
  assert.deepEqual(readdirSync(join(ROOT, 'markets')).sort(), markets.map((name) => `${name}.json`))
})

test('the browser entry holds the same files, and needs each market the directory lists', () => {
  assert.deepEqual(browser.directory, shapes.directory)
  assert.deepEqual(browser.labels, shapes.labels)
  assert.deepEqual(browser.market(K), shapes.market(K))
  assert.throws(() => loadGiven({ ...given, markets: [] }), { message: 'the directory lists knitting, but no markets/knitting.json was given' })
  assert.equal(previewGiven, previewOf)
})

// Question 1: does this entry fit?

test('the label, the kind and the body are named before any field', () => {
  assert.equal(check('weaving/weaver', 'listing', {}), 'weaving is not a market in the directory')
  assert.equal(check('knitting/seller', 'listing', {}), 'seller is not a role in knitting: its roles are knitter, client')
  for (const label of ['knitting', 'knitting/knitter/hats', '', 'People']) assert.equal(check(label, 'listing', {}), `${label} is not a label: people, or <market>/<role>`)
  assert.equal(check(KNITTER, 'offer', {}), 'offer is not a kind of entry: the kinds are listing, review, report and connection')
  assert.equal(check(KNITTER, 'listing', null), 'a listing is an object of its fields')
  assert.equal(check(KNITTER, 'listing', ['hat']), 'a listing is an object of its fields')
})

test('a listing may leave out any field, and holds only its market\'s, title and contact', () => {
  assert.equal(listing('knitter', {}), null)
  assert.equal(listing('knitter', { description: 'Hats', colour: 'red' }), 'a listing in knitting has no field colour')
  assert.equal(listing('knitter', { constructor: 'x' }), 'a listing in knitting has no field constructor')
  assert.equal(listing('knitter', JSON.parse('{ "__proto__": "x" }')), 'a listing in knitting has no field __proto__')
  for (const { role } of knitting.roles) assert.equal(listing(role, { title: 'Merino hats', contact: '+34 600 000 000' }), null)
  assert.equal(listing('knitter', { contact: ['+34 600 000 000'] }), 'contact takes text')
  assert.equal(check(KNITTER, 'review', { subject, contact: 'x' }), 'a review in knitting has no field contact')
  assert.equal(check(KNITTER, 'review', { subject, title: 'x' }), 'a review in knitting has no field title')
})

test('title: one line, not only spaces, of at most 60 characters, counted as characters', () => {
  for (const title of ["Levi's 501 jeans", 'Tennis for beginners', 'a'.repeat(60), '🧶'.repeat(60), 'é'.repeat(60)]) assert.equal(listing('knitter', { title }), null, title)
  const takes = 'title takes one line of at most 60 characters'
  for (const title of ['Merino hats\nand scarves', 'Merino hats\r', '', '   ', 'a'.repeat(61), '🧶'.repeat(61), 7, ['Merino hats']]) {
    assert.equal(listing('knitter', { title }), takes, JSON.stringify(title))
  }
  assert.equal(`title takes ${ask(KNITTER).find((f) => f.name === 'title')!.takes}`, takes)
})

test('the first field that does not fit is the one answered', () => {
  assert.equal(listing('knitter', { colour: 'red', wearer: ['dogs'] }), 'a listing in knitting has no field colour')
})

test('text: your own words; several, a list of different ones', () => {
  assert.equal(listing('knitter', { description: 'Warm jumpers, knitted to your chest.', yarns: ['merino', 'alpaca'] }), null)
  assert.equal(listing('knitter', { description: 7 }), 'description takes text')
  for (const yarns of ['merino', [], ['merino', 'merino'], [7]]) assert.equal(listing('knitter', { yarns }), 'yarns takes a list of one to 50, each different, each text')
  // At most 50: match pairs each answer of one side with each of the other's.
  const many = (n: number) => Array.from({ length: n }, (_, i) => `yarn ${i}`)
  assert.equal(listing('knitter', { yarns: many(50) }), null)
  assert.equal(listing('knitter', { yarns: many(51) }), 'yarns takes a list of one to 50, each different, each text')
})

test("choice: one value from the field's own list, or from the shared list it names", () => {
  assert.equal(listing('knitter', { kind: ['hat', 'socks'], languages: ['es', 'en'], handover: ['shipped'], shipsTo: ['PT', 'XK'] }), null)
  const kind = 'kind takes a list of one or more, each different, each one of jumper, cardigan, scarf, hat, socks'
  for (const value of ['hat', ['shawl'], ['HAT'], ['hat', 'hat'], []]) assert.equal(listing('knitter', { kind: value }), kind)
  assert.equal(listing('knitter', { languages: ['spanish'] }), 'languages takes a list of one or more, each different, each one of the values in the languages list')
  // A choice takes each of its values once at most, more than 50 where it has more: shipping to every country.
  const countries = Object.keys(lists.countries)
  assert.ok(countries.length > 50)
  assert.equal(listing('knitter', { handover: ['shipped'], shipsTo: countries }), null)
  assert.match(listing('knitter', { handover: ['shipped'], shipsTo: [...countries, 'PT'] })!, /^shipsTo takes a list of one or more, each different/)
})

test('number: one number, or from one to another with either end open, whole or decimal', () => {
  for (const days of ['10', '0.5', { from: '9', to: '11' }, { from: '9', to: '9' }, { from: '13' }, { to: '6' }, { from: '-1', to: '1' }]) {
    assert.equal(listing('knitter', { days }), null)
  }
  const takes = 'days takes a number as decimal text, such as "2.5", or { from, to }: two such numbers, from no more than to, either left out for no limit that way'
  for (const days of [10, '1e3', '01', '2.', {}, { from: '11', to: '9' }, { from: 9 }, { from: '9', to: '11', step: '1' }, ['9', '11'], '9-11']) {
    assert.equal(listing('knitter', { days }), takes)
  }
  // Several numbers: two age bands.
  assert.equal(listing('knitter', { ...kids, age: [{ to: '1' }, { from: '2', to: '10' }] }), null)
  assert.match(listing('knitter', { ...kids, age: { from: '2', to: '10' } })!, /^age takes a list of one to 50, each different, each a number/)
})

test('price: one answer, an amount and a currency, and per hour only where its field is hourly', () => {
  for (const value of [price, { amount: '35', currency: 'EUR' }, { amount: '0', currency: 'USD' }, { amount: '12.50', currency: 'GBP' }]) assert.equal(listing('knitter', { price: value }), null, JSON.stringify(value))
  // The knitter's listing may hold spots, so its price is for one spot.
  const each = 'price takes { amount, currency, per }: amount as decimal text, currency a code such as USD, and per "hour" for a price per hour, or left out for the whole deal; the amount is for one spot'
  const wrong = [[price], [], { ...price, per: 'day' }, { ...price, per: 'item' }, { ...price, count: '3' }, { ...price, note: 'at least 2 hours' }, { ...price, amount: '-1' }, { ...price, amount: 30 }, { ...price, currency: 'eur' }, { amount: '30' }, { currency: 'EUR' }, '30 EUR']
  for (const value of wrong) assert.equal(listing('knitter', { price: value }), each, JSON.stringify(value))
  assert.equal(`price takes ${ask(KNITTER).find((f) => f.name === 'price')!.takes}`, each)
  // The client's listing holds no spots.
  assert.equal(listing('client', { price: { amount: '100', currency: 'EUR' } }), null)
  assert.equal(listing('client', { price: [price] }), 'price takes { amount, currency, per }: amount as decimal text, currency a code such as USD, and per "hour" for a price per hour, or left out for the whole deal')
  // A price field that is not hourly: the whole deal, always.
  assert.equal(listing('knitter', { deposit: { amount: '40', currency: 'EUR' } }), null)
  const total = 'deposit takes { amount, currency }: amount as decimal text and currency a code such as USD, for the whole deal; the amount is for one spot'
  for (const value of [[{ amount: '40', currency: 'EUR' }], { amount: '40', currency: 'EUR', per: 'hour' }]) assert.equal(listing('knitter', { deposit: value }), total)
})

test('place: a circle, its centre and its radius, and nothing else', () => {
  const { radiusKm: _r, ...noRadius } = madrid
  for (const area of [madrid, { ...madrid, radiusKm: 0 }]) assert.equal(listing('client', { ...inPerson, area }), null)
  const takes = 'area takes { lat, lon, radiusKm }: lat and lon as decimal text, and radiusKm in whole kilometres'
  for (const area of [noRadius, { ...madrid, name: 'Madrid' }, { ...madrid, country: 'ES' }, { country: 'ES' }, { ...madrid, radiusKm: 1.5 }, { ...madrid, radiusKm: -1 }, { ...madrid, lat: '90.1' }, { ...madrid, lat: 40.4 }, 'Madrid']) {
    assert.equal(listing('client', { ...inPerson, area }), takes)
  }
})

test('date: days, and hours with their zone if wanted', () => {
  const due = (value: unknown) => listing('client', { due: value })
  const fine = [
    { on: '2026-11-24' }, { from: '2027-06-01', to: '2027-08-31' }, { from: '2027-06-01', to: '2027-06-01' }, { on: '2028-02-29' },
    { every: ['saturday'] }, { every: ['saturday'], from: '2027-05-01' }, { every: ['saturday'], to: '2027-09-30' },
    { every: ['saturday'], from: '2027-05-01', to: '2027-09-30', start: '10:00', zone: 'Europe/Lisbon' },
    { on: '2026-12-06', start: '15:00', end: '18:00', zone: 'Europe/Madrid' }, { every: ['friday'], start: '22:00', end: '02:00', zone: 'Europe/Madrid' },
    { on: '2026-11-24', start: '09:00', zone: 'America/Argentina/Buenos_Aires' }, { on: '2026-11-24', start: '09:00', zone: 'UTC' },
  ]
  for (const value of fine) assert.equal(due(value), null, JSON.stringify(value))
  const takes = 'due takes { on }, { every, from, to } with from and to if wanted, or { from, to }: days as YYYY-MM-DD, from no later than to, every a list of weekdays, monday to sunday, all seven for hours on any day; and, if wanted, start, and end if wanted, as HH:MM, end not the same as start, with zone, a time zone by name such as Europe/Madrid'
  const wrong = [
    // A span holds both its ends.
    { from: '2027-06-01' }, { to: '2027-01-15' }, { every: ['saturday'], from: '2027-05-01', to: '2027-04-30' },
    {}, { on: '2026-02-29' }, { on: '2026-11-31' }, { on: '2026-11-24T10:00:00Z' }, { on: '24/11/2026' }, { on: '2026-11-24', to: '2026-11-25' },
    { from: '2026-12-02', to: '2026-12-01' }, { every: [] }, { every: ['Saturday'] }, { every: ['saturday', 'saturday'] }, { every: 'saturday' },
    { on: '2026-11-24', start: '10:00' }, { on: '2026-11-24', zone: 'Europe/Madrid' }, { on: '2026-11-24', start: '10:00', end: '10:00', zone: 'Europe/Madrid' },
    { on: '2026-11-24', end: '10:00', zone: 'Europe/Madrid' }, { on: '2026-11-24', start: '24:00', zone: 'Europe/Madrid' }, { on: '2026-11-24', start: '9:00', zone: 'Europe/Madrid' },
    { on: '2026-11-24', start: '10:00', zone: '+01:00' }, { on: '2026-11-24', start: '10:00', zone: 'Europe/Atlantis' }, { on: '2026-11-24', at: '10:00' }, '2026-11-24',
    { on: '2026-11-24', part: 'morning' }, { on: '2026-11-24', part: 'night', zone: 'Europe/Madrid' }, { on: '2026-11-24', part: 'Morning', zone: 'Europe/Madrid' },
    { on: '2026-11-24', part: 'morning', start: '09:00', zone: 'Europe/Madrid' }, { on: '2026-11-24', part: 'morning', end: '12:00', zone: 'Europe/Madrid' },
    // Hours are clock times: a part of the day is no time.
    { every: ['thursday'], part: 'morning', zone: 'Europe/London' }, { on: '2026-11-28', part: 'evening', zone: 'Europe/Madrid' },
    { from: '2026-12-05', to: '2026-12-07', part: 'afternoon', zone: 'Europe/Madrid' },
    // A date holds no spots of its own: spots is the listing's.
    { on: '2026-11-28', start: '10:00', zone: 'Europe/Lisbon', spots: '3' },
  ]
  for (const value of wrong) assert.equal(due(value), takes, JSON.stringify(value))
  // Weekly hours are several date answers.
  const week = [{ every: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'], start: '09:00', end: '17:00', zone: 'Europe/Madrid' }, { every: ['saturday'], start: '10:00', end: '14:00', zone: 'Europe/Madrid' }]
  assert.equal(listing('knitter', { ...inPerson, meet: week }), null)
  assert.match(listing('knitter', { ...inPerson, meet: week[0] })!, /^meet takes a list of one to 50, each different/)
})

test('spots: one whole number from 0, only in a listing by a role it is for', () => {
  for (const spots of ['0', '4', '12']) assert.equal(listing('knitter', { spots }), null)
  const takes = 'spots takes one whole number from 0 as decimal text, such as "4", where "0" is full'
  for (const spots of ['1.5', '-1', '01', '', 4, { from: '1', to: '4' }, ['4']]) assert.equal(listing('knitter', { spots }), takes)
  assert.equal(`spots takes ${ask(KNITTER).find((f) => f.name === 'spots')!.takes}`, takes)
  assert.equal(listing('client', { spots: '2' }), 'spots is for listings by knitter')
})

test('several may name roles: a list of answers from those, one answer from the rest', () => {
  const jumper = { kind: ['jumper'], wearer: ['women'] }
  assert.equal(listing('knitter', { ...jumper, size: ['s', 'm'] }), null)
  assert.equal(listing('client', { ...jumper, size: 'm' }), null)
  assert.equal(listing('knitter', { ...jumper, size: 'm' }), 'size takes a list of one or more, each different, each one of xs, s, m, l, xl')
  assert.equal(listing('client', { ...jumper, size: ['m'] }), 'size takes one of xs, s, m, l, xl')
  // ask gives each role its own: several for the knitter, one answer for the client.
  const size = (role: string) => ask(`${K}/${role}`).find((f) => f.name === 'size')!
  assert.equal(size('knitter').several, true)
  assert.equal(size('client').several, undefined)
  assert.equal(size('client').takes, 'one of xs, s, m, l, xl')
  // match takes one answer or a list alike.
  const field: Named = { name: 'size', ...knitting.listing.size! }
  assert.equal(match(field, ['s', 'm'], 'm'), true)
  assert.equal(match(field, ['s', 'l'], 'm'), false)
})

test("photo: one of the files the entry names beside its body, by its SHA-256; link: a web address", () => {
  assert.equal(listing('knitter', { photos: [photo.sha256] }, [photo]), null)
  const named = 'photos names a file the entry does not name'
  for (const files of [undefined, [], [{ ...photo, sha256: 'f'.repeat(64) }], 'photos', { [photo.sha256]: photo }]) assert.equal(listing('knitter', { photos: [photo.sha256] }, files), named, JSON.stringify(files))
  assert.match(listing('knitter', { photos: [photo] }, [photo])!, /^photos takes a list of one to 50, each different, each the SHA-256 of one of the files the entry names/)
  // An entry may name files no field names; files is no word the format keeps, so a market may name a field files.
  assert.equal(listing('client', { description: 'A hat like this' }, [photo]), null)
  assert.equal(listing('knitter', { files: [photo] }), 'a listing in knitting has no field files')
  const filed = loadGiven({ ...given, markets: [{ ...knitting, listing: { ...knitting.listing, files: { type: 'text' } } }] })
  assert.equal(filed.checkEntry(KNITTER, 'listing', { files: 'Two patterns, as PDF' }), null)
  for (const shop of ['https://example.com', 'http://example.com/shop?page=2#top', 'https://knit.example/']) assert.equal(listing('knitter', { shop }), null)
  for (const shop of ['example.com', 'https://', 'https://exa mple.com', 'ftp://example.com', 'https:// example.com']) {
    assert.equal(listing('knitter', { shop }), 'shop takes a web address, starting with https:// or http://')
  }
})

test("a body is JSON as hosts stores it: what hosts refuses, checkEntry refuses, and hosts checks the path and the files", () => {
  // A hole in a list.
  assert.equal(direct(KNITTER, 'listing', { yarns: [, 'merino'] }), `yarns is not ${NARROW}`)
  assert.equal(direct(KNITTER, 'listing', { yarns: Array(2) }), `yarns is not ${NARROW}`)
  assert.equal(direct(CLIENT, 'listing', { due: { every: [, 'monday'] } }), `due is not ${NARROW}`)
  // Half of a surrogate pair alone, in a title or in words. A whole pair is one character, and fits.
  for (const text of ['\uD83E', 'Merino \uDDF6', '\uDDF6\uD83E']) {
    assert.equal(direct(KNITTER, 'listing', { title: text }), `title is not ${NARROW}`, JSON.stringify(text))
    assert.equal(direct(CLIENT, 'review', { subject, text }), `text is not ${NARROW}`, JSON.stringify(text))
  }
  assert.equal(listing('knitter', { title: 'Merino \uD83E\uDDF6' }), null)
  // An end left undefined.
  assert.equal(direct(KNITTER, 'listing', { days: { from: undefined, to: '3' } }), `days is not ${NARROW}`)
  // Only plain objects: a body, an answer or a subject made by a class, or with another prototype, is none.
  class Price {
    amount = '40'
    currency = 'EUR'
  }
  assert.equal(direct(KNITTER, 'listing', { deposit: new Price() }), 'deposit takes { amount, currency }: amount as decimal text and currency a code such as USD, for the whole deal; the amount is for one spot')
  for (const body of [new Map(), new Date(0), Object.assign(new (class Body {})(), { title: 'Merino hats' }), Object.assign(Object.create({}), { title: 'Merino hats' })]) {
    assert.equal(direct(KNITTER, 'listing', body), 'a listing is an object of its fields')
  }
  assert.equal(direct(CLIENT, 'review', { subject: Object.assign(Object.create({}), subject) }), `subject takes ${SUBJECT_TAKES}`)
  // An object with no prototype, as some parsers make one, is plain.
  assert.equal(direct(KNITTER, 'listing', Object.assign(Object.create(null), { title: 'Merino hats', deposit: Object.assign(Object.create(null), { amount: '40', currency: 'EUR' }) })), null)
  // radiusKm, the one JSON number: whole, within 2^53.
  const area = 'area takes { lat, lon, radiusKm }: lat and lon as decimal text, and radiusKm in whole kilometres'
  assert.equal(listing('client', { ...inPerson, area: { ...madrid, radiusKm: 2 ** 53 - 1 } }), null)
  for (const radiusKm of [2 ** 53, 1e300]) assert.equal(listing('client', { ...inPerson, area: { ...madrid, radiusKm } }), area)
  for (const radiusKm of [Infinity, NaN]) assert.equal(direct(CLIENT, 'listing', { ...inPerson, area: { ...madrid, radiusKm } }), area)
  // The files are hosts' to check: checkEntry reads only their SHA-256s, for a photo.
  assert.equal(listing('knitter', { photos: [photo.sha256] }, [{ sha256: photo.sha256 }]), null)
})

test('a field kept for some roles fits only a listing by one of them', () => {
  assert.equal(listing('client', { photos: [photo.sha256] }, [photo]), 'photos is for listings by knitter')
  assert.equal(listing('knitter', { due: { on: '2026-12-01' } }), 'due is for listings by client')
})

test('a field with when is held only where the fields it names hold one of its values; several match when any does', () => {
  assert.equal(listing('client', { kind: ['socks'], footLength: '24.5' }), null)
  assert.equal(listing('client', { kind: ['hat'], footLength: '24.5' }), 'footLength is only for a listing whose kind is socks')
  assert.equal(listing('client', { footLength: '24.5' }), 'footLength is only for a listing whose kind is socks')
  const sized = 'size is only for a listing whose wearer is women or men, and whose kind is jumper or cardigan'
  assert.equal(listing('knitter', { kind: ['jumper'], wearer: ['men', 'children'], size: ['m'] }), null)
  assert.equal(listing('knitter', { kind: ['jumper'], wearer: ['children'], size: ['m'] }), sized)
  assert.equal(listing('knitter', { kind: ['scarf'], wearer: ['women'], size: ['m'] }), sized)
  assert.equal(listing('knitter', { handover: ['shipped'], area: madrid }), 'area is only for a listing whose handover is in-person')
  assert.equal(listing('knitter', { handover: ['shipped', 'in-person'], area: madrid }), null)
})
test('a review holds a score and words, the same in every market, and names its subject', () => {
  const at = { folder: giver.folder, id: 'jumper' }
  for (const label of [KNITTER, CLIENT]) assert.equal(check(label, 'review', { subject, score: '8.5', text: 'Warm and well made.', listing: at }), null)
  assert.equal(check(CLIENT, 'review', { subject }), null)
  for (const score of ['1', '10', '10.0', '9.5']) assert.equal(check(CLIENT, 'review', { subject, score }), null)
  // Score takes what ask says it takes, and nothing else: one number, never a range.
  const score = 'score takes one number from "1" to "10" with at most one decimal, such as "8.5"'
  for (const wrong of ['0', '11', '8.55', '-1', 8, { from: '7', to: '8' }, ['8']]) assert.equal(check(CLIENT, 'review', { subject, score: wrong }), score)
  assert.equal(`score takes ${ask(CLIENT, 'review').find((f) => f.name === 'score')!.takes}`, score)
  assert.equal(check(CLIENT, 'review', { subject, text: 7 }), 'text takes text')
  // A market adds nothing to a review.
  for (const name of ['onTime', 'again', 'kind', 'description']) assert.equal(check(CLIENT, 'review', { subject, [name]: 'yes' }), `a review in knitting has no field ${name}`)
  // A report holds words alone.
  assert.equal(check(CLIENT, 'report', { subject, text: 'The jumper was never sent.' }), null)
  assert.equal(check(CLIENT, 'report', { subject, score: '1' }), 'a report in knitting has no field score')
  assert.equal(check(CLIENT, 'report', { subject, listing: at }), 'a report in knitting has no field listing')
  for (const kind of ['review', 'report']) {
    assert.equal(check(CLIENT, kind, { text: 'x' }), `a ${kind} names its subject: ${SUBJECT_TAKES}`)
    assert.equal(check(CLIENT, kind, null), `a ${kind} is an object of its fields`)
  }
})

test('a subject is one key: a profile id for a verified profile, or a folder id for one with no verification, each 32 bytes in base58', () => {
  const fits = (value: unknown) => [check(CLIENT, 'review', { subject: value }), check(CLIENT, 'report', { subject: value }), mine('connection', { subject: value })]
  const right = [null, null, null]
  const wrong = Array(3).fill(`subject takes ${SUBJECT_TAKES}`)
  for (const person of [giver, writer]) {
    assert.deepEqual(fits({ profileId: person.profileId }), right)
    assert.deepEqual(fits({ folder: person.folder }), right)
  }
  // Exactly 32 bytes, leading zero bytes spelled as 1s: none, all 32, and 20 of them.
  assert.deepEqual(fits({ folder: id(1n) }), right)
  assert.deepEqual(fits({ folder: '1'.repeat(32) }), right)
  assert.deepEqual(fits({ folder: base58(Buffer.concat([Buffer.alloc(20), Buffer.alloc(12, 0xff)])) }), right)
  for (const bytes of [Buffer.alloc(31, 0xff), Buffer.alloc(33, 0xff), Buffer.concat([Buffer.alloc(20), Buffer.alloc(13, 0xff)]), Buffer.alloc(0)]) {
    assert.deepEqual(fits({ folder: base58(bytes) }), wrong, `${bytes.length} bytes`)
    assert.deepEqual(fits({ profileId: base58(bytes) }), wrong, `${bytes.length} bytes`)
  }
  for (const text of ['1'.repeat(31), '1'.repeat(33), `${giver.folder}1`, giver.folder.slice(0, 31), giver.folder.replace(/^./, '0'), giver.folder.replace(/^./, 'l'), ` ${giver.folder}`]) {
    assert.deepEqual(fits({ folder: text }), wrong, text)
  }
  // A profile id spells a number below BN254's r; a folder id may spell any 32 bytes.
  assert.deepEqual(fits({ profileId: id(R - 1n) }), right)
  for (const n of [R, R + 1n, 2n ** 256n - 1n]) {
    assert.deepEqual(fits({ profileId: id(n) }), wrong)
    assert.deepEqual(fits({ folder: id(n) }), right)
  }
  // One key, and only these two: an address, both keys, or the id alone is none.
  for (const value of [giver.folder, `${giver.folder}/listing/jumper`, {}, { ...giver }, { address: giver.folder }, { profileId: giver.folder, at: 1 }, { profileId: 7 }, [subject], null]) {
    assert.deepEqual(fits(value), wrong, JSON.stringify(value))
  }
})

test("a review may name the listing it is about: its folder and its id there, the subject's or the writer's own", () => {
  const review = (listing: unknown, about: object = subject) => check(CLIENT, 'review', { subject: about, score: '9', listing })
  for (const id of ['jumper', '2027-01-socks', 'a', 'a'.repeat(64), 'hat_2.v1']) assert.equal(review({ folder: giver.folder, id }), null, id)
  // Whose it is, the subject's or the writer's, is each index's to check: a seller reviewing a buyer names
  // the seller's own listing, so any folder fits here, whoever the subject is.
  for (const about of [subject, { folder: giver.folder }]) assert.equal(review({ folder: writer.folder, id: 'jumper' }, about), null)
  const takes = 'listing takes { folder, id }: the folder id the listing is in, and its id there, the one segment after listing/ in its path'
  for (const id of ['', 'Jumper', '-hat', '.hat', 'a'.repeat(65), 'jumper/2', 'listing/jumper', 7]) assert.equal(review({ folder: giver.folder, id }), takes, String(id))
  for (const wrong of [`${giver.folder}/listing/jumper`, { id: 'jumper' }, { folder: giver.folder }, { folder: 'jumper', id: 'jumper' }, { profileId: giver.profileId, id: 'jumper' }, { folder: giver.folder, path: 'listing/jumper' }, { folder: giver.folder, id: 'jumper', path: 'listing/jumper' }, [giver.folder, 'jumper'], null]) {
    assert.equal(review(wrong), takes, JSON.stringify(wrong))
  }
})

test('People holds connections and reports; a connection fits only there, a report anywhere', () => {
  assert.equal(PEOPLE, 'people')
  assert.equal(mine('report', { subject, text: 'Not who they say.' }), null)
  assert.equal(mine('report', { text: 'x' }), `a report names its subject: ${SUBJECT_TAKES}`)
  assert.equal(mine('report', { subject, score: '1' }), 'a report in People has no field score')
  assert.equal(mine('report', null), 'a report is an object of its fields')
  // A connection says "we know each other", and holds its subject alone: what one calls the other is no part of it.
  assert.equal(mine('connection', { subject }), null)
  assert.equal(mine('connection', { subject: { folder: giver.folder } }), null)
  assert.equal(mine('connection', {}), `a connection names its subject: ${SUBJECT_TAKES}`)
  for (const name of ['text', 'name', 'proof', 'listing']) assert.equal(mine('connection', { subject, [name]: 'Old friends.' }), `a connection in People has no field ${name}`)
  const there = 'a connection fits only in People: trust is about a person, not a role in a market'
  for (const label of [KNITTER, CLIENT]) {
    assert.equal(check(label, 'connection', { subject }), there)
    assert.throws(() => shapes.ask(label, 'connection'), { message: there })
  }
  const listing = 'a listing fits only in a market profile: it offers or requests as a role in a market'
  const review = 'a review fits only in a market profile: ratings stay in a market, and are about skill'
  assert.equal(mine('listing', { title: 'Merino hats' }), listing)
  assert.equal(mine('listing', {}), listing)
  assert.equal(mine('review', { subject, score: '9' }), review)
  // A vouch is no kind: a connection does its work. Nor is a handshake: a review or a report carries one.
  for (const kind of ['vouch', 'offer', 'tap', HANDSHAKE]) assert.equal(mine(kind, { subject }), `${kind} is not a kind of entry: the kinds are listing, review, report and connection`)
  // ask agrees: People asks a report its words, and asks nothing of a connection, whose subject the app attaches.
  assert.deepEqual(askMine('report').map((f) => f.name), ['text'])
  assert.equal(askMine('report')[0]!.question, 'What is fake or a scam about it?')
  assert.deepEqual(askMine('connection'), [])
  assert.throws(() => shapes.ask(PEOPLE, 'listing'), { message: listing })
  assert.throws(() => shapes.ask(PEOPLE, 'review'), { message: review })
  assert.throws(() => shapes.ask(PEOPLE, 'vouch'), { message: 'vouch is not a kind of entry: the kinds are listing, review, report and connection' })
})

// A handshake: the one the subject of a review or a report gave its writer.

test('a review or a report may carry a handshake: signed text of the giver, whom it is for and when', () => {
  assert.equal(HANDSHAKE, 'handshake')
  const review = (value: unknown, about: object = { folder: giver.folder }) => check(CLIENT, 'review', { subject: about, score: '9', [HANDSHAKE]: value })
  assert.equal(review(handshake), null)
  assert.equal(review(handshake, subject), null)
  // Whom it is for, shaped as a subject: a profile id for a verified writer.
  assert.equal(review(signedText(shake({ profileId: writer.profileId }))), null)
  // A time of 0 is a time: whether it is true is the giver's word.
  assert.equal(review(signedText(shake(undefined, { time: 0 }))), null)
  assert.equal(check(KNITTER, 'report', { subject: { folder: giver.folder }, text: 'The jumper was never paid for.', [HANDSHAKE]: handshake }), null)
  assert.equal(mine('report', { subject: { folder: giver.folder }, text: 'Not who they say.', [HANDSHAKE]: handshake }), null)
  // Only a review and a report carry one.
  assert.equal(listing('client', { [HANDSHAKE]: handshake }), 'a listing in knitting has no field handshake')
  assert.equal(mine('connection', { subject, [HANDSHAKE]: handshake }), 'a connection in People has no field handshake')
  // It is given by the subject: where the subject is a folder, the handshake's folder is it. Where the
  // subject is a profile id, which folders show it is each index's to know.
  const from = "handshake is given by the subject: its folder is the subject's"
  assert.equal(review(handshake, { folder: writer.folder }), from)
  assert.equal(review(handshake, { profileId: writer.profileId }), null)
  // It is given to someone else, never to its giver's own folder. Which profile id a folder shows is each
  // index's to know, so one for the giver's own profile id fits here.
  const own = "handshake is for its giver's own folder: a handshake is given to someone else"
  assert.equal(review(signedText(shake({ folder: giver.folder }))), own)
  assert.equal(review(signedText(shake({ profileId: giver.profileId }))), null)
  // It is text in the body, which is JSON: its bytes as they are are refused, as hosts would.
  assert.equal(direct(CLIENT, 'review', { subject, [HANDSHAKE]: Buffer.from(handshake, 'base64url') }), `${HANDSHAKE} is not ${NARROW}`)
  // Checked last, after every field and the subject.
  const score = 'score takes one number from "1" to "10" with at most one decimal, such as "8.5"'
  assert.equal(check(CLIENT, 'review', { subject, [HANDSHAKE]: 'x', score: '11' }), score)
  assert.equal(check(CLIENT, 'review', { [HANDSHAKE]: 'x', subject: 'x' }), `subject takes ${SUBJECT_TAKES}`)
  // No form asks for one: the app attaches it.
  assert.deepEqual(ask(CLIENT, 'review').map((f) => f.name), ['score', 'text'])
  assert.deepEqual(ask(KNITTER, 'report').map((f) => f.name), ['text'])
})

test('a handshake is its bytes in base64url without padding, in their one spelling', () => {
  const review = (value: unknown) => check(CLIENT, 'review', { subject, [HANDSHAKE]: value })
  for (const wrong of [7, null, true, [handshake], { [HANDSHAKE]: handshake }, `${handshake}=`, `+${handshake.slice(1)}`, `/${handshake.slice(1)}`, ` ${handshake}`, `${handshake}\n`]) {
    assert.equal(review(wrong), HANDSHAKE_TAKES, JSON.stringify(wrong))
  }
  // A length that leaves 6 bits over spells no bytes; one that leaves 2 or 4 bits over spells bytes only with those bits 0.
  for (const wrong of ['A', 'AAAAA', 'AB', 'AAC', `${handshake.slice(0, handshake.length - (handshake.length % 4))}A`]) assert.equal(review(wrong), HANDSHAKE_TAKES, wrong)
  // AA and AAA spell bytes, which are no signed text.
  for (const bytes of ['AA', 'AAA', '']) assert.match(review(bytes)!, /^handshake takes signed text/)
})

test('a handshake is signed text: three blocks, the text, an empty one and a signature, and nothing after', () => {
  const review = (bytes: Uint8Array) => check(CLIENT, 'review', { subject, [HANDSHAKE]: Buffer.from(bytes).toString('base64url') })
  const signedOnly = 'handshake takes signed text: three blocks, each its length in 4 bytes then its bytes, the text, an empty one and a signature'
  const text = canonical(shake())
  const made = frame(text)
  assert.equal(review(made), null)
  const two = made.subarray(0, made.length - 4 - MAIN_SIGNATURE_LENGTH)
  for (const wrong of [
    two,
    Buffer.concat([made, block(Buffer.alloc(0))]),
    Buffer.concat([made, Buffer.alloc(1)]),
    made.subarray(0, made.length - 1),
    frame(text, Buffer.from('locked')),
    frame(text, undefined, Buffer.alloc(0)),
    block(Buffer.from(text)),
    Buffer.concat([Buffer.from([0xff, 0xff, 0xff, 0xff]), made.subarray(4)]),
    Buffer.alloc(0),
  ]) {
    assert.equal(review(wrong), signedOnly)
  }
  // The signature is a main key's, 17,088 bytes, whatever they hold: whether it checks is each index's.
  // Any other length, an access key's 64 included, is refused, before the text is read; an empty one,
  // above, is no signature at all.
  assert.equal(review(frame(text, undefined, Buffer.alloc(MAIN_SIGNATURE_LENGTH))), null)
  for (const length of [64, MAIN_SIGNATURE_LENGTH - 1, MAIN_SIGNATURE_LENGTH + 1]) {
    assert.equal(review(frame(text, undefined, Buffer.alloc(length, 7))), SIGNATURE_TAKES, `${length} bytes`)
    assert.equal(review(frame('not a handshake', undefined, Buffer.alloc(length, 7))), SIGNATURE_TAKES, `${length} bytes`)
  }
})

test("a handshake's text is an object in canonical JSON, as hosts writes an entry's, and of version 1", () => {
  const review = (text: string | Uint8Array) => check(CLIENT, 'review', { subject, [HANDSHAKE]: frame(text).toString('base64url') })
  const notCanonical = "handshake takes its text an object in canonical JSON, as hosts writes an entry's"
  // At time 0, so each wrong spelling below is still no longer than a handshake can be.
  const text = canonical(shake(undefined, { time: 0 }))
  assert.equal(review(text), null)
  for (const wrong of [
    // Spaces, keys out of order, a number or a character spelled another way, a key twice.
    text.replace(',', ', '),
    JSON.stringify(shake(undefined, { time: 0 })),
    text.replace('"v":1', '"v":1.0'),
    text.replace('"folder":"8', '"folder":"\\u0038'),
    text.replace('{', '{"v":1,'),
    `${text} `,
    `﻿${text}`,
    // Not an object, or not JSON.
    'handshake',
    '[1]',
    '"handshake"',
    'null',
    '',
  ]) {
    assert.equal(review(wrong), notCanonical, wrong)
  }
  // Text that is not UTF-8: a byte that never starts a character, a character spelled long, and half of a pair.
  for (const bytes of [[0xff], [0xc0, 0x80], [0xed, 0xa0, 0x80], [0xe2, 0x82]]) {
    const at = Buffer.from(text).indexOf(giver.folder)
    assert.equal(review(Buffer.concat([Buffer.from(text).subarray(0, at), Buffer.from(bytes), Buffer.from(text).subarray(at)])), notCanonical, JSON.stringify(bytes))
  }
  const version = 'handshake is of a version this package does not know: v is 1'
  for (const v of [2, 0, '1', true, null]) assert.equal(review(canonical(shake(undefined, { v }))), version, JSON.stringify(v))
  const { v: _v, ...noVersion } = shake()
  assert.equal(review(canonical(noVersion)), version)
})

test("a handshake's text holds v, folder, time and handshake, each as the standards spell it, and nothing else", () => {
  const review = (value: object) => check(CLIENT, 'review', { subject, [HANDSHAKE]: signedText(value) })
  const made = shake()
  for (const key of ['folder', 'time', HANDSHAKE]) {
    const { [key]: _gone, ...rest } = made as { [key: string]: unknown }
    assert.equal(review(rest), HANDSHAKE_TAKES, `no ${key}`)
  }
  const wrong: [string, unknown][] = [
    ['folder', base58(Buffer.alloc(31, 7))],
    ['folder', `${giver.folder}/handshake`],
    ['folder', { folder: giver.folder }],
    ['time', -1],
    ['time', 1.5],
    ['time', String(T)],
    ['time', 2 ** 53],
    [HANDSHAKE, writer.folder],
    [HANDSHAKE, {}],
    [HANDSHAKE, { ...writer }],
    [HANDSHAKE, { profileId: id(R) }],
    [HANDSHAKE, true],
  ]
  // Each is refused: as no handshake, or, where it spells more than 160 bytes of text, as longer than one can be.
  for (const [key, value] of wrong) assert.equal(review({ ...made, [key]: value }), refusal({ ...made, [key]: value }), `${key} ${JSON.stringify(value)}`)
  // It names no key: the main key that signs it is the folder's own. With an access key's id, as an old
  // one named, its text is longer than a handshake can be; any key short enough is a field more.
  assert.equal(review({ ...made, key: KEY_ID }), HANDSHAKE_LONG)
  assert.equal(review({ ...shake(undefined, { time: 0 }), key: 1 }), HANDSHAKE_TAKES)
})

test('no other signed text reads as a handshake: text shaped as an entry, an item or a request, or with any field more, does not', () => {
  // Every kind the standards sign keeps a field no other has: an entry path, an item address, a request
  // request, a handshake handshake. So text signed as one is never read as another. The same main key
  // signs the profile entry, which names no key either: text shaped as one is refused too. That no
  // host reads a handshake as a profile entry is hosts' reader's to show.
  const review = (value: object) => check(CLIENT, 'review', { subject, [HANDSHAKE]: signedText(value) })
  const at = { v: 1, folder: giver.folder, key: KEY_ID, time: T }
  for (const value of [
    { v: 1, folder: giver.folder, path: 'profile', time: T },
    { v: 1, folder: giver.folder, path: 'profile', time: T, body: { label: KNITTER, hosts: ['https://host.example'], keys: [] } },
    { v: 1, folder: giver.folder, path: 'profile', time: T, body: { label: KNITTER }, [HANDSHAKE]: { folder: writer.folder } },
    { ...at, path: 'handshake/1' },
    { ...at, path: 'handshake/1', body: { [HANDSHAKE]: true } },
    { ...at, path: 'listing/jumper', body: { title: 'Merino hats' } },
    { ...at, address: writer.folder, body: { text: 'Hi' } },
    { ...at, request: 'list', after: 0 },
    shake(undefined, { path: 'handshake/1' }),
    shake(undefined, { address: writer.folder }),
    shake(undefined, { request: 'list' }),
    shake(undefined, { listing: { folder: giver.folder, id: 'jumper' } }),
    shake(undefined, { files: [] }),
    shake(undefined, { body: {} }),
    // At time 0, a field more fits in 160 bytes, so it is read, and refused as no handshake.
    shake(undefined, { time: 0, request: 'list' }),
    shake(undefined, { time: 0, files: [] }),
    shake(undefined, { time: 0, body: {} }),
  ]) {
    // Refused as no handshake, or, where its text is more than 160 bytes, as longer than one can be.
    assert.equal(review(value), refusal(value), JSON.stringify(value))
    assert.equal(checkHandshake(signedText(value)), refusal(value), JSON.stringify(value))
  }
})

test('the handshake pinned here, made by the standards themselves, reads as one from its giver to its receiver, and checks with nothing but itself', () => {
  // Made once from github.com/foundationforest/standards at 79f78b2, in a checkout of its own: keys'
  // mainKey from a seed of 32 bytes of 0x01 labelled knitting/knitter (the giver) and one of 0x02
  // labelled knitting/client (the receiver), each folder id hosts' folderIdOf of its public key; and
  // conversations' signText of { v: 1, folder, time, handshake: { folder } }, from the giver's folder id
  // for the receiver's, signed with keys' signMain by the giver's main key, read back by conversations'
  // readSigned and checked by keys' checkMain. The profile ids are keys' profileId of the same seeds and
  // labels.
  const { text, bytes: spelled } = pinned.current
  // Its text is this test's own canonical text of that value, and its framing this test's: so what
  // checkEntry reads here is what the standards make. Its text holds the four fields and nothing else:
  // no key, and no path, so it never reads as the profile entry the same main key signs.
  assert.equal(text, canonical({ v: 1, folder: giver.folder, time: T, [HANDSHAKE]: { folder: writer.folder } }))
  const value = JSON.parse(text)
  assert.deepEqual(Object.keys(value), ['folder', HANDSHAKE, 'time', 'v'])
  const bytes = Buffer.from(spelled, 'base64url')
  assert.equal(bytes.toString('base64url'), spelled)
  const signature = bytes.subarray(bytes.length - MAIN_SIGNATURE_LENGTH)
  assert.deepEqual(bytes, frame(text, undefined, signature))
  // What one weighs: 17,254 bytes, 23,006 characters as a review carries it.
  assert.deepEqual([bytes.length, spelled.length], [17_254, 23_006])
  // Its signature is of the first two blocks, by the main key whose public key is the folder id in its
  // own text, as keys' checkMain checks it: it needs nothing else, no key list and no host.
  const signed = bytes.subarray(0, bytes.length - 4 - MAIN_SIGNATURE_LENGTH)
  const publicKey = unbase58(value.folder)
  assert.equal(base58(publicKey), giver.folder)
  assert.ok(slh_dsa_sha2_128f.verify(signature, signed, publicKey))
  assert.ok(!slh_dsa_sha2_128f.verify(signature, signed, unbase58(writer.folder)))
  // A review by the receiver, of the giver by either id, carries it; one of anyone else's folder does not.
  for (const about of [{ folder: giver.folder }, { profileId: giver.profileId }]) assert.equal(check(CLIENT, 'review', { subject: about, score: '10', [HANDSHAKE]: spelled }), null)
  assert.equal(check(KNITTER, 'report', { subject: { folder: writer.folder }, text: 'x', [HANDSHAKE]: spelled }), "handshake is given by the subject: its folder is the subject's")
  // An app checks it on its own, as received or as text, and a message carries it.
  assert.equal(checkHandshake(bytes), null)
  assert.equal(checkHandshake(spelled), null)
  assert.equal(message({ text: 'Here is my handshake.', [HANDSHAKE]: spelled }), null)
})

test('an old handshake, signed by an access key, is refused in plain words', () => {
  // Made once from github.com/foundationforest/standards at 65e8c15, in a checkout of its own, from the
  // same seeds and labels: the giver's accessKey with the id KEY_ID, and conversations' signText of
  // { v: 1, folder, key, time, handshake: { folder } }, signed with that access key, 64 bytes.
  const { text, bytes: spelled } = pinned.old
  assert.equal(text, canonical(shake(undefined, { key: KEY_ID })))
  const bytes = Buffer.from(spelled, 'base64url')
  assert.deepEqual(bytes, frame(text, undefined, bytes.subarray(bytes.length - 64)))
  // Its signature is no main key's, so no review, report or message carries it, and no app keeps it.
  for (const about of [{ folder: giver.folder }, { profileId: giver.profileId }]) assert.equal(check(CLIENT, 'review', { subject: about, score: '10', [HANDSHAKE]: spelled }), SIGNATURE_TAKES)
  assert.equal(check(KNITTER, 'report', { subject: { folder: giver.folder }, text: 'x', [HANDSHAKE]: spelled }), SIGNATURE_TAKES)
  assert.equal(mine('report', { subject: { folder: giver.folder }, text: 'x', [HANDSHAKE]: spelled }), SIGNATURE_TAKES)
  assert.equal(message({ [HANDSHAKE]: spelled }), SIGNATURE_TAKES)
  assert.equal(checkHandshake(bytes), SIGNATURE_TAKES)
  assert.equal(checkHandshake(spelled), SIGNATURE_TAKES)
})

test('checkHandshake checks a handshake on its own, its bytes or them in base64url, as checkEntry checks one a review carries', () => {
  assert.equal(checkGiven, checkHandshake)
  const bytes = Buffer.from(handshake, 'base64url')
  for (const given of [handshake, bytes, new Uint8Array(bytes)]) assert.equal(checkHandshake(given), null)
  // From any giver, for anyone else: with no subject to hold it to, any giver fits.
  assert.equal(checkHandshake(signedText({ ...shake({ folder: giver.folder }), folder: writer.folder })), null)
  assert.equal(checkHandshake(signedText(shake({ folder: giver.folder }))), "handshake is for its giver's own folder: a handshake is given to someone else")
  for (const wrong of ['x', `${handshake}=`, 7, null, [...bytes]]) assert.equal(checkHandshake(wrong as string), HANDSHAKE_TAKES, JSON.stringify(wrong))
  assert.match(checkHandshake(new Uint8Array(0))!, /^handshake takes signed text/)
  assert.match(checkHandshake(bytes.subarray(1))!, /^handshake takes signed text/)
})

test('a handshake is at most 17,260 bytes, 23,014 characters in base64url, its longest spelling, and one longer is refused before it is decoded', () => {
  // The longest: both ids 44 characters, the most 32 bytes take in base58, for a profile id, at the largest time.
  const longest = signedText(shake({ profileId: writer.profileId }, { time: 2 ** 53 - 1 }))
  const bytes = Buffer.from(longest, 'base64url')
  assert.deepEqual([bytes.length, longest.length], [17_260, 23_014])
  for (const given of [longest, bytes]) assert.equal(checkHandshake(given), null)
  assert.equal(check(CLIENT, 'review', { subject, [HANDSHAKE]: longest }), null)
  assert.equal(message({ [HANDSHAKE]: longest }), null)
  // One more, a character or a byte, is refused as that, whatever it holds.
  const over = `${longest}A`
  for (const given of [over, Buffer.concat([bytes, Buffer.alloc(1)])]) assert.equal(checkHandshake(given), HANDSHAKE_LONG)
  assert.equal(check(CLIENT, 'review', { subject, [HANDSHAKE]: over }), HANDSHAKE_LONG)
  assert.equal(message({ [HANDSHAKE]: over }), HANDSHAKE_LONG)
})

// A message's body: what two apps put in it, so each reads the other's.

// Proofs as verifiers writes them for one reader: checkMessage looks no further than that each is an
// object, so these need only look like them.
const factsProof = { key: 'a'.repeat(64), name: 'verifier.example', profileId: writer.profileId, version: '1', time: T, to: giver.folder, shown: [{ name: 'name', value: 'Ana' }], match: '12345', proof: 'AAAA' }
const verificationProof = { key: 'a'.repeat(64), name: 'verifier.example', profileId: writer.profileId, version: '2', time: T, to: giver.folder, proof: 'AAAA' }
const fountain = { lat: '40.4153', lon: '-3.6845', radiusKm: 0 }
const listingAt = { folder: giver.folder, id: 'jumper-1' }
const PLACE_TAKES = 'place takes { lat, lon, radiusKm }: lat and lon as decimal text, and radiusKm in whole kilometres'
const CONNECT_TAKES = 'connect takes true, and nothing else: leave it out to ask nothing'
const PROOF_TAKES = (key: string) => `${key} takes a proof as verifiers writes one: an object that holds its version as text, put in the body as verifiers gives it`
const DEEP = (key: string) => `${key} is nested deeper than conversations signs: at most 16 deep, counted from the message, whose body is 1 deep`
/** 'x' in `n` lists, one inside the next. */
const nested = (n: number): unknown => (n === 0 ? 'x' : [nested(n - 1)])
const LISTING_TAKES = 'listing takes { folder, id }: the folder id the listing is in, and its id there, the one segment after listing/ in its path'

test('a message body may hold text, a place, a listing, a handshake, connect and proofs, any of them or none, in both entries', () => {
  assert.equal(messageGiven, checkMessage)
  for (const body of [
    {},
    { text: 'Thursday at 5?' },
    { text: 'Here, by the fountain.', place: fountain },
    { text: 'Is it still free?', listing: listingAt },
    { handshake },
    // A connect alone is the writer's word; with a facts proof, the name is a verifier's.
    { connect: true },
    { connect: true, text: "It's Ana, from the climbing gym.", factsProof },
    // An ID check got later comes on its own, with no connect.
    { factsProof },
    { verificationProof },
    { text: 'All of it.', place: fountain, listing: listingAt, handshake, connect: true, factsProof, verificationProof },
  ]) {
    assert.equal(message(body), null, JSON.stringify(body))
  }
})

test('a reader skips a field it does not know, spelled and stored as hosts stores a body', () => {
  assert.equal(message({ text: 'hi', reaction: 'thumbs', later: { any: ['thing', 2] } }), null)
  // A key is at most 64 characters: 64 fits.
  assert.equal(message({ ['x'.repeat(64)]: 'hi' }), null)
  for (const name of ['two words', 'Text', '1st', 'x'.repeat(65)]) {
    assert.equal(message({ [name]: 'hi' }), `${JSON.stringify(name)} is no field name as hosts spells a key: a lowercase letter, then letters and digits, at most 64`)
  }
  assert.equal(message({ later: 1.5 }), `later is not ${NARROW}`)
  assert.equal(message({ later: { 'Bad key': 1 } }), `later is not ${NARROW}`)
  assert.equal(message({ text: '\uD800' }), `text is not ${NARROW}`)
  assert.equal(messageDirect({ later: undefined }), `later is not ${NARROW}`)
  assert.equal(messageDirect({ later: [1, , 3] }), `later is not ${NARROW}`)
  for (const body of [[], null, 'hi', 7]) assert.equal(message(body), "a message's body is an object of its fields", JSON.stringify(body))
  for (const body of [new Map(), new Date(0), Object.create({ text: 'hi' })]) assert.equal(messageDirect(body), "a message's body is an object of its fields")
})

test('each field a message body knows takes its own shape, the first wrong one in the body answered', () => {
  for (const text of [7, null, ['hi'], { text: 'hi' }]) assert.equal(message({ text }), 'text takes text', JSON.stringify(text))
  assert.equal(messageDirect({ text: undefined }), 'text takes text')
  // One place, as the place type writes one.
  for (const place of [{ ...fountain, lat: '91' }, { ...fountain, radiusKm: -1 }, { ...fountain, name: 'the fountain' }, [fountain], 'the fountain']) {
    assert.equal(message({ place }), PLACE_TAKES, JSON.stringify(place))
  }
  // A listing as a review names one.
  for (const listing of [{ ...listingAt, more: 1 }, { ...listingAt, id: 'Listing/1' }, { ...listingAt, folder: 'x' }, { folder: giver.folder }, `${giver.folder}/listing/jumper-1`]) {
    assert.equal(message({ listing }), LISTING_TAKES, JSON.stringify(listing))
  }
  // connect says yes one way; no is leaving it out.
  for (const connect of [false, 'yes', 1, {}, null, [true]]) assert.equal(message({ connect }), CONNECT_TAKES, JSON.stringify(connect))
  for (const proof of ['x', [], null, 7]) {
    assert.equal(message({ factsProof: proof }), PROOF_TAKES('factsProof'))
    assert.equal(message({ verificationProof: proof }), PROOF_TAKES('verificationProof'))
  }
  // The first wrong field, in the body's order.
  assert.equal(message({ connect: 'yes', text: 7 }), CONNECT_TAKES)
  assert.equal(message({ text: 7, connect: 'yes' }), 'text takes text')
})

test("a proof in a message is verifiers': checkMessage reads only that it holds its version as text, so a version it does not know still fits", () => {
  for (const proof of [{ ...factsProof, version: '9', more: { any: 'thing' } }, { version: '' }]) {
    assert.equal(message({ factsProof: proof }), null)
    assert.equal(message({ verificationProof: proof }), null)
  }
  // verifiers gives { factsProof } and { verificationProof }: put in a body as given, never wrapped twice.
  assert.equal(message({ connect: true, ...{ factsProof } }), null)
  assert.equal(message({ factsProof: { factsProof } }), PROOF_TAKES('factsProof'))
  assert.equal(message({ verificationProof: { verificationProof } }), PROOF_TAKES('verificationProof'))
  for (const version of [1, null, ['1'], { v: '1' }]) assert.equal(message({ factsProof: { ...factsProof, version } }), PROOF_TAKES('factsProof'), JSON.stringify(version))
  const { version: _version, ...unversioned } = factsProof
  for (const proof of [{}, unversioned, { anything: ['at', 'all'] }]) assert.equal(message({ factsProof: proof }), PROOF_TAKES('factsProof'))
  // What verifiers writes holds its own keys, so the body as a whole stays as hosts stores it.
  assert.equal(message({ factsProof: { ...factsProof, time: 1.5 } }), `factsProof is not ${NARROW}`)
})

test('nothing passes that conversations cannot sign: nested no deeper than 16, counted as it counts, and a value that holds itself answered in words', () => {
  // The message is 0 deep and its body 1, so a field is 2 deep: 'x' in 14 lists is 16 deep, in 15 it is 17.
  assert.equal(message({ later: nested(14) }), null)
  assert.equal(message({ later: nested(15) }), DEEP('later'))
  assert.equal(message({ text: 'hi', later: { a: { b: nested(13) } } }), DEEP('later'))
  assert.equal(message({ factsProof: { ...factsProof, shown: nested(14) } }), DEEP('factsProof'))
  // A value that holds itself, which JSON cannot carry: an answer, not a throw.
  const loop: { [key: string]: unknown } = { version: '1' }
  loop.self = loop
  assert.equal(messageDirect({ later: loop }), DEEP('later'))
  assert.equal(messageDirect({ factsProof: loop }), DEEP('factsProof'))
  const list: unknown[] = []
  list.push(list)
  assert.equal(messageDirect({ later: list }), DEEP('later'))
  const body: { [key: string]: unknown } = {}
  body.self = body
  assert.equal(messageDirect(body), DEEP('self'))
})

test('a handshake in a message is checked last, as checkHandshake checks one on its own', () => {
  // From any giver, for anyone else: whom it is from and for is the reader's app's to compare.
  assert.equal(message({ handshake: signedText({ ...shake({ folder: giver.folder }), folder: writer.folder }) }), null)
  for (const wrong of ['x', `${handshake}=`, 7, null, signedText(shake({ folder: giver.folder })), signedText(shake(undefined, { path: 'handshake/1' }))]) {
    assert.equal(message({ handshake: wrong }), checkHandshake(wrong as string), JSON.stringify(wrong))
    assert.notEqual(checkHandshake(wrong as string), null)
  }
  assert.equal(message({ handshake: 'x' }), HANDSHAKE_TAKES)
  // Every other field, and the body as hosts stores it, come first.
  assert.equal(message({ handshake: 'x', text: 7 }), 'text takes text')
  assert.equal(message({ handshake: 'x', later: 1.5 }), `later is not ${NARROW}`)
  // Its bytes, not base64url: JSON carries no bytes, and hosts stores none.
  assert.equal(messageDirect({ handshake: Buffer.from(handshake, 'base64url') }), `${HANDSHAKE} is not ${NARROW}`)
})

test('a handshake nested deep is answered, not thrown: thousands deep, by its length, and as deep as its length allows, by its depth, read before its text, as hosts reads one', () => {
  // 10,000 deep, 20 KB: walked whole, its canonical text would run the stack out. It is longer than a
  // handshake can be, so it is refused unread.
  const deep = frame(`{"a":${'['.repeat(10_000)}${']'.repeat(10_000)}}`)
  assert.equal(checkHandshake(deep), HANDSHAKE_LONG)
  assert.equal(checkHandshake(deep.toString('base64url')), HANDSHAKE_LONG)
  assert.equal(message({ handshake: deep.toString('base64url') }), HANDSHAKE_LONG)
  for (const kind of ['review', 'report']) assert.equal(check(CLIENT, kind, { subject, handshake: deep.toString('base64url') }), HANDSHAKE_LONG)
  // As deep as 160 bytes of text go, 76 lists, it is read, and refused by its depth.
  const takes = `${HANDSHAKE} takes its text an object in canonical JSON, as hosts writes an entry's`
  const deepest = frame(`{"a":${'['.repeat(76)}${']'.repeat(76)}}`)
  assert.equal(Buffer.from(deepest).length, 17_258)
  assert.equal(checkHandshake(deepest), takes)
  assert.equal(message({ handshake: deepest.toString('base64url') }), takes)
  // The text's top object is 0 deep, as hosts counts it: 'x' in 15 lists under a key is 16 deep, and read; in 16, it is 17.
  const nestedText = (lists: number) => frame(`{"a":${'['.repeat(lists)}"x"${']'.repeat(lists)}}`)
  assert.equal(checkHandshake(nestedText(15)), `${HANDSHAKE} is of a version this package does not know: v is 1`)
  assert.equal(checkHandshake(nestedText(16)), takes)
  // A handshake that is no text at all, nested deep or holding itself, is not JSON as hosts stores it.
  let list: unknown = 'x'
  for (let i = 0; i < 10_000; i++) list = [list]
  const loop: unknown[] = []
  loop.push(loop)
  for (const value of [list, loop]) assert.equal(direct(CLIENT, 'review', { subject, handshake: value }), `${HANDSHAKE} is not ${NARROW}`)
})

test('checkAnswer checks one answer as checkEntry checks that field, in its words: its type, and what a name the format knows takes', () => {
  const by = (label: string, kind = 'listing') => Object.fromEntries(ask(label, kind).map((f) => [f.name, f]))
  const [knitter, client, review] = [by(KNITTER), by(CLIENT), by(CLIENT, 'review')]
  // Its type.
  assert.equal(checkOne(client.chest!, { from: '80', to: '90' }), null)
  assert.equal(checkOne(client.chest!, '01'), `chest takes ${client.chest!.takes}`)
  assert.equal(checkOne(client.due!, { on: '2026-12-05', start: '10:00', zone: 'Europe/Madrid' }), null)
  assert.equal(checkOne(client.due!, { on: '2026-02-29' }), `due takes ${client.due!.takes}`)
  // A price in a listing by a role spots is for is for one spot, and says so, as checkEntry does.
  assert.match(knitter.deposit!.takes, /the amount is for one spot$/)
  assert.equal(checkOne(knitter.deposit!, { amount: '-5', currency: 'EUR' }), `deposit takes ${knitter.deposit!.takes}`)
  // One answer of a field with several, never the list: an app checks each, and checkEntry the list.
  assert.equal(checkOne(knitter.kind!, 'hat'), null)
  assert.equal(checkOne(knitter.kind!, ['hat']), 'kind takes one of jumper, cardigan, scarf, hat, socks')
  assert.equal(checkOne(client.yarns!, 'merino'), null)
  // Never when, a role's rules, or whether the entry names a photo's file: those are the entry's.
  assert.equal(checkOne(knitter.size!, 'm'), null)
  assert.equal(checkOne(knitter.photos!, 'f'.repeat(64)), null)
  // What a name the format knows takes: a listing's title and spots, and a review's score, which the kind says.
  assert.equal(checkOne(client.title!, 'a'.repeat(61)), 'title takes one line of at most 60 characters')
  assert.equal(checkOne(knitter.spots!, '2.5'), 'spots takes one whole number from 0 as decimal text, such as "4", where "0" is full')
  assert.equal(checkOne(review.score!, '8.5', 'review'), null)
  assert.equal(checkOne(review.score!, '11', 'review'), 'score takes one number from "1" to "10" with at most one decimal, such as "8.5"')
  assert.equal(checkOne({ name: 'score', type: 'number' }, '11'), null)
  // JSON as hosts stores it.
  assert.equal(checkOne(client.description!, 'Merino \uDDF6'), `description is not ${NARROW}`)
  // A key set to undefined, which JSON never carries: on each entry, as a replay through JSON would drop it.
  for (const m of [shapes, browser]) {
    assert.equal(m.checkAnswer(client.chest!, { from: '9', to: undefined }), `chest is not ${NARROW}`)
    assert.equal(m.match(client.chest!, { from: '9', to: undefined }, '9'), false)
    assert.equal(m.match(client.chest!, { from: '9' }, '9'), true)
  }
  // A field or a kind that is none: why, as for an answer.
  for (const field of [{ type: 'text' }, { name: 'shade', type: 'colour' }, 'title', null]) {
    assert.equal(checkOne(field as Named, 'x'), 'checkAnswer takes a field as ask gives it: with its name, and one of the eight types')
  }
  assert.equal(checkOne(client.title!, 'x', 'vouch'), 'vouch is not a kind of entry: the kinds are listing, review, report and connection')
  // And checkEntry agrees, field by field, on answers of every type: in the same words where a field takes
  // one answer, and with the same yes or no where it takes several, whose words are for the list.
  const pool: unknown[] = [
    'merino', '', 'a'.repeat(61), '4', '2.5', '01', '11', 'hat', 'm', 'es', 'PT', 'in-person', photo.sha256, 'https://example.com',
    madrid, { ...madrid, radiusKm: 1.5 }, price, { amount: '30', currency: 'EUR' }, { from: '1', to: '3' }, { from: '3', to: '1' },
    { on: '2026-12-05' }, { every: ['monday'], start: '10:00', zone: 'Europe/Madrid' }, { on: '2026-12-05', zone: 'Europe/Madrid' }, 7, null, true, [], ['merino'], {},
  ]
  let [compared, fit] = [0, 0]
  for (const [label, kind] of [[KNITTER, 'listing'], [CLIENT, 'listing'], [CLIENT, 'review'], [KNITTER, 'report']]) {
    for (const field of ask(label!, kind)) {
      // What its when names, so it applies.
      const needs = Object.fromEntries(Object.entries(field.when ?? {}).map(([other, values]) => [other, [values[0]]]))
      for (const v of pool) {
        const body = { ...(kind === 'listing' ? {} : { subject }), ...needs, [field.name]: field.several ? [v] : v }
        const entry = check(label!, kind!, body, [{ sha256: typeof v === 'string' ? v : '' }])
        const one = checkOne(field, v, kind)
        if (field.several) assert.equal(one === null, entry === null, `${label} ${field.name} ${JSON.stringify(v)}`)
        else assert.equal(one, entry, `${label} ${field.name} ${JSON.stringify(v)}`)
        compared++
        if (one === null) fit++
      }
    }
  }
  assert.ok(compared > 1000 && fit > 50 && fit < compared / 2, `${fit} of ${compared} fit`)
})

// Question 2: do these two answers match?

const date: Named = { name: 'when', type: 'date' }
const dates: Named = { name: 'days', type: 'date', several: true }
const Z = 'Europe/Madrid'
const weekdays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday']

test('a cleaner free Monday to Friday 9 to 17 and Saturday 10 to 14', () => {
  const cleaner = [{ every: weekdays, start: '09:00', end: '17:00', zone: Z }, { every: ['saturday'], start: '10:00', end: '14:00', zone: Z }]
  const client = (answer: object) => match(dates, cleaner, [answer])
  assert.equal(client({ on: '2026-11-24' }), true, 'Tuesday 24 November')
  assert.equal(client({ on: '2026-11-22' }), false, 'Sunday 22 November')
  assert.equal(client({ on: '2026-11-21', start: '16:00', zone: Z }), false, 'Saturday 21 November at 16:00')
  assert.equal(client({ on: '2026-11-21', start: '11:00', zone: Z }), true, 'Saturday 21 November at 11:00')
  assert.equal(client({ from: '2026-11-24', to: '2026-11-28' }), true, 'between 24 and 28 November')
  assert.equal(client({ every: ['tuesday'], start: '09:00', end: '12:00', zone: Z }), true, 'every Tuesday 9 to 12')
  assert.equal(client({ every: ['sunday'] }), false, 'every Sunday')
})

test('a tutor in Madrid and a student in Monterrey meet where their real hours overlap', () => {
  const student = { every: ['monday'], start: '09:00', end: '12:00', zone: 'America/Monterrey' }
  assert.equal(match(date, { every: ['monday'], start: '16:00', end: '20:00', zone: Z }, student), true)
  assert.equal(match(date, { every: ['monday'], start: '09:00', end: '12:00', zone: Z }, student), false)
})

test('spans of days overlap, and a repeat with no end runs on', () => {
  const host = { from: '2027-06-01', to: '2027-08-31' }
  assert.equal(match(date, host, { from: '2027-08-20', to: '2027-09-10' }), true)
  assert.equal(match(date, host, { from: '2027-10-01', to: '2027-10-31' }), false)
  assert.equal(match(date, { every: ['saturday'], from: '2027-06-01' }, { from: '2027-10-01', to: '2027-10-31' }), true)
})

test('a weekly tour meets the days a guest is there', () => {
  const tour = { every: ['saturday'], from: '2027-05-01', to: '2027-09-30', start: '10:00', zone: 'Europe/Lisbon' }
  assert.equal(match(date, tour, { from: '2027-07-03', to: '2027-07-09' }), true)
  assert.equal(match(date, tour, { from: '2027-11-01', to: '2027-11-30' }), false)
})

test('several answers match when any pair does', () => {
  const guide = [{ on: '2027-04-02' }, { on: '2027-04-09' }, { on: '2027-04-16' }]
  assert.equal(match(dates, guide, [{ on: '2027-04-09' }]), true)
  assert.equal(match(dates, guide, [{ on: '2027-04-10' }]), false)
})

test("hours apply to each day of a span, and an end before the start runs past midnight", () => {
  const event = { from: '2026-12-05', to: '2026-12-07', start: '09:00', end: '14:00', zone: Z }
  assert.equal(match(date, event, { on: '2026-12-06', start: '15:00', end: '18:00', zone: Z }), false)
  assert.equal(match(date, event, { on: '2026-12-06', start: '08:00', end: '11:00', zone: Z }), true)
  const friday = { every: ['friday'], start: '22:00', end: '02:00', zone: Z }
  assert.equal(match(date, friday, { on: '2026-11-21', start: '01:00', zone: Z }), true)
  assert.equal(match(date, friday, { every: ['saturday'], start: '01:00', zone: Z }), true)
  assert.equal(match(date, friday, { on: '2026-11-21', start: '03:00', zone: Z }), false)
})

test('days with no hours are whole days, read in the zone of the answer they meet', () => {
  assert.equal(match(date, { every: weekdays }, { every: ['wednesday'], start: '17:00', end: '19:00', zone: Z }), true)
  assert.equal(match(date, { every: weekdays }, { on: '2026-11-18', start: '17:00', end: '19:00', zone: Z }), true)
  // Late on Saturday in Tokyo is still Saturday there: a Sunday with no hours of its own does not meet it.
  assert.equal(match(date, { on: '2026-11-22' }, { on: '2026-11-21', start: '23:00', zone: 'Asia/Tokyo' }), false)
  assert.equal(match(date, { on: '2026-11-21' }, { on: '2026-11-21', start: '23:00', zone: 'Asia/Tokyo' }), true)
})

test("a New York tutor's Mondays at 16:00 read as 16:00 in New York, in January and in July", () => {
  const tutor = { every: ['monday'], start: '16:00', zone: 'America/New_York' }
  assert.equal(match(date, tutor, { on: '2027-01-04', start: '21:00', zone: 'UTC' }), true)
  assert.equal(match(date, tutor, { on: '2027-01-04', start: '20:00', zone: 'UTC' }), false)
  assert.equal(match(date, tutor, { on: '2027-07-05', start: '20:00', zone: 'UTC' }), true)
  assert.equal(match(date, tutor, { on: '2027-07-05', start: '21:00', zone: 'UTC' }), false)
})

test('two weekly answers are compared in the week of a given day', () => {
  // Madrid moves its clocks on 28 March 2027, New York on 14 March: in between, 15:00 in Madrid is 10:00 in New York, not 9:00.
  const madrid15 = { every: ['monday'], start: '15:00', zone: Z }
  const ny9 = { every: ['monday'], start: '09:00', end: '09:30', zone: 'America/New_York' }
  assert.equal(shapes.match(date, madrid15, ny9, { today: '2026-11-17' }), true)
  assert.equal(shapes.match(date, madrid15, ny9, { today: '2027-03-17' }), false)
  assert.throws(() => shapes.match(date, madrid15, ny9, { today: '17/11/2026' }), { message: 'today is "17/11/2026", and takes a day as YYYY-MM-DD' })
})

test('hours hold their start and not their end, each read in its zone', () => {
  const saturday = { on: '2026-11-28', start: '06:00', end: '12:00', zone: Z }
  assert.equal(match(date, saturday, { on: '2026-11-28', start: '06:00', zone: Z }), true)
  assert.equal(match(date, saturday, { on: '2026-11-28', start: '11:59', zone: Z }), true)
  assert.equal(match(date, saturday, { on: '2026-11-28', start: '12:00', zone: Z }), false)
  assert.equal(match(date, saturday, { on: '2026-11-28', start: '05:00', end: '06:30', zone: Z }), true)
  assert.equal(match(date, saturday, { on: '2026-11-28' }), true, 'the whole of that day')
  assert.equal(match(date, saturday, { on: '2026-11-29' }), false)
  // A span that starts where another ends shares no moment with it.
  assert.equal(match(date, saturday, { on: '2026-11-28', start: '12:00', end: '18:00', zone: Z }), false)
  // 9:00 to 12:00 in London is 10:00 to 13:00 in Madrid in November.
  const london = { on: '2026-11-26', start: '09:00', end: '12:00', zone: 'Europe/London' }
  assert.equal(match(date, london, { on: '2026-11-26', start: '12:30', end: '13:30', zone: Z }), true)
  assert.equal(match(date, london, { on: '2026-11-26', start: '13:00', zone: Z }), false)
})

test('places match when their circles touch', () => {
  const place: Named = { name: 'area', type: 'place' }
  const getafe = { lat: '40.3083', lon: '-3.7327', radiusKm: 10 }
  const toledo = { lat: '39.8628', lon: '-4.0273', radiusKm: 5 }
  const retiro = { lat: '40.4153', lon: '-3.6845', radiusKm: 0 }
  assert.equal(match(place, madrid, getafe), true)
  assert.equal(match(place, madrid, toledo), false)
  assert.equal(match(place, retiro, madrid), true)
})

test('numbers match when they overlap, choices when the same, and an answer left out matches anything', () => {
  const age: Named = { name: 'age', type: 'number', unit: 'years' }
  assert.equal(match(age, { from: '9', to: '11' }, '10'), true)
  assert.equal(match(age, { from: '18' }, { from: '30', to: '40' }), true)
  assert.equal(match(age, { to: '6' }, '7'), false)
  assert.equal(match({ ...age, several: true }, [{ from: '3', to: '5' }, { from: '9', to: '11' }], [{ from: '6', to: '8' }]), false)
  assert.equal(match({ ...age, several: true }, [{ from: '3', to: '5' }, { from: '9', to: '11' }], ['10']), true)
  const kind: Named = { name: 'kind', type: 'choice', values: ['hat', 'socks'] }
  assert.equal(match(kind, 'hat', 'hat'), true)
  assert.equal(match(kind, 'hat', 'socks'), false)
  assert.equal(match({ ...kind, several: true }, ['hat', 'socks'], ['socks']), true)
  for (const field of [age, kind, date, { ...kind, several: true as const }]) assert.equal(match(field, undefined, ['10']), true)
  assert.equal(match({ name: 'area', type: 'place', several: true }, [{ lat: '40.4168', lon: '-3.7038', radiusKm: 5 }], undefined), true)
})

test("prices: the offer's costs no more than the request's, in the same currency and the same per", () => {
  const field: Named = { name: 'price', type: 'price', hourly: true }
  const offer = { amount: '35', currency: 'EUR' }
  assert.equal(match(field, offer, { amount: '35', currency: 'EUR' }), true)
  assert.equal(match(field, offer, { amount: '34.99', currency: 'EUR' }), false)
  const hour = { amount: '20', currency: 'EUR', per: 'hour' }
  assert.equal(match(field, hour, { amount: '25', currency: 'EUR', per: 'hour' }), true)
  assert.equal(match(field, hour, { amount: '15', currency: 'EUR', per: 'hour' }), false)
  // Prices that cannot be compared never block: another currency, or one per hour and one for the whole deal.
  assert.equal(match(field, offer, { amount: '10', currency: 'USD' }), true)
  assert.equal(match(field, hour, { amount: '10', currency: 'EUR' }), true)
})

test("spots: the offer's are at least the request's", () => {
  const spots: Named = { name: 'spots', type: 'number' }
  assert.equal(match(spots, '12', '3'), true)
  assert.equal(match(spots, '3', '3'), true)
  assert.equal(match(spots, '2', '3'), false)
  assert.equal(match(spots, '0', '1'), false)
  assert.equal(match(spots, undefined, '3'), true)
  assert.equal(match(spots, '0', undefined), true)
  // The same answers in a number by another name overlap, or not.
  assert.equal(match({ ...spots, name: 'rooms' }, '12', '3'), false)
  // A field with no name could be spots, so match throws rather than guess.
  assert.throws(() => shapes.match({ type: 'number' } as Named, '12', '3'), { message: 'match takes a field with its name, as ask gives it' })
})

test('text, a photo and a link are read, not matched', () => {
  const answers = { text: ['a', 'b'], photo: [photo.sha256, 'f'.repeat(64)], link: ['https://example.com', 'http://knit.example/shop'] }
  for (const [type, [a, b]] of Object.entries(answers)) assert.equal(match({ name: type, type } as Named, a, b), true)
})

test('an answer that does not fit, or more answers than a field takes, matches nothing', () => {
  for (const type of ['photo', 'link'] as const) assert.equal(match({ name: type, type }, 'a', 'b'), false)
  const sizes: Named = { name: 'size', ...knitting.listing.size! }
  assert.equal(match(sizes, ['m', 'xxl'], 'm'), false)
  assert.equal(match(sizes, 'm', 7), false)
  const yarns: Named = { name: 'yarns', ...knitting.listing.yarns! }
  const many = Array.from({ length: 51 }, (_, i) => `yarn ${i}`)
  assert.equal(match(yarns, many.slice(0, 50), 'x'), true)
  assert.equal(match(yarns, many, 'x'), false)
  // A price and spots are one answer each side.
  const price: Named = { name: 'price', ...knitting.listing.price! }
  assert.equal(match(price, [{ amount: '10', currency: 'EUR' }], { amount: '20', currency: 'EUR' }), false)
  assert.equal(match({ name: 'spots', type: 'number' }, ['3'], '1'), false)
  assert.equal(match({ name: 'spots', type: 'number' }, '2.5', '1'), false)
  // A day that does not exist, or a zone this runtime does not know.
  const when: Named = { name: 'when', type: 'date' }
  assert.equal(match(when, { on: '2026-02-30' }, { on: '2026-02-28' }), false)
  assert.equal(match(when, { on: '2026-12-05', start: '10:00', zone: 'Mars/Olympus' }, { on: '2026-12-05' }), false)
  // Every spelling of a zone the runtime knows is that zone, as Intl reads it.
  assert.equal(match(when, { on: '2026-12-05', start: '10:00', zone: 'EUROPE/madrid' }, { on: '2026-12-05', start: '10:00', zone: 'Europe/Madrid' }), true)
})

// Question 3: what does this market ask this role?

test("a market asks a role its fields in order: title, description, the preview, the rest, each after the fields its when names, then contact", () => {
  assert.deepEqual(ask(KNITTER).map((f) => f.name), ['title', 'description', 'kind', 'photos', 'price', 'wearer', 'size', 'age', 'chest', 'footLength', 'yarns', 'deposit', 'spots', 'days', 'handover', 'area', 'meet', 'shipsTo', 'languages', 'shop', 'contact'])
  assert.deepEqual(ask(CLIENT).map((f) => f.name), ['title', 'description', 'kind', 'price', 'wearer', 'size', 'age', 'chest', 'footLength', 'yarns', 'due', 'handover', 'area', 'meet', 'languages', 'contact'])
  // Title, then description, come first even where the preview names description later, or the file holds it later.
  const late = { ...knitting, preview: ['kind', 'description'], listing: { kind: knitting.listing.kind!, description: knitting.listing.description! } }
  assert.deepEqual(loadGiven({ ...given, markets: [late] }).ask(CLIENT).map((f) => f.name), ['title', 'description', 'kind', 'contact'])
  // A market with no description still asks its title first.
  const bare = { ...knitting, preview: undefined, listing: { kind: knitting.listing.kind! } }
  assert.deepEqual(loadGiven({ ...given, markets: [bare] }).ask(CLIENT).map((f) => f.name), ['title', 'kind', 'contact'])
  assert.throws(() => shapes.ask('knitting/seller'), { message: 'seller is not a role in knitting: its roles are knitter, client' })
  assert.throws(() => shapes.ask('knitting'), { message: 'knitting is not a label: people, or <market>/<role>' })
})

test("each field comes with its words: the role's, or else the field's, or else its label, or else its name in words", () => {
  const by = (label: string, kind = 'listing') => Object.fromEntries(ask(label, kind).map((f) => [f.name, f]))
  const knitter = by(KNITTER)
  const client = by(CLIENT)
  assert.equal(knitter.area!.question, 'Where can you hand work over?')
  assert.deepEqual(knitter.area!.start, { radiusKm: 10 })
  assert.equal(client.area!.question, 'Where do you live?')
  assert.equal(client.area!.hint, 'Your neighbourhood and town, never your door.')
  assert.deepEqual(client.area!.start, { radiusKm: 1 })
  assert.equal(knitter.shipsTo!.label, 'Ships to')
  assert.equal(client.footLength!.label, 'Foot length')
  assert.equal(client.footLength!.question, 'Foot length')
  assert.deepEqual(client.footLength!.start, { range: false })
  assert.deepEqual(knitter.age!.start, { range: true })
  assert.deepEqual(client.age!.start, { range: false })
  assert.equal(client.chest!.hint, 'Round its widest part, in centimetres.')
  assert.deepEqual(client.due!.start, { way: 'day', hours: false })
  // A start merges, key by key: the role's over the field's, the field's over the type's own.
  assert.deepEqual(knitter.meet!.start, { way: 'from-to', hours: true })
  assert.deepEqual(client.meet!.start, { way: 'day', hours: true })
  // A price opens per hour where the role's start says so, or else as a total.
  assert.deepEqual(knitter.price!.start, { per: 'hour' })
  assert.deepEqual(client.price!.start, {})
  assert.deepEqual(knitter.deposit!.start, {})
  // A role may have its own label; the field's is the fallback.
  assert.equal(client.price!.label, 'Budget')
  assert.equal(knitter.price!.label, 'Price')
  assert.equal(client.yarns!.question, 'Yarns')
  assert.equal(knitter.description!.question, 'What do you knit, and how?')
  assert.equal(knitter.description!.ask!.long, true)
  assert.equal(knitter.contact!.question, 'How can people reach you outside Forest?')
  assert.equal(client.title!.label, 'Title')
  assert.equal(client.title!.question, 'What is it, in a few words?')
  assert.equal(client.title!.hint, "What someone would search for, such as Levi's 501 jeans or Tennis for beginners.")
  assert.equal(client.title!.ask!.long, undefined)
  assert.deepEqual(client.size!.choices!.slice(0, 2), [{ value: 'xs', label: 'XS' }, { value: 's', label: 'S' }])
  assert.deepEqual(client.handover!.choices, [{ value: 'in-person', label: 'In person' }, { value: 'shipped', label: 'Shipped' }])
  // A picker never shows a lower-case label: each choice reads as if it stood alone.
  assert.deepEqual(client.wearer!.choices!.at(-1), { value: 'children', label: 'Children and babies' })
  assert.deepEqual(client.languages!.choices!.find((c) => c.value === 'es'), { value: 'es', label: 'Spanish' })
  assert.equal(client.languages!.choices!.length, Object.keys(lists.languages).length)
  assert.equal(client.kind!.takes, 'a list of one or more, each different, each one of jumper, cardigan, scarf, hat, socks')
  assert.equal(client.kind!.several, true)
  assert.deepEqual(client.size!.when, knitting.listing.size!.when)
  // A review asks the same in every market, by any role.
  for (const label of [KNITTER, CLIENT]) {
    const review = by(label, 'review')
    assert.equal(review.score!.question, 'How did it go, from 1 to 10?')
    assert.equal(review.text!.label, 'Review')
    assert.equal(review.text!.ask!.long, true)
  }
})

test("previewOf gives a market's preview, or else price, then its place fields, of those it has", () => {
  assert.deepEqual(previewOf(knitting), knitting.preview)
  const { preview: _preview, ...none } = knitting
  assert.deepEqual(previewOf(none), ['price', 'area'])
})

test("labelOf and valuesOf give a choice's values and how each reads, as ask's choices do", () => {
  assert.equal(labelGiven, labelOf)
  assert.equal(valuesGiven, valuesOf)
  const client = Object.fromEntries(ask(CLIENT).map((f) => [f.name, f]))
  for (const name of ['kind', 'size', 'wearer', 'languages']) {
    const field = knitting.listing[name]!
    assert.deepEqual(valuesOf(field, lists).map((value) => ({ value, label: labelOf(field, value, lists) })), client[name]!.choices)
  }
  assert.equal(labelOf(knitting.listing.wearer!, 'children', lists), 'Children and babies')
  assert.equal(labelOf(knitting.listing.wearer!, 'children', lists, false), 'children and babies')
  assert.equal(labelOf(knitting.listing.languages!, 'es', lists), 'Spanish')
  assert.deepEqual(valuesOf({ type: 'text' }, lists), [])
})

test('a name in words reads as people write it, and every shared field has a label', () => {
  for (const fields of Object.values(SHARED)) for (const field of Object.values(fields)) assert.ok(field.ask?.label)
  assert.equal(nameWords('footLength'), 'Foot length')
  assert.equal(nameWords('taughtIn'), 'Taught in')
  assert.equal(nameWords('size2'), 'Size 2')
})
test('the package imports only its own files and Node\'s, and depends on nothing', () => {
  const src = fileURLToPath(new URL('../src/', import.meta.url))
  const importsOf = (name: string) => [...readFileSync(join(src, name), 'utf8').matchAll(/^(?:import|export)\b[^;'"]*?\bfrom\s+'([^']+)'/gms)].map(([, from]) => from)
  assert.deepEqual(readdirSync(src).sort(), ['browser.ts', 'index.ts', 'shapes.ts'])
  assert.deepEqual(importsOf('shapes.ts'), [])
  assert.deepEqual(new Set(importsOf('browser.ts')), new Set(['./shapes.ts']))
  assert.deepEqual(new Set(importsOf('index.ts')), new Set(['node:fs', 'node:path', 'node:url', './shapes.ts']))
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  for (const key of ['dependencies', 'peerDependencies', 'optionalDependencies', 'bundleDependencies']) assert.equal(pkg[key], undefined, key)
})

test('no check throws, whatever it is given: nested 10,000 deep, 100,000 long, or of the wrong kind, each answers', () => {
  const [DEPTH, LENGTH] = [10_000, 100_000]
  let [deepList, deepObject]: unknown[] = ['x', 'x']
  for (let i = 0; i < DEPTH; i++) [deepList, deepObject] = [[deepList], { a: deepObject }]
  const holds: unknown[] = []
  holds.push(holds)
  const long = Array.from({ length: LENGTH }, (_, i) => `x${i}`)
  const wide = Object.fromEntries(long.map((key) => [key, key]))
  // One object held 4 times at each of 12 levels: 13 objects, 16 million paths.
  let held: unknown = { a: 'x' }
  for (let i = 0; i < 12; i++) held = { a: held, b: held, c: held, d: held }
  class Thing {}
  const odd: [string, unknown][] = [
    ['a list 10,000 deep', deepList], ['an object 10,000 deep', deepObject], ['a list that holds itself', holds],
    ['an object held many times', held],
    ['a list of 100,000', long], ['an object of 100,000 keys', wide], ['a million characters', 'x'.repeat(1_000_000)],
    ['undefined', undefined], ['null', null], ['true', true], ['0', 0], ['-0', -0], ['NaN', NaN], ['Infinity', Infinity],
    ['a bigint', 1n], ['empty text', ''], ['a symbol', Symbol('x')], ['a function', () => 1], ['an empty list', []],
    ['a list of holes', [, ,]], ['an empty object', {}], ['an object with no prototype', Object.create(null)],
    ['a date', new Date(0)], ['a map', new Map()], ['bytes', new Uint8Array(4)], ['an instance', new Thing()],
  ]
  // Signed text that is deep, long or wide, as bytes and as a review carries it.
  for (const [name, bytes] of [
    ['deep', frame(`{"a":${'['.repeat(DEPTH)}${']'.repeat(DEPTH)}}`)],
    ['long', frame(canonical({ a: long }))],
    ['wide', frame(canonical(wide))],
  ] as const) odd.push([`signed text, ${name}`, bytes], [`signed text, ${name}, in base64url`, bytes.toString('base64url')])

  const isWhy = (v: unknown) => v === null || typeof v === 'string'
  const isBoolean = (v: unknown) => typeof v === 'boolean'
  /** That `call` answers as `fits` says, or throws only an Error in words of its own, as `own` says. */
  const answers = (what: string, call: () => unknown, fits: (v: unknown) => boolean, own: (message: string) => boolean = () => false) => {
    let v: unknown
    try {
      v = call()
    } catch (error) {
      assert.ok(error instanceof Error && error.constructor === Error && own(error.message), `${what} threw ${error}`)
      return
    }
    assert.ok(fits(v), `${what} answered ${typeof v}`)
  }
  const ownMatch = (m: string) => m === 'match takes a field with its name, as ask gives it' || m === 'today takes a day as YYYY-MM-DD' || /^today is ".*", and takes a day as YYYY-MM-DD$/s.test(m)
  // Every when holds, so each field is read.
  const holding = { wearer: ['women', 'children'], kind: ['jumper', 'socks'], handover: ['in-person', 'shipped'] }
  const names = [...new Set([...Object.keys(knitting.listing), 'title', 'contact', 'subject', 'listing', 'score', 'text', HANDSHAKE, 'later'])]
  const fields: [Named, string][] = [
    ...shapes.ask(KNITTER).map((f) => [f, 'listing'] as [Named, string]),
    ...shapes.ask(CLIENT).map((f) => [f, 'listing'] as [Named, string]),
    ...shapes.ask(CLIENT, 'review').map((f) => [f, 'review'] as [Named, string]),
  ]
  const when: Named = { name: 'when', type: 'date' }
  const day = { on: '2026-12-05' }
  let calls = 0
  const counted = (what: string, call: () => unknown, fits: (v: unknown) => boolean, own?: (message: string) => boolean) => {
    calls++
    answers(what, call, fits, own)
  }
  for (const [name, v] of odd) {
    // checkEntry: as its label, its kind, its body, its files, and each field of each kind, in each profile.
    counted(`checkEntry, label ${name}`, () => shapes.checkEntry(v as string, 'listing', {}), isWhy)
    counted(`checkEntry, kind ${name}`, () => shapes.checkEntry(KNITTER, v as string, {}), isWhy)
    counted(`checkEntry, files ${name}`, () => shapes.checkEntry(KNITTER, 'listing', { photos: [photo.sha256] }, v), isWhy)
    for (const label of [KNITTER, CLIENT, PEOPLE]) {
      for (const kind of ['listing', 'review', 'report', 'connection']) {
        counted(`checkEntry ${label} ${kind}, body ${name}`, () => shapes.checkEntry(label, kind, v), isWhy)
        for (const key of names) {
          const body = kind === 'listing' ? { ...holding, [key]: v } : { subject, [key]: v }
          counted(`checkEntry ${label} ${kind}, ${key} ${name}`, () => shapes.checkEntry(label, kind, body), isWhy)
        }
      }
    }
    // checkMessage and checkHandshake.
    counted(`checkMessage, body ${name}`, () => checkMessage(v), isWhy)
    for (const key of ['text', 'place', 'listing', HANDSHAKE, 'connect', 'factsProof', 'verificationProof', 'later']) {
      counted(`checkMessage, ${key} ${name}`, () => checkMessage({ [key]: v }), isWhy)
    }
    counted(`checkHandshake ${name}`, () => checkHandshake(v as string), isWhy)
    // checkAnswer: as its field, its kind, and the answer to each field ask gives.
    counted(`checkAnswer, field ${name}`, () => shapes.checkAnswer(v as Named, 'x'), isWhy)
    counted(`checkAnswer, kind ${name}`, () => shapes.checkAnswer(fields[0]![0], 'x', v as string), isWhy)
    for (const [field, kind] of fields) counted(`checkAnswer ${field.name}, ${name}`, () => shapes.checkAnswer(field, v, kind), isWhy)
    // match: as its field, its options, and either answer or both, of each field a listing holds.
    counted(`match, field ${name}`, () => shapes.match(v as Named, 'x', 'x'), isBoolean, ownMatch)
    counted(`match, options ${name}`, () => shapes.match(when, day, day, v as Options), isBoolean, ownMatch)
    counted(`match, today ${name}`, () => shapes.match(when, day, day, { today: v as string }), isBoolean, ownMatch)
    for (const [field, kind] of fields) {
      if (kind !== 'listing') continue
      for (const [a, b] of [[v, 'x'], ['x', v], [v, v]]) counted(`match ${field.name}, ${name}`, () => shapes.match(field, a, b, today), isBoolean)
    }
    // ask: an Error only where checkEntry would answer why for that label or kind, in its words.
    counted(`ask, label ${name}`, () => shapes.ask(v as string), Array.isArray, (m) => m === shapes.checkEntry(v as string, 'listing', {}))
    counted(`ask, kind ${name}`, () => shapes.ask(KNITTER, v as string), Array.isArray, (m) => m === shapes.checkEntry(KNITTER, v as string, {}))
    counted(`market ${name}`, () => shapes.market(v as string), (m) => m === undefined)
  }
  assert.ok(calls > 10_000, `${calls} calls`)
  // A list longer than a field takes is refused before any answer in it is read: compared each with each, these took seconds.
  const photos = long.map((_, i) => i.toString(16).padStart(64, '0'))
  const takes = (name: string) => `${name} takes ${shapes.ask(KNITTER).find((f) => f.name === name)!.takes}`
  assert.equal(shapes.checkEntry(KNITTER, 'listing', { photos }, photos.map((sha256) => ({ sha256 }))), takes('photos'))
  assert.equal(shapes.checkEntry(KNITTER, 'listing', { yarns: long }), takes('yarns'))
  assert.equal(shapes.match(shapes.ask(KNITTER).find((f) => f.name === 'yarns')!, long, long), false)
})

test('a check reads only what it must, in time: a handshake of 5 MB, 50 million bytes, an object held many times', () => {
  /** That `call` answers `expected` in under `ms`: read byte by byte or path by path, each took seconds. */
  const quick = (what: string, ms: number, call: () => unknown, expected: unknown) => {
    const start = performance.now()
    assert.equal(call(), expected, what)
    const took = performance.now() - start
    assert.ok(took < ms, `${what} took ${Math.round(took)} ms`)
  }
  // Signed text of 5 MB, as a review's handshake may be: longer than a handshake can be, it is refused
  // before any of it is decoded, as its bytes or as text.
  const big = frame(canonical({ a: 'x'.repeat(5_000_000) }))
  quick('a handshake of 5 MB', 25, () => checkHandshake(big), HANDSHAKE_LONG)
  quick('a handshake of 5 MB, on the browser entry', 25, () => checkGiven(big), HANDSHAKE_LONG)
  quick('a handshake of 5 MB, in base64url', 25, () => checkHandshake(big.toString('base64url')), HANDSHAKE_LONG)
  // Bytes where JSON goes are not JSON, and are refused before any of them is read.
  const bytes = new Uint8Array(50_000_000)
  quick('50 million bytes in a message', 250, () => messageDirect({ [HANDSHAKE]: bytes }), `${HANDSHAKE} is not ${NARROW}`)
  quick('50 million bytes in a review', 250, () => direct(CLIENT, 'review', { subject, [HANDSHAKE]: bytes }), `${HANDSHAKE} is not ${NARROW}`)
  // One object held 4 times at each of 12 levels: 13 objects, 16 million paths. Each is read once.
  let held: unknown = { a: 'x' }
  for (let i = 0; i < 12; i++) held = { a: held, b: held, c: held, d: held }
  quick('an object held many times, in a message', 250, () => messageDirect({ later: held }), null)
  quick('an object held many times, as a review\'s handshake', 250, () => direct(CLIENT, 'review', { subject, [HANDSHAKE]: held }), HANDSHAKE_TAKES)
  // At 20 levels it is deeper than conversations signs, which the first path says.
  for (let i = 0; i < 8; i++) held = { a: held, b: held, c: held, d: held }
  quick('an object held many times, 20 deep', 250, () => messageDirect({ later: held }), 'later is nested deeper than conversations signs: at most 16 deep, counted from the message, whose body is 1 deep')
  // At most seven days of the week: a longer list is refused unread.
  const when = shapes.ask(CLIENT).find((f) => f.name === 'due')!
  const every = Array(10_000_000).fill('monday')
  quick('ten million weekdays', 25, () => shapes.checkAnswer(when, { every }), `due takes ${when.takes}`)
})

test('a value that holds one object in two places answers as its JSON text does, however deep each place is', () => {
  // A list 2 deep, held once near the top and once k lists further down, in either order: read where it is
  // shallow first, it must still be read again where it is deeper.
  const wrapped = (k: number, v: unknown) => {
    for (let i = 0; i < k; i++) v = [v]
    return v
  }
  const answers = new Set<string | null>()
  for (let k = 0; k <= 16; k++) {
    for (const first of [true, false]) {
      const inner = [['x']]
      const later = first ? [inner, wrapped(k, inner)] : [wrapped(k, inner), inner]
      const answer = messageDirect({ later })
      assert.equal(answer, messageDirect({ later: JSON.parse(JSON.stringify(later)) }), `${k} lists, ${first ? 'shallow' : 'deep'} first`)
      answers.add(answer)
    }
  }
  // Both answers came up.
  assert.equal(answers.size, 2)
})

test('the zone cache keeps only zones the runtime knows, one for each, whatever text it is given', () => {
  // In a process of its own, whose memory nothing else moves. Before, 2,000 spellings of one zone kept tens
  // of megabytes, and 20 texts of 1 MB that are no zone, 20 MB.
  const source = pathToFileURL(fileURLToPath(new URL('../src/shapes.ts', import.meta.url))).href
  const script = `
    const { fromFiles } = await import(${JSON.stringify(source)})
    const shapes = fromFiles({ directory: { people: {}, markets: [] }, labels: [], lists: {}, markets: [] })
    const at = (zone) => shapes.checkAnswer({ name: 'when', type: 'date' }, { on: '2026-12-05', start: '10:00', zone })
    const used = () => (gc(), process.memoryUsage())
    const spell = (n) => { let i = 0; return 'Europe/Madrid'.replace(/[a-z]/gi, (c) => ((n >> i++) & 1 ? c.toUpperCase() : c.toLowerCase())) }
    at('Europe/Madrid')
    const start = used()
    let [fit, refused] = [0, 0]
    for (let n = 0; n < 2000; n++) if (at(spell(n)) === null) fit++
    const spelt = used()
    for (let n = 0; n < 20; n++) if (at('A'.repeat(1e6) + n) !== null) refused++
    const ended = used()
    console.log(JSON.stringify({ fit, refused, spellings: spelt.rss - start.rss, others: ended.heapUsed - spelt.heapUsed }))
  `
  const run = spawnSync(process.execPath, ['--expose-gc', '--disable-warning=ExperimentalWarning', '--input-type=module', '-e', script], { encoding: 'utf8' })
  assert.equal(run.status, 0, run.stderr)
  const { fit, refused, spellings, others } = JSON.parse(run.stdout)
  // Every spelling is the zone, and each text that is none is refused.
  assert.deepEqual([fit, refused], [2000, 20])
  assert.ok(spellings < 10e6, `2,000 spellings kept ${spellings} bytes`)
  assert.ok(others < 8e6, `20 texts that are no zone kept ${others} bytes`)
})

// Last: every call the tests above made, made again.

test('a suggestion never changes what fits or what matches: checkEntry, checkAnswer and match answer the same with every suggestion taken out', () => {
  const plain = structuredClone(knitting)
  delete plain.handshake
  for (const field of Object.values(plain.listing)) delete field.ask
  assert.ok(JSON.stringify(plain).length < JSON.stringify(knitting).length / 2)
  const bare = loadGiven({ ...given, markets: [plain] })
  // Every checkEntry above.
  const entries = calls.filter(([method]) => method === 'checkEntry') as ['checkEntry', ...Parameters<Shapes['checkEntry']>][]
  assert.ok(entries.length > 300)
  for (const [, ...args] of entries) assert.equal(bare.checkEntry(...args), shapes.checkEntry(...args), JSON.stringify(args))
  // Every checkAnswer above, on its field with its suggestions, and the words ask made of them, taken out.
  const answered = calls.filter(([method]) => method === 'checkAnswer') as ['checkAnswer', ...Parameters<Shapes['checkAnswer']>][]
  assert.ok(answered.length > 1000)
  const words = ['ask', 'label', 'question', 'hint', 'start', 'choices', 'takes']
  for (const [, field, value, kind] of answered) {
    const plainly = typeof field === 'object' && field !== null ? Object.fromEntries(Object.entries(field).filter(([key]) => !words.includes(key))) : field
    assert.equal(bare.checkAnswer(plainly as Named, value, kind), shapes.checkAnswer(field, value, kind), JSON.stringify([field, value, kind]))
  }
  // match, on each field as ask gives it to each role, with its suggestions and then as ask gives it with
  // them taken out, over each pair of that field's answers in the listings above that fit, by either role.
  const answers: { [name: string]: unknown[] } = {}
  for (const [, label, kind, body, files] of entries) {
    if (kind !== 'listing' || shapes.checkEntry(label, kind, body, files) !== null) continue
    for (const [name, value] of Object.entries(body as object)) if (!(answers[name] ??= []).some((other) => JSON.stringify(other) === JSON.stringify(value))) answers[name].push(value)
  }
  let [fields, worded, pairs, met] = [0, 0, 0, 0]
  const compared: { [type: string]: number } = {}
  for (const label of [KNITTER, CLIENT]) {
    const plainly = bare.ask(label)
    for (const field of shapes.ask(label)) {
      const stripped = plainly.find((f) => f.name === field.name)!
      fields++
      if (stripped.question !== field.question || stripped.label !== field.label) worded++
      for (const a of answers[field.name] ?? []) {
        for (const b of answers[field.name] ?? []) {
          const answer = shapes.match(field, a, b, today)
          assert.equal(shapes.match(stripped, a, b, today), answer, `${label} ${field.name} ${JSON.stringify([a, b])}`)
          pairs++
          if (answer) met++
          compared[field.type] = (compared[field.type] ?? 0) + 1
        }
      }
    }
  }
  // The suggestions were there to take out, each type that matches was compared, and the pairs both meet and miss.
  assert.ok(worded > 10, `${worded} of ${fields} fields worded`)
  for (const type of ['choice', 'number', 'price', 'place', 'date']) assert.ok(compared[type]! > 10, `${compared[type]} pairs of ${type}`)
  assert.ok(met > 0 && met < pairs, `${met} of ${pairs} pairs met`)
})

test('the browser entry answers every call with code from strings disallowed, as a strict content security policy does', () => {
  const run = spawnSync(process.execPath, ['--disallow-code-generation-from-strings', fileURLToPath(new URL('browser.ts', import.meta.url))], {
    input: JSON.stringify({ files: given, cases: calls }),
    encoding: 'utf8',
  })
  assert.equal(run.status, 0, run.stderr)
  assert.ok(calls.length > 300)
  const expected = calls.map(([method, ...args]) => (method === 'checkMessage' ? checkMessage(args[0]) : (shapes[method] as (...a: unknown[]) => unknown)(...args)))
  assert.deepEqual(JSON.parse(run.stdout), JSON.parse(JSON.stringify(expected)))
})

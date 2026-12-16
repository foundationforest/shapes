# Format

The standard for what entries hold in every Forest market and in People, and what a message's body
holds. How each is signed and stored is the standards': [hosts](https://github.com/foundationforest/standards/blob/main/hosts/README.md)
for folders, entries and files,
[conversations](https://github.com/foundationforest/standards/blob/main/hosts/conversations/README.md) for
messages and signed text, [keys](https://github.com/foundationforest/standards/blob/main/keys/README.md) for ids
and signatures, and [verifiers](https://github.com/foundationforest/standards/blob/main/verifiers/README.md)
for the proof that backs a profile id. hosts checks an entry's path and its file list; `checkEntry`,
here, checks its body, and `checkMessage` a message's.

## What it is

An entry holds answers. A market file holds rules and suggestions about them:

- A **rule** is checked, by [`check.sh`](check.sh) on a market file, by `checkEntry` on an entry or
  by `checkMessage` on a message's body, which refuses one that breaks it.
- A **suggestion**, under `ask` or in a market's `handshake` line, says how to ask or what to show.
  Any program may ignore it, it may change at any time, even in a live market, and no entry is
  checked against it.

A market holds the stored form: one way to write each thing. Anything that can be worked out from
it is a view, and belongs to the program that shows it; where a view would not be an exact
conversion, the entry holds what the person said. The test for anything an entry holds: would two
apps need to agree on it to read each other's entries? If not, it stays out. A market file also
holds its own words, its summary, its icon and which fields come first, since no app knows a
market by name.

## A market file

`markets/<name>.json` holds these keys and no others:

| Key | Holds |
|---|---|
| `name` | The file's name: lowercase letters, digits and single hyphens, at most 64; never `people`, People's label. |
| `summary` | What the dealing is: at most 80 characters. |
| `description` | Optional: more. |
| `status` | `beta` or `live` (Status). |
| `icon` | Optional: an icon in [`icons.json`](icons.json), no other market's, so a list tells each apart. |
| `roles` | Each `{ "role", "listings" }`, each role once: a word spelled as a name is, and `offers` or `requests`. |
| `listing` | A listing's fields, by name. |
| `preview` | Optional: the listing fields that matter first, after `title` and `description`. Left out: `price`, then the place fields, of those it has. |
| `handshake` | Optional, a suggestion: when a handshake makes sense here, at most 120 characters, since an app shows it where people deal. |

Every text a market file holds, and each value of a shared list and its words, is one line, not
only spaces. Every list it holds has one or more items, each different; a `when`, a `start` and a
role's words under `as` are never empty, and a shared list has one or more values.

A field's name is a lowercase letter, then letters and digits, at most 64; never `title` or
`contact`, which every listing may hold. Where a market has them, `description` is one text,
`price` one price and `spots` one number with no unit, since programs read them by name. The
shortest field is `{ "type": "text" }`.

A field's **rules**:

- `type`: one of the eight.
- `several`: `true` for a list of answers, or the roles that answer with one, such as `["buyer"]`,
  among the field's own. A buyer may take several sizes, but a coat has one, and a seller who
  ticked them all would match every buyer. Never on a price: another price is another listing.
- `roles`: the roles whose listings hold it, each a role of the market's. Left out: all.
- `when`: it applies only when each choice field named holds one of the values listed, such as
  `{ "kind": ["socks"] }`; its roles must be among the named field's, or it could never apply. A
  field with several answers counts when any does. Never in a loop, which no form could ask.
- `values`, only on a choice: its own list, or the name of a list in [`lists.json`](../lists.json).
- `unit`, only on a number that is a measure, an amount a program could convert: `minutes`,
  `hours`, `days`, `years`, `centimetres` or `square-metres`. A count, such as spots, names none.
- `hourly: true`, only on a price that may be per hour.

Its **suggestions**, under `ask`, are checked only for being well formed: each key on the type it
opens, each role one the market has, each label for one of the field's values.

- `label`: two or three words, for a value or a filter. Left out: the name in words.
- `question`, and a `hint`. Left out, the question is the label.
- `start`: where the input opens: a place's `radiusKm`; a date's `way`, `day` or `from-to`, and
  `hours: true`; a number's `range: true`; an hourly price's `per: "hour"`, or else a total.
- `as`: by role, its own `label`, `question`, `hint` and `start`, over the field's.
- `long: true`, on text: several lines.
- `labels`, on a choice: how its values read in a sentence, lower case but for names, such as
  `{ "xl": "XL" }`.

## The types

A listing is a JSON object of answers, by field name, any of which may be left out. A field takes
one answer, or with `several` a list of one to 50, each different, since `match` pairs each with
each of the other side's; a choice's may hold each of its values. Numbers, amounts and
coordinates are decimal text: a minus sign if wanted, no leading zero, and a point with digits if
wanted, such as `"2.5"`, never `"01"`, `"2."` or `"1e3"`. Only `radiusKm` is a JSON number.

Matching is the package's helper, `match`, each index's to use: it compares two answers of one
field. An answer left out matches anything; when both are given, one that does not fit matches
nothing, and several match when any pair does. Answers in two fields never pair up: Lisbon from 12
to 15 May and Porto from 16 to 19 May are two listings. How fields combine is each index's choice:
one that hides a listing with no answer checks for that itself.

**text**: the person's own words, never matched.

**choice**: one value from the field's `values`, such as a shared list, `languages` or `countries`.
A shared list's name is lowercase letters, digits and single hyphens, and each value has its words.
Each country is two capital letters, as ISO 3166-1 writes a code; that ISO 3166-1 assigns it is not
checked. Two choices match when the same.

**number**: `"10"`, or a range, `{ "from": "9", "to": "11" }`, both ends included, `from` no more
than `to`; either end may be left out, for no limit that way, but not both. Two numbers match when
they overlap.

**price**: `{ "amount": "40", "currency": "USD" }`, for the whole deal; or, where the field is
`hourly`, per hour, with `"per": "hour"`. Nothing else is per: an hour is as long for every seller,
and a day or a lesson is not. The amount is never below zero, and the currency is three capital
letters, as ISO 4217 writes a code; that ISO 4217 assigns it is not checked. In a listing by a role
spots is for, a price is for one spot. In a request, it is the most the writer would pay. Prices
match when the offer's costs no more than the request's, in the same currency and per; ones that
cannot be compared never block.

**place**: a circle, `{ "lat": "40.4342", "lon": "-3.7031", "radiusKm": 1 }`: `lat` from -90 to 90
and `lon` from -180 to 180 degrees, and `radiusKm` a whole number of kilometres from 0, within 2^53.
Radius 0 is an exact spot; any other means "in or around here". A place holds no name, which has a
language and can disagree with its coordinates. Two places match when their circles touch.

**date**: one day, `{ "on": "2026-11-24" }`; weekdays every week, `{ "every": ["monday", "thursday"] }`,
from a day and to a day if wanted; or a span, `{ "from": "2027-06-01", "to": "2027-08-31" }`, both
ends required and included. Each day is one that exists, as `YYYY-MM-DD`, and `from` is no later than
`to`; `every` is one or more weekdays, `monday` to `sunday`, each once. A date may hold hours: a
`start`, and an `end` if wanted, as `HH:MM` from `00:00` to `23:59`, on each of its days, with the
`zone` they are in, by IANA name such as `Europe/Madrid`, never by offset. A zone comes only with a
start, and an end is never the start: an end before the start runs past midnight.

```json
{ "on": "2026-12-05", "start": "10:00", "end": "13:00", "zone": "Europe/Lisbon" }
{ "every": ["saturday"], "from": "2027-05-01", "to": "2027-09-30", "start": "10:00", "zone": "Europe/Lisbon" }
```

Two dates match when they share a real moment, each read in its zone. Hours hold their start and
not their end, so 10:00 to 12:00 and 12:00 to 14:00 do not meet; a start alone is that moment. An
answer with no hours is whole days, read in the other's zone, or as plain days when neither has
one. Where the days both may hold run three weeks or less, each is compared; where they run longer,
or without end, the week of a given day among them, today by default, stands for all, since summer
time moves one zone against another.

A listing's **spots** is how many places an offer has, or how many people a request is for: one
whole number from 0 as decimal text, `"0"` when full. Spots match when the offer's are at least the
request's. Capacity has one home, whatever the market, so a booking, once there is one, counts
down one field.

**photo**: one of the files the entry names, by the SHA-256 of its bytes in lowercase hex. An entry
names its files beside its body, never in it, each `{ "sha256", "type", "size" }`, as
[hosts says](https://github.com/foundationforest/standards/blob/main/hosts/README.md#files): that
`type` is a media type, never a field's. So `checkEntry` takes the list as an argument of its own,
and `files` is a field name like any other. **link**: a web address, `https://` or `http://`, then
a host, with no spaces. Neither is matched.

## What entries hold

Each entry sits at `<kind>/<id>` in the folder of the profile that wrote it, so the profile it is
about cannot erase it. Its body is a JSON object:

| Kind | Fits in | Says | Its body may hold |
|---|---|---|---|
| listing | a market profile | an offer or a request, as the role's `listings` says | the market's fields, `title`, `contact` |
| review | a market profile | how a deal with its subject went | `subject`, `listing`, `score`, `text`, `handshake` |
| report | any profile | "This profile is fake or a scam." | `subject`, `text`, `handshake` |
| connection | People | "We know each other." | `subject` |

`checkEntry` refuses a kind where it does not fit, and a field not in its row. A review, a report
and a connection must hold `subject`; anything else may be left out. A review is the same in every
market: a market adds nothing to it. A body is JSON as hosts stores it, and `checkEntry` refuses
what hosts would: half of a surrogate pair alone in text, a number that is not whole or is beyond
2^53, a hole in a list, an object that is not plain, and anything undefined.

A listing's `title` says what it is in a few words: one line of at most 60 characters, counted as
characters, so a card, a message or a search result shows it whole. Its `contact` is how to reach
the writer outside Forest, as text.

`subject` names the profile an entry is about, by one key: `{ "profileId": "<profile id>" }` for a
verified profile, or `{ "folder": "<folder id>" }` for one with no verification. Both are 32 bytes in
base58 and look alike, so the key says which; a profile id spells a number below BN254's `r`, as
[keys](https://github.com/foundationforest/standards/blob/main/keys/README.md#the-profile-id) writes
one. An index counts by the profile id, which only a verification proof backs; a folder, which
anyone can make, only stands in.

In a review, `listing` is the deal's listing, `{ "folder": "<folder id>", "id": "<id>" }`: the folder
it is in, and its id there, the one path segment after `listing/`, as hosts spells one. It may be the
writer's own: a seller reviewing a buyer names the seller's listing. `score` is a number from `"1"`
to `"10"`, at most one decimal; `text` is the writer's words.

## People and connections

People is each person's one profile in no market, where they connect with
people they know: trust is about a person, not a role, so it lives here, while ratings stay in a
market and are about skill. [`directory.json`](../directory.json) holds its name and words, beside
the markets. It holds connections and reports, and nothing else. A connection holds its subject
alone: what one person calls the other stays out of it.

## The handshake

A review or a report is its writer's word, and anyone can write one about any profile. A handshake
is the subject's word: one signed line, given to the person it deals with, that says it is dealing
with them. A review or a report that carries one comes from someone the subject dealt with, not from
a stranger.

A handshake is a person's own signature, so it must never stop counting. Its giver's
[main key](https://github.com/foundationforest/standards/blob/main/keys/README.md#the-main-key) signs
it, with keys' `signMain`, never an access key, which can be ended as of an earlier time, and whose
list goes with its folder. The main key never changes or ends, and its public key is the folder id:
so a handshake checks with nothing but itself, and no key's end or folder's delete undoes it. The
cost: its size, and only the person can give one; an AI app or a service, acting with an access key,
can only pass on one the person gave.

It is signed text, as conversations frames it: three blocks, each its length in 4 bytes, big-endian,
then its bytes: the text, canonical as hosts writes an entry's, an empty block, and the main key's
signature of the first two, 17,088 bytes. Its text holds these four fields and no other:

```json
{ "v": 1, "folder": "<the giver's folder id>", "time": 1764590400000, "handshake": { "folder": "<the receiver's folder id>" } }
```

`v` is 1. `time` is whole milliseconds since 1970, the giver's. `handshake` says whom it is for,
shaped as a subject; never the giver's own folder, since no one deals with themselves. Every kind of
text the standards sign keeps a field no other has, an entry `path`, an item `address`, a request
`request`; a handshake's is `handshake`, so text signed as one never reads as another. The same main
key signs the profile entry, and a handshake, with no `path`, never reads as one.

A review or a report carries the one its subject gave its writer, as `handshake`: the bytes exactly
as signed, in base64url without padding. The app attaches it, so `ask` never lists it. `checkEntry`
checks it last, all but whether its signature checks: at most 17,260 bytes, 23,014 characters, the
longest its four fields spell; a signature of 17,088 bytes; the four fields so spelled; a receiver
that is not the giver's folder; and, where the subject is a folder, that the giver's folder is it.
`checkHandshake` checks the same of one on its own. The package imports nothing, so it checks no
signature: a reader checks one with keys' `checkMain`, the folder id's 32 bytes as the public key,
and needs nothing else. A handshake travels in a message (Messages); where an app keeps one it
received is the app's.

## Messages

A message, as [conversations](https://github.com/foundationforest/standards/blob/main/hosts/conversations/README.md) signs one, is
`{ v, address, folder, key, time, body, files? }`. Its `body` is an object of any of these:

| Field | Holds |
|---|---|
| `text` | What the writer wrote. |
| `place` | A place, as the type writes one: where to meet, or where the writer is. |
| `listing` | The listing it is about, as a review names one. |
| `handshake` | One the writer gives the reader, as a review carries one. |
| `connect` | `true`: the writer asks the reader to connect in People. |
| `factsProof` | Facts a verifier signed, such as the writer's name. |
| `verificationProof` | A verifier's check, sent to show one reader what the writer's folder does not. |

A handshake in a message is for the reader's folder id or profile id, a proof for the folder id,
which every profile has.
[verifiers](https://github.com/foundationforest/standards/blob/main/verifiers/README.md)' `factsProof` and `verificationProofFor`
give `{ factsProof }` and `{ verificationProof }`: each goes into the body as it is. Files go in the
message's `files`, never its body.

`connect` is `true`, the plainest yes hosts' JSON has, with nothing in it to grow. It may come with
`text`, and with a `factsProof` of the writer's name; someone verified later sends one on its own. A
connect answers a connect: each side asks, then each app writes its own connection, naming the other
as any subject does: by the profile id their folder's verification proof gives, or else by the
folder. Leaving `connect` out asks nothing; to stop being connected, a person deletes their
connection in People.

`checkMessage` checks each other field above in the body's order, then the body as hosts stores it,
no deeper than conversations signs, then a handshake. Of a proof it checks only that it holds its
version as text: verifiers' check reads the rest, version by version. A writer sends only bodies that
pass it. A reader skips a field it does not know, or one that does not fit, and shows the rest: a new
field never narrows or undoes one a reader knows, and `checkMessage` on a body of that field alone
says whether it fits. The reader's app also checks:

- It acts on a `connect`, a `handshake` or a proof only in a conversation of exactly two members. A
  `connect` or a proof must also be in a message that counts, by conversations' Which items count.
- A handshake needs no such message, since it checks by itself (What each index checks). It holds
  when its giver is the other member and it is for the reader, whichever message of the conversation
  carries it and whatever its giver has done since, so a review that carries it can count.
- A proof holds by verifiers' check, from the writer's folder and label, under a verifier key the
  reader trusts: `{ unknownVersion }` is not a yes. Which shown fact is a name is its verifier's to say.
- A connect goes from one People profile to another.
- A listing is read, and checked, before it is shown as real.

## What each index checks

What needs a key, or other entries, is each index's:

- A handshake's signature checks with the main key of the folder it names (The handshake), for good:
  it reads nothing else.
- Its giver is the subject: where the subject is a profile id, a profile id the giver's folder
  shows, by a verification proof under a verifier key the index trusts. A folder can show several.
- It is for the entry's writer: the writer's folder, or a profile id that folder shows.
- One handshake stands behind one review and one report. Whether an entry with no handshake counts
  is the index's call: this page never requires one.
- How many entries one writer may count toward one subject is the index's call too.
- An entry whose subject is its own writer, by folder or by profile id, is refused.
- A review's subject is a profile in the writer's market, and its listing belongs to the subject
  or the writer, in the review's market.
- A connection's subject is a People profile, which an entry cannot show, and a connection counts
  only when both people hold one about each other.

## Labels

Each profile has a label: `<market>/<role>`, or `people` for People. [`labels.json`](../labels.json)
lists every label there has ever been: `people`, then each `<market>/<role>` in the order added,
the new ones of a change by market name, A to Z, each market's roles in file order. It is for
adding up what was said of a person across all their profiles, so it keeps a renamed or removed
market's labels: one left out would leave a reported profile out.

## Status

A market starts as beta, and `check.sh` fails on one new against main and already live. A beta
market may change in any way. Once live, it never goes back, and only grows on its rules
(Promise 1): against main, `check.sh` fails on the market gone; a role gone, or its `listings`
changed; a field gone; its type, unit or `several` changed, for any role; a value or `hourly`
gone; its `roles` narrowed; or a `when` added or narrowed. A live market that must break becomes
a new market, with a new name.

## From a program

`format/` is a private npm package, `@foundationforest/shapes`. Link it from a shapes
checkout (`"file:../shapes/format"`) after `npm ci && npm run build` there. It has no
dependencies: `shapes.ts` imports nothing, the browser entry imports only it, and the Node
entry adds Node's own `fs`, `path` and `url`. It makes no code from strings, so it runs where a
content security policy forbids eval.

```ts
import { PEOPLE, checkHandshake, checkMessage, labelOf, loadShapes, valuesOf } from '@foundationforest/shapes'

const shapes = loadShapes() // the checkout it sits in, or loadShapes(dir)
shapes.checkEntry('tours/guest', 'listing', body, files) // null, or why it does not fit
shapes.checkEntry(PEOPLE, 'connection', { subject: { folder } })
shapes.ask('tours/guest') // a listing's fields to ask, in order; ask(label, 'review') a review's
shapes.checkAnswer(field, answer) // one answer: null, or why
shapes.match(field, a, b) // a is the offer's
shapes.labels // labels.json
checkHandshake(bytes) // one handshake on its own: null, or why it is none
checkMessage(body) // a message's body: null, or why it does not fit
valuesOf(field, shapes.lists) // a choice's values
labelOf(field, 'es', shapes.lists) // "Spanish"
```

`checkEntry` answers with the first thing that does not fit, in plain words. `ask` gives the fields
a role answers, in order: `title`, `description`, the preview, then the rest as the file has them,
each after the fields its `when` names, `contact` last. Each comes with its rules and its name; its
`label` and `question`, the role's or else the field's, and a `hint`; its `start`, merged key by key,
the role's over the field's over the type's own (a place at 5 km, a date as a day with no hours, a
number as one, a price as a total); a choice's `choices`, each value with how it reads; `each` where
a price is for one spot; and `takes`, how its answer is written, as `checkEntry` says it.
`checkAnswer` checks one answer as `checkEntry` checks its field, in its words: its type, and what
`title`, `spots` and, given `'review'`, `score` take; never `several`, `when`, roles or a photo's
file. `match` takes a field with its name, as `ask` gives it, since spots is known by name, and
`{ today }`. An answer with a key set to undefined does not fit, as JSON never carries one:
`{ from: '9', to: undefined }` matches nothing. No check throws on an answer, a body or a handshake
of any kind: each answers null or why, and `match` true or false. The checks read bytes and objects
made in the caller's own realm, so one from another frame or context is copied first. A field is as
`ask` gives it, and `valuesOf`, `labelOf` and the other helpers take the package's own data; `match`
and `ask` throw on the program's own mistake, such as a field with no name. A web page imports
`@foundationforest/shapes/browser` and passes the files:
`loadShapes({ directory, labels, lists, markets })`. How an answer reads in English, for a screen, and
the line an app shows where a market has no `handshake` of its own, are [`wording/`](../wording/)'s.

## Promises

1. **A live market only grows, and so does a shared list.** `check.sh` fails on any change to a
   market file or a shared list that, against main, would stop something already posted from
   fitting, change what a profile is, or take a value from a shared list.
2. **A label is for good.** `check.sh` fails when a label on main leaves `labels.json`.
3. **A suggestion never changes what fits or what matches.** `checkEntry`, `checkAnswer` and `match`
   read no `ask` and no `handshake` line; the package's tests take every one out and get the same
   answers.
4. **No other signed text reads as a handshake.** Text shaped as an entry, an item or a request, or
   holding any field more, is refused.

## Limits

- `checkEntry` checks shape, not truth: a listing that fits may still lie, and a review that fits may
  be about a deal that never happened. A handshake narrows that, never closes it.
- An entry cannot show its subject's label.
- A handshake protects only when asked for before the deal. Its time is the giver's word.
- No one can undo a handshake, its giver included: given to the wrong person, it still lets them
  review and report the giver.
- Two profiles of one person in different roles cannot be told apart, so a person can shake hands
  with themselves across roles. A handshake costs nothing to make, so only an index that counts one
  review and one report from one writer about one subject caps it.
- A review or a report that carries a handshake makes it public: who dealt with whom, and when.
- A subject or a handshake that names a profile id can be tied to a folder only where that folder
  keeps a verification proof for it. So where the subject is a profile id, an index that never read
  the giver's folder before it was deleted cannot tie the handshake to it.
- A handshake, a connect or a proof means nothing here in a conversation of more than two.
- A facts proof shows the writer's name to the reader, who can keep it and show it to others. A
  connect without one is anyone's word.
- Nothing yet holds the eight types' own rules, nor a message's fields, which live in the package's
  code, to only growing.

## Advice

Not rules: what works, and why.

- Each side asks the other for a handshake before paying or handing anything over: after a deal
  gone wrong, the other side will not give one.
- An index that keeps which profile ids each folder has shown it can still tie a handshake to its
  giver after the folder is deleted, also for a review written later.
- A circle written from memory is 1 km, centred on the neighbourhood the person names, whose name
  goes in the `description`. A whole country is a big circle.
- An app placing a circle from where the person stands keeps them inside it, never at its centre,
  which points to their door: it moves the centre by up to a tenth of the radius, the same way each
  time for that profile, so listings cannot be averaged back to the spot. A public spot, radius 0,
  moves nothing.
- "Mornings" is not a time: ask for the hours. Weekly hours are several answers: Monday to Friday 9
  to 17 and Saturday 10 to 14 are two. All seven weekdays is hours on any day. Clock times at both
  ends of a span, taken slots, exceptions and "every two weeks" go in words.
- An app takes a date's zone from the listing's place when it has one: the hours are where the
  deal is.
- A minimum, a pack or a call-out fee goes in the `description`.
- An app checking a proof takes verifiers' `oldest` as the host's time of the message less ten
  minutes, and refuses one dated more than ten minutes after it: a proof is made just before its
  message reaches the host, and ten minutes is the standards' own room for clocks.
- Where a listing has no title, show the start of its description. A contact is public, and the
  same contact on two profiles links them.

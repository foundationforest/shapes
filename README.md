# shapes

A market is where two sides find each other, paid or free, like tutoring or selling things you
own. A shape is the open description of what a kind of thing holds. Each market has one: its roles,
and what their listings and reviews hold. People has one too: each person's one profile in no
market, where they connect with people they know. This repo holds
[Forest](https://github.com/foundationforest)'s shapes, with the shared lists and the labels they use.
[The standards](https://github.com/foundationforest/standards) say how entries are signed and
stored, and name no content. Everything here is [CC0](LICENSE).

Found a hole, or something unclear? [Open an issue](https://github.com/foundationforest/shapes/issues/new/choose), or write to support@forest.foundation.

| Path | What it is |
|---|---|
| [`directory.json`](directory.json), [`directory.md`](directory.md) | The list of markets, and People |
| [`labels.json`](labels.json) | Every label there has ever been, `people` first; it only grows |
| [`markets/<name>.json`](markets/) | One market |
| [`records/`](records/) | Shapes for what a person keeps, not for a market; none yet |
| [`lists.json`](lists.json) | The shared lists a choice may name, such as `languages`; each only grows |
| [`format/`](format/) | [The format page](format/README.md), the standard every market is written in; the icons, the check, and the package programs import |
| [`wording/`](wording/) | How an answer reads in English, and the default line on when to shake hands, for a screen: not part of the format |

## Why markets are narrow

A person's profiles come from one seed, one per market and role plus People, and nothing one holds
or signs ties it to another, unless one pays the other, a proof on one shows numbers few others
have, or both hold something few others do, such as a contact or a photo. When each is written can
still hint at it. But anyone you deal with can learn who is behind your profile, then read all it
did in that market: a narrower market shows them less.

Trust is about the person, not a role: it lives in People, their one profile in no market, where
they connect with people they know, and reaches their other profiles by
[proofs](https://github.com/foundationforest/standards/blob/main/indexes/README.md) that name no
profile. Ratings stay in a market, and are about skill. So splitting a market restarts only the
ratings, which should restart when the skill changes.

## Why a name is costly to change

A market's name and its roles' words make each profile's label, `<market>/<role>`, and the label
makes its key. So a new name is a new market, its ratings restarted beside the old one, since a
live market is never removed, and its old labels stay in [`labels.json`](labels.json) for good.
Name the thing, then the word that tells its dealings apart: `goods-selling`, `home-repair`,
`stays-work`; or one word, `tutoring`, when nothing needs telling apart. `goods` alone was this
repo's mistake: renting goods is another dealing.

## Where to draw the line

If [`directory.md`](directory.md) lacks the market, ask two questions of the nearest, about both
sides of the deal:

1. **Good at the same things?** Leave out trust, which carries anyway, and compare what a good
   review of each would praise. A maths tutor and a physics tutor are praised alike; a tutor and a
   tennis coach are not, so they split. The same question tells roles apart.
2. **Fine to show together?** If one profile holding both would tell the people you deal with
   something they would keep apart, split: a jacket's buyer need not see that you sold a car.

Both pass: one market, where a topic is a field that applies only `when` another answer calls for
it. Each market needs its own crowd, which argues for few markets, never for merging two that
fail a question. A summary, how people pick a market, is as broad as it and speaks to both sides;
its description draws the line with its neighbours.

## What earns a field

Each question costs everyone who fills the form, so an answer lives in one of three places:

- **Its own field**, when nearly everyone in the role has one and a mismatch ends the deal before it
  starts: only then does a filter repay the question. A yes or no is one choice field both roles
  share, worded for each: two fields never match.
- **A tick in a checklist**, a choice with `several`, for extras: one question, one tap each, still
  matched.
- **The description**, for limits and preferences, which differ by person and get talked over; its
  hint may name them, such as "how long, who you host".

A date earns a field only where someone sets a time; anything agreed later goes in messages.
Languages earn one where the deal is in them or about them: tours, language exchange, and tutoring
a language. A review is a score and words, the same in every market: a dishonest deal is a report,
an honest one a review.

## What this repo takes now

Which markets this repo takes is the Forest Foundation's call, by this line, never whether one is
worth having. Until money can wait in escrow, with an arbiter for disputes, it takes only markets
where a deal gone wrong costs little:

- **Beta**: nobody risks more than they could lose to a stranger without real harm before they get
  something, and a deal gone wrong is fixed tomorrow with someone else. Small works because a
  verifier signs for each person once: whoever takes the money and vanishes leaves a reported
  profile, and cannot start clean.
- **Live**: all of that, no money between people until escrow exists, and tried, posting listings
  and reviews end to end through an app and an AI. Then it only grows.

A market that cannot be beta waits for the service that would make it accountable. Its line, name,
icon and fields are its proposer's to weigh.

## Propose

1. Write `markets/<name>.json` as [the format page](format/README.md) says.
2. Run [`format/check.sh`](format/check.sh) (Node 22.18 or later, npm, git and tar) until it
   passes: it rewrites a stale directory file or `labels.json`, which nobody edits by hand, and
   fails once. Add the name to the markets listed in
   [`format/test/shapes.test.ts`](format/test/shapes.test.ts), then run `npm test` in `format/`.
3. Commit the market file, both directory files, `labels.json` and the test, and open a pull
   request: the checks run again, and the Forest Foundation reviews it.

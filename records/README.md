# records

A record is something a person keeps for themselves: a calendar, their contacts, their health
records. Like a market, each kind of record has a shape, the open description of what it holds.
Unlike a market, nothing in a record is listed, nobody is found through it, and no index counts
any of it: it is kept, not offered. Shapes are not only for markets, and this directory is for
the shapes of records. It holds none yet.

## What the standards already say

A person keeps entries in a folder, on hosts they choose, and an entry can be locked so that only
the keys they choose open it. The standards'
[hosts](https://github.com/foundationforest/standards/blob/main/hosts/README.md) and
[keys](https://github.com/foundationforest/standards/blob/main/keys/README.md) pages say:

- Any folder can keep locked entries, and a folder in no market needs no profile id.
- In the main way, an access key with `read` opens every locked entry in the folder, old ones
  too: a person can give one to an app or an AI.
- Ending that key stops it opening what is locked from then on. What was locked before, it can
  still open: ending a key locks nothing again.
- A locked entry is public: hosts serve it to anyone, who can keep copies no delete reaches, and
  a folder key that leaks opens every entry locked with it, copies too. Only its key protects it,
  for good.
- It shows that it exists, its path, time and size, never what it holds; the folder's profile
  entry, never locked, shows its hosts and keys, ended ones too.

Both pages' Limits apply here in full.

## Planned

- Each kind of record its own shape and, for each person, its own folder, never combined with
  another kind, as one market is never combined with the next: a key with `read` then opens all
  of one kind, and no other.
- A kind's shape gives it paths that say nothing, and a record's folder states nothing public
  that names its kind.
- One file for each kind here, as [`markets/`](../markets/) holds one for each market.

No kind of record has a shape yet, so no app keeps one this way, and nothing has a date. To
propose a kind, open an issue that says what a person would keep in it, and whom they would hand
it to.

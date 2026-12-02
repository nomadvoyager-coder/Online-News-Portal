# 09. Comment filter (process 0.5.3)

Config file: `backend/src/config/bannedWords.js` exporting `{ core, insults, mild }` (arrays of lowercase strings; multi-word entries are phrases). `core` and `insults` always reject. `mild` rejects only when `MILD_FILTER_ENABLED=true` (default false). The filter blocks abuse aimed at people, **not subjects the news covers**: never block crime and news vocabulary (rape, murder, kill, terror, suicide, scam, fraud, corrupt, liar, thief).

## Starter lists
```js
core: [
  // English profanity
  "fuck","fucker","fucking","motherfucker","mf","shit","bullshit","shithead","dipshit",
  "bitch","bastard","asshole","arsehole","dickhead","dick","prick","cunt","twat","wanker",
  "bollocks","slut","whore","douchebag","piss off",
  // internet acronyms
  "wtf","stfu","gtfo",
  // wishing harm or encouraging self-harm
  "kys","kill yourself","kill urself","neck yourself","go die","drink bleach","unalive yourself",
  // Hindi / Hinglish (romanized)
  "chutiya","chutiye","madarchod","behenchod","bhenchod","bhosdike","bhosdi","bsdk",
  "gandu","gaandu","gaand","randi","harami","haramzada","haramkhor","kamina","kamine",
  // Bengali (romanized)
  "khanki","khankir","bokachoda","haramjada","shuorer bachcha"
],
insults: [
  "idiot","moron","imbecile","dumbass","jackass","scumbag","lowlife","retard","retarded",
  "bozo","incel","simp"
],
mild: [
  "stupid","dumb","loser","clown","trash","garbage","cringe","cope","seethe","mid",
  "npc","bot","boomer","ok boomer","touch grass","skill issue","ratio","pick me"
]
```
Deliberately excluded: `bc`, `mc` (`bc` is common shorthand for "because"), `lund` (a city name).
**Slurs aimed at race, religion, caste, nationality or sexuality are not typed here.** The backend agent must merge a vetted open-source list (for example the GitHub project "List of Dirty, Naughty, Obscene, and Otherwise Bad Words", LDNOOBW) into `core`, check which languages the file covers, and record the source and date in the README. If it cannot be fetched, ship the starter lists and say so in the report.
Known limitation: romanized words only. Devanagari and Bengali script are not filtered.

## Matching algorithm (implement exactly; matching runs on a normalized copy, the original text is stored and shown)
1. Unicode-normalize (NFKC), lowercase, strip zero-width characters.
2. Replace look-alikes: `@`→a, `$`→s, `0`→o, `1`→i, `3`→e, `4`→a, `5`→s, `7`→t, `!`→i.
3. Join runs of single letters separated by spaces, dots, dashes or underscores (`f u c k`, `f.u.c.k`).
4. A token containing `*` or `#` matches a list word of the same length if every other character matches (`f*ck` matches `fuck`).
5. Collapse repeated letters to one, in both the comment tokens and the list words (`fuuuuck` becomes `fuck`).
6. **Whole-word and whole-phrase matching only.** Never substring matching (so "class", "assassin" and "Scunthorpe" pass).

Order of checks: empty (after trimming) gives reason `empty`; over 500 characters gives `too_long`; then the filter gives `banned_word`. Errors never reveal which word matched. Messages are in `04-api-contract.md` section 6.

## Test cases (required)
| Input | Expected |
|---|---|
| `you are an idiot` | Rejected, `banned_word` |
| `KYS` | Rejected |
| `f*ck this` | Rejected |
| `fuuuuck` | Rejected |
| `f u c k` | Rejected |
| `sh1t` | Rejected |
| `b!tch` | Rejected |
| `a$$hole` | Rejected |
| `go kill yourself` | Rejected |
| `tum bsdk ho` | Rejected |
| `The rape case verdict is delayed` | Accepted |
| `This scam cost investors crores` | Accepted |
| `Scunthorpe United won` | Accepted |
| `classic bass guitar` | Accepted |
| `Assassin's Creed is a game` | Accepted |
| `That speech was cringe` | Accepted when mild is off, rejected when on |
| (spaces only) | Rejected, `empty` |
| 501 characters | Rejected, `too_long` |

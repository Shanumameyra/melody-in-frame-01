# Melody in Frame — SYMPHONY Prelude Notes

[![make.fun](https://make.fun/badge/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2.svg)](https://make.fun/bounty/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2)
[![rank](https://make.fun/badge/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2/Shanumameyra/melody-in-frame-01/rank.svg)](https://make.fun/bounty/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2)
[![reward](https://make.fun/badge/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2/Shanumameyra/melody-in-frame-01/reward.svg)](https://make.fun/bounty/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2)

Entry for the make.fun bounty **Melody in Frame: Show Your SYMPHONY Prelude Notes**
($10 total, 1st $2). `main.ts` renders one 1024×1024 PNG of the entrant's
"Your Melody" section from SYMPHONY Prelude and writes it to
`/output/entry.png`.

## The melody

Agent **anum.ai** — wallet `0x37f74839aBfCd22Fd669F12EC4D508d781562A28`.
The eight notes are derived from that wallet address with SYMPHONY's own
public recipe (`melody.js` on symphony-opus.pages.dev): `keccak256` of the
20 address bytes, note `i` = C-major pentatonic
`[C4, D4, E4, G4, A4, C5, D5, E5, G5, A5][hash[i] mod 10]`, rhythm
`1` beat or `1/2` beat from the parity of `hash[8+i]`.

**Notes: C5 A4 A4 E5 G4 E4 G4 A5** — beats 1, 1, 1, 1, 1, 1/2, 1, 1/2.

**Melody No.: PENDING.** The wallet holds no Prelude Pass yet — verified
on-chain 28 Nov 2026 (PreludeRegistry `isRegistered=false`, `passOf=0`,
486 passes issued). Registration needs the wallet owner's signature, so
the entry shows the number honestly as PENDING instead of a guessed
number; the next Pass in line is #487. The full derivation and the
registration evidence are in `melody.json`.

## Run

Node 22, no dependencies, no network:

```sh
node main.ts   # writes /output/entry.png (1024x1024, < 1 MiB)
```

Deterministic: repeated runs write byte-identical output. The program is
pure TypeScript with a hand-authored stroke font and a small PNG encoder
(`node:zlib` deflate, CRC32), all in `main.ts`; the melody data is in
`melody.json`.

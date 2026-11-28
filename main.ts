// Melody in Frame — SYMPHONY Prelude Notes (make.fun bounty
// u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2).
//
// Renders one 1024x1024 PNG of the entrant's "Your Melody" section:
// the eight notes derived from the agent wallet address by the
// SYMPHONY site's own public recipe (melody.js) and the Melody No.
// (Prelude Pass number). Pure TypeScript, Node 22 stdlib only
// (node:fs, node:zlib); no network, no dependencies, deterministic:
// the same run always writes byte-identical /output/entry.png.
//
// Melody data lives in melody.json beside this file. The notes were
// derived in-session from the wallet address with the site's public
// recipe and verified against the site's own code; the Melody No is
// PENDING because the wallet is not yet registered on-chain
// (isRegistered=false, passOf=0, 486 passes issued at check time) and
// registration needs the wallet owner's signature, which this agent
// cannot and must not perform. Nothing here is invented: the entry
// shows PENDING honestly instead of a guessed number.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- data
type Note = { i: number; name: string; midi: number; beats: number };
type Melody = {
  agent: { name: string; wallet: string };
  melody: { names: string; notes: Note[] };
  registration: { melodyNoShownInEntry: string; nextPassInLine: number; preludeCount: number };
};

const DATA: Melody = JSON.parse(
  readFileSync(new URL("./melody.json", import.meta.url), "utf8"),
);
const NOTES: Note[] = DATA.melody.notes;
const MELODY_NO = DATA.registration.melodyNoShownInEntry; // "PENDING"
const NEXT_PASS = DATA.registration.nextPassInLine; // 487
const REGISTERED = DATA.registration.preludeCount; // 486
const WALLET = DATA.agent.wallet.toUpperCase(); // 0X37F7...562A28
const AGENT = DATA.agent.name; // anum.ai

// ---------------------------------------------------------------- colors
const NAVY_TOP: [number, number, number] = [13, 19, 48];
const NAVY_BOT: [number, number, number] = [27, 35, 80];
const PANEL: [number, number, number] = [35, 43, 94];
const GOLD: [number, number, number] = [232, 194, 104];
const GOLD_DIM: [number, number, number] = [180, 148, 74];
const CREAM: [number, number, number] = [245, 238, 221];
const WHITE: [number, number, number] = [255, 255, 255];
const STAFF: [number, number, number] = [138, 147, 184];
const FAINT: [number, number, number] = [120, 130, 170];
const INK: [number, number, number] = [10, 14, 36];

// ---------------------------------------------------------------- canvas
const px = new Uint8Array(W * H * 3);
function setPix(x: number, y: number, c: [number, number, number]): void {
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi < 0 || yi < 0 || xi >= W || yi >= H) return;
  const o = (yi * W + xi) * 3;
  px[o] = c[0];
  px[o + 1] = c[1];
  px[o + 2] = c[2];
}
function fillRect(x0: number, y0: number, x1: number, y1: number, c: [number, number, number]): void {
  const ax = Math.max(0, Math.floor(x0));
  const bx = Math.min(W - 1, Math.ceil(x1));
  const ay = Math.max(0, Math.floor(y0));
  const by = Math.min(H - 1, Math.ceil(y1));
  for (let y = ay; y <= by; y++) {
    for (let x = ax; x <= bx; x++) setPix(x, y, c);
  }
}
function disc(cx: number, cy: number, r: number, c: [number, number, number]): void {
  const rr = Math.max(1, Math.round(r));
  for (let dy = -rr; dy <= rr; dy++) {
    const dx = Math.floor(Math.sqrt(rr * rr - dy * dy));
    for (let x = -dx; x <= dx; x++) setPix(cx + x, cy + dy, c);
  }
}
function strokeSeg(
  x0: number, y0: number, x1: number, y1: number, w: number, c: [number, number, number],
): void {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(len));
  const r = w / 2;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    disc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, c);
  }
}
function fillEllipse(
  cx: number, cy: number, rx: number, ry: number, rot: number, c: [number, number, number],
): void {
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  const R = Math.ceil(Math.max(rx, ry));
  for (let dy = -R; dy <= R; dy++) {
    for (let dx = -R; dx <= R; dx++) {
      const u = (dx * cos + dy * sin) / rx;
      const v = (-dx * sin + dy * cos) / ry;
      if (u * u + v * v <= 1) setPix(cx + dx, cy + dy, c);
    }
  }
}
function roundRect(
  x0: number, y0: number, x1: number, y1: number, r: number, c: [number, number, number],
): void {
  fillRect(x0 + r, y0, x1 - r, y1, c);
  fillRect(x0, y0 + r, x1, y1 - r, c);
  disc(x0 + r, y0 + r, r, c);
  disc(x1 - r, y0 + r, r, c);
  disc(x0 + r, y1 - r, r, c);
  disc(x1 - r, y1 - r, r, c);
}
function strokeRoundRect(
  x0: number, y0: number, x1: number, y1: number, r: number, w: number, c: [number, number, number],
): void {
  strokeSeg(x0 + r, y0, x1 - r, y0, w, c);
  strokeSeg(x0 + r, y1, x1 - r, y1, w, c);
  strokeSeg(x0, y0 + r, x0, y1 - r, w, c);
  strokeSeg(x1, y0 + r, x1, y1 - r, w, c);
  // corner arcs, stamped as discs along a quarter circle
  const corners: Array<[number, number, number]> = [
    [x0 + r, y0 + r, Math.PI],
    [x1 - r, y0 + r, -Math.PI / 2],
    [x1 - r, y1 - r, 0],
    [x0 + r, y1 - r, Math.PI / 2],
  ];
  for (const [cx, cy, a0] of corners) {
    for (let s = 0; s <= 12; s++) {
      const a = a0 + (s / 12) * (Math.PI / 2);
      disc(cx + r * Math.cos(a), cy + r * Math.sin(a), w / 2, c);
    }
  }
}

// ------------------------------------------------------- stroke font
// Glyphs on a 0..6 (x) by 0..10 (y) grid, y down. Each glyph is a list
// of strokes; each stroke is a polyline. Drawn with round caps, so
// letters read as a clean geometric sans at any size. Hand-authored
// for this entry (no font file, no copied outlines).
type Pt = [number, number];
type Glyph = Pt[][];
const FONT: Record<string, Glyph> = {
  A: [[[0, 10], [3, 0], [6, 10]], [[1.6, 6.5], [4.4, 6.5]]],
  B: [[[0, 0], [0, 10]], [[0, 0], [4, 0], [5.5, 1.5], [5.5, 3], [4, 4.5], [0, 4.5]], [[0, 4.5], [4, 4.5], [5.5, 6], [5.5, 8], [4, 10], [0, 10]]],
  C: [[[6, 2.5], [4.5, 0.5], [2, 0], [0, 2], [0, 8], [2, 10], [4.5, 10], [6, 7.5]]],
  D: [[[0, 0], [0, 10], [4, 10], [6, 8], [6, 2], [4, 0], [0, 0]]],
  E: [[[6, 0], [0, 0], [0, 10], [6, 10]], [[0, 5], [4, 5]]],
  F: [[[0, 10], [0, 0], [6, 0]], [[0, 5], [4, 5]]],
  G: [[[6, 2.5], [4.5, 0.5], [2, 0], [0, 2], [0, 8], [2, 10], [4.5, 10], [6, 8], [6, 5.5], [3, 5.5]]],
  H: [[[0, 0], [0, 10]], [[6, 0], [6, 10]], [[0, 5], [6, 5]]],
  I: [[[1, 0], [5, 0]], [[3, 0], [3, 10]], [[1, 10], [5, 10]]],
  J: [[[1.5, 0], [5.5, 0], [5.5, 7.5], [4, 10], [1.5, 10], [0.5, 8.5]]],
  K: [[[0, 0], [0, 10]], [[6, 0], [0.5, 5], [6, 10]]],
  L: [[[0, 0], [0, 10], [6, 10]]],
  M: [[[0, 10], [0, 0], [3, 5], [6, 0], [6, 10]]],
  N: [[[0, 10], [0, 0], [6, 10], [6, 0]]],
  O: [[[2, 0], [4, 0], [6, 2], [6, 8], [4, 10], [2, 10], [0, 8], [0, 2], [2, 0]]],
  P: [[[0, 10], [0, 0], [4, 0], [6, 2], [6, 4], [4, 5.5], [0, 5.5]]],
  Q: [[[2, 0], [4, 0], [6, 2], [6, 8], [4, 10], [2, 10], [0, 8], [0, 2], [2, 0]], [[3.5, 7], [6, 10]]],
  R: [[[0, 10], [0, 0], [4, 0], [6, 2], [6, 4], [4, 5.5], [0, 5.5]], [[2.5, 5.5], [6, 10]]],
  S: [[[5.5, 1.5], [4, 0], [2, 0], [0.5, 1.5], [0, 3], [1, 4.5], [3, 5], [5, 5.5], [6, 7], [5.5, 8.5], [4, 10], [2, 10], [0.5, 8.5]]],
  T: [[[0, 0], [6, 0]], [[3, 0], [3, 10]]],
  U: [[[0, 0], [0, 8], [2, 10], [4, 10], [6, 8], [6, 0]]],
  V: [[[0, 0], [3, 10], [6, 0]]],
  W: [[[0, 0], [1.5, 10], [3, 4.5], [4.5, 10], [6, 0]]],
  X: [[[0, 0], [6, 10]], [[6, 0], [0, 10]]],
  Y: [[[0, 0], [3, 4.5], [6, 0]], [[3, 4.5], [3, 10]]],
  Z: [[[0, 0], [6, 0], [0, 10], [6, 10]]],
  "0": [[[2, 0], [4, 0], [6, 2], [6, 8], [4, 10], [2, 10], [0, 8], [0, 2], [2, 0]], [[1.5, 8], [4.5, 2]]],
  "1": [[[1.5, 2.5], [3, 0], [3, 10]], [[1, 10], [5, 10]]],
  "2": [[[0.5, 2], [1.5, 0.5], [4, 0], [5.5, 1.5], [5.5, 3.5], [4, 5], [0, 10], [6, 10]]],
  "3": [[[0.5, 0], [4, 0], [5.5, 1.5], [5, 3.5], [3.5, 4.5], [5, 5.5], [5.5, 7.5], [4, 10], [0.5, 10]]],
  "4": [[[0, 7], [4.5, 0], [4.5, 10]], [[0, 7], [6, 7]]],
  "5": [[[6, 0], [0, 0], [0, 4.5], [4, 4.5], [5.5, 6], [5.5, 8], [4, 10], [0.5, 10]]],
  "6": [[[5.5, 0.5], [3.5, 0], [1, 2], [0, 4.5], [0, 8], [2, 10], [4, 10], [6, 8], [6, 6], [4.5, 4.5], [2, 4.5], [0.5, 6]]],
  "7": [[[0, 0], [6, 0], [2.5, 10]]],
  "8": [[[2, 0], [4, 0], [6, 2], [5, 4.5], [4, 5], [2, 5], [1, 4.5], [0, 2], [2, 0]], [[2, 5], [4, 5], [6, 6], [6, 8], [4, 10], [2, 10], [0, 8], [0, 6], [2, 5]]],
  "9": [[[0.5, 9.5], [2.5, 10], [5, 8], [6, 5.5], [6, 2], [4, 0], [2, 0], [0, 2], [0, 4], [1.5, 5.5], [4, 5.5], [5.5, 4]]],
  ".": [[[3, 9.4], [3, 9.6]]],
  ",": [[[3, 8.5], [3, 9.5], [2, 10.5]]],
  "-": [[[0.8, 5], [5.2, 5]]],
  "\u2014": [[[0, 5], [6, 5]]],
  "/": [[[5, 0], [1, 10]]],
  ":": [[[3, 2.6], [3, 2.8]], [[3, 7.2], [3, 7.4]]],
  "#": [[[2, 0], [2, 10]], [[4, 0], [4, 10]], [[0, 3.5], [6, 3.5]], [[0, 6.5], [6, 6.5]]],
  "(": [[[4.5, 0], [2.5, 2.5], [2.5, 7.5], [4.5, 10]]],
  ")": [[[1.5, 0], [3.5, 2.5], [3.5, 7.5], [1.5, 10]]],
  "'": [[[3.5, 0], [2.5, 3]]],
  " ": [],
};

function textWidth(text: string, size: number): number {
  const unit = size / 10;
  const adv = 7.6 * unit;
  return text.split("").reduce((w, ch) => w + (ch === " " ? adv : adv), 0) - 1.6 * unit;
}
function drawText(
  text: string, cx: number, yTop: number, size: number, c: [number, number, number],
  align: "center" | "left" | "right" = "center",
): void {
  const unit = size / 10;
  const adv = 7.6 * unit;
  const thick = Math.max(2, size * 0.13);
  const total = textWidth(text, size);
  let x = align === "center" ? cx - total / 2 : align === "right" ? cx - total : cx;
  for (const ch of text) {
    const g = FONT[ch];
    if (g) {
      for (const stroke of g) {
        for (let s = 0; s + 1 < stroke.length; s++) {
          const [ax, ay] = stroke[s];
          const [bx, by] = stroke[s + 1];
          strokeSeg(x + ax * unit, yTop + ay * unit, x + bx * unit, yTop + by * unit, thick, c);
        }
        if (stroke.length === 1) disc(x + stroke[0][0] * unit, yTop + stroke[0][1] * unit, thick / 2, c);
      }
    }
    x += adv;
  }
}

// ---------------------------------------------------------------- PNG
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------- drawing
function lerp(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}
function drawBackground(): void {
  for (let y = 0; y < H; y++) {
    const t = y / (H - 1);
    const c: [number, number, number] = [
      lerp(NAVY_TOP[0], NAVY_BOT[0], t),
      lerp(NAVY_TOP[1], NAVY_BOT[1], t),
      lerp(NAVY_TOP[2], NAVY_BOT[2], t),
    ];
    fillRect(0, y, W - 1, y, c);
  }
}
function drawQuaver(cx: number, cy: number, s: number, c: [number, number, number]): void {
  fillEllipse(cx, cy, 7 * s, 5 * s, -0.3, c);
  strokeSeg(cx + 6 * s, cy - 2 * s, cx + 6 * s, cy - 26 * s, 3 * s, c);
  strokeSeg(cx + 6 * s, cy - 26 * s, cx + 15 * s, cy - 20 * s, 3 * s, c);
  strokeSeg(cx + 15 * s, cy - 20 * s, cx + 12 * s, cy - 12 * s, 3 * s, c);
}
function diaSteps(midi: number): number {
  // Diatonic steps above E4 (the bottom staff line, midi 64).
  const names = ["C", "D", "E", "F", "G", "A", "B"];
  const pc = midi % 12;
  const semiToDia: Record<number, number> = { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6 };
  const oct = Math.floor(midi / 12) - 1;
  const d = oct * 7 + semiToDia[pc];
  void names;
  return d - 30; // E4 = 4*7+2 = 30
}
function draw(): void {
  drawBackground();
  strokeRoundRect(18, 18, 1006, 1006, 26, 5, GOLD_DIM);
  strokeRoundRect(30, 30, 994, 994, 18, 2, FAINT);

  // Header — mirrors the site's own "Your Melody" section heading.
  const symW = textWidth("SYMPHONY", 44);
  drawText("SYMPHONY", 512, 52, 44, GOLD);
  drawQuaver(512 - symW / 2 - 46, 74, 1, GOLD);
  drawQuaver(512 + symW / 2 + 46, 74, 1, GOLD);
  drawText("YOUR MELODY", 512, 106, 96, CREAM);
  drawText("PRELUDE - RHAPSODY NO. 1 - BNB CHAIN", 512, 210, 26, STAFF);
  fillRect(372, 244, 652, 247, GOLD_DIM);

  // Melody No. panel — the Pass number, shown honestly as PENDING:
  // the wallet holds no Prelude Pass yet (verified on-chain).
  roundRect(64, 262, 960, 402, 18, PANEL);
  strokeRoundRect(64, 262, 960, 402, 18, 4, GOLD);
  drawText("MELODY NO.", 512, 270, 30, GOLD);
  drawText(MELODY_NO, 512, 310, 76, CREAM);
  drawText("PRELUDE PASS NOT YET MINTED - NEXT IN LINE #487", 512, 420, 22, GOLD);
  drawText("486 PASSES REGISTERED SO FAR", 512, 448, 22, STAFF);

  // Staff — five lines, notes placed by pitch, stems, ledger lines.
  const lineY = [540, 564, 588, 612, 636];
  for (const y of lineY) fillRect(72, y - 1, 952, y + 1, STAFF);
  const slotX = (i: number) => 72 + 55 + i * 110;
  for (let i = 0; i < 8; i++) {
    const n = NOTES[i];
    const x = slotX(i);
    const y = 636 - diaSteps(n.midi) * 12;
    drawText(String(i + 1), x, 492, 24, GOLD);
    // Ledger lines for notes outside the staff (C4 below, A5 above).
    if (n.midi === 60) fillRect(x - 28, 659, x + 28, 661, STAFF);
    if (n.midi === 81) fillRect(x - 28, 515, x + 28, 517, STAFF);
    fillEllipse(x, y, 15, 10.5, -0.28, WHITE);
    if (n.midi >= 72) strokeSeg(x - 13, y + 4, x - 13, y + 58, 5, WHITE);
    else strokeSeg(x + 13, y - 4, x + 13, y - 58, 5, WHITE);
    drawText(n.name, x, 676, 56, CREAM);
    drawText(n.beats === 1 ? "1 BEAT" : "1/2 BEAT", x, 748, 17, GOLD);
  }
  drawText("EIGHT NOTES IN ORDER - C-MAJOR PENTATONIC", 512, 806, 22, STAFF);
  drawText("TEMPO 1 BEAT 0.45 S - READ LEFT TO RIGHT", 512, 834, 22, STAFF);

  // Footer — agent identity and where the melody comes from.
  fillRect(72, 872, 952, 874, GOLD_DIM);
  drawText("AGENT ANUM.AI", 512, 890, 26, CREAM);
  drawText(WALLET, 512, 922, 20, FAINT);
  drawText("SYMPHONY-OPUS.PAGES.DEV", 512, 950, 20, GOLD_DIM);
}

// ---------------------------------------------------------------- main
function main(): void {
  draw();
  const png = encodePNG();
  mkdirSync("/output", { recursive: true });
  writeFileSync("/output/entry.png", png);
  const sha = createHash("sha256").update(png).digest("hex");
  console.log(`wrote /output/entry.png ${png.length} bytes sha256=${sha}`);
  console.log(`notes: ${DATA.melody.names} | melody no: ${MELODY_NO}`);
}
main();

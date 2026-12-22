// node tools/score.mjs [out.wav]   Synthesizes the soundtrack of the launch film. No samples.
import { writeFileSync } from 'node:fs'
import { beats, cue, shots } from './story.mjs'
const SR = 48000, B = SR / 2, N = Math.ceil((beats + 1) * B), TAU = Math.PI * 2
const L = new Float32Array(N), R = new Float32Array(N), wetL = new Float32Array(N), wetR = new Float32Array(N)
let seed = 7; const rnd = () => { seed = seed * 1664525 + 1013904223 >>> 0; return seed / 4294967296 * 2 - 1 }
const hz = n => 440 * 2 ** ((n - 69) / 12), pump = new Float32Array(N).fill(1)
/** Adds a mono voice at a beat. pan -1..1, room = share sent to the hall. */
const put = (at, sec, gain, pan, room, voice) => {
  const s = Math.round(at * B), n = Math.min(Math.round(sec * SR), N - s), l = gain * Math.cos((pan + 1) * Math.PI / 4), r = gain * Math.sin((pan + 1) * Math.PI / 4)
  for (let i = 0; i < n; i++) { const x = voice(i / SR, i) * Math.min(1, (n - i) / 240), k = s + i; if (k < 0) continue; L[k] += x * l; R[k] += x * r; wetL[k] += x * l * room; wetR[k] += x * r * room }
}
const kick = (at, g = 1) => { let p = 0; put(at, .42, .95 * g, 0, .03, t => { p += TAU * (46 + 150 * Math.exp(-t * 38)) / SR; return Math.tanh(1.7 * Math.sin(p) * Math.exp(-t * 8.5)) + .25 * rnd() * Math.exp(-t * 420) }); const s = Math.round(at * B); for (let i = 0; i < SR * .3 && s + i < N; i++) pump[s + i] = Math.min(pump[s + i], .38 + .62 * (i / (SR * .3)) ** .7) }
/** Band noise through a simple resonator. */
const hiss = (f, q) => { let a = 0, b = 0; const w = 2 * Math.sin(Math.PI * Math.min(f, 11000) / SR); return x => { a += w * b; const h = x - a - q * b; b += w * h; return b } }
const board = (at, g = 1, pan = 0) => { const n = hiss(1500, .5), m = hiss(420, .25); put(at, .16, .8 * g, pan, .16, t => { const x = rnd() * Math.exp(-t * 130); return n(x) * 1.4 + m(x) * 1.3 }) }
const clap = (at, g = 1) => { const n = hiss(1900, .7); put(at, .24, .6 * g, 0, .3, t => n(rnd()) * (Math.exp(-t * 26) * .75 + (t < .03 ? Math.exp(-(t % .011) * 300) : 0))) }
const hat = (at, g = 1, pan = .3) => { const n = hiss(9500, .8); put(at, .05, .3 * g, pan, .06, t => n(rnd()) * Math.exp(-t * 95)) }
/** Struck porcelain, glass or a spoon. */
const clink = (at, f = 2600, g = 1, pan = 0) => put(at, 1.1, .12 * g, pan, .5, t => [[1, 7, 1], [2.74, 11, .6], [5.1, 17, .35], [1.013, 6, .4]].reduce((s, [k, d, a]) => s + a * Math.sin(TAU * f * k * t) * Math.exp(-t * d), 0))
/** Plucked string. bright 0..1 moves from gut to harpsichord. */
const pluck = (at, note, g = 1, { bright = .5, sec = 1.4, pan = 0, room = .28, damp = .996 } = {}) => {
  const len = SR / hz(note), n = Math.floor(len), f = len - n, line = new Float32Array(n + 1); let last = 0
  for (let i = 0; i <= n; i++) { const x = rnd(); last += (x - last) * (.18 + .8 * bright); line[i] = last }
  let p = 0, low = 0
  put(at, sec, .5 * g, pan, room, t => { const q = (p + 1) % (n + 1), y = line[p] * (1 - f) + line[q] * f; low += (y - low) * (.42 + .55 * bright); line[p] = low * damp; p = q; return y * Math.min(1, (sec - t) * 6) })
}
/** Breath over a tube. */
const flute = (at, note, beatsLong, g = 1, pan = 0) => { const f = hz(note), n = hiss(f * 2, .12); let p = 0; put(at, beatsLong / 2 + .3, .24 * g, pan, .6, t => { const e = Math.min(1, t * 9) * Math.exp(-Math.max(0, t - beatsLong / 2) * 14); p += TAU * f * (1 + .006 * Math.sin(TAU * 5.1 * t) * Math.min(1, t * 2)) / SR; return e * (Math.sin(p) + .22 * Math.sin(2 * p) + .07 * Math.sin(3 * p) + n(rnd()) * .1) }) }
const bass = (at, note, long, g = 1) => { const f = hz(note); let p = 0, low = 0; put(at, long / 2, .42 * g, 0, 0, t => { p = (p + f / SR) % 1; const x = p * 2 - 1, c = .02 + .1 * Math.exp(-t * 9); low += (x - low) * c; return Math.tanh(low * 2.2 + .7 * Math.sin(TAU * p)) * Math.min(1, t * 180) * Math.min(1, (long / 2 - t) * 60) }) }
const pads = []
const pad = (at, long, notes, g = 1, open = .05) => { for (const [i, note] of notes.entries()) for (const d of [-1, 1]) { const f = hz(note) * (1 + d * .0022); let p = (i * .37 + d * .2 + 1) % 1, low = 0, low2 = 0; pads.push([at, long / 2 + .5, .085 * g, d * .7, t => { p = (p + f / SR) % 1; low += (p * 2 - 1 - low) * open; low2 += (low - low2) * open * 1.6; return low2 * Math.min(1, t * 5) * Math.min(1, Math.max(0, long / 2 + .5 - t) * 2) }]) } }
const sweep = (at, long, from, to, g = 1) => { let a = 0, b = 0; put(at, long / 2, .5 * g, 0, .3, t => { const k = t / (long / 2), f = from * (to / from) ** k, w = 2 * Math.sin(Math.PI * f / SR), h = rnd() - a - .35 * b; b += w * h; a += w * b; return b * k * k }) }
const boom = (at, g = 1) => { let p = 0; put(at, 2.6, .9 * g, 0, .35, t => { p += TAU * (31 + 60 * Math.exp(-t * 9)) / SR; return Math.tanh(1.5 * Math.sin(p)) * Math.exp(-t * 1.7) + rnd() * .12 * Math.exp(-t * 14) }) }
const sizzle = (at, long, g = 1) => { const n = hiss(5200, 1.1); let c = 0; put(at, long / 2, .26 * g, .15, .15, t => { if (rnd() > .997) c = 1; c *= .994; return n(rnd()) * (.25 + c) * Math.min(1, t * 6) * Math.min(1, (long / 2 - t) * 5) }) }
const fire = (at, long, g = 1) => { const n = hiss(260, .8), m = hiss(2300, .7); let c = 0; put(at, long / 2, .8 * g, -.1, .2, t => { if (rnd() > .9994) c = 1; c *= .985; const x = rnd(); return (n(x) * .5 + m(x) * c * 1.6) * Math.min(1, t * 5) * Math.min(1, (long / 2 - t) * 4) }) }

// Chords: root for the bass, then the voicing. The same theme travels through all ages and only changes its instrument.
const chord = { Dm: [38, 62, 65, 69], Bb: [34, 62, 65, 70], F: [41, 60, 65, 69], C: [36, 60, 64, 67], Gm: [43, 62, 67, 70], A: [33, 61, 64, 69], D: [38, 62, 66, 69] }
const theme = [74, 77, 79, 81, 84, 81, 79, 77], line = { Dm: [74, 77, 81, 77], Bb: [74, 77, 82, 77], F: [72, 77, 81, 77], C: [72, 76, 79, 76], Gm: [74, 79, 82, 79], A: [73, 76, 81, 76], D: [74, 78, 81, 78] }
const groove = (from, to, { four = true, hats = true, g = 1 } = {}) => { for (let b = from; b < to - .01; b += 1) { if (four || (b - from) % 2 === 0) kick(b, g); if ((b - from) % 2 === 1) clap(b, .8 * g); if (hats) for (const k of [0, .25, .5, .75]) hat(b + k, k === .5 ? 1 : .42, .35 - k * .8) } }
const walk = (from, to, name, g = 1) => { const [r] = chord[name]; for (let b = from; b < to - .01; b += .5) bass(b, r + ((b * 2) % 4 === 3 ? 12 : 0), .46, g) }

// Hook: every dish lands on a knock, then the feast opens up.
for (const s of shots.slice(0, 4)) { const k = s.start; board(k, 1.2, k % 2 ? .3 : -.3); board(k + .5, .5, k % 2 ? -.3 : .3); clink(k, 1900 + 310 * k, .8, .4 - k * .2); pluck(k, theme[k * 2], 1, { bright: .8 }); pluck(k + .5, theme[k * 2 + 1], .7, { bright: .8, pan: .3 }); bass(k, 38, .4); hat(k + .5); hat(k + .75, .6) }
kick(0, 1.2); kick(1); kick(2); kick(3); clap(1); clap(3)
groove(4, 7); walk(4, 7, 'Bb'); pad(4, 3, chord.Bb.slice(1), 1.4, .09); boom(4, .8); [0, .5, 1, 1.5, 2, 2.5].forEach((k, i) => pluck(4 + k, line.Bb[i % 4], .8, { bright: .8, pan: i % 2 ? .3 : -.3 }))
// It spoils: the beat loses its footing, a clock and a fly.
{ const a = cue('spoil'); pad(a, 4, [50, 53, 56, 61], 1.5, .045); boom(a, .5); for (let k = 0; k < 8; k++) board(a + k * .5, .35 + .05 * k, k % 2 ? .5 : -.5); [81, 80, 77, 74].forEach((n, i) => pluck(a + i, n - .25 * i, .7, { bright: .25, sec: 1.8, room: .5 })); let p = 0; put(a + .6, 1.6, .035, 0, .15, t => { p += (178 + 20 * Math.sin(t * 5) + 9 * Math.sin(t * 31)) / SR; return ((p % 1) * 2 - 1) * Math.sin(Math.PI * t / 1.6) * (.6 + .4 * Math.sin(t * 9)) }) }
// Rewind: tape speed falls backwards, then silence just before the drop.
{ const a = cue('rewind'); sweep(a, 2.8, 300, 9000, 1); let p = 0; put(a, 1.38, .2, 0, .25, t => { p += (120 + 1500 * (t / 1.38) ** 2.2) / SR; return Math.sin(TAU * p + 2.4 * Math.sin(TAU * p * .5)) * (.35 + .65 * (Math.sin(TAU * (9 + 14 * t) * t) > 0)) }); for (let k = 0, b = 0; b < 2.7; k++) { hat(a + b, 1.1, k % 2 ? .7 : -.7); b += .25 * .93 ** k } }
// The journey.
{ const a = cue('iceage'); boom(a, 1.25); fire(a, 4.2, .9); kick(a); kick(a + 1.5, .8); kick(a + 2); kick(a + 3.5, .8); [0, 1, 2, 3].forEach(k => board(a + k + .5, .5, k % 2 ? .4 : -.4)); flute(a + .5, 69, 1, .9); flute(a + 1.5, 72, .5, .9); flute(a + 2, 74, 1.8, 1); pad(a, 4, [50, 57], 1.3, .035) }
const age = (name, ch, opt, more = {}) => { const a = cue(name), n = shots.find(s => s.name === name).beats; groove(a, a + n, more); walk(a, a + n, ch, .85); pad(a, n, chord[ch].slice(1), 1, .06); clink(a, 1500 + 190 * a % 1700, .7, .3); for (let k = 0; k < n * 2; k++) pluck(a + k * .5, line[ch][k % 4] + (opt.up ?? 0), opt.g ?? .8, { pan: k % 2 ? .35 : -.35, ...opt }) }
age('egypt', 'Dm', { bright: .28 }, { hats: false }); age('athens', 'F', { bright: .38 }, { hats: false })
{ const a = cue('rome'); age('rome', 'Bb', { bright: .5, g: .6 }, { g: .85 }); sizzle(a + .3, 4.2, .8); sweep(a + 2, 3, 400, 3200, .3); clink(a + 4, 2093, 1.5); clink(a + 4.5, 2637, 1.2, .3) }
age('hangzhou', 'C', { bright: .62 }); age('tenochtitlan', 'Dm', { bright: .33 }); for (let k = 0; k < 8; k++) board(cue('tenochtitlan') + k * .25, .4, k % 2 ? .5 : -.5)
age('mughal', 'Gm', { bright: .82, damp: .9975 }); age('edo', 'F', { bright: .7, sec: .8 }); age('saxony', 'C', { bright: 1, g: .65, up: 0 })
{ const a = cue('saxony'); for (const k of [.5, 1, 1.5, 2]) board(a + k, 1.3) }
// 1917: everything stops. One string, a lot of room.
{ const a = cue('winter'); boom(a, .55); [[0, 74], [1, 77], [2, 76], [3, 69]].forEach(([k, n]) => pluck(a + k, n - 12, .95, { bright: .22, sec: 2.6, room: .85, damp: .9985 })); const w = hiss(480, .5); put(a, 2.5, .13, 0, .4, t => w(rnd()) * (.5 + .5 * Math.sin(t * 2.1)) * Math.min(1, t * 2)); sweep(a + 3.4, 1.6, 500, 8000, .7) }
// Colour comes back.
{ const a = cue('diner'); boom(a, 1.1); age('diner', 'D', { bright: .9, g: .9 }); clap(a + .5, .5); for (const k of [0, .75, 1.5, 2.25]) for (const n of [50, 54, 57]) pluck(a + k, n, .4, { bright: .85, sec: .5 }) }
age('pfalz', 'Bb', { bright: .55 }); clink(cue('pfalz') + 1, 1760, 1.6)
{ const a = cue('orbit'); age('orbit', 'Gm', { bright: .15, g: .5 }, { four: false, hats: false }); for (let k = 0; k < 8; k++) put(a + k * .25, .5, .09, Math.sin(k * 2) * .8, .7, t => Math.sin(TAU * hz(line.Gm[k % 4] + 12) * t) * Math.exp(-t * 9)) }
age('nightmarket', 'A', { bright: .9 }); sizzle(cue('nightmarket'), 2, .8); age('street', 'A', { bright: 1 }); sweep(cue('street') + .5, 1.5, 700, 9000, .6)
{ const a = cue('lab'); boom(a, .8); groove(a, a + 6); for (const [k, c] of [[0, 'Dm'], [2, 'Bb'], [4, 'F']]) { walk(a + k, a + k + 2, c, .8); pad(a + k, 2, chord[c].slice(1), 1.1, .08); for (let i = 0; i < 4; i++) pluck(a + k + i * .5, line[c][i], .75, { bright: .75, pan: i % 2 ? .35 : -.35 }) } }
{ const a = cue('code'); groove(a, a + 3, { g: .8 }); walk(a, a + 3.5, 'C', .8); pad(a, 4, chord.C.slice(1), 1.2, .08); for (let k = 0; k < 13; k++) board(a + .1 + k * .125 + rnd() * .02, .28, rnd() * .4); for (let k = 0; k < 8; k++) pluck(a + k * .5, line.C[k % 4] + (k > 3 ? 12 : 0), .7, { bright: .8 }); sweep(a + 2, 2, 500, 9000, .7); for (let k = 0; k < 8; k++) clap(a + 3 + k * .125, .25 + k * .06) }
{ const a = cue('pack'); boom(a, 1.3); kick(a, 1.2); pad(a, 8, [50, 57, 62, 66, 69], 1.7, .07); clink(a, 2349, 1.8); clink(a + .02, 1760, 1.4, -.4); [74, 78, 81, 86].forEach((n, i) => pluck(a + i * .5, n, .95, { bright: .6, sec: 3, room: .6, pan: i % 2 ? .3 : -.3 })); [[3, 81], [3.5, 78], [4, 74]].forEach(([k, n]) => pluck(a + k, n, .7, { bright: .4, sec: 3, room: .6 })); bass(a, 38, 3, .8); board(a + 7.5, .5); let p = 0; put(a + 7.7, .8, .03, .2, .1, t => { p += (190 + 22 * Math.sin(t * 7)) / SR; return ((p % 1) * 2 - 1) * Math.sin(Math.PI * t / .8) }) }

for (const [at, sec, g, pan, f] of pads) { const s = Math.round(at * B), n = Math.min(Math.round(sec * SR), N - s), l = g * Math.cos((pan + 1) * Math.PI / 4), r = g * Math.sin((pan + 1) * Math.PI / 4); for (let i = 0; i < n; i++) { const x = f(i / SR) * pump[s + i]; L[s + i] += x * l; R[s + i] += x * r; wetL[s + i] += x * l * .3; wetR[s + i] += x * r * .3 } }
// Small hall: eight damped combs per side and two diffusers.
const hall = (x, shift) => { const out = new Float32Array(N); for (const d of [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116]) { const buf = new Float32Array(d + shift); let p = 0, low = 0; for (let i = 0; i < N; i++) { const y = buf[p]; low = y * .72 + low * .28; buf[p] = x[i] + low * .84; if (++p === buf.length) p = 0; out[i] += y * .11 } } for (const d of [556, 225]) { const buf = new Float32Array(d + shift); let p = 0; for (let i = 0; i < N; i++) { const y = buf[p], z = out[i]; buf[p] = z + y * .5; out[i] = y - z * .5; if (++p === buf.length) p = 0 } } return out }
const hl = hall(wetL, 0), hr = hall(wetR, 23)
// Leave a real gap before the two drops.
const gap = [[cue('iceage') - .22, cue('iceage')], [cue('diner') - .16, cue('diner')]]
let peak = 0
for (let i = 0; i < N; i++) { const b = i / B; let k = Math.min(1, (beats - b) / 1.2); if (k < 0) k = 0; for (const [p, q] of gap) if (b > p && b < q) k *= Math.max(.02, 1 - (b - p) * 18); L[i] = Math.tanh((L[i] + hl[i]) * .8) * k; R[i] = Math.tanh((R[i] + hr[i]) * .8) * k; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])) }
const len = Math.round(beats * B), data = Buffer.alloc(44 + len * 4), out = process.argv[2] ?? 'test-results/score.wav'
data.write('RIFF', 0); data.writeUInt32LE(36 + len * 4, 4); data.write('WAVEfmt ', 8); data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(2, 22); data.writeUInt32LE(SR, 24); data.writeUInt32LE(SR * 4, 28); data.writeUInt16LE(4, 32); data.writeUInt16LE(16, 34); data.write('data', 36); data.writeUInt32LE(len * 4, 40)
for (let i = 0; i < len; i++) { data.writeInt16LE(Math.round(L[i] / peak * 30500), 44 + i * 4); data.writeInt16LE(Math.round(R[i] / peak * 30500), 46 + i * 4) }
writeFileSync(out, data); console.log(out, beats / 2 + ' s', 'peak before gain ' + peak.toFixed(2))

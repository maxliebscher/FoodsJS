// The launch film as data. Beats at 120 BPM, 60 frames a second, so one beat is 30 frames.
// [name, beats]. tools/score.mjs and tools/trailer.mjs read the same list, which keeps cut and sound together.
export const fps = 60, beat = 30
const list = [
  ['burger', 1], ['nigiri', 1], ['roastturkey', 1], ['blackforest', 1],
  ['feast', 3], ['spoil', 4], ['rewind', 3],
  ['iceage', 4], ['egypt', 2], ['athens', 2], ['rome', 5], ['hangzhou', 2], ['tenochtitlan', 2], ['mughal', 3], ['edo', 3], ['saxony', 3],
  ['winter', 5],
  ['diner', 3], ['pfalz', 2], ['orbit', 2], ['nightmarket', 2], ['street', 2],
  ['lab', 6], ['code', 4], ['pack', 10]
]
let at = 0
export const shots = list.map(([name, beats]) => { const s = { name, beats, from: at * beat, frames: beats * beat, start: at }; at += beats; return s })
export const beats = at, frames = at * beat, seconds = at / 2
export const cue = name => shots.find(s => s.name === name).start

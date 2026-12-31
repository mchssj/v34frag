// El corrimiento de las voces contra un clip grabado con ClientMod: correlación de la onda, por ventanas de 1 s.
// Uso: node corrimiento.js <clip de ClientMod> <segundo del clip> <voces.f32 del tramo, con retardo 0> [velocidad, 44100]
const cp = require('child_process')
const [, , clip, at, voz, rate = '44100'] = process.argv
const pcm = (args) => {
  const b = cp.execFileSync('ffmpeg', ['-v', 'error', ...args, '-vn', '-ac', '1', '-af', 'highpass=f=200,aresample=8000', '-f', 'f32le', '-'], { maxBuffer: 1e9 })
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3)))
}
const v = pcm(['-f', 'f32le', '-ar', rate, '-ac', '1', '-i', voz])
const a = pcm(['-ss', at, '-t', String(v.length / 8000), '-i', clip])
const W = 8000
for (let s = 0; s + W <= v.length; s += W / 2) {
  let ev = 0
  for (let i = 0; i < W; i++) ev += v[s + i] ** 2
  if (ev < 1) continue
  let best = [0, 0]
  for (let lag = 0; lag <= 8000 && s + lag + W <= a.length; lag++) {
    let x = 0, ea = 1e-9
    for (let i = 0; i < W; i++) { x += v[s + i] * a[s + lag + i]; ea += a[s + lag + i] ** 2 }
    const c = x / Math.sqrt(ev * ea)
    if (c > best[0]) best = [c, lag]
  }
  if (best[0] > 0.4) console.log(`clip ${(+at + s / 8000).toFixed(1)} s: ${(best[1] / 8).toFixed(0)} ms (correlación ${best[0].toFixed(2)})`)
}

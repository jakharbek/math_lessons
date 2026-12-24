#!/usr/bin/env node
// Моменты начала предложений в озвучке урока «Рост функции» → presentations/growth/times.js.
//
// Паузы диктора находит ffmpeg (silencedetect), граница предложения — ближайшая к ожидаемому месту пауза
// (ожидаемое место — доля символов; порядок границ сохраняется, подбор — динамическим программированием).
// Запускайте после перезаписи фрагментов; нужен ffmpeg.      node tools/presentation_times.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { loadNarration, sentences } from './presentation_subs.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PARTS = ['growth', 'critical-points', 'loss-landscape'];

/** Паузы файла: [{a, b}] — начало и конец в секундах. */
function pauses(file) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', file, '-af', 'silencedetect=noise=-38dB:d=0.18', '-f', 'null', '-'], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('ffmpeg: ' + file);
  const a = [...r.stderr.matchAll(/silence_start: (-?[\d.]+)/g)].map((m) => +m[1]);
  const b = [...r.stderr.matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1]);
  return b.map((e, i) => ({ a: Math.max(0, a[i]), b: e }));
}

/** Начала предложений: первое — конец начальной тишины, дальше — концы выбранных пауз. */
function align(text, dur, ps) {
  const ss = sentences(text);
  const lead = ps.length && ps[0].a < 0.05 ? ps[0].b : 0;
  const tail = ps.length && ps[ps.length - 1].b > dur - 0.3 ? ps[ps.length - 1].a : dur;
  const c = ps.filter((p) => p.a > lead && p.b < tail);
  const want = ss.slice(1).map((s) => lead + s.a * (tail - lead));
  if (c.length < want.length) return ss.map((s) => +(lead + s.a * (tail - lead)).toFixed(2));
  const cost = (i, j) => Math.abs(c[j].b - want[i]) - 1.6 * Math.min(1, c[j].b - c[j].a);
  const best = want.map(() => c.map(() => [Infinity, -1]));
  want.forEach((_, i) => {
    let m = i ? Infinity : 0, k = -1;
    c.forEach((__, j) => {
      if (i && j && best[i - 1][j - 1][0] < m) { m = best[i - 1][j - 1][0]; k = j - 1; }
      best[i][j] = [m + cost(i, j), k];
    });
  });
  const out = [];
  if (want.length) {
    const last = best[want.length - 1];
    let j = last.reduce((p, v, q) => (v[0] < last[p][0] ? q : p), 0);
    for (let i = want.length - 1; i >= 0; i--) { out.unshift(c[j].b); j = best[i][j][1]; }
  }
  return [lead, ...out].map((v) => +v.toFixed(2));
}

const res = {};
for (const p of PARTS) {
  const dir = path.join(ROOT, 'articles', p);
  const N = loadNarration(dir), tr = N.tracks.find((t) => t.lang === 'ru');
  res[p] = N.texts.ru.map((s, i) => align(s.t, tr.d[i], pauses(path.join(dir, tr.dir, s.id + '.mp3'))));
}
const body = Object.entries(res).map(([k, v]) => `  '${k}': [\n${v.map((a) => '    ' + JSON.stringify(a)).join(',\n')},\n  ],`).join('\n');
fs.writeFileSync(path.join(ROOT, 'presentations', 'growth', 'times.js'),
  `/* Начала предложений в озвучке (с) — по фрагментам каждой части. Создаёт tools/presentation_times.mjs, руками не правьте. */\nwindow.PRES_TIMES = {\n${body}\n};\n`);
console.log('presentations/growth/times.js');

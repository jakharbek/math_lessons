#!/usr/bin/env node
// Субтитры и текст озвучки презентаций из narration.js.
//
// narration.js — единственный источник текста презентации с озвучкой (window.PRES_NARRATION):
// texts[язык] — фрагменты {id, t, c}, tracks — дорожки {id, lang, voice, dir, d}.
// Скрипт пишет рядом папку subtitles/:
//   <язык>.json — текст по фрагментам (id, текст, реплики-триггеры) — для перегенерации озвучки и перевода;
//   <язык>.txt  — тот же текст простыми абзацами «aNN  текст» — удобно отдать переводчику;
//   <дорожка>.vtt — WebVTT для каждой дорожки: время по длительностям её фрагментов, предложение за предложением
//                   (так же, как субтитры в самом плеере).
//
//   node tools/presentation_subs.mjs [папка ...]      — по умолчанию все narration.js в presentations/ и articles/
//   node tools/presentation_subs.mjs --check          — только проверить, что файлы актуальны (для тестов)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function loadNarration(dir) {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(dir, 'narration.js'), 'utf8'), ctx);
  return ctx.window.PRES_NARRATION;
}

export function sentences(t) {
  let o = 0;
  return (t.match(/[^.!?]+[.!?]+\s*/g) || [t]).map((x) => {
    const r = { x: x.trim(), a: o / t.length };
    o += x.length;
    return r;
  });
}

const ts = (sec) => {
  const ms = Math.round(sec * 1000);
  const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`;
};

export function vtt(n, track) {
  const segs = n.texts[track.lang];
  const out = ['WEBVTT', '', `NOTE ${n.title} — ${track.voice} (${track.lang}). ${n.source}`, ''];
  let t0 = 0, k = 1;
  segs.forEach((s, i) => {
    const d = track.d[i], ss = sentences(s.t);
    ss.forEach((q, j) => {
      const a = t0 + q.a * d, b = t0 + (j + 1 < ss.length ? ss[j + 1].a * d : d);
      out.push(String(k++), `${ts(a)} --> ${ts(b)}`, q.x, '');
    });
    t0 += d;
  });
  return out.join('\n');
}

export function outputs(dir) {
  const n = loadNarration(dir), files = {};
  for (const [lang, segs] of Object.entries(n.texts)) {
    files[`${lang}.json`] = JSON.stringify({ id: n.id, lang, title: n.title, source: n.source,
      segments: segs.map((s) => ({ id: s.id, text: s.t, cues: s.c })) }, null, 2) + '\n';
    files[`${lang}.txt`] = `${n.title}\n${n.source}\n\n` + segs.map((s) => `${s.id}  ${s.t}`).join('\n\n') + '\n';
  }
  for (const tr of n.tracks) files[`${tr.id}.vtt`] = vtt(n, tr);
  return files;
}

function findDirs(base) {
  const res = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (!e.isDirectory()) continue;
      const p = path.join(d, e.name);
      if (fs.existsSync(path.join(p, 'narration.js'))) res.push(p);
      walk(p);
    }
  };
  walk(base);
  return res;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), check = args.includes('--check');
  const dirs = args.filter((a) => !a.startsWith('--')).map((a) => path.resolve(a));
  let stale = 0;
  for (const dir of dirs.length ? dirs : ['presentations', 'articles'].flatMap((d) => findDirs(path.join(ROOT, d)))) {
    const sub = path.join(dir, 'subtitles');
    for (const [name, text] of Object.entries(outputs(dir))) {
      const f = path.join(sub, name), rel = path.relative(ROOT, f);
      const old = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
      if (old === text) continue;
      if (check) { console.log('устарел: ' + rel); stale++; continue; }
      fs.mkdirSync(sub, { recursive: true });
      fs.writeFileSync(f, text);
      console.log('записан: ' + rel);
    }
  }
  if (check && stale) process.exit(1);
}

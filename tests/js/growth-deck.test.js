// Презентация «Рост функции» (presentations/growth): слайд на каждый фрагмент озвучки статей, фразы-подсказки есть в тексте,
// время предложений укладывается в запись, рисунки считаются в любой момент, кнопки ведут куда нужно.
// node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const DIR = path.join(ROOT, 'presentations', 'growth');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
for (const f of ['core.js', 'course.js', 'presentations.js']) require(path.join(ROOT, 'assets', 'js', f));
require(path.join(ROOT, 'articles', 'growth', 'core.js'));
const evalWin = (rel, w = {}) => { new Function('window', read(rel))(w); return w; };
const TIMES = evalWin('presentations/growth/times.js').PRES_TIMES;
for (const f of ['draw.js', 'scenes.js']) require(path.join(DIR, f));
const { PD, PRES_DECK: DECK, MC } = globalThis;
const NAR = DECK.map((p) => evalWin('articles/' + p.id + '/narration.js').PRES_NARRATION);
const each = (fn) => DECK.forEach((p, i) => p.scenes.forEach((s, j) => fn(s, NAR[i].texts.ru[j], NAR[i].tracks[0].d[j], p.id + ' ' + (j + 1), p, j)));

test('слайд на каждый фрагмент; каждая фраза стоит в тексте один раз и по порядку', () => {
  DECK.forEach((p, i) => assert.equal(p.scenes.length, NAR[i].texts.ru.length, p.id));
  each((s, seg, d, id) => {
    let last = -1;
    for (const ph of s.c) {
      const a = seg.t.indexOf(ph);
      assert.ok(a >= 0, id + ': нет фразы «' + ph + '»');
      assert.equal(seg.t.indexOf(ph, a + 1), -1, id + ': фраза «' + ph + '» не одна');
      assert.ok(a > last, id + ': «' + ph + '» раньше предыдущей');
      last = a;
    }
  });
});

test('надписи: в пределах слайда, появляются и исчезают на существующих фразах, HTML закрыт', () => {
  each((s, seg, d, id) => {
    for (const h of s.h) {
      assert.ok(h.k >= 0 && h.k <= s.c.length, id + ': фраза ' + h.k);
      if (h.out) assert.ok(h.out > h.k && h.out <= s.c.length, id + ': исчезает на ' + h.out);
      assert.ok(h.x >= 0 && h.x + h.w <= 1280 && h.y >= 0 && h.y < 700, id + ': «' + h.html + '» за краем');
      for (const t of ['b', 'span', 'a']) assert.equal((h.html.match(new RegExp('<' + t + '[ >]', 'g')) || []).length, (h.html.match(new RegExp('</' + t + '>', 'g')) || []).length, id + ': <' + t + '> в «' + h.html + '»');
      assert.equal((h.html.match(/\$/g) || []).length % 2, 0, id + ': $ в «' + h.html + '»');
    }
  });
});

test('время предложений: столько же, сколько предложений, по возрастанию и внутри записи', () => {
  each((s, seg, d, id, p, j) => {
    const T = TIMES[p.id][j];
    assert.equal(T.length, (seg.t.match(/[^.!?]+[.!?]+\s*/g) || [seg.t]).length, id + ': пересоберите times.js — node tools/presentation_times.mjs');
    T.forEach((t, k) => assert.ok(t >= 0 && t < d && (!k || t > T[k - 1]), id + ': время ' + t));
  });
});

test('рисунок любого слайда считается в любой момент без ошибок и нечисловых координат', () => {
  let bad = null;
  const num = new Set(['moveTo', 'lineTo', 'arc', 'rect', 'roundRect', 'fillText']);
  const g = new Proxy({ globalAlpha: 1 }, {
    get: (o, k) => (k in o ? o[k] : k === 'measureText' ? () => ({ width: 100 }) : (...a) => { if (num.has(k) && a.some((v) => typeof v === 'number' && !Number.isFinite(v))) bad = k + '(' + a + ')'; }),
    set: (o, k, v) => { o[k] = v; return true; },
  });
  PD.use(g);
  each((s, seg, d, id) => {
    const cue = [0, ...s.c.map((ph) => (seg.t.indexOf(ph) / seg.t.length) * d)];
    for (let i = 0; i <= 14; i++) {
      const t = (d * i) / 14;
      const q = (k, dur) => PD.ease((t - cue[k]) / (dur || 0.7));
      q.s = (k) => { assert.ok(k < cue.length, id + ': фразы ' + k + ' нет'); return t - cue[k]; };
      q.gap = (a, b) => Math.max(0.5, cue[b] - cue[a]);
      s.d(q);
      assert.equal(bad, null, id + ', t = ' + t);
      assert.ok(Math.abs(g.globalAlpha - 1) < 1e-9, id + ': прозрачность не восстановлена');
    }
  });
});

test('страница и кнопки: скрипты и ссылки на месте, реестр совпадает с презентацией', () => {
  const html = read('presentations/growth/index.html');
  for (const [, src] of html.matchAll(/(?:src|href)="((?!https?:)[^"#]+)"/g)) assert.ok(fs.existsSync(path.join(DIR, src)), 'нет ' + src);
  each((s, seg, d, id) => { for (const h of s.h) for (const [, a] of h.html.matchAll(/href="([^"#]+)/g)) assert.ok(fs.existsSync(path.join(DIR, a)), id + ': нет ' + a); });
  const p = MC.presentations.decks.find((x) => x.id === 'growth');
  assert.ok(fs.existsSync(path.join(ROOT, p.href)));
  assert.deepEqual(p.articles, DECK.map((x) => x.id));
  assert.equal(p.scenes, DECK.reduce((n, x) => n + x.scenes.length, 0));
  assert.ok(html.includes(p.scenes + ' анимированных слайда'));
  assert.equal(p.minutes, Math.round(NAR.flatMap((n) => n.tracks[0].d).reduce((a, b) => a + b) / 60));
  assert.equal(p.voice, NAR[0].tracks[0].voice);
  assert.ok(read('trainers/' + p.app.id + '/index.html').includes('<section id="lecture">'));
  assert.ok(read('trainers/' + p.app.id + '/index.html').includes('class="gp-parts"'));
});

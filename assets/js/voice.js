/* =====================================================================================
 * MC.voice — озвученная лекция на странице статьи: плеер, текст по фрагментам, прокрутка за голосом.
 *
 * Источник — narration.js рядом со страницей (window.PRES_NARRATION, тот же формат, что у презентаций):
 *   texts[язык] — фрагменты {id, t, s, h, c}: t — текст (он же субтитры), s — id раздела страницы, h — название фрагмента,
 *     c — [[фраза из t, {рисунок: состояние}], …]: когда голос доходит до фразы, рисунок переходит в это состояние;
 *   tracks — дорожки {id, lang, voice, voiceId, dir, d}: файлы dir/<id фрагмента>.mp3 и их длительности (с).
 * Страница подключает в data-scripts: …/voice.js,narration.js; папка дорожек — рядом с narration.js. Дорожки на языке страницы нет — плеера нет, страница работает как обычно.
 *
 * Плеер: блок «Слушать лекцию» над первым разделом, кнопка у заголовка каждого раздела и панель внизу (пуск, фрагмент назад и
 * вперёд, строка субтитров, время, скорость, «Следить за текстом»). Место и скорость помнит браузер (mc:voice:<id>).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const doc = root.document;
  const STR = {
    ru: { listen: 'Слушать лекцию', go: 'Продолжить', min: (m) => m + ' мин', voice: 'Голос', about: 'Голос ведёт по разделам, страница прокручивается за ним, а рисунки сами показывают то, о чём идёт речь.', plan: 'План лекции', play: 'Пуск', pause: 'Пауза', prev: 'Предыдущий фрагмент', next: 'Следующий фрагмент', close: 'Закрыть плеер', speed: 'Скорость', follow: 'Следить за текстом', here: 'Слушать этот раздел', bar: 'Озвучка лекции', err: 'Не удалось загрузить звук. Проверьте соединение и нажмите «Пуск» ещё раз.', seek: 'Место в лекции' },
    en: { listen: 'Listen to the lecture', go: 'Continue', min: (m) => m + ' min', voice: 'Voice', about: 'The voice leads you through the sections, the page scrolls along, and the figures show what is being discussed.', plan: 'Lecture plan', play: 'Play', pause: 'Pause', prev: 'Previous fragment', next: 'Next fragment', close: 'Close the player', speed: 'Speed', follow: 'Follow the text', here: 'Listen to this section', bar: 'Lecture narration', err: 'The sound could not be loaded. Check the connection and press “Play” again.', seek: 'Position in the lecture' },
    uz: { listen: 'Ma’ruzani tinglash', go: 'Davom ettirish', min: (m) => m + ' daqiqa', voice: 'Ovoz', about: 'Ovoz bo‘limlar bo‘ylab yetaklaydi, sahifa unga ergashadi, rasmlar esa gap nima haqida ketayotganini o‘zi ko‘rsatadi.', plan: 'Ma’ruza rejasi', play: 'Boshlash', pause: 'Pauza', prev: 'Oldingi parcha', next: 'Keyingi parcha', close: 'Pleyerni yopish', speed: 'Tezlik', follow: 'Matnga ergashish', here: 'Bu bo‘limni tinglash', bar: 'Ma’ruza ovozi', err: 'Ovozni yuklab bo‘lmadi. Ulanishni tekshirib, «Boshlash»ni yana bosing.', seek: 'Ma’ruzadagi joy' },
  };
  const RATES = [0.8, 1, 1.25, 1.5, 1.75];

  /** Предложения фрагмента: {x — текст, a — доля от начала}. Так же делит tools/presentation_subs.mjs. */
  function sentences(t) {
    let o = 0;
    return (t.match(/[^.!?]+[.!?]+\s*/g) || [t]).map((x) => { const r = { x: x.trim(), a: o / t.length }; o += x.length; return r; });
  }
  /** Реплики фрагмента: [{a — доля от начала, set}] по порядку. */
  const cues = (seg) => (seg.c || []).map(([ph, set]) => ({ a: Math.max(0, seg.t.indexOf(ph)) / seg.t.length, set })).sort((p, q) => p.a - q.a);
  const mmss = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

  function mount(N, base) {
    const T = STR[MC.lang] || STR.ru;
    const H = MC.h;
    const track = N.tracks.find((x) => x.lang === MC.lang && x.d && x.d.length);
    const main = doc.querySelector('main.lesson');
    if (!track || !main) return null;
    const segs = N.texts[track.lang];
    const start = [];
    let total = 0;
    track.d.forEach((d) => { start.push(total); total += d; });
    const key = 'voice:' + N.id;
    const pref = Object.assign({ i: 0, t: 0, rate: 1, follow: true }, MC.storage.get(key, {}) || {});
    if (!(pref.i >= 0 && pref.i < segs.length)) { pref.i = 0; pref.t = 0; }
    if (!RATES.includes(pref.rate)) pref.rate = 1;
    const save = () => MC.storage.set(key, pref);
    const icon = MC.ui.icon;
    const src = (i) => base + track.dir + '/' + segs[i].id + '.mp3';

    const audio = new root.Audio();
    audio.preload = 'none';
    let cur = -1;
    let ss = [];
    let cs = [];
    let nCue = 0;
    let want = 0;
    let last = null;

    /* ---- блок над первым разделом ---- */
    const bigLabel = H('span', null, pref.i || pref.t > 3 ? T.go : T.listen);
    const big = H('button', { type: 'button', class: 'b1 vx-big' }, icon('play'), bigLabel);
    big.addEventListener('click', () => toggle());
    const plan = H('ol', { class: 'vx-plan' }, segs.map((s, i) => {
      const b = H('button', { type: 'button', 'data-i': String(i) }, H('span', null, s.h), H('i', null, mmss(start[i])));
      b.addEventListener('click', () => play(i, 0));
      return H('li', null, b);
    }));
    const card = H('section', { class: 'vx-card', 'aria-label': T.bar }, H('div', { class: 'vx-row' }, big, H('p', null, H('b', null, T.min(Math.round(total / 60)) + ' · ' + track.voice), H('span', null, T.about))), MC.presentations ? MC.presentations.deckRow(N.id) : null, H('details', { class: 'vx-det' }, H('summary', null, T.plan), plan));
    main.prepend(card);

    /* ---- кнопки у разделов ---- */
    const first = {};
    segs.forEach((s, i) => { if (first[s.s] === undefined) first[s.s] = i; });
    for (const id of Object.keys(first)) {
      const h = doc.querySelector('#' + id + ' > h2');
      if (!h) continue;
      const b = H('button', { type: 'button', class: 'vx-h', title: T.here, 'aria-label': T.here }, icon('play'));
      b.addEventListener('click', () => (cur >= 0 && segs[cur].s === id && !audio.paused ? audio.pause() : play(first[id], 0)));
      h.appendChild(b);
    }

    /* ---- панель внизу ---- */
    const ib = (ic, label, fn, cls) => { const b = H('button', { type: 'button', class: 'vx-ib' + (cls ? ' ' + cls : ''), title: label, 'aria-label': label }, icon(ic)); b.addEventListener('click', fn); return b; };
    const pp = ib('play', T.play, () => toggle(), 'main');
    const sub = H('p', { class: 'vx-sub' });
    const name = H('span', { class: 'vx-name' });
    const time = H('span', { class: 'vx-time' });
    const seek = H('input', { type: 'range', min: 0, max: Math.round(total), step: 1, value: 0, 'aria-label': T.seek, class: 'vx-seek' });
    seek.addEventListener('input', () => { const v = Number(seek.value); let i = segs.length - 1; while (i > 0 && start[i] > v) i--; play(i, v - start[i]); });
    const rate = H('button', { type: 'button', class: 'vx-rate', title: T.speed });
    const showRate = () => { rate.textContent = MC.util.fmt(pref.rate, 2) + '×'; rate.setAttribute('aria-label', T.speed + ': ' + rate.textContent); audio.playbackRate = pref.rate; };
    rate.addEventListener('click', () => { pref.rate = RATES[(RATES.indexOf(pref.rate) + 1) % RATES.length]; showRate(); save(); });
    const fol = ib('pin', T.follow, () => { pref.follow = !pref.follow; showFol(); save(); if (pref.follow) scroll(true); });
    const showFol = () => fol.setAttribute('aria-pressed', String(pref.follow));
    const bar = H('div', { class: 'vx-bar', role: 'region', 'aria-label': T.bar, hidden: true },
      seek, H('div', { class: 'vx-in' }, H('div', { class: 'vx-btns' }, ib('prev', T.prev, () => play(audio.currentTime > 4 || cur < 1 ? Math.max(0, cur) : cur - 1, 0)), pp, ib('next', T.next, () => { if (cur < segs.length - 1) play(cur + 1, 0); })), H('div', { class: 'vx-txt' }, H('div', { class: 'vx-meta' }, name, time), sub), H('div', { class: 'vx-btns' }, rate, fol, ib('close', T.close, () => close()))));
    doc.body.appendChild(bar);
    showRate();
    showFol();

    function mark() {
      doc.querySelectorAll('.vx-on').forEach((e) => e.classList.remove('vx-on'));
      const el = cur >= 0 && doc.getElementById(segs[cur].s);
      if (el) el.classList.add('vx-on');
      plan.querySelectorAll('button').forEach((b) => b.setAttribute('aria-current', String(Number(b.dataset.i) === cur)));
    }
    const calm = () => root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    /** Прокрутить к месту фрагмента: к рисунку последней реплики или к заголовку раздела. */
    function scroll(force, el) {
      if (!pref.follow && !force) return;
      const to = el || doc.querySelector('#' + segs[cur].s + ' > h2');
      if (!to) return;
      const r = to.getBoundingClientRect();
      const top = 84;
      const free = root.innerHeight - top - bar.offsetHeight;
      if (el && r.top >= top - 8 && r.bottom <= top + free) return;
      const y = root.scrollY + r.top - (el && r.height < free ? top + (free - r.height) / 2 : top);
      root.scrollTo({ top: Math.max(0, y), behavior: calm() ? 'auto' : 'smooth' });
    }
    function cue(set) {
      const figs = MC.growth && MC.growth.fig;
      if (!figs) return;
      for (const k of Object.keys(set)) if (figs[k]) { figs[k].set(set[k]); scroll(false, figs[k].el); }
    }
    function load(i, at) {
      if (i !== cur) {
        cur = i;
        ss = sentences(segs[i].t);
        cs = cues(segs[i]);
        audio.src = src(i);
        audio.playbackRate = pref.rate;
        name.textContent = i + 1 + '. ' + segs[i].h;
        mark();
        if (i + 1 < segs.length) { const p = new root.Audio(); p.preload = 'auto'; p.src = src(i + 1); last = p; }
        if (!(cs.length && cs[0].a < 0.02)) scroll();
      }
      nCue = cs.findIndex((c) => c.a * track.d[i] >= at - 0.05);
      if (nCue < 0) nCue = cs.length;
      want = at;
      if (audio.readyState > 0) { audio.currentTime = at; want = 0; }
      show(at);
    }
    function play(i, at) {
      load(i, at || 0);
      bar.hidden = false;
      doc.documentElement.classList.add('vx-open');
      const p = audio.play();
      if (p && p.catch) p.catch((e) => { if (e && e.name !== 'AbortError') sub.textContent = T.err; });
    }
    function toggle() {
      if (cur < 0) return play(pref.i, pref.t);
      if (audio.paused) { bar.hidden = false; doc.documentElement.classList.add('vx-open'); play(cur, audio.ended ? 0 : audio.currentTime); } else audio.pause();
    }
    function close() { audio.pause(); bar.hidden = true; doc.documentElement.classList.remove('vx-open'); doc.querySelectorAll('.vx-on').forEach((e) => e.classList.remove('vx-on')); }
    function show(at) {
      const f = at / track.d[cur];
      let k = 0;
      while (k + 1 < ss.length && ss[k + 1].a <= f) k++;
      if (sub.textContent !== ss[k].x) sub.textContent = ss[k].x;
      const g = start[cur] + at;
      if (doc.activeElement !== seek || audio.paused === false) seek.value = String(Math.round(g));
      time.textContent = mmss(g) + ' / ' + mmss(total);
    }
    audio.addEventListener('loadedmetadata', () => { audio.playbackRate = pref.rate; if (want) { audio.currentTime = want; want = 0; } });
    audio.addEventListener('timeupdate', () => {
      if (cur < 0 || want) return;
      const at = audio.currentTime;
      while (nCue < cs.length && cs[nCue].a * track.d[cur] <= at) cue(cs[nCue++].set);
      show(at);
      pref.i = cur; pref.t = at;
    });
    const state = () => {
      const on = !audio.paused && !audio.ended;
      pp.replaceChildren(icon(on ? 'pause' : 'play'));
      pp.title = on ? T.pause : T.play;
      pp.setAttribute('aria-label', pp.title);
      big.replaceChildren(icon(on ? 'pause' : 'play'), H('span', null, on ? T.pause : cur >= 0 || pref.t > 3 || pref.i ? T.go : T.listen));
      doc.querySelectorAll('.vx-h').forEach((b) => { const mine = on && b.closest('section').id === segs[cur].s; b.replaceChildren(icon(mine ? 'pause' : 'play')); });
      save();
    };
    ['play', 'pause'].forEach((e) => audio.addEventListener(e, state));
    audio.addEventListener('ended', () => {
      while (nCue < cs.length) cue(cs[nCue++].set);
      if (cur + 1 < segs.length) return play(cur + 1, 0);
      pref.i = 0; pref.t = 0;
      state();
    });
    audio.addEventListener('error', () => { if (cur >= 0) { sub.textContent = T.err; state(); } });
    root.addEventListener('pagehide', save);
    if (root.navigator.mediaSession && root.MediaMetadata) {
      const ms = root.navigator.mediaSession;
      audio.addEventListener('play', () => { ms.metadata = new root.MediaMetadata({ title: segs[cur].h, artist: MC.course.title, album: N.title }); });
      ms.setActionHandler('previoustrack', () => cur > 0 && play(cur - 1, 0));
      ms.setActionHandler('nexttrack', () => cur >= 0 && cur + 1 < segs.length && play(cur + 1, 0));
    }
    return { play, toggle, close, audio, segs, get cur() { return cur; }, get next() { return last; }, cue };
  }

  /** Папка narration.js: относительно неё лежат папки дорожек. */
  const base = () => { const s = doc.querySelector('script[src*="narration.js"]'); return s ? s.getAttribute('src').replace(/narration\.js.*$/, '') : ''; };

  MC.voice = { mount, sentences, cues, STR };
  if (doc && MC.bus) MC.bus.on('pageready', () => {
    const N = root.PRES_NARRATION;
    if (N && !MC.voice.player) MC.voice.player = mount(N, base());
  });
})(typeof window !== 'undefined' ? window : globalThis);

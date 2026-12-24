/* Плеер презентации «Рост функции»: 34 слайда из scenes.js под озвучку статей (articles/<часть>/narration.js и audio/).
 * Отдельного текста и звука у презентации нет: правка фрагмента статьи меняет и её. Время предложений — times.js.
 * Адреса: ?part=1…3 — начать с этой части, #s<номер> — со слайда; ?embed=1 — открыта в окне на странице урока. */
(function (root) {
  'use strict';
  const doc = root.document, PD = root.PD, $ = (s) => doc.querySelector(s);
  const LEAD = 0.25, TAIL = 0.6; // фраза открывает рисунок чуть раньше голоса; пауза между фрагментами
  const H = (tag, a, ...kids) => { const e = doc.createElement(tag); for (const k in a || {}) if (k === 'on') for (const n in a.on) e.addEventListener(n, a.on[n]); else if (a[k] != null && a[k] !== false) e.setAttribute(k, a[k] === true ? '' : a[k]); for (const c of kids.flat()) if (c != null) e.append(c); return e; };
  const mmss = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');

  /* ---------------------------------------------------------------- слайды и время */
  const SL = [];
  root.PRES_DECK.forEach((part, p) => {
    const N = root.PRES_PARTS[p], tr = N.tracks.find((t) => t.lang === 'ru'), times = root.PRES_TIMES[part.id];
    part.start = SL.length;
    part.scenes.forEach((sc, i) => {
      const s = N.texts.ru[i], d = tr.d[i];
      let o = 0;
      const ss = (s.t.match(/[^.!?]+[.!?]+\s*/g) || [s.t]).map((x) => { const r = { x: x.trim(), a: o, b: o + x.length }; o += x.length; return r; });
      const T = times[i] && times[i].length === ss.length && times[i][ss.length - 1] < d ? times[i] : ss.map((q) => (q.a / s.t.length) * d);
      const at = (ch) => { let k = 0; while (k < ss.length - 1 && ch >= ss[k].b) k++; return T[k] + ((ch - ss[k].a) / (ss[k].b - ss[k].a)) * ((k + 1 < T.length ? T[k + 1] : d) - T[k]); };
      SL.push({ part, p, i, sc, d, src: '../../articles/' + part.id + '/' + tr.dir + '/' + s.id + '.mp3', ss, T, cue: [0, ...sc.c.map((ph) => Math.max(0.05, at(s.t.indexOf(ph)) - LEAD))], voice: tr.voice });
    });
  });
  const start = []; let total = 0;
  for (const s of SL) { start.push(total); total += s.d; }

  const math = (html) => html.replace(/\$([^$]+)\$/g, (m, t) => (root.katex ? root.katex.renderToString(t, { throwOnError: false }) : t));

  /** Слайд n: элемент и paint(t) — нарисовать момент t. res — точек холста на единицу слайда. */
  function build(n, res) {
    const s = SL[n], sc = s.sc, cv = H('canvas', { width: Math.round(1280 * res), height: Math.round(720 * res), 'aria-hidden': 'true' }), g = cv.getContext('2d');
    const its = sc.h.map((h) => { const e = H('div', { class: 'it' + (h.cls ? ' ' + h.cls : ''), style: 'left:' + h.x + 'px;top:' + h.y + 'px;width:' + h.w + 'px' }); e.innerHTML = math(h.html); return e; });
    const el = H('div', { class: 'slide' + (sc.hero ? ' hero' : '') }, cv, H('p', { class: 'tag' }, 'Часть ' + (s.p + 1) + ' · ' + s.part.name), H('h2', { class: 'ttl' }, sc.t), its);
    let r = res;
    return { el, n,
      size(k) { if (Math.abs(k - r) < 0.01) return; r = k; cv.width = Math.round(1280 * k); cv.height = Math.round(720 * k); },
      paint(t) {
        const q = (k, dur) => PD.ease((t - s.cue[k]) / (dur || 0.7));
        q.s = (k) => t - s.cue[k];
        q.gap = (a, b) => Math.max(0.5, s.cue[b] - s.cue[a]);
        g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, 1280, 720); g.globalAlpha = 1; PD.use(g); sc.d(q);
        sc.h.forEach((h, i) => { const a = q(h.k, 0.6) * (h.out ? 1 - q(h.out, 0.3) : 1), e = its[i]; e.style.opacity = a; e.style.visibility = a < 0.01 ? 'hidden' : 'visible'; e.style.transform = a < 1 ? 'translateY(' + (1 - q(h.k, 0.6)) * 10 + 'px)' : ''; });
      } };
  }

  /* ---------------------------------------------------------------- плеер */
  const embed = doc.documentElement.classList.contains('embed');
  const IC = { play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', pause: '<path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" fill="currentColor"/>', prev: '<path d="M18 5v14L8 12zM6 5h2v14H6z" fill="currentColor"/>', next: '<path d="M6 5v14l10-7zM16 5h2v14h-2z" fill="currentColor"/>', full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2"/>', close: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2"/>' };
  const ico = (b, n) => { b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[n] + '</svg>'; };
  const stage = $('#stage'), view = $('#view'), cc = $('#cc'), prog = $('#prog'), err = $('#err'), bPlay = $('#bPlay'), sel = $('#bSlide');
  for (const [id, n] of [['bPrev', 'prev'], ['bNext', 'next'], ['bFs', 'full'], ['bClose', 'close']]) ico($('#' + id), n);
  const RATES = [1, 1.25, 1.5, 1.75, 0.8];
  const KEY = 'mc:pres:growth';
  let pref = { rate: 1, cc: true }; try { pref = Object.assign(pref, JSON.parse(root.localStorage.getItem(KEY) || '{}')); } catch (e) { /* хранилище закрыто */ }
  if (!RATES.includes(pref.rate)) pref.rate = 1;
  const save = () => { try { root.localStorage.setItem(KEY, JSON.stringify(pref)); } catch (e) { /* хранилище закрыто */ } };
  const audio = new root.Audio(); audio.preload = 'auto';
  let next = null, cur = -1, t = 0, playing = false, silent = false, tail = 0, raf = 0, last = 0, view1 = null, opener = null, shown = '';

  prog.append(...SL.map((s, i) => H('span', { class: s.i === 0 && i ? 'p' : null, style: 'flex:' + s.d, title: s.sc.t }, H('i'))));
  const fills = [...prog.querySelectorAll('i')];
  root.PRES_DECK.forEach((part, p) => sel.append(H('optgroup', { label: 'Часть ' + (p + 1) + '. ' + part.name }, part.scenes.map((sc, i) => H('option', { value: part.start + i }, part.start + i + 1 + '. ' + sc.t)))));

  function fit() {
    if (!view1) return;
    const k = Math.min(view.clientWidth / 1280, view.clientHeight / 720);
    if (!(k > 0)) return;
    view1.el.style.transform = 'translate(' + (view.clientWidth - 1280 * k) / 2 + 'px,' + (view.clientHeight - 720 * k) / 2 + 'px) scale(' + k + ')';
    view1.size(Math.min(3, Math.max(0.5, k * (root.devicePixelRatio || 1))));
    paint();
  }
  function paint() {
    const s = SL[cur];
    view1.paint(t);
    let k = 0; while (k < s.ss.length - 1 && t >= s.T[k + 1] - 0.05) k++;
    if (shown !== cur + '.' + k) { cc.textContent = s.ss[k].x; shown = cur + '.' + k; }
    fills.forEach((e, i) => { e.style.transform = 'scaleX(' + (i < cur ? 1 : i > cur ? 0 : Math.min(1, t / s.d)) + ')'; });
    $('#clock').textContent = mmss(start[cur] + Math.min(t, s.d)) + ' / ' + mmss(total);
  }
  const showPlay = () => { ico(bPlay, playing ? 'pause' : 'play'); const l = playing ? 'Пауза' : 'Пуск'; bPlay.setAttribute('aria-label', l); bPlay.title = l; };
  function go(i, at, run) {
    i = Math.max(0, Math.min(SL.length - 1, i));
    if (i !== cur) {
      cur = i; silent = false; err.hidden = true;
      view1 = build(i, 1); view.replaceChildren(view1.el); // слайд один: рисунки не копятся в памяти
      audio.src = SL[i].src;
      sel.value = String(i); $('#where').textContent = 'Голос: ' + SL[i].voice;
      if (SL[i + 1]) { next = new root.Audio(); next.preload = 'auto'; next.src = SL[i + 1].src; }
    }
    t = Math.max(0, Math.min(at || 0, SL[i].d)); tail = 0; seekAudio();
    fit(); if (run) play(); else pause();
  }
  function seekAudio() { if (silent) return; const v = t; if (audio.readyState > 0) audio.currentTime = v; else audio.addEventListener('loadedmetadata', () => { if (Math.abs(audio.currentTime - t) > 0.4) audio.currentTime = t; }, { once: true }); }
  function play() {
    if (cur === SL.length - 1 && t >= SL[cur].d - 0.05) { go(0, 0, true); return; }
    playing = true; audio.playbackRate = pref.rate; last = root.performance.now();
    if (!silent && t < SL[cur].d - 0.05) audio.play().catch((e) => { if (e && e.name === 'NotAllowedError') { playing = false; showPlay(); } });
    showPlay();
  }
  function pause() { playing = false; audio.pause(); showPlay(); }
  audio.addEventListener('error', () => { if (cur < 0) return; silent = true; err.hidden = false; err.textContent = 'Звук не загрузился: слайды идут по субтитрам.'; last = root.performance.now(); });
  function tick(now) {
    raf = root.requestAnimationFrame(tick);
    const dt = Math.min(0.25, (now - last) / 1000); last = now;
    if (!playing) return;
    const s = SL[cur];
    if (tail || audio.ended || t >= s.d - 0.02) { t = s.d; tail += dt * pref.rate; if (tail > TAIL) { if (cur < SL.length - 1) { go(cur + 1, 0, true); return; } pause(); tail = 0; } } else if (silent) t += dt * pref.rate; else if (audio.readyState > 1 && !audio.seeking) t = audio.currentTime;
    paint();
  }
  function open(i, at) { opener = doc.activeElement; stage.hidden = false; doc.body.style.overflow = 'hidden'; $('.wrap').inert = true; cur = -1; go(i, at || 0, true); root.cancelAnimationFrame(raf); last = root.performance.now(); raf = root.requestAnimationFrame(tick); bPlay.focus({ preventScroll: true }); }
  function close() {
    pause(); root.cancelAnimationFrame(raf);
    if (doc.fullscreenElement) doc.exitFullscreen().catch(() => {});
    if (embed) { root.parent.postMessage({ type: 'mc-presentation-close' }, '*'); return; }
    stage.hidden = true; $('.wrap').inert = false; doc.body.style.overflow = ''; if (opener && opener.focus) opener.focus();
  }
  const toggle = () => (playing ? pause() : play());
  const step = (d) => { if (d < 0 && t > 3) go(cur, 0, playing); else go(cur + d, 0, playing); };
  bPlay.addEventListener('click', toggle);
  $('#bPrev').addEventListener('click', () => step(-1));
  $('#bNext').addEventListener('click', () => step(1));
  $('#bClose').addEventListener('click', close);
  sel.addEventListener('change', () => { go(+sel.value, 0, true); bPlay.focus({ preventScroll: true }); });
  view.addEventListener('click', (e) => { if (!e.target.closest('a')) toggle(); else pause(); });
  const seek = (e) => { const b = [...prog.children].map((x) => x.getBoundingClientRect()); let i = b.findIndex((r) => e.clientX <= r.right); if (i < 0) i = b.length - 1; go(i, Math.max(0, Math.min(1, (e.clientX - b[i].left) / b[i].width)) * (SL[i].d - 0.1), playing); };
  prog.addEventListener('pointerdown', (e) => { prog.setPointerCapture(e.pointerId); seek(e); });
  prog.addEventListener('pointermove', (e) => { if (prog.hasPointerCapture(e.pointerId)) seek(e); });
  const bRate = $('#bRate'), bCC = $('#bCC');
  const showPref = () => { bRate.textContent = String(pref.rate).replace('.', ',') + '×'; audio.playbackRate = pref.rate; cc.hidden = !pref.cc; bCC.setAttribute('aria-pressed', String(pref.cc)); };
  bRate.addEventListener('click', () => { pref.rate = RATES[(RATES.indexOf(pref.rate) + 1) % RATES.length]; showPref(); save(); });
  bCC.addEventListener('click', () => { pref.cc = !pref.cc; showPref(); save(); fit(); });
  const full = () => { if (doc.fullscreenElement) doc.exitFullscreen().catch(() => {}); else if (stage.requestFullscreen) stage.requestFullscreen().catch(() => {}); };
  if (!stage.requestFullscreen) $('#bFs').hidden = true;
  $('#bFs').addEventListener('click', full);
  doc.addEventListener('keydown', (e) => {
    if (stage.hidden || e.ctrlKey || e.metaKey || e.altKey || e.target === sel) return;
    const k = e.key;
    if (k === 'Escape') { if (!doc.fullscreenElement) close(); } else if (k === ' ' && e.target.tagName === 'BUTTON' && e.target !== bPlay) return;
    else if (k === ' ' || k === 'k' || k === 'л') toggle();
    else if (k === 'ArrowRight' || k === 'PageDown') step(1); else if (k === 'ArrowLeft' || k === 'PageUp') step(-1);
    else if (k === 'j' || k === 'о') go(cur, t - 5, playing); else if (k === 'l' || k === 'д') go(cur, t + 5, playing);
    else if (k === 'f' || k === 'а') full(); else if (k === 'c' || k === 'с') bCC.click(); else return;
    e.preventDefault();
  });
  new root.ResizeObserver(fit).observe(view);
  showPref(); showPlay();

  /* ---------------------------------------------------------------- страница: миниатюры */
  const ready = doc.fonts && doc.fonts.ready ? Promise.all(['700 40px Literata', 'italic 500 24px Literata', '500 22px "IBM Plex Sans"', '600 22px "IBM Plex Sans"', '500 20px "IBM Plex Mono"'].map((f) => doc.fonts.load(f, 'Яx').catch(() => 0))).then(() => 0) : Promise.resolve();
  if (!embed) {
    const seen = new root.IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; seen.unobserve(e.target); ready.then(() => { const n = +e.target.dataset.n, w = e.target.clientWidth, b = build(n, Math.min(1, (w / 1280) * (root.devicePixelRatio || 1) * 1.2)); b.el.style.transform = 'scale(' + w / 1280 + ')'; b.el.inert = true; e.target.append(b.el); b.paint(SL[n].d); new root.ResizeObserver(() => { b.el.style.transform = 'scale(' + e.target.clientWidth / 1280 + ')'; }).observe(e.target); }); }), { rootMargin: '300px' });
    root.PRES_DECK.forEach((part, p) => {
      $('#parts').append(H('section', { class: 'partsec', id: 'part-' + (p + 1) },
        H('div', { class: 'parthead' }, H('h2', null, 'Часть ' + (p + 1) + '. ' + part.name), H('a', { href: '../../articles/' + part.id + '/index.html' }, 'Статья с доказательствами и задачами')),
        H('ol', { class: 'thumbs' }, part.scenes.map((sc, i) => { const n = part.start + i, pic = H('span', { class: 'pic', 'data-n': n }); seen.observe(pic); return H('li', null, H('button', { type: 'button', 'aria-label': 'Смотреть со слайда ' + (n + 1) + ': ' + sc.t, on: { click: () => open(n) } }, pic, H('span', { class: 'cap' }, H('span', null, n + 1 + '. ' + sc.t), H('i', null, mmss(start[n]))))); }))));
    });
    $('#meta').textContent = SL.length + ' слайда · ' + Math.round(total / 60) + ' минут · голос ' + SL[0].voice;
    $('#openAll').addEventListener('click', () => open(0));
  }
  const part = Math.min(3, Math.max(1, +new root.URLSearchParams(root.location.search).get('part') || 1));
  const hash = /^#s(\d+)$/.exec(root.location.hash);
  if (embed || hash) ready.then(() => open(hash ? Math.min(SL.length, Math.max(1, +hash[1])) - 1 : root.PRES_DECK[part - 1].start));
  root.PRES = { SL, build, open, go, close, state: () => ({ cur, t, playing, silent }) };
})(window);

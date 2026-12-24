/* =====================================================================================
 * Тренажёр «Функции потерь»: общие детали разделов «Куда растёт loss» и «Тест Loss» (MC.lossKit).
 *
 *   tex(v, lang, d) — число для формулы (в ru и uz — «{,}»), par — оно же, отрицательное в скобках; txt — число для подписи;
 *   pick(lang, [ru, en, uz]) — строка языка; rng(seed) — Mulberry32. Работают в Node.
 *   ui(lang, store, def) — в браузере: настройки раздела (pref, save), кнопки, переключатели, ползунки, таблицы, вкладки,
 *   вывод с кнопкой наставника и перетаскивание точки кривой MC.lossCurve.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const LG = ['ru', 'en', 'uz'];
  const ix = (lang) => Math.max(0, LG.indexOf(lang));
  const pick = (lang, a) => (Array.isArray(a) ? a[ix(lang)] : a);
  /** Запись числа: до d знаков после запятой, у малых — три значащие цифры. */
  function raw(v, d) {
    if (!Number.isFinite(v)) return '∞';
    if (v !== 0 && Math.abs(v) < 0.5 * 10 ** -d) {
      if (Math.abs(v) < 1e-13) return '0';
      return Math.abs(v) >= 1e-6 ? String(+v.toFixed(2 - Math.floor(Math.log10(Math.abs(v))))) : v.toExponential(2);
    }
    if (Math.abs(v) >= 1e7) return v.toExponential(2);
    return String(+v.toFixed(d));
  }
  function tex(v, lang, d = 4) {
    const s = raw(v, d);
    if (s === '∞') return '\\infty';
    const [m, e] = s.split('e');
    const t = lang === 'en' ? m : m.replace('.', '{,}');
    return e ? t + '\\cdot 10^{' + Number(e) + '}' : t;
  }
  const par = (v, lang, d) => { const s = tex(v, lang, d); return s[0] === '-' ? '(' + s + ')' : s; };
  function txt(v, lang, d = 4) {
    const [m, e] = raw(v, d).split('e');
    const t = (lang === 'en' ? m : m.replace('.', ',')).replace('-', '−');
    return e ? t + '·10' + String(Number(e)).replace(/./g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c] || '⁻') : t;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const UI = { concl: ['Вывод', 'Conclusion', 'Xulosa'], ask: ['Обсудить с наставником', 'Discuss with the tutor', 'Ustoz bilan muhokama qilish'] };

  function ui(lang, store, def) {
    const H = MC.h;
    const pref = Object.assign({}, def, MC.storage.get(store, {}) || {});
    const save = () => MC.storage.set(store, pref);
    const rich = (s) => MC.fig.rich(s);
    const btn = (t, fn, icon) => MC.ui.button(t.includes('$') ? rich(t) : t, Object.assign({ small: true, onclick: fn }, icon ? { icon } : {}));
    function seg(label, opts, get, set) {
      const g = H('div', { class: 'tr-seg ct-seg', role: 'radiogroup', 'aria-label': label.replace(/\$/g, '') });
      const draw = () => g.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === String(get()))));
      g.append(...opts.map(([v, t]) => { const b = H('button', { type: 'button', role: 'radio', 'data-v': String(v) }, t.includes('$') ? rich(t) : t); b.addEventListener('click', () => { if (get() !== v) { set(v); draw(); } }); return b; }));
      draw();
      return { el: H('div', { class: 'ct-ctl' }, H('span', { class: 'ct-lbl' }, rich(label)), g), draw };
    }
    function slide(label, min, max, step, value, on, d = 3) {
      const s = MC.fig.slider({ label, min, max, step, value, fmt: (v) => txt(v, lang, d), oninput: on });
      s.el.classList.add('rl-sl');
      return s;
    }
    const cell = (c) => (c && c.nodeType ? c : typeof c === 'string' && c.includes('$') ? rich(c) : String(c));
    /** rows: массив строк; строка — массив ячеек или {cells, cls}. */
    const table = (th, rows) => H('div', { class: 'table-wrap' }, H('table', { class: 'data ls-tab' }, th ? H('thead', null, H('tr', null, th.map((t) => H('th', null, cell(t))))) : null, H('tbody', null, rows.map((r) => H('tr', { class: r.cls || null }, (r.cells || r).map((c) => H('td', null, cell(c))))))));
    const concl = (t) => H('div', { class: 'rl-con' }, H('span', { class: 'ct-lbl' }, pick(lang, UI.concl)), H('p', null, rich(t)), MC.assistant ? btn(pick(lang, UI.ask), () => MC.assistant.ask(pick(lang, UI.ask), t.replace(/\{,\}/g, ',')), 'chat') : null);
    function tabs(list, label, show) {
      const uid = MC.util.uid('lk');
      const ids = list.map((q) => q[0]);
      if (!ids.includes(pref.tab)) pref.tab = ids[0];
      const body = H('div', { class: 'rl-body', role: 'tabpanel', id: uid });
      const bar = H('div', { class: 'tr-seg rl-tabs', role: 'tablist', 'aria-label': label });
      const go = (k) => {
        pref.tab = k;
        save();
        bar.querySelectorAll('button').forEach((b) => { const on = b.dataset.k === k; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on) body.setAttribute('aria-labelledby', b.id); });
        body.replaceChildren();
        show(k, body);
      };
      bar.append(...list.map(([k, t]) => {
        const b = H('button', { type: 'button', role: 'tab', id: uid + k, 'aria-controls': uid, 'data-k': k }, t);
        b.addEventListener('click', () => go(k));
        b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = ids[(ids.indexOf(k) + d + ids.length) % ids.length]; go(n); bar.querySelector('[data-k="' + n + '"]').focus(); });
        return b;
      }));
      return { bar, body, go };
    }
    /** Место рисунка: draw(W) → svg; точку кривой тянут мышью или пальцем, set(x) — новое место. */
    function stage(draw, set) {
      const el = H('div', { class: 'ls-stage' });
      let svg = null;
      const paint = () => { const W = el.clientWidth || 560; svg = draw(Math.min(720, W), set ? grab : undefined); el.replaceChildren(svg); };
      function grab(x, _, ev) {
        set(x);
        if (el.setPointerCapture) el.setPointerCapture(ev.pointerId);
        const mv = (e) => set(svg.lsBack(e.clientX));
        const up = () => { ['pointermove', 'pointerup', 'pointercancel'].forEach((k) => el.removeEventListener(k, k === 'pointermove' ? mv : up)); };
        el.addEventListener('pointermove', mv);
        el.addEventListener('pointerup', up);
        el.addEventListener('pointercancel', up);
      }
      if (root.ResizeObserver) { let w = 0; new root.ResizeObserver(() => { const n = el.clientWidth; if (n && Math.abs(n - w) > 2) { w = n; paint(); } }).observe(el); }
      return { el, paint };
    }
    return { H, pref, save, rich, btn, seg, slide, table, concl, tabs, stage, tex: (v, d) => tex(v, lang, d), par: (v, d) => par(v, lang, d), txt: (v, d) => txt(v, lang, d), t: (a) => pick(lang, a) };
  }
  MC.lossKit = { LG, ix, pick, tex, par, txt, rng, ui };
})(typeof window !== 'undefined' ? window : globalThis);

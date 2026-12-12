/* =====================================================================================
 * MC.anim — общий проигрыватель пошаговых анимаций и полноэкранный режим рисунков.
 *
 *   const tl = MC.anim.timeline({
 *     host: el,                                   // рисунок: пуск, когда виден; клавиши; без host — без автопуска
 *     stages: [{key, label, dur, detail}],        // dur — секунды; detail — пояснение шага (строка с $…$ или функция)
 *     paint: (s) => …,                            // s = {key, index, u, e, t, p, done}: u — ход внутри шага, p — доля всего
 *   });
 *   fig.controls.append(tl.el);
 *
 * Управление: ⏮ шаг назад, ▶/⏸, ⏭ шаг вперёд, ↺ сначала; ползунок с границами шагов; время; скорость
 * 0,25×…2× (запоминается, mc:anim-speed); фишки шагов с полоской хода; панель «Шаг N из M» с пояснением.
 * На паузе «шаг вперёд/назад» показывает шаг целиком (режим «по шагам»), во время показа — перескакивает к его началу.
 * Клавиши (фокус внутри рисунка, не в поле): пробел или K — пуск/пауза, ← → или J L — шаг, «,» «.» — кадр,
 * Home/End — начало/конец, [ ] — скорость, F — во весь экран.
 *
 * MC.anim.fullscreen(target, {onchange}) — кнопка «Во весь экран»: Fullscreen API, а где его нет (iPhone) —
 * рисунок поверх страницы (класс fs-fake). У развёрнутого элемента — класс is-fs.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const H = MC.h;

  const STR = {
    ru: {
      play: 'Пуск', pause: 'Пауза', restart: 'Сначала', prev: 'Шаг назад', next: 'Шаг вперёд', progress: 'Ход анимации',
      speed: 'Скорость', sec: 'с', step: (n, m) => 'Шаг ' + n + ' из ' + m, end: 'Готово — всё на месте',
      fsOn: 'Во весь экран', fsOff: 'Выйти из полноэкранного режима',
      keys: 'Клавиши: пробел — пуск/пауза, ← → — шаг, «,» «.» — кадр, [ ] — скорость, F — во весь экран',
    },
    en: {
      play: 'Run', pause: 'Pause', restart: 'Restart', prev: 'Previous step', next: 'Next step', progress: 'Animation progress',
      speed: 'Speed', sec: 's', step: (n, m) => 'Step ' + n + ' of ' + m, end: 'Done — everything is in place',
      fsOn: 'Full screen', fsOff: 'Exit full screen',
      keys: 'Keys: space — run/pause, ← → — step, “,” “.” — frame, [ ] — speed, F — full screen',
    },
    uz: {
      play: 'Boshlash', pause: 'To‘xtatish', restart: 'Boshidan', prev: 'Oldingi qadam', next: 'Keyingi qadam', progress: 'Animatsiya borishi',
      speed: 'Tezlik', sec: 's', step: (n, m) => 'Qadam ' + n + ' / ' + m, end: 'Tayyor — hammasi joyida',
      fsOn: 'To‘liq ekran', fsOff: 'To‘liq ekrandan chiqish',
      keys: 'Tugmalar: probel — boshlash/to‘xtatish, ← → — qadam, «,» «.» — kadr, [ ] — tezlik, F — to‘liq ekran',
    },
  };
  const TXT = () => STR[MC.lang] || STR.ru;
  const SPEEDS = [0.25, 0.5, 0.75, 1, 1.5, 2];
  const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const fmt1 = (v) => (MC.util && MC.util.fixed ? MC.util.fixed(v, 1) : v.toFixed(1));
  const rich = (s) => (MC.fig && MC.fig.rich ? MC.fig.rich(s) : document.createTextNode(String(s).replace(/\$/g, '')));
  const icon = (n) => MC.ui.icon(n);

  /** Шаг в момент t: {key, index, u, start}. */
  function stageAt(stages, t) {
    let acc = 0;
    for (let i = 0; i < stages.length; i++) {
      const s = stages[i];
      if (t < acc + s.dur) return { key: s.key, index: i, u: s.dur > 0 ? (t - acc) / s.dur : 1, start: acc };
      acc += s.dur;
    }
    const i = stages.length - 1;
    return { key: stages[i].key, index: i, u: 1, start: acc - stages[i].dur };
  }
  const starts = (stages) => {
    const out = [];
    let acc = 0;
    for (const s of stages) {
      out.push(acc);
      acc += s.dur;
    }
    return out;
  };

  /* ------------------------------------ полный экран ------------------------------------ */
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;

  function fullscreen(target, o = {}) {
    const T = TXT();
    const req = target.requestFullscreen || target.webkitRequestFullscreen;
    const native = !!req && document.fullscreenEnabled !== false && document.webkitFullscreenEnabled !== false;
    let fake = false;
    let was = false;
    const button = H('button', { type: 'button', class: 'icon-btn fs-btn' + (o.cls ? ' ' + o.cls : ''), title: T.fsOn + ' (F)', 'aria-label': T.fsOn, 'aria-pressed': 'false' }, icon('expand'));
    button.addEventListener('click', () => toggle());
    const active = () => fake || fsEl() === target;
    function sync() {
      const on = active();
      if (on === was) return;
      was = on;
      target.classList.toggle('is-fs', on);
      button.replaceChildren(icon(on ? 'shrink' : 'expand'));
      button.title = (on ? T.fsOff : T.fsOn) + ' (F)';
      button.setAttribute('aria-label', on ? T.fsOff : T.fsOn);
      button.setAttribute('aria-pressed', String(on));
      if (o.onchange) o.onchange(on);
      if (MC.bus) MC.bus.emit('fullscreen', { target, on });
    }
    function onKey(e) {
      if (e.key === 'Escape' && fake) {
        e.preventDefault();
        exit();
      }
    }
    function fakeOn() {
      fake = true;
      target.classList.add('fs-fake');
      document.documentElement.classList.add('fs-lock');
      document.addEventListener('keydown', onKey);
      sync();
    }
    function enter() {
      if (active()) return;
      if (native) {
        try {
          const r = req.call(target);
          if (r && r.catch) r.catch(fakeOn);
        } catch (e) {
          fakeOn();
        }
      } else fakeOn();
    }
    function exit() {
      if (fake) {
        fake = false;
        target.classList.remove('fs-fake');
        document.documentElement.classList.remove('fs-lock');
        document.removeEventListener('keydown', onKey);
        sync();
      } else if (fsEl() === target) {
        const x = document.exitFullscreen || document.webkitExitFullscreen;
        if (x) x.call(document);
      }
    }
    function toggle() {
      if (active()) exit();
      else enter();
      button.focus({ preventScroll: true });
    }
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    target._fs = { toggle, enter, exit, active };
    return { button, toggle, enter, exit, active };
  }

  /* ------------------------------------ проигрыватель ------------------------------------ */
  function timeline(o) {
    const T = Object.assign({}, TXT(), o.text || {});
    const C = o.cls || {};
    const reduce = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let stages = o.stages || [];
    let total = 0;
    let st0 = [];
    let t = 0;
    let playing = false;
    let raf = 0;
    let last = 0;
    let seen = false;
    let curIdx = -1;
    let curDone = null;
    let speed = Number(MC.storage ? MC.storage.get('anim-speed', 1) : 1);
    if (!SPEEDS.includes(speed)) speed = 1;
    const live = o.isLive || (() => true);

    const ib = (name, label, cls, fn) => {
      const b = H('button', { type: 'button', class: 'icon-btn tl-btn' + (cls ? ' ' + cls : ''), title: label, 'aria-label': label }, icon(name));
      b.addEventListener('click', fn);
      return b;
    };
    const prevBtn = ib('prev', T.prev, 'tl-prev', () => step(-1));
    const playBtn = ib('play', T.play, 'tl-play' + (C.play ? ' ' + C.play : ''), () => (playing ? pause() : play()));
    const nextBtn = ib('next', T.next, 'tl-next', () => step(1));
    const restartBtn = ib('reset', T.restart, 'tl-restart' + (C.restart ? ' ' + C.restart : ''), () => {
      t = 0;
      play(true);
    });
    const scrub = H('input', { type: 'range', class: 'tl-scrub' + (C.scrub ? ' ' + C.scrub : ''), min: '0', max: '1000', step: '1', value: '0', 'aria-label': T.progress });
    const marks = H('div', { class: 'tl-marks', 'aria-hidden': 'true' });
    const track = H('div', { class: 'tl-track' }, marks, scrub);
    const time = H('span', { class: 'tl-time', 'aria-hidden': 'true' });
    const speedBtn = H('button', { type: 'button', class: 'tl-speed', title: T.speed + ' ([ ])', 'aria-label': T.speed });
    speedBtn.addEventListener('click', () => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]));
    const chipsBox = H('div', { class: 'tl-chips' + (C.chips ? ' ' + C.chips : '') });
    const dHead = H('div', { class: 'tl-detail-h' });
    const dText = H('p', { class: 'tl-detail-t' + (C.detail ? ' ' + C.detail : '') });
    const detail = H('div', { class: 'tl-detail', 'aria-live': 'polite' }, dHead, dText);
    const fs = o.fullscreen ? fullscreen(o.fullscreen, { onchange: o.onfullscreen }) : null;
    const row = H('div', { class: 'tl-row' }, H('div', { class: 'tl-btns' }, prevBtn, playBtn, nextBtn, restartBtn), track, time, speedBtn, fs ? fs.button : null);
    const el = H('div', { class: 'tl' + (C.el ? ' ' + C.el : ''), title: null }, row, chipsBox, detail);
    el.setAttribute('aria-roledescription', 'timeline');
    let chips = [];

    scrub.addEventListener('input', () => {
      pause();
      t = (Number(scrub.value) / 1000) * total;
      paint();
    });

    function setStages(list) {
      pause();
      stages = list.filter((s) => s.dur > 0);
      total = stages.reduce((s, x) => s + x.dur, 0) || 1;
      st0 = starts(stages);
      curIdx = -1;
      curDone = null;
      marks.replaceChildren(...st0.slice(1).map((a) => {
        const m = H('i');
        m.style.left = ((100 * a) / total).toFixed(3) + '%';
        return m;
      }));
      chips = stages.map((s, i) => {
        const b = H('button', { type: 'button', class: 'tl-chip' + (C.chip ? ' ' + C.chip : ''), 'data-k': s.key, 'aria-pressed': 'false' }, H('span', { class: 'n' }, String(i + 1)), rich(s.label), H('span', { class: 'bar', 'aria-hidden': 'true' }));
        b.addEventListener('click', () => {
          t = st0[i];
          play(true);
        });
        return b;
      });
      chipsBox.replaceChildren(...chips);
      chipsBox.hidden = stages.length < 2;
      if (!stages.length) detail.hidden = true;
      t = Math.min(t, total);
    }
    function detailOf(i) {
      const s = stages[i];
      let d = s.detail !== undefined ? s.detail : o.detail ? o.detail(s.key, i) : null;
      if (typeof d === 'function') d = d(s.key, i);
      return d;
    }
    function setDetail(i, done) {
      dHead.replaceChildren(H('span', { class: 'n' }, T.step(i + 1, stages.length)), H('span', { class: 'sep' }, '·'), rich(stages[i].label));
      const d = detailOf(i);
      dText.replaceChildren(d ? rich(d) : '');
      dText.hidden = !d;
      detail.classList.toggle('done', !!done);
      detail.hidden = !d && stages.length < 2;
    }
    function setSpeed(v) {
      speed = v;
      speedBtn.textContent = (MC.util && MC.util.fmt ? MC.util.fmt(v, 2) : String(v)) + '×';
      if (MC.storage) MC.storage.set('anim-speed', v);
    }
    function setBtn() {
      playBtn.replaceChildren(icon(playing ? 'pause' : 'play'));
      playBtn.title = (playing ? T.pause : T.play) + ' (K)';
      playBtn.setAttribute('aria-label', playing ? T.pause : T.play);
      el.classList.toggle('playing', playing);
      if (o.onplay) o.onplay(playing);
    }
    function paint(silent) {
      if (!stages.length) return;
      const s = stageAt(stages, t);
      const done = t >= total - 1e-9;
      scrub.value = String(Math.round((t / total) * 1000));
      scrub.setAttribute('aria-valuetext', T.step(s.index + 1, stages.length) + ': ' + String(stages[s.index].label).replace(/\$/g, ''));
      time.textContent = fmt1(t / 1) + ' / ' + fmt1(total) + ' ' + T.sec;
      chips.forEach((c, i) => {
        const on = !done && i === s.index;
        c.classList.toggle('on', on);
        c.classList.toggle('past', done || i < s.index);
        c.setAttribute('aria-pressed', String(on));
        c.style.setProperty('--p', done || i < s.index ? '1' : i === s.index ? s.u.toFixed(3) : '0');
      });
      if (s.index !== curIdx || done !== curDone) {
        curIdx = s.index;
        curDone = done;
        setDetail(s.index, done);
      }
      prevBtn.disabled = t <= 1e-9;
      nextBtn.disabled = done;
      if (silent !== true) o.paint({ key: s.key, index: s.index, u: s.u, e: ease(s.u), t, p: t / total, done });
    }
    function frame(ts) {
      if (!live()) {
        playing = false;
        setBtn();
        return;
      }
      const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0;
      last = ts;
      t = Math.min(total, t + dt * speed);
      paint();
      if (t >= total) {
        playing = false;
        setBtn();
        return;
      }
      if (playing) raf = root.requestAnimationFrame(frame);
    }
    function play(fromHere) {
      if (reduce) {
        // без движения: шаг показывается сразу целиком
        if (fromHere) {
          const s = stageAt(stages, t);
          t = Math.min(total, st0[s.index] + stages[s.index].dur - 1e-6);
          if (s.index === stages.length - 1) t = total;
          return paint();
        }
        return toEnd();
      }
      if (t >= total - 1e-9) t = 0;
      seen = true;
      if (playing) return paint();
      playing = true;
      last = 0;
      setBtn();
      raf = root.requestAnimationFrame(frame);
    }
    function pause() {
      if (!playing) return;
      playing = false;
      root.cancelAnimationFrame(raf);
      setBtn();
    }
    function toEnd() {
      pause();
      t = total;
      paint();
    }
    function seek(sec) {
      t = clamp(sec, 0, total);
      paint();
    }
    /** Шаг вперёд/назад. Во время показа — к началу шага; на паузе — шаг целиком. */
    function step(d) {
      if (!stages.length) return;
      const s = stageAt(stages, t);
      const done = t >= total - 1e-9;
      const endOf = (i) => (i >= stages.length - 1 ? total : st0[i] + stages[i].dur - 1e-6);
      if (playing) {
        let i = s.index + d;
        if (d < 0 && t - st0[s.index] > Math.min(0.8, stages[s.index].dur * 0.3)) i = s.index;
        if (i >= stages.length) return toEnd();
        t = st0[Math.max(0, i)];
        return paint();
      }
      if (d > 0) {
        if (done) return;
        // шаг показан не до конца — дорисовать его; иначе — следующий целиком
        const i = s.u < 0.999 ? s.index : s.index + 1;
        t = endOf(Math.min(i, stages.length - 1));
      } else {
        const curFull = done || s.u >= 0.999;
        const i = done ? stages.length - 2 : curFull ? s.index - 1 : s.index - 1;
        t = i < 0 ? 0 : endOf(i);
      }
      paint();
    }
    function frameStep(d) {
      pause();
      seek(t + d * Math.max(0.04, total / 400));
    }
    function playFrom(key) {
      const i = stages.findIndex((s) => s.key === key);
      t = i >= 0 ? st0[i] : 0;
      if (reduce) return toEnd();
      play(true);
    }

    // клавиши: только когда фокус внутри рисунка и не в поле ввода, не на 3D (там стрелки вращают)
    const keyHost = o.keyHost || o.host;
    if (keyHost) {
      keyHost.addEventListener('keydown', (e) => {
        if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
        if (el.hidden || el.closest('[hidden]') || !el.getClientRects().length) return;
        const tg = e.target;
        const tag = tg && tg.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (tg && tg.isContentEditable)) return;
        const on3d = tg && tg.closest && tg.closest('svg.pl3');
        const k = e.key;
        let ok = true;
        if ((k === ' ' && tag !== 'BUTTON') || k === 'k' || k === 'K' || k === 'л' || k === 'Л') playing ? pause() : play();
        else if ((k === 'ArrowRight' && !on3d) || k === 'l' || k === 'L') step(1);
        else if ((k === 'ArrowLeft' && !on3d) || k === 'j' || k === 'J') step(-1);
        else if (k === '.' || k === '>') frameStep(1);
        else if (k === ',' || k === '<') frameStep(-1);
        else if (k === 'Home' && !on3d) {
          pause();
          seek(0);
        } else if (k === 'End') toEnd();
        else if (k === ']') setSpeed(SPEEDS[Math.min(SPEEDS.length - 1, SPEEDS.indexOf(speed) + 1)]);
        else if (k === '[') setSpeed(SPEEDS[Math.max(0, SPEEDS.indexOf(speed) - 1)]);
        else if ((k === 'f' || k === 'F' || k === 'а' || k === 'А') && (fs || (o.fsTarget && o.fsTarget._fs) || keyHost._fs)) (fs || (o.fsTarget || keyHost)._fs).toggle();
        else ok = false;
        if (ok) e.preventDefault();
      });
    }

    setStages(stages);
    t = o.t0 !== undefined ? clamp(o.t0, 0, total) : total;
    setSpeed(speed);
    setBtn();
    paint(true); // кадр рисует сам рисунок, когда готов (как раньше)
    // первый показ: запуск, когда рисунок виден наполовину; ушёл с экрана — пауза
    if (root.IntersectionObserver && o.host && o.autoplay !== false && !reduce) {
      // высокий рисунок на телефоне целиком не помещается: хватает половины экрана
      const enough = (e) => e.isIntersecting && (e.intersectionRatio >= 0.45 || e.intersectionRect.height >= 0.5 * (root.innerHeight || 800));
      const io = new root.IntersectionObserver((es) => {
        for (const e of es) {
          if (enough(e) && !seen) {
            seen = true;
            t = 0;
            play();
          } else if (!e.isIntersecting) pause();
        }
      }, { threshold: [0, 0.15, 0.3, 0.45, 0.6] });
      io.observe(o.host);
    }
    return {
      el, play, pause, toEnd, playFrom, paint, seek, step, setStages, setSpeed, fs,
      seekP: (p) => seek(p * total),
      refresh() {
        curIdx = -1;
        paint();
      },
      playing: () => playing,
      done: () => t >= total - 1e-9,
      get total() {
        return total;
      },
      time: () => t,
    };
  }

  MC.anim = { timeline, fullscreen, ease, stageAt, SPEEDS, STR };
})(typeof window !== 'undefined' ? window : globalThis);

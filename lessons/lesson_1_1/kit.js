/* Общие мелочи рисунков уроков 1.1–1.3 (MC.lineKit): ширина рисунка, живая подсказка, точка, которую
 * тянут мышью, пальцем или стрелками (остаётся на месте при перерисовке), числовая прямая. */
(function (root) {
  'use strict';
  const MC = root.MC;
  if (!MC.widget || !MC.Plot) return;
  const U = MC.util;
  const S = MC.svg;

  const widthOf = (el) => U.clamp(Math.round(el.clientWidth || 720), 320, 720);
  function note(fig, text, cls) {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  }

  /**
   * Перетаскиваемая точка с клавиатурой: стрелки сдвигают на o.step (с Shift — в пять раз дальше).
   * o: {x, y, cls, label, step, onmove({x, y}), text() — что прочитает экранный диктор}.
   * Ручки лежат в своей группе: p.clear() их не трогает, поэтому фокус не теряется.
   */
  function grip(p, o) {
    if (!p._grips) {
      p._grips = S('g', { class: 'front grips' });
      p.svg.appendChild(p._grips);
    }
    const front = p.front;
    p.front = p._grips;
    const at = { x: o.x, y: o.y };
    const h = p.handle(o.x, o.y, (pt) => o.onmove(pt), o.cls || 'accent');
    p.front = front;
    h.el.setAttribute('aria-label', o.label || MC.T.drag);
    const say = () => {
      if (o.text) h.el.setAttribute('aria-valuetext', o.text());
    };
    h.el.addEventListener('keydown', (e) => {
      const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!d || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const s = (o.step || 0.1) * (e.shiftKey ? 5 : 1);
      // на прямой (o.line) вертикальные стрелки двигают так же, как горизонтальные
      o.onmove(o.line ? { x: at.x + (d[0] + d[1]) * s, y: at.y } : { x: at.x + d[0] * s, y: at.y + d[1] * s });
    });
    say();
    return {
      el: h.el,
      place(x, y) {
        at.x = x;
        at.y = y;
        h.place(x, y);
        say();
      },
    };
  }

  /** Горизонтальная числовая прямая на высоте y: ось, деления ticks (число или {x, text, anchor, dx}) и подписи под ними. */
  function line(p, y, ticks, o = {}) {
    const from = o.from !== undefined ? o.from : p.xd[0];
    const to = o.to !== undefined ? o.to : p.xd[1];
    const layer = o.layer || 'back';
    p.seg(from, y, to, y, 'axis', layer);
    for (const t of ticks) {
      const X = p.sx(t.x !== undefined ? t.x : t);
      const Y = p.sy(y);
      p.layer(layer).appendChild(S('line', { class: 'axis', x1: X, x2: X, y1: Y - 4, y2: Y + 4 }));
      const text = t.text !== undefined ? t.text : U.fmt(t, 2);
      if (text !== '') p.layer(layer).appendChild(S('text', { class: 'tick-label', x: X + (t.dx || 0), y: Y + (o.dy || 20), 'text-anchor': t.anchor || 'middle' }, text));
    }
  }

  /** Подложка под подпись, которую пересекают линии. */
  function halo(t) {
    t.setAttribute('style', 'paint-order:stroke;stroke:var(--bg);stroke-width:5px;stroke-linejoin:round');
    return t;
  }
  MC.lineKit = {widthOf, note, grip, line, halo };
})(typeof window !== 'undefined' ? window : globalThis);

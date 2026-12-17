/* Статья «Что по чему дифференцировать» (articles/what-by-what): сеть 2–2–1 из статьи как схема вычисления.
 *
 *   MC.whatByWhat — чистое ядро (работает и в Node, тест tests/js/article.test.js):
 *     NODES, forward(over, pin), ancestors(id), paths(B, T), local(T, B, g), deriv(T, B, g), kind(T, B), pairs(g), backward(g)
 *   Рисунок 1 «wbw-graph» — щелчок по величине делает её верхней (что) или нижней (по чему): подсвечиваются все
 *     величины, от которых верхняя зависит по стрелкам, пути между верхней и нижней, производная по путям с числами
 *     и проверка сдвигом Δ.
 *   Рисунок 2 «wbw-expand» — формула верхней величины разворачивается подстановками до заданных; ищем букву нижней.
 *   Рисунок 3 «wbw-backward» — обратный проход по шагам: накопленные производные из локальных.
 *
 * Производная T по B на схеме: B сдвигаем на Δ, всё, что от B не зависит, держим, всё, что зависит, пересчитываем.
 * Поэтому forward(over, pin) умеет «приколоть» значение промежуточной величины (pin): её потомки пересчитываются от неё. */
(function (root) {
  'use strict';
  const MC = root.MC;

  /* -------------------------------------- сеть 2–2–1 -------------------------------------- */
  const sig = (z) => 1 / (1 + Math.exp(-z));
  // kind: input — данные (x и правильный ответ y), param — параметры, mid — промежуточные, out — итог
  const NODES = [
    { id: 'w11', kind: 'param', tex: 'w_{11}', v: 0.1 },
    { id: 'w12', kind: 'param', tex: 'w_{12}', v: 0.3 },
    { id: 'b1', kind: 'param', tex: 'b_1', v: -0.2 },
    { id: 'x1', kind: 'input', tex: 'x_1', v: 1 },
    { id: 'x2', kind: 'input', tex: 'x_2', v: 2 },
    { id: 'w21', kind: 'param', tex: 'w_{21}', v: 0.4 },
    { id: 'w22', kind: 'param', tex: 'w_{22}', v: -0.1 },
    { id: 'b2', kind: 'param', tex: 'b_2', v: 0.4 },
    { id: 'v1', kind: 'param', tex: 'v_1', v: 0.7 },
    { id: 'v2', kind: 'param', tex: 'v_2', v: -0.4 },
    { id: 'b3', kind: 'param', tex: 'b_3', v: 0.2 },
    { id: 'y', kind: 'input', tex: 'y', v: 1 },
    {
      id: 'z1', kind: 'mid', tex: 'z_1', in: ['w11', 'x1', 'w12', 'x2', 'b1'], f: (g) => g.w11 * g.x1 + g.w12 * g.x2 + g.b1,
      d: { w11: (g) => g.x1, x1: (g) => g.w11, w12: (g) => g.x2, x2: (g) => g.w12, b1: () => 1 },
      dtex: { w11: 'x_1', x1: 'w_{11}', w12: 'x_2', x2: 'w_{12}', b1: '1' },
    },
    { id: 'a1', kind: 'mid', tex: 'a_1', in: ['z1'], f: (g) => sig(g.z1), d: { z1: (g) => g.a1 * (1 - g.a1) }, dtex: { z1: 'a_1(1 - a_1)' } },
    {
      id: 'z2', kind: 'mid', tex: 'z_2', in: ['w21', 'x1', 'w22', 'x2', 'b2'], f: (g) => g.w21 * g.x1 + g.w22 * g.x2 + g.b2,
      d: { w21: (g) => g.x1, x1: (g) => g.w21, w22: (g) => g.x2, x2: (g) => g.w22, b2: () => 1 },
      dtex: { w21: 'x_1', x1: 'w_{21}', w22: 'x_2', x2: 'w_{22}', b2: '1' },
    },
    { id: 'a2', kind: 'mid', tex: 'a_2', in: ['z2'], f: (g) => sig(g.z2), d: { z2: (g) => g.a2 * (1 - g.a2) }, dtex: { z2: 'a_2(1 - a_2)' } },
    {
      id: 'z3', kind: 'mid', tex: 'z_3', in: ['v1', 'a1', 'v2', 'a2', 'b3'], f: (g) => g.v1 * g.a1 + g.v2 * g.a2 + g.b3,
      d: { v1: (g) => g.a1, a1: (g) => g.v1, v2: (g) => g.a2, a2: (g) => g.v2, b3: () => 1 },
      dtex: { v1: 'a_1', a1: 'v_1', v2: 'a_2', a2: 'v_2', b3: '1' },
    },
    { id: 'a3', kind: 'mid', tex: 'a_3', in: ['z3'], f: (g) => sig(g.z3), d: { z3: (g) => g.a3 * (1 - g.a3) }, dtex: { z3: 'a_3(1 - a_3)' } },
    {
      id: 'L', kind: 'out', tex: 'L', in: ['a3', 'y'], f: (g) => 0.5 * (g.a3 - g.y) ** 2,
      d: { a3: (g) => g.a3 - g.y, y: (g) => g.y - g.a3 }, dtex: { a3: 'a_3 - y', y: '-(a_3 - y)' },
    },
  ];
  const BY = {};
  NODES.forEach((n, i) => (BY[n.id] = Object.assign(n, { i })));
  const IDS = NODES.map((n) => n.id);
  const leaf = (id) => !BY[id].in;
  const PARAMS = IDS.filter((id) => BY[id].kind === 'param');

  /** Прямой проход. over — новые значения заданных величин; pin — «приколотые» значения промежуточных. */
  function forward(over, pin) {
    const g = {};
    for (const n of NODES) {
      if (leaf(n.id)) g[n.id] = over && over[n.id] !== undefined ? over[n.id] : n.v;
      else g[n.id] = pin && pin[n.id] !== undefined ? pin[n.id] : n.f(g);
    }
    return g;
  }

  /** Все величины, от которых id зависит по стрелкам (есть путь в id). */
  const ancCache = {};
  function ancestors(id) {
    if (ancCache[id]) return ancCache[id];
    const out = new Set();
    for (const p of BY[id].in || []) {
      out.add(p);
      ancestors(p).forEach((q) => out.add(q));
    }
    return (ancCache[id] = out);
  }
  const dependsOn = (T, B) => ancestors(T).has(B);

  /** Все пути по стрелкам из B в T: массивы [B, …, T]. */
  function paths(B, T) {
    if (B === T) return [[T]];
    const out = [];
    for (const p of BY[T].in || []) if (p === B || dependsOn(p, B)) for (const q of paths(B, p)) out.push(q.concat(T));
    return out;
  }

  /** Локальная производная ребра B → T (T вычисляется прямо из B), иначе null. */
  const local = (T, B, g) => (BY[T].d && BY[T].d[B] ? BY[T].d[B](g) : null);

  /** Производная T по B на схеме: сумма по путям произведений локальных производных. */
  function deriv(T, B, g) {
    if (T === B) return 1;
    return paths(B, T).reduce((s, p) => s + p.slice(1).reduce((m, id, k) => m * local(id, p[k], g), 1), 0);
  }

  /** Вид пары: self, leafTop (сверху заданная величина), none (пути нет), local, localAcc, acc, chain. */
  function kind(T, B) {
    if (T === B) return 'self';
    if (leaf(T)) return 'leafTop';
    if (!dependsOn(T, B)) return 'none';
    const edge = BY[T].in.includes(B);
    if (T === 'L') return edge ? 'localAcc' : 'acc';
    return edge ? 'local' : 'chain';
  }

  /** Все пары «вычисляемая сверху — любая другая снизу» с ненулевой схемой: [{T, B, kind, value, paths}]. */
  function pairs(g) {
    const out = [];
    for (const T of IDS) {
      if (leaf(T)) continue;
      for (const B of IDS) if (B !== T && dependsOn(T, B)) out.push({ T, B, kind: kind(T, B), value: deriv(T, B, g), paths: paths(B, T).length });
    }
    return out;
  }

  /** Потребители величины (в кого из неё идут стрелки). */
  const consumers = (id) => NODES.filter((n) => n.in && n.in.includes(id)).map((n) => n.id);

  /** Шаги обратного прохода: [{nodes: [id…]}]; накопленные bar[id] = ∂L/∂id. */
  const STAGES = [['L'], ['a3', 'y'], ['z3'], ['v1', 'v2', 'b3', 'a1', 'a2'], ['z1', 'z2'], ['w11', 'w12', 'b1', 'w21', 'w22', 'b2', 'x1', 'x2']];
  function backward(g) {
    const bar = { L: 1 };
    for (const st of STAGES.slice(1)) for (const id of st) bar[id] = consumers(id).reduce((s, c) => s + bar[c] * local(c, id, g), 0);
    return bar;
  }

  /* ------------------------- формулы и их разворачивание до заданных ------------------------- */
  // правая часть формулы каждой вычисляемой величины; t — TeX её входов (буквы или уже подставленные формулы)
  const sg = (x) => '\\sigma\\left(' + x + '\\right)';
  const FORM = {
    z1: (t) => t.w11 + ' ' + t.x1 + ' + ' + t.w12 + ' ' + t.x2 + ' + ' + t.b1,
    a1: (t) => sg(t.z1),
    z2: (t) => t.w21 + ' ' + t.x1 + ' + ' + t.w22 + ' ' + t.x2 + ' + ' + t.b2,
    a2: (t) => sg(t.z2),
    z3: (t) => t.v1 + ' ' + t.a1 + ' + ' + t.v2 + ' ' + t.a2 + ' + ' + t.b3,
    a3: (t) => sg(t.z3),
    L: (t) => '\\tfrac12\\left(' + t.a3 + ' - ' + t.y + '\\right)^2',
  };
  const leafOf = (id) => !BY[id].in;
  /** TeX величины id, развёрнутой на depth уровней; mark(id, вычисляемая ли буква) — как писать букву. */
  function expandTex(id, depth, mark) {
    const m = mark || ((x) => BY[x].tex);
    if (leafOf(id) || depth <= 0) return m(id, !leafOf(id));
    const t = {};
    for (const c of BY[id].in) t[c] = expandTex(c, depth - 1, m);
    return FORM[id](t);
  }
  /** Какие буквы стоят в записи id, развёрнутой на depth уровней. */
  function lettersAt(id, depth) {
    if (leafOf(id) || depth <= 0) return new Set([id]);
    const out = new Set();
    for (const c of BY[id].in) lettersAt(c, depth - 1).forEach((x) => out.add(x));
    return out;
  }
  /** Шаги разворачивания T: шаг k — запись с k подстановками (k = 0 — сама формула); последний — только заданные. */
  function unfold(T) {
    const steps = [];
    for (let d = 1; ; d++) {
      const letters = new Set([...lettersAt(T, d)].sort((a, b) => BY[a].i - BY[b].i));
      steps.push({ depth: d, letters, next: [...letters].filter((x) => !leafOf(x)), given: [...letters].filter(leafOf) });
      if (steps[steps.length - 1].next.length === 0) return steps;
    }
  }
  /** На каком шаге разворачивания T впервые появляется буква B (−1 — ни на каком). */
  const appearsAt = (T, B) => unfold(T).findIndex((s) => s.letters.has(B));

  MC.whatByWhat = { NODES, BY, IDS, PARAMS, sig, forward, ancestors, dependsOn, paths, local, deriv, kind, pairs, consumers, STAGES, backward, FORM, expandTex, lettersAt, unfold, appearsAt };
  if (!MC.widget || !root.document) return;

  /* ----------------------------------- строки: ru / en / uz ----------------------------------- */
  const U = MC.util;
  const H = MC.h;
  const S = MC.svg;
  const T = MC.i18n.pick({
    ru: {
      kinds: { input: 'данные', param: 'параметр', mid: 'промежуточная', out: 'итог' },
      kindLong: { input: 'данные: задаём сами, ни от чего не вычисляется', param: 'параметр: задаём сами, его меняет обучение', mid: 'промежуточная: вычисляется и сама идёт в вычисления дальше', out: 'итог: вычисляется, дальше ничего нет' },
      g: {
        kicker: 'Рисунок 1', title: 'Схема вычисления: что по чему', aria: 'Схема вычисления сети 2–2–1',
        pick: 'Щелчок выбирает', top: 'верхнюю (что)', bot: 'нижнюю (по чему)', reset: 'Сначала', delta: 'Сдвиг нижней $\\Delta$',
        legTop: 'верхняя: что дифференцируем', legBot: 'нижняя: по чему', legAnc: 'можно поставить снизу', legPath: 'путь от нижней к верхней', legOff: 'нельзя: производная равна 0',
        topIs: 'Верхняя', botIs: 'Нижняя', canBelow: (n) => 'Снизу можно — ' + n + ':', zeroBelow: (n) => 'Производная равна 0 (пути нет) — ' + n + ':',
        nothingBelow: 'Снизу у неё ничего нет: стрелок в неё не входит.',
        kindOf: {
          self: 'Та же величина сверху и снизу: производная равна 1.',
          leafTop: 'Сверху — величина, которую мы задаём сами. Она ни от чего не вычисляется: по себе её производная равна 1, по любой другой величине — 0. Сверху ей стоять незачем.',
          none: 'Пути по стрелкам от нижней к верхней нет: сдвиг нижней до верхней не доходит, производная равна 0.',
          local: 'Локальная производная: величины — соседи, верхняя вычисляется прямо из нижней. Одна формула, без цепочек.',
          localAcc: 'Локальная и одновременно накопленная: сверху итог L, и он вычисляется прямо из нижней.',
          acc: 'Накопленная производная: сверху итог L, снизу величина сети. Собирается перемножением локальных вдоль пути.',
          chain: 'Частичная цепочка: промежуточная по более ранней величине. Записать и посчитать можно, но обратному проходу она не нужна.',
        },
        accMore: { mid: (n) => (n[0] === 'z' ? ' Это δ — «ошибка нейрона».' : ''), param: 'Это компонента градиента: ради таких чисел и делается обратный проход.', input: 'По данным: при обучении данные не меняют, но так измеряют чувствительность ответа к входу.' },
        nPaths: (n) => (n > 1 ? 'Путей ' + n + ': вклады путей складываются.' : ''),
        nudge: (b, d, t, t0, t1, r, dv) => 'Сдвинем ' + b + ' на ' + d + ': ' + t + ' меняется с ' + t0 + ' на ' + t1 + '. Отношение сдвигов ' + r + ' ≈ производная ' + dv + '.',
        nudgeZero: (b, d, t) => 'Сдвинем ' + b + ' на ' + d + ': ' + t + ' не меняется — сдвиг до неё не доходит.',
        noDelta: 'Сдвиньте ползунок $\\Delta$: нижняя величина изменится, все величины, которые от неё зависят, пересчитаются и обведутся пунктиром.',
        pinned: 'Промежуточную величину сдвигаем «вручную»: всё, что от неё не зависит, остаётся прежним, всё, что зависит, пересчитывается.',
        table: (t, n) => 'Все производные величины ' + t + ' — ненулевых ' + n,
        thB: 'по чему', thV: 'значение', thK: 'вид',
        short: { local: 'локальная', localAcc: 'локальная и накопленная', acc: 'накопленная', chain: 'частичная цепочка' },
      },
      e: {
        kicker: 'Рисунок 2', title: 'Разворачивание формулы: есть ли в ней нижняя', aria: 'Формула верхней величины, развёрнутая до заданных',
        top: 'Верхняя', look: 'Ищем букву нижней:', first: 'В начало', prev: 'Назад', next: 'Подставить', all: 'До конца', step: (i, n) => 'Шаг ' + i + ' из ' + n,
        legTop: 'верхняя', legLine: 'буква в последней строке', legRepl: 'уже заменена своей формулой', gAria: 'Схема сети: буквы последней строки разворачивания', legHit: 'буква нижней', legNext: 'вычисляемая буква: на следующем шаге её заменит формула',
        line0: 'Шаг 0 — формула верхней. Справа от «=» стоит то, из чего она считается: от каждой такой буквы в неё входит стрелка.',
        lineK: (k) => 'Шаг ' + k + ' — каждую вычисляемую букву предыдущей строки заменили её формулой.',
        nextL: (l) => 'Вычисляемые буквы в записи: ' + l + '. Их формулы подставим на следующем шаге.',
        given: (l) => 'Заданные буквы в записи: ' + l + '.',
        done: 'Вычисляемых букв не осталось — разворачивание закончено: верхняя записана через одни заданные величины.',
        found: (b, k, t) => 'Буква $' + b + '$ появилась на шаге ' + k + ': путь от $' + b + '$ к $' + t + '$ по стрелкам есть, и производная собирается по нему.',
        gone: (b) => 'Дальше $' + b + '$ заменится своей формулой и из записи пропадёт, но путь уже найден: промежуточную букву ищут на всех шагах, а не только в последней строке.',
        notYet: (b) => 'Буквы $' + b + '$ пока нет — подставляем дальше.',
        never: (b, t) => 'Буквы $' + b + '$ нет ни на одном шаге: пути от $' + b + '$ к $' + t + '$ нет, и производная равна нулю.',
        check: (b, b0, t, t0, t1) => 'Проверка числом: при $' + b + ' = ' + b0 + '$ получаем $' + t + ' ' + t0 + '$, а при $' + b + ' = 100$ получаем $' + t + ' ' + t1 + '$.',
        same: 'Значение не изменилось ни в одном знаке: числу некуда подставиться.',
        diff: 'Значение изменилось: сдвиг нижней доходит до верхней.',
        pinned: 'Промежуточную величину ставим равной 100 «вручную», как в определении производной по схеме.',
      },
      b: {
        kicker: 'Рисунок 3', title: 'Обратный проход: накопленные из локальных', aria: 'Обратный проход по схеме сети 2–2–1',
        first: 'В начало', prev: 'Назад', next: 'Дальше', step: (i, n) => 'Шаг ' + i + ' из ' + n,
        stages: [
          'Прямой проход: все величины посчитаны слева направо. В узлах — значения.',
          'Затравка: производная итога по самому себе $\\bar L = \\frac{\\partial L}{\\partial L} = 1$.',
          'Шаг через $L = \\tfrac12(a_3 - y)^2$: накопленная для $a_3$ равна локальной. Производная по $y$ тоже получается, но данные не обучают — она серая.',
          'Шаг через сигмоиду: $\\bar z_3 = \\bar a_3 \\cdot a_3(1 - a_3)$. Это $\\delta_3$ — «ошибка выходного нейрона».',
          'Узел $z_3 = v_1 a_1 + v_2 a_2 + b_3$ рассылает $\\bar z_3$ всем пяти входам, умножая на локальные производные.',
          'Шаг через сигмоиды скрытого слоя: $\\bar z_1 = \\bar a_1 \\cdot a_1(1 - a_1)$, $\\bar z_2 = \\bar a_2 \\cdot a_2(1 - a_2)$.',
          'Последний шаг: веса и смещения первого слоя. У $x_1$ и $x_2$ по два потребителя — $z_1$ и $z_2$, поэтому вклады складываются.',
        ],
        grad: 'Градиент по девяти параметрам собран:',
        legNow: 'считается на этом шаге', legDone: 'уже посчитано: «∂» — накопленная производная ∂L/∂(величина)',
      },
    },
    en: {
      kinds: { input: 'data', param: 'parameter', mid: 'intermediate', out: 'result' },
      kindLong: { input: 'data: we set it ourselves, it is not computed from anything', param: 'parameter: we set it ourselves, training changes it', mid: 'intermediate: it is computed and feeds further computations', out: 'result: it is computed, nothing comes after it' },
      g: {
        kicker: 'Figure 1', title: 'The computation diagram: what by what', aria: 'Computation diagram of the 2–2–1 network',
        pick: 'A click picks', top: 'the top (what)', bot: 'the bottom (by what)', reset: 'Start over', delta: 'Nudge of the bottom $\\Delta$',
        legTop: 'top: what we differentiate', legBot: 'bottom: with respect to what', legAnc: 'may stand at the bottom', legPath: 'path from the bottom to the top', legOff: 'not allowed: the derivative is 0',
        topIs: 'Top', botIs: 'Bottom', canBelow: (n) => 'May stand at the bottom — ' + n + ':', zeroBelow: (n) => 'Derivative is 0 (no path) — ' + n + ':',
        nothingBelow: 'Nothing may stand below it: no arrow enters it.',
        kindOf: {
          self: 'The same quantity on top and at the bottom: the derivative is 1.',
          leafTop: 'On top is a quantity we set ourselves. It is not computed from anything: its derivative with respect to itself is 1 and with respect to anything else is 0. There is no reason to put it on top.',
          none: 'There is no path along the arrows from the bottom to the top: a nudge of the bottom never reaches the top, the derivative is 0.',
          local: 'A local derivative: the quantities are neighbours, the top is computed directly from the bottom. One formula, no chains.',
          localAcc: 'Local and accumulated at once: the result L is on top, and it is computed directly from the bottom.',
          acc: 'An accumulated derivative: the result L is on top, a quantity of the network at the bottom. It is assembled by multiplying the local derivatives along the path.',
          chain: 'A partial chain: an intermediate quantity with respect to an earlier one. It can be written and computed, but the backward pass does not need it.',
        },
        accMore: { mid: (n) => (n[0] === 'z' ? ' This is δ, the “error of the neuron”.' : ''), param: 'This is a component of the gradient: the backward pass is done for numbers like this.', input: 'With respect to data: training does not change data, but this measures how sensitive the answer is to the input.' },
        nPaths: (n) => (n > 1 ? n + ' paths: the contributions of the paths add up.' : ''),
        nudge: (b, d, t, t0, t1, r, dv) => 'Nudge ' + b + ' by ' + d + ': ' + t + ' changes from ' + t0 + ' to ' + t1 + '. The ratio of the changes ' + r + ' ≈ the derivative ' + dv + '.',
        nudgeZero: (b, d, t) => 'Nudge ' + b + ' by ' + d + ': ' + t + ' does not change — the nudge never reaches it.',
        noDelta: 'Move the $\\Delta$ slider: the bottom quantity changes, and every quantity that depends on it is recomputed and outlined with a dashed line.',
        pinned: 'An intermediate quantity is nudged “by hand”: everything that does not depend on it stays as it was, everything that depends on it is recomputed.',
        table: (t, n) => 'All derivatives of ' + t + ' — ' + n + ' nonzero',
        thB: 'by what', thV: 'value', thK: 'kind',
        short: { local: 'local', localAcc: 'local and accumulated', acc: 'accumulated', chain: 'partial chain' },
      },
      e: {
        kicker: 'Figure 2', title: 'Unrolling a formula: does the bottom occur in it', aria: 'The formula of the top quantity unrolled down to given quantities',
        top: 'Top', look: 'Looking for the bottom letter:', first: 'To start', prev: 'Back', next: 'Substitute', all: 'To the end', step: (i, n) => 'Step ' + i + ' of ' + n,
        legTop: 'the top', legLine: 'a letter in the last line', legRepl: 'already replaced by its formula', gAria: 'Network diagram: the letters of the last line of the unrolling', legHit: 'the bottom letter', legNext: 'a computed letter: at the next step its formula replaces it',
        line0: 'Step 0 is the formula of the top. To the right of “=” stands what it is computed from: from each such letter an arrow enters it.',
        lineK: (k) => 'Step ' + k + ': every computed letter of the previous line has been replaced by its formula.',
        nextL: (l) => 'Computed letters in the expression: ' + l + '. Their formulas are substituted at the next step.',
        given: (l) => 'Given letters in the expression: ' + l + '.',
        done: 'No computed letters are left, so the unrolling is over: the top is written through given quantities only.',
        found: (b, k, t) => 'The letter $' + b + '$ appeared at step ' + k + ': there is a path from $' + b + '$ to $' + t + '$ along the arrows, and the derivative is assembled along it.',
        gone: (b) => 'Later $' + b + '$ is replaced by its own formula and disappears from the expression, but the path has already been found: an intermediate letter is looked for at every step, not only in the last line.',
        notYet: (b) => 'No letter $' + b + '$ yet, so we keep substituting.',
        never: (b, t) => 'The letter $' + b + '$ occurs at no step: there is no path from $' + b + '$ to $' + t + '$, and the derivative is zero.',
        check: (b, b0, t, t0, t1) => 'A check with numbers: with $' + b + ' = ' + b0 + '$ we get $' + t + ' ' + t0 + '$, with $' + b + ' = 100$ we get $' + t + ' ' + t1 + '$.',
        same: 'The value did not change in a single digit: the number has nowhere to go.',
        diff: 'The value changed: the nudge of the bottom reaches the top.',
        pinned: 'We set the intermediate quantity to 100 “by hand”, as in the definition of the derivative on a diagram.',
      },
      b: {
        kicker: 'Figure 3', title: 'The backward pass: accumulated from local', aria: 'Backward pass through the 2–2–1 network diagram',
        first: 'To the start', prev: 'Back', next: 'Next', step: (i, n) => 'Step ' + i + ' of ' + n,
        stages: [
          'Forward pass: all quantities are computed from left to right. The nodes show the values.',
          'The seed: the derivative of the result with respect to itself $\\bar L = \\frac{\\partial L}{\\partial L} = 1$.',
          'A step through $L = \\tfrac12(a_3 - y)^2$: the accumulated derivative for $a_3$ equals the local one. The derivative with respect to $y$ comes out too, but data are not trained — it is grey.',
          'A step through the sigmoid: $\\bar z_3 = \\bar a_3 \\cdot a_3(1 - a_3)$. This is $\\delta_3$, the “error of the output neuron”.',
          'The node $z_3 = v_1 a_1 + v_2 a_2 + b_3$ sends $\\bar z_3$ to all five of its inputs, multiplying by the local derivatives.',
          'A step through the hidden sigmoids: $\\bar z_1 = \\bar a_1 \\cdot a_1(1 - a_1)$, $\\bar z_2 = \\bar a_2 \\cdot a_2(1 - a_2)$.',
          'The last step: the weights and biases of the first layer. $x_1$ and $x_2$ have two consumers each, $z_1$ and $z_2$, so the contributions add up.',
        ],
        grad: 'The gradient with respect to the nine parameters is assembled:',
        legNow: 'computed at this step', legDone: 'already computed: “∂” is the accumulated derivative ∂L/∂(quantity)',
      },
    },
    uz: {
      kinds: { input: 'ma’lumot', param: 'parametr', mid: 'oraliq', out: 'natija' },
      kindLong: { input: 'ma’lumot: o‘zimiz beramiz, hech narsadan hisoblanmaydi', param: 'parametr: o‘zimiz beramiz, uni o‘qitish o‘zgartiradi', mid: 'oraliq: hisoblanadi va o‘zi keyingi hisoblarga kiradi', out: 'natija: hisoblanadi, undan keyin hech narsa yo‘q' },
      g: {
        kicker: '1-rasm', title: 'Hisoblash sxemasi: nima nima bo‘yicha', aria: '2–2–1 tarmoqning hisoblash sxemasi',
        pick: 'Bosish tanlaydi', top: 'ustkisini (nima)', bot: 'ostkisini (nima bo‘yicha)', reset: 'Boshidan', delta: 'Ostkisining siljishi $\\Delta$',
        legTop: 'ustki: nimani differensiallaymiz', legBot: 'ostki: nima bo‘yicha', legAnc: 'ostga qo‘yish mumkin', legPath: 'ostkidan ustkiga yo‘l', legOff: 'mumkin emas: hosila 0 ga teng',
        topIs: 'Ustki', botIs: 'Ostki', canBelow: (n) => 'Ostda turishi mumkin — ' + n + ':', zeroBelow: (n) => 'Hosila 0 ga teng (yo‘l yo‘q) — ' + n + ':',
        nothingBelow: 'Uning ostida hech narsa turolmaydi: unga birorta strelka kirmaydi.',
        kindOf: {
          self: 'Ustda va ostda bir xil kattalik: hosila 1 ga teng.',
          leafTop: 'Ustda — o‘zimiz beradigan kattalik. U hech narsadan hisoblanmaydi: o‘zi bo‘yicha hosilasi 1 ga, boshqa istalgan kattalik bo‘yicha 0 ga teng. Uni ustga qo‘yishning hojati yo‘q.',
          none: 'Ostkidan ustkiga strelkalar bo‘ylab yo‘l yo‘q: ostkining siljishi ustkiga yetib bormaydi, hosila 0 ga teng.',
          local: 'Mahalliy hosila: kattaliklar qo‘shni, ustkisi bevosita ostkisidan hisoblanadi. Bitta formula, zanjirsiz.',
          localAcc: 'Bir vaqtda mahalliy va yig‘ilgan: ustda natija L, u bevosita ostkisidan hisoblanadi.',
          acc: 'Yig‘ilgan hosila: ustda natija L, ostda tarmoq kattaligi. Yo‘l bo‘ylab mahalliy hosilalarni ko‘paytirib yig‘iladi.',
          chain: 'Qisman zanjir: oraliq kattalik oldingi kattalik bo‘yicha. Yozish va hisoblash mumkin, lekin teskari o‘tishga u kerak emas.',
        },
        accMore: { mid: (n) => (n[0] === 'z' ? ' Bu δ — «neyron xatoligi».' : ''), param: 'Bu gradiyentning komponentasi: teskari o‘tish aynan shunday sonlar uchun qilinadi.', input: 'Ma’lumot bo‘yicha: o‘qitishda ma’lumot o‘zgartirilmaydi, lekin shu bilan javobning kirishga sezgirligi o‘lchanadi.' },
        nPaths: (n) => (n > 1 ? 'Yo‘llar soni ' + n + ': yo‘llar hissalari qo‘shiladi.' : ''),
        nudge: (b, d, t, t0, t1, r, dv) => b + ' ni ' + d + ' ga siljitamiz: ' + t + ' ' + t0 + ' dan ' + t1 + ' ga o‘zgaradi. Siljishlar nisbati ' + r + ' ≈ hosila ' + dv + '.',
        nudgeZero: (b, d, t) => b + ' ni ' + d + ' ga siljitamiz: ' + t + ' o‘zgarmaydi — siljish unga yetib bormaydi.',
        noDelta: '$\\Delta$ surgichini suring: ostki kattalik o‘zgaradi, undan bog‘liq barcha kattaliklar qayta hisoblanadi va punktir bilan o‘raladi.',
        pinned: 'Oraliq kattalikni «qo‘lda» siljitamiz: undan bog‘liq bo‘lmagan hamma narsa avvalgidek qoladi, bog‘liq bo‘lgan hamma narsa qayta hisoblanadi.',
        table: (t, n) => t + ' kattalikning barcha hosilalari — noldan farqlisi ' + n,
        thB: 'nima bo‘yicha', thV: 'qiymat', thK: 'turi',
        short: { local: 'mahalliy', localAcc: 'mahalliy va yig‘ilgan', acc: 'yig‘ilgan', chain: 'qisman zanjir' },
      },
      e: {
        kicker: '2-rasm', title: 'Formulani ochish: unda ostki bormi', aria: 'Ustki kattalik formulasi berilgan kattaliklargacha ochilgan',
        top: 'Ustki', look: 'Ostkining harfini qidiramiz:', first: 'Boshiga', prev: 'Orqaga', next: 'Qo‘yish', all: 'Oxirigacha', step: (i, n) => n + ' qadamdan ' + i + '-qadam',
        legTop: 'ustki', legLine: 'oxirgi qatordagi harf', legRepl: 'o‘z formulasi bilan almashtirilgan', gAria: 'Tarmoq sxemasi: ochishning oxirgi qatoridagi harflar', legHit: 'ostkining harfi', legNext: 'hisoblanadigan harf: keyingi qadamda uning o‘rniga formulasi qo‘yiladi',
        line0: '0-qadam — ustkining formulasi. «=» dan o‘ngda u nimadan hisoblanishi turadi: har bir shunday harfdan unga strelka kiradi.',
        lineK: (k) => k + '-qadam — oldingi qatordagi har bir hisoblanadigan harf o‘z formulasi bilan almashtirildi.',
        nextL: (l) => 'Yozuvdagi hisoblanadigan harflar: ' + l + '. Ularning formulalarini keyingi qadamda qo‘yamiz.',
        given: (l) => 'Yozuvdagi berilgan harflar: ' + l + '.',
        done: 'Hisoblanadigan harflar qolmadi — ochish tugadi: ustki faqat berilgan kattaliklar orqali yozildi.',
        found: (b, k, t) => '$' + b + '$ harfi ' + k + '-qadamda paydo bo‘ldi: strelkalar bo‘ylab $' + b + '$ dan $' + t + '$ ga yo‘l bor, hosila shu yo‘l bo‘ylab yig‘iladi.',
        gone: (b) => 'Keyin $' + b + '$ o‘z formulasi bilan almashtiriladi va yozuvdan yo‘qoladi, lekin yo‘l allaqachon topildi: oraliq harf faqat oxirgi qatorda emas, barcha qadamlarda qidiriladi.',
        notYet: (b) => 'Hozircha $' + b + '$ harfi yo‘q — qo‘yishni davom ettiramiz.',
        never: (b, t) => '$' + b + '$ harfi birorta qadamda yo‘q: $' + b + '$ dan $' + t + '$ ga yo‘l yo‘q, hosila nolga teng.',
        check: (b, b0, t, t0, t1) => 'Son bilan tekshiruv: $' + b + ' = ' + b0 + '$ da $' + t + ' ' + t0 + '$, $' + b + ' = 100$ da $' + t + ' ' + t1 + '$.',
        same: 'Qiymat birorta raqamda ham o‘zgarmadi: sonni qo‘yishga joy yo‘q.',
        diff: 'Qiymat o‘zgardi: ostkining siljishi ustkiga yetib boradi.',
        pinned: 'Oraliq kattalikni sxema bo‘yicha hosila ta’rifidagidek «qo‘lda» 100 ga tenglaymiz.',
      },
      b: {
        kicker: '3-rasm', title: 'Teskari o‘tish: yig‘ilganlar mahalliylardan', aria: '2–2–1 tarmoq sxemasi bo‘yicha teskari o‘tish',
        first: 'Boshiga', prev: 'Orqaga', next: 'Oldinga', step: (i, n) => n + ' qadamdan ' + i + '-qadam',
        stages: [
          'To‘g‘ri o‘tish: barcha kattaliklar chapdan o‘ngga hisoblangan. Tugunlarda — qiymatlar.',
          'Boshlang‘ich qiymat: natijaning o‘zi bo‘yicha hosilasi $\\bar L = \\frac{\\partial L}{\\partial L} = 1$.',
          '$L = \\tfrac12(a_3 - y)^2$ orqali qadam: $a_3$ uchun yig‘ilgan hosila mahalliysiga teng. $y$ bo‘yicha hosila ham chiqadi, lekin ma’lumot o‘qitilmaydi — u kulrang.',
          'Sigmoida orqali qadam: $\\bar z_3 = \\bar a_3 \\cdot a_3(1 - a_3)$. Bu $\\delta_3$ — «chiqish neyronining xatoligi».',
          '$z_3 = v_1 a_1 + v_2 a_2 + b_3$ tuguni $\\bar z_3$ ni beshala kirishiga mahalliy hosilalarga ko‘paytirib yuboradi.',
          'Yashirin qatlam sigmoidalari orqali qadam: $\\bar z_1 = \\bar a_1 \\cdot a_1(1 - a_1)$, $\\bar z_2 = \\bar a_2 \\cdot a_2(1 - a_2)$.',
          'Oxirgi qadam: birinchi qatlam vaznlari va siljishlari. $x_1$ va $x_2$ ning har birida ikkita iste’molchi bor — $z_1$ va $z_2$, shuning uchun hissalar qo‘shiladi.',
        ],
        grad: 'To‘qqizta parametr bo‘yicha gradiyent yig‘ildi:',
        legNow: 'shu qadamda hisoblanadi', legDone: 'hisoblangan: «∂» — yig‘ilgan hosila ∂L/∂(kattalik)',
      },
    },
  });

  /* ------------------------------------- общие помощники ------------------------------------- */
  const BASE = forward();
  // малые числа — с пятью знаками, чтобы не терять значащие цифры (0,00198, а не 0,002)
  const num = (x, d = 4) => U.fmt(x, x !== 0 && Math.abs(x) < 0.01 ? Math.max(d, 5) : d);
  const tnum = (x, d = 4) => {
    const s = num(x, d).replace(',', '{,}');
    return x < 0 ? '(' + s + ')' : s;
  };
  const tnum0 = (x, d = 4) => num(x, d).replace(',', '{,}'); // без скобок — в начале и в конце равенства
  const dfrac = (t, b) => '\\frac{\\partial ' + BY[t].tex + '}{\\partial ' + BY[b].tex + '}';
  const bar = (id) => '\\bar ' + BY[id].tex;
  const tex = (src) => MC.math.tex(src, false);
  const texD = (src) => MC.math.tex(src, true);
  const rich = MC.fig.rich;

  /** Подпись величины для SVG: буква и индекс отдельным tspan. */
  function svgName(id, x, y, cls) {
    const t = BY[id].tex;
    const m = /^([a-zA-Z]+)_\{?([0-9]+)\}?$/.exec(t);
    const el = S('text', { x, y, class: cls });
    if (m) {
      el.appendChild(S('tspan', null, m[1]));
      el.appendChild(S('tspan', { class: 'sub', dy: 4 }, m[2]));
    } else el.textContent = t;
    return el;
  }

  /* Раскладка узлов: широкий экран — слева направо, узкий — сверху вниз (узлы в настоящих пикселях). */
  function layout(W) {
    const P = {};
    if (W >= 600) {
      const col0 = { w11: 28, w12: 74, b1: 120, x1: 184, x2: 230, w21: 294, w22: 340, b2: 386 };
      for (const k in col0) P[k] = { x: 48, y: col0[k], w: 64, h: 38 };
      Object.assign(P, {
        z1: { x: 196, y: 110 }, z2: { x: 196, y: 310 }, a1: { x: 318, y: 110 }, a2: { x: 318, y: 310 },
        z3: { x: 458, y: 210 }, v1: { x: 392, y: 380, w: 58, h: 38 }, v2: { x: 458, y: 380, w: 58, h: 38 }, b3: { x: 524, y: 380, w: 58, h: 38 },
        a3: { x: 588, y: 210 }, L: { x: 712, y: 210 }, y: { x: 712, y: 100, w: 58, h: 38 },
      });
      for (const k in P) if (!P[k].w) Object.assign(P[k], { w: 76, h: 46 });
      return { W: 760, H: 412, P, vert: false };
    }
    const m = 6;
    const row0 = ['w11', 'w12', 'b1', 'x1', 'x2', 'w21', 'w22', 'b2'];
    const slot = (W - 2 * m) / row0.length;
    const lw = Math.min(56, slot - 4);
    row0.forEach((k, i) => (P[k] = { x: m + (i + 0.5) * slot, y: 26, w: lw, h: 40 }));
    const at = (fx, y, w, h) => ({ x: m + fx * (W - 2 * m), y, w, h });
    const cw = Math.min(66, W / 5.6);
    Object.assign(P, {
      z1: at(0.22, 112, cw, 42), z2: at(0.7, 112, cw, 42),
      a1: at(0.1, 196, cw, 42), a2: at(0.36, 196, cw, 42),
      v1: at(0.6, 196, lw, 40), v2: at(0.76, 196, lw, 40), b3: at(0.92, 196, lw, 40),
      z3: at(0.45, 280, cw, 42), a3: at(0.45, 360, cw, 42), y: at(0.82, 360, lw, 40), L: at(0.62, 440, cw, 42),
    });
    return { W, H: 466, P, vert: true };
  }

  /** Точка на границе прямоугольника узла по направлению к (tx, ty). */
  function edgePoint(p, tx, ty, pad) {
    const dx = tx - p.x;
    const dy = ty - p.y;
    const sx = Math.abs(dx) > 1e-9 ? (p.w / 2 + pad) / Math.abs(dx) : Infinity;
    const sy = Math.abs(dy) > 1e-9 ? (p.h / 2 + pad) / Math.abs(dy) : Infinity;
    const s = Math.min(sx, sy);
    return [p.x + dx * s, p.y + dy * s];
  }

  let uid = 0;
  /**
   * Схема сети в SVG. draw(st): st.node(id) → классы узла, st.edge(from, to) → классы ребра,
   * st.sub(id) → вторая строка узла {text, cls}; onPick(id) — щелчок или Enter по узлу.
   */
  function graph(parent, aria, onPick) {
    const svg = S('svg', { class: 'pl wbw-gr', role: 'group', 'aria-label': aria, preserveAspectRatio: 'xMidYMid meet' });
    const wrap = H('div', { class: 'wbw-wrap' }, svg);
    parent.appendChild(wrap);
    const mid = 'wbw-arrow-' + ++uid;
    let last = null;
    function draw(st) {
      last = st;
      const Wc = Math.max(300, Math.round(wrap.clientWidth || 760));
      const L = layout(Wc);
      svg.setAttribute('viewBox', '0 0 ' + L.W + ' ' + L.H);
      svg.classList.toggle('vert', L.vert);
      svg.replaceChildren();
      const defs = S('defs');
      for (const c of ['', 'on', 'path', 'off']) {
        defs.appendChild(S('marker', { id: mid + c, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' },
          S('path', { d: 'M0,1 L9,5 L0,9 z', class: 'wbw-tip ' + c })));
      }
      svg.appendChild(defs);
      const edges = S('g', { class: 'wbw-edges' });
      for (const n of NODES) {
        for (const p of n.in || []) {
          const a = L.P[p];
          const b = L.P[n.id];
          const [x1, y1] = edgePoint(a, b.x, b.y, 1);
          const [x2, y2] = edgePoint(b, a.x, a.y, 3);
          const cls = st.edge(p, n.id) || '';
          const tip = /\bpath\b/.test(cls) ? 'path' : /\bon\b/.test(cls) ? 'on' : /\boff\b/.test(cls) ? 'off' : '';
          edges.appendChild(S('line', { x1, y1, x2, y2, class: 'wbw-edge ' + cls, 'marker-end': 'url(#' + mid + tip + ')' }));
        }
      }
      svg.appendChild(edges);
      for (const n of NODES) {
        const p = L.P[n.id];
        const cls = st.node(n.id) || '';
        const sub = st.sub ? st.sub(n.id) : null;
        const label = BY[n.id].tex.replace(/[_{}]/g, '') + (sub && sub.text ? ' = ' + sub.text : '');
        const g = S('g', { class: 'wbw-node k-' + n.kind + ' ' + cls, tabindex: onPick ? 0 : null, role: onPick ? 'button' : null, 'aria-label': label });
        g.appendChild(S('rect', { x: p.x - p.w / 2, y: p.y - p.h / 2, width: p.w, height: p.h, rx: 4 }));
        g.appendChild(svgName(n.id, p.x, sub ? p.y - 2 : p.y + 5, 'wbw-name'));
        if (sub) g.appendChild(S('text', { x: p.x, y: p.y + 13, class: 'wbw-val ' + (sub.cls || '') }, sub.text));
        if (onPick) {
          g.addEventListener('click', () => onPick(n.id));
          g.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onPick(n.id);
              const again = svg.querySelector('[data-id="' + n.id + '"]');
              if (again) again.focus();
            }
          });
          g.setAttribute('data-id', n.id);
        }
        svg.appendChild(g);
      }
    }
    if (root.ResizeObserver) {
      let w0 = 0;
      new root.ResizeObserver(() => {
        const w = Math.round(wrap.clientWidth);
        if (last && w0 && Math.abs(w - w0) > 2) draw(last);
        w0 = w;
      }).observe(wrap);
    }
    return { svg, wrap, draw };
  }

  /** Легенда: [[класс, подпись]]. */
  const legend = (items) => H('div', { class: 'wbw-legend' }, items.map(([c, t]) => H('span', null, H('i', { class: 'sw ' + c }), t)));

  /** Значок величины, по которому можно щёлкнуть. */
  function chip(id, onPick, cls) {
    const b = H('button', { type: 'button', class: 'wbw-chip ' + (cls || '') }, tex(BY[id].tex));
    b.addEventListener('click', () => onPick(id));
    return b;
  }

  /** Производная T по B: разложение по путям в TeX (буквами и числами). */
  function pathTex(Tid, Bid, g) {
    const ps = paths(Bid, Tid);
    const head = dfrac(Tid, Bid);
    if (Tid === Bid) return head + ' = 1';
    if (!ps.length) return head + ' = 0';
    const val = deriv(Tid, Bid, g);
    if (ps.length === 1 && ps[0].length === 2) return head + ' = ' + BY[Tid].dtex[Bid] + ' = ' + tnum0(val);
    // по строке на путь: длинные цепочки не уходят за край на телефоне
    const sym = ps.map((p) => p.slice(1).map((id, k) => dfrac(id, p[k])).reverse().join(' \\cdot '));
    const nums = ps.map((p) => p.slice(1).map((id, k) => tnum(local(id, p[k], g))).reverse().join(' \\cdot '));
    const lines = (xs) => xs.map((x, i) => (i ? '&\\quad + ' : '&= ') + x).join(' \\\\ ');
    return '\\begin{aligned} ' + head + ' ' + lines(sym) + ' \\\\ ' + lines(nums) + ' \\\\ &= ' + tnum0(val, Math.abs(val) < 0.01 ? 5 : 4) + ' \\end{aligned}';
  }

  /* ---------------------------------------- рисунок 1 ---------------------------------------- */
  MC.widget('wbw-graph', (el, cfg) => {
    const fig = MC.fig.shell(el, { kicker: T.g.kicker, title: T.g.title });
    const st = { top: cfg.top || 'z3', bot: cfg.bot || 'v1', mode: 'bot', delta: 0 };
    const pic = graph(fig.plot, T.g.aria, pick);
    fig.plot.appendChild(legend([['top', T.g.legTop], ['bot', T.g.legBot], ['anc', T.g.legAnc], ['path', T.g.legPath], ['off', T.g.legOff]]));
    const mode = MC.fig.seg([{ value: 'top', label: T.g.top }, { value: 'bot', label: T.g.bot }], st.mode, (v) => { st.mode = v; }, T.g.pick);
    fig.controls.append(H('div', { class: 'ctl' }, H('span', null, T.g.pick), mode.el));
    const delta = MC.fig.slider({ label: T.g.delta, min: -0.5, max: 0.5, step: 0.05, value: st.delta, fmt: (v) => U.fmt(v, 2), oninput: (v) => { st.delta = v; paint(); } });
    fig.controls.append(delta.el, MC.fig.button(null, T.g.reset, () => { st.top = cfg.top || 'z3'; st.bot = cfg.bot || 'v1'; st.mode = 'bot'; st.delta = 0; mode.set('bot'); delta.set(0); paint(); }));
    fig.readout.classList.add('wbw-read');
    const panel = H('div', { class: 'wbw-panel' });
    fig.readout.replaceWith(panel);

    function pick(id) {
      if (st.mode === 'top' || id === st.top) {
        st.top = id;
        st.bot = null;
        if (!leaf(id)) {
          st.mode = 'bot';
          mode.set('bot');
        }
      } else st.bot = id;
      paint();
    }

    function paint() {
      const anc = ancestors(st.top);
      const B = st.bot;
      const onPath = (n) => B && (n === B || (dependsOn(n, B) && (n === st.top || dependsOn(st.top, n))));
      const g = BASE;
      // сдвиг нижней: заданную меняем, промежуточную «прикалываем» — её потомки пересчитываются
      let moved = null;
      if (B && st.delta) moved = leaf(B) ? forward({ [B]: g[B] + st.delta }) : forward(null, { [B]: g[B] + st.delta });
      pic.draw({
        node: (id) => [id === st.top ? 'top' : id === B ? 'bot' : anc.has(id) ? 'anc' : 'off', onPath(id) && id !== st.top && id !== B ? 'path' : '', moved && Math.abs(moved[id] - g[id]) > 1e-12 ? 'moved' : ''].join(' '),
        edge: (a, b) => (onPath(a) && onPath(b) ? 'path' : (anc.has(a) || a === st.top) && (anc.has(b) || b === st.top) ? 'on' : 'off'),
        sub: (id) => ({ text: num(moved ? moved[id] : g[id], 4), cls: moved && Math.abs(moved[id] - g[id]) > 1e-12 ? 'moved' : '' }),
      });

      const Tn = BY[st.top];
      const out = [];
      out.push(H('p', { class: 'wbw-top' }, H('b', null, T.g.topIs + ': '), tex(Tn.tex + ' = ' + tnum0(g[st.top])), ' — ', T.kindLong[Tn.kind] + '.'));
      if (leaf(st.top)) out.push(H('p', { class: 'wbw-kind' }, T.g.kindOf.leafTop));
      else {
        const can = IDS.filter((id) => anc.has(id));
        const zero = IDS.filter((id) => id !== st.top && !anc.has(id));
        out.push(H('div', { class: 'wbw-chips' }, H('span', null, T.g.canBelow(can.length)), ...can.map((id) => chip(id, (x) => { st.bot = x; paint(); }, id === B ? 'on' : ''))));
        if (zero.length) out.push(H('div', { class: 'wbw-chips off' }, H('span', null, T.g.zeroBelow(zero.length)), ...zero.map((id) => chip(id, (x) => { st.bot = x; paint(); }, id === B ? 'on' : ''))));
      }
      if (B && !leaf(st.top)) {
        const k = kind(st.top, B);
        const v = deriv(st.top, B, g);
        const np = paths(B, st.top).length;
        let more = '';
        if (k === 'acc' || k === 'localAcc') more = BY[B].kind === 'mid' ? T.g.accMore.mid(B) : ' ' + (T.g.accMore[BY[B].kind] || '');
        const box = H('div', { class: 'wbw-pair' },
          H('p', null, H('b', null, T.g.botIs + ': '), tex(BY[B].tex), ' — ', T.kinds[BY[B].kind] + '.'),
          H('div', { class: 'wbw-eq' }, texD(pathTex(st.top, B, g))),
          H('p', { class: 'wbw-kind' }, T.g.kindOf[k] + more + (np > 1 ? ' ' + T.g.nPaths(np) : '')));
        if (!st.delta) box.appendChild(H('p', { class: 'wbw-nudge' }, rich(T.g.noDelta)));
        else {
          const dT = moved[st.top] - g[st.top];
          box.appendChild(H('p', { class: 'wbw-nudge' }, Math.abs(dT) < 1e-12
            ? T.g.nudgeZero(BY[B].tex.replace(/[_{}]/g, ''), num(st.delta, 2), Tn.tex.replace(/[_{}]/g, ''))
            : T.g.nudge(BY[B].tex.replace(/[_{}]/g, ''), num(st.delta, 2), Tn.tex.replace(/[_{}]/g, ''), num(g[st.top], 5), num(moved[st.top], 5), num(dT / st.delta, 4), num(v, 4))));
          if (!leaf(B) && Math.abs(dT) > 1e-12) box.appendChild(H('p', { class: 'wbw-kind' }, T.g.pinned));
        }
        out.push(box);
      }
      if (!leaf(st.top)) {
        const rows = IDS.filter((id) => anc.has(id)).map((id) => {
          const tr = H('tr', { class: id === B ? 'on' : null },
            H('td', null, tex(dfrac(st.top, id))), H('td', { class: 'num' }, num(deriv(st.top, id, g), 4)), H('td', null, T.g.short[kind(st.top, id)]));
          tr.addEventListener('click', () => { st.bot = id; paint(); });
          return tr;
        });
        const det = H('details', { class: 'wbw-all' }, H('summary', null, rich(T.g.table('$' + Tn.tex + '$', rows.length))),
          H('div', { class: 'table-wrap' }, H('table', { class: 'data' }, H('thead', null, H('tr', null, H('th', null, T.g.thB), H('th', null, T.g.thV), H('th', null, T.g.thK))), H('tbody', null, rows))));
        if (panel.querySelector('details.wbw-all[open]')) det.open = true;
        out.push(det);
      }
      panel.replaceChildren(...out);
    }
    paint();
    if (!root.katex) MC.bus.on('mathready', paint); // формулы — когда загрузится KaTeX
  });

  /* ---------------------------------------- рисунок 2 ---------------------------------------- */
  // буквы в TeX красим «служебными» цветами, а после отрисовки KaTeX меняем их на классы темы
  const HIT = 'olive';
  const NEXT = 'teal';
  function recolor(node) {
    node.querySelectorAll('[style*="color"]').forEach((e) => {
      const m = /color:\s*(olive|teal)/.exec(e.getAttribute('style') || '');
      if (!m) return;
      e.style.color = '';
      e.classList.add(m[1] === HIT ? 'wbw-hit' : 'wbw-next');
    });
    return node;
  }
  const TOPS = IDS.filter((id) => BY[id].in);
  MC.widget('wbw-expand', (el, cfg) => {
    const fig = MC.fig.shell(el, { kicker: T.e.kicker, title: T.e.title });
    const st = { top: cfg.top || 'z1', bot: cfg.bot || 'v1', k: 0 };
    const topRow = H('div', { class: 'wbw-chips wbw-topsel', role: 'group', 'aria-label': T.e.top });
    const pickTop = (v) => { st.top = v; st.k = 0; if (st.bot === v) st.bot = null; paint(); };
    const counter = H('span', { class: 'wbw-step' });
    const bFirst = MC.fig.button(null, '⏮ ' + T.e.first, () => go(0));
    const bPrev = MC.fig.button(null, '← ' + T.e.prev, () => go(st.k - 1));
    const bNext = MC.fig.button(null, T.e.next + ' →', () => go(st.k + 1));
    const bAll = MC.fig.button(null, T.e.all + ' ⏭', () => go(99));
    fig.controls.append(H('div', { class: 'wbw-nav' }, bFirst, bPrev, bNext, bAll, counter));
    const look = H('div', { class: 'wbw-chips wbw-look' });
    const chain = H('div', { class: 'wbw-eq wbw-unfold', role: 'img', 'aria-label': T.e.aria });
    fig.plot.append(topRow, look, chain);
    // та же схема, что на рисунке 1: какие величины стоят в последней строке и какие уже заменены формулами
    const pic = graph(fig.plot, T.e.gAria, (id) => { if (id !== st.top) { st.bot = id; paint(); } });
    fig.plot.appendChild(legend([['top', T.e.legTop], ['hit', T.e.legHit], ['inl', T.e.legLine], ['next', T.e.legNext], ['repl', T.e.legRepl]]));
    const panel = H('div', { class: 'wbw-panel' });
    fig.readout.replaceWith(panel);
    el.addEventListener('keydown', (e) => {
      if (e.target.closest('input,textarea')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(st.k + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(st.k - 1); }
    });
    const go = (k) => { st.k = k; paint(); };
    const list = (ids) => ids.map((id) => '$' + BY[id].tex + '$').join(', ');

    function paint() {
      const steps = unfold(st.top);
      st.k = Math.max(0, Math.min(steps.length - 1, st.k));
      const k = st.k;
      const B = st.bot;
      topRow.replaceChildren(H('span', null, T.e.top + ':'), ...TOPS.map((id) => chip(id, pickTop, id === st.top ? 'on top' : '')));
      look.replaceChildren(H('span', null, T.e.look), ...IDS.filter((id) => id !== st.top).map((id) => chip(id, (x) => { st.bot = x; paint(); }, id === B ? 'on' : '')));
      // цепочка равенств: шаги 0…k, на последней строке вычисляемые буквы отмечены
      const rows = [];
      for (let i = 0; i <= k; i++) {
        const last = i === k;
        const mark = (id, computed) => {
          const t = BY[id].tex;
          if (id === B) return '\\textcolor{' + HIT + '}{' + t + '}';
          return computed && last ? '\\textcolor{' + NEXT + '}{' + t + '}' : t;
        };
        rows.push((i ? '' : BY[st.top].tex + ' ') + '&= ' + expandTex(st.top, steps[i].depth, mark));
      }
      chain.replaceChildren(recolor(texD('\\begin{aligned} ' + rows.join(' \\\\ ') + ' \\end{aligned}')));
      const seen = new Set([st.top]);
      for (let i = 0; i <= k; i++) steps[i].letters.forEach((x) => seen.add(x));
      const line = steps[k].letters;
      pic.draw({
        node: (id) => (id === st.top ? 'top' : id === B ? 'bot' : line.has(id) ? 'inl' : seen.has(id) ? 'repl' : 'off'),
        edge: (a, b) => (seen.has(a) && seen.has(b) && (b === st.top || !line.has(b)) ? 'on' : 'off'),
        sub: (id) => ({ text: num(BASE[id], 4) }),
      });
      counter.textContent = T.e.step(k, steps.length - 1);
      bFirst.disabled = bPrev.disabled = k === 0;
      bNext.disabled = bAll.disabled = k === steps.length - 1;

      const s = steps[k];
      const out = [H('p', null, rich(k ? T.e.lineK(k) : T.e.line0))];
      if (s.next.length) out.push(H('p', { class: 'wbw-kind' }, rich(T.e.nextL(list(s.next)))));
      if (s.given.length) out.push(H('p', { class: 'wbw-kind' }, rich(T.e.given(list(s.given)))));
      if (!s.next.length) out.push(H('p', { class: 'wbw-kind' }, rich(T.e.done)));
      if (B) {
        const at = appearsAt(st.top, B);
        const bt = BY[B].tex;
        const tt = BY[st.top].tex;
        const box = H('div', { class: 'wbw-pair' });
        if (at >= 0 && at <= k) {
          box.append(H('p', null, rich(T.e.found(bt, at, tt))));
          if (!leaf(B)) box.append(H('p', { class: 'wbw-kind' }, rich(T.e.gone(bt))));
          box.append(H('div', { class: 'wbw-eq' }, texD(pathTex(st.top, B, BASE))));
        } else if (at >= 0 || k < steps.length - 1) box.append(H('p', null, rich(T.e.notYet(bt))));
        else box.append(H('p', null, rich(T.e.never(bt, tt))), H('div', { class: 'wbw-eq' }, texD(dfrac(st.top, B) + ' = 0')));
        if (k === steps.length - 1 || (at >= 0 && at <= k)) {
          const moved = leaf(B) ? forward({ [B]: 100 }) : forward(null, { [B]: 100 });
          const same = Math.abs(moved[st.top] - BASE[st.top]) < 1e-12;
          const v = (x) => num(x, 4).replace(',', '{,}');
          const r = (x) => (Math.abs(x) < 5e-5 ? '\\approx 0' : '= ' + v(x));
          box.append(H('p', { class: 'wbw-nudge' }, rich(T.e.check(bt, v(BASE[B]), tt, r(BASE[st.top]), r(moved[st.top])) + ' ' + (same ? T.e.same : T.e.diff) + (leaf(B) ? '' : ' ' + T.e.pinned))));
        }
        out.push(box);
      }
      panel.replaceChildren(...out);
    }
    paint();
    if (!root.katex) MC.bus.on('mathready', paint);
  });

  /* ---------------------------------------- рисунок 3 ---------------------------------------- */
  MC.widget('wbw-backward', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.b.kicker, title: T.b.title });
    const g = BASE;
    const adj = backward(g);
    const n = STAGES.length + 2; // 0 — прямой проход, 1…6 — шаги обратного, 7 — итог
    let k = 0;
    const pic = graph(fig.plot, T.b.aria, null);
    fig.plot.appendChild(legend([['now', T.b.legNow], ['done', T.b.legDone]]));
    const counter = H('span', { class: 'wbw-step' });
    const bFirst = MC.fig.button(null, '⏮ ' + T.b.first, () => go(0));
    const bPrev = MC.fig.button(null, '← ' + T.b.prev, () => go(k - 1));
    const bNext = MC.fig.button(null, T.b.next + ' →', () => go(k + 1));
    fig.controls.append(H('div', { class: 'wbw-nav' }, bFirst, bPrev, bNext, counter));
    const panel = H('div', { class: 'wbw-panel' });
    fig.readout.replaceWith(panel);
    el.addEventListener('keydown', (e) => {
      if (e.target.closest('input,textarea')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(k + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(k - 1); }
    });

    const doneAt = {};
    STAGES.forEach((s, i) => s.forEach((id) => (doneAt[id] = i + 1)));

    /** Формула накопленной: \bar n = Σ \bar c · ∂c/∂n = числа = значение. */
    function adjTex(id) {
      if (id === 'L') return '\\bar L = 1';
      const cs = consumers(id);
      const sym = cs.map((c) => bar(c) + '\\cdot ' + BY[c].dtex[id]).join(' + ');
      const fx = (x) => (x < 0 ? '(' : '') + U.fixed(x, 4).replace(',', '{,}') + (x < 0 ? ')' : '');
      const nums = cs.map((c) => fx(adj[c]) + '\\cdot ' + tnum(local(c, id, g))).join(' + ');
      return bar(id) + ' = ' + sym + ' = ' + nums + ' = ' + U.fixed(adj[id], 4).replace(',', '{,}');
    }

    function go(i) {
      k = Math.max(0, Math.min(n - 1, i));
      const now = k >= 1 && k <= STAGES.length ? STAGES[k - 1] : [];
      pic.draw({
        node: (id) => (now.includes(id) ? 'now' : doneAt[id] && doneAt[id] < k ? 'done' : '') + (id === 'y' && doneAt.y <= k ? ' grey' : '') + (k === n - 1 && PARAMS.includes(id) ? ' top' : ''),
        edge: (a, b) => (now.includes(a) && doneAt[b] === k - 1 ? 'path' : doneAt[a] && doneAt[a] <= k && doneAt[b] && doneAt[b] <= k ? 'on' : ''),
        sub: (id) => (k === 0 || !doneAt[id] || doneAt[id] > k
          ? { text: num(g[id], 4) }
          : { text: '∂ ' + U.fixed(adj[id], 4), cls: 'adj' }),
      });
      counter.textContent = T.b.step(k + 1, n);
      bFirst.disabled = bPrev.disabled = k === 0;
      bNext.disabled = k === n - 1;
      const out = [];
      if (k < n - 1) {
        out.push(H('p', null, rich(T.b.stages[k])));
        if (now.length) out.push(H('div', { class: 'wbw-eqs' }, now.map((id) => H('div', { class: 'wbw-eq' + (id === 'y' ? ' grey' : '') }, texD(adjTex(id))))));
      } else {
        out.push(H('p', null, T.b.grad));
        out.push(H('div', { class: 'wbw-eq' }, texD('\\nabla_{\\theta} L = \\left(' + PARAMS.map((p) => '\\frac{\\partial L}{\\partial ' + BY[p].tex + '}').join(',\\ ') + '\\right)')));
        out.push(H('div', { class: 'wbw-eq' }, texD('= \\left(' + PARAMS.map((p) => U.fixed(adj[p], 4).replace(',', '{,}')).join(MC.lang === 'en' ? ',\\ ' : ';\\ ') + '\\right)')));
      }
      panel.replaceChildren(...out);
    }
    go(0);
    if (!root.katex) MC.bus.on('mathready', () => go(k));
  });
})(typeof window !== 'undefined' ? window : globalThis);

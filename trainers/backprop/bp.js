/* =====================================================================================
 * Тренажёр «Обратное распространение ошибки» (trainers/backprop): чистая логика без DOM — MC.bpTrainer._pure.
 *
 * Пять форматов задач, как в уроках 8.1–8.4:
 *   graph     — вычислительный граф (урок 8.1): прямой проход, затем узел за узлом — местные производные
 *               ∂c/∂v и сопряжённые v̄ = Σ c̄·∂c/∂v, в конце — частные производные по входам;
 *   neuron    — обучение одного нейрона (уроки 8.1, 8.3): z = wx + b, a = φ(z), потери L; δ = ∂L/∂z,
 *               ∂L/∂w = δx, ∂L/∂b = δ; шаг спуска w₁ = w₀ + (−η·∂L/∂w) и потери после шага;
 *   layer     — линейный слой (урок 8.2): z = Wx + b (и a = φ(z)), по пришедшему сверху ā или z̄ найти
 *               z̄ = ā ⊙ φ′(z), W̄ = z̄xᵀ, b̄ = z̄, x̄ = Wᵀz̄ и форму W̄;
 *   mlp       — сеть 2–2–1 или 2–2–2 (урок 8.3): прямой проход, δ² = ∂L/∂z², градиенты второго слоя,
 *               δ¹ = (W²)ᵀδ² ⊙ φ′(z¹), градиенты первого слоя и (по условию) шаг спуска;
 *   gradcheck — проверка градиента (урок 8.4): f(θ ± h), центральная разность ĝ, относительная ошибка r,
 *               вердикт «верен / ошибка» и верный градиент с причиной ошибки коллеги.
 *
 * Каждое число задачи — величина «ленты» (tape): имя для выражений (z0, abar, gW2_11), TeX, точное значение,
 * формула через имена (src — у «Подробно» и «Кратко» своя) и типичные ошибки. Отсюда всё остальное:
 *   — ответ ученика — число или выражение через имена (контекст шага: данные условия, числа прошлых шагов,
 *     поля этого шага выше), принимается точно или с точностью до записанного округления;
 *   — округлённое число ученика переносится дальше: каждое следующее поле проверяется и от его чисел (carried);
 *   — вторая подсказка — та же формула с подставленными числами, без результата; справка поля — «В этой задаче».
 * Шаги обучения нейрона и сети можно продолжать сверх условия («Создать следующий шаг», st.more).
 * Числа задачи считает тренажёр (движок MC.backprop урока 8.1): ИИ присылает только условие и свои ответы,
 * их сверяет validate. Проверка — tests/js/bptrainer.test.js.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  /*
   * Ядро — фабрика make(CFG): каждый тренажёр на нём — свой экземпляр. Без CFG — тренажёр «Обратное
   * распространение» (MC.bpTrainer._pure). CFG: id, kinds (форматы), arch — плагины-архитектуры {kind: plugin}
   * (тренажёр «Нейронная сеть», MC.nnArch), tables — дополнения текстов по языкам, schema, system, req,
   * defaultOrder, bank() — встроенный набор, shareTag, backupFormat. Плагин: build(p, D, U, K) — шаги ленты,
   * statement, explain, howto, validate, raw, answers, more, summary, moreNote, tables (STR, WRONG, NUDGE, INTRO,
   * HINT, FHELP, VERR, CAT_OF…). K — помощники ядра (Q, giv, ntex, ACTDEF…).
   */
  function make(CFG) {
  CFG = CFG || {};
  const EXT = CFG.arch || {};
  const ext = (p) => (p && EXT[p.kind]) || null;
  const ID = CFG.id || 'backprop';
  const E = () => MC.expr;
  const BP = () => MC.backprop;
  const KINDS = CFG.kinds || ['graph', 'neuron', 'layer', 'mlp', 'gradcheck'];
  const MODES = ['guided', 'free'];
  const CAUSES = ['none', 'sign', 'path', 'local'];
  const ACTS = ['id', 'relu', 'sig', 'tanh'];
  const GRAPH_OPS = ['add', 'sub', 'mul', 'div', 'sq', 'exp', 'ln', 'sig', 'tanh', 'relu', 'max', 'sin', 'cos', 'hsd', 'bce'];
  const pickL = (d, lang) => (d && typeof d === 'object' && !Array.isArray(d) ? (d[lang] !== undefined ? d[lang] : d.ru) : d);

  /* =================================================================================
   * Числа: текст и TeX по правилам языка (ru, uz — запятая, en — точка)
   * ================================================================================= */
  function plain(x, d = 5) {
    let s = String(Number((+x).toFixed(d)));
    if (s === '-0') s = '0';
    return s;
  }
  function sci(x) {
    const a = Math.abs(x);
    // шум вычислений (1,1·10⁻¹⁶ вместо нуля) показываем нулём
    if (a < 1e-14) return null;
    if (!(a >= 1e6 || (a > 0 && a < 1e-4 && Number(x.toFixed(4)) === 0))) return null;
    const e = Math.floor(Math.log10(a));
    const m = Number((x / Math.pow(10, e)).toFixed(3));
    return { m, e };
  }
  const num = (x, lang, d = 5) => {
    if (!Number.isFinite(x)) return x > 0 ? '∞' : x < 0 ? '−∞' : '—';
    const sc = sci(x);
    const fix = (s) => s.replace('-', '−').replace('.', lang === 'en' ? '.' : ',');
    return sc ? fix(String(sc.m)) + '·10^' + String(sc.e).replace('-', '−') : fix(plain(x, d));
  };
  const ntex = (x, lang, d = 5) => {
    if (!Number.isFinite(x)) return x > 0 ? '\\infty' : '-\\infty';
    const sc = sci(x);
    const fix = (s) => s.replace('.', lang === 'en' ? '.' : '{,}');
    return sc ? fix(String(sc.m)) + '\\cdot 10^{' + sc.e + '}' : fix(plain(x, d));
  };
  const pn = (x, lang, d = 5) => (x <= -1e-14 && Number.isFinite(x) ? '(' + ntex(x, lang, d) + ')' : ntex(x, lang, d));
  /** Квадрат записанного числа: у отрицательных и у 1,2·10⁻⁵ основание — в скобках (10^{-5}^{2} KaTeX не строит). */
  const sqTex = (base) => (/10\^/.test(base) && base[0] !== '(' ? '(' + base + ')' : base) + '^{2}';
  const finite = (x) => typeof x === 'number' && Number.isFinite(x);
  const sep = (lang) => (lang === 'en' ? ',\\ ' : ';\\ ');
  const vtex = (v, lang, d = 4) => '\\begin{pmatrix}' + v.map((a) => ntex(a, lang, d)).join(' \\\\ ') + '\\end{pmatrix}';
  const mtex = (M, lang, d = 4) => '\\begin{pmatrix}' + M.map((r) => r.map((a) => ntex(a, lang, d)).join(' & ')).join(' \\\\ ') + '\\end{pmatrix}';
  const sig = (u) => 1 / (1 + Math.exp(-u));

  /* =================================================================================
   * Действия узлов графа: запись (TeX), формула через имена (src), местные производные, типичные ошибки
   * a, b — имена входов (в TeX — те же буквы), n — имя самого узла, va, vb — значения входов, vn — значение узла.
   * relu и max: формула — по ветви, которую выбрали числа задачи (на изломе задач нет).
   * ================================================================================= */
  const OPDEF = {
    add: { n: 2, tex: (a, b) => a + ' + ' + b, src: (a, b) => a + ' + ' + b, dsrc: () => ['1', '1'], dtex: () => ['1', '1'] },
    sub: { n: 2, tex: (a, b) => a + ' - ' + b, src: (a, b) => a + ' - ' + b, dsrc: () => ['1', '-1'], dtex: () => ['1', '-1'], fw: (va, vb) => [{ v: vb - va, why: 'order' }], dw: [[], [{ v: 1, why: 'subSign' }]] },
    mul: {
      n: 2, tex: (a, b) => a + ' \\cdot ' + b, src: (a, b) => a + '*' + b, dsrc: (a, b) => [b, a], dtex: (a, b) => [b, a],
      dwv: (va, vb) => [[{ v: va, why: 'mulSwap' }], [{ v: vb, why: 'mulSwap' }]],
    },
    div: {
      n: 2, tex: (a, b) => '\\frac{' + a + '}{' + b + '}', src: (a, b) => a + '/' + b, dsrc: (a, b) => ['1/' + b, '-' + a + '/' + b + '^2'],
      dtex: (a, b) => ['\\frac{1}{' + b + '}', '-\\frac{' + a + '}{' + b + '^{2}}'], fw: (va, vb) => [{ v: vb / va, why: 'order' }],
      dwv: (va, vb) => [[], [{ v: va / (vb * vb), why: 'divSign' }]],
    },
    sq: { n: 1, tex: (a) => a + '^{2}', src: (a) => a + '^2', dsrc: (a) => ['2*' + a], dtex: (a) => ['2' + a], fw: (va) => [{ v: 2 * va, why: 'sqTwice' }], dwv: (va) => [[{ v: va, why: 'sqHalf' }]] },
    exp: { n: 1, tex: (a) => 'e^{' + a + '}', src: (a) => 'exp(' + a + ')', dsrc: (a, b, n) => [n], dtex: (a, b, n) => [n] },
    ln: { n: 1, tex: (a) => '\\ln ' + a, src: (a) => 'ln(' + a + ')', dsrc: (a) => ['1/' + a], dtex: (a) => ['\\frac{1}{' + a + '}'], dwv: (va) => [[{ v: va, why: 'lnSelf' }]] },
    sig: {
      n: 1, tex: (a) => '\\sigma(' + a + ')', src: (a) => 'sigma(' + a + ')', dsrc: (a, b, n) => [n + '*(1 - ' + n + ')'], dtex: (a, b, n) => [n + '(1 - ' + n + ')'],
      fw: (va) => [{ v: va, why: 'noAct' }], dwv: (va) => [[{ v: sig(va), why: 'sigSelf' }]],
    },
    tanh: {
      n: 1, tex: (a) => '\\tanh ' + a, src: (a) => 'tanh(' + a + ')', dsrc: (a, b, n) => ['1 - ' + n + '^2'], dtex: (a, b, n) => ['1 - ' + n + '^{2}'],
      fw: (va) => [{ v: va, why: 'noAct' }], dwv: (va) => [[{ v: Math.tanh(va), why: 'tanhSelf' }]],
    },
    relu: {
      n: 1, tex: (a) => '\\max(0,\\ ' + a + ')', src: (a, b, n, va) => (va > 0 ? a : '0'), dsrc: (a, b, n, va) => [va > 0 ? '1' : '0'], dtex: (a) => ['[\\,' + a + ' > 0\\,]'],
      fw: (va) => [{ v: va, why: 'noAct' }],
    },
    max: {
      n: 2, tex: (a, b) => '\\max(' + a + ',\\ ' + b + ')', src: (a, b, n, va, vb) => (va >= vb ? a : b),
      dsrc: (a, b, n, va, vb) => (va >= vb ? ['1', '0'] : ['0', '1']), dtex: (a, b) => ['[\\,' + a + ' \\ge ' + b + '\\,]', '[\\,' + b + ' > ' + a + '\\,]'],
      dwv: (va, vb) => [[{ v: va >= vb ? 0 : 1, why: 'maxRoute' }], [{ v: va >= vb ? 1 : 0, why: 'maxRoute' }]],
    },
    sin: { n: 1, tex: (a) => '\\sin ' + a, src: (a) => 'sin(' + a + ')', dsrc: (a) => ['cos(' + a + ')'], dtex: (a) => ['\\cos ' + a], dwv: (va) => [[{ v: Math.sin(va), why: 'trigSelf' }]] },
    cos: { n: 1, tex: (a) => '\\cos ' + a, src: (a) => 'cos(' + a + ')', dsrc: (a) => ['-sin(' + a + ')'], dtex: (a) => ['-\\sin ' + a], dwv: (va) => [[{ v: Math.sin(va), why: 'trigSign' }]] },
    hsd: {
      n: 2, tex: (a, b) => '\\tfrac12(' + a + ' - ' + b + ')^{2}', src: (a, b) => '1/2*(' + a + ' - ' + b + ')^2', dsrc: (a, b) => [a + ' - ' + b, b + ' - ' + a],
      dtex: (a, b) => [a + ' - ' + b, b + ' - ' + a], fw: (va, vb) => [{ v: (va - vb) ** 2, why: 'half' }],
    },
    bce: {
      n: 2, tex: (a, b) => '-\\bigl(' + b + '\\ln ' + a + ' + (1 - ' + b + ')\\ln(1 - ' + a + ')\\bigr)', src: (a, b) => '-(' + b + '*ln(' + a + ') + (1 - ' + b + ')*ln(1 - ' + a + '))',
      dsrc: (a, b) => ['(' + a + ' - ' + b + ')/(' + a + '*(1 - ' + a + '))', 'ln((1 - ' + a + ')/' + a + ')'],
      dtex: (a, b) => ['\\frac{' + a + ' - ' + b + '}{' + a + '(1 - ' + a + ')}', '\\ln\\frac{1 - ' + a + '}{' + a + '}'],
    },
  };
  /** Запись функции графа одним выражением (через входы); sub — замена входов выражениями: {x: '(x + h)'}. */
  function exprOf(spec, sub = {}) {
    const by = {};
    for (const [id] of spec.inputs) by[id] = sub[id] || id;
    for (const [id, op, ins] of spec.nodes) {
      const a = ins.map((i) => '(' + by[i] + ')');
      let s;
      if (op === 'relu') s = '(' + a[0] + ' + abs(' + a[0] + '))/2';
      else if (op === 'max') s = '(' + a[0] + ' + ' + a[1] + ' + abs(' + a[0] + ' - ' + a[1] + '))/2';
      else s = OPDEF[op].src(a[0], a[1], '(' + id + ')', 0, 0);
      by[id] = s;
    }
    return by[spec.nodes[spec.nodes.length - 1][0]];
  }
  /** Запись функции графа в TeX одним выражением (через входы). */
  function texOf(spec) {
    const by = {};
    const prec = {};
    for (const [id] of spec.inputs) {
      by[id] = id;
      prec[id] = 9;
    }
    const P = { add: 1, sub: 1, mul: 2, div: 9, sq: 8, exp: 9, ln: 7, sig: 9, tanh: 7, relu: 9, max: 9, sin: 7, cos: 7, hsd: 9, bce: 9 };
    const wrap = (id, need) => (prec[id] < need ? '\\left(' + by[id] + '\\right)' : by[id]);
    for (const [id, op, ins] of spec.nodes) {
      let a;
      let b;
      if (op === 'add') [a, b] = [by[ins[0]], by[ins[1]]];
      else if (op === 'sub') [a, b] = [by[ins[0]], wrap(ins[1], 2)];
      else if (op === 'mul') [a, b] = [wrap(ins[0], 2), wrap(ins[1], 2)];
      else if (op === 'sq') a = wrap(ins[0], 9);
      else if (['ln', 'tanh', 'sin', 'cos'].includes(op)) a = wrap(ins[0], 9);
      else [a, b] = [by[ins[0]], by[ins[1]]];
      by[id] = op === 'sq' ? a + '^{2}' : OPDEF[op].tex(a, b);
      prec[id] = P[op];
    }
    return by[spec.nodes[spec.nodes.length - 1][0]];
  }

  /* =================================================================================
   * Активации нейрона, слоя и сети
   * ================================================================================= */
  const ACTDEF = {
    sig: { f: sig, d: (z) => sig(z) * (1 - sig(z)), tex: (z) => '\\sigma(' + z + ')', src: (z) => 'sigma(' + z + ')', dsrc: (z, a) => a + '*(1 - ' + a + ')', dtex: (z, a) => a + '(1 - ' + a + ')', ptex: (z) => "\\sigma'(" + z + ')', name: '\\sigma' },
    tanh: { f: Math.tanh, d: (z) => 1 - Math.tanh(z) ** 2, tex: (z) => '\\tanh ' + z, src: (z) => 'tanh(' + z + ')', dsrc: (z, a) => '1 - ' + a + '^2', dtex: (z, a) => '1 - ' + a + '^{2}', ptex: (z) => "\\tanh'(" + z + ')', name: '\\tanh' },
    relu: {
      f: (z) => (z > 0 ? z : 0), d: (z) => (z > 0 ? 1 : 0), tex: (z) => '\\max(0,\\ ' + z + ')', src: (z, vz) => (vz > 0 ? z : '0'), dsrc: (z, a, vz) => (vz > 0 ? '1' : '0'),
      dtex: (z) => '[\\,' + z + ' > 0\\,]', ptex: (z) => "\\operatorname{ReLU}'(" + z + ')', name: '\\operatorname{ReLU}',
    },
    id: { f: (z) => z, d: () => 1, tex: (z) => z, src: (z) => z, dsrc: () => '1', dtex: () => '1', ptex: () => '1', name: '' },
  };
  const BP_ACT = { sig: 'sigmoid', tanh: 'tanh', relu: 'relu' };

  /* =================================================================================
   * Тексты
   * ================================================================================= */
  const STR = {
    ru: {
      title: 'Обратное распространение',
      summary: 'Тренажёр: прямой и обратный проход по вычислительному графу, обучение нейрона, градиенты линейного слоя и сети, проверка градиента; задачи составляет ИИ, каждое число проверяет тренажёр.',
      kinds: { graph: 'Вычислительный граф', neuron: 'Обучение нейрона', layer: 'Линейный слой', mlp: 'Сеть из двух слоёв', gradcheck: 'Проверка градиента' },
      kindsDesc: {
        graph: 'Прямой проход по узлам, затем сопряжённые $\\bar v = \\sum \\bar c\\,\\frac{\\partial c}{\\partial v}$ от выхода к входам.',
        neuron: '$z = wx + b$, $a = \\varphi(z)$, $\\delta = \\frac{\\partial L}{\\partial z}$ и шаг $w_1 = w_0 + (-\\eta\\,\\frac{\\partial L}{\\partial w})$.',
        layer: 'По $\\bar a$ или $\\bar z$ сверху найти $\\bar z$, $\\bar W = \\bar z\\,x^{\\mathsf T}$, $\\bar b$, $\\bar x = W^{\\mathsf T}\\bar z$.',
        mlp: 'Сеть 2–2–1 или 2–2–2: $\\delta^2$, $\\delta^1 = (W^2)^{\\mathsf T}\\delta^2 \\odot \\varphi\'(z^1)$, градиенты всех весов.',
        gradcheck: 'Центральная разность, относительная ошибка $r$ и поиск ошибки в обратном проходе коллеги.',
      },
      levels: [
        { name: 'Простой', desc: 'Целые числа: графы из сложений, умножений, квадратов и max; линейный нейрон; слой без активации.' },
        { name: 'Средний', desc: 'Сигмоида и tanh, развилки в графе, перекрёстная энтропия, ReLU в слое, сеть 2–2–1, проверка градиента.' },
        { name: 'Сложный', desc: 'Сеть 2–2–2 с softmax и шагом спуска, несколько шагов обучения, слой с сигмоидой, поиск причины ошибки.' },
      ],
      modes: { guided: 'Подробно', free: 'Кратко' },
      modesHint: { guided: 'каждое промежуточное число отдельно: местные производные, $\\varphi\'(z)$, сдвиги параметров', free: 'только главные числа: значения, сопряжённые, градиенты и новые параметры' },
      verdicts: { ok: 'градиент коллеги верен (расхождение — погрешность разности)', bug: 'в обратном проходе коллеги ошибка' },
      causes: { none: 'ошибки нет', sign: 'перепутан знак', path: 'на развилке вклады не сложены (= вместо +=)', local: 'пропущена местная производная нелинейного узла' },
      yes: 'да', no: 'нет',
      ok: 'Верно.', approx: (v) => 'Верно с точностью до округления; точно: ' + v + '.', carried: 'Верно для ваших округлённых чисел выше.', coarse: 'Округлено слишком грубо: число маленькое, и осталось меньше двух значащих цифр. Запишите точнее — например, 0,0042, а не 0,004.',
      wrong: 'Неверно.', empty: 'Впишите ответ.', needNum: 'Нужно число: например, 0,25, −3, 1/6 или sqrt(2).',
      relOk: 'Верно: расхождение того же порядка, что погрешность центральной разности.',
      // шаги
      st: {
        fw: 'Прямой проход', bwNode: (v) => 'Узел $' + v + '$: сопряжённое $\\bar ' + v + '$', grad: 'Градиент по входам',
        nfw: (t) => (t ? 'Прямой проход с $w_{' + t + '}$, $b_{' + t + '}$' : 'Прямой проход'), nbw: (t) => 'Обратный проход' + (t ? ' (шаг ' + (t + 1) + ')' : ''), nup: (t) => 'Шаг спуска ' + (t + 1),
        lfw: 'Прямой проход слоя', lact: 'Через функцию активации: $\\bar z$', lgw: 'Градиенты весов и сдвигов', lgx: 'Градиент по входу $\\bar x$',
        mfw: (t) => (t ? 'Прямой проход после шага ' + t : 'Прямой проход'), mout: (t) => 'Ошибка выхода $\\delta^2$' + (t ? ' (шаг ' + (t + 1) + ')' : ''), mg2: (t) => 'Градиенты второго слоя' + (t ? ' (шаг ' + (t + 1) + ')' : ''),
        md1: (t) => 'Ошибка скрытого слоя $\\delta^1$' + (t ? ' (шаг ' + (t + 1) + ')' : ''), mg1: (t) => 'Градиенты первого слоя' + (t ? ' (шаг ' + (t + 1) + ')' : ''), mup: (t) => 'Шаг спуска ' + (t + 1),
        cplus: 'Значения в сдвинутых точках', cnum: 'Центральная разность', crel: 'Относительная ошибка', cverd: 'Вердикт', cdiag: 'Верный градиент и причина',
      },
      shape: 'форма',
      done: 'Задача решена.', doneShown: 'Задача разобрана — часть ответов показал тренажёр.',
      moreNote: (n) => 'По условию — ' + (n === 1 ? '1 шаг обучения' : n + ' шага обучения') + '. Хотите дальше — создайте следующий шаг: обратный проход, сдвиг параметров $w_{t+1} = w_t + (-\\eta\\,\\frac{\\partial L}{\\partial w})$ и потери после него. Он проверяется так же, а на звёзды не влияет.',
      moreNote0: 'По условию — один прямой и обратный проход. Хотите обучать дальше — создайте следующий шаг: сдвиг всех параметров $\\theta_{t+1} = \\theta_t + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$ и прямой проход после него. На звёзды он не влияет.',
    },
    en: {
      title: 'Backpropagation',
      summary: 'Practice: forward and backward passes through a computational graph, training a neuron, gradients of a linear layer and of a network, gradient checking; the AI writes the problems, the trainer checks every number.',
      kinds: { graph: 'Computational graph', neuron: 'Training a neuron', layer: 'Linear layer', mlp: 'Two-layer network', gradcheck: 'Gradient check' },
      kindsDesc: {
        graph: 'A forward pass through the nodes, then the adjoints $\\bar v = \\sum \\bar c\\,\\frac{\\partial c}{\\partial v}$ from the output back to the inputs.',
        neuron: '$z = wx + b$, $a = \\varphi(z)$, $\\delta = \\frac{\\partial L}{\\partial z}$ and the step $w_1 = w_0 + (-\\eta\\,\\frac{\\partial L}{\\partial w})$.',
        layer: 'From $\\bar a$ or $\\bar z$ coming from above find $\\bar z$, $\\bar W = \\bar z\\,x^{\\mathsf T}$, $\\bar b$, $\\bar x = W^{\\mathsf T}\\bar z$.',
        mlp: 'A 2–2–1 or 2–2–2 network: $\\delta^2$, $\\delta^1 = (W^2)^{\\mathsf T}\\delta^2 \\odot \\varphi\'(z^1)$, the gradients of all weights.',
        gradcheck: 'The central difference, the relative error $r$ and finding the bug in a colleague’s backward pass.',
      },
      levels: [
        { name: 'Easy', desc: 'Integers: graphs of sums, products, squares and max; a linear neuron; a layer without activation.' },
        { name: 'Medium', desc: 'Sigmoid and tanh, forks in the graph, cross-entropy, ReLU in a layer, a 2–2–1 network, gradient checking.' },
        { name: 'Hard', desc: 'A 2–2–2 network with softmax and a descent step, several training steps, a layer with a sigmoid, finding the cause of a bug.' },
      ],
      modes: { guided: 'Step by step', free: 'Compact' },
      modesHint: { guided: 'every intermediate number separately: local derivatives, $\\varphi\'(z)$, parameter shifts', free: 'only the main numbers: values, adjoints, gradients and new parameters' },
      verdicts: { ok: 'the colleague’s gradient is correct (the gap is the error of the difference)', bug: 'the colleague’s backward pass has a bug' },
      causes: { none: 'no bug', sign: 'the sign is flipped', path: 'contributions at a fork are not added (= instead of +=)', local: 'the local derivative of a nonlinear node is missing' },
      yes: 'yes', no: 'no',
      ok: 'Correct.', approx: (v) => 'Correct up to rounding; exactly: ' + v + '.', carried: 'Correct for your rounded numbers above.', coarse: 'Rounded too coarsely: the number is small, and fewer than two significant digits are left. Write it more precisely — for example, 0.0042 rather than 0.004.',
      wrong: 'Not correct.', empty: 'Enter an answer.', needNum: 'A number is needed: for example 0.25, −3, 1/6 or sqrt(2).',
      relOk: 'Correct: the gap is of the same order as the error of the central difference.',
      st: {
        fw: 'Forward pass', bwNode: (v) => 'Node $' + v + '$: the adjoint $\\bar ' + v + '$', grad: 'The gradient with respect to the inputs',
        nfw: (t) => (t ? 'Forward pass with $w_{' + t + '}$, $b_{' + t + '}$' : 'Forward pass'), nbw: (t) => 'Backward pass' + (t ? ' (step ' + (t + 1) + ')' : ''), nup: (t) => 'Descent step ' + (t + 1),
        lfw: 'Forward pass of the layer', lact: 'Through the activation: $\\bar z$', lgw: 'Gradients of the weights and biases', lgx: 'The gradient with respect to the input $\\bar x$',
        mfw: (t) => (t ? 'Forward pass after step ' + t : 'Forward pass'), mout: (t) => 'Output error $\\delta^2$' + (t ? ' (step ' + (t + 1) + ')' : ''), mg2: (t) => 'Gradients of the second layer' + (t ? ' (step ' + (t + 1) + ')' : ''),
        md1: (t) => 'Hidden-layer error $\\delta^1$' + (t ? ' (step ' + (t + 1) + ')' : ''), mg1: (t) => 'Gradients of the first layer' + (t ? ' (step ' + (t + 1) + ')' : ''), mup: (t) => 'Descent step ' + (t + 1),
        cplus: 'Values at the shifted points', cnum: 'The central difference', crel: 'The relative error', cverd: 'Verdict', cdiag: 'The correct gradient and the cause',
      },
      shape: 'shape',
      done: 'Problem solved.', doneShown: 'Problem worked through — the trainer showed some of the answers.',
      moreNote: (n) => 'The problem asks for ' + (n === 1 ? '1 training step' : n + ' training steps') + '. Want to go further? Create the next step: a backward pass, the parameter shift $w_{t+1} = w_t + (-\\eta\\,\\frac{\\partial L}{\\partial w})$ and the loss after it. It is checked the same way and does not affect the stars.',
      moreNote0: 'The problem asks for one forward and one backward pass. Want to keep training? Create the next step: the shift of all parameters $\\theta_{t+1} = \\theta_t + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$ and the forward pass after it. It does not affect the stars.',
    },
    uz: {
      title: 'Xatoni teskari tarqatish',
      summary: 'Mashq: hisoblash grafi bo‘yicha to‘g‘ri va teskari o‘tish, neyronni o‘qitish, chiziqli qatlam va tarmoq gradiyentlari, gradiyentni tekshirish; masalalarni AI tuzadi, har bir sonni mashq tekshiradi.',
      kinds: { graph: 'Hisoblash grafi', neuron: 'Neyronni o‘qitish', layer: 'Chiziqli qatlam', mlp: 'Ikki qatlamli tarmoq', gradcheck: 'Gradiyentni tekshirish' },
      kindsDesc: {
        graph: 'Tugunlar bo‘yicha to‘g‘ri o‘tish, keyin chiqishdan kirishlarga qarab qo‘shmalar $\\bar v = \\sum \\bar c\\,\\frac{\\partial c}{\\partial v}$.',
        neuron: '$z = wx + b$, $a = \\varphi(z)$, $\\delta = \\frac{\\partial L}{\\partial z}$ va $w_1 = w_0 + (-\\eta\\,\\frac{\\partial L}{\\partial w})$ qadam.',
        layer: 'Yuqoridan kelgan $\\bar a$ yoki $\\bar z$ bo‘yicha $\\bar z$, $\\bar W = \\bar z\\,x^{\\mathsf T}$, $\\bar b$, $\\bar x = W^{\\mathsf T}\\bar z$ ni topish.',
        mlp: '2–2–1 yoki 2–2–2 tarmoq: $\\delta^2$, $\\delta^1 = (W^2)^{\\mathsf T}\\delta^2 \\odot \\varphi\'(z^1)$, barcha og‘irliklar gradiyentlari.',
        gradcheck: 'Markaziy ayirma, $r$ nisbiy xato va hamkasbning teskari o‘tishidagi xatoni topish.',
      },
      levels: [
        { name: 'Oson', desc: 'Butun sonlar: qo‘shish, ko‘paytirish, kvadrat va max dan iborat graflar; chiziqli neyron; aktivatsiyasiz qatlam.' },
        { name: 'O‘rta', desc: 'Sigmoida va tanh, grafdagi tarmoqlanishlar, kross-entropiya, qatlamda ReLU, 2–2–1 tarmoq, gradiyentni tekshirish.' },
        { name: 'Qiyin', desc: 'Softmax va tushish qadami bilan 2–2–2 tarmoq, bir necha o‘qitish qadami, sigmoidali qatlam, xato sababini topish.' },
      ],
      modes: { guided: 'Batafsil', free: 'Qisqa' },
      modesHint: { guided: 'har bir oraliq son alohida: mahalliy hosilalar, $\\varphi\'(z)$, parametrlar siljishi', free: 'faqat asosiy sonlar: qiymatlar, qo‘shmalar, gradiyentlar va yangi parametrlar' },
      verdicts: { ok: 'hamkasb gradiyenti to‘g‘ri (farq — ayirma xatoligi)', bug: 'hamkasbning teskari o‘tishida xato bor' },
      causes: { none: 'xato yo‘q', sign: 'ishora adashtirilgan', path: 'tarmoqlanishda hissalar qo‘shilmagan (+= o‘rniga =)', local: 'chiziqli bo‘lmagan tugunning mahalliy hosilasi tushib qolgan' },
      yes: 'ha', no: 'yo‘q',
      ok: 'To‘g‘ri.', approx: (v) => 'Yaxlitlash aniqligida to‘g‘ri; aniq qiymat: ' + v + '.', carried: 'Yuqoridagi yaxlitlangan sonlaringiz uchun to‘g‘ri.', coarse: 'Juda qo‘pol yaxlitlangan: son kichik, unda ikkitadan kam qiymatli raqam qolgan. Aniqroq yozing — masalan, 0,004 emas, 0,0042.',
      wrong: 'Noto‘g‘ri.', empty: 'Javobni yozing.', needNum: 'Son kerak: masalan, 0,25, −3, 1/6 yoki sqrt(2).',
      relOk: 'To‘g‘ri: farq markaziy ayirma xatoligi bilan bir tartibda.',
      st: {
        fw: 'To‘g‘ri o‘tish', bwNode: (v) => '$' + v + '$ tugun: $\\bar ' + v + '$ qo‘shma', grad: 'Kirishlar bo‘yicha gradiyent',
        nfw: (t) => (t ? '$w_{' + t + '}$, $b_{' + t + '}$ bilan to‘g‘ri o‘tish' : 'To‘g‘ri o‘tish'), nbw: (t) => 'Teskari o‘tish' + (t ? ' (' + (t + 1) + '-qadam)' : ''), nup: (t) => (t + 1) + '-tushish qadami',
        lfw: 'Qatlamning to‘g‘ri o‘tishi', lact: 'Aktivatsiya orqali: $\\bar z$', lgw: 'Og‘irliklar va siljishlar gradiyentlari', lgx: 'Kirish bo‘yicha gradiyent $\\bar x$',
        mfw: (t) => (t ? t + '-qadamdan keyingi to‘g‘ri o‘tish' : 'To‘g‘ri o‘tish'), mout: (t) => 'Chiqish xatosi $\\delta^2$' + (t ? ' (' + (t + 1) + '-qadam)' : ''), mg2: (t) => 'Ikkinchi qatlam gradiyentlari' + (t ? ' (' + (t + 1) + '-qadam)' : ''),
        md1: (t) => 'Yashirin qatlam xatosi $\\delta^1$' + (t ? ' (' + (t + 1) + '-qadam)' : ''), mg1: (t) => 'Birinchi qatlam gradiyentlari' + (t ? ' (' + (t + 1) + '-qadam)' : ''), mup: (t) => (t + 1) + '-tushish qadami',
        cplus: 'Siljitilgan nuqtalardagi qiymatlar', cnum: 'Markaziy ayirma', crel: 'Nisbiy xato', cverd: 'Xulosa', cdiag: 'To‘g‘ri gradiyent va sabab',
      },
      shape: 'shakl',
      done: 'Masala yechildi.', doneShown: 'Masala tahlil qilindi — javoblarning bir qismini mashq ko‘rsatdi.',
      moreNote: (n) => 'Shart bo‘yicha — ' + n + ' ta o‘qitish qadami. Davom etmoqchimisiz — keyingi qadamni yarating: teskari o‘tish, parametrlar siljishi $w_{t+1} = w_t + (-\\eta\\,\\frac{\\partial L}{\\partial w})$ va undan keyingi yo‘qotish. U xuddi shunday tekshiriladi, yulduzlarga ta’sir qilmaydi.',
      moreNote0: 'Shart bo‘yicha — bitta to‘g‘ri va bitta teskari o‘tish. O‘qitishni davom ettirmoqchimisiz — keyingi qadamni yarating: barcha parametrlar siljishi $\\theta_{t+1} = \\theta_t + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$ va undan keyingi to‘g‘ri o‘tish. Yulduzlarga ta’sir qilmaydi.',
    },
  };
  const S = (lang) => STR[lang] || STR.ru;

  /* =================================================================================
   * Лента задачи: величины, шаги, данные условия
   * ================================================================================= */
  /** Величина ленты. o: role, help, src, srcFree, tex, texFree, guided, wrongs, tol, type, options. */
  const Q = (name, lhs, value, o = {}) => Object.assign({ key: name, name, lhs, value, type: 'num', role: o.role || 'x', help: o.help || o.role || 'x', wrongs: [] }, o);
  const giv = (name, tex, value) => ({ name, tex, value });

  /** Шаги и данные формата graph (и основа gradcheck): прямой проход и узлы обратного прохода. */
  function graphRun(spec) {
    return BP().run({ inputs: spec.inputs.map(([id, v]) => [id, v, -3, 3]), nodes: spec.nodes });
  }
  function buildGraph(p, D) {
    const spec = p.graph;
    const G = graphRun(spec);
    D.G = G;
    D.spec = spec;
    const out = G.out;
    spec.inputs.forEach(([id, v]) => D.given.push(giv(id, id, v)));
    D.given.push(giv(out.id + 'bar', '\\bar ' + out.id, 1));
    const vals = (n) => n.in.map((i) => G.by[i].val);
    // прямой проход
    const fw = G.ops.map((n) => {
      const def = OPDEF[n.op];
      const xs = vals(n);
      const src = def.src(n.in[0], n.in[1], n.id, xs[0], xs[1]);
      const wr = (def.fw ? def.fw(xs[0], xs[1]) : []).filter((w) => finite(w.v) && Math.abs(w.v - n.val) > 1e-9);
      return Q(n.id, n.id, n.val, { role: 'node', help: 'node', src, tex: def.tex(n.in[0], n.in[1]), wrongs: wr, op: n.op });
    });
    D.steps.push({ key: 'fw', type: 'graph.fw', title: (L) => L.st.fw, fields: fw });
    // обратный проход: узлы от выхода к входам, затем входы
    const cons = (v) => G.ops.filter((c) => c.in.includes(v.id)).map((c) => ({ c, k: c.in.indexOf(v.id) }));
    const bar = (c) => c.id + 'bar';
    const fieldsOf = (v) => {
      const list = cons(v);
      const locs = list.map(({ c, k }) => {
        const def = OPDEF[c.op];
        const xs = vals(c);
        const dsrc = def.dsrc(c.in[0], c.in[1], c.id, xs[0], xs[1])[k];
        const dtex = def.dtex(c.in[0], c.in[1], c.id)[k];
        const wv = def.dwv ? def.dwv(xs[0], xs[1])[k] : def.dw ? def.dw[k] : [];
        const wr = (wv || []).filter((w) => finite(w.v) && Math.abs(w.v - c.local[k]) > 1e-9);
        return Q('d' + c.id + 'd' + v.id, '\\frac{\\partial ' + c.id + '}{\\partial ' + v.id + '}', c.local[k], { role: 'loc', help: 'loc', guided: true, src: dsrc, tex: dtex, wrongs: wr, op: c.op, c: c.id, k });
      });
      const terms = list.map(({ c }, j) => ({ c, loc: locs[j] }));
      const srcG = terms.map((t) => bar(t.c) + '*' + t.loc.name).join(' + ');
      const srcF = terms.map((t) => bar(t.c) + '*(' + t.loc.src + ')').join(' + ');
      const texG = terms.map((t) => '\\bar ' + t.c.id + '\\,' + t.loc.lhs).join(' + ');
      const texF = terms.map((t) => '\\bar ' + t.c.id + '\\cdot ' + (/^[\w.]+$/.test(t.loc.tex) ? t.loc.tex : '(' + t.loc.tex + ')')).join(' + ');
      const wr = [];
      const parts = terms.map((t) => G.by[t.c.id].adj * t.loc.value);
      if (parts.length > 1) parts.forEach((x) => Math.abs(x - v.adj) > 1e-9 && wr.push({ v: x, why: 'path' }));
      const noLoc = terms.reduce((s, t) => s + G.by[t.c.id].adj, 0);
      if (Math.abs(noLoc - v.adj) > 1e-9) wr.push({ v: noLoc, why: 'noLocal' });
      const adj = Q(v.id + 'bar', '\\bar ' + v.id, v.adj, { role: v.input ? 'gin' : 'adj', help: v.input ? 'gin' : 'adj', src: srcG, srcFree: srcF, tex: texG, texFree: texF, wrongs: wr, node: v.id, nterms: terms.length });
      return locs.concat([adj]);
    };
    const back = G.ops.slice(0, -1).reverse();
    for (const v of back) D.steps.push({ key: 'bw-' + v.id, type: 'graph.bw', node: v.id, title: (L) => L.st.bwNode(v.id), fields: fieldsOf(v) });
    if (p.kind === 'graph') D.steps.push({ key: 'grad', type: 'graph.grad', title: (L) => L.st.grad, fields: [].concat(...G.inputs.map(fieldsOf)) });
    return G;
  }

  /** Нейрон: итерации t = 0…U (U — шагов спуска с добавленными), у каждой — прямой проход, обратный, шаг. */
  function neuronRun(n, U) {
    const A = ACTDEF[n.act];
    const it = [];
    let w = n.w;
    let b = n.b;
    for (let t = 0; t <= U; t++) {
      const z = w * n.x + b;
      const a = A.f(z);
      const L = n.loss === 'bce' ? -(n.y * Math.log(a) + (1 - n.y) * Math.log(1 - a)) : 0.5 * (a - n.y) ** 2;
      const dLa = n.loss === 'bce' ? (a - n.y) / (a * (1 - a)) : a - n.y;
      const ph = A.d(z);
      const d = n.loss === 'bce' ? a - n.y : dLa * ph;
      const r = { t, w, b, z, a, L, dLa, ph, d, gw: d * n.x, gb: d };
      it.push(r);
      w = w - n.eta * r.gw;
      b = b - n.eta * r.gb;
    }
    return it;
  }
  function buildNeuron(p, D, U) {
    const n = p.neuron;
    const A = ACTDEF[n.act];
    const id = n.act === 'id';
    const it = neuronRun(n, U);
    D.it = it;
    D.given.push(giv('x', 'x', n.x), giv('y', 'y', n.y), giv('w0', 'w_{0}', n.w), giv('b0', 'b_{0}', n.b), giv('eta', '\\eta', n.eta));
    const Lt = (t) => 'L_{' + t + '}';
    const S0 = p.neuron.steps;
    const cond = new Set();
    for (let t = 0; t <= S0; t++) {
      cond.add('fw' + t);
      if (t < S0) cond.add('bw' + t).add('up' + t);
    }
    for (let t = 0; t <= U; t++) {
      const r = it[t];
      const w = 'w' + t;
      const b = 'b' + t;
      const z = 'z' + t;
      const a = id ? z : 'a' + t;
      const zt = 'z_{' + t + '}';
      const at = id ? zt : 'a_{' + t + '}';
      const fw = [Q(z, zt, r.z, { role: 'z', help: 'z', src: w + '*x + ' + b, tex: 'w_{' + t + '}\\,x + b_{' + t + '}', wrongs: [{ v: r.w * n.x, why: 'noBias' }].filter((q) => Math.abs(q.v - r.z) > 1e-9) })];
      if (!id) fw.push(Q(a, at, r.a, { role: 'a', help: 'a', src: A.src(z, r.z), tex: A.tex(zt), wrongs: [{ v: r.z, why: 'noAct' }].filter((q) => Math.abs(q.v - r.a) > 1e-9) }));
      const lsrc = n.loss === 'bce' ? '-(y*ln(' + a + ') + (1 - y)*ln(1 - ' + a + '))' : '1/2*(' + a + ' - y)^2';
      const ltex = n.loss === 'bce' ? '-\\bigl(y\\ln ' + at + ' + (1 - y)\\ln(1 - ' + at + ')\\bigr)' : '\\tfrac12(' + at + ' - y)^{2}';
      fw.push(Q('L' + t, Lt(t), r.L, { role: 'loss', help: 'loss', src: lsrc, tex: ltex, wrongs: n.loss === 'mse' ? [{ v: 2 * r.L, why: 'half' }] : [] }));
      D.steps.push({ key: 'fw' + t, type: 'neuron.fw', t, title: (L) => L.st.nfw(t), fields: fw, extra: !cond.has('fw' + t) });
      if (t === U) break;
      const dL = '\\frac{\\partial ' + Lt(t) + '}{\\partial ';
      const bw = [];
      let dsrcF;
      let dtexF;
      if (!id) {
        const dLaSrc = n.loss === 'bce' ? '(' + a + ' - y)/(' + a + '*(1 - ' + a + '))' : a + ' - y';
        const dLaTex = n.loss === 'bce' ? '\\frac{' + at + ' - y}{' + at + '(1 - ' + at + ')}' : at + ' - y';
        bw.push(Q('dLa' + t, dL + 'a}', r.dLa, { role: 'dLa', help: 'dLa', guided: true, src: dLaSrc, tex: dLaTex, wrongs: [] }));
        bw.push(Q('ph' + t, A.ptex(zt), r.ph, { role: 'phi', help: 'phi', guided: true, src: A.dsrc(z, a, r.z), tex: A.dtex(zt, at), wrongs: [{ v: r.a, why: n.act === 'sig' ? 'sigSelf' : 'tanhSelf' }].filter((q) => n.act !== 'relu' && Math.abs(q.v - r.ph) > 1e-9) }));
        dsrcF = n.loss === 'bce' ? a + ' - y' : '(' + dLaSrc + ')*(' + A.dsrc(z, a, r.z) + ')';
        dtexF = n.loss === 'bce' ? at + ' - y' : '(' + dLaTex + ')\\cdot ' + (n.act === 'relu' ? A.dtex(zt) : '(' + A.dtex(zt, at) + ')');
      }
      const dw = [{ v: r.dLa, why: 'noPhi' }].filter((q) => !id && Math.abs(q.v - r.d) > 1e-9);
      bw.push(Q('d' + t, '\\delta_{' + t + '}', r.d, {
        role: 'delta', help: 'delta', src: id ? z + ' - y' : 'dLa' + t + '*ph' + t, srcFree: id ? z + ' - y' : dsrcF,
        tex: id ? zt + ' - y' : dL + 'a}\\cdot ' + A.ptex(zt), texFree: id ? zt + ' - y' : dtexF, wrongs: dw,
      }));
      bw.push(Q('gw' + t, dL + 'w}', r.gw, { role: 'gw', help: 'gw', src: 'd' + t + '*x', tex: '\\delta_{' + t + '}\\,x', wrongs: [{ v: r.d, why: 'gwNoX' }, { v: r.d * r.w, why: 'gwW' }].filter((q) => Math.abs(q.v - r.gw) > 1e-9) }));
      bw.push(Q('gb' + t, dL + 'b}', r.gb, { role: 'gb', help: 'gb', src: 'd' + t, tex: '\\delta_{' + t + '}', wrongs: [{ v: r.d * n.x, why: 'gbX' }].filter((q) => Math.abs(q.v - r.gb) > 1e-9) }));
      D.steps.push({ key: 'bw' + t, type: 'neuron.bw', t, title: (L) => L.st.nbw(t), fields: bw, extra: !cond.has('bw' + t) });
      const nx = it[t + 1];
      const up = [
        Q('sw' + t, '-\\eta\\,' + dL + 'w}', -n.eta * r.gw, { role: 'shift', help: 'shift', guided: true, src: '-eta*gw' + t, tex: '-\\eta\\,' + dL + 'w}', wrongs: [{ v: -r.gw, why: 'noEta' }].filter((q) => Math.abs(q.v + n.eta * r.gw) > 1e-9) }),
        Q('sb' + t, '-\\eta\\,' + dL + 'b}', -n.eta * r.gb, { role: 'shift', help: 'shift', guided: true, src: '-eta*gb' + t, tex: '-\\eta\\,' + dL + 'b}', wrongs: [{ v: -r.gb, why: 'noEta' }].filter((q) => Math.abs(q.v + n.eta * r.gb) > 1e-9) }),
        Q('w' + (t + 1), 'w_{' + (t + 1) + '}', nx.w, {
          role: 'new', help: 'new', src: w + ' + sw' + t, srcFree: w + ' + (-eta*gw' + t + ')', tex: 'w_{' + t + '} + \\Bigl(-\\eta\\,' + dL + 'w}\\Bigr)', texFree: 'w_{' + t + '} + \\Bigl(-\\eta\\,' + dL + 'w}\\Bigr)',
          wrongs: [{ v: r.w + n.eta * r.gw, why: 'upHill' }, { v: -n.eta * r.gw, why: 'shiftOnly' }, { v: r.w - r.gw, why: 'noEta' }].filter((q) => Math.abs(q.v - nx.w) > 1e-9),
        }),
        Q('b' + (t + 1), 'b_{' + (t + 1) + '}', nx.b, {
          role: 'new', help: 'new', src: b + ' + sb' + t, srcFree: b + ' + (-eta*gb' + t + ')', tex: 'b_{' + t + '} + \\Bigl(-\\eta\\,' + dL + 'b}\\Bigr)', texFree: 'b_{' + t + '} + \\Bigl(-\\eta\\,' + dL + 'b}\\Bigr)',
          wrongs: [{ v: r.b + n.eta * r.gb, why: 'upHill' }, { v: -n.eta * r.gb, why: 'shiftOnly' }, { v: r.b - r.gb, why: 'noEta' }].filter((q) => Math.abs(q.v - nx.b) > 1e-9),
        }),
      ];
      D.steps.push({ key: 'up' + t, type: 'neuron.up', t, title: (L) => L.st.nup(t), fields: up, extra: !cond.has('up' + t) });
    }
  }

  /** Линейный слой z = Wx + b, a = φ(z): обратный проход по пришедшему сверху ā (или z̄ без активации). */
  function layerRun(l) {
    const A = ACTDEF[l.act];
    const m = l.W.length;
    const n = l.x.length;
    const z = l.W.map((r, i) => r.reduce((s, w, j) => s + w * l.x[j], 0) + l.b[i]);
    const a = z.map(A.f);
    const ph = z.map(A.d);
    const zb = l.act === 'id' ? l.up.slice() : l.up.map((u, i) => u * ph[i]);
    const Wb = zb.map((g) => l.x.map((x) => g * x));
    const xb = l.x.map((_, j) => l.W.reduce((s, r, i) => s + r[j] * zb[i], 0));
    return { m, n, z, a, ph, zb, Wb, bb: zb.slice(), xb };
  }
  const shapeOptions = (m, n) => {
    const set = [m + '×' + n, n + '×' + m, m + '×1', '1×' + n, n + '×1', '1×' + m].filter((s, i, arr) => arr.indexOf(s) === i);
    return set.slice(0, 4).sort();
  };
  function buildLayer(p, D) {
    const l = p.layer;
    const A = ACTDEF[l.act];
    const R = layerRun(l);
    D.lay = R;
    const { m, n } = R;
    const I = (k) => Array.from({ length: k }, (_, i) => i + 1);
    I(n).forEach((j) => D.given.push(giv('x' + j, 'x_{' + j + '}', l.x[j - 1])));
    I(m).forEach((i) => I(n).forEach((j) => D.given.push(giv('W' + i + j, 'W_{' + i + j + '}', l.W[i - 1][j - 1]))));
    I(m).forEach((i) => D.given.push(giv('b' + i, 'b_{' + i + '}', l.b[i - 1])));
    const act = l.act !== 'id';
    I(m).forEach((i) => D.given.push(act ? giv('ab' + i, '\\bar a_{' + i + '}', l.up[i - 1]) : giv('zb' + i, '\\bar z_{' + i + '}', l.up[i - 1])));
    const fw = [];
    I(m).forEach((i) => {
      const src = I(n).map((j) => 'W' + i + j + '*x' + j).join(' + ') + ' + b' + i;
      const tex = I(n).map((j) => 'W_{' + i + j + '}x_{' + j + '}').join(' + ') + ' + b_{' + i + '}';
      const noB = R.z[i - 1] - l.b[i - 1];
      fw.push(Q('z' + i, 'z_{' + i + '}', R.z[i - 1], { role: 'z', help: 'z', src, tex, wrongs: Math.abs(l.b[i - 1]) > 1e-9 ? [{ v: noB, why: 'noBias' }] : [] }));
    });
    if (act) I(m).forEach((i) => fw.push(Q('a' + i, 'a_{' + i + '}', R.a[i - 1], { role: 'a', help: 'a', src: A.src('z' + i, R.z[i - 1]), tex: A.tex('z_{' + i + '}'), wrongs: [{ v: R.z[i - 1], why: 'noAct' }].filter((q) => Math.abs(q.v - R.a[i - 1]) > 1e-9) })));
    D.steps.push({ key: 'fw', type: 'layer.fw', title: (L) => L.st.lfw, fields: fw });
    if (act) {
      const f = [];
      I(m).forEach((i) => f.push(Q('ph' + i, A.ptex('z_{' + i + '}'), R.ph[i - 1], { role: 'phi', help: 'phi', guided: true, src: A.dsrc('z' + i, 'a' + i, R.z[i - 1]), tex: A.dtex('z_{' + i + '}', 'a_{' + i + '}'), wrongs: [{ v: R.a[i - 1], why: l.act === 'sig' ? 'sigSelf' : 'tanhSelf' }].filter((q) => l.act !== 'relu' && Math.abs(q.v - R.ph[i - 1]) > 1e-9) })));
      I(m).forEach((i) => {
        const dt = A.dtex('z_{' + i + '}', 'a_{' + i + '}');
        f.push(Q('zb' + i, '\\bar z_{' + i + '}', R.zb[i - 1], {
          role: 'delta', help: 'zbar', src: 'ab' + i + '*ph' + i, srcFree: 'ab' + i + '*(' + A.dsrc('z' + i, 'a' + i, R.z[i - 1]) + ')',
          tex: '\\bar a_{' + i + '}\\,' + A.ptex('z_{' + i + '}'), texFree: '\\bar a_{' + i + '}\\cdot ' + (l.act === 'relu' ? dt : '(' + dt + ')'),
          wrongs: [{ v: l.up[i - 1], why: 'noPhi' }].filter((q) => Math.abs(q.v - R.zb[i - 1]) > 1e-9),
        }));
      });
      D.steps.push({ key: 'act', type: 'layer.act', title: (L) => L.st.lact, fields: f });
    }
    const gw = [Q('shape', '\\bar W', m + '×' + n, { role: 'shape', help: 'shape', type: 'choice', guided: true, options: shapeOptions(m, n) })];
    I(m).forEach((i) => I(n).forEach((j) => {
      const tr = j <= m && i <= n ? R.zb[j - 1] * l.x[i - 1] : NaN;
      gw.push(Q('Wb' + i + j, '\\bar W_{' + i + j + '}', R.Wb[i - 1][j - 1], { role: 'gw', help: 'gw', src: 'zb' + i + '*x' + j, tex: '\\bar z_{' + i + '}\\,x_{' + j + '}', wrongs: [{ v: tr, why: 'transpose' }].filter((q) => finite(q.v) && Math.abs(q.v - R.Wb[i - 1][j - 1]) > 1e-9) }));
    }));
    I(m).forEach((i) => gw.push(Q('bb' + i, '\\bar b_{' + i + '}', R.bb[i - 1], { role: 'gb', help: 'gb', src: 'zb' + i, tex: '\\bar z_{' + i + '}', wrongs: [] })));
    D.steps.push({ key: 'gw', type: 'layer.gw', title: (L) => L.st.lgw, fields: gw });
    const gx = I(n).map((j) => {
      const noT = m === n ? l.W[j - 1].reduce((s, w, k) => s + w * R.zb[k], 0) : NaN;
      return Q('xb' + j, '\\bar x_{' + j + '}', R.xb[j - 1], { role: 'back', help: 'back', src: I(m).map((i) => 'W' + i + j + '*zb' + i).join(' + '), tex: I(m).map((i) => 'W_{' + i + j + '}\\bar z_{' + i + '}').join(' + '), wrongs: [{ v: noT, why: 'noT' }].filter((q) => finite(q.v) && Math.abs(q.v - R.xb[j - 1]) > 1e-9) });
    });
    D.steps.push({ key: 'gx', type: 'layer.gx', title: (L) => L.st.lgx, fields: gx });
  }

  /** Сеть 2–2–k (k = 1, 2): итерации прямого и обратного прохода движка урока 8.3 (MC.backprop.mlp). */
  function mlpNet(m) {
    return { act: BP_ACT[m.act], out: m.out, W: [m.W1.map((r) => r.slice()), m.W2.map((r) => r.slice())], b: [m.b1.slice(), m.b2.slice()] };
  }
  function mlpRun(m, U) {
    const M = BP().mlp;
    const net = mlpNet(m);
    const it = [];
    for (let t = 0; t <= U; t++) {
      const fw = M.forward(net, m.x);
      const L = M.loss(net, fw, m.y);
      const bw = M.backward(net, fw, m.y);
      it.push({ t, net: M.clone(net), fw, L, bw });
      for (let l = 0; l < 2; l++) {
        net.W[l].forEach((row, i) => row.forEach((_, j) => (row[j] -= m.eta * bw.dW[l][i][j])));
        net.b[l].forEach((_, i) => (net.b[l][i] -= m.eta * bw.db[l][i]));
      }
    }
    return it;
  }
  function buildMlp(p, D, U) {
    const m = p.mlp;
    const A = ACTDEF[m.act];
    const it = mlpRun(m, U);
    D.it = it;
    const k = m.W2.length;
    const soft = m.out === 'softmax';
    const sx = (t) => (t ? '_' + t : '');
    const tt = (tex, t) => (t ? '{' + tex + '}^{[' + t + ']}' : tex);
    const Lt = (t) => (t ? 'L^{[' + t + ']}' : 'L');
    const Wn = (l, i, j, t) => 'W' + l + '_' + i + j + sx(t);
    const bn = (l, i, t) => 'b' + l + '_' + i + sx(t);
    const Wt = (l, i, j, t) => tt('W^{' + l + '}_{' + i + j + '}', t);
    const bt = (l, i, t) => tt('b^{' + l + '}_{' + i + '}', t);
    D.given.push(giv('x1', 'x_{1}', m.x[0]), giv('x2', 'x_{2}', m.x[1]));
    for (let i = 1; i <= k; i++) D.given.push(giv('y' + i, 'y_{' + i + '}', m.y[i - 1]));
    [1, 2].forEach((i) => [1, 2].forEach((j) => D.given.push(giv(Wn(1, i, j, 0), Wt(1, i, j, 0), m.W1[i - 1][j - 1]))));
    [1, 2].forEach((i) => D.given.push(giv(bn(1, i, 0), bt(1, i, 0), m.b1[i - 1])));
    for (let i = 1; i <= k; i++) [1, 2].forEach((j) => D.given.push(giv(Wn(2, i, j, 0), Wt(2, i, j, 0), m.W2[i - 1][j - 1])));
    for (let i = 1; i <= k; i++) D.given.push(giv(bn(2, i, 0), bt(2, i, 0), m.b2[i - 1]));
    D.given.push(giv('eta', '\\eta', m.eta));
    const S0 = m.steps;
    const cond = new Set();
    for (let t = 0; t <= S0; t++) {
      cond.add('fw' + t);
      if (t < S0 || (S0 === 0 && t === 0)) ['out', 'g2', 'd1', 'g1'].forEach((s) => cond.add(s + t));
      if (t < S0) cond.add('up' + t);
    }
    const K = Array.from({ length: k }, (_, i) => i + 1);
    for (let t = 0; t <= U; t++) {
      const r = it[t];
      const net = r.net;
      const z1 = (i) => 'z1_' + i + sx(t);
      const a1 = (i) => 'a1_' + i + sx(t);
      const z2 = (i) => 'z2_' + i + sx(t);
      const pp = (i) => 'p' + i + sx(t);
      const z1t = (i) => tt('z^{1}_{' + i + '}', t);
      const a1t = (i) => tt('a^{1}_{' + i + '}', t);
      const z2t = (i) => tt('z^{2}_{' + i + '}', t);
      const pt = (i) => tt('p_{' + i + '}', t);
      const fw = [];
      [1, 2].forEach((i) => fw.push(Q(z1(i), z1t(i), r.fw.z[1][i - 1], {
        role: 'z', help: 'z', src: Wn(1, i, 1, t) + '*x1 + ' + Wn(1, i, 2, t) + '*x2 + ' + bn(1, i, t), tex: Wt(1, i, 1, t) + 'x_{1} + ' + Wt(1, i, 2, t) + 'x_{2} + ' + bt(1, i, t),
        wrongs: [{ v: r.fw.z[1][i - 1] - net.b[0][i - 1], why: 'noBias' }].filter((q) => Math.abs(q.v - r.fw.z[1][i - 1]) > 1e-9),
      })));
      [1, 2].forEach((i) => fw.push(Q(a1(i), a1t(i), r.fw.a[1][i - 1], { role: 'a', help: 'a', src: A.src(z1(i), r.fw.z[1][i - 1]), tex: A.tex(z1t(i)), wrongs: [{ v: r.fw.z[1][i - 1], why: 'noAct' }].filter((q) => Math.abs(q.v - r.fw.a[1][i - 1]) > 1e-9) })));
      K.forEach((i) => {
        const v = r.fw.z[2][i - 1];
        const zNotA = net.W[1][i - 1][0] * r.fw.z[1][0] + net.W[1][i - 1][1] * r.fw.z[1][1] + net.b[1][i - 1];
        fw.push(Q(z2(i), z2t(i), v, {
          role: 'z', help: 'z', src: Wn(2, i, 1, t) + '*' + a1(1) + ' + ' + Wn(2, i, 2, t) + '*' + a1(2) + ' + ' + bn(2, i, t), tex: Wt(2, i, 1, t) + a1t(1) + ' + ' + Wt(2, i, 2, t) + a1t(2) + ' + ' + bt(2, i, t),
          wrongs: [{ v: zNotA, why: 'zNotA' }, { v: v - net.b[1][i - 1], why: 'noBias' }].filter((q) => Math.abs(q.v - v) > 1e-9),
        }));
      });
      if (soft) {
        K.forEach((i) => fw.push(Q(pp(i), pt(i), r.fw.p[i - 1], { role: 'p', help: 'p', src: 'exp(' + z2(i) + ')/(exp(' + z2(1) + ') + exp(' + z2(2) + '))', tex: '\\frac{e^{' + z2t(i) + '}}{e^{' + z2t(1) + '} + e^{' + z2t(2) + '}}', wrongs: [] })));
        fw.push(Q('L' + sx(t), Lt(t), r.L, { role: 'loss', help: 'loss', src: '-(' + K.map((i) => 'y' + i + '*ln(' + pp(i) + ')').join(' + ') + ')', tex: '-\\bigl(' + K.map((i) => 'y_{' + i + '}\\ln ' + pt(i)).join(' + ') + '\\bigr)', wrongs: [] }));
      } else {
        fw.push(Q('L' + sx(t), Lt(t), r.L, { role: 'loss', help: 'loss', src: '1/2*(' + K.map((i) => '(' + z2(i) + ' - y' + i + ')^2').join(' + ') + ')', tex: '\\tfrac12\\bigl(' + K.map((i) => '(' + z2t(i) + ' - y_{' + i + '})^{2}').join(' + ') + '\\bigr)', wrongs: [{ v: 2 * r.L, why: 'half' }] }));
      }
      D.steps.push({ key: 'fw' + t, type: 'mlp.fw', t, title: (L) => L.st.mfw(t), fields: fw, extra: !cond.has('fw' + t) });
      if (t === U && !(S0 === 0 && t === 0 && U === 0)) {
        if (t === U && !(S0 === 0 && t === 0)) break;
      }
      const d2 = (i) => 'd2_' + i + sx(t);
      const d2t = (i) => tt('\\delta^{2}_{' + i + '}', t);
      const out = K.map((i) => Q(d2(i), d2t(i), r.bw.delta[2][i - 1], {
        role: 'd2', help: soft ? 'd2soft' : 'd2', src: (soft ? pp(i) : z2(i)) + ' - y' + i, tex: (soft ? pt(i) : z2t(i)) + ' - y_{' + i + '}',
        wrongs: soft && m.y[i - 1] !== 0 ? [{ v: r.fw.p[i - 1], why: 'pMinus' }] : [],
      }));
      const back = !(t === U && S0 === 0 && t === 0) || U === 0 ? true : true;
      void back;
      D.steps.push({ key: 'out' + t, type: 'mlp.out', t, title: (L) => L.st.mout(t), fields: out, extra: !cond.has('out' + t) });
      const dL = (x) => '\\frac{\\partial ' + Lt(t) + '}{\\partial ' + x + '}';
      const g2 = [];
      K.forEach((i) => [1, 2].forEach((j) => {
        const v = r.bw.dW[1][i - 1][j - 1];
        g2.push(Q('gW2_' + i + j + sx(t), dL('W^{2}_{' + i + j + '}'), v, {
          role: 'gw', help: 'gw', src: d2(i) + '*' + a1(j), tex: d2t(i) + '\\,' + a1t(j),
          wrongs: [{ v: r.bw.delta[2][i - 1] * r.fw.z[1][j - 1], why: 'zNotA' }, { v: k === 2 ? r.bw.delta[2][j - 1] * r.fw.a[1][i - 1] : NaN, why: 'transpose' }].filter((q) => finite(q.v) && Math.abs(q.v - v) > 1e-9),
        }));
      }));
      K.forEach((i) => g2.push(Q('gb2_' + i + sx(t), dL('b^{2}_{' + i + '}'), r.bw.db[1][i - 1], { role: 'gb', help: 'gb', src: d2(i), tex: d2t(i), wrongs: [] })));
      D.steps.push({ key: 'g2' + t, type: 'mlp.g2', t, title: (L) => L.st.mg2(t), fields: g2, extra: !cond.has('g2' + t) });
      const d1f = [];
      const bkv = [0, 1].map((j) => K.reduce((s, i) => s + net.W[1][i - 1][j] * r.bw.delta[2][i - 1], 0));
      [1, 2].forEach((j) => {
        const noT = k === 2 ? [1, 2].reduce((s, i) => s + net.W[1][j - 1][i - 1] * r.bw.delta[2][i - 1], 0) : NaN;
        d1f.push(Q('bk' + j + sx(t), tt('\\bigl((W^{2})^{\\mathsf T}\\delta^{2}\\bigr)_{' + j + '}', t), bkv[j - 1], {
          role: 'back', help: 'back', guided: true, src: K.map((i) => Wn(2, i, j, t) + '*' + d2(i)).join(' + '), tex: K.map((i) => Wt(2, i, j, t) + d2t(i)).join(' + '),
          wrongs: [{ v: noT, why: 'noT' }].filter((q) => finite(q.v) && Math.abs(q.v - bkv[j - 1]) > 1e-9),
        }));
      });
      [1, 2].forEach((j) => {
        const zv = r.fw.z[1][j - 1];
        const av = r.fw.a[1][j - 1];
        d1f.push(Q('ph' + j + sx(t), A.ptex(z1t(j)), A.d(zv), {
          role: 'phi', help: 'phi', guided: true, src: A.dsrc(z1(j), a1(j), zv), tex: A.dtex(z1t(j), a1t(j)),
          wrongs: [{ v: A.d(av), why: 'phiOfA' }, { v: av, why: m.act === 'sig' ? 'sigSelf' : 'tanhSelf' }].filter((q, ix) => (ix === 0 || m.act !== 'relu') && Math.abs(q.v - A.d(zv)) > 1e-9),
        }));
      });
      [1, 2].forEach((j) => {
        const zv = r.fw.z[1][j - 1];
        const v = r.bw.delta[1][j - 1];
        const bsrc = K.map((i) => Wn(2, i, j, t) + '*' + d2(i)).join(' + ');
        const btex = K.map((i) => Wt(2, i, j, t) + d2t(i)).join(' + ');
        const dt = A.dtex(z1t(j), a1t(j));
        d1f.push(Q('d1_' + j + sx(t), tt('\\delta^{1}_{' + j + '}', t), v, {
          role: 'delta', help: 'delta', src: 'bk' + j + sx(t) + '*ph' + j + sx(t), srcFree: '(' + bsrc + ')*(' + A.dsrc(z1(j), a1(j), zv) + ')',
          tex: tt('\\bigl((W^{2})^{\\mathsf T}\\delta^{2}\\bigr)_{' + j + '}', t) + '\\,' + A.ptex(z1t(j)), texFree: '(' + btex + ')\\cdot ' + (m.act === 'relu' ? dt : '(' + dt + ')'),
          wrongs: [{ v: bkv[j - 1], why: 'noPhi' }, { v: bkv[j - 1] * A.d(r.fw.a[1][j - 1]), why: 'phiOfA' }].filter((q) => Math.abs(q.v - v) > 1e-9),
        }));
      });
      D.steps.push({ key: 'd1' + t, type: 'mlp.d1', t, title: (L) => L.st.md1(t), fields: d1f, extra: !cond.has('d1' + t) });
      const g1 = [];
      [1, 2].forEach((i) => [1, 2].forEach((j) => {
        const v = r.bw.dW[0][i - 1][j - 1];
        g1.push(Q('gW1_' + i + j + sx(t), dL('W^{1}_{' + i + j + '}'), v, {
          role: 'gw', help: 'gw', src: 'd1_' + i + sx(t) + '*x' + j, tex: tt('\\delta^{1}_{' + i + '}', t) + '\\,x_{' + j + '}',
          wrongs: [{ v: r.bw.delta[1][j - 1] * m.x[i - 1], why: 'transpose' }].filter((q) => Math.abs(q.v - v) > 1e-9),
        }));
      }));
      [1, 2].forEach((i) => g1.push(Q('gb1_' + i + sx(t), dL('b^{1}_{' + i + '}'), r.bw.db[0][i - 1], { role: 'gb', help: 'gb', src: 'd1_' + i + sx(t), tex: tt('\\delta^{1}_{' + i + '}', t), wrongs: [] })));
      D.steps.push({ key: 'g1' + t, type: 'mlp.g1', t, title: (L) => L.st.mg1(t), fields: g1, extra: !cond.has('g1' + t) });
      if (t === U) break;
      const nx = it[t + 1].net;
      const up = [];
      const upQ = (name, lhs, old, oldT, g, gName, gTex, v, ov, gv) => Q(name, lhs, v, {
        role: 'new', help: 'newAll', src: old + ' + (-eta*' + gName + ')', tex: oldT + ' + \\bigl(-\\eta\\,' + gTex + '\\bigr)',
        wrongs: [{ v: ov + m.eta * gv, why: 'upHill' }, { v: ov - gv, why: 'noEta' }, { v: -m.eta * gv, why: 'shiftOnly' }].filter((q) => Math.abs(q.v - v) > 1e-9),
      });
      [1, 2].forEach((i) => [1, 2].forEach((j) => up.push(upQ(Wn(1, i, j, t + 1), Wt(1, i, j, t + 1), Wn(1, i, j, t), Wt(1, i, j, t), 0, 'gW1_' + i + j + sx(t), dL('W^{1}_{' + i + j + '}'), nx.W[0][i - 1][j - 1], net.W[0][i - 1][j - 1], r.bw.dW[0][i - 1][j - 1]))));
      [1, 2].forEach((i) => up.push(upQ(bn(1, i, t + 1), bt(1, i, t + 1), bn(1, i, t), bt(1, i, t), 0, 'gb1_' + i + sx(t), dL('b^{1}_{' + i + '}'), nx.b[0][i - 1], net.b[0][i - 1], r.bw.db[0][i - 1])));
      K.forEach((i) => [1, 2].forEach((j) => up.push(upQ(Wn(2, i, j, t + 1), Wt(2, i, j, t + 1), Wn(2, i, j, t), Wt(2, i, j, t), 0, 'gW2_' + i + j + sx(t), dL('W^{2}_{' + i + j + '}'), nx.W[1][i - 1][j - 1], net.W[1][i - 1][j - 1], r.bw.dW[1][i - 1][j - 1]))));
      K.forEach((i) => up.push(upQ(bn(2, i, t + 1), bt(2, i, t + 1), bn(2, i, t), bt(2, i, t), 0, 'gb2_' + i + sx(t), dL('b^{2}_{' + i + '}'), nx.b[1][i - 1], net.b[1][i - 1], r.bw.db[1][i - 1])));
      D.steps.push({ key: 'up' + t, type: 'mlp.up', t, title: (L) => L.st.mup(t), fields: up, extra: !cond.has('up' + t) });
    }
  }

  /** Обратный проход с ошибкой (для проверки градиента): sign, path (= вместо +=), local (местная производная → 1). */
  function buggyAdj(spec, param, bug) {
    const G = graphRun(spec);
    const th = G.by[param];
    if (bug === 'none') return th.adj;
    if (bug === 'sign') return -th.adj;
    const NONLIN = ['sig', 'tanh', 'exp', 'sq', 'ln', 'sin', 'cos', 'div'];
    let skip = null;
    if (bug === 'local') {
      // первый с выхода нелинейный узел, через который идёт путь к θ
      const reach = (n) => n.id === param || n.in.some((i) => reach(G.by[i]));
      for (let i = G.ops.length - 1; i >= 0; i--) {
        const n = G.ops[i];
        if (NONLIN.includes(n.op) && reach(n) && n.local.some((v) => Math.abs(v - 1) > 1e-9)) {
          skip = n.id;
          break;
        }
      }
      if (!skip) return NaN;
    }
    const adj = {};
    G.nodes.forEach((n) => (adj[n.id] = 0));
    adj[G.out.id] = 1;
    for (let i = G.nodes.length - 1; i >= 0; i--) {
      const n = G.nodes[i];
      if (n.input) continue;
      n.in.forEach((id, k) => {
        const loc = n.id === skip ? 1 : n.local[k];
        const c = adj[n.id] * loc;
        if (bug === 'path') adj[id] = c;
        else adj[id] += c;
      });
    }
    return adj[param];
  }
  /** Проверка градиента: f(θ ± h), ĝ, r, вердикт; затем верное ∂f/∂θ и причина. */
  function buildCheck(p, D) {
    const spec = p.graph;
    const c = p.check;
    const G = graphRun(spec);
    D.G = G;
    D.spec = spec;
    spec.inputs.forEach(([id, v]) => D.given.push(giv(id, id, v)));
    D.given.push(giv('h', 'h', c.h));
    const th = c.param;
    const vals = Object.fromEntries(spec.inputs.map(([id, v]) => [id, v]));
    const f = (dv) => BP().evalOut(spec, Object.assign({}, vals, { [th]: vals[th] + dv }));
    const gc = buggyAdj(spec, th, c.bug);
    const fp = f(c.h);
    const fm = f(-c.h);
    const gh = (fp - fm) / (2 * c.h);
    const r = Math.abs(gc - gh) / Math.max(Math.abs(gc), Math.abs(gh), 1e-12);
    const F = G.out.id;
    D.chk = { th, h: c.h, gc, fp, fm, gh, r, gt: G.by[th].adj, f0: G.out.val };
    D.given.push(giv('gc', 'g', gc));
    const subP = exprOf(spec, { [th]: '(' + th + ' + h)' });
    const subM = exprOf(spec, { [th]: '(' + th + ' - h)' });
    const at = (s) => F + '(' + spec.inputs.map(([id]) => (id === th ? id + ' ' + s + ' h' : id)).join(',\\ ') + ')';
    D.steps.push({
      key: 'plus', type: 'check.plus', title: (L) => L.st.cplus, fields: [
        Q('fp', at('+'), fp, { role: 'fpm', help: 'fpm', src: subP, tex: null, tol: 'strict', wrongs: [{ v: G.out.val, why: 'noH' }].filter((q) => Math.abs(q.v - fp) > 1e-9) }),
        Q('fm', at('-'), fm, { role: 'fpm', help: 'fpm', src: subM, tex: null, tol: 'strict', wrongs: [{ v: G.out.val, why: 'noH' }].filter((q) => Math.abs(q.v - fm) > 1e-9) }),
      ],
    });
    D.steps.push({ key: 'num', type: 'check.num', title: (L) => L.st.cnum, fields: [Q('gh', '\\hat g', gh, { role: 'ghat', help: 'ghat', src: '(fp - fm)/(2*h)', tex: '\\frac{' + at('+') + ' - ' + at('-') + '}{2h}', tol: 'diff', wrongs: [{ v: 2 * gh, why: 'no2' }] })] });
    const den = Math.abs(gc) >= Math.abs(gh) ? 'abs(gc)' : 'abs(gh)';
    const denT = Math.abs(gc) >= Math.abs(gh) ? '|g|' : '|\\hat g|';
    D.steps.push({ key: 'rel', type: 'check.rel', title: (L) => L.st.crel, fields: [Q('r', 'r', r, { role: 'r', help: 'r', src: 'abs(gc - gh)/' + den, tex: '\\frac{|g - \\hat g|}{' + denT + '}', tol: 'rel', wrongs: [] })] });
    D.steps.push({ key: 'verdict', type: 'check.verdict', title: (L) => L.st.cverd, fields: [Q('verdict', '', c.bug === 'none' ? 'ok' : 'bug', { role: 'verdict', help: 'verdict', type: 'choice', options: ['ok', 'bug'] })] });
    D.steps.push({
      key: 'diag', type: 'check.diag', title: (L) => L.st.cdiag, fields: [
        Q('gt', '\\frac{\\partial ' + F + '}{\\partial ' + th + '}', G.by[th].adj, { role: 'gtrue', help: 'gtrue', src: null, wrongs: [{ v: gc, why: 'claim' }].filter((q) => Math.abs(q.v - G.by[th].adj) > 1e-9) }),
        Q('cause', '', c.bug, { role: 'cause', help: 'cause', type: 'choice', options: CAUSES.slice() }),
      ],
    });
  }

  /* --------------------------- данные задачи (с кэшем) --------------------------- */
  const CACHE = typeof WeakMap === 'function' ? new WeakMap() : null;
  /** Шагов обучения сверх условия («Создать следующий шаг»): st.more, 0…moreMax. */
  const moreMax = (p) => (ext(p) ? (ext(p).more ? ext(p).more.max(p) : 0) : p && p.kind === 'mlp' ? 3 : 10);
  const hasMore = (p) => !!p && (ext(p) ? !!ext(p).more : p.kind === 'neuron' || p.kind === 'mlp');
  function moreOf(p) {
    if (!hasMore(p)) return 0;
    const v = Math.floor(Number(p.st && p.st.more) || 0);
    return Math.max(0, Math.min(moreMax(p), v));
  }
  const updatesOf = (p) => (ext(p) ? (ext(p).more ? ext(p).more.steps(p) : 0) : p.kind === 'neuron' ? p.neuron.steps : p.kind === 'mlp' ? p.mlp.steps : 0) + moreOf(p);
  /** Можно ли добавить ещё шаг обучения: числа следующей итерации конечны и не огромны. */
  function canMore(p) {
    if (!hasMore(p) || moreOf(p) >= moreMax(p)) return false;
    const U = updatesOf(p) + 1;
    if (ext(p)) return ext(p).more.can(p, U, KIT);
    if (p.kind === 'neuron') {
      const it = neuronRun(p.neuron, U)[U];
      return [it.w, it.b, it.z, it.L, it.d].every((v) => finite(v) && Math.abs(v) < 1e4);
    }
    const it = mlpRun(p.mlp, U)[U];
    const all = [].concat(...it.net.W.map((M) => [].concat(...M)), ...it.net.b, it.L);
    return all.every((v) => finite(v) && Math.abs(v) < 1e4);
  }
  function data(p) {
    if (!p) return null;
    const more = moreOf(p);
    if (CACHE && CACHE.has(p) && CACHE.get(p).more === more) return CACHE.get(p);
    const D = { given: [], steps: [], more };
    try {
      if (ext(p)) ext(p).build(p, D, updatesOf(p), KIT);
      else if (p.kind === 'graph') buildGraph(p, D);
      else if (p.kind === 'neuron') buildNeuron(p, D, updatesOf(p));
      else if (p.kind === 'layer') buildLayer(p, D);
      else if (p.kind === 'mlp') buildMlp(p, D, updatesOf(p));
      else if (p.kind === 'gradcheck') {
        buildGraph({ kind: 'gradcheck', graph: p.graph }, { given: [], steps: [] });
        buildCheck(p, D);
      } else return null;
    } catch (e) {
      return null;
    }
    // шаги сверх условия — после всех шагов условия
    D.steps = D.steps.filter((s) => !s.extra).concat(D.steps.filter((s) => s.extra));
    D.byName = {};
    D.texOf = {};
    D.given.forEach((g) => {
      D.texOf[g.name] = g.tex;
      D.byName[g.name] = { name: g.name, lhs: g.tex, value: g.value, given: true };
    });
    D.steps.forEach((s) => s.fields.forEach((f) => {
      f.step = s.key;
      D.byName[f.name] = f;
      // обозначение бывает живым: пока точка не найдена, оно её не называет (тренажёр «Экстремумы»)
      const live = Object.getOwnPropertyDescriptor(f, 'lhs');
      if (live && live.get) Object.defineProperty(D.texOf, f.name, { enumerable: true, get: live.get });
      else D.texOf[f.name] = f.lhs;
    }));
    D.names = Object.keys(D.byName);
    if (CACHE) CACHE.set(p, D);
    return D;
  }

  /* =================================================================================
   * План задачи: шаги и поля режима
   * ================================================================================= */
  const srcOf = (f, mode) => (mode === 'free' && f.srcFree !== undefined ? f.srcFree : f.src);
  const texOfF = (f, mode) => (mode === 'free' && f.texFree !== undefined ? f.texFree : f.tex);
  /**
   * Шаги задачи в режиме mode: [{key, type, title, t, extra, fields: [{key, name, role, help, lhs, type: num|choice|text, value, options, labels}]}].
   * text — ответ словами (запись токенов через пробел): у величины есть match(ввод) → true | ключ WRONG | '', show — TeX эталона,
   * preview(ввод) → TeX того, как прочитан ввод, ph — образец записи. У choice подписи вариантов — labels: {вариант: текст}.
   * Поле с guided: true видно только «Подробно». Шаг без полей в режиме пропускается.
   */
  function plan(p, mode = 'guided', lang = 'ru') {
    const D = data(p);
    if (!D) return [];
    const L = S(lang);
    const out = [];
    for (const s of D.steps) {
      const fields = mode === 'guided' ? s.fields : s.fields.filter((f) => !f.guided);
      if (!fields.length) continue;
      out.push({
        key: s.key, type: s.type, t: s.t, node: s.node, extra: !!s.extra, title: s.title(L),
        fields: fields.map((f) => {
          const o = { key: f.key, name: f.name, role: f.role, help: f.help, lhs: f.lhs, type: f.type, value: f.value, guided: !!f.guided };
          if (f.type === 'choice') {
            o.options = f.options.slice();
            o.labels = {};
            o.options.forEach((v) => (o.labels[v] = f.labels && f.labels[v] != null ? pickL(f.labels[v], lang) : f.role === 'verdict' ? L.verdicts[v] : f.role === 'cause' ? L.causes[v] : v));
          }
          if (f.type === 'text') Object.assign(o, { preview: f.preview, ph: f.ph });
          // rel — знак между обозначением и ответом вместо «=» (∼); chips — кнопки готовых ответов (∞, «нет»); vars — буквы формулы
          ['rel', 'chips', 'vars'].forEach((k) => { if (f[k] !== undefined) o[k] = f[k]; });
          return o;
        }),
      });
    }
    return out;
  }
  const hasModes = (p) => p.kind !== 'gradcheck';
  const rawField = (p, key) => {
    const D = data(p);
    return D && D.byName[key] && !D.byName[key].given ? D.byName[key] : null;
  };

  /* =================================================================================
   * Проверка ответа
   * ================================================================================= */
  const REL_TOL = CFG.relTol != null ? CFG.relTol : 0.002;
  function decimals(src) {
    const m = String(src).replace(/\s/g, '').replace('−', '-').match(/^[-+]?\d*[.,](\d+)$/);
    return m ? m[1].length : -1;
  }
  function literalDecimals(src) {
    let d = -1;
    String(src).replace(/\d*[.,](\d+)/g, (m, f) => (d = Math.max(d, f.length)));
    return d;
  }
  /** Похоже ли число x (записанное как src) на y: 'exact', 'approx' (до записанного округления) или false. */
  function near(x, y, src) {
    if (!finite(x) || !finite(y)) return false;
    if (Math.abs(x - y) <= 1e-6 * Math.max(1, Math.abs(y))) return 'exact';
    const dec = decimals(src);
    if (dec < 0 && literalDecimals(src) > 0) return Math.abs(x - y) <= 0.003 * Math.abs(y) ? 'approx' : false;
    const sig = String(src).replace(/[^0-9]/g, '').replace(/^0+/, '').length;
    // относительный допуск (три значащие цифры); тренажёр с большими числами может его выключить (CFG.relTol = 0):
    // иначе у 2411,747 «верным» оказалось бы и 2411,647 — число без сдвига b = 0,1
    if (dec >= 0 && Math.abs(x - y) <= REL_TOL * Math.abs(y)) return 'approx';
    if (dec >= 0 && sig >= 2 && Math.abs(x - y) <= 0.5 * Math.pow(10, -dec) + 1e-12) return 'approx';
    return false;
  }
  /** Верно посчитано, но округлено до одной значащей цифры или до нуля (0,00027 → «0,0003»): просим записать точнее, а не «Неверно». */
  function coarse(x, y, src) {
    const dec = decimals(src);
    return finite(x) && finite(y) && y !== 0 && dec >= 2 && Math.abs(x) < 10 * Math.pow(10, -dec) && Math.abs(x - y) <= 0.5 * Math.pow(10, -dec) + 1e-12;
  }
  /** Ввод ученика: запятая — десятичный знак; «·», «×» — умножение; «−» — минус. */
  const norm = (src) => String(src == null ? '' : src).trim().replace(/(\d),(\d)/g, '$1.$2').replace(/[·×]/g, '*').replace(/−/g, '-').replace(/[еЕхХ]/g, (c) => (/[еЕ]/.test(c) ? 'e' : 'x')); // кириллические е и х неотличимы от латинских

  /* ------------------- имена в ответе: выражение через числа задачи ------------------- */
  const GREEK_ALIAS = { eta: 'η' };
  /**
   * Контекст поля fieldKey шага stepKey: [{name, alias, tex, lhs, value, from: given|prev|field, key?, rel}].
   * rel — имя нужно в этом шаге (его формула ссылается на имя); строка «Имена для ответа» показывает только такие,
   * а выражение ученика может ссылаться на любое имя из контекста.
   */
  function context(p, stepKey, fieldKey, inputs, mode = 'guided') {
    const D = data(p);
    if (!D) return [];
    const steps = plan(p, mode, 'ru');
    const k = steps.findIndex((s) => s.key === stepKey);
    if (k < 0) return [];
    const step = steps[k];
    // какие имена нужны формулам полей этого шага
    const need = new Set();
    for (const f of step.fields) {
      const q = D.byName[f.name];
      const src = q && srcOf(q, mode);
      if (!src) continue;
      const c = compiled(src, D);
      if (c && c.ok) c.vars.forEach((v) => need.add(v));
    }
    if (step.type === 'check.diag') D.given.forEach((g) => need.add(g.name));
    const out = [];
    const seen = new Set();
    const add = (name, tex, value, from, key) => {
      if (seen.has(name)) return;
      seen.add(name);
      const e = { name, tex, lhs: tex, value: finite(value) ? value : null, from, rel: need.has(name) };
      if (GREEK_ALIAS[name]) e.alias = GREEK_ALIAS[name];
      if (key) e.key = key;
      out.push(e);
    };
    D.given.forEach((g) => add(g.name, g.tex, g.value, 'given'));
    for (let j = 0; j < k; j++) for (const f of steps[j].fields) if (f.type === 'num') add(f.name, f.lhs, f.value, 'prev');
    for (const f of step.fields) {
      if (f.key === fieldKey) break;
      if (f.type !== 'num') continue;
      const src = String((inputs || {})[f.key] || '').trim();
      // контекст поля f — ровно то, что собрано в out к этому месту: считаем по нему, без повторного обхода
      // (рекурсивный evalField для каждого поля выше растёт как 2^n — у свёрточной сети в шаге до 16 полей)
      const r = src ? evalIn(out.slice(), src) : null;
      add(f.name, f.lhs, r && r.ok ? r.value : null, 'field', f.key);
      const last = out[out.length - 1];
      if (last && last.name === f.name) last.rel = true;
    }
    return out;
  }
  const CC = new Map();
  function compiled(src, D) {
    const key = src + '|' + D.names.join(',');
    if (CC.has(key)) return CC.get(key);
    const c = E().compile(src, D.names);
    if (CC.size > 4000) CC.clear();
    CC.set(key, c);
    return c;
  }
  /** Значение ввода поля с учётом контекста: {ok, value, used, ast, ctx} или {ok: false, error, ctx}. */
  function evalField(p, stepKey, fieldKey, src, inputs, mode = 'guided') {
    if (!norm(src)) return { ok: false, error: { code: 'empty' } };
    return evalIn(context(p, stepKey, fieldKey, inputs, mode), src);
  }
  /** Значение записи src в готовом контексте ctx (см. evalField). */
  function evalIn(ctx, src) {
    const text = norm(src);
    if (!text) return { ok: false, error: { code: 'empty' } };
    const vars = [];
    const scope = {};
    const byName = {};
    ctx.forEach((e) => [e.name].concat(e.alias ? [e.alias] : []).forEach((n) => {
      vars.push(n);
      scope[n] = e.value;
      byName[n] = e;
    }));
    const c = E().compile(text, vars);
    if (!c.ok) return { ok: false, error: c.error, ctx, src: c.src };
    const used = c.vars.map((n) => byName[n]).filter(Boolean);
    const pending = used.filter((e) => e.value === null);
    if (pending.length) return { ok: false, error: { code: 'pending', extra: pending }, ctx };
    let v;
    try {
      v = c.eval(scope);
    } catch (e) {
      v = NaN;
    }
    if (!finite(v)) return { ok: false, error: { code: 'undef' }, ctx };
    return { ok: true, value: v, used, ast: c.ast, ctx };
  }
  /** TeX подстановки для поля ввода: запись с именами → с числами → значение. */
  function evalTex(r, lang = 'ru') {
    const dec = lang === 'en' ? '.' : ',';
    const names = {};
    (r.ctx || []).forEach((e) => {
      names[e.name] = e.tex;
      if (e.alias) names[e.alias] = e.tex;
    });
    const expr = E().toTeX(r.ast, dec, { names });
    let exactSub = true;
    let subst = null;
    if (r.used.length) {
      const map = {};
      r.used.forEach((e) => {
        const raw = plain(Math.abs(e.value), 4);
        if (Math.abs(+raw - Math.abs(e.value)) > 1e-12) exactSub = false;
        const nnode = { t: 'num', v: +raw, raw };
        const node = e.value < 0 ? { t: 'paren', a: { t: 'neg', a: nnode } } : nnode;
        map[e.name] = node;
        if (e.alias) map[e.alias] = node;
      });
      subst = E().toTeX(E().substitute(r.ast, map), dec, { dot: true, names });
    }
    const v = r.value;
    const sc = Math.abs(v - Number(plain(v, 6))) < 1e-12;
    return { expr, subst, substRel: exactSub ? '=' : '\\approx', value: ntex(v, lang, 6), rel: sc ? '=' : '\\approx' };
  }
  const CTXS = {
    ru: {
      unknown: (w, list) => 'Имя «' + w + '» здесь неизвестно. ' + (list ? 'Можно: ' + list + '.' : 'Здесь нужно число.'),
      pending: (list) => 'Нет числа в поле ' + list + ' выше — выражение считается через него.',
      undef: 'Выражение не определено при этих числах (деление на ноль, логарифм отрицательного…).',
      parse: 'Не получилось разобрать запись. Пишите число (0,25, −3, 1/6, sqrt(2)) или выражение через имена.',
    },
    en: {
      unknown: (w, list) => 'The name “' + w + '” is unknown here. ' + (list ? 'You can use: ' + list + '.' : 'A number is needed here.'),
      pending: (list) => 'The box ' + list + ' above has no number yet — the expression is computed from it.',
      undef: 'The expression is undefined for these numbers (division by zero, logarithm of a negative…).',
      parse: 'Could not read the entry. Write a number (0.25, −3, 1/6, sqrt(2)) or an expression in the names.',
    },
    uz: {
      unknown: (w, list) => '«' + w + '» nomi bu yerda noma’lum. ' + (list ? 'Ishlatish mumkin: ' + list + '.' : 'Bu yerda son kerak.'),
      pending: (list) => 'Yuqoridagi ' + list + ' maydonida hali son yo‘q — ifoda shu orqali hisoblanadi.',
      undef: 'Bu sonlarda ifoda aniqlanmagan (nolga bo‘lish, manfiy sonning logarifmi…).',
      parse: 'Yozuvni o‘qib bo‘lmadi. Son (0,25, −3, 1/6, sqrt(2)) yoki nomlar orqali ifoda yozing.',
    },
  };
  function evalMessage(r, lang = 'ru') {
    const C = CTXS[lang] || CTXS.ru;
    const e = r.error || {};
    if (e.code === 'unknown') {
      const m = r.src && e.pos != null ? /^[A-Za-zα-ωΑ-Ω_][A-Za-zα-ωΑ-Ω_0-9]*/.exec(r.src.slice(e.pos)) : null;
      return C.unknown(m ? m[0] : e.extra || '', (r.ctx || []).filter((x) => x.rel).map((x) => x.name).join(', '));
    }
    if (e.code === 'pending') return C.pending(e.extra.map((x) => '$' + x.lhs + '$').join(', '));
    if (e.code === 'undef') return C.undef;
    return C.parse;
  }

  /**
   * Эталоны «от чисел ученика»: каждое поле до шага stepKey включительно пересчитывается по своей формуле от
   * значений полей выше — тех, что ученик вписал (если они верны с точностью до записанного округления).
   * {fieldKey: значение}. Так округление ученика не тянется ошибкой дальше.
   */
  function carried(p, stepKey, st, inputs, mode = 'guided') {
    const D = data(p);
    const steps = plan(p, mode, 'ru');
    const env = {};
    D.given.forEach((g) => (env[g.name] = g.value));
    const alts = {};
    const ok = (st && st.ok) || {};
    // контекст имён строится по ходу, как в context(): условие, поля прошлых шагов (эталон), поля шага выше (ввод)
    const ent = (name, value) => Object.assign({ name, value: finite(value) ? value : null }, GREEK_ALIAS[name] ? { alias: GREEK_ALIAS[name] } : {});
    const base = [];
    const seen = new Set();
    const push = (list, name, value) => {
      if (seen.has(name)) return;
      seen.add(name);
      list.push(ent(name, value));
    };
    D.given.forEach((g) => push(base, g.name, g.value));
    for (const s of steps) {
      const cur = s.key === stepKey;
      const local = [];
      for (const f of s.fields) {
        if (f.type !== 'num') continue;
        const q = D.byName[f.name];
        let alt = f.value;
        const src = srcOf(q, mode);
        if (src) {
          const c = compiled(src, D);
          if (c && c.ok && c.vars.every((v) => env[v] !== undefined)) {
            const v = c.eval(env);
            if (finite(v)) alt = v;
          }
        }
        alts[f.key] = alt;
        const all = cur ? inputs || {} : (st && st.in) || {};
        const raw = cur || ok[s.key] ? all[f.key] : undefined;
        let use = alt;
        let r = null;
        if (raw != null && String(raw).trim()) {
          r = evalIn(base.concat(local), raw);
          if (r.ok && (near(r.value, f.value, String(raw)) || near(r.value, alt, String(raw)))) use = r.value;
        }
        env[f.name] = use;
        if (!seen.has(f.name) && !local.some((e) => e.name === f.name)) local.push(ent(f.name, r && r.ok ? r.value : null));
      }
      if (cur) break;
      s.fields.forEach((f) => f.type === 'num' && push(base, f.name, f.value));
    }
    return alts;
  }

  /** Сообщения о типичных ошибках. */
  const WRONG = {
    ru: {
      sign: 'Знак наоборот.',
      order: 'Порядок аргументов перепутан: в этом узле важно, что из чего вычитается (или на что делится).',
      noAct: 'Это значение до функции активации: примените её к входу узла.',
      half: 'Забыт множитель $\\tfrac12$ в потерях $\\tfrac12(a - y)^2$.',
      sqTwice: 'Это $2u$, а квадрат — $u\\cdot u$.',
      mulSwap: 'Производная произведения $u v$ по $u$ — это второй множитель $v$, а не сам $u$.',
      sigSelf: 'Это само $\\sigma(z)$, а нужна производная $\\sigma\'(z) = \\sigma(z)\\bigl(1 - \\sigma(z)\\bigr)$.',
      tanhSelf: 'Это само $\\tanh z$, а нужна производная $1 - \\tanh^2 z$.',
      sqHalf: 'Производная квадрата $u^2$ — это $2u$: забыт множитель 2.',
      subSign: 'Вычитаемое входит со знаком минус: $\\frac{\\partial (u - v)}{\\partial v} = -1$.',
      divSign: 'Производная $u/v$ по знаменателю отрицательна: $-u/v^2$.',
      lnSelf: 'Производная $\\ln u$ — это $1/u$, а не $u$.',
      maxRoute: '$\\max$ пропускает производную только к большему входу: у большего 1, у меньшего 0.',
      trigSelf: 'Это значение функции, а нужна её производная.',
      trigSign: 'Производная $\\cos u$ — это $-\\sin u$: знак минус.',
      path: 'Учтён только один путь. У этого узла несколько потребителей — на развилке вклады всех путей складываются.',
      noLocal: 'Сложены сопряжённые потребителей без местных производных: каждое $\\bar c$ нужно умножить на $\\frac{\\partial c}{\\partial v}$.',
      noBias: 'Забыт сдвиг $b$.',
      noPhi: 'Забыта производная функции активации: $\\delta = \\frac{\\partial L}{\\partial a}\\cdot\\varphi\'(z)$.',
      gwNoX: 'Это $\\delta$, а градиент веса — $\\delta$, умноженное на вход $x$, который вес умножает.',
      gwW: 'Умножено на вес, а нужно — на вход: $\\frac{\\partial z}{\\partial w} = x$.',
      gbX: 'Сдвиг ни на что не умножается: $\\frac{\\partial z}{\\partial b} = 1$, поэтому $\\frac{\\partial L}{\\partial b} = \\delta$.',
      upHill: 'Шаг сделан по градиенту — потери вырастут. Сдвиг идёт против градиента: прибавляем $-\\eta\\cdot g$.',
      noEta: 'Забыт шаг $\\eta$: сдвиг — это $-\\eta$, умноженное на градиент.',
      shiftOnly: 'Это сдвиг; прибавьте его к прежнему значению параметра.',
      transpose: 'Индексы перепутаны: $\\bar W_{ij} = \\bar z_i\\,x_j$ — строка по выходу $i$, столбец по входу $j$.',
      noT: 'Взята строка $W$, а нужен столбец: $\\bar x = W^{\\mathsf T}\\bar z$, то есть $\\bar x_j = \\sum_i W_{ij}\\bar z_i$.',
      zNotA: 'Взято $z^1$ (до активации), а следующий слой получает $a^1 = \\varphi(z^1)$.',
      phiOfA: 'Производная взята в $a$, а нужна в $z$: $\\varphi\'(z^1)$, а не $\\varphi\'(a^1)$.',
      pMinus: 'Это $p$; для softmax с перекрёстной энтропией $\\delta = p - y$ — не забудьте вычесть $y$.',
      no2: 'В центральной разности делят на $2h$: точки $\\theta + h$ и $\\theta - h$ отстоят на $2h$.',
      noH: 'Это значение в самой точке $\\theta$; сдвиньте параметр на $\\pm h$.',
      precision: 'Округлено слишком грубо: разность $f(\\theta + h) - f(\\theta - h)$ мала, и ошибка в пятом знаке сильно меняет $\\hat g$. Нужно не меньше 6 знаков после запятой.',
      claim: 'Это градиент коллеги. Сделайте обратный проход сами.',
    },
    en: {
      sign: 'The sign is the other way round.',
      order: 'The arguments are swapped: in this node it matters what is subtracted from (or divided by) what.',
      noAct: 'This is the value before the activation: apply it to the node’s input.',
      half: 'The factor $\\tfrac12$ of the loss $\\tfrac12(a - y)^2$ is missing.',
      sqTwice: 'This is $2u$, but the square is $u\\cdot u$.',
      mulSwap: 'The derivative of the product $u v$ with respect to $u$ is the other factor $v$, not $u$ itself.',
      sigSelf: 'This is $\\sigma(z)$ itself, but the derivative $\\sigma\'(z) = \\sigma(z)\\bigl(1 - \\sigma(z)\\bigr)$ is needed.',
      tanhSelf: 'This is $\\tanh z$ itself, but the derivative $1 - \\tanh^2 z$ is needed.',
      sqHalf: 'The derivative of the square $u^2$ is $2u$: the factor 2 is missing.',
      subSign: 'The subtrahend enters with a minus: $\\frac{\\partial (u - v)}{\\partial v} = -1$.',
      divSign: 'The derivative of $u/v$ with respect to the denominator is negative: $-u/v^2$.',
      lnSelf: 'The derivative of $\\ln u$ is $1/u$, not $u$.',
      maxRoute: '$\\max$ passes the derivative only to the larger input: 1 for the larger, 0 for the smaller.',
      trigSelf: 'This is the value of the function, but its derivative is needed.',
      trigSign: 'The derivative of $\\cos u$ is $-\\sin u$: a minus sign.',
      path: 'Only one path is counted. This node has several consumers — at a fork the contributions of all paths add up.',
      noLocal: 'The consumers’ adjoints are added without the local derivatives: each $\\bar c$ must be multiplied by $\\frac{\\partial c}{\\partial v}$.',
      noBias: 'The bias $b$ is missing.',
      noPhi: 'The derivative of the activation is missing: $\\delta = \\frac{\\partial L}{\\partial a}\\cdot\\varphi\'(z)$.',
      gwNoX: 'This is $\\delta$; the weight gradient is $\\delta$ times the input $x$ that the weight multiplies.',
      gwW: 'Multiplied by the weight, but it should be the input: $\\frac{\\partial z}{\\partial w} = x$.',
      gbX: 'The bias multiplies nothing: $\\frac{\\partial z}{\\partial b} = 1$, so $\\frac{\\partial L}{\\partial b} = \\delta$.',
      upHill: 'The step goes along the gradient — the loss will grow. The shift goes against the gradient: add $-\\eta\\cdot g$.',
      noEta: 'The step $\\eta$ is missing: the shift is $-\\eta$ times the gradient.',
      shiftOnly: 'This is the shift; add it to the previous value of the parameter.',
      transpose: 'The indices are swapped: $\\bar W_{ij} = \\bar z_i\\,x_j$ — the row by the output $i$, the column by the input $j$.',
      noT: 'A row of $W$ is used, but a column is needed: $\\bar x = W^{\\mathsf T}\\bar z$, that is $\\bar x_j = \\sum_i W_{ij}\\bar z_i$.',
      zNotA: '$z^1$ (before the activation) is used, but the next layer receives $a^1 = \\varphi(z^1)$.',
      phiOfA: 'The derivative is taken at $a$, but it is needed at $z$: $\\varphi\'(z^1)$, not $\\varphi\'(a^1)$.',
      pMinus: 'This is $p$; for softmax with cross-entropy $\\delta = p - y$ — do not forget to subtract $y$.',
      no2: 'The central difference divides by $2h$: the points $\\theta + h$ and $\\theta - h$ are $2h$ apart.',
      noH: 'This is the value at the point $\\theta$ itself; shift the parameter by $\\pm h$.',
      precision: 'Rounded too coarsely: the difference $f(\\theta + h) - f(\\theta - h)$ is small, and an error in the fifth digit changes $\\hat g$ a lot. At least 6 decimal places are needed.',
      claim: 'This is the colleague’s gradient. Do the backward pass yourself.',
    },
    uz: {
      sign: 'Ishora teskari.',
      order: 'Argumentlar tartibi adashtirilgan: bu tugunda nimadan nima ayrilishi (yoki nimaga bo‘linishi) muhim.',
      noAct: 'Bu aktivatsiyadan oldingi qiymat: uni tugun kirishiga qo‘llang.',
      half: '$\\tfrac12(a - y)^2$ yo‘qotishdagi $\\tfrac12$ ko‘paytuvchi tushib qolgan.',
      sqTwice: 'Bu $2u$, kvadrat esa $u\\cdot u$.',
      mulSwap: '$u v$ ko‘paytmaning $u$ bo‘yicha hosilasi — ikkinchi ko‘paytuvchi $v$, $u$ ning o‘zi emas.',
      sigSelf: 'Bu $\\sigma(z)$ ning o‘zi, hosila esa $\\sigma\'(z) = \\sigma(z)\\bigl(1 - \\sigma(z)\\bigr)$ kerak.',
      tanhSelf: 'Bu $\\tanh z$ ning o‘zi, hosila esa $1 - \\tanh^2 z$ kerak.',
      sqHalf: '$u^2$ kvadrat hosilasi — $2u$: 2 ko‘paytuvchi tushib qolgan.',
      subSign: 'Ayriluvchi minus ishora bilan kiradi: $\\frac{\\partial (u - v)}{\\partial v} = -1$.',
      divSign: '$u/v$ ning maxraj bo‘yicha hosilasi manfiy: $-u/v^2$.',
      lnSelf: '$\\ln u$ hosilasi — $1/u$, $u$ emas.',
      maxRoute: '$\\max$ hosilani faqat katta kirishga o‘tkazadi: kattasiga 1, kichigiga 0.',
      trigSelf: 'Bu funksiya qiymati, uning hosilasi esa kerak.',
      trigSign: '$\\cos u$ hosilasi — $-\\sin u$: minus ishora.',
      path: 'Faqat bitta yo‘l hisobga olingan. Bu tugunning bir necha iste’molchisi bor — tarmoqlanishda barcha yo‘llar hissasi qo‘shiladi.',
      noLocal: 'Iste’molchilar qo‘shmalari mahalliy hosilalarsiz qo‘shilgan: har bir $\\bar c$ ni $\\frac{\\partial c}{\\partial v}$ ga ko‘paytirish kerak.',
      noBias: '$b$ siljish tushib qolgan.',
      noPhi: 'Aktivatsiya funksiyasi hosilasi tushib qolgan: $\\delta = \\frac{\\partial L}{\\partial a}\\cdot\\varphi\'(z)$.',
      gwNoX: 'Bu $\\delta$, og‘irlik gradiyenti esa — $\\delta$ ni og‘irlik ko‘paytiradigan $x$ kirishga ko‘paytmasi.',
      gwW: 'Og‘irlikka ko‘paytirilgan, kirishga ko‘paytirish kerak: $\\frac{\\partial z}{\\partial w} = x$.',
      gbX: 'Siljish hech narsaga ko‘paytirilmaydi: $\\frac{\\partial z}{\\partial b} = 1$, shuning uchun $\\frac{\\partial L}{\\partial b} = \\delta$.',
      upHill: 'Qadam gradiyent bo‘ylab qo‘yilgan — yo‘qotish oshadi. Siljish gradiyentga qarshi: $-\\eta\\cdot g$ ni qo‘shamiz.',
      noEta: '$\\eta$ qadam tushib qolgan: siljish — $-\\eta$ ning gradiyentga ko‘paytmasi.',
      shiftOnly: 'Bu siljish; uni parametrning oldingi qiymatiga qo‘shing.',
      transpose: 'Indekslar adashtirilgan: $\\bar W_{ij} = \\bar z_i\\,x_j$ — satr $i$ chiqish bo‘yicha, ustun $j$ kirish bo‘yicha.',
      noT: '$W$ satri olingan, ustun kerak: $\\bar x = W^{\\mathsf T}\\bar z$, ya’ni $\\bar x_j = \\sum_i W_{ij}\\bar z_i$.',
      zNotA: '$z^1$ (aktivatsiyadan oldin) olingan, keyingi qatlam esa $a^1 = \\varphi(z^1)$ ni oladi.',
      phiOfA: 'Hosila $a$ da olingan, $z$ da kerak: $\\varphi\'(a^1)$ emas, $\\varphi\'(z^1)$.',
      pMinus: 'Bu $p$; kross-entropiyali softmax uchun $\\delta = p - y$ — $y$ ni ayirishni unutmang.',
      no2: 'Markaziy ayirmada $2h$ ga bo‘linadi: $\\theta + h$ va $\\theta - h$ nuqtalar orasi $2h$.',
      noH: 'Bu $\\theta$ nuqtaning o‘zidagi qiymat; parametrni $\\pm h$ ga siljiting.',
      precision: 'Juda qo‘pol yaxlitlangan: $f(\\theta + h) - f(\\theta - h)$ ayirma kichik, beshinchi xonadagi xato $\\hat g$ ni ancha o‘zgartiradi. Verguldan keyin kamida 6 ta raqam kerak.',
      claim: 'Bu hamkasbning gradiyenti. Teskari o‘tishni o‘zingiz bajaring.',
    },
  };
  /** Вид узнанной ошибки (ключ WRONG) или null — для учёта «частых ошибок». */
  function whyKey(p, f, x, src) {
    const q = rawField(p, f.key);
    if (!q) return null;
    for (const w of q.wrongs || []) if (finite(w.v) && Math.abs(x - w.v) <= Math.max(1e-6, 0.002 * Math.abs(w.v)) && WRONG.ru[w.why]) return w.why;
    if (Math.abs(f.value) > 1e-9 && near(-x, f.value, src)) return 'sign';
    return null;
  }
  /** Неверное число узнано: сообщение о типичной ошибке или ''. */
  function whyWrong(p, f, x, src, lang) {
    const W = WRONG[lang] || WRONG.ru;
    const q = rawField(p, f.key);
    if (!q) return '';
    for (const w of q.wrongs || []) {
      if (finite(w.v) && Math.abs(x - w.v) <= Math.max(1e-6, 0.002 * Math.abs(w.v)) && W[w.why]) return W[w.why];
    }
    if (Math.abs(f.value) > 1e-9 && near(-x, f.value, src)) return W.sign;
    return '';
  }

  /** Что проверить, если число неверно и ошибка не узнана (без самого числа). */
  const NUDGE = {
    ru: {
      node: 'Проверьте действие узла и значения его входов из условия или из узлов выше.',
      loc: 'Местная производная — производная действия узла по одному входу при значениях этого прохода; остальные входы — постоянные.',
      adj: 'Сопряжённое — сумма по всем потребителям узла: $\\bar c$ потребителя, умноженное на местную производную.',
      gin: 'Частная производная по входу — его сопряжённое: сложите вклады всех узлов, которые используют этот вход.',
      z: 'Проверьте взвешенную сумму: каждый вес на свой вход, плюс сдвиг.',
      a: 'Примените функцию активации к $z$ этого нейрона.',
      loss: 'Подставьте выход и правильный ответ $y$ в формулу потерь.',
      dLa: 'Это производная потерь по выходу $a$ — по формуле потерь.',
      phi: 'Производная активации в точке $z$ этого нейрона.',
      delta: 'Ошибка нейрона — то, что пришло сверху, умноженное на производную активации.',
      zbar: 'Пришедшее сверху $\\bar a_i$, умноженное на $\\varphi\'(z_i)$ того же нейрона.',
      gw: 'Градиент веса — ошибка нейрона, куда вес ведёт, умноженная на вход, который вес умножает.',
      gb: 'Градиент сдвига равен ошибке своего нейрона.',
      shift: 'Сдвиг — минус шаг, умноженный на градиент.',
      new: 'Новое значение — прежнее плюс сдвиг $-\\eta\\cdot g$.',
      newAll: 'Новое значение параметра — прежнее плюс $-\\eta$, умноженное на его градиент.',
      back: 'Сумма по выходам: вес связи (столбец $W$, не строка) на ошибку выхода.',
      p: 'softmax: экспонента своего выхода, делённая на сумму экспонент всех выходов.',
      d2: 'Ошибка выхода при потерях $\\tfrac12\\|z - y\\|^2$ — это $z - y$.',
      d2soft: 'Для softmax с перекрёстной энтропией ошибка выхода — $p - y$.',
      fpm: 'Посчитайте функцию заново, сдвинув только параметр $\\theta$ на $\\pm h$; держите 6 знаков после запятой.',
      ghat: 'Разность значений, делённая на расстояние между точками $2h$.',
      r: '$|g - \\hat g|$, делённое на большее из $|g|$ и $|\\hat g|$.',
      gtrue: 'Сделайте прямой и обратный проход сами: сопряжённое параметра $\\theta$.',
      shape: 'Градиент по параметру имеет форму самого параметра.',
      verdict: 'Сравните $r$ с погрешностью центральной разности при этом $h$.',
      cause: 'Сравните свой верный градиент с градиентом коллеги: противоположный знак, пропущенный путь или пропущенная местная производная?',
      x: '',
    },
    en: {
      node: 'Check the node’s operation and the values of its inputs from the statement or from the nodes above.',
      loc: 'A local derivative is the derivative of the node’s operation with respect to one input at the values of this pass; the other inputs are constants.',
      adj: 'The adjoint is a sum over all consumers of the node: the consumer’s $\\bar c$ times the local derivative.',
      gin: 'The partial derivative with respect to an input is its adjoint: add the contributions of all nodes that use this input.',
      z: 'Check the weighted sum: each weight times its input, plus the bias.',
      a: 'Apply the activation to this neuron’s $z$.',
      loss: 'Substitute the output and the right answer $y$ into the loss formula.',
      dLa: 'This is the derivative of the loss with respect to the output $a$ — from the loss formula.',
      phi: 'The derivative of the activation at this neuron’s $z$.',
      delta: 'The neuron’s error is what came from above times the derivative of the activation.',
      zbar: 'The incoming $\\bar a_i$ times $\\varphi\'(z_i)$ of the same neuron.',
      gw: 'A weight’s gradient is the error of the neuron it leads to times the input the weight multiplies.',
      gb: 'A bias gradient equals the error of its neuron.',
      shift: 'The shift is minus the step times the gradient.',
      new: 'The new value is the old one plus the shift $-\\eta\\cdot g$.',
      newAll: 'The new value of the parameter is the old one plus $-\\eta$ times its gradient.',
      back: 'A sum over the outputs: the connection weight (a column of $W$, not a row) times the output error.',
      p: 'softmax: the exponential of its own output divided by the sum of the exponentials of all outputs.',
      d2: 'With the loss $\\tfrac12\\|z - y\\|^2$ the output error is $z - y$.',
      d2soft: 'For softmax with cross-entropy the output error is $p - y$.',
      fpm: 'Recompute the function shifting only the parameter $\\theta$ by $\\pm h$; keep 6 decimal places.',
      ghat: 'The difference of the values divided by the distance between the points $2h$.',
      r: '$|g - \\hat g|$ divided by the larger of $|g|$ and $|\\hat g|$.',
      gtrue: 'Do the forward and backward pass yourself: the adjoint of the parameter $\\theta$.',
      shape: 'The gradient with respect to a parameter has the shape of the parameter itself.',
      verdict: 'Compare $r$ with the error of the central difference at this $h$.',
      cause: 'Compare your correct gradient with the colleague’s: the opposite sign, a missing path or a missing local derivative?',
      x: '',
    },
    uz: {
      node: 'Tugun amalini va uning kirishlari qiymatlarini (shartdan yoki yuqoridagi tugunlardan) tekshiring.',
      loc: 'Mahalliy hosila — tugun amalining bitta kirish bo‘yicha shu o‘tish qiymatlaridagi hosilasi; qolgan kirishlar o‘zgarmas.',
      adj: 'Qo‘shma — tugunning barcha iste’molchilari bo‘yicha yig‘indi: iste’molchi $\\bar c$ si mahalliy hosilaga ko‘paytirilgan.',
      gin: 'Kirish bo‘yicha xususiy hosila — uning qo‘shmasi: shu kirishni ishlatadigan barcha tugunlar hissasini qo‘shing.',
      z: 'Vaznli yig‘indini tekshiring: har bir og‘irlik o‘z kirishiga, plyus siljish.',
      a: 'Aktivatsiya funksiyasini shu neyronning $z$ iga qo‘llang.',
      loss: 'Chiqishni va to‘g‘ri javob $y$ ni yo‘qotish formulasiga qo‘ying.',
      dLa: 'Bu yo‘qotishning $a$ chiqish bo‘yicha hosilasi — yo‘qotish formulasidan.',
      phi: 'Aktivatsiyaning shu neyron $z$ nuqtasidagi hosilasi.',
      delta: 'Neyron xatosi — yuqoridan kelgani aktivatsiya hosilasiga ko‘paytirilgan.',
      zbar: 'Yuqoridan kelgan $\\bar a_i$ shu neyronning $\\varphi\'(z_i)$ iga ko‘paytirilgan.',
      gw: 'Og‘irlik gradiyenti — og‘irlik olib boradigan neyron xatosi, og‘irlik ko‘paytiradigan kirishga ko‘paytirilgan.',
      gb: 'Siljish gradiyenti o‘z neyronining xatosiga teng.',
      shift: 'Siljish — minus qadam gradiyentga ko‘paytirilgan.',
      new: 'Yangi qiymat — oldingisi plyus $-\\eta\\cdot g$ siljish.',
      newAll: 'Parametrning yangi qiymati — oldingisi plyus $-\\eta$ ning uning gradiyentiga ko‘paytmasi.',
      back: 'Chiqishlar bo‘yicha yig‘indi: bog‘lanish og‘irligi ($W$ ustuni, satri emas) chiqish xatosiga ko‘paytirilgan.',
      p: 'softmax: o‘z chiqishining eksponentasi barcha chiqishlar eksponentalari yig‘indisiga bo‘lingan.',
      d2: '$\\tfrac12\\|z - y\\|^2$ yo‘qotishda chiqish xatosi — $z - y$.',
      d2soft: 'Kross-entropiyali softmax uchun chiqish xatosi — $p - y$.',
      fpm: 'Funksiyani qayta hisoblang, faqat $\\theta$ parametrni $\\pm h$ ga siljitib; verguldan keyin 6 ta raqam qoldiring.',
      ghat: 'Qiymatlar ayirmasi nuqtalar orasidagi $2h$ masofaga bo‘lingan.',
      r: '$|g - \\hat g|$, $|g|$ va $|\\hat g|$ ning kattasiga bo‘lingan.',
      gtrue: 'To‘g‘ri va teskari o‘tishni o‘zingiz bajaring: $\\theta$ parametrning qo‘shmasi.',
      shape: 'Parametr bo‘yicha gradiyent parametrning o‘zi shaklida bo‘ladi.',
      verdict: '$r$ ni shu $h$ dagi markaziy ayirma xatoligi bilan solishtiring.',
      cause: 'O‘z to‘g‘ri gradiyentingizni hamkasbniki bilan solishtiring: qarama-qarshi ishora, tushib qolgan yo‘l yoki tushib qolgan mahalliy hosila?',
      x: '',
    },
  };
  const nudge = (f, lang = 'ru') => ((NUDGE[lang] || NUDGE.ru)[f.help] || '');

  /**
   * Проверить ответы шага: inputs — {fieldKey: строка}. {ok, fields: {key: {status, msg, exact?}}};
   * status: correct | approx | coarse (верно, но округлено слишком грубо; ошибкой не считается) | rough (округление прячет смысл числа: просим знаки) | wrong | empty | parse. st — ход задачи (для чисел ученика из прошлых шагов).
   */
  function check(p, stepKey, inputs, lang = 'ru', mode = 'guided', st = null) {
    const L = S(lang);
    const W = WRONG[lang] || WRONG.ru;
    let cm = mode;
    let step = plan(p, mode, lang).find((s) => s.key === stepKey);
    if (!step) {
      cm = 'guided';
      step = plan(p, 'guided', lang).find((s) => s.key === stepKey);
    }
    if (!step) return { ok: false, fields: {} };
    const res = {};
    const alts = carried(p, stepKey, st, inputs, cm);
    const D = data(p);
    for (const f of step.fields) {
      const src = String((inputs || {})[f.key] === undefined ? '' : inputs[f.key]).trim();
      if (!src) {
        res[f.key] = { status: 'empty', msg: L.empty };
        continue;
      }
      if (f.type === 'choice') {
        const why = src === f.value ? null : ((D.byName[f.name].wrongs || []).find((w) => w.v === src) || {}).why;
        res[f.key] = src === f.value ? { status: 'correct', msg: L.ok } : { status: 'wrong', msg: L.wrong + ' ' + ((why && W[why]) || nudge(f, lang)), code: why && WRONG.ru[why] ? why : undefined };
        continue;
      }
      if (f.type === 'text') {
        const m = D.byName[f.name].match(src);
        if (m && m.unread) { // запись не прочиталась — это не ошибка в ответе
          res[f.key] = { status: 'parse', msg: W[m.unread] || L.empty };
          continue;
        }
        res[f.key] = m === true ? { status: 'correct', msg: L.ok } : { status: 'wrong', msg: L.wrong + ' ' + ((m && W[m]) || nudge(f, lang)), code: m && WRONG.ru[m] ? m : undefined };
        continue;
      }
      const un = D.byName[f.name].unread && D.byName[f.name].unread(src);
      if (un) {
        res[f.key] = { status: 'parse', msg: W[un] };
        continue;
      }
      const ev = evalField(p, stepKey, f.key, src, inputs, cm);
      if (!ev.ok) {
        res[f.key] = { status: 'parse', msg: evalMessage(ev, lang) };
        continue;
      }
      const x = ev.value;
      const q = D.byName[f.name];
      const nd = nudge(f, lang);
      const wrong = nd ? L.wrong + ' ' + nd : L.wrong;
      const alt = alts[f.key];
      if (q.tol === 'strict') {
        if (Math.abs(x - f.value) <= 1e-9 * Math.max(1, Math.abs(f.value))) res[f.key] = { status: 'correct', msg: L.ok };
        else if (Math.abs(x - f.value) <= 6e-6 * Math.max(1, Math.abs(f.value))) res[f.key] = { status: 'approx', msg: L.approx(num(f.value, lang, 8)), exact: f.value };
        else if (near(x, f.value, src)) res[f.key] = { status: 'wrong', msg: W.precision, code: 'precision' };
        else res[f.key] = { status: 'wrong', msg: whyWrong(p, f, x, src, lang) || wrong, code: whyKey(p, f, x, src) };
        continue;
      }
      if (q.tol === 'diff') {
        const okv = [f.value, alt].some((y) => finite(y) && Math.abs(x - y) <= Math.max(1e-6, 2e-3 * Math.abs(y)));
        if (Math.abs(x - f.value) <= 1e-6 * Math.max(1, Math.abs(f.value))) res[f.key] = { status: 'correct', msg: L.ok };
        else if (okv) res[f.key] = { status: 'approx', msg: Math.abs(x - f.value) <= 2e-3 * Math.abs(f.value) ? L.approx(num(f.value, lang, 6)) : L.carried, exact: f.value };
        else res[f.key] = { status: 'wrong', msg: whyWrong(p, f, x, src, lang) || wrong, code: whyKey(p, f, x, src) };
        continue;
      }
      if (q.tol === 'rel') {
        const small = f.value <= 1e-3;
        const good = small ? x >= 0 && x <= 3e-3 : [f.value, alt].some((y) => finite(y) && Math.abs(x - y) <= 0.03 * Math.abs(y));
        if (good) res[f.key] = { status: Math.abs(x - f.value) <= 1e-6 ? 'correct' : 'approx', msg: small ? L.relOk : L.approx(num(f.value, lang, 6)), exact: f.value };
        else res[f.key] = { status: 'wrong', msg: wrong };
        continue;
      }
      const r = near(x, f.value, src);
      if (r === 'exact') {
        res[f.key] = { status: 'correct', msg: L.ok };
        continue;
      }
      if (r === 'approx') {
        res[f.key] = { status: 'approx', msg: L.approx(num(f.value, lang, 6)), exact: f.value };
        continue;
      }
      if (finite(alt) && near(x, alt, src)) {
        res[f.key] = { status: 'approx', msg: L.carried, exact: f.value, carried: true };
        continue;
      }
      if (coarse(x, f.value, src) || (finite(alt) && coarse(x, alt, src))) {
        res[f.key] = { status: 'coarse', msg: L.coarse, exact: f.value };
        continue;
      }
      const code = whyKey(p, f, x, src);
      // округление, скрывшее смысл числа (CFG-плагин, wrongs → tooRough): просим знаки, ошибкой не считаем
      res[f.key] = code === 'tooRough' ? { status: 'rough', msg: W.tooRough } : { status: 'wrong', msg: whyWrong(p, f, x, src, lang) || wrong, code };
    }
    const ok = step.fields.every((f) => res[f.key] && (res[f.key].status === 'correct' || res[f.key].status === 'approx'));
    return { ok, fields: res };
  }
  /** Текст эталона поля (для «Показать ответ» и глаза). */
  const answerText = (p, f, lang = 'ru') => (f.type === 'choice' || f.type === 'text' ? f.value : num(f.value, lang, 6).replace('·10^', '*10^'));

  /* =================================================================================
   * Условие, введение шага, подсказки, разбор
   * ================================================================================= */
  const TX = {
    ru: {
      inputs: 'Входы', out: (F) => 'На выходе $\\bar ' + F + ' = 1$.',
      graph: 'Выполните прямой проход, затем обратным проходом найдите сопряжённые всех узлов и градиент по входам.',
      graphNote: 'Сопряжённое узла $\\bar v = \\frac{\\partial f}{\\partial v}$: сумма по потребителям $\\bar c\\,\\frac{\\partial c}{\\partial v}$.',
      neuron: (n) => 'Сделайте ' + (n === 1 ? 'один шаг обучения' : n + ' шага обучения') + ' градиентным спуском и посчитайте потери после ' + (n === 1 ? 'него' : 'них') + '.',
      neuronData: 'Объект', start: 'старт', step: 'шаг',
      layer: (act) => 'Сверху пришёл градиент ' + (act ? '$\\bar a = \\frac{\\partial L}{\\partial a}$' : '$\\bar z = \\frac{\\partial L}{\\partial z}$') + '. Сделайте прямой проход слоя и найдите ' + (act ? '$\\bar z$, ' : '') + '$\\bar W$, $\\bar b$ и $\\bar x$.',
      mlp: (n) => 'Сделайте прямой проход, найдите ошибки слоёв $\\delta^2$, $\\delta^1$ и градиенты всех весов и сдвигов' + (n ? ', затем шаг спуска и прямой проход после него.' : '.'),
      mlpLoss: (soft) => (soft ? 'Потери — перекрёстная энтропия после softmax.' : 'Потери $L = \\tfrac12\\|z^2 - y\\|^2$.'),
      check: (F, th, g) => 'Коллега написал обратный проход и получил $\\frac{\\partial ' + F + '}{\\partial ' + th + '} = ' + g + '$. Проверьте его центральной разностью.',
      checkNote: 'Считайте значения с 6 знаками после запятой. При $h = 0{,}01$ погрешность центральной разности — порядка $10^{-4}$ относительной: $r$ до $10^{-3}$ — это расхождение разности, $r$ больше $10^{-2}$ — ошибка в формуле.',
      acts: { id: 'без активации', relu: 'ReLU', sig: 'сигмоида $\\sigma$', tanh: '$\\tanh$' },
    },
    en: {
      inputs: 'Inputs', out: (F) => 'At the output $\\bar ' + F + ' = 1$.',
      graph: 'Do the forward pass, then find the adjoints of all nodes and the gradient with respect to the inputs by the backward pass.',
      graphNote: 'The adjoint of a node $\\bar v = \\frac{\\partial f}{\\partial v}$ is a sum over consumers $\\bar c\\,\\frac{\\partial c}{\\partial v}$.',
      neuron: (n) => 'Make ' + (n === 1 ? 'one training step' : n + ' training steps') + ' of gradient descent and compute the loss after ' + (n === 1 ? 'it' : 'them') + '.',
      neuronData: 'The example', start: 'start', step: 'step',
      layer: (act) => 'The gradient ' + (act ? '$\\bar a = \\frac{\\partial L}{\\partial a}$' : '$\\bar z = \\frac{\\partial L}{\\partial z}$') + ' came from above. Do the forward pass of the layer and find ' + (act ? '$\\bar z$, ' : '') + '$\\bar W$, $\\bar b$ and $\\bar x$.',
      mlp: (n) => 'Do the forward pass, find the layer errors $\\delta^2$, $\\delta^1$ and the gradients of all weights and biases' + (n ? ', then a descent step and the forward pass after it.' : '.'),
      mlpLoss: (soft) => (soft ? 'The loss is the cross-entropy after softmax.' : 'The loss is $L = \\tfrac12\\|z^2 - y\\|^2$.'),
      check: (F, th, g) => 'A colleague wrote a backward pass and got $\\frac{\\partial ' + F + '}{\\partial ' + th + '} = ' + g + '$. Check it with the central difference.',
      checkNote: 'Compute the values to 6 decimal places. At $h = 0.01$ the error of the central difference is of order $10^{-4}$ relative: $r$ up to $10^{-3}$ is the gap of the difference, $r$ above $10^{-2}$ is a bug in the formula.',
      acts: { id: 'no activation', relu: 'ReLU', sig: 'the sigmoid $\\sigma$', tanh: '$\\tanh$' },
    },
    uz: {
      inputs: 'Kirishlar', out: (F) => 'Chiqishda $\\bar ' + F + ' = 1$.',
      graph: 'To‘g‘ri o‘tishni bajaring, keyin teskari o‘tish bilan barcha tugunlarning qo‘shmalarini va kirishlar bo‘yicha gradiyentni toping.',
      graphNote: 'Tugun qo‘shmasi $\\bar v = \\frac{\\partial f}{\\partial v}$: iste’molchilar bo‘yicha $\\bar c\\,\\frac{\\partial c}{\\partial v}$ yig‘indisi.',
      neuron: (n) => 'Gradiyent tushish bilan ' + n + ' ta o‘qitish qadamini bajaring va undan keyingi yo‘qotishni hisoblang.',
      neuronData: 'Obyekt', start: 'boshlanish', step: 'qadam',
      layer: (act) => 'Yuqoridan ' + (act ? '$\\bar a = \\frac{\\partial L}{\\partial a}$' : '$\\bar z = \\frac{\\partial L}{\\partial z}$') + ' gradiyent keldi. Qatlamning to‘g‘ri o‘tishini bajaring va ' + (act ? '$\\bar z$, ' : '') + '$\\bar W$, $\\bar b$ va $\\bar x$ ni toping.',
      mlp: (n) => 'To‘g‘ri o‘tishni bajaring, $\\delta^2$, $\\delta^1$ qatlam xatolarini va barcha og‘irlik va siljishlar gradiyentlarini toping' + (n ? ', keyin tushish qadamini va undan keyingi to‘g‘ri o‘tishni.' : '.'),
      mlpLoss: (soft) => (soft ? 'Yo‘qotish — softmax dan keyingi kross-entropiya.' : 'Yo‘qotish $L = \\tfrac12\\|z^2 - y\\|^2$.'),
      check: (F, th, g) => 'Hamkasb teskari o‘tishni yozib, $\\frac{\\partial ' + F + '}{\\partial ' + th + '} = ' + g + '$ ni oldi. Uni markaziy ayirma bilan tekshiring.',
      checkNote: 'Qiymatlarni verguldan keyin 6 ta raqam bilan hisoblang. $h = 0{,}01$ da markaziy ayirma xatoligi nisbiy $10^{-4}$ tartibida: $10^{-3}$ gacha $r$ — ayirma farqi, $10^{-2}$ dan katta $r$ — formuladagi xato.',
      acts: { id: 'aktivatsiyasiz', relu: 'ReLU', sig: '$\\sigma$ sigmoida', tanh: '$\\tanh$' },
    },
  };
  const TXL = (lang) => TX[lang] || TX.ru;
  const lossTex = (loss, a) => (loss === 'bce' ? 'L = -\\bigl(y\\ln ' + a + ' + (1 - y)\\ln(1 - ' + a + ')\\bigr)' : 'L = \\tfrac12(' + a + ' - y)^{2}');

  /** Условие: {formula (TeX, выключная), short (строкой), task, extra: [строки]}. */
  function statement(p, lang = 'ru') {
    if (ext(p)) return ext(p).statement(p, lang, KIT);
    const X = TXL(lang);
    const D = data(p);
    const extra = [];
    if (p.kind === 'graph' || p.kind === 'gradcheck') {
      const spec = p.graph;
      const lines = spec.nodes.map(([id, op, ins]) => id + ' &= ' + OPDEF[op].tex(ins[0], ins[1]));
      const formula = '\\begin{aligned} ' + lines.join(' \\\\ ') + ' \\end{aligned}';
      const short = spec.nodes.map(([id, op, ins]) => id + ' = ' + OPDEF[op].tex(ins[0], ins[1])).join(',\\ ');
      const ins = spec.inputs.map(([id, v]) => '$' + id + ' = ' + ntex(v, lang) + '$').join(', ');
      if (p.kind === 'graph') {
        extra.push(X.inputs + ': ' + ins + '. ' + X.out(D ? D.G.out.id : 'f'));
        extra.push(X.graphNote);
        return { formula, short, task: X.graph, extra };
      }
      const F = spec.nodes[spec.nodes.length - 1][0];
      extra.push(X.inputs + ': ' + ins + ', $h = ' + ntex(p.check.h, lang) + '$.');
      extra.push(X.checkNote);
      return { formula, short, task: X.check(F, p.check.param, D ? ntex(D.chk.gc, lang, 6) : '?'), extra };
    }
    if (p.kind === 'neuron') {
      const n = p.neuron;
      const A = ACTDEF[n.act];
      const a = n.act === 'id' ? 'z' : 'a';
      const f = 'z = wx + b' + (n.act === 'id' ? '' : ',\\quad a = ' + A.tex('z')) + ',\\quad ' + lossTex(n.loss, a);
      extra.push(X.neuronData + ': $x = ' + ntex(n.x, lang) + '$, $y = ' + ntex(n.y, lang) + '$; ' + X.start + ' $w_0 = ' + ntex(n.w, lang) + '$, $b_0 = ' + ntex(n.b, lang) + '$; ' + X.step + ' $\\eta = ' + ntex(n.eta, lang) + '$.');
      return { formula: f, short: f, task: X.neuron(n.steps), extra };
    }
    if (p.kind === 'layer') {
      const l = p.layer;
      const act = l.act !== 'id';
      const f = 'z = Wx + b' + (act ? ',\\quad a = ' + ACTDEF[l.act].tex('z') : '');
      const data2 = 'W = ' + mtex(l.W, lang) + ',\\quad x = ' + vtex(l.x, lang) + ',\\quad b = ' + vtex(l.b, lang) + ',\\quad ' + (act ? '\\bar a' : '\\bar z') + ' = ' + vtex(l.up, lang);
      extra.push('$' + data2 + '$');
      return { formula: f + ';\\qquad ' + data2, short: f, task: X.layer(act), extra: act ? [X.acts[l.act] ? '' : ''].filter(Boolean).concat(extra) : extra };
    }
    if (p.kind === 'mlp') {
      const m = p.mlp;
      const soft = m.out === 'softmax';
      const A = ACTDEF[m.act];
      const f = 'z^1 = W^1x + b^1,\\quad a^1 = ' + A.tex('z^1') + ',\\quad z^2 = W^2a^1 + b^2' + (soft ? ',\\quad p = \\operatorname{softmax}(z^2)' : '');
      const data2 = 'x = ' + vtex(m.x, lang) + ',\\ W^1 = ' + mtex(m.W1, lang) + ',\\ b^1 = ' + vtex(m.b1, lang) + ',\\ W^2 = ' + mtex(m.W2, lang) + ',\\ b^2 = ' + vtex(m.b2, lang) + ',\\ y = ' + vtex(m.y, lang);
      extra.push(X.mlpLoss(soft) + ' $\\eta = ' + ntex(m.eta, lang) + '$.');
      extra.push('$' + data2 + '$');
      return { formula: f, short: f, task: X.mlp(m.steps), extra };
    }
    return { formula: '', short: '', task: '', extra };
  }

  /** Введение активного шага (одна-две фразы). */
  const INTRO = {
    ru: {
      'graph.fw': 'Идите по узлам сверху вниз: значение узла — его действие над уже известными значениями входов.',
      'graph.bw': (v, list) => 'Узел $' + v + '$ используют: ' + list + '. Найдите для каждого местную производную по $' + v + '$, затем сложите вклады.',
      'graph.grad': 'Теперь входы: их сопряжённые — это и есть частные производные $\\frac{\\partial f}{\\partial x}$.',
      'neuron.fw': 'Посчитайте нейрон при текущих параметрах.',
      'neuron.bw': 'Назад от потерь: сначала $\\delta = \\frac{\\partial L}{\\partial z}$, затем градиенты параметров.',
      'neuron.up': 'Сдвиньте параметры против градиента: $w_{t+1} = w_t + (-\\eta\\,\\frac{\\partial L}{\\partial w})$.',
      'layer.fw': 'Посчитайте выходы слоя.', 'layer.act': 'Пропустите градиент через активацию: поэлементно умножьте на $\\varphi\'(z)$.',
      'layer.gw': 'Градиент матрицы — внешнее произведение $\\bar z\\,x^{\\mathsf T}$; градиент сдвига — $\\bar z$.', 'layer.gx': 'Градиент по входу — $W^{\\mathsf T}\\bar z$: столбцы $W$, а не строки.',
      'mlp.fw': 'Прямой проход слой за слоем; запомните $z^1$ и $a^1$ — они понадобятся назад.', 'mlp.out': 'Ошибка выхода — производная потерь по $z^2$.',
      'mlp.g2': 'Градиенты второго слоя: $\\frac{\\partial L}{\\partial W^2} = \\delta^2 (a^1)^{\\mathsf T}$, $\\frac{\\partial L}{\\partial b^2} = \\delta^2$.', 'mlp.d1': 'Ошибку несём назад: $\\delta^1 = (W^2)^{\\mathsf T}\\delta^2 \\odot \\varphi\'(z^1)$.',
      'mlp.g1': 'Градиенты первого слоя: $\\frac{\\partial L}{\\partial W^1} = \\delta^1 x^{\\mathsf T}$, $\\frac{\\partial L}{\\partial b^1} = \\delta^1$.', 'mlp.up': 'Каждый параметр: $\\theta_{t+1} = \\theta_t + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$.',
      'check.plus': 'Сдвиньте только $\\theta$ и посчитайте функцию дважды.', 'check.num': '', 'check.rel': '', 'check.verdict': '', 'check.diag': 'Сделайте обратный проход сами и сравните с градиентом коллеги.',
    },
    en: {
      'graph.fw': 'Go through the nodes from top to bottom: a node’s value is its operation on the already known values of its inputs.',
      'graph.bw': (v, list) => 'The node $' + v + '$ is used by: ' + list + '. Find the local derivative with respect to $' + v + '$ for each, then add up the contributions.',
      'graph.grad': 'Now the inputs: their adjoints are exactly the partial derivatives $\\frac{\\partial f}{\\partial x}$.',
      'neuron.fw': 'Compute the neuron at the current parameters.',
      'neuron.bw': 'Backwards from the loss: first $\\delta = \\frac{\\partial L}{\\partial z}$, then the gradients of the parameters.',
      'neuron.up': 'Shift the parameters against the gradient: $w_{t+1} = w_t + (-\\eta\\,\\frac{\\partial L}{\\partial w})$.',
      'layer.fw': 'Compute the outputs of the layer.', 'layer.act': 'Pass the gradient through the activation: multiply elementwise by $\\varphi\'(z)$.',
      'layer.gw': 'The gradient of the matrix is the outer product $\\bar z\\,x^{\\mathsf T}$; the gradient of the bias is $\\bar z$.', 'layer.gx': 'The gradient with respect to the input is $W^{\\mathsf T}\\bar z$: the columns of $W$, not the rows.',
      'mlp.fw': 'Forward pass layer by layer; remember $z^1$ and $a^1$ — they are needed on the way back.', 'mlp.out': 'The output error is the derivative of the loss with respect to $z^2$.',
      'mlp.g2': 'Gradients of the second layer: $\\frac{\\partial L}{\\partial W^2} = \\delta^2 (a^1)^{\\mathsf T}$, $\\frac{\\partial L}{\\partial b^2} = \\delta^2$.', 'mlp.d1': 'Carry the error back: $\\delta^1 = (W^2)^{\\mathsf T}\\delta^2 \\odot \\varphi\'(z^1)$.',
      'mlp.g1': 'Gradients of the first layer: $\\frac{\\partial L}{\\partial W^1} = \\delta^1 x^{\\mathsf T}$, $\\frac{\\partial L}{\\partial b^1} = \\delta^1$.', 'mlp.up': 'Every parameter: $\\theta_{t+1} = \\theta_t + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$.',
      'check.plus': 'Shift only $\\theta$ and compute the function twice.', 'check.num': '', 'check.rel': '', 'check.verdict': '', 'check.diag': 'Do the backward pass yourself and compare with the colleague’s gradient.',
    },
    uz: {
      'graph.fw': 'Tugunlar bo‘yicha yuqoridan pastga yuring: tugun qiymati — uning allaqachon ma’lum kirish qiymatlari ustidagi amali.',
      'graph.bw': (v, list) => '$' + v + '$ tugunni ishlatadi: ' + list + '. Har biri uchun $' + v + '$ bo‘yicha mahalliy hosilani toping, keyin hissalarni qo‘shing.',
      'graph.grad': 'Endi kirishlar: ularning qo‘shmalari — aynan $\\frac{\\partial f}{\\partial x}$ xususiy hosilalar.',
      'neuron.fw': 'Neyronni joriy parametrlarda hisoblang.',
      'neuron.bw': 'Yo‘qotishdan orqaga: avval $\\delta = \\frac{\\partial L}{\\partial z}$, keyin parametrlar gradiyentlari.',
      'neuron.up': 'Parametrlarni gradiyentga qarshi siljiting: $w_{t+1} = w_t + (-\\eta\\,\\frac{\\partial L}{\\partial w})$.',
      'layer.fw': 'Qatlam chiqishlarini hisoblang.', 'layer.act': 'Gradiyentni aktivatsiya orqali o‘tkazing: elementlab $\\varphi\'(z)$ ga ko‘paytiring.',
      'layer.gw': 'Matritsa gradiyenti — $\\bar z\\,x^{\\mathsf T}$ tashqi ko‘paytma; siljish gradiyenti — $\\bar z$.', 'layer.gx': 'Kirish bo‘yicha gradiyent — $W^{\\mathsf T}\\bar z$: $W$ ning satrlari emas, ustunlari.',
      'mlp.fw': 'Qatlamma-qatlam to‘g‘ri o‘tish; $z^1$ va $a^1$ ni eslab qoling — ular orqaga yo‘lda kerak.', 'mlp.out': 'Chiqish xatosi — yo‘qotishning $z^2$ bo‘yicha hosilasi.',
      'mlp.g2': 'Ikkinchi qatlam gradiyentlari: $\\frac{\\partial L}{\\partial W^2} = \\delta^2 (a^1)^{\\mathsf T}$, $\\frac{\\partial L}{\\partial b^2} = \\delta^2$.', 'mlp.d1': 'Xatoni orqaga olib boramiz: $\\delta^1 = (W^2)^{\\mathsf T}\\delta^2 \\odot \\varphi\'(z^1)$.',
      'mlp.g1': 'Birinchi qatlam gradiyentlari: $\\frac{\\partial L}{\\partial W^1} = \\delta^1 x^{\\mathsf T}$, $\\frac{\\partial L}{\\partial b^1} = \\delta^1$.', 'mlp.up': 'Har bir parametr: $\\theta_{t+1} = \\theta_t + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$.',
      'check.plus': 'Faqat $\\theta$ ni siljiting va funksiyani ikki marta hisoblang.', 'check.num': '', 'check.rel': '', 'check.verdict': '', 'check.diag': 'Teskari o‘tishni o‘zingiz bajaring va hamkasb gradiyenti bilan solishtiring.',
    },
  };
  function stepIntro(p, step, lang = 'ru') {
    const I = INTRO[lang] || INTRO.ru;
    const x = I[step.type];
    if (typeof x === 'function') {
      const D = data(p);
      const users = ((D.G && D.G.ops) || []).filter((c) => c.in.includes(step.node)).map((c) => '$' + c.id + '$').join(', ');
      return x(step.node, users, p);
    }
    return x || '';
  }

  /** Первая подсказка шага: что делать (без чисел). */
  const HINT = {
    ru: {
      'graph.fw': 'Значение узла считается только по значениям его входов. Узлы идут в таком порядке, что входы каждого уже посчитаны.',
      'graph.bw': 'Сопряжённое $\\bar v$ — сумма по всем узлам $c$, которые используют $v$: $\\bar c\\cdot\\frac{\\partial c}{\\partial v}$. Сопряжённые потребителей уже известны: они ближе к выходу.',
      'graph.grad': 'Вход — такой же узел: его сопряжённое собирает вклады всех узлов, где он встречается. Это и есть $\\frac{\\partial f}{\\partial x}$.',
      'neuron.fw': 'Три числа подряд: взвешенная сумма $z = wx + b$, выход $a = \\varphi(z)$, потери по формуле условия.',
      'neuron.bw': 'Цепное правило через $z$: $\\delta = \\frac{\\partial L}{\\partial a}\\cdot\\varphi\'(z)$. Потом $\\frac{\\partial z}{\\partial w} = x$, $\\frac{\\partial z}{\\partial b} = 1$.',
      'neuron.up': 'Сдвиг — минус шаг на градиент, новое значение — прежнее плюс сдвиг.',
      'layer.fw': 'Строка $i$ матрицы $W$ на вектор $x$, плюс $b_i$; затем активация, если она есть.',
      'layer.act': 'Активация действует поэлементно, её якобиан диагональный: $\\bar z_i = \\bar a_i\\,\\varphi\'(z_i)$.',
      'layer.gw': 'Вес $W_{ij}$ умножает $x_j$ и попадает в $z_i$: $\\bar W_{ij} = \\bar z_i\\,x_j$. Сдвиг $b_i$ входит в $z_i$ с множителем 1.',
      'layer.gx': 'Вход $x_j$ попадает во все $z_i$ с весами $W_{ij}$ — это развилка: вклады складываются, $\\bar x_j = \\sum_i W_{ij}\\bar z_i$.',
      'mlp.fw': 'Сначала $z^1 = W^1x + b^1$ и $a^1 = \\varphi(z^1)$, затем $z^2 = W^2a^1 + b^2$' + ', потом выход и потери.',
      'mlp.out': 'Для $\\tfrac12\\|z^2 - y\\|^2$ ошибка выхода $\\delta^2 = z^2 - y$; для softmax с перекрёстной энтропией $\\delta^2 = p - y$.',
      'mlp.g2': 'Вес $W^2_{ij}$ ведёт из скрытого нейрона $j$ в выход $i$: градиент — $\\delta^2_i a^1_j$.',
      'mlp.d1': 'Скрытый нейрон $j$ влияет на все выходы: сначала $\\sum_i W^2_{ij}\\delta^2_i$, затем умножьте на $\\varphi\'(z^1_j)$.',
      'mlp.g1': 'Так же, как во втором слое, только вход — $x$: $\\frac{\\partial L}{\\partial W^1_{ij}} = \\delta^1_i x_j$.',
      'mlp.up': 'Каждый параметр сдвигается против своего градиента на $\\eta$.',
      'check.plus': 'Подставьте $\\theta + h$ (и $\\theta - h$) вместо параметра и посчитайте функцию целиком; остальные входы не меняются.',
      'check.num': 'Центральная разность: $\\hat g = \\frac{f(\\theta + h) - f(\\theta - h)}{2h}$.',
      'check.rel': 'Сравнивайте относительно: $r = \\frac{|g - \\hat g|}{\\max(|g|, |\\hat g|)}$.',
      'check.verdict': 'При $h = 0{,}01$ центральная разность ошибается на величину порядка $h^2$: $r$ до $10^{-3}$ — норма, а $r$ в десятки процентов — ошибка формулы.',
      'check.diag': 'Прямой проход, затем обратный — как в формате «Вычислительный граф»; сопряжённое параметра и есть градиент.',
    },
    en: {
      'graph.fw': 'A node’s value is computed only from the values of its inputs. The nodes are ordered so that the inputs of each are already computed.',
      'graph.bw': 'The adjoint $\\bar v$ is a sum over all nodes $c$ that use $v$: $\\bar c\\cdot\\frac{\\partial c}{\\partial v}$. The consumers’ adjoints are already known: they are closer to the output.',
      'graph.grad': 'An input is a node like any other: its adjoint collects the contributions of all nodes where it occurs. This is $\\frac{\\partial f}{\\partial x}$.',
      'neuron.fw': 'Three numbers in a row: the weighted sum $z = wx + b$, the output $a = \\varphi(z)$, the loss from the formula in the statement.',
      'neuron.bw': 'The chain rule through $z$: $\\delta = \\frac{\\partial L}{\\partial a}\\cdot\\varphi\'(z)$. Then $\\frac{\\partial z}{\\partial w} = x$, $\\frac{\\partial z}{\\partial b} = 1$.',
      'neuron.up': 'The shift is minus the step times the gradient, the new value is the old one plus the shift.',
      'layer.fw': 'Row $i$ of the matrix $W$ times the vector $x$, plus $b_i$; then the activation, if there is one.',
      'layer.act': 'The activation acts elementwise, its Jacobian is diagonal: $\\bar z_i = \\bar a_i\\,\\varphi\'(z_i)$.',
      'layer.gw': 'The weight $W_{ij}$ multiplies $x_j$ and goes into $z_i$: $\\bar W_{ij} = \\bar z_i\\,x_j$. The bias $b_i$ enters $z_i$ with factor 1.',
      'layer.gx': 'The input $x_j$ goes into all $z_i$ with the weights $W_{ij}$ — a fork: the contributions add up, $\\bar x_j = \\sum_i W_{ij}\\bar z_i$.',
      'mlp.fw': 'First $z^1 = W^1x + b^1$ and $a^1 = \\varphi(z^1)$, then $z^2 = W^2a^1 + b^2$, then the output and the loss.',
      'mlp.out': 'For $\\tfrac12\\|z^2 - y\\|^2$ the output error is $\\delta^2 = z^2 - y$; for softmax with cross-entropy $\\delta^2 = p - y$.',
      'mlp.g2': 'The weight $W^2_{ij}$ leads from hidden neuron $j$ to output $i$: the gradient is $\\delta^2_i a^1_j$.',
      'mlp.d1': 'Hidden neuron $j$ affects all outputs: first $\\sum_i W^2_{ij}\\delta^2_i$, then multiply by $\\varphi\'(z^1_j)$.',
      'mlp.g1': 'As in the second layer, only the input is $x$: $\\frac{\\partial L}{\\partial W^1_{ij}} = \\delta^1_i x_j$.',
      'mlp.up': 'Every parameter shifts against its gradient by $\\eta$.',
      'check.plus': 'Put $\\theta + h$ (and $\\theta - h$) in place of the parameter and compute the whole function; the other inputs stay.',
      'check.num': 'The central difference: $\\hat g = \\frac{f(\\theta + h) - f(\\theta - h)}{2h}$.',
      'check.rel': 'Compare relatively: $r = \\frac{|g - \\hat g|}{\\max(|g|, |\\hat g|)}$.',
      'check.verdict': 'At $h = 0.01$ the central difference errs by an amount of order $h^2$: $r$ up to $10^{-3}$ is normal, while $r$ of tens of percent is a bug in the formula.',
      'check.diag': 'A forward pass, then a backward one — as in the “Computational graph” format; the adjoint of the parameter is the gradient.',
    },
    uz: {
      'graph.fw': 'Tugun qiymati faqat uning kirishlari qiymatlari bo‘yicha hisoblanadi. Tugunlar shunday tartibda keladiki, har birining kirishlari allaqachon hisoblangan.',
      'graph.bw': '$\\bar v$ qo‘shma — $v$ ni ishlatadigan barcha $c$ tugunlar bo‘yicha yig‘indi: $\\bar c\\cdot\\frac{\\partial c}{\\partial v}$. Iste’molchilar qo‘shmalari ma’lum: ular chiqishga yaqinroq.',
      'graph.grad': 'Kirish ham xuddi shunday tugun: uning qo‘shmasi u uchraydigan barcha tugunlar hissasini yig‘adi. Bu $\\frac{\\partial f}{\\partial x}$ ning o‘zi.',
      'neuron.fw': 'Ketma-ket uchta son: vaznli yig‘indi $z = wx + b$, chiqish $a = \\varphi(z)$, shartdagi formula bo‘yicha yo‘qotish.',
      'neuron.bw': '$z$ orqali zanjir qoidasi: $\\delta = \\frac{\\partial L}{\\partial a}\\cdot\\varphi\'(z)$. Keyin $\\frac{\\partial z}{\\partial w} = x$, $\\frac{\\partial z}{\\partial b} = 1$.',
      'neuron.up': 'Siljish — minus qadamning gradiyentga ko‘paytmasi, yangi qiymat — oldingisi plyus siljish.',
      'layer.fw': '$W$ matritsaning $i$-satri $x$ vektorga ko‘paytiriladi, plyus $b_i$; keyin aktivatsiya, agar bo‘lsa.',
      'layer.act': 'Aktivatsiya elementlab ishlaydi, uning yakobiani diagonal: $\\bar z_i = \\bar a_i\\,\\varphi\'(z_i)$.',
      'layer.gw': '$W_{ij}$ og‘irlik $x_j$ ni ko‘paytiradi va $z_i$ ga tushadi: $\\bar W_{ij} = \\bar z_i\\,x_j$. $b_i$ siljish $z_i$ ga 1 ko‘paytuvchi bilan kiradi.',
      'layer.gx': '$x_j$ kirish barcha $z_i$ larga $W_{ij}$ og‘irliklar bilan tushadi — bu tarmoqlanish: hissalar qo‘shiladi, $\\bar x_j = \\sum_i W_{ij}\\bar z_i$.',
      'mlp.fw': 'Avval $z^1 = W^1x + b^1$ va $a^1 = \\varphi(z^1)$, keyin $z^2 = W^2a^1 + b^2$, so‘ng chiqish va yo‘qotish.',
      'mlp.out': '$\\tfrac12\\|z^2 - y\\|^2$ uchun chiqish xatosi $\\delta^2 = z^2 - y$; kross-entropiyali softmax uchun $\\delta^2 = p - y$.',
      'mlp.g2': '$W^2_{ij}$ og‘irlik $j$ yashirin neyrondan $i$ chiqishga olib boradi: gradiyent — $\\delta^2_i a^1_j$.',
      'mlp.d1': '$j$ yashirin neyron barcha chiqishlarga ta’sir qiladi: avval $\\sum_i W^2_{ij}\\delta^2_i$, keyin $\\varphi\'(z^1_j)$ ga ko‘paytiring.',
      'mlp.g1': 'Ikkinchi qatlamdagidek, faqat kirish — $x$: $\\frac{\\partial L}{\\partial W^1_{ij}} = \\delta^1_i x_j$.',
      'mlp.up': 'Har bir parametr o‘z gradiyentiga qarshi $\\eta$ ga siljiydi.',
      'check.plus': 'Parametr o‘rniga $\\theta + h$ (va $\\theta - h$) ni qo‘ying va funksiyani to‘liq hisoblang; qolgan kirishlar o‘zgarmaydi.',
      'check.num': 'Markaziy ayirma: $\\hat g = \\frac{f(\\theta + h) - f(\\theta - h)}{2h}$.',
      'check.rel': 'Nisbiy solishtiring: $r = \\frac{|g - \\hat g|}{\\max(|g|, |\\hat g|)}$.',
      'check.verdict': '$h = 0{,}01$ da markaziy ayirma $h^2$ tartibidagi miqdorga adashadi: $10^{-3}$ gacha $r$ — me’yor, o‘nlab foizli $r$ esa formuladagi xato.',
      'check.diag': 'To‘g‘ri o‘tish, keyin teskari — «Hisoblash grafi» formatidagidek; parametr qo‘shmasi — gradiyentning o‘zi.',
    },
  };
  /** TeX формулы поля с подставленными числами условия и прошлых шагов (имена этого шага остаются буквами). */
  function substTex(p, f, mode, lang, stepNames) {
    const D = data(p);
    const q = f.alias ? f : D.byName[f.name];
    const src = q && srcOf(q, mode);
    if (!src) return null;
    const c = compiled(src, D);
    if (!c || !c.ok) return null;
    // запись — просто другое имя (h₁ = a₁₁, δ° = e): подстановка выдала бы сам ответ — раскрываем имя его записью,
    // а если оно считается по ветви (ReLU, max) или своей записи нет — подсказка остаётся буквами
    if (f.alias && !c.vars.length) return null;
    if (c.ast && c.ast.t === 'var' && !stepNames.has(c.ast.n)) {
      const r = D.byName[c.ast.n];
      const rt = r && texOfF(r, mode);
      if (!r || !srcOf(r, mode) || (rt && /\\max\(|\[\\,/.test(rt)) || f.alias) return null;
      return substTex(p, Object.assign({}, r, { alias: 1 }), mode, lang, stepNames);
    }
    const map = {};
    c.vars.forEach((v) => {
      if (stepNames.has(v)) return;
      const x = D.byName[v] ? D.byName[v].value : null;
      if (!finite(x)) return;
      const raw = plain(Math.abs(x), 4);
      const nnode = { t: 'num', v: +raw, raw };
      map[v] = x < 0 ? { t: 'paren', a: { t: 'neg', a: nnode } } : nnode;
    });
    if (c.vars.length && !Object.keys(map).length) return null; // подставлять нечего — та же запись буквами
    // имена этого шага остаются буквами; составная запись (сдвиг «−η·g») — в скобках, чтобы не было «1 + −η…»
    const names = Object.assign({}, D.texOf);
    stepNames.forEach((v) => {
      const t = names[v];
      if (t && /^-|[+]| - /.test(t) && !/^\\[Bb]igl\(/.test(t)) names[v] = '\\Bigl(' + t + '\\Bigr)';
    });
    // лишние скобки исходной записи убираем (toTeX ставит нужные сам); скобки вокруг отрицательного числа остаются
    const startsNeg = (n) => !!n && (n.t === 'neg' || (['add', 'sub', 'mul', 'div'].includes(n.t) && startsNeg(n.a)));
    const unwrap = (n) => {
      if (!n || typeof n !== 'object') return n;
      if (Array.isArray(n)) return n.map(unwrap);
      if (n.t === 'paren' && n.a && !startsNeg(n.a)) return unwrap(n.a);
      const o = {};
      for (const k of Object.keys(n)) o[k] = unwrap(n[k]);
      return o;
    };
    const out = E().toTeX(unwrap(E().substitute(c.ast, map)), lang === 'en' ? '.' : ',', { dot: true, names });
    return out.replace(/\^\{\\dfrac\{(\d+)\}\{(\d+)\}\}/g, '^{$1/$2}'); // простая дробь в показателе — в строку: 16^{3/4}
  }
  /** Подсказки шага: [что делать, то же вычисление с числами задачи — без результата]. */
  function hints(p, stepKey, lang = 'ru', mode = 'guided') {
    const H = HINT[lang] || HINT.ru;
    let step = plan(p, mode, lang).find((s) => s.key === stepKey);
    let m = mode;
    if (!step) {
      m = 'guided';
      step = plan(p, 'guided', lang).find((s) => s.key === stepKey);
    }
    if (!step) return [];
    // строка таблицы или функция (p, step) — подсказка под устройство задачи (активация, пулинг, выход)
    const h0 = H[step.type];
    const first = (typeof h0 === 'function' ? h0(p, step) : h0) || '';
    const D = data(p);
    const names = new Set(step.fields.map((f) => f.name));
    const lines = [];
    for (const f of step.fields) {
      if (f.type !== 'num') continue;
      const q = D.byName[f.name];
      const t = texOfF(q, m);
      // у ReLU, max и min формула — по выбранной ветви: подстановка выдала бы ответ («= 0»), поэтому только запись
      const s = t && /\\max\(|\\min|\[\\,/.test(t) ? null : substTex(p, f, m, lang, names);
      if (!t && !s) continue;
      // запись — само число (клетка без максимума, нулевой вклад): это уже ответ, а не подсказка
      if (/^[\s\d{},.()\\left\\right-]*$/.test(t || s)) continue;
      lines.push('$' + f.lhs + ' = ' + [t, s].filter((x) => x && x !== f.lhs).filter((x, i, a) => a.indexOf(x) === i).join(' = ') + '$');
    }
    return lines.length ? [first, lines.join('  \n')] : [first];
  }

  /** Разбор решённого шага (Markdown с формулами). */
  const EXPL = {
    ru: {
      fw: (list) => 'Прямой проход: ' + list + '. Значения узлов запоминаются — обратный проход берёт их для местных производных.',
      adj: (v, sum, val) => '$\\bar ' + v + ' = ' + sum + ' = ' + val + '$. Смысл: если $' + v + '$ увеличить на малое $\\Delta$, выход изменится примерно на $' + val + '\\cdot\\Delta$.',
      grad: (list) => 'Градиент по входам: ' + list + '. Один обратный проход дал все частные производные сразу.',
      nfw: (L) => 'Потери $' + L + '$.',
      nfwT: (L, L0, down) => 'Потери $' + L + '$ — ' + (down ? 'меньше' : 'больше') + ', чем на прошлом шаге ($' + L0 + '$).' + (down ? '' : ' Шаг $\\eta$ слишком велик для этой точки.'),
      nbw: (d, g) => '$\\delta = ' + d + '$: ' + (g > 0 ? 'потери растут вместе с $z$, поэтому $z$ надо уменьшать.' : g < 0 ? 'потери убывают с ростом $z$, поэтому $z$ надо увеличивать.' : 'в этой точке $z$ на потери не влияет.'),
      nup: (w, b) => 'Новые параметры: $w = ' + w + '$, $b = ' + b + '$. Каждый сдвинулся против своей производной.',
      lfw: (list) => 'Выходы слоя: ' + list + '.', lact: 'Градиент прошёл через активацию: там, где $\\varphi\'(z)$ мало (насыщение или ReLU в нуле), он почти гаснет.',
      lgw: (m, n) => '$\\bar W$ — матрица $' + m + '\\times' + n + '$, как сама $W$: каждый вес получил свою долю ошибки.', lgx: 'Это градиент, который слой отдаёт ниже — предыдущему слою.',
      mfw: (L) => 'Потери $L = ' + L + '$.', mout: 'Ошибка выхода показывает, насколько и в какую сторону сдвинуть каждый выход.',
      mg2: 'Каждый вес второго слоя получил градиент «ошибка выхода × вход в этот вес».', md1: 'Ошибка скрытого слоя собрана со всех выходов и отфильтрована производной активации.',
      mg1: 'Градиенты всех весов готовы — один обратный проход стоил примерно столько же, сколько прямой.', mup: 'Все параметры сдвинуты против своих градиентов.',
      plus: (fp, fm) => '$f(\\theta + h) = ' + fp + '$, $f(\\theta - h) = ' + fm + '$.', num: (g) => 'Численная производная $\\hat g = ' + g + '$.',
      rel: (r) => '$r = ' + r + '$.', verdOk: 'Расхождение — погрешность разности: градиент коллеги верен.', verdBug: 'Расхождение велико: в обратном проходе ошибка — найдём её.',
      diag: (g, c) => 'Верный градиент $' + g + '$; ошибка коллеги — ' + c + '.',
    },
    en: {
      fw: (list) => 'Forward pass: ' + list + '. The node values are kept — the backward pass needs them for the local derivatives.',
      adj: (v, sum, val) => '$\\bar ' + v + ' = ' + sum + ' = ' + val + '$. Meaning: if $' + v + '$ grows by a small $\\Delta$, the output changes by about $' + val + '\\cdot\\Delta$.',
      grad: (list) => 'The gradient with respect to the inputs: ' + list + '. One backward pass gave all partial derivatives at once.',
      nfw: (L) => 'The loss is $' + L + '$.',
      nfwT: (L, L0, down) => 'The loss is $' + L + '$ — ' + (down ? 'less' : 'more') + ' than at the previous step ($' + L0 + '$).' + (down ? '' : ' The step $\\eta$ is too large for this point.'),
      nbw: (d, g) => '$\\delta = ' + d + '$: ' + (g > 0 ? 'the loss grows with $z$, so $z$ should decrease.' : g < 0 ? 'the loss falls as $z$ grows, so $z$ should increase.' : '$z$ does not affect the loss at this point.'),
      nup: (w, b) => 'New parameters: $w = ' + w + '$, $b = ' + b + '$. Each moved against its own derivative.',
      lfw: (list) => 'The outputs of the layer: ' + list + '.', lact: 'The gradient passed through the activation: where $\\varphi\'(z)$ is small (saturation or ReLU at zero) it almost dies out.',
      lgw: (m, n) => '$\\bar W$ is a $' + m + '\\times' + n + '$ matrix, like $W$ itself: each weight got its share of the error.', lgx: 'This is the gradient the layer passes down — to the previous layer.',
      mfw: (L) => 'The loss is $L = ' + L + '$.', mout: 'The output error shows by how much and in which direction to move each output.',
      mg2: 'Each weight of the second layer got the gradient “output error × input to this weight”.', md1: 'The hidden-layer error is collected from all outputs and filtered by the derivative of the activation.',
      mg1: 'The gradients of all weights are ready — one backward pass cost about as much as a forward one.', mup: 'All parameters moved against their gradients.',
      plus: (fp, fm) => '$f(\\theta + h) = ' + fp + '$, $f(\\theta - h) = ' + fm + '$.', num: (g) => 'The numerical derivative is $\\hat g = ' + g + '$.',
      rel: (r) => '$r = ' + r + '$.', verdOk: 'The gap is the error of the difference: the colleague’s gradient is correct.', verdBug: 'The gap is large: the backward pass has a bug — let us find it.',
      diag: (g, c) => 'The correct gradient is $' + g + '$; the colleague’s bug: ' + c + '.',
    },
    uz: {
      fw: (list) => 'To‘g‘ri o‘tish: ' + list + '. Tugun qiymatlari saqlanadi — teskari o‘tish ularni mahalliy hosilalar uchun oladi.',
      adj: (v, sum, val) => '$\\bar ' + v + ' = ' + sum + ' = ' + val + '$. Ma’nosi: $' + v + '$ kichik $\\Delta$ ga oshsa, chiqish taxminan $' + val + '\\cdot\\Delta$ ga o‘zgaradi.',
      grad: (list) => 'Kirishlar bo‘yicha gradiyent: ' + list + '. Bitta teskari o‘tish barcha xususiy hosilalarni birdaniga berdi.',
      nfw: (L) => 'Yo‘qotish $' + L + '$.',
      nfwT: (L, L0, down) => 'Yo‘qotish $' + L + '$ — oldingi qadamdagidan ($' + L0 + '$) ' + (down ? 'kichik' : 'katta') + '.' + (down ? '' : ' Bu nuqta uchun $\\eta$ qadam juda katta.'),
      nbw: (d, g) => '$\\delta = ' + d + '$: ' + (g > 0 ? 'yo‘qotish $z$ bilan birga o‘sadi, shuning uchun $z$ ni kamaytirish kerak.' : g < 0 ? '$z$ o‘sganda yo‘qotish kamayadi, shuning uchun $z$ ni oshirish kerak.' : 'bu nuqtada $z$ yo‘qotishga ta’sir qilmaydi.'),
      nup: (w, b) => 'Yangi parametrlar: $w = ' + w + '$, $b = ' + b + '$. Har biri o‘z hosilasiga qarshi siljidi.',
      lfw: (list) => 'Qatlam chiqishlari: ' + list + '.', lact: 'Gradiyent aktivatsiyadan o‘tdi: $\\varphi\'(z)$ kichik joyda (to‘yinish yoki nolda ReLU) u deyarli so‘nadi.',
      lgw: (m, n) => '$\\bar W$ — $W$ ning o‘zi kabi $' + m + '\\times' + n + '$ matritsa: har bir og‘irlik xatoning o‘z ulushini oldi.', lgx: 'Bu qatlam pastga — oldingi qatlamga beradigan gradiyent.',
      mfw: (L) => 'Yo‘qotish $L = ' + L + '$.', mout: 'Chiqish xatosi har bir chiqishni qancha va qaysi tomonga siljitishni ko‘rsatadi.',
      mg2: 'Ikkinchi qatlamning har bir og‘irligi «chiqish xatosi × shu og‘irlikka kirish» gradiyentini oldi.', md1: 'Yashirin qatlam xatosi barcha chiqishlardan yig‘ildi va aktivatsiya hosilasi bilan filtrlandi.',
      mg1: 'Barcha og‘irliklar gradiyentlari tayyor — bitta teskari o‘tish taxminan bitta to‘g‘ri o‘tishcha turdi.', mup: 'Barcha parametrlar o‘z gradiyentlariga qarshi siljidi.',
      plus: (fp, fm) => '$f(\\theta + h) = ' + fp + '$, $f(\\theta - h) = ' + fm + '$.', num: (g) => 'Sonli hosila $\\hat g = ' + g + '$.',
      rel: (r) => '$r = ' + r + '$.', verdOk: 'Farq — ayirma xatoligi: hamkasb gradiyenti to‘g‘ri.', verdBug: 'Farq katta: teskari o‘tishda xato bor — uni topamiz.',
      diag: (g, c) => 'To‘g‘ri gradiyent $' + g + '$; hamkasb xatosi — ' + c + '.',
    },
  };
  function explain(p, stepKey, lang = 'ru') {
    const X = EXPL[lang] || EXPL.ru;
    const D = data(p);
    if (!D) return '';
    const s = D.steps.find((x) => x.key === stepKey);
    if (!s) return '';
    const v = (f) => ntex(f.value, lang, 4);
    const eqs = (fs) => fs.filter((f) => f.type === 'num').map((f) => '$' + f.lhs + ' = ' + v(f) + '$').join(', ');
    switch (s.type) {
      case 'graph.fw': return X.fw(eqs(s.fields));
      case 'graph.bw': {
        const a = s.fields[s.fields.length - 1];
        const n = D.G.by[a.node];
        const sum = n.terms.map((t) => pn(t.adj, lang, 4) + '\\cdot ' + pn(t.local, lang, 4)).join(' + ');
        return X.adj(a.node, sum, ntex(a.value, lang, 4));
      }
      case 'graph.grad': return X.grad(eqs(s.fields.filter((f) => f.role === 'gin').map((f) => Object.assign({}, f, { lhs: '\\frac{\\partial ' + D.G.out.id + '}{\\partial ' + f.node + '}' }))));
      case 'neuron.fw': {
        const r = D.it[s.t];
        if (!s.t) return X.nfw('L_{0} = ' + ntex(r.L, lang, 4));
        return X.nfwT('L_{' + s.t + '} = ' + ntex(r.L, lang, 4), 'L_{' + (s.t - 1) + '} = ' + ntex(D.it[s.t - 1].L, lang, 4), r.L < D.it[s.t - 1].L);
      }
      case 'neuron.bw': return X.nbw(ntex(D.it[s.t].d, lang, 4), D.it[s.t].d);
      case 'neuron.up': return X.nup(ntex(D.it[s.t + 1].w, lang, 4), ntex(D.it[s.t + 1].b, lang, 4));
      case 'layer.fw': return X.lfw(eqs(s.fields));
      case 'layer.act': return X.lact;
      case 'layer.gw': return X.lgw(D.lay.m, D.lay.n);
      case 'layer.gx': return X.lgx;
      case 'mlp.fw': return X.mfw(ntex(D.it[s.t].L, lang, 4));
      case 'mlp.out': return X.mout;
      case 'mlp.g2': return X.mg2;
      case 'mlp.d1': return X.md1;
      case 'mlp.g1': return X.mg1;
      case 'mlp.up': return X.mup;
      case 'check.plus': return X.plus(ntex(D.chk.fp, lang, 6), ntex(D.chk.fm, lang, 6));
      case 'check.num': return X.num(ntex(D.chk.gh, lang, 5));
      case 'check.rel': return X.rel(ntex(D.chk.r, lang, 5));
      case 'check.verdict': return p.check.bug === 'none' ? X.verdOk : X.verdBug;
      case 'check.diag': return X.diag(ntex(D.chk.gt, lang, 5), S(lang).causes[p.check.bug]);
      default: return ext(p) && ext(p).explain ? ext(p).explain(p, s, lang, KIT) : '';
    }
  }

  /** Памятка «Как решать» формата со ссылкой на раздел урока. */
  const HOWTO = {
    ru: {
      title: 'Как решать',
      link: 'Подробно — в уроке',
      graph: ['Прямой проход: значения узлов сверху вниз.', 'Обратный проход начинается с $\\bar f = 1$ на выходе.', 'Для узла $v$: у каждого потребителя $c$ — местная производная $\\frac{\\partial c}{\\partial v}$; $\\bar v = \\sum \\bar c\\,\\frac{\\partial c}{\\partial v}$.', 'Сопряжённые входов — частные производные $f$.'],
      neuron: ['Прямой проход: $z = wx + b$, $a = \\varphi(z)$, потери $L$.', 'Назад: $\\delta = \\frac{\\partial L}{\\partial a}\\,\\varphi\'(z)$, $\\frac{\\partial L}{\\partial w} = \\delta x$, $\\frac{\\partial L}{\\partial b} = \\delta$.', 'Шаг: $w_{t+1} = w_t + (-\\eta\\,\\frac{\\partial L}{\\partial w})$, так же $b$.', 'Прямой проход с новыми параметрами показывает, уменьшились ли потери.'],
      layer: ['Прямой проход: $z = Wx + b$ (и $a = \\varphi(z)$).', 'Через активацию: $\\bar z = \\bar a \\odot \\varphi\'(z)$.', '$\\bar W = \\bar z\\,x^{\\mathsf T}$ (форма как у $W$), $\\bar b = \\bar z$.', '$\\bar x = W^{\\mathsf T}\\bar z$ — это уходит в слой ниже.'],
      mlp: ['Прямой проход: $z^1$, $a^1$, $z^2$ (и $p$), потери.', '$\\delta^2$: $z^2 - y$ или $p - y$; затем $\\frac{\\partial L}{\\partial W^2} = \\delta^2 (a^1)^{\\mathsf T}$.', '$\\delta^1 = (W^2)^{\\mathsf T}\\delta^2 \\odot \\varphi\'(z^1)$, затем $\\frac{\\partial L}{\\partial W^1} = \\delta^1 x^{\\mathsf T}$.', 'Шаг: каждый параметр $\\theta + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$.'],
      gradcheck: ['Посчитайте $f(\\theta + h)$ и $f(\\theta - h)$ с 6 знаками.', '$\\hat g = \\frac{f(\\theta + h) - f(\\theta - h)}{2h}$.', '$r = \\frac{|g - \\hat g|}{\\max(|g|, |\\hat g|)}$ и вердикт.', 'Обратный проход сами — и чем ошибся коллега.'],
    },
    en: {
      title: 'How to solve',
      link: 'In detail — in the lesson',
      graph: ['Forward pass: the node values from top to bottom.', 'The backward pass starts with $\\bar f = 1$ at the output.', 'For a node $v$: for each consumer $c$ the local derivative $\\frac{\\partial c}{\\partial v}$; $\\bar v = \\sum \\bar c\\,\\frac{\\partial c}{\\partial v}$.', 'The adjoints of the inputs are the partial derivatives of $f$.'],
      neuron: ['Forward pass: $z = wx + b$, $a = \\varphi(z)$, the loss $L$.', 'Backwards: $\\delta = \\frac{\\partial L}{\\partial a}\\,\\varphi\'(z)$, $\\frac{\\partial L}{\\partial w} = \\delta x$, $\\frac{\\partial L}{\\partial b} = \\delta$.', 'Step: $w_{t+1} = w_t + (-\\eta\\,\\frac{\\partial L}{\\partial w})$, and the same for $b$.', 'A forward pass with the new parameters shows whether the loss went down.'],
      layer: ['Forward pass: $z = Wx + b$ (and $a = \\varphi(z)$).', 'Through the activation: $\\bar z = \\bar a \\odot \\varphi\'(z)$.', '$\\bar W = \\bar z\\,x^{\\mathsf T}$ (the shape of $W$), $\\bar b = \\bar z$.', '$\\bar x = W^{\\mathsf T}\\bar z$ — this goes to the layer below.'],
      mlp: ['Forward pass: $z^1$, $a^1$, $z^2$ (and $p$), the loss.', '$\\delta^2$: $z^2 - y$ or $p - y$; then $\\frac{\\partial L}{\\partial W^2} = \\delta^2 (a^1)^{\\mathsf T}$.', '$\\delta^1 = (W^2)^{\\mathsf T}\\delta^2 \\odot \\varphi\'(z^1)$, then $\\frac{\\partial L}{\\partial W^1} = \\delta^1 x^{\\mathsf T}$.', 'Step: every parameter $\\theta + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$.'],
      gradcheck: ['Compute $f(\\theta + h)$ and $f(\\theta - h)$ to 6 decimals.', '$\\hat g = \\frac{f(\\theta + h) - f(\\theta - h)}{2h}$.', '$r = \\frac{|g - \\hat g|}{\\max(|g|, |\\hat g|)}$ and the verdict.', 'The backward pass yourself — and what the colleague got wrong.'],
    },
    uz: {
      title: 'Qanday yechish',
      link: 'Batafsil — darsda',
      graph: ['To‘g‘ri o‘tish: tugun qiymatlari yuqoridan pastga.', 'Teskari o‘tish chiqishdagi $\\bar f = 1$ dan boshlanadi.', '$v$ tugun uchun: har bir $c$ iste’molchida mahalliy hosila $\\frac{\\partial c}{\\partial v}$; $\\bar v = \\sum \\bar c\\,\\frac{\\partial c}{\\partial v}$.', 'Kirishlar qo‘shmalari — $f$ ning xususiy hosilalari.'],
      neuron: ['To‘g‘ri o‘tish: $z = wx + b$, $a = \\varphi(z)$, $L$ yo‘qotish.', 'Orqaga: $\\delta = \\frac{\\partial L}{\\partial a}\\,\\varphi\'(z)$, $\\frac{\\partial L}{\\partial w} = \\delta x$, $\\frac{\\partial L}{\\partial b} = \\delta$.', 'Qadam: $w_{t+1} = w_t + (-\\eta\\,\\frac{\\partial L}{\\partial w})$, $b$ ham shunday.', 'Yangi parametrlar bilan to‘g‘ri o‘tish yo‘qotish kamayganini ko‘rsatadi.'],
      layer: ['To‘g‘ri o‘tish: $z = Wx + b$ (va $a = \\varphi(z)$).', 'Aktivatsiya orqali: $\\bar z = \\bar a \\odot \\varphi\'(z)$.', '$\\bar W = \\bar z\\,x^{\\mathsf T}$ ($W$ shaklida), $\\bar b = \\bar z$.', '$\\bar x = W^{\\mathsf T}\\bar z$ — bu pastki qatlamga ketadi.'],
      mlp: ['To‘g‘ri o‘tish: $z^1$, $a^1$, $z^2$ (va $p$), yo‘qotish.', '$\\delta^2$: $z^2 - y$ yoki $p - y$; keyin $\\frac{\\partial L}{\\partial W^2} = \\delta^2 (a^1)^{\\mathsf T}$.', '$\\delta^1 = (W^2)^{\\mathsf T}\\delta^2 \\odot \\varphi\'(z^1)$, keyin $\\frac{\\partial L}{\\partial W^1} = \\delta^1 x^{\\mathsf T}$.', 'Qadam: har bir parametr $\\theta + (-\\eta\\,\\frac{\\partial L}{\\partial \\theta})$.'],
      gradcheck: ['$f(\\theta + h)$ va $f(\\theta - h)$ ni 6 xona bilan hisoblang.', '$\\hat g = \\frac{f(\\theta + h) - f(\\theta - h)}{2h}$.', '$r = \\frac{|g - \\hat g|}{\\max(|g|, |\\hat g|)}$ va xulosa.', 'Teskari o‘tishni o‘zingiz — va hamkasb nimada adashgani.'],
    },
  };
  const HOWTO_LINK = { graph: ['8.1', 'backward'], neuron: ['8.1', 'bones'], layer: ['8.2', 'linear'], mlp: ['8.3', 'equations'], gradcheck: ['8.4', 'check'] };
  function howto(p, lang = 'ru') {
    if (ext(p)) return ext(p).howto(p, lang, KIT);
    const H = HOWTO[lang] || HOWTO.ru;
    const [lesson, anchor] = HOWTO_LINK[p.kind];
    return { title: H.title, items: H[p.kind].slice(), lesson, anchor, link: H.link + ' ' + lesson };
  }

  /* ------------------- справка поля: что это, формула, как считать, пример ------------------- */
  const FHELP = {
    ru: {
      node: { t: 'Значение узла (прямой проход)', what: 'Число, которое узел вычисляет из значений своих входов.', rule: 'v = \\varphi_v(\\text{входы})', how: ['Возьмите действие узла из условия.', 'Подставьте значения его входов — из условия или из узлов выше.'], exIn: '$q = x + y$, $x = 2$, $y = -1$', ex: ['q = 2 + (-1) = 1'], err: 'Узлы считаются строго по порядку: значение узла ниже ещё неизвестно.' },
      loc: { t: 'Местная производная', what: 'Как быстро меняется значение узла $c$, если чуть изменить один его вход $v$ (остальные входы стоят на месте).', rule: '\\frac{\\partial c}{\\partial v}', how: ['Продифференцируйте действие узла $c$ по входу $v$ по таблице.', 'Подставьте значения этого прохода.'], exIn: '$c = u\\cdot v$, $u = 3$, $v = -2$', ex: ['\\frac{\\partial c}{\\partial v} = u = 3', '\\frac{\\partial c}{\\partial u} = v = -2'], err: 'У произведения производная по одному множителю — другой множитель.' },
      adj: { t: 'Сопряжённое узла', what: 'Производная выхода по значению этого узла: насколько изменится выход, если узел чуть сдвинуть.', rule: '\\bar v = \\sum_{c:\\ v \\to c} \\bar c\\,\\frac{\\partial c}{\\partial v}', how: ['Найдите всех потребителей узла — узлы, у которых он среди входов.', 'Для каждого умножьте его сопряжённое на местную производную.', 'Сложите вклады.'], exIn: '$\\bar f = 1$, $f = q\\cdot z$, $z = -3$', ex: ['\\bar q = \\bar f\\cdot\\frac{\\partial f}{\\partial q} = 1\\cdot z = -3'], err: 'На развилке (узел используется дважды) вклады складываются, а не заменяют друг друга.' },
      gin: { t: 'Частная производная по входу', what: 'Сопряжённое входа: $\\bar x = \\frac{\\partial f}{\\partial x}$. Все входы — за один обратный проход.', rule: '\\bar x = \\sum_{c:\\ x \\to c} \\bar c\\,\\frac{\\partial c}{\\partial x}', how: ['Найдите все узлы, где встречается этот вход.', 'Сложите их сопряжённые, умноженные на местные производные.'], exIn: '$a = x\\cdot y$, $b = x^2$, $f = a + b$, $x = 2$, $y = 3$', ex: ['\\bar x = \\bar a\\cdot y + \\bar b\\cdot 2x = 1\\cdot 3 + 1\\cdot 4 = 7'], err: 'Вход, который встречается в двух узлах, получает два вклада.' },
      z: { t: 'Взвешенная сумма $z$', what: 'Вход нейрона до функции активации.', rule: 'z = \\sum_j w_j x_j + b', how: ['Умножьте каждый вес на свой вход.', 'Сложите и прибавьте сдвиг $b$.'], exIn: '$w = (1;\\ -2)$, $x = (3;\\ 1)$, $b = 0{,}5$', ex: ['z = 1\\cdot 3 + (-2)\\cdot 1 + 0{,}5 = 1{,}5'], err: 'Сдвиг $b$ прибавляется один раз, без множителя.' },
      a: { t: 'Выход нейрона $a = \\varphi(z)$', what: 'Функция активации, применённая к $z$.', rule: '\\sigma(z) = \\frac{1}{1 + e^{-z}},\\quad \\tanh z,\\quad \\max(0, z)', how: ['Возьмите $z$ этого нейрона.', 'Примените активацию из условия (в поле можно написать sigma(z0) или tanh(z0)).'], exIn: '$z = 0$', ex: ['\\sigma(0) = 0{,}5,\\quad \\tanh 0 = 0,\\quad \\max(0, 0) = 0'], err: 'ReLU обнуляет только отрицательные $z$; положительные проходят без изменений.' },
      loss: { t: 'Потери $L$', what: 'Насколько ответ сети далёк от правильного $y$.', rule: 'L = \\tfrac12(a - y)^2 \\ \\text{или}\\ L = -\\textstyle\\sum_k y_k \\ln p_k', how: ['Возьмите выход сети.', 'Подставьте выход и $y$ в формулу потерь из условия.'], exIn: '$a = 0{,}5$, $y = 1$', ex: ['L = \\tfrac12(0{,}5 - 1)^2 = 0{,}125'], err: 'В квадратичных потерях есть множитель $\\tfrac12$ — он делает производную просто $a - y$.' },
      dLa: { t: 'Производная потерь по выходу', what: 'С чего начинается обратный проход: как меняются потери при сдвиге выхода $a$.', rule: '\\frac{\\partial}{\\partial a}\\tfrac12(a - y)^2 = a - y,\\quad \\frac{\\partial}{\\partial a}\\mathrm{BCE} = \\frac{a - y}{a(1 - a)}', how: ['Продифференцируйте потери по $a$.', 'Подставьте $a$ и $y$.'], exIn: '$a = 0{,}5$, $y = 1$, квадратичные потери', ex: ['\\frac{\\partial L}{\\partial a} = 0{,}5 - 1 = -0{,}5'], err: 'Знак: $a - y$, а не $y - a$.' },
      phi: { t: 'Производная активации $\\varphi\'(z)$', what: 'Местная производная нейрона: во сколько раз активация усиливает или гасит изменение $z$.', rule: '\\sigma\' = \\sigma(1 - \\sigma),\\quad \\tanh\' = 1 - \\tanh^2,\\quad \\mathrm{ReLU}\' = [z > 0]', how: ['Возьмите уже посчитанное $a = \\varphi(z)$.', 'Подставьте в формулу производной.'], exIn: '$a = \\sigma(z) = 0{,}5$', ex: ["\\sigma'(z) = 0{,}5\\cdot(1 - 0{,}5) = 0{,}25"], err: 'Производная — в точке $z$, но через $a$: $\\sigma(1 - \\sigma)$, а не $z(1 - z)$.' },
      delta: { t: 'Ошибка нейрона $\\delta = \\frac{\\partial L}{\\partial z}$', what: 'Производная потерь по взвешенной сумме нейрона — главное число обратного прохода.', rule: '\\delta = \\frac{\\partial L}{\\partial a}\\cdot\\varphi\'(z)', how: ['Возьмите то, что пришло сверху: $\\frac{\\partial L}{\\partial a}$ (или сумму по выходам).', 'Умножьте на $\\varphi\'(z)$ этого нейрона.'], exIn: '$\\frac{\\partial L}{\\partial a} = -0{,}5$, $\\sigma\'(z) = 0{,}25$', ex: ['\\delta = -0{,}5\\cdot 0{,}25 = -0{,}125'], err: 'Без множителя $\\varphi\'(z)$ получится градиент по $a$, а не по $z$.' },
      zbar: { t: 'Градиент по $z$ слоя', what: 'Пришедший сверху $\\bar a$, пропущенный через активацию: поэлементно.', rule: '\\bar z_i = \\bar a_i\\,\\varphi\'(z_i)', how: ['Найдите $\\varphi\'(z_i)$ для каждого нейрона.', 'Умножьте на $\\bar a_i$ того же нейрона.'], exIn: '$\\bar a_1 = 2$, ReLU, $z_1 = -1$', ex: ['\\bar z_1 = 2\\cdot 0 = 0'], err: 'Активация поэлементная: никаких сумм — только $\\bar a_i$ на $\\varphi\'(z_i)$.' },
      gw: { t: 'Градиент веса', what: 'Вес умножает вход и ведёт в нейрон: его градиент — ошибка этого нейрона на этот вход.', rule: '\\frac{\\partial L}{\\partial w_{ij}} = \\delta_i\\,x_j\\quad (\\bar W = \\bar z\\,x^{\\mathsf T})', how: ['Найдите нейрон, куда ведёт вес, — его $\\delta_i$.', 'Найдите вход, который вес умножает, — $x_j$ (или $a_j$ слоя ниже).', 'Перемножьте.'], exIn: '$\\delta = -0{,}125$, $x = 2$', ex: ['\\frac{\\partial L}{\\partial w} = -0{,}125\\cdot 2 = -0{,}25'], err: 'Умножать на вход, а не на сам вес; во втором слое вход — $a^1$, а не $z^1$.' },
      gb: { t: 'Градиент сдвига', what: 'Сдвиг входит в $z$ с множителем 1, поэтому его градиент — ошибка нейрона.', rule: '\\frac{\\partial L}{\\partial b_i} = \\delta_i', how: ['Перепишите $\\delta$ (или $\\bar z$) этого нейрона.'], exIn: '$\\delta = -0{,}125$', ex: ['\\frac{\\partial L}{\\partial b} = -0{,}125'], err: 'Ни на что не умножайте: $\\frac{\\partial z}{\\partial b} = 1$.' },
      shift: { t: 'Сдвиг параметра', what: 'На сколько параметр сдвинется за шаг: против градиента, шагом $\\eta$.', rule: '-\\eta\\cdot g', how: ['Возьмите градиент параметра.', 'Умножьте на $-\\eta$.'], exIn: '$\\eta = 0{,}5$, $g = -0{,}25$', ex: ['-\\eta\\cdot g = -0{,}5\\cdot(-0{,}25) = 0{,}125'], err: 'Знак минус обязателен: при отрицательном градиенте параметр растёт.' },
      new: { t: 'Новое значение параметра', what: 'Параметр после шага градиентного спуска.', rule: 'w_{t+1} = w_t + (-\\eta\\cdot g)', how: ['Возьмите прежнее значение $w_t$.', 'Прибавьте сдвиг $-\\eta\\cdot g$ со своим знаком.'], exIn: '$w_0 = 2$, $\\eta = 0{,}5$, $g = -0{,}25$', ex: ['w_1 = 2 + (-0{,}5\\cdot(-0{,}25)) = 2{,}125'], err: 'Сдвиг прибавляется со своим знаком; шаг по градиенту, а не против, увеличит потери.' },
      newAll: { t: 'Новое значение параметра сети', what: 'Каждый вес и сдвиг после шага спуска.', rule: '\\theta_{t+1} = \\theta_t + \\Bigl(-\\eta\\,\\frac{\\partial L}{\\partial \\theta}\\Bigr)', how: ['Возьмите прежнее значение параметра.', 'Прибавьте $-\\eta$, умноженное на его градиент.'], exIn: '$W = 1$, $\\eta = 0{,}5$, $\\frac{\\partial L}{\\partial W} = 0{,}5$', ex: ['W\' = 1 + (-0{,}5\\cdot 0{,}5) = 0{,}75'], err: 'Градиент берётся в старых параметрах — все параметры сдвигаются одновременно.' },
      back: { t: 'Градиент, уходящий назад', what: 'Сумма ошибок выходов, взвешенная связями: столбец $W$, транспонированная матрица.', rule: '\\bar x_j = \\sum_i W_{ij}\\,\\bar z_i\\quad (\\bar x = W^{\\mathsf T}\\bar z)', how: ['Найдите все выходы $i$, куда ведёт вход $j$.', 'Умножьте вес связи $W_{ij}$ на ошибку выхода и сложите.'], exIn: '$W = \\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}$, $\\bar z = (1;\\ -1)$', ex: ['\\bar x_1 = 1\\cdot 1 + 3\\cdot(-1) = -2'], err: 'Столбец, а не строка: $W^{\\mathsf T}\\bar z$, а не $W\\bar z$.' },
      p: { t: 'Вероятность softmax', what: 'Выходы $z^2$, превращённые в вероятности: положительные, в сумме 1.', rule: 'p_k = \\frac{e^{z_k}}{\\sum_j e^{z_j}}', how: ['Посчитайте экспоненты всех выходов.', 'Разделите свою на сумму.'], exIn: '$z = (1;\\ 1)$', ex: ['p_1 = \\frac{e}{e + e} = 0{,}5'], err: 'Делить на сумму всех экспонент, а не на сумму самих $z$.' },
      d2: { t: 'Ошибка выхода $\\delta^2$', what: 'Производная потерь по выходам последнего слоя.', rule: '\\delta^2 = z^2 - y', how: ['Из выхода вычтите правильный ответ.'], exIn: '$z^2 = 6$, $y = 3$', ex: ['\\delta^2 = 6 - 3 = 3'], err: 'Порядок: $z - y$, а не $y - z$.' },
      d2soft: { t: 'Ошибка выхода $\\delta^2 = p - y$', what: 'Для softmax с перекрёстной энтропией производная по $z^2$ получается удивительно простой.', rule: '\\delta^2 = p - y', how: ['Из вероятностей вычтите вектор правильного ответа (одна единица, остальные нули).'], exIn: '$p = (0{,}5;\\ 0{,}5)$, $y = (0;\\ 1)$', ex: ['\\delta^2 = (0{,}5;\\ -0{,}5)'], err: 'Вычесть нужно и у неправильного класса — там $y = 0$, и $\\delta = p$.' },
      fpm: { t: 'Значение в сдвинутой точке', what: 'Функция при $\\theta + h$ (или $\\theta - h$); остальные входы те же.', rule: 'f(\\theta \\pm h)', how: ['Подставьте $\\theta + h$ вместо параметра.', 'Посчитайте всю функцию заново, держите 6 знаков после запятой.'], exIn: '$f = w^2$, $w = 3$, $h = 0{,}01$', ex: ['f(3{,}01) = 9{,}0601,\\quad f(2{,}99) = 8{,}9401'], err: 'Грубое округление губит проверку: разность значений мала.' },
      ghat: { t: 'Центральная разность $\\hat g$', what: 'Численная оценка производной по двум точкам, симметричным относительно $\\theta$.', rule: '\\hat g = \\frac{f(\\theta + h) - f(\\theta - h)}{2h}', how: ['Вычтите значения.', 'Разделите на $2h$.'], exIn: '$f(3{,}01) = 9{,}0601$, $f(2{,}99) = 8{,}9401$, $h = 0{,}01$', ex: ['\\hat g = \\frac{0{,}12}{0{,}02} = 6'], err: 'Делить на $2h$, а не на $h$.' },
      r: { t: 'Относительная ошибка $r$', what: 'Насколько аналитический градиент отличается от численного — в долях от большего из них.', rule: 'r = \\frac{|g - \\hat g|}{\\max(|g|, |\\hat g|)}', how: ['Модуль разности.', 'Разделите на больший из модулей.'], exIn: '$g = 3$, $\\hat g = 6$', ex: ['r = \\frac{3}{6} = 0{,}5'], err: 'Абсолютная разность ничего не говорит: у одного веса производная $10^{-6}$, у другого $10^{3}$.' },
      verdict: { t: 'Вердикт', what: 'Верен ли градиент коллеги — по величине $r$.', rule: 'r \\lesssim 10^{-3}:\\ \\text{верен};\\quad r \\gtrsim 10^{-2}:\\ \\text{ошибка}', how: ['Сравните $r$ с погрешностью разности при этом $h$ (около $h^2$).'], exIn: '$h = 0{,}01$', ex: ['r = 2\\cdot 10^{-5}\\ \\Rightarrow\\ \\text{верен}', 'r = 0{,}5\\ \\Rightarrow\\ \\text{ошибка}'], err: 'В двойной точности с $h = 10^{-5}$ порог гораздо строже ($10^{-7}$) — см. урок 8.4.' },
      gtrue: { t: 'Верный градиент', what: 'Сопряжённое параметра, посчитанное вами обратным проходом.', rule: '\\bar\\theta = \\frac{\\partial f}{\\partial \\theta}', how: ['Прямой проход по узлам.', 'Обратный проход от $\\bar f = 1$ до $\\theta$.'], exIn: '$f = q\\cdot z$, $q = x + y$', ex: ['\\bar x = \\bar q\\cdot 1 = z'], err: 'Сравнивайте с $\\hat g$: верный градиент должен с ним почти совпасть.' },
      shape: { t: 'Форма градиента', what: 'Градиент по параметру — матрица той же формы, что и сам параметр.', rule: '\\bar W \\in \\mathbb R^{m\\times n},\\ \\text{если}\\ W \\in \\mathbb R^{m\\times n}', how: ['Посмотрите на размер $W$: строк — сколько выходов, столбцов — сколько входов.'], exIn: '$W$ — 2 строки, 3 столбца', ex: ['\\bar W = \\bar z\\,x^{\\mathsf T}:\\ (2\\times1)(1\\times3) = 2\\times3'], err: '$x\\,\\bar z^{\\mathsf T}$ дало бы транспонированную форму.' },
      cause: { t: 'Причина ошибки', what: 'Сравните градиент коллеги с верным.', rule: 'g = -\\bar\\theta\\ \\text{(знак)},\\quad g \\ne \\bar\\theta\\ \\text{(путь или местная производная)}', how: ['Противоположный знак — перепутан знак.', 'Не хватает вклада одного из путей — на развилке присваивали вместо сложения.', 'Пропал множитель $\\varphi\'$ — забыта местная производная.'], exIn: '$\\bar\\theta = 7$, $g = 3$', ex: ['7 = 3 + 4:\\ \\text{пропущен путь}'], err: 'Ошибки нет, только если $r$ мало.' },
      x: { t: '', what: '', rule: '', how: [], exIn: '', ex: [], err: '' },
    },
  };
  // en и uz — те же ключи
  FHELP.en = {
    node: { t: 'Node value (forward pass)', what: 'The number the node computes from the values of its inputs.', rule: 'v = \\varphi_v(\\text{inputs})', how: ['Take the node’s operation from the statement.', 'Substitute the values of its inputs — from the statement or from the nodes above.'], exIn: '$q = x + y$, $x = 2$, $y = -1$', ex: ['q = 2 + (-1) = 1'], err: 'Nodes are computed strictly in order: the value of a node below is not known yet.' },
    loc: { t: 'Local derivative', what: 'How fast the value of node $c$ changes if one of its inputs $v$ changes slightly (the other inputs stay put).', rule: '\\frac{\\partial c}{\\partial v}', how: ['Differentiate the operation of node $c$ with respect to the input $v$ using the table.', 'Substitute the values of this pass.'], exIn: '$c = u\\cdot v$, $u = 3$, $v = -2$', ex: ['\\frac{\\partial c}{\\partial v} = u = 3', '\\frac{\\partial c}{\\partial u} = v = -2'], err: 'For a product, the derivative with respect to one factor is the other factor.' },
    adj: { t: 'Adjoint of a node', what: 'The derivative of the output with respect to the value of this node: how much the output changes if the node moves slightly.', rule: '\\bar v = \\sum_{c:\\ v \\to c} \\bar c\\,\\frac{\\partial c}{\\partial v}', how: ['Find all consumers of the node — the nodes that have it among their inputs.', 'For each, multiply its adjoint by the local derivative.', 'Add the contributions.'], exIn: '$\\bar f = 1$, $f = q\\cdot z$, $z = -3$', ex: ['\\bar q = \\bar f\\cdot\\frac{\\partial f}{\\partial q} = 1\\cdot z = -3'], err: 'At a fork (a node used twice) the contributions add up rather than replace each other.' },
    gin: { t: 'Partial derivative with respect to an input', what: 'The adjoint of an input: $\\bar x = \\frac{\\partial f}{\\partial x}$. All inputs — in one backward pass.', rule: '\\bar x = \\sum_{c:\\ x \\to c} \\bar c\\,\\frac{\\partial c}{\\partial x}', how: ['Find all nodes where this input occurs.', 'Add their adjoints multiplied by the local derivatives.'], exIn: '$a = x\\cdot y$, $b = x^2$, $f = a + b$, $x = 2$, $y = 3$', ex: ['\\bar x = \\bar a\\cdot y + \\bar b\\cdot 2x = 1\\cdot 3 + 1\\cdot 4 = 7'], err: 'An input occurring in two nodes gets two contributions.' },
    z: { t: 'Weighted sum $z$', what: 'The neuron’s input before the activation.', rule: 'z = \\sum_j w_j x_j + b', how: ['Multiply each weight by its input.', 'Add up and add the bias $b$.'], exIn: '$w = (1,\\ -2)$, $x = (3,\\ 1)$, $b = 0.5$', ex: ['z = 1\\cdot 3 + (-2)\\cdot 1 + 0.5 = 1.5'], err: 'The bias $b$ is added once, with no factor.' },
    a: { t: 'Neuron output $a = \\varphi(z)$', what: 'The activation applied to $z$.', rule: '\\sigma(z) = \\frac{1}{1 + e^{-z}},\\quad \\tanh z,\\quad \\max(0, z)', how: ['Take this neuron’s $z$.', 'Apply the activation from the statement (you can type sigma(z0) or tanh(z0) in the box).'], exIn: '$z = 0$', ex: ['\\sigma(0) = 0.5,\\quad \\tanh 0 = 0,\\quad \\max(0, 0) = 0'], err: 'ReLU zeroes only negative $z$; positive values pass unchanged.' },
    loss: { t: 'Loss $L$', what: 'How far the network’s answer is from the right $y$.', rule: 'L = \\tfrac12(a - y)^2 \\ \\text{or}\\ L = -\\textstyle\\sum_k y_k \\ln p_k', how: ['Take the network output.', 'Substitute the output and $y$ into the loss formula of the statement.'], exIn: '$a = 0.5$, $y = 1$', ex: ['L = \\tfrac12(0.5 - 1)^2 = 0.125'], err: 'The squared loss has the factor $\\tfrac12$ — it makes the derivative simply $a - y$.' },
    dLa: { t: 'Derivative of the loss with respect to the output', what: 'Where the backward pass starts: how the loss changes when the output $a$ moves.', rule: '\\frac{\\partial}{\\partial a}\\tfrac12(a - y)^2 = a - y,\\quad \\frac{\\partial}{\\partial a}\\mathrm{BCE} = \\frac{a - y}{a(1 - a)}', how: ['Differentiate the loss with respect to $a$.', 'Substitute $a$ and $y$.'], exIn: '$a = 0.5$, $y = 1$, squared loss', ex: ['\\frac{\\partial L}{\\partial a} = 0.5 - 1 = -0.5'], err: 'The sign: $a - y$, not $y - a$.' },
    phi: { t: 'Derivative of the activation $\\varphi\'(z)$', what: 'The neuron’s local derivative: how much the activation amplifies or damps a change of $z$.', rule: '\\sigma\' = \\sigma(1 - \\sigma),\\quad \\tanh\' = 1 - \\tanh^2,\\quad \\mathrm{ReLU}\' = [z > 0]', how: ['Take the already computed $a = \\varphi(z)$.', 'Substitute it into the derivative formula.'], exIn: '$a = \\sigma(z) = 0.5$', ex: ["\\sigma'(z) = 0.5\\cdot(1 - 0.5) = 0.25"], err: 'The derivative is at the point $z$ but expressed through $a$: $\\sigma(1 - \\sigma)$, not $z(1 - z)$.' },
    delta: { t: 'Neuron error $\\delta = \\frac{\\partial L}{\\partial z}$', what: 'The derivative of the loss with respect to the neuron’s weighted sum — the key number of the backward pass.', rule: '\\delta = \\frac{\\partial L}{\\partial a}\\cdot\\varphi\'(z)', how: ['Take what came from above: $\\frac{\\partial L}{\\partial a}$ (or the sum over the outputs).', 'Multiply by this neuron’s $\\varphi\'(z)$.'], exIn: '$\\frac{\\partial L}{\\partial a} = -0.5$, $\\sigma\'(z) = 0.25$', ex: ['\\delta = -0.5\\cdot 0.25 = -0.125'], err: 'Without the factor $\\varphi\'(z)$ you get the gradient with respect to $a$, not $z$.' },
    zbar: { t: 'Gradient with respect to the layer’s $z$', what: 'The incoming $\\bar a$ passed through the activation, elementwise.', rule: '\\bar z_i = \\bar a_i\\,\\varphi\'(z_i)', how: ['Find $\\varphi\'(z_i)$ for each neuron.', 'Multiply by $\\bar a_i$ of the same neuron.'], exIn: '$\\bar a_1 = 2$, ReLU, $z_1 = -1$', ex: ['\\bar z_1 = 2\\cdot 0 = 0'], err: 'The activation is elementwise: no sums — just $\\bar a_i$ times $\\varphi\'(z_i)$.' },
    gw: { t: 'Weight gradient', what: 'A weight multiplies an input and leads into a neuron: its gradient is that neuron’s error times that input.', rule: '\\frac{\\partial L}{\\partial w_{ij}} = \\delta_i\\,x_j\\quad (\\bar W = \\bar z\\,x^{\\mathsf T})', how: ['Find the neuron the weight leads into — its $\\delta_i$.', 'Find the input the weight multiplies — $x_j$ (or $a_j$ of the layer below).', 'Multiply.'], exIn: '$\\delta = -0.125$, $x = 2$', ex: ['\\frac{\\partial L}{\\partial w} = -0.125\\cdot 2 = -0.25'], err: 'Multiply by the input, not by the weight itself; in the second layer the input is $a^1$, not $z^1$.' },
    gb: { t: 'Bias gradient', what: 'The bias enters $z$ with factor 1, so its gradient is the neuron’s error.', rule: '\\frac{\\partial L}{\\partial b_i} = \\delta_i', how: ['Copy the $\\delta$ (or $\\bar z$) of this neuron.'], exIn: '$\\delta = -0.125$', ex: ['\\frac{\\partial L}{\\partial b} = -0.125'], err: 'Do not multiply by anything: $\\frac{\\partial z}{\\partial b} = 1$.' },
    shift: { t: 'Parameter shift', what: 'How much the parameter moves in one step: against the gradient, with step $\\eta$.', rule: '-\\eta\\cdot g', how: ['Take the parameter’s gradient.', 'Multiply by $-\\eta$.'], exIn: '$\\eta = 0.5$, $g = -0.25$', ex: ['-\\eta\\cdot g = -0.5\\cdot(-0.25) = 0.125'], err: 'The minus sign is essential: with a negative gradient the parameter grows.' },
    new: { t: 'New parameter value', what: 'The parameter after a gradient-descent step.', rule: 'w_{t+1} = w_t + (-\\eta\\cdot g)', how: ['Take the old value $w_t$.', 'Add the shift $-\\eta\\cdot g$ with its own sign.'], exIn: '$w_0 = 2$, $\\eta = 0.5$, $g = -0.25$', ex: ['w_1 = 2 + (-0.5\\cdot(-0.25)) = 2.125'], err: 'The shift is added with its own sign; a step along the gradient instead of against it increases the loss.' },
    newAll: { t: 'New value of a network parameter', what: 'Every weight and bias after the descent step.', rule: '\\theta_{t+1} = \\theta_t + \\Bigl(-\\eta\\,\\frac{\\partial L}{\\partial \\theta}\\Bigr)', how: ['Take the old value of the parameter.', 'Add $-\\eta$ times its gradient.'], exIn: '$W = 1$, $\\eta = 0.5$, $\\frac{\\partial L}{\\partial W} = 0.5$', ex: ['W\' = 1 + (-0.5\\cdot 0.5) = 0.75'], err: 'The gradient is taken at the old parameters — all parameters move at the same time.' },
    back: { t: 'The gradient going back', what: 'The sum of the output errors weighted by the connections: a column of $W$, the transposed matrix.', rule: '\\bar x_j = \\sum_i W_{ij}\\,\\bar z_i\\quad (\\bar x = W^{\\mathsf T}\\bar z)', how: ['Find all outputs $i$ that input $j$ leads to.', 'Multiply the connection weight $W_{ij}$ by the output error and add up.'], exIn: '$W = \\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}$, $\\bar z = (1,\\ -1)$', ex: ['\\bar x_1 = 1\\cdot 1 + 3\\cdot(-1) = -2'], err: 'A column, not a row: $W^{\\mathsf T}\\bar z$, not $W\\bar z$.' },
    p: { t: 'Softmax probability', what: 'The outputs $z^2$ turned into probabilities: positive, summing to 1.', rule: 'p_k = \\frac{e^{z_k}}{\\sum_j e^{z_j}}', how: ['Compute the exponentials of all outputs.', 'Divide your own by the sum.'], exIn: '$z = (1,\\ 1)$', ex: ['p_1 = \\frac{e}{e + e} = 0.5'], err: 'Divide by the sum of all exponentials, not by the sum of the $z$ themselves.' },
    d2: { t: 'Output error $\\delta^2$', what: 'The derivative of the loss with respect to the outputs of the last layer.', rule: '\\delta^2 = z^2 - y', how: ['Subtract the right answer from the output.'], exIn: '$z^2 = 6$, $y = 3$', ex: ['\\delta^2 = 6 - 3 = 3'], err: 'The order: $z - y$, not $y - z$.' },
    d2soft: { t: 'Output error $\\delta^2 = p - y$', what: 'For softmax with cross-entropy the derivative with respect to $z^2$ is surprisingly simple.', rule: '\\delta^2 = p - y', how: ['Subtract the vector of the right answer (one 1, the rest 0) from the probabilities.'], exIn: '$p = (0.5,\\ 0.5)$, $y = (0,\\ 1)$', ex: ['\\delta^2 = (0.5,\\ -0.5)'], err: 'Subtract for the wrong class too — there $y = 0$ and $\\delta = p$.' },
    fpm: { t: 'Value at a shifted point', what: 'The function at $\\theta + h$ (or $\\theta - h$); the other inputs are the same.', rule: 'f(\\theta \\pm h)', how: ['Substitute $\\theta + h$ for the parameter.', 'Recompute the whole function, keep 6 decimal places.'], exIn: '$f = w^2$, $w = 3$, $h = 0.01$', ex: ['f(3.01) = 9.0601,\\quad f(2.99) = 8.9401'], err: 'Coarse rounding ruins the check: the difference of the values is small.' },
    ghat: { t: 'Central difference $\\hat g$', what: 'A numerical estimate of the derivative from two points symmetric about $\\theta$.', rule: '\\hat g = \\frac{f(\\theta + h) - f(\\theta - h)}{2h}', how: ['Subtract the values.', 'Divide by $2h$.'], exIn: '$f(3.01) = 9.0601$, $f(2.99) = 8.9401$, $h = 0.01$', ex: ['\\hat g = \\frac{0.12}{0.02} = 6'], err: 'Divide by $2h$, not by $h$.' },
    r: { t: 'Relative error $r$', what: 'How much the analytic gradient differs from the numerical one — as a fraction of the larger of them.', rule: 'r = \\frac{|g - \\hat g|}{\\max(|g|, |\\hat g|)}', how: ['The absolute value of the difference.', 'Divide by the larger absolute value.'], exIn: '$g = 3$, $\\hat g = 6$', ex: ['r = \\frac{3}{6} = 0.5'], err: 'The absolute difference says nothing: one weight has derivative $10^{-6}$, another $10^{3}$.' },
    verdict: { t: 'Verdict', what: 'Whether the colleague’s gradient is correct — judged by $r$.', rule: 'r \\lesssim 10^{-3}:\\ \\text{correct};\\quad r \\gtrsim 10^{-2}:\\ \\text{bug}', how: ['Compare $r$ with the error of the difference at this $h$ (about $h^2$).'], exIn: '$h = 0.01$', ex: ['r = 2\\cdot 10^{-5}\\ \\Rightarrow\\ \\text{correct}', 'r = 0.5\\ \\Rightarrow\\ \\text{bug}'], err: 'In double precision with $h = 10^{-5}$ the threshold is much stricter ($10^{-7}$) — see lesson 8.4.' },
    gtrue: { t: 'The correct gradient', what: 'The adjoint of the parameter computed by you with a backward pass.', rule: '\\bar\\theta = \\frac{\\partial f}{\\partial \\theta}', how: ['A forward pass through the nodes.', 'A backward pass from $\\bar f = 1$ to $\\theta$.'], exIn: '$f = q\\cdot z$, $q = x + y$', ex: ['\\bar x = \\bar q\\cdot 1 = z'], err: 'Compare with $\\hat g$: the correct gradient must almost coincide with it.' },
    shape: { t: 'Shape of the gradient', what: 'The gradient with respect to a parameter is a matrix of the same shape as the parameter itself.', rule: '\\bar W \\in \\mathbb R^{m\\times n}\\ \\text{if}\\ W \\in \\mathbb R^{m\\times n}', how: ['Look at the size of $W$: as many rows as outputs, as many columns as inputs.'], exIn: '$W$ has 2 rows and 3 columns', ex: ['\\bar W = \\bar z\\,x^{\\mathsf T}:\\ (2\\times1)(1\\times3) = 2\\times3'], err: '$x\\,\\bar z^{\\mathsf T}$ would give the transposed shape.' },
    cause: { t: 'The cause of the bug', what: 'Compare the colleague’s gradient with the correct one.', rule: 'g = -\\bar\\theta\\ \\text{(sign)},\\quad g \\ne \\bar\\theta\\ \\text{(path or local derivative)}', how: ['The opposite sign — the sign is flipped.', 'A contribution of one path is missing — at a fork they assigned instead of adding.', 'A factor $\\varphi\'$ is missing — a local derivative was forgotten.'], exIn: '$\\bar\\theta = 7$, $g = 3$', ex: ['7 = 3 + 4:\\ \\text{a path is missing}'], err: 'There is no bug only if $r$ is small.' },
    x: { t: '', what: '', rule: '', how: [], exIn: '', ex: [], err: '' },
  };
  FHELP.uz = {
    node: { t: 'Tugun qiymati (to‘g‘ri o‘tish)', what: 'Tugun o‘z kirishlari qiymatlaridan hisoblaydigan son.', rule: 'v = \\varphi_v(\\text{kirishlar})', how: ['Tugun amalini shartdan oling.', 'Uning kirishlari qiymatlarini qo‘ying — shartdan yoki yuqoridagi tugunlardan.'], exIn: '$q = x + y$, $x = 2$, $y = -1$', ex: ['q = 2 + (-1) = 1'], err: 'Tugunlar qat’iy tartibda hisoblanadi: pastdagi tugun qiymati hali noma’lum.' },
    loc: { t: 'Mahalliy hosila', what: '$c$ tugun qiymati uning bitta $v$ kirishi biroz o‘zgarsa qanchalik tez o‘zgaradi (qolgan kirishlar joyida).', rule: '\\frac{\\partial c}{\\partial v}', how: ['$c$ tugun amalini jadval bo‘yicha $v$ kirish bo‘yicha differensiallang.', 'Shu o‘tish qiymatlarini qo‘ying.'], exIn: '$c = u\\cdot v$, $u = 3$, $v = -2$', ex: ['\\frac{\\partial c}{\\partial v} = u = 3', '\\frac{\\partial c}{\\partial u} = v = -2'], err: 'Ko‘paytmada bitta ko‘paytuvchi bo‘yicha hosila — ikkinchi ko‘paytuvchi.' },
    adj: { t: 'Tugun qo‘shmasi', what: 'Chiqishning shu tugun qiymati bo‘yicha hosilasi: tugun biroz siljisa, chiqish qanchaga o‘zgaradi.', rule: '\\bar v = \\sum_{c:\\ v \\to c} \\bar c\\,\\frac{\\partial c}{\\partial v}', how: ['Tugunning barcha iste’molchilarini toping — kirishlari orasida u bor tugunlar.', 'Har birining qo‘shmasini mahalliy hosilaga ko‘paytiring.', 'Hissalarni qo‘shing.'], exIn: '$\\bar f = 1$, $f = q\\cdot z$, $z = -3$', ex: ['\\bar q = \\bar f\\cdot\\frac{\\partial f}{\\partial q} = 1\\cdot z = -3'], err: 'Tarmoqlanishda (tugun ikki marta ishlatilsa) hissalar bir-birini almashtirmaydi, qo‘shiladi.' },
    gin: { t: 'Kirish bo‘yicha xususiy hosila', what: 'Kirish qo‘shmasi: $\\bar x = \\frac{\\partial f}{\\partial x}$. Barcha kirishlar — bitta teskari o‘tishda.', rule: '\\bar x = \\sum_{c:\\ x \\to c} \\bar c\\,\\frac{\\partial c}{\\partial x}', how: ['Shu kirish uchraydigan barcha tugunlarni toping.', 'Ularning qo‘shmalarini mahalliy hosilalarga ko‘paytirib qo‘shing.'], exIn: '$a = x\\cdot y$, $b = x^2$, $f = a + b$, $x = 2$, $y = 3$', ex: ['\\bar x = \\bar a\\cdot y + \\bar b\\cdot 2x = 1\\cdot 3 + 1\\cdot 4 = 7'], err: 'Ikki tugunda uchraydigan kirish ikkita hissa oladi.' },
    z: { t: '$z$ vaznli yig‘indi', what: 'Neyronning aktivatsiyadan oldingi kirishi.', rule: 'z = \\sum_j w_j x_j + b', how: ['Har bir og‘irlikni o‘z kirishiga ko‘paytiring.', 'Qo‘shing va $b$ siljishni qo‘shing.'], exIn: '$w = (1;\\ -2)$, $x = (3;\\ 1)$, $b = 0{,}5$', ex: ['z = 1\\cdot 3 + (-2)\\cdot 1 + 0{,}5 = 1{,}5'], err: '$b$ siljish bir marta, ko‘paytuvchisiz qo‘shiladi.' },
    a: { t: 'Neyron chiqishi $a = \\varphi(z)$', what: '$z$ ga qo‘llangan aktivatsiya funksiyasi.', rule: '\\sigma(z) = \\frac{1}{1 + e^{-z}},\\quad \\tanh z,\\quad \\max(0, z)', how: ['Shu neyronning $z$ ini oling.', 'Shartdagi aktivatsiyani qo‘llang (maydonga sigma(z0) yoki tanh(z0) yozish mumkin).'], exIn: '$z = 0$', ex: ['\\sigma(0) = 0{,}5,\\quad \\tanh 0 = 0,\\quad \\max(0, 0) = 0'], err: 'ReLU faqat manfiy $z$ ni nolga aylantiradi; musbatlari o‘zgarmay o‘tadi.' },
    loss: { t: '$L$ yo‘qotish', what: 'Tarmoq javobi to‘g‘ri $y$ dan qanchalik uzoq.', rule: 'L = \\tfrac12(a - y)^2 \\ \\text{yoki}\\ L = -\\textstyle\\sum_k y_k \\ln p_k', how: ['Tarmoq chiqishini oling.', 'Chiqish va $y$ ni shartdagi yo‘qotish formulasiga qo‘ying.'], exIn: '$a = 0{,}5$, $y = 1$', ex: ['L = \\tfrac12(0{,}5 - 1)^2 = 0{,}125'], err: 'Kvadratik yo‘qotishda $\\tfrac12$ ko‘paytuvchi bor — u hosilani oddiygina $a - y$ qiladi.' },
    dLa: { t: 'Yo‘qotishning chiqish bo‘yicha hosilasi', what: 'Teskari o‘tish shundan boshlanadi: $a$ chiqish siljisa, yo‘qotish qanday o‘zgaradi.', rule: '\\frac{\\partial}{\\partial a}\\tfrac12(a - y)^2 = a - y,\\quad \\frac{\\partial}{\\partial a}\\mathrm{BCE} = \\frac{a - y}{a(1 - a)}', how: ['Yo‘qotishni $a$ bo‘yicha differensiallang.', '$a$ va $y$ ni qo‘ying.'], exIn: '$a = 0{,}5$, $y = 1$, kvadratik yo‘qotish', ex: ['\\frac{\\partial L}{\\partial a} = 0{,}5 - 1 = -0{,}5'], err: 'Ishora: $y - a$ emas, $a - y$.' },
    phi: { t: 'Aktivatsiya hosilasi $\\varphi\'(z)$', what: 'Neyronning mahalliy hosilasi: aktivatsiya $z$ o‘zgarishini necha marta kuchaytiradi yoki so‘ndiradi.', rule: '\\sigma\' = \\sigma(1 - \\sigma),\\quad \\tanh\' = 1 - \\tanh^2,\\quad \\mathrm{ReLU}\' = [z > 0]', how: ['Hisoblangan $a = \\varphi(z)$ ni oling.', 'Hosila formulasiga qo‘ying.'], exIn: '$a = \\sigma(z) = 0{,}5$', ex: ["\\sigma'(z) = 0{,}5\\cdot(1 - 0{,}5) = 0{,}25"], err: 'Hosila $z$ nuqtada, lekin $a$ orqali: $z(1 - z)$ emas, $\\sigma(1 - \\sigma)$.' },
    delta: { t: 'Neyron xatosi $\\delta = \\frac{\\partial L}{\\partial z}$', what: 'Yo‘qotishning neyron vaznli yig‘indisi bo‘yicha hosilasi — teskari o‘tishning asosiy soni.', rule: '\\delta = \\frac{\\partial L}{\\partial a}\\cdot\\varphi\'(z)', how: ['Yuqoridan kelganini oling: $\\frac{\\partial L}{\\partial a}$ (yoki chiqishlar bo‘yicha yig‘indi).', 'Shu neyronning $\\varphi\'(z)$ iga ko‘paytiring.'], exIn: '$\\frac{\\partial L}{\\partial a} = -0{,}5$, $\\sigma\'(z) = 0{,}25$', ex: ['\\delta = -0{,}5\\cdot 0{,}25 = -0{,}125'], err: '$\\varphi\'(z)$ ko‘paytuvchisiz $z$ bo‘yicha emas, $a$ bo‘yicha gradiyent chiqadi.' },
    zbar: { t: 'Qatlam $z$ i bo‘yicha gradiyent', what: 'Yuqoridan kelgan $\\bar a$ aktivatsiyadan elementlab o‘tkazilgan.', rule: '\\bar z_i = \\bar a_i\\,\\varphi\'(z_i)', how: ['Har bir neyron uchun $\\varphi\'(z_i)$ ni toping.', 'Shu neyronning $\\bar a_i$ iga ko‘paytiring.'], exIn: '$\\bar a_1 = 2$, ReLU, $z_1 = -1$', ex: ['\\bar z_1 = 2\\cdot 0 = 0'], err: 'Aktivatsiya elementlab: hech qanday yig‘indi yo‘q — faqat $\\bar a_i$ ning $\\varphi\'(z_i)$ ga ko‘paytmasi.' },
    gw: { t: 'Og‘irlik gradiyenti', what: 'Og‘irlik kirishni ko‘paytiradi va neyronga olib boradi: uning gradiyenti — shu neyron xatosi shu kirishga ko‘paytirilgan.', rule: '\\frac{\\partial L}{\\partial w_{ij}} = \\delta_i\\,x_j\\quad (\\bar W = \\bar z\\,x^{\\mathsf T})', how: ['Og‘irlik olib boradigan neyronni toping — uning $\\delta_i$ si.', 'Og‘irlik ko‘paytiradigan kirishni toping — $x_j$ (yoki pastki qatlamning $a_j$ si).', 'Ko‘paytiring.'], exIn: '$\\delta = -0{,}125$, $x = 2$', ex: ['\\frac{\\partial L}{\\partial w} = -0{,}125\\cdot 2 = -0{,}25'], err: 'Og‘irlikning o‘ziga emas, kirishga ko‘paytiring; ikkinchi qatlamda kirish — $z^1$ emas, $a^1$.' },
    gb: { t: 'Siljish gradiyenti', what: 'Siljish $z$ ga 1 ko‘paytuvchi bilan kiradi, shuning uchun uning gradiyenti — neyron xatosi.', rule: '\\frac{\\partial L}{\\partial b_i} = \\delta_i', how: ['Shu neyronning $\\delta$ (yoki $\\bar z$) sini ko‘chiring.'], exIn: '$\\delta = -0{,}125$', ex: ['\\frac{\\partial L}{\\partial b} = -0{,}125'], err: 'Hech narsaga ko‘paytirmang: $\\frac{\\partial z}{\\partial b} = 1$.' },
    shift: { t: 'Parametr siljishi', what: 'Parametr bir qadamda qanchaga siljiydi: gradiyentga qarshi, $\\eta$ qadam bilan.', rule: '-\\eta\\cdot g', how: ['Parametr gradiyentini oling.', '$-\\eta$ ga ko‘paytiring.'], exIn: '$\\eta = 0{,}5$, $g = -0{,}25$', ex: ['-\\eta\\cdot g = -0{,}5\\cdot(-0{,}25) = 0{,}125'], err: 'Minus ishora shart: gradiyent manfiy bo‘lsa, parametr o‘sadi.' },
    new: { t: 'Parametrning yangi qiymati', what: 'Gradiyent tushish qadamidan keyingi parametr.', rule: 'w_{t+1} = w_t + (-\\eta\\cdot g)', how: ['Oldingi $w_t$ qiymatni oling.', '$-\\eta\\cdot g$ siljishni o‘z ishorasi bilan qo‘shing.'], exIn: '$w_0 = 2$, $\\eta = 0{,}5$, $g = -0{,}25$', ex: ['w_1 = 2 + (-0{,}5\\cdot(-0{,}25)) = 2{,}125'], err: 'Siljish o‘z ishorasi bilan qo‘shiladi; gradiyentga qarshi emas, u bo‘ylab qadam yo‘qotishni oshiradi.' },
    newAll: { t: 'Tarmoq parametrining yangi qiymati', what: 'Tushish qadamidan keyingi har bir og‘irlik va siljish.', rule: '\\theta_{t+1} = \\theta_t + \\Bigl(-\\eta\\,\\frac{\\partial L}{\\partial \\theta}\\Bigr)', how: ['Parametrning oldingi qiymatini oling.', '$-\\eta$ ning uning gradiyentiga ko‘paytmasini qo‘shing.'], exIn: '$W = 1$, $\\eta = 0{,}5$, $\\frac{\\partial L}{\\partial W} = 0{,}5$', ex: ['W\' = 1 + (-0{,}5\\cdot 0{,}5) = 0{,}75'], err: 'Gradiyent eski parametrlarda olinadi — barcha parametrlar bir vaqtda siljiydi.' },
    back: { t: 'Orqaga ketadigan gradiyent', what: 'Chiqish xatolarining bog‘lanishlar bilan vaznli yig‘indisi: $W$ ustuni, transponirlangan matritsa.', rule: '\\bar x_j = \\sum_i W_{ij}\\,\\bar z_i\\quad (\\bar x = W^{\\mathsf T}\\bar z)', how: ['$j$ kirish olib boradigan barcha $i$ chiqishlarni toping.', '$W_{ij}$ bog‘lanish og‘irligini chiqish xatosiga ko‘paytirib qo‘shing.'], exIn: '$W = \\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}$, $\\bar z = (1;\\ -1)$', ex: ['\\bar x_1 = 1\\cdot 1 + 3\\cdot(-1) = -2'], err: 'Satr emas, ustun: $W\\bar z$ emas, $W^{\\mathsf T}\\bar z$.' },
    p: { t: 'Softmax ehtimolligi', what: '$z^2$ chiqishlar ehtimolliklarga aylantirilgan: musbat, yig‘indisi 1.', rule: 'p_k = \\frac{e^{z_k}}{\\sum_j e^{z_j}}', how: ['Barcha chiqishlar eksponentalarini hisoblang.', 'O‘zinikini yig‘indiga bo‘ling.'], exIn: '$z = (1;\\ 1)$', ex: ['p_1 = \\frac{e}{e + e} = 0{,}5'], err: '$z$ larning o‘zi yig‘indisiga emas, barcha eksponentalar yig‘indisiga bo‘ling.' },
    d2: { t: 'Chiqish xatosi $\\delta^2$', what: 'Yo‘qotishning oxirgi qatlam chiqishlari bo‘yicha hosilasi.', rule: '\\delta^2 = z^2 - y', how: ['Chiqishdan to‘g‘ri javobni ayiring.'], exIn: '$z^2 = 6$, $y = 3$', ex: ['\\delta^2 = 6 - 3 = 3'], err: 'Tartib: $y - z$ emas, $z - y$.' },
    d2soft: { t: 'Chiqish xatosi $\\delta^2 = p - y$', what: 'Kross-entropiyali softmax uchun $z^2$ bo‘yicha hosila ajablanarli darajada sodda.', rule: '\\delta^2 = p - y', how: ['Ehtimolliklardan to‘g‘ri javob vektorini (bitta 1, qolganlari 0) ayiring.'], exIn: '$p = (0{,}5;\\ 0{,}5)$, $y = (0;\\ 1)$', ex: ['\\delta^2 = (0{,}5;\\ -0{,}5)'], err: 'Noto‘g‘ri sinfda ham ayirish kerak — u yerda $y = 0$ va $\\delta = p$.' },
    fpm: { t: 'Siljitilgan nuqtadagi qiymat', what: '$\\theta + h$ (yoki $\\theta - h$) dagi funksiya; qolgan kirishlar o‘sha.', rule: 'f(\\theta \\pm h)', how: ['Parametr o‘rniga $\\theta + h$ ni qo‘ying.', 'Butun funksiyani qayta hisoblang, verguldan keyin 6 ta raqam qoldiring.'], exIn: '$f = w^2$, $w = 3$, $h = 0{,}01$', ex: ['f(3{,}01) = 9{,}0601,\\quad f(2{,}99) = 8{,}9401'], err: 'Qo‘pol yaxlitlash tekshiruvni buzadi: qiymatlar ayirmasi kichik.' },
    ghat: { t: 'Markaziy ayirma $\\hat g$', what: '$\\theta$ ga nisbatan simmetrik ikki nuqta bo‘yicha hosilaning sonli bahosi.', rule: '\\hat g = \\frac{f(\\theta + h) - f(\\theta - h)}{2h}', how: ['Qiymatlarni ayiring.', '$2h$ ga bo‘ling.'], exIn: '$f(3{,}01) = 9{,}0601$, $f(2{,}99) = 8{,}9401$, $h = 0{,}01$', ex: ['\\hat g = \\frac{0{,}12}{0{,}02} = 6'], err: '$h$ ga emas, $2h$ ga bo‘ling.' },
    r: { t: '$r$ nisbiy xato', what: 'Analitik gradiyent sonlisidan qanchalik farq qiladi — kattasining ulushlarida.', rule: 'r = \\frac{|g - \\hat g|}{\\max(|g|, |\\hat g|)}', how: ['Ayirma moduli.', 'Modullarning kattasiga bo‘ling.'], exIn: '$g = 3$, $\\hat g = 6$', ex: ['r = \\frac{3}{6} = 0{,}5'], err: 'Absolyut ayirma hech narsa demaydi: bir og‘irlik hosilasi $10^{-6}$, boshqasiniki $10^{3}$.' },
    verdict: { t: 'Xulosa', what: 'Hamkasb gradiyenti to‘g‘rimi — $r$ kattaligi bo‘yicha.', rule: 'r \\lesssim 10^{-3}:\\ \\text{to‘g‘ri};\\quad r \\gtrsim 10^{-2}:\\ \\text{xato}', how: ['$r$ ni shu $h$ dagi ayirma xatoligi (taxminan $h^2$) bilan solishtiring.'], exIn: '$h = 0{,}01$', ex: ['r = 2\\cdot 10^{-5}\\ \\Rightarrow\\ \\text{to‘g‘ri}', 'r = 0{,}5\\ \\Rightarrow\\ \\text{xato}'], err: 'Ikkilangan aniqlikda $h = 10^{-5}$ bilan chegara ancha qat’iy ($10^{-7}$) — 8.4-darsga qarang.' },
    gtrue: { t: 'To‘g‘ri gradiyent', what: 'Parametr qo‘shmasi — teskari o‘tish bilan o‘zingiz hisoblagan.', rule: '\\bar\\theta = \\frac{\\partial f}{\\partial \\theta}', how: ['Tugunlar bo‘yicha to‘g‘ri o‘tish.', '$\\bar f = 1$ dan $\\theta$ gacha teskari o‘tish.'], exIn: '$f = q\\cdot z$, $q = x + y$', ex: ['\\bar x = \\bar q\\cdot 1 = z'], err: '$\\hat g$ bilan solishtiring: to‘g‘ri gradiyent u bilan deyarli mos tushishi kerak.' },
    shape: { t: 'Gradiyent shakli', what: 'Parametr bo‘yicha gradiyent — parametrning o‘zi shaklidagi matritsa.', rule: '\\bar W \\in \\mathbb R^{m\\times n},\\ \\text{agar}\\ W \\in \\mathbb R^{m\\times n}', how: ['$W$ o‘lchamiga qarang: satrlar — chiqishlar soni, ustunlar — kirishlar soni.'], exIn: '$W$ — 2 satr, 3 ustun', ex: ['\\bar W = \\bar z\\,x^{\\mathsf T}:\\ (2\\times1)(1\\times3) = 2\\times3'], err: '$x\\,\\bar z^{\\mathsf T}$ transponirlangan shaklni berardi.' },
    cause: { t: 'Xato sababi', what: 'Hamkasb gradiyentini to‘g‘risi bilan solishtiring.', rule: 'g = -\\bar\\theta\\ \\text{(ishora)},\\quad g \\ne \\bar\\theta\\ \\text{(yo‘l yoki mahalliy hosila)}', how: ['Qarama-qarshi ishora — ishora adashtirilgan.', 'Bitta yo‘l hissasi yetishmaydi — tarmoqlanishda qo‘shish o‘rniga yozib qo‘yilgan.', '$\\varphi\'$ ko‘paytuvchi yo‘q — mahalliy hosila unutilgan.'], exIn: '$\\bar\\theta = 7$, $g = 3$', ex: ['7 = 3 + 4:\\ \\text{yo‘l tushib qolgan}'], err: 'Faqat $r$ kichik bo‘lsa xato yo‘q.' },
    x: { t: '', what: '', rule: '', how: [], exIn: '', ex: [], err: '' },
  };
  /** Запись поля через имена этой задачи: {src, tex} или null. */
  function exprFor(p, stepKey, fieldKey, mode = 'guided') {
    const D = data(p);
    const q = D && D.byName[fieldKey];
    if (!q || q.given) return null;
    const src = srcOf(q, mode);
    const tex = texOfF(q, mode);
    if (!src || !tex) return null;
    return { src, tex, texEn: tex };
  }
  function fieldHelp(p, stepKey, fieldKey, lang = 'ru', mode = 'guided') {
    const step = plan(p, mode, lang).find((s) => s.key === stepKey) || plan(p, 'guided', lang).find((s) => s.key === stepKey);
    const f = step && step.fields.find((x) => x.key === fieldKey);
    if (!f) return null;
    const H = (FHELP[lang] || FHELP.ru)[f.help] || FHELP.ru[f.help];
    if (!H || !H.t) return null;
    const en = lang === 'en';
    const e = exprFor(p, stepKey, fieldKey, mode);
    const here = e ? { lhs: f.lhs || '', tex: e.tex } : null;
    const dot = (s) => (en ? String(s).replace(/\{,\}/g, '.') : s);
    return { key: f.help, role: f.role, lhs: f.lhs, t: H.t, what: H.what, rule: H.rule, how: H.how.slice(), exIn: dot(H.exIn), ex: H.ex.map(dot), err: H.err, here };
  }

  /* =================================================================================
   * Проверка задачи (от ИИ или из набора) и нормализация
   * ================================================================================= */
  const VERR = {
    ru: {
      kind: 'неизвестный формат', graph: 'граф: 1–4 входа и 1–7 узлов, имена — разные однобуквенные (не e и не h), действия из списка, входы узла — уже определённые имена, каждый вход и узел используется',
      ops: (o) => 'действие «' + o + '» не из списка', kink: 'входы relu (и max) не должны попадать в излом: relu(0), max(a, a)', blow: 'числа слишком велики или не определены',
      neuron: 'нейрон: числа w, b, x, y, шаг η > 0, шагов 1–3, активация id | relu | sig | tanh, потери mse | bce (bce — только с sig и 0 ≤ y ≤ 1)',
      layer: 'слой: W — 1–3 строки по 1–3 числа (не больше 6), b — по строке, x — по столбцу, up — по строке, активация id | relu | sig | tanh',
      mlp: 'сеть: x из 2 чисел, W1 2×2, b1 из 2, W2 из 1–2 строк по 2, b2 и y — по строкам W2, активация relu | sig | tanh, out linear | softmax (softmax — 2 выхода и y из нулей и одной единицы), η > 0, шагов 0–1',
      check: 'проверка градиента: param — один из входов графа, 0 < h ≤ 0,05, bug — none | sign | path | local',
      bugSame: 'ошибка коллеги не меняет градиента — выберите другую', bugSmall: 'ошибка коллеги даёт r < 0,05 — её не отличить от погрешности', truncation: 'при этом h центральная разность ошибается больше чем на 10⁻³: возьмите h меньше или функцию проще',
      tiny: 'градиент по параметру почти ноль', ans: (k, a, b) => 'ответ ' + k + ' = ' + a + ', а по расчёту тренажёра ' + b,
    },
    en: {
      kind: 'unknown format', graph: 'graph: 1–4 inputs and 1–7 nodes, names are distinct single letters (not e or h), operations from the list, a node’s inputs are already defined names, every input and node is used',
      ops: (o) => 'the operation “' + o + '” is not in the list', kink: 'the inputs of relu (and max) must not hit the kink: relu(0), max(a, a)', blow: 'the numbers are too large or undefined',
      neuron: 'neuron: numbers w, b, x, y, step η > 0, 1–3 steps, activation id | relu | sig | tanh, loss mse | bce (bce only with sig and 0 ≤ y ≤ 1)',
      layer: 'layer: W has 1–3 rows of 1–3 numbers (at most 6), b one per row, x one per column, up one per row, activation id | relu | sig | tanh',
      mlp: 'network: x of 2 numbers, W1 2×2, b1 of 2, W2 of 1–2 rows of 2, b2 and y one per row of W2, activation relu | sig | tanh, out linear | softmax (softmax — 2 outputs and y of zeros and a single one), η > 0, 0–1 steps',
      check: 'gradient check: param is one of the graph inputs, 0 < h ≤ 0.05, bug is none | sign | path | local',
      bugSame: 'the colleague’s bug does not change the gradient — choose another one', bugSmall: 'the colleague’s bug gives r < 0.05 — it cannot be told from the error', truncation: 'at this h the central difference errs by more than 10⁻³: take a smaller h or a simpler function',
      tiny: 'the gradient with respect to the parameter is almost zero', ans: (k, a, b) => 'answer ' + k + ' = ' + a + ', but the trainer computes ' + b,
    },
    uz: {
      kind: 'noma’lum format', graph: 'graf: 1–4 kirish va 1–7 tugun, nomlar — har xil bir harfli (e va h emas), amallar ro‘yxatdan, tugun kirishlari — oldin aniqlangan nomlar, har bir kirish va tugun ishlatiladi',
      ops: (o) => '«' + o + '» amali ro‘yxatda yo‘q', kink: 'relu (va max) kirishlari sinish nuqtasiga tushmasligi kerak: relu(0), max(a, a)', blow: 'sonlar juda katta yoki aniqlanmagan',
      neuron: 'neyron: w, b, x, y sonlar, η > 0 qadam, 1–3 qadam, aktivatsiya id | relu | sig | tanh, yo‘qotish mse | bce (bce — faqat sig bilan va 0 ≤ y ≤ 1)',
      layer: 'qatlam: W — 1–3 ta sondan 1–3 satr (6 tadan ko‘p emas), b — har satrga bitta, x — har ustunga bitta, up — har satrga bitta, aktivatsiya id | relu | sig | tanh',
      mlp: 'tarmoq: x — 2 ta son, W1 2×2, b1 — 2 ta, W2 — 2 tadan 1–2 satr, b2 va y — W2 satrlari soncha, aktivatsiya relu | sig | tanh, out linear | softmax (softmax — 2 chiqish va y nollar va bitta birdan), η > 0, 0–1 qadam',
      check: 'gradiyentni tekshirish: param — graf kirishlaridan biri, 0 < h ≤ 0,05, bug — none | sign | path | local',
      bugSame: 'hamkasb xatosi gradiyentni o‘zgartirmaydi — boshqasini tanlang', bugSmall: 'hamkasb xatosi r < 0,05 beradi — uni xatolikdan ajratib bo‘lmaydi', truncation: 'bu h da markaziy ayirma 10⁻³ dan ko‘proq adashadi: kichikroq h yoki soddaroq funksiya oling',
      tiny: 'parametr bo‘yicha gradiyent deyarli nol', ans: (k, a, b) => 'javob ' + k + ' = ' + a + ', mashq hisobi esa ' + b,
    },
  };
  const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
  const nums = (a) => Array.isArray(a) && a.every((v) => typeof v === 'number' && finite(v));
  const NAME_RE = /^[a-dfgi-zA-Z]$/;
  /** Граф из {inputs: [{name, value}], nodes: [{name, op, args}]} (или уже в виде [[…]]): spec или null. */
  function readGraph(g) {
    if (!g || !Array.isArray(g.inputs) || !Array.isArray(g.nodes)) return null;
    const inputs = g.inputs.map((x) => (Array.isArray(x) ? [String(x[0]), Number(x[1])] : [String(x.name), Number(x.value)]));
    const nodes = g.nodes.map((x) => (Array.isArray(x) ? [String(x[0]), String(x[1]), (x[2] || []).map(String)] : [String(x.name), String(x.op), (x.args || []).map(String)]));
    return { inputs, nodes };
  }
  function graphErrors(spec, V) {
    if (!spec) return [V.graph];
    const { inputs, nodes } = spec;
    if (inputs.length < 1 || inputs.length > 4 || nodes.length < 1 || nodes.length > 7) return [V.graph];
    const seen = new Set();
    for (const [id, v] of inputs) {
      if (!NAME_RE.test(id) || seen.has(id) || !finite(v) || Math.abs(v) > 20) return [V.graph];
      seen.add(id);
    }
    for (const [id, op, ins] of nodes) {
      if (!GRAPH_OPS.includes(op)) return [V.ops(op)];
      if (!NAME_RE.test(id) || seen.has(id) || ins.length !== OPDEF[op].n || ins.some((i) => !seen.has(i)) || new Set(ins).size !== ins.length) return [V.graph];
      seen.add(id);
    }
    const used = new Set([].concat(...nodes.map((n) => n[2])));
    const last = nodes[nodes.length - 1][0];
    if (inputs.some(([id]) => !used.has(id)) || nodes.some(([id]) => id !== last && !used.has(id))) return [V.graph];
    let G;
    try {
      G = graphRun(spec);
    } catch (e) {
      return [V.blow];
    }
    for (const n of G.ops) {
      const xs = n.in.map((i) => G.by[i].val);
      if ((n.op === 'relu' && Math.abs(xs[0]) < 1e-9) || (n.op === 'max' && Math.abs(xs[0] - xs[1]) < 1e-9)) return [V.kink];
      if ((n.op === 'ln' && !(xs[0] > 0)) || (n.op === 'div' && Math.abs(xs[1]) < 1e-9) || (n.op === 'bce' && !(xs[0] > 0 && xs[0] < 1 && xs[1] >= 0 && xs[1] <= 1))) return [V.blow];
    }
    if (G.nodes.some((n) => !finite(n.val) || !finite(n.adj) || Math.abs(n.val) > 1e4 || Math.abs(n.adj) > 1e4)) return [V.blow];
    return [];
  }

  /**
   * Проверить и нормализовать задачу: {ok, problem, errors}. raw — от ИИ (строки) или из набора ({ru, en, uz}).
   * Ответы модели (raw.answers: out — выход или потери, grad — градиент) сверяются с расчётом тренажёра.
   */
  function validate(raw, lang = 'ru', meta = {}) {
    const V = VERR[lang] || VERR.ru;
    const r = raw || {};
    const kind = KINDS.includes(r.kind) ? r.kind : null;
    if (!kind) return { ok: false, errors: [V.kind] };
    const p = {
      id: meta.id || r.id || 'p' + Math.random().toString(36).slice(2, 9),
      key: r.key || null,
      source: meta.source || r.source || 'ai',
      kind,
      level: [1, 2, 3].includes(r.level) ? r.level : 2,
      title: clip(pickL(r.title, lang), 90),
      story: clip(pickL(r.story, lang), 400),
      idea: clip(pickL(r.idea, lang), 300),
      st: null,
    };
    const errors = [];
    if (EXT[kind]) EXT[kind].validate(r, p, errors, lang, KIT);
    if (kind === 'graph' || kind === 'gradcheck') {
      const spec = readGraph(r.graph);
      errors.push(...graphErrors(spec, V));
      if (!errors.length) p.graph = spec;
    }
    if (kind === 'neuron') {
      const n = r.neuron || {};
      const o = { w: Number(n.w), b: Number(n.b), x: Number(n.x), y: Number(n.y), act: n.act, loss: n.loss, eta: Number(n.eta), steps: Math.round(Number(n.steps)) };
      const ok = [o.w, o.b, o.x, o.y].every((v) => finite(v) && Math.abs(v) <= 20) && o.eta > 0 && o.eta <= 10 && o.steps >= 1 && o.steps <= 3 && ACTS.includes(o.act) && ['mse', 'bce'].includes(o.loss)
        && (o.loss === 'mse' || (o.act === 'sig' && o.y >= 0 && o.y <= 1));
      if (!ok) errors.push(V.neuron);
      else {
        p.neuron = o;
        const it = neuronRun(o, o.steps + 1);
        if (o.act === 'relu' && it.some((s) => Math.abs(s.z) < 1e-9)) errors.push(V.kink);
        if (it.some((s) => ![s.z, s.a, s.L, s.d, s.w, s.b].every((v) => finite(v) && Math.abs(v) < 1e4))) errors.push(V.blow);
      }
    }
    if (kind === 'layer') {
      const l = r.layer || {};
      const W = Array.isArray(l.W) ? l.W : [];
      const m = W.length;
      const n = m ? (W[0] || []).length : 0;
      const ok = m >= 1 && m <= 3 && n >= 1 && n <= 3 && m * n <= 6 && W.every((row) => nums(row) && row.length === n) && nums(l.b) && l.b.length === m && nums(l.x) && l.x.length === n
        && nums(l.up) && l.up.length === m && ACTS.includes(l.act) && [].concat(...W, l.b, l.x, l.up).every((v) => Math.abs(v) <= 20);
      if (!ok) errors.push(V.layer);
      else {
        p.layer = { W: W.map((row) => row.map(Number)), b: l.b.map(Number), x: l.x.map(Number), up: l.up.map(Number), act: l.act };
        const R = layerRun(p.layer);
        if (l.act === 'relu' && R.z.some((v) => Math.abs(v) < 1e-9)) errors.push(V.kink);
        if (![...R.z, ...R.zb, ...R.xb].every((v) => finite(v) && Math.abs(v) < 1e4)) errors.push(V.blow);
      }
    }
    if (kind === 'mlp') {
      const q = r.mlp || {};
      const k = Array.isArray(q.W2) ? q.W2.length : 0;
      const ok2 = (M, rows) => Array.isArray(M) && M.length === rows && M.every((row) => nums(row) && row.length === 2);
      const soft = q.out === 'softmax';
      const ok = nums(q.x) && q.x.length === 2 && ok2(q.W1, 2) && nums(q.b1) && q.b1.length === 2 && (k === 1 || k === 2) && ok2(q.W2, k) && nums(q.b2) && q.b2.length === k
        && nums(q.y) && q.y.length === k && ['relu', 'sig', 'tanh'].includes(q.act) && ['linear', 'softmax'].includes(q.out) && Number(q.eta) > 0 && Number(q.eta) <= 10
        && [0, 1].includes(Math.round(Number(q.steps))) && (!soft || (k === 2 && q.y.every((v) => v === 0 || v === 1) && q.y[0] + q.y[1] === 1));
      if (!ok) errors.push(V.mlp);
      else {
        p.mlp = { x: q.x.slice(), W1: q.W1.map((row) => row.slice()), b1: q.b1.slice(), W2: q.W2.map((row) => row.slice()), b2: q.b2.slice(), y: q.y.slice(), act: q.act, out: q.out, eta: Number(q.eta), steps: Math.round(Number(q.steps)) };
        const it = mlpRun(p.mlp, p.mlp.steps + 1);
        if (q.act === 'relu' && it.slice(0, p.mlp.steps + 1).some((s) => s.fw.z[1].some((v) => Math.abs(v) < 1e-9))) errors.push(V.kink);
        const all = it.map((s) => [s.L, ...s.fw.z[1], ...s.fw.z[2], ...s.bw.delta[1], ...s.bw.delta[2]]);
        if (!all.every((a) => a.every((v) => finite(v) && Math.abs(v) < 1e4))) errors.push(V.blow);
      }
    }
    if (kind === 'gradcheck' && !errors.length) {
      const c = r.check || {};
      const o = { param: String(c.param || ''), h: Number(c.h), bug: c.bug };
      if (!p.graph.inputs.some(([id]) => id === o.param) || !(o.h > 0 && o.h <= 0.05) || !CAUSES.includes(o.bug)) errors.push(V.check);
      else {
        p.check = o;
        const D = data(Object.assign({}, p));
        if (!D) errors.push(V.blow);
        else {
          const C = D.chk;
          if (Math.abs(C.gt) < 0.05) errors.push(V.tiny);
          else if (o.bug === 'none') {
            if (!(C.r <= 1e-3)) errors.push(V.truncation);
          } else if (!finite(C.gc) || Math.abs(C.gc - C.gt) < 1e-9) errors.push(V.bugSame);
          else if (!(C.r >= 0.05)) errors.push(V.bugSmall);
          // вердикт не должен зависеть от того, верен ли он «из-за» погрешности: истинная r без ошибки мала
          const tr = Math.abs(C.gt - C.gh) / Math.max(Math.abs(C.gt), Math.abs(C.gh));
          if (o.bug !== 'none' && !(tr <= 1e-3)) errors.push(V.truncation);
        }
      }
    }
    if (errors.length) return { ok: false, errors };
    const D = data(p);
    if (!D) return { ok: false, errors: [V.blow] };
    // ответы модели
    const ans = r.answers || {};
    const cmp = (key, mine, ref) => {
      if (mine === undefined || mine === null || (typeof mine === 'number' && (!finite(mine) || mine === 0))) return;
      if (Array.isArray(mine) && (!mine.length || mine.every((v) => v === 0))) return;
      const a = Array.isArray(mine) ? mine.map(Number) : [Number(mine)];
      const b = Array.isArray(ref) ? ref : [ref];
      const bad = a.length !== b.length || a.some((v, j) => !(Math.abs(v - b[j]) <= Math.max(2e-3, 3e-3 * Math.abs(b[j]))));
      if (bad) errors.push(V.ans(key, JSON.stringify(mine), JSON.stringify(b.map((v) => +(+v).toPrecision(8)))));
    };
    if (kind === 'graph' || kind === 'gradcheck') {
      cmp('out', ans.out, D.G.out.val);
      cmp('grad', ans.grad, D.G.inputs.map((n) => n.adj));
    } else if (kind === 'neuron') {
      cmp('out', ans.out, D.it[0].L);
      cmp('grad', ans.grad, [D.it[0].gw, D.it[0].gb]);
    } else if (kind === 'layer') {
      cmp('grad', ans.grad, D.lay.xb);
    } else if (kind === 'mlp') {
      cmp('out', ans.out, D.it[0].L);
      cmp('grad', ans.grad, D.it[0].bw.db[0]);
    } else if (EXT[kind] && EXT[kind].answers) {
      EXT[kind].answers(D).forEach(([key, ref]) => cmp(key, ans[key], ref));
    }
    if (errors.length) return { ok: false, errors };
    if (!p.title) p.title = S(lang).kinds[kind];
    return { ok: true, problem: p, errors: [] };
  }

  /** Встроенный набор на языке страницы: проверенные задачи. */
  function bankProblems(lang = 'ru') {
    return ((CFG.bank ? CFG.bank() : MC.bpBank) || []).map((b) => validate(b, lang, { source: 'bank', id: 'b-' + b.key })).filter((x) => x.ok).map((x) => Object.assign(x.problem, { key: x.problem.key }));
  }
  /** Сырая задача для повторной проверки (ссылка «Похожая», хранение). */
  function rawOf(p) {
    const o = { kind: p.kind, level: p.level, title: p.title, story: p.story, idea: p.idea };
    if (p.graph) o.graph = { inputs: p.graph.inputs.map(([name, value]) => ({ name, value })), nodes: p.graph.nodes.map(([name, op, args]) => ({ name, op, args: args.slice() })) };
    if (p.neuron) o.neuron = Object.assign({}, p.neuron);
    if (p.layer) o.layer = JSON.parse(JSON.stringify(p.layer));
    if (p.mlp) o.mlp = JSON.parse(JSON.stringify(p.mlp));
    if (p.check) o.check = Object.assign({}, p.check);
    Object.keys(EXT).forEach((k) => {
      if (p[k]) o[k] = JSON.parse(JSON.stringify(p[k]));
    });
    return o;
  }

  /* =================================================================================
   * Ход решения: статус и звёзды
   * ================================================================================= */
  function stOf(p) {
    const st = p.st && typeof p.st === 'object' ? p.st : (p.st = {});
    st.in = st.in || {};
    st.ok = st.ok || {};
    st.h = st.h || {};
    st.w = Math.max(0, Math.floor(Number(st.w) || 0));
    return st;
  }
  function progress(p, mode = 'guided') {
    const all = plan(p, mode, 'ru');
    const req = all.filter((s) => !s.extra);
    const ext = all.filter((s) => s.extra);
    const keys = req.map((s) => s.key);
    const fkeys = new Set();
    req.forEach((s) => s.fields.forEach((f) => fkeys.add(f.key)));
    const st = p.st || {};
    const ok = st.ok || {};
    const inp = st.in || {};
    const isDone = (k) => ok[k] === 1 || ok[k] === 2;
    return {
      keys,
      n: keys.length,
      solved: keys.length > 0 && keys.every((k) => ok[k] === 1),
      done: keys.length > 0 && keys.every(isDone),
      shown: keys.some((k) => ok[k] === 2),
      peeked: keys.some((k) => (st.seen || {})[k]) || Object.keys(st.fs || {}).some((k) => st.fs[k] && fkeys.has(k)),
      started: keys.some((k) => ok[k]) || Object.keys(inp).some((k) => String(inp[k] || '').trim()),
      hints: Object.keys(st.h || {}).filter((k) => keys.includes(k) && st.h[k] > 0).length,
      wrong: Math.max(0, Math.floor(Number(st.w) || 0)),
      next: keys.find((k) => !isDone(k)) || (ext.find((s) => !isDone(s.key)) || {}).key || null,
      count: keys.filter(isDone).length,
      more: { n: moreOf(p), steps: ext.length, solved: ext.filter((s) => ok[s.key] === 1).length, count: ext.filter((s) => isDone(s.key)).length, keys: ext.map((s) => s.key) },
    };
  }
  function starsFor(p, mode = 'guided') {
    const pr = progress(p, mode);
    if (!pr.done) return 0;
    if (pr.shown && pr.keys.every((k) => (p.st.ok || {})[k] === 2)) return 0;
    return Math.max(0, 3 - (pr.hints > 0 ? 1 : 0) - (pr.shown || pr.peeked ? 1 : 0) - (pr.wrong >= 3 ? 1 : 0));
  }
  function statusOf(p, mode = 'guided') {
    const pr = progress(p, mode);
    if (pr.done) return pr.shown ? 'shown' : 'solved';
    return pr.started ? 'tried' : 'new';
  }
  /** Ключи шагов, которые добавил последний «Создать следующий шаг» (их убирает «Убрать последний»). */
  function lastMoreKeys(p) {
    const n = moreOf(p);
    if (!n) return [];
    const now = data(p).steps.filter((s) => s.extra).map((s) => s.key);
    const prev = data(Object.assign({}, p, { st: Object.assign({}, p.st, { more: n - 1 }) })).steps.filter((s) => s.extra).map((s) => s.key);
    return now.filter((k) => !prev.includes(k));
  }
  const moreNote = (p, lang = 'ru') => (ext(p) ? ext(p).moreNote(p, lang, KIT) : p.kind === 'mlp' && p.mlp.steps === 0 ? S(lang).moreNote0 : S(lang).moreNote(p.kind === 'neuron' ? p.neuron.steps : p.mlp.steps));

  /* =================================================================================
   * Заказ у ИИ: схема, системный промпт, запрос
   * ================================================================================= */
  const str = { type: 'string' };
  const nm = { type: 'number' };
  const arr = (items) => ({ type: 'array', items });
  const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
  const SCHEMA = CFG.schema || obj({
    problems: arr(obj({
      kind: { type: 'string', enum: KINDS },
      level: { type: 'integer', enum: [1, 2, 3] },
      title: str,
      story: str,
      idea: str,
      graph: obj({ inputs: arr(obj({ name: str, value: nm })), nodes: arr(obj({ name: str, op: { type: 'string', enum: GRAPH_OPS }, args: arr(str) })) }),
      neuron: obj({ w: nm, b: nm, x: nm, y: nm, act: { type: 'string', enum: ACTS }, loss: { type: 'string', enum: ['mse', 'bce'] }, eta: nm, steps: { type: 'integer' } }),
      layer: obj({ W: arr(arr(nm)), b: arr(nm), x: arr(nm), up: arr(nm), act: { type: 'string', enum: ACTS } }),
      mlp: obj({ x: arr(nm), W1: arr(arr(nm)), b1: arr(nm), W2: arr(arr(nm)), b2: arr(nm), y: arr(nm), act: { type: 'string', enum: ['relu', 'sig', 'tanh'] }, out: { type: 'string', enum: ['linear', 'softmax'] }, eta: nm, steps: { type: 'integer' } }),
      check: obj({ param: str, h: nm, bug: { type: 'string', enum: CAUSES } }),
      answers: obj({ out: nm, grad: arr(nm) }),
    })),
  });
  const SYSTEM = CFG.system || {
    ru: [
      'Ты составляешь задачи для тренажёра «Обратное распространение ошибки» курса «Математика по косточкам» (уроки 8.1 «Вычислительный граф и обратный проход», 8.2 «Якобианы и векторное цепное правило», 8.3 «Обратное распространение в нейросети», 8.4 «Проверка градиента и устойчивость»). Отвечай только JSON по схеме.',
      'Форматы (kind):',
      '- graph — вычислительный граф: graph.inputs — 1–4 входа {name, value}, graph.nodes — 1–7 узлов {name, op, args} в порядке вычисления; последний узел — выход (обычно f или L). Имена — разные однобуквенные латинские, кроме e и h. op: add, sub, mul, div (2 аргумента), sq, exp, ln, sig (σ), tanh, relu, sin, cos (1 аргумент), max (2), hsd (½(a − b)², 2), bce (логистические потери −(y ln a + (1 − y) ln(1 − a)), аргументы a, y). Каждый вход и промежуточный узел должен использоваться; хорошо, если есть развилка (узел или вход нужен двум узлам). На изломы не попадай: relu от 0, max двух равных.',
      '- neuron — один нейрон z = w·x + b, a = act(z), потери loss: mse — ½(a − y)², bce — перекрёстная энтропия (только с act = sig и 0 ≤ y ≤ 1). act: id (без активации), relu, sig, tanh. eta — шаг, steps — сколько шагов спуска (1–3).',
      '- layer — линейный слой z = W·x + b (W — m строк по n чисел, m, n ≤ 3, m·n ≤ 6), act — активация (id — нет её), up — градиент, пришедший сверху: ā при активации или z̄ при id (m чисел).',
      '- mlp — сеть x (2 числа) → W1 (2×2), b1 → act → W2 (k×2, k = 1 или 2), b2 → выход; out: linear (потери ½‖z² − y‖²) или softmax (k = 2, перекрёстная энтропия, y — один 1 и один 0). eta — шаг, steps: 0 — только прямой и обратный проход, 1 — ещё шаг спуска и прямой проход после него.',
      '- gradcheck — проверка градиента: граф как в graph, check.param — имя входа θ, check.h — шаг разности (0.01), check.bug — какую ошибку сделал коллега в обратном проходе: none (нет), sign (знак), path (на развилке «=» вместо «+=»; нужна развилка на пути к θ), local (пропущена местная производная нелинейного узла: sig, tanh, exp, sq, ln, sin, cos, div). Градиент коллеги тренажёр посчитает сам.',
      'Числа подбирай так, чтобы считать вручную: уровень 1 — целые числа (add, sub, mul, sq, max, relu, act id), слой без активации; уровень 2 — сигмоида и tanh в точках вроде z = 0, развилки, bce, слой с relu, сеть 2–2–1, gradcheck; уровень 3 — softmax, несколько шагов, слой с sig, gradcheck с поиском причины. Значения по модулю — до 10.',
      'Неиспользуемые блоки заполняй нулями и пустыми массивами: graph {inputs: [], nodes: []}, neuron с нулями (act id, loss mse, steps 0), layer с пустыми массивами (act id), mlp с пустыми массивами (act relu, out linear, eta 0, steps 0), check {param: "", h: 0, bug: none}.',
      'answers — твои ответы, тренажёр сверит их со своим расчётом: graph и gradcheck — out (значение выхода) и grad (частные производные по входам в их порядке); neuron — out (потери L₀) и grad (∂L/∂w, ∂L/∂b на первом шаге); layer — grad (x̄); mlp — out (потери) и grad (∂L/∂b¹ из 2 чисел). Не уверен — 0 и пустой массив.',
      'title — короткое название (до 60 символов), story — 0–2 предложения контекста, idea — одна фраза: чему учит задача. Не пиши ответы в title, story и idea. Формулы в тексте — в $…$ (TeX).',
    ].join('\n'),
    en: [
      'You write problems for the “Backpropagation” practice page of the course “Math, bone by bone” (lessons 8.1 “The computational graph and the backward pass”, 8.2 “Jacobians and the vector chain rule”, 8.3 “Backpropagation in a neural network”, 8.4 “Gradient checking and stability”). Reply with JSON matching the schema only.',
      'Formats (kind):',
      '- graph — a computational graph: graph.inputs are 1–4 inputs {name, value}, graph.nodes are 1–7 nodes {name, op, args} in the order of computation; the last node is the output (usually f or L). Names are distinct single Latin letters except e and h. op: add, sub, mul, div (2 arguments), sq, exp, ln, sig (σ), tanh, relu, sin, cos (1 argument), max (2), hsd (½(a − b)², 2), bce (logistic loss −(y ln a + (1 − y) ln(1 − a)), arguments a, y). Every input and intermediate node must be used; a fork (a node or input needed by two nodes) is good. Avoid kinks: relu of 0, max of two equal values.',
      '- neuron — one neuron z = w·x + b, a = act(z), loss: mse — ½(a − y)², bce — cross-entropy (only with act = sig and 0 ≤ y ≤ 1). act: id (no activation), relu, sig, tanh. eta is the step, steps is the number of descent steps (1–3).',
      '- layer — a linear layer z = W·x + b (W has m rows of n numbers, m, n ≤ 3, m·n ≤ 6), act is the activation (id — none), up is the gradient coming from above: ā with an activation or z̄ with id (m numbers).',
      '- mlp — a network x (2 numbers) → W1 (2×2), b1 → act → W2 (k×2, k = 1 or 2), b2 → output; out: linear (loss ½‖z² − y‖²) or softmax (k = 2, cross-entropy, y is one 1 and one 0). eta is the step, steps: 0 — only the forward and backward pass, 1 — also a descent step and the forward pass after it.',
      '- gradcheck — a gradient check: a graph as in graph, check.param is the name of the input θ, check.h is the difference step (0.01), check.bug is the bug the colleague made in the backward pass: none, sign, path (“=” instead of “+=” at a fork; a fork on the way to θ is needed), local (a missing local derivative of a nonlinear node: sig, tanh, exp, sq, ln, sin, cos, div). The trainer computes the colleague’s gradient itself.',
      'Choose numbers that can be computed by hand: level 1 — integers (add, sub, mul, sq, max, relu, act id), a layer without activation; level 2 — sigmoid and tanh at points like z = 0, forks, bce, a layer with relu, a 2–2–1 network, gradcheck; level 3 — softmax, several steps, a layer with sig, gradcheck with finding the cause. Values up to 10 in absolute value.',
      'Fill unused blocks with zeros and empty arrays: graph {inputs: [], nodes: []}, neuron with zeros (act id, loss mse, steps 0), layer with empty arrays (act id), mlp with empty arrays (act relu, out linear, eta 0, steps 0), check {param: "", h: 0, bug: none}.',
      'answers are your own answers; the trainer checks them against its computation: graph and gradcheck — out (the output value) and grad (the partial derivatives with respect to the inputs in their order); neuron — out (the loss L₀) and grad (∂L/∂w, ∂L/∂b at the first step); layer — grad (x̄); mlp — out (the loss) and grad (∂L/∂b¹, 2 numbers). If unsure — 0 and an empty array.',
      'title — a short name (up to 60 characters), story — 0–2 sentences of context, idea — one sentence on what the problem teaches. Do not put answers into title, story or idea. Formulas in text go in $…$ (TeX).',
    ].join('\n'),
    uz: [
      'Sen «Matematika: mayda detallarigacha» kursining «Xatoni teskari tarqatish» mashqi uchun masalalar tuzasan (8.1 «Hisoblash grafi va teskari o‘tish», 8.2 «Yakobianlar va vektor zanjir qoidasi», 8.3 «Neyron tarmoqda xatoni teskari tarqatish», 8.4 «Gradiyentni tekshirish va barqarorlik» darslari). Faqat sxema bo‘yicha JSON bilan javob ber.',
      'Formatlar (kind):',
      '- graph — hisoblash grafi: graph.inputs — 1–4 kirish {name, value}, graph.nodes — hisoblash tartibidagi 1–7 tugun {name, op, args}; oxirgi tugun — chiqish (odatda f yoki L). Nomlar — har xil bir harfli lotin harflari, e va h dan tashqari. op: add, sub, mul, div (2 argument), sq, exp, ln, sig (σ), tanh, relu, sin, cos (1 argument), max (2), hsd (½(a − b)², 2), bce (logistik yo‘qotish −(y ln a + (1 − y) ln(1 − a)), argumentlar a, y). Har bir kirish va oraliq tugun ishlatilishi kerak; tarmoqlanish (ikki tugunga kerak bo‘lgan tugun yoki kirish) bo‘lsa yaxshi. Sinish nuqtalariga tushma: 0 dan relu, ikki teng sondan max.',
      '- neuron — bitta neyron z = w·x + b, a = act(z), loss yo‘qotish: mse — ½(a − y)², bce — kross-entropiya (faqat act = sig va 0 ≤ y ≤ 1 bilan). act: id (aktivatsiyasiz), relu, sig, tanh. eta — qadam, steps — tushish qadamlari soni (1–3).',
      '- layer — chiziqli qatlam z = W·x + b (W — n tadan m satr, m, n ≤ 3, m·n ≤ 6), act — aktivatsiya (id — yo‘q), up — yuqoridan kelgan gradiyent: aktivatsiyada ā yoki id da z̄ (m ta son).',
      '- mlp — tarmoq x (2 son) → W1 (2×2), b1 → act → W2 (k×2, k = 1 yoki 2), b2 → chiqish; out: linear (½‖z² − y‖² yo‘qotish) yoki softmax (k = 2, kross-entropiya, y — bitta 1 va bitta 0). eta — qadam, steps: 0 — faqat to‘g‘ri va teskari o‘tish, 1 — yana tushish qadami va undan keyingi to‘g‘ri o‘tish.',
      '- gradcheck — gradiyentni tekshirish: graph dagidek graf, check.param — θ kirish nomi, check.h — ayirma qadami (0.01), check.bug — hamkasb teskari o‘tishda qilgan xato: none (yo‘q), sign (ishora), path (tarmoqlanishda «+=» o‘rniga «=»; θ ga yo‘lda tarmoqlanish kerak), local (chiziqli bo‘lmagan tugunning mahalliy hosilasi tushib qolgan: sig, tanh, exp, sq, ln, sin, cos, div). Hamkasb gradiyentini mashq o‘zi hisoblaydi.',
      'Sonlarni qo‘lda hisoblasa bo‘ladigan qilib tanla: 1-daraja — butun sonlar (add, sub, mul, sq, max, relu, act id), aktivatsiyasiz qatlam; 2-daraja — z = 0 kabi nuqtalarda sigmoida va tanh, tarmoqlanishlar, bce, relu li qatlam, 2–2–1 tarmoq, gradcheck; 3-daraja — softmax, bir necha qadam, sig li qatlam, sababini topish bilan gradcheck. Qiymatlar moduli — 10 gacha.',
      'Ishlatilmagan bloklarni nollar va bo‘sh massivlar bilan to‘ldir: graph {inputs: [], nodes: []}, nollar bilan neuron (act id, loss mse, steps 0), bo‘sh massivlar bilan layer (act id), bo‘sh massivlar bilan mlp (act relu, out linear, eta 0, steps 0), check {param: "", h: 0, bug: none}.',
      'answers — sening javoblaring, mashq ularni o‘z hisobi bilan solishtiradi: graph va gradcheck — out (chiqish qiymati) va grad (kirishlar bo‘yicha xususiy hosilalar ularning tartibida); neuron — out (L₀ yo‘qotish) va grad (birinchi qadamdagi ∂L/∂w, ∂L/∂b); layer — grad (x̄); mlp — out (yo‘qotish) va grad (∂L/∂b¹, 2 ta son). Ishonching komil bo‘lmasa — 0 va bo‘sh massiv.',
      'title — qisqa nom (60 belgigacha), story — 0–2 gapli kontekst, idea — bitta gap: masala nimaga o‘rgatadi. title, story va idea ga javoblarni yozma. Matndagi formulalar — $…$ ichida (TeX).',
    ].join('\n'),
  };
  const REQ = CFG.req || {
    ru: {
      head: (n) => 'Составь ' + n + ' ' + (n === 1 ? 'задачу' : n < 5 ? 'задачи' : 'задач') + ' для тренажёра «Обратное распространение ошибки».',
      level: (lv, d) => 'Уровень ' + lv + ': ' + d, kinds: 'Форматы (распредели задачи между ними): ', wishes: 'Пожелания ученика: ',
      similar: (s) => 'Сделай задачу того же устройства, что эта, но с другими числами: ', repair: (list) => 'Тренажёр нашёл ошибки в задачах:\n' + list + '\nИсправь эти задачи (остальные оставь как есть) и пришли все задачи заново в том же формате.',
    },
    en: {
      head: (n) => 'Write ' + n + ' problem' + (n === 1 ? '' : 's') + ' for the “Backpropagation” practice page.',
      level: (lv, d) => 'Level ' + lv + ': ' + d, kinds: 'Formats (spread the problems among them): ', wishes: 'Student’s wishes: ',
      similar: (s) => 'Make a problem with the same structure as this one, but with other numbers: ', repair: (list) => 'The trainer found errors in the problems:\n' + list + '\nFix these problems (keep the others as they are) and send all problems again in the same format.',
    },
    uz: {
      head: (n) => '«Xatoni teskari tarqatish» mashqi uchun ' + n + ' ta masala tuz.',
      level: (lv, d) => lv + '-daraja: ' + d, kinds: 'Formatlar (masalalarni ular orasida taqsimla): ', wishes: 'O‘quvchining istaklari: ',
      similar: (s) => 'Shu masala tuzilishidagi, lekin boshqa sonli masala tuz: ', repair: (list) => 'Mashq masalalarda xatolar topdi:\n' + list + '\nShu masalalarni tuzat (qolganlarini o‘zgartirma) va barcha masalalarni xuddi shu formatda qaytadan yubor.',
    },
  };
  const DEFAULT_ORDER = CFG.defaultOrder || { level: 1, kinds: ['graph'], count: 3, wishes: '', custom: null };
  function buildRequest(order, lang = 'ru', o = {}) {
    const R = REQ[lang] || REQ.ru;
    const L = S(lang);
    const lv = [1, 2, 3].includes(order.level) ? order.level : 1;
    const kinds = (order.kinds || []).filter((k) => KINDS.includes(k));
    const lines = [R.head(Math.max(1, Math.min(6, order.count || 3)))];
    lines.push(R.level(lv, L.levels[lv - 1].desc.replace(/\$/g, '')));
    lines.push(R.kinds + (kinds.length ? kinds : ['graph']).map((k) => k + ' (' + L.kinds[k] + ')').join(', ') + '.');
    if (order.wishes && order.wishes.trim()) lines.push(R.wishes + order.wishes.trim());
    if (o.similar) lines.push(R.similar(o.similar) + o.similar);
    return lines.join('\n');
  }
  function messagesFor(request, lang = 'ru', repair) {
    const msgs = [{ role: 'system', content: SYSTEM[lang] || SYSTEM.ru }, { role: 'user', content: request }];
    if (repair) {
      msgs.push({ role: 'assistant', content: repair.previous });
      msgs.push({ role: 'user', content: (REQ[lang] || REQ.ru).repair(repair.list) });
    }
    return msgs;
  }
  function parseJson(text) {
    if (text && typeof text === 'object') return text;
    const s = String(text || '').trim();
    const m = s.match(/```(?:json)?\s*([\s\S]*?)```/);
    const body = m ? m[1] : s;
    try {
      return JSON.parse(body);
    } catch (e) {
      const a = body.indexOf('{');
      const b = body.lastIndexOf('}');
      if (a >= 0 && b > a) {
        try {
          return JSON.parse(body.slice(a, b + 1));
        } catch (e2) {
          return null;
        }
      }
      return null;
    }
  }

  /* =================================================================================
   * Наставник, итоги, редактор формулы
   * ================================================================================= */
  const CTX = {
    ru: { problem: 'Задача', kind: 'Формат', mode: 'Режим', step: 'Сейчас ученик на шаге', inputs: 'Что ученик вписал', ref: 'Эталон тренажёра (не выдавай ученику сразу — сначала наводящий вопрос)', none: 'пусто', story: 'Контекст', solved: 'решён', shown: 'показан тренажёром' },
    en: { problem: 'Problem', kind: 'Format', mode: 'Mode', step: 'The student is now on step', inputs: 'What the student entered', ref: 'The trainer’s reference (do not hand it to the student at once — ask a leading question first)', none: 'empty', story: 'Context', solved: 'solved', shown: 'shown by the trainer' },
    uz: { problem: 'Masala', kind: 'Format', mode: 'Rejim', step: 'O‘quvchi hozir shu qadamda', inputs: 'O‘quvchi nima yozdi', ref: 'Mashq namunasi (o‘quvchiga darhol berma — avval yo‘naltiruvchi savol ber)', none: 'bo‘sh', story: 'Kontekst', solved: 'yechilgan', shown: 'mashq ko‘rsatgan' },
  };
  function contextText(p, lang = 'ru', mode = 'guided') {
    if (!p) return '';
    const C = CTX[lang] || CTX.ru;
    const L = S(lang);
    const s = statement(p, lang);
    const st = p.st || {};
    const lines = [C.problem + ': $' + s.formula + '$. ' + s.task + (s.extra.length ? ' ' + s.extra.join(' ') : ''), C.kind + ': ' + L.kinds[p.kind] + '. ' + C.mode + ': ' + L.modes[mode] + '.'];
    if (p.story) lines.push(C.story + ': ' + p.story);
    const steps = plan(p, mode, lang);
    const pr = progress(p, mode);
    if (pr.next) {
      const step = steps.find((x) => x.key === pr.next);
      if (step) lines.push(C.step + ': ' + step.title + '.');
    }
    const ins = [];
    const refs = [];
    for (const step of steps) {
      const okv = (st.ok || {})[step.key];
      for (const f of step.fields) {
        const v = (st.in || {})[f.key];
        const val = f.type === 'choice' ? f.labels[f.value] : f.type === 'text' ? f.value : num(f.value, lang, 6);
        const lhs = f.lhs ? '$' + f.lhs + '$ = ' : '';
        if (v && String(v).trim()) ins.push(step.title + ': ' + lhs + String(v).slice(0, 60) + (okv === 1 ? ' (' + C.solved + ')' : okv === 2 ? ' (' + C.shown + ')' : ''));
        refs.push(step.title + ': ' + lhs + val);
      }
    }
    lines.push(C.inputs + ': ' + (ins.length ? '\n' + ins.join('\n') : C.none));
    lines.push(C.ref + ':\n' + refs.slice(0, 80).join('\n'));
    return lines.join('\n');
  }
  /** Подпись задачи для наставника. */
  function labelOf(p) {
    const s = statement(p, 'ru');
    return (s.short || s.formula).replace(/\\[a-zA-Z]+|[{}]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  }
  /** Функция задачи для «Разобрать» в редакторе формулы: {lhs, expr, vars, point} или null (слой и сеть). */
  function calcInfo(p) {
    if (ext(p)) return ext(p).calcInfo ? ext(p).calcInfo(p, KIT) : null;
    if (p.kind === 'graph' || p.kind === 'gradcheck') {
      const D = data(p);
      const vars = p.graph.inputs.map(([id]) => id);
      return { lhs: D.G.out.id + '(' + vars.join(', ') + ')', expr: E().compile(exprOf(p.graph), vars).ok ? E().toText(E().compile(exprOf(p.graph), vars).ast) : exprOf(p.graph), vars, point: Object.fromEntries(p.graph.inputs) };
    }
    if (p.kind === 'neuron') {
      const n = p.neuron;
      const A = ACTDEF[n.act];
      const zs = 'w*' + plain(n.x) + ' + b';
      const a = n.act === 'id' ? '(' + zs + ')' : n.act === 'relu' ? '(' + zs + ')' : A.src('(' + zs + ')');
      const y = plain(n.y);
      const expr = n.loss === 'bce' ? '-(' + y + '*ln(' + a + ') + (1 - ' + y + ')*ln(1 - ' + a + '))' : '1/2*(' + a + ' - ' + y + ')^2';
      return { lhs: 'L(w, b)', expr, vars: ['w', 'b'], point: { w: n.w, b: n.b } };
    }
    return null;
  }
  /** Таблица итогов: {head: [TeX], rows: [[TeX]]} или null. */
  const SUMT = {
    ru: { node: 'узел', val: 'значение', adj: 'сопряжённое $\\bar v$', t: '$t$', w: '$w_t$', b: '$b_t$', L: 'потери $L_t$', in: 'вход', grad: '$\\frac{\\partial L}{\\partial x}$' },
    en: { node: 'node', val: 'value', adj: 'adjoint $\\bar v$', t: '$t$', w: '$w_t$', b: '$b_t$', L: 'loss $L_t$', in: 'input', grad: '$\\frac{\\partial L}{\\partial x}$' },
    uz: { node: 'tugun', val: 'qiymat', adj: 'qo‘shma $\\bar v$', t: '$t$', w: '$w_t$', b: '$b_t$', L: 'yo‘qotish $L_t$', in: 'kirish', grad: '$\\frac{\\partial L}{\\partial x}$' },
  };
  function summary(p, lang = 'ru') {
    const D = data(p);
    const T = SUMT[lang] || SUMT.ru;
    if (!D) return null;
    const ok = (p.st && p.st.ok) || {};
    if (ext(p)) return ext(p).summary ? ext(p).summary(p, lang, KIT) : null;
    if (p.kind === 'graph' || p.kind === 'gradcheck') {
      return { head: [T.node, T.val, T.adj], rows: D.G.nodes.map((n) => ['$' + n.id + '$', '$' + ntex(n.val, lang, 4) + '$', '$' + ntex(n.adj, lang, 4) + '$']) };
    }
    if (p.kind === 'neuron' || p.kind === 'mlp') {
      // только пройденные прямые проходы: непройденный шаг сверх условия не подсказывается
      const rows = [];
      D.it.forEach((r, t) => {
        if (!(ok['fw' + t] === 1 || ok['fw' + t] === 2)) return;
        if (p.kind === 'neuron') rows.push(['$' + t + '$', '$' + ntex(r.w, lang, 4) + '$', '$' + ntex(r.b, lang, 4) + '$', '$' + ntex(r.L, lang, 5) + '$']);
        else rows.push(['$' + t + '$', '$' + ntex(r.L, lang, 5) + '$']);
      });
      return { head: p.kind === 'neuron' ? [T.t, T.w, T.b, T.L] : [T.t, T.L], rows };
    }
    return null;
  }

  /* =================================================================================
   * Ход тренировки: виды ошибок, итог серии, трудные задачи, дни подряд
   * ================================================================================= */
  /** Вид ошибки (ключ WRONG) → группа для «частых ошибок». */
  const CAT_OF = {
    path: 'fork', noLocal: 'local', mulSwap: 'local', sqHalf: 'local', sqTwice: 'local', lnSelf: 'local', maxRoute: 'local', trigSelf: 'local',
    sigSelf: 'local', tanhSelf: 'local', half: 'loss', sign: 'sign', subSign: 'sign', divSign: 'sign', trigSign: 'sign', order: 'sign',
    noPhi: 'act', phiOfA: 'act', noAct: 'act', zNotA: 'act', gwNoX: 'weight', gwW: 'weight', gbX: 'weight', noBias: 'weight',
    transpose: 'matrix', noT: 'matrix', upHill: 'step', noEta: 'step', shiftOnly: 'step', pMinus: 'softmax', no2: 'check', noH: 'check', claim: 'check',
    precision: 'round',
  };
  const CATS = CFG.cats || ['fork', 'local', 'sign', 'act', 'loss', 'weight', 'matrix', 'step', 'softmax', 'check', 'round'];
  /** Подписи групп ошибок и пожелание к заказу у ИИ («Частые ошибки» → щелчок). */
  const CAT_TEXT = {
    ru: {
      fork: ['развилки', 'Больше задач с развилками: узел используется несколькими узлами, вклады путей складываются.'],
      local: ['местные производные', 'Больше узлов с разными действиями (произведение, квадрат, ln, σ, tanh, max), чтобы потренировать местные производные.'],
      sign: ['знак и порядок', 'Больше узлов с вычитанием и делением, где важен знак и порядок аргументов.'],
      act: ['активация и её производная', 'Больше задач, где градиент проходит через функцию активации: φ(z) в прямом проходе и φ′(z) в обратном.'],
      loss: ['функция потерь', 'Больше задач с потерями ½(a − y)² и перекрёстной энтропией.'],
      weight: ['градиент веса и сдвига', 'Больше задач на градиенты весов и сдвигов: δ, умноженное на вход.'],
      matrix: ['матрицы: строка или столбец', 'Больше задач на слой: W̄ = z̄ xᵀ и x̄ = Wᵀ z̄.'],
      step: ['шаг спуска', 'Больше задач с шагом обучения w + (−η·g).'],
      softmax: ['softmax и перекрёстная энтропия', 'Больше сетей с softmax на выходе: δ = p − y.'],
      check: ['проверка градиента', 'Больше задач на проверку градиента центральной разностью.'],
      round: ['округление', 'Записывайте промежуточные числа с запасом знаков — не меньше 4 значащих.'],
    },
    en: {
      fork: ['forks', 'More problems with forks: a node is used by several nodes, the contributions of the paths add up.'],
      local: ['local derivatives', 'More nodes with different operations (product, square, ln, σ, tanh, max) to practise local derivatives.'],
      sign: ['sign and order', 'More nodes with subtraction and division, where the sign and the order of the arguments matter.'],
      act: ['activation and its derivative', 'More problems where the gradient passes through an activation function: φ(z) forward and φ′(z) backward.'],
      loss: ['loss function', 'More problems with the losses ½(a − y)² and cross-entropy.'],
      weight: ['weight and bias gradients', 'More problems on weight and bias gradients: δ times the input.'],
      matrix: ['matrices: row or column', 'More layer problems: W̄ = z̄ xᵀ and x̄ = Wᵀ z̄.'],
      step: ['the descent step', 'More problems with the learning step w + (−η·g).'],
      softmax: ['softmax and cross-entropy', 'More networks with a softmax output: δ = p − y.'],
      check: ['gradient checking', 'More problems on checking a gradient with the central difference.'],
      round: ['rounding', 'Write intermediate numbers with spare digits — at least 4 significant ones.'],
    },
    uz: {
      fork: ['tarmoqlanishlar', 'Tarmoqlanishli ko‘proq masalalar: tugundan bir nechta tugun foydalanadi, yo‘llar hissalari qo‘shiladi.'],
      local: ['mahalliy hosilalar', 'Mahalliy hosilalarni mashq qilish uchun turli amalli (ko‘paytma, kvadrat, ln, σ, tanh, max) ko‘proq tugunlar.'],
      sign: ['ishora va tartib', 'Ishora va argumentlar tartibi muhim bo‘lgan ayirish va bo‘lishli ko‘proq tugunlar.'],
      act: ['aktivatsiya va uning hosilasi', 'Gradiyent aktivatsiya funksiyasidan o‘tadigan ko‘proq masalalar: to‘g‘ri o‘tishda φ(z), teskarisida φ′(z).'],
      loss: ['yo‘qotish funksiyasi', '½(a − y)² va kross-entropiya yo‘qotishli ko‘proq masalalar.'],
      weight: ['og‘irlik va siljish gradiyenti', 'Og‘irlik va siljish gradiyentlariga ko‘proq masalalar: δ kirishga ko‘paytiriladi.'],
      matrix: ['matritsalar: satr yoki ustun', 'Qatlamga ko‘proq masalalar: W̄ = z̄ xᵀ va x̄ = Wᵀ z̄.'],
      step: ['tushish qadami', 'w + (−η·g) o‘qitish qadamli ko‘proq masalalar.'],
      softmax: ['softmax va kross-entropiya', 'Chiqishi softmax bo‘lgan ko‘proq tarmoqlar: δ = p − y.'],
      check: ['gradiyentni tekshirish', 'Gradiyentni markaziy ayirma bilan tekshirishga ko‘proq masalalar.'],
      round: ['yaxlitlash', 'Oraliq sonlarni zaxira bilan yozing — kamida 4 ta qiymatli raqam.'],
    },
  };
  const catOf = (code) => (code && CAT_OF[code]) || null;

  /** Задача на повторение: пройдена, но не на три звезды (подсказки, показанные ответы, ошибки). */
  const needsReview = (p, mode = 'guided') => !!p.st && progress(p, mode).done && starsFor(p, mode) < 3;
  /** Задачи списка по фильтру: all — все, open — ещё не пройденные, review — трудные. */
  function filterList(list, f, modeOf = () => 'guided') {
    if (f === 'open') return list.filter((p) => !progress(p, modeOf(p)).done);
    if (f === 'review') return list.filter((p) => needsReview(p, modeOf(p)));
    return list.slice();
  }
  /** Итог серии: решено, звёзды, ошибки по группам и совет — repeat (повторить трудные) | harder | same. */
  function seriesSummary(list, modeOf = () => 'guided') {
    const sum = { total: list.length, solved: 0, shown: 0, stars: 0, hints: 0, wrong: 0, cats: {}, weak: [] };
    for (const p of list) {
      const m = modeOf(p);
      const pr = progress(p, m);
      if (pr.solved) sum.solved++;
      else if (pr.done) sum.shown++;
      const n = starsFor(p, m);
      sum.stars += n;
      sum.hints += pr.hints;
      sum.wrong += pr.wrong;
      for (const [c, k] of Object.entries((p.st && p.st.cats) || {})) if (CATS.includes(c)) sum.cats[c] = (sum.cats[c] || 0) + k;
      if (pr.done && n < 3) sum.weak.push(p);
    }
    sum.max = 3 * sum.total;
    sum.top = Object.entries(sum.cats).sort((a, b) => b[1] - a[1]);
    sum.suggestion = sum.weak.length ? 'repeat' : sum.stars >= 2.5 * sum.total ? 'harder' : 'same';
    return sum;
  }
  /** Ключ дня по местному времени: 2026-12-12. */
  const dayKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  /** Дней подряд с хотя бы одной решённой задачей; сегодня ещё не занимались — серия не прерывается до полуночи. */
  function dayStreak(days, today = new Date()) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (!((days || {})[dayKey(d)] > 0)) d.setDate(d.getDate() - 1);
    let n = 0;
    while ((days || {})[dayKey(d)] > 0) {
      n++;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }
  /** Длительность «м:сс» (или «ч:мм:сс»). */
  function fmtDur(ms) {
    const t = Math.max(0, Math.round((ms || 0) / 1000));
    const h = Math.floor(t / 3600);
    const m = Math.floor((t % 3600) / 60);
    const sec = String(t % 60).padStart(2, '0');
    return h ? h + ':' + String(m).padStart(2, '0') + ':' + sec : m + ':' + sec;
  }

  /* =================================================================================
   * Контрольная: ответы записываются без проверки, проверка — в конце
   * ================================================================================= */
  /**
   * Проверка контрольной: шаги каждой задачи проверяются по порядку теми же правилами (`check`, с переносом
   * округлений ученика). Верный шаг — решён (ok = 1), неверный или пустой — открыт эталон (ok = 2, верные числа в
   * полях). Задача верна, если верны все шаги условия. Меняет p.st, p.examDone; возвращает {right, total, steps, stepsOk, ms, cats}.
   */
  function gradeExam(list, lang = 'ru', modeOf = () => 'guided', now = Date.now()) {
    let right = 0;
    let steps = 0;
    let stepsOk = 0;
    const cats = {};
    for (const p of list) {
      const m = modeOf(p);
      const st = stOf(p);
      const given = Object.assign({}, st.in);
      st.ok = {};
      st.cats = {};
      st.w = 0;
      const marks = {};
      let all = true;
      for (const s of plan(p, m, lang).filter((x) => !x.extra)) {
        const vals = {};
        s.fields.forEach((f) => (vals[f.key] = given[f.key] || ''));
        const r = check(p, s.key, vals, lang, m, st);
        steps++;
        // в контрольной совета «запишите точнее» не видно, поэтому слишком грубое, но верное округление засчитывается
        if (s.fields.every((f) => r.fields[f.key] && ['correct', 'approx', 'coarse'].includes(r.fields[f.key].status))) {
          stepsOk++;
          st.ok[s.key] = 1;
          marks[s.key] = 1;
        } else {
          all = false;
          st.ok[s.key] = 2;
          marks[s.key] = 0;
          st.w += 1;
          for (const f of s.fields) {
            const c = catOf(r.fields[f.key] && r.fields[f.key].code);
            if (c) {
              st.cats[c] = (st.cats[c] || 0) + 1;
              cats[c] = (cats[c] || 0) + 1;
            }
            // в поле — эталон, ответ ученика сохранён в st.exam
            if (!r.fields[f.key] || !['correct', 'approx', 'coarse'].includes(r.fields[f.key].status)) st.in[f.key] = answerText(p, f, lang);
          }
        }
      }
      st.exam = { given, marks, ok: all };
      if (all) right++;
      p.examDone = now;
    }
    const start = Math.min(...list.map((p) => p.examStart || now));
    return { right, total: list.length, steps, stepsOk, ms: now - start, cats };
  }
  /** Шаг контрольной записан: все поля шага заполнены. */
  const examFilled = (p, step) => step.fields.every((f) => String(((p.st && p.st.in) || {})[f.key] || '').trim() !== '');

  /* =================================================================================
   * Решение целиком: по каждому шагу — формула, подстановка чисел и значение
   * ================================================================================= */
  /**
   * Шаги решения в формулах: [{key, title, extra, done, lines: [{lhs, tex, sub, value}]}]. tex — запись через величины,
   * sub — та же запись с числами задачи, value — число (null у непройденного шага, если onlyDone). Для печати,
   * блока «Решение целиком» и «Ленты вычислений».
   */
  function solutionSteps(p, lang = 'ru', mode = 'guided', opts = {}) {
    const st = p.st || {};
    const ok = st.ok || {};
    const out = [];
    const all = plan(p, mode, lang);
    all.forEach((s, k) => {
      const done = ok[s.key] === 1 || ok[s.key] === 2;
      const names = new Set();
      const lines = [];
      for (const f of s.fields) {
        if (f.type === 'choice') {
          const lab = f.labels && f.labels[f.value] != null ? f.labels[f.value] : f.value;
          lines.push({ lhs: f.lhs || '', tex: '', sub: '', value: null, text: opts.onlyDone && !done ? null : lab, choice: true, key: f.key });
          continue;
        }
        const D = data(p);
        const q = D.byName[f.name];
        if (f.type === 'text') {
          lines.push({ lhs: f.lhs, tex: '', sub: '', value: opts.onlyDone && !done ? null : q.show, key: f.key, rel: f.rel });
          continue;
        }
        const t = q ? texOfF(q, mode) : '';
        const sub = t && /\\max\(|\\min|\[\\,/.test(t) ? null : substTex(p, f, mode, lang, names);
        lines.push({ lhs: f.lhs, tex: t && t !== f.lhs ? t : '', sub: sub && sub !== t ? sub : '', value: opts.onlyDone && !done ? null : ntex(f.value, lang, p.kind === 'gradcheck' ? 6 : 4), key: f.key, ap: !!CFG.approx && rounded(f.value) });
      }
      out.push({ key: s.key, n: k + 1, title: typeof s.title === 'function' ? s.title(S(lang)) : s.title || '', extra: !!s.extra, done, lines });
    });
    return out;
  }
  /** Записанное число округлено — тогда перед ним «≈» (тренажёр с точными ответами включает это: CFG.approx). */
  const rounded = (v) => Math.abs(Number(ntex(v, 'en', 4).replace('\\cdot 10^{', 'e').replace('}', '')) - v) > 1e-9 * Math.max(1, Math.abs(v));
  /** Одна строка решения в TeX: lhs = формула = подстановка = значение (повторы убраны). */
  function lineTex(l) {
    // подстановка из одного числа («(−2)») рядом со значением ничего не добавляет
    const bare = (x) => String(x || '').replace(/^\\left\((.*)\\right\)$/, '$1');
    const sub = l.sub && l.value !== null && bare(l.sub) === l.value ? '' : l.sub;
    const parts = [l.lhs, l.tex, sub, l.value].filter((x, i, a) => x !== null && x !== '' && a.indexOf(x) === i);
    if (l.ap && parts.length > 1 && parts[parts.length - 1] === l.value) return parts.slice(0, -1).join(' = ') + ' \\approx ' + l.value;
    return l.rel && parts.length > 1 ? parts[0] + ' ' + l.rel + ' ' + parts.slice(1).join(' = ') : parts.join(' = ');
  }

  /* =================================================================================
   * Поделиться серией (ссылка #share=…) и резервная копия (файл JSON)
   * ================================================================================= */
  const SHARE_MAX = 60000;
  const shareRaw = (p) => (p.source === 'bank' && p.key ? { bank: p.key } : rawOf(p));
  const toB64 = (str) => {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  const fromB64 = (b64) => {
    const bin = atob(String(b64).replace(/-/g, '+').replace(/_/g, '/'));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  };
  /** Серия → строка для адреса; mode — 'exam', если делились контрольной. */
  function encodeShare(list, mode) {
    return toB64(JSON.stringify({ v: 1, t: CFG.shareTag || 'bp', mode: mode === 'exam' ? 'exam' : 'train', problems: list.map(shareRaw) }));
  }
  /**
   * Строка из адреса → {mode, problems, skipped}. Содержимое ссылки — недоверенные данные: каждая задача заново
   * проходит проверку, как задача от ИИ; неверные отбрасываются. null — ссылку не прочитать.
   */
  function decodeShare(str, lang = 'ru') {
    if (!str || str.length > SHARE_MAX) return null;
    let d;
    try {
      d = JSON.parse(fromB64(str));
    } catch (e) {
      return null;
    }
    if (!d || !Array.isArray(d.problems)) return null;
    const bank = bankProblems(lang);
    const out = [];
    let skipped = 0;
    d.problems.slice(0, 10).forEach((raw, k) => {
      const id = 's' + Date.now().toString(36) + k + Math.floor(Math.random() * 1e6).toString(36);
      if (raw && typeof raw.bank === 'string') {
        const b = bank.find((q) => q.key === raw.bank);
        if (b) out.push(Object.assign({}, b, { id, st: null }));
        else skipped++;
        return;
      }
      const r = validate(raw, lang, { source: 'ai', id });
      if (r.ok) out.push(Object.assign(r.problem, { shared: true }));
      else skipped++;
    });
    skipped += Math.max(0, d.problems.length - 10);
    return { mode: d.mode === 'exam' ? 'exam' : 'train', problems: out, skipped };
  }

  const BACKUP_FORMAT = CFG.backupFormat || 'mc-bp-trainer-backup';
  const BACKUP_MAX = 40;
  /** Тренировка → объект для файла: задачи (из набора — ключом, от ИИ — условием) с ходом решения, счёт, заказ, настройки. */
  function backupData(store, lang = 'ru', now = Date.now()) {
    const list = (store.problems || []).slice(-BACKUP_MAX);
    return {
      format: BACKUP_FORMAT, v: 1, lang, at: new Date(now).toISOString(),
      problems: list.map((p) => {
        const o = { id: p.id, src: shareRaw(p), st: p.st || null };
        for (const k of ['batch', 'at', 'exam', 'examStart', 'examDone', 'shared']) if (p[k] != null && p[k] !== '') o[k] = p[k];
        return o;
      }),
      cur: store.cur || null, order: store.order || null, stats: store.stats || null, prefs: store.prefs || null,
    };
  }
  /**
   * Текст файла → {problems, cur, order, stats, prefs, skipped, lang} без чистки хода решения (её делает страница
   * своими cleanSt/cleanOrder/cleanStats). Файл — недоверенные данные: задачи из набора — по ключу на языке
   * страницы, от ИИ — снова `validate`. null — не наш файл.
   */
  function restoreData(text, lang = 'ru') {
    let d;
    try {
      d = JSON.parse(String(text || ''));
    } catch (e) {
      return null;
    }
    if (!d || d.format !== BACKUP_FORMAT || !Array.isArray(d.problems)) return null;
    const bank = bankProblems(lang);
    const problems = [];
    let skipped = 0;
    const ids = new Set();
    for (const it of d.problems.slice(-BACKUP_MAX)) {
      if (!it || typeof it !== 'object' || !it.src) {
        skipped++;
        continue;
      }
      let id = typeof it.id === 'string' && /^[\w-]{1,40}$/.test(it.id) && !ids.has(it.id) ? it.id : 'r' + problems.length + Date.now().toString(36);
      ids.add(id);
      let p = null;
      if (typeof it.src.bank === 'string') {
        const b = bank.find((q) => q.key === it.src.bank);
        if (b) p = Object.assign({}, b, { id });
      } else {
        const r = validate(it.src, lang, { source: 'ai', id });
        if (r.ok) p = r.problem;
      }
      if (!p) {
        skipped++;
        continue;
      }
      p.st = it.st && typeof it.st === 'object' ? it.st : null;
      p.batch = typeof it.batch === 'string' ? it.batch.slice(0, 20) : '';
      p.at = Number(it.at) || 0;
      if (it.exam === true) p.exam = true;
      for (const k of ['examStart', 'examDone']) if (Number.isFinite(it[k])) p[k] = it[k];
      if (it.shared) p.shared = true;
      problems.push(p);
    }
    return { problems, cur: problems.some((p) => p.id === d.cur) ? d.cur : problems.length ? problems[problems.length - 1].id : null, order: d.order, stats: d.stats, prefs: d.prefs, skipped, lang: typeof d.lang === 'string' ? d.lang : null };
  }

  /* -------------------- плагины-архитектуры: тексты и помощники ядра -------------------- */
  const KIT = { Q, giv, num, ntex, pn, sqTex, plain, vtex, mtex, finite, sig, ACTDEF, S, near, pickL, clip, nums, obj, arr, str, nm };
  /** Дополнить таблицу текстов: по языкам (ru/en/uz) — вглубь на один уровень объектов, иначе — по ключам. */
  const mergeInto = (dst, src) => {
    if (!dst || !src) return;
    Object.keys(src).forEach((k) => {
      const v = src[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && dst[k] && typeof dst[k] === 'object' && !Array.isArray(dst[k])) Object.assign(dst[k], v);
      else dst[k] = v;
    });
  };
  const TABLES = { STR, WRONG, NUDGE, INTRO, HINT, EXPL, HOWTO, FHELP, VERR, TX, CTX, CAT_OF, CAT_TEXT, SUMT };
  const applyTables = (t) => Object.keys(t || {}).forEach((name) => {
    const dst = TABLES[name];
    const src = t[name];
    if (!dst || !src) return;
    if (name === 'CAT_OF') return Object.assign(dst, src);
    Object.keys(src).forEach((lang) => {
      if (!dst[lang]) dst[lang] = {};
      mergeInto(dst[lang], src[lang]);
    });
  });
  Object.values(EXT).forEach((x) => applyTables(x.tables));
  applyTables(CFG.tables);

  const pure = {
    ID, KINDS, MODES, CAUSES, ACTS, GRAPH_OPS, STR, WRONG, NUDGE, HINT, INTRO, EXPL, HOWTO, FHELP, VERR, SYSTEM, SCHEMA, REQ, TX, CTXS, DEFAULT_ORDER, OPDEF, ACTDEF,
    num, ntex, plain, near, coarse, decimals, norm, exprOf, texOf, graphRun, neuronRun, layerRun, mlpRun, buggyAdj,
    data, plan, hasModes, moreOf, moreMax, hasMore, canMore, updatesOf, lastMoreKeys, moreNote,
    context, evalField, evalTex, evalMessage, carried, check, whyWrong, nudge, answerText,
    statement, stepIntro, hints, explain, howto, exprFor, fieldHelp,
    validate, bankProblems, rawOf, stOf, progress, starsFor, statusOf,
    buildRequest, messagesFor, parseJson, contextText, labelOf, calcInfo, summary,
    whyKey, CAT_OF, CATS, CAT_TEXT, catOf, needsReview, filterList, seriesSummary, dayKey, dayStreak, fmtDur,
    gradeExam, examFilled, solutionSteps, lineTex, encodeShare, decodeShare, backupData, restoreData, BACKUP_FORMAT,
    KIT, EXT, CFG,
  };
  return pure;
  }
  MC.bpTrainer = MC.bpTrainer || {};
  MC.bpTrainer.make = make;
  MC.bpTrainer._pure = make();
})(typeof window !== 'undefined' ? window : globalThis);

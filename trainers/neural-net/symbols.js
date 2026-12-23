/* =====================================================================================
 * Тренажёр «Нейронная сеть» — кликабельные величины в формулах (MC.nnSym).
 *
 * Каждая величина задачи (x, y, W, w, b, z, a, ŷ, L, δ, ∂L/∂W, ∂L/∂b, ∂L/∂ŷ, ∂L/∂x, η) — по ключу:
 *   x.j  xV  y.i  yV  w.l.i.j.t  W.l.t  b.l.i.t  B.l.t  z.l.i.t  Z.l.t  a.l.i.t  A.l.t  L.t  d.l.i.t  D.l.t
 *   gw.l.i.j.t  gW.l.t  gb.l.i.t  gB.l.t  gy.i.t  gY.t  gx.j.t  gX.t  eta        (l — слой, t — шаг обучения)
 * Чистая часть (работает в Node):
 *   mark(tex, c)          — оборачивает величины в TeX в \htmlData{nn=ключ}{…} (дроби ∂L/∂X — целиком, L и X внутри — тоже);
 *   ctxOf(p, t)           — c для mark: размеры сети и шаг обучения по умолчанию;
 *   info(p, key, lang, K) — карточка величины: имя, что это, значение, формула буквами и с числами (снова размеченные),
 *                           из чего складывается (deps), где используется (usedBy), понятия «Математической базы», шаг ленты.
 * Интерфейс (браузер): tex(src, display, ctx), rich(tag, cls, text, ctx) — формулы с кликабельными величинами;
 *   open(key, ctx, anchor) — всплывающая карточка с цепочкой «откуда» (хлебные крошки), внутри всё снова кликабельно.
 *   ctx = {p, t, lang, K, isOpen(step), reveal(steps), stepTitle(step), ask(text)}.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const R = String.raw;
  /** Адаптеры других архитектур: p.kind → {ctxOf, mark, info, nameTex, kindOf(ключ, язык, p)} (рекуррентная сеть — trainers/rnn/quant.js). */
  const ADAPT = {};

  /* ------------------------------------ тексты ------------------------------------ */
  const TXT = {
    ru: {
      kind: {
        x: 'Вход сети', y: 'Правильный ответ', w: 'Вес связи', W: 'Матрица весов слоя', b: 'Сдвиг нейрона', B: 'Вектор сдвигов слоя',
        z: 'Взвешенная сумма нейрона', Z: 'Взвешенные суммы слоя', a: 'Выход нейрона (активация)', A: 'Выходы слоя', yh: 'Предсказание сети',
        L: 'Потери (ошибка сети)', d: 'Ошибка нейрона δ', D: 'Ошибки нейронов слоя', gw: 'Градиент по весу', gW: 'Градиент по матрице весов',
        gb: 'Градиент по сдвигу', gB: 'Градиент по сдвигам слоя', gy: 'Производная потерь по выходу', gY: 'Производные потерь по выходам',
        gx: 'Производная потерь по входу', gX: 'Производные потерь по входам', eta: 'Шаг обучения',
      },
      what: {
        x: (j) => 'Число из примера, $j = ' + j + '$-й вход. Сеть его не меняет: это данные.',
        xV: 'Все входы примера столбцом. Это $\\mathbf a^{[0]}$ — «выход» нулевого слоя.',
        y: (i) => 'Правильный ответ примера для выхода ' + i + '. С ним сравнивают предсказание.',
        yV: 'Все правильные ответы столбцом.',
        w: (l, i, j) => 'Вес связи ' + (l === 1 ? 'от входа $x_{' + j + '}$' : 'от нейрона ' + j + ' слоя ' + (l - 1)) + ' к нейрону ' + i + ' слоя ' + l + ': во сколько раз этот сигнал усиливается в сумме нейрона. Строка $i$, столбец $j$ матрицы $W^{[' + l + ']}$.',
        W: (l, n, m) => 'Все веса слоя ' + l + ': ' + n + ' × ' + m + ' (строка — нейрон слоя, столбец — его вход).',
        b: (l, i) => 'Сдвиг (bias) нейрона ' + i + ' слоя ' + l + ': число, которое прибавляется к сумме всегда, даже при нулевых входах.',
        B: (l) => 'Сдвиги всех нейронов слоя ' + l + ' столбцом.',
        z: (l, i) => 'Сумма входов нейрона ' + i + ' слоя ' + l + ' с весами плюс сдвиг — то, что нейрон «услышал» до активации.',
        Z: (l) => 'Взвешенные суммы всех нейронов слоя ' + l + ': матрица весов на вектор входов плюс сдвиги.',
        a: (l, i) => 'Что нейрон ' + i + ' слоя ' + l + ' передаёт дальше: функция активации от своей суммы $z$.',
        A: (l) => 'Выходы всех нейронов слоя ' + l + ' — вход следующего слоя.',
        yh: (i) => 'Ответ сети на выходе ' + i + ': выход последнего слоя. Его сравнивают с правильным $y$.',
        L: 'Одно число — насколько предсказание далеко от правильного ответа. Обучение уменьшает именно его.',
        d: (l, i) => 'Как сильно потери $L$ меняются при малом изменении суммы $z$ нейрона ' + i + ' слоя ' + l + ': $\\delta = \\partial L/\\partial z$. Из δ получаются все градиенты весов этого нейрона.',
        D: (l) => 'Ошибки δ всех нейронов слоя ' + l + ' столбцом.',
        gw: 'Наклон потерь по этому весу: если вес чуть увеличить на $\\varepsilon$, потери изменятся примерно на (градиент)$\\cdot\\varepsilon$. Знак показывает, в какую сторону вес увеличивает ошибку.',
        gW: 'Градиенты по всем весам слоя одной матрицей того же размера, что $W$.',
        gb: 'Наклон потерь по сдвигу; он равен ошибке нейрона δ, потому что $\\partial z/\\partial b = 1$.',
        gB: 'Градиенты по всем сдвигам слоя — это вектор δ слоя.',
        gy: 'Как меняются потери при малом изменении предсказания: с этого числа начинается обратный проход.',
        gY: 'Производные потерь по всем выходам сети.',
        gx: 'Чувствительность потерь к входу: входы не обучаются, но так видно, какой вход сильнее влияет на ошибку.',
        gX: 'Чувствительность потерь ко всем входам.',
        eta: 'Шаг обучения (learning rate) из условия: какая доля градиента вычитается из параметров за один шаг.',
      },
      initial: 'Начальное значение из условия задачи.',
      stepT: (t) => 'шаг обучения ' + t,
      value: 'Значение', from: 'Откуда берётся', parts: 'Из чего складывается', used: 'Где используется', concepts: 'Математическая база',
      trail: 'Цепочка', back: 'Назад', close: 'Закрыть', locked: (s) => 'Число появится, когда вы решите шаг «' + s + '».', show: 'Показать (минус звезда)',
      ask: 'Спросить наставника', askText: (n) => 'Объясни подробно величину $' + n + '$ в моей задаче: что она значит, откуда берётся и как посчитана.',
      hint: 'Щёлкните любую величину в формуле — откроется её разбор.',
      shape: 'размер', iter: 'шаг', simple: 'Пара «выход + потери» подобрана так, что производные сокращаются: $\\delta = \\hat y - y$.',
      rowNote: 'Запись $\\mathbf w^{[l]}_i$ — строка $i$ матрицы $W^{[l]}$: все веса нейрона $i$.',
    },
    en: {
      kind: {
        x: 'Network input', y: 'Correct answer', w: 'Connection weight', W: 'Weight matrix of the layer', b: 'Neuron bias', B: 'Bias vector of the layer',
        z: 'Weighted sum of the neuron', Z: 'Weighted sums of the layer', a: 'Neuron output (activation)', A: 'Outputs of the layer', yh: 'Network prediction',
        L: 'Loss (error of the network)', d: 'Neuron error δ', D: 'Errors of the layer neurons', gw: 'Gradient with respect to the weight', gW: 'Gradient with respect to the weight matrix',
        gb: 'Gradient with respect to the bias', gB: 'Gradient with respect to the layer biases', gy: 'Derivative of the loss with respect to the output', gY: 'Derivatives of the loss with respect to the outputs',
        gx: 'Derivative of the loss with respect to the input', gX: 'Derivatives of the loss with respect to the inputs', eta: 'Learning rate',
      },
      what: {
        x: (j) => 'A number of the example, input $j = ' + j + '$. The network does not change it: it is data.',
        xV: 'All inputs of the example as a column. This is $\\mathbf a^{[0]}$ — the “output” of layer zero.',
        y: (i) => 'The correct answer of the example for output ' + i + '. The prediction is compared with it.',
        yV: 'All correct answers as a column.',
        w: (l, i, j) => 'The weight of the connection from ' + (l === 1 ? 'input $x_{' + j + '}$' : 'neuron ' + j + ' of layer ' + (l - 1)) + ' to neuron ' + i + ' of layer ' + l + ': how many times this signal is amplified in the neuron’s sum. Row $i$, column $j$ of the matrix $W^{[' + l + ']}$.',
        W: (l, n, m) => 'All weights of layer ' + l + ': ' + n + ' rows (one per neuron) × ' + m + ' columns (one per input). Row $i$ holds the weights of neuron $i$.',
        b: (l, i) => 'The bias of neuron ' + i + ' of layer ' + l + ': a number always added to the sum, even when the inputs are zero.',
        B: (l) => 'The biases of all neurons of layer ' + l + ' as a column.',
        z: (l, i) => 'The sum of the inputs of neuron ' + i + ' of layer ' + l + ' with their weights plus the bias — what the neuron “heard” before the activation.',
        Z: (l) => 'The weighted sums of all neurons of layer ' + l + ': the weight matrix times the input vector plus the biases.',
        a: (l, i) => 'What neuron ' + i + ' of layer ' + l + ' passes on: the activation function of its sum $z$.',
        A: (l) => 'The outputs of all neurons of layer ' + l + ' — the input of the next layer.',
        yh: (i) => 'The answer of the network at output ' + i + ': the output of the last layer. It is compared with the correct $y$.',
        L: 'One number — how far the prediction is from the correct answer. Training decreases exactly this number.',
        d: (l, i) => 'How strongly the loss $L$ changes under a small change of the sum $z$ of neuron ' + i + ' of layer ' + l + ': $\\delta = \\partial L/\\partial z$. All gradients of this neuron’s weights come from δ.',
        D: (l) => 'The errors δ of all neurons of layer ' + l + ' as a column.',
        gw: 'The slope of the loss along this weight: if the weight grows by a small $\\varepsilon$, the loss changes by about (gradient)$\\cdot\\varepsilon$. The sign tells in which direction the weight increases the error.',
        gW: 'The gradients with respect to all weights of the layer as one matrix of the same size as $W$.',
        gb: 'The slope of the loss along the bias; it equals the neuron error δ because $\\partial z/\\partial b = 1$.',
        gB: 'The gradients with respect to all biases of the layer — the vector δ of the layer.',
        gy: 'How the loss changes under a small change of the prediction: the backward pass starts from this number.',
        gY: 'The derivatives of the loss with respect to all outputs of the network.',
        gx: 'The sensitivity of the loss to the input: inputs are not trained, but this shows which input affects the error more.',
        gX: 'The sensitivity of the loss to all inputs.',
        eta: 'The learning rate from the problem: what fraction of the gradient is subtracted from the parameters in one step.',
      },
      initial: 'The initial value from the problem.',
      stepT: (t) => 'training step ' + t,
      value: 'Value', from: 'Where it comes from', parts: 'What it is made of', used: 'Where it is used', concepts: 'Mathematical foundations',
      trail: 'Chain', back: 'Back', close: 'Close', locked: (s) => 'The number appears once you solve the step “' + s + '”.', show: 'Show (minus a star)',
      ask: 'Ask the tutor', askText: (n) => 'Explain in detail the quantity $' + n + '$ in my problem: what it means, where it comes from and how it is computed.',
      hint: 'Click any quantity in a formula — its breakdown opens.',
      shape: 'size', iter: 'step', simple: 'The pair “output + loss” is chosen so that the derivatives cancel: $\\delta = \\hat y - y$.',
      rowNote: 'The notation $\\mathbf w^{[l]}_i$ is row $i$ of the matrix $W^{[l]}$: all weights of neuron $i$.',
    },
    uz: {
      kind: {
        x: 'Tarmoq kirishi', y: 'To‘g‘ri javob', w: 'Bog‘lanish vazni', W: 'Qatlam vaznlari matritsasi', b: 'Neyron siljishi', B: 'Qatlam siljishlari vektori',
        z: 'Neyronning vaznli yig‘indisi', Z: 'Qatlamning vaznli yig‘indilari', a: 'Neyron chiqishi (aktivatsiya)', A: 'Qatlam chiqishlari', yh: 'Tarmoq bashorati',
        L: 'Yo‘qotish (tarmoq xatosi)', d: 'Neyron xatosi δ', D: 'Qatlam neyronlari xatolari', gw: 'Vazn bo‘yicha gradiyent', gW: 'Vaznlar matritsasi bo‘yicha gradiyent',
        gb: 'Siljish bo‘yicha gradiyent', gB: 'Qatlam siljishlari bo‘yicha gradiyent', gy: 'Yo‘qotishning chiqish bo‘yicha hosilasi', gY: 'Yo‘qotishning chiqishlar bo‘yicha hosilalari',
        gx: 'Yo‘qotishning kirish bo‘yicha hosilasi', gX: 'Yo‘qotishning kirishlar bo‘yicha hosilalari', eta: 'O‘rganish qadami',
      },
      what: {
        x: (j) => 'Namunadagi son, $j = ' + j + '$-kirish. Tarmoq uni o‘zgartirmaydi: bu ma’lumot.',
        xV: 'Namunaning barcha kirishlari ustun ko‘rinishida. Bu $\\mathbf a^{[0]}$ — nolinchi qatlamning «chiqishi».',
        y: (i) => i + '-chiqish uchun namunaning to‘g‘ri javobi. Bashorat u bilan solishtiriladi.',
        yV: 'Barcha to‘g‘ri javoblar ustun ko‘rinishida.',
        w: (l, i, j) => (l === 1 ? '$x_{' + j + '}$ kirishdan ' : (l - 1) + '-qatlamning ' + j + '-neyronidan ') + l + '-qatlamning ' + i + '-neyroniga bog‘lanish vazni: bu signal neyron yig‘indisida necha marta kuchayadi. $W^{[' + l + ']}$ matritsaning $i$-satri, $j$-ustuni.',
        W: (l, n, m) => l + '-qatlamning barcha vaznlari: ' + n + ' satr (har neyronga) × ' + m + ' ustun (har kirishga). $i$-satr — $i$-neyron vaznlari.',
        b: (l, i) => l + '-qatlam ' + i + '-neyronining siljishi (bias): kirishlar nol bo‘lsa ham yig‘indiga doim qo‘shiladigan son.',
        B: (l) => l + '-qatlam barcha neyronlarining siljishlari ustun ko‘rinishida.',
        z: (l, i) => l + '-qatlam ' + i + '-neyroni kirishlarining vaznlar bilan yig‘indisi va siljish — neyron aktivatsiyadan oldin «eshitgan» narsa.',
        Z: (l) => l + '-qatlam barcha neyronlarining vaznli yig‘indilari: vaznlar matritsasi kirishlar vektoriga, plyus siljishlar.',
        a: (l, i) => l + '-qatlamning ' + i + '-neyroni keyinga uzatadigan narsa: o‘z $z$ yig‘indisidan aktivatsiya funksiyasi.',
        A: (l) => l + '-qatlam barcha neyronlarining chiqishlari — keyingi qatlam kirishi.',
        yh: (i) => 'Tarmoqning ' + i + '-chiqishdagi javobi: oxirgi qatlam chiqishi. U to‘g‘ri $y$ bilan solishtiriladi.',
        L: 'Bitta son — bashorat to‘g‘ri javobdan qanchalik uzoq. O‘qitish aynan shuni kamaytiradi.',
        d: (l, i) => l + '-qatlam ' + i + '-neyroni $z$ yig‘indisi biroz o‘zgarganda $L$ yo‘qotish qanchalik o‘zgaradi: $\\delta = \\partial L/\\partial z$. Shu neyron vaznlarining barcha gradiyentlari δ dan olinadi.',
        D: (l) => l + '-qatlam barcha neyronlarining δ xatolari ustun ko‘rinishida.',
        gw: 'Yo‘qotishning shu vazn bo‘yicha qiyaligi: vazn kichik $\\varepsilon$ ga oshsa, yo‘qotish taxminan (gradiyent)$\\cdot\\varepsilon$ ga o‘zgaradi. Ishora vazn xatoni qaysi tomonga oshirishini ko‘rsatadi.',
        gW: 'Qatlamning barcha vaznlari bo‘yicha gradiyentlar — $W$ bilan bir xil o‘lchamli bitta matritsa.',
        gb: 'Yo‘qotishning siljish bo‘yicha qiyaligi; u neyron xatosi δ ga teng, chunki $\\partial z/\\partial b = 1$.',
        gB: 'Qatlamning barcha siljishlari bo‘yicha gradiyentlar — qatlamning δ vektori.',
        gy: 'Bashorat biroz o‘zgarganda yo‘qotish qanday o‘zgaradi: teskari o‘tish shu sondan boshlanadi.',
        gY: 'Yo‘qotishning tarmoqning barcha chiqishlari bo‘yicha hosilalari.',
        gx: 'Yo‘qotishning kirishga sezgirligi: kirishlar o‘qitilmaydi, lekin qaysi kirish xatoga kuchliroq ta’sir qilishi ko‘rinadi.',
        gX: 'Yo‘qotishning barcha kirishlarga sezgirligi.',
        eta: 'Masala shartidagi o‘rganish qadami (learning rate): bir qadamda parametrlardan gradiyentning qancha ulushi ayiriladi.',
      },
      initial: 'Masala shartidagi boshlang‘ich qiymat.',
      stepT: (t) => t + '-o‘qitish qadami',
      value: 'Qiymat', from: 'Qayerdan olinadi', parts: 'Nimadan tashkil topgan', used: 'Qayerda ishlatiladi', concepts: 'Matematik asos',
      trail: 'Zanjir', back: 'Orqaga', close: 'Yopish', locked: (s) => '«' + s + '» qadamini yechganingizda son paydo bo‘ladi.', show: 'Ko‘rsatish (minus yulduz)',
      ask: 'Ustozdan so‘rash', askText: (n) => 'Masalamdagi $' + n + '$ kattalikni batafsil tushuntir: nimani anglatadi, qayerdan olinadi va qanday hisoblangan.',
      hint: 'Formuladagi istalgan kattalikni bosing — uning tahlili ochiladi.',
      shape: 'o‘lcham', iter: 'qadam', simple: '«Chiqish + yo‘qotish» jufti hosilalar qisqaradigan qilib tanlangan: $\\delta = \\hat y - y$.',
      rowNote: '$\\mathbf w^{[l]}_i$ yozuvi — $W^{[l]}$ matritsaning $i$-satri: $i$-neyronning barcha vaznlari.',
    },
  };
  const TX = (lang) => TXT[lang] || TXT.ru;

  /* ------------------------------------ разметка TeX ------------------------------------ */
  /** Контекст разметки: размеры сети и шаг обучения по умолчанию (величина без «(t)» — этого шага). */
  function ctxOf(p, t) {
    if (ADAPT[p.kind]) return ADAPT[p.kind].ctxOf(p, t);
    const s = p.dense;
    return { t: t || 0, Ln: s.sizes.length - 1, n0: s.sizes[0], nL: s.sizes[s.sizes.length - 1], sizes: s.sizes };
  }
  function brace(s, i) {
    let d = 0;
    for (let k = i; k < s.length; k++) {
      if (s[k] === '{') d++;
      else if (s[k] === '}') { d--; if (!d) return k; }
    }
    return -1;
  }
  const isL = (ch) => /[A-Za-z]/.test(ch || '');
  const num = (v) => (/^\d$/.test(v || '') ? +v : null);
  const tOf = (c, m) => (m == null || m === '' ? c.t : +m);
  /** Индекс «_{ij}»: цифры — конкретный элемент, буквы — общий вид (весь вектор/матрица). */
  const idx = (v) => (v == null ? null : String(v));

  /**
   * Одна величина, которая начинается в позиции i: {len, key} или null. Ключ — по правилам наверху файла.
   */
  const RX = [
    // δ слоя: \boldsymbol\delta^{[l](t)}_{i}
    { re: /\\boldsymbol\\delta\^\{\[(\d)\](?:\((\d+)\))?\}(?:_\{?(\d)\}?)?/y, key: (m, c) => (m[3] ? 'd.' + m[1] + '.' + m[3] + '.' + tOf(c, m[2]) : 'D.' + m[1] + '.' + tOf(c, m[2])) },
    // ŷ вектором и элементом
    { re: /\\hat\{\\mathbf y\}(?:\^\{\((\d+)\)\})?/y, key: (m, c) => 'A.' + c.Ln + '.' + tOf(c, m[1]) },
    { re: /\\hat y(?:\^\{\((\d+)\)\})?(?:_\{?([0-9a-z])\}?)?/y, key: (m, c) => {
      const i = num(m[2]);
      if (i) return 'a.' + c.Ln + '.' + i + '.' + tOf(c, m[1]);
      return c.nL === 1 && !m[2] ? 'a.' + c.Ln + '.1.' + tOf(c, m[1]) : 'A.' + c.Ln + '.' + tOf(c, m[1]);
    } },
    // векторы слоя: \mathbf z^{[l](t)}, \mathbf a, \mathbf b (+ _{new}), строка весов \mathbf w^{[l]}_{i}; \mathbf x, \mathbf y
    { re: /\\mathbf ([zabwW])\^\{\[(\d)\](?:\((\d+)\))?\}(?:_\{(\\text\{new\}|\d)\})?/y, key: (m, c) => {
      const l = +m[2];
      const t = m[4] === '\\text{new}' ? c.t + 1 : tOf(c, m[3]);
      if (m[1] === "w" || m[1] === "W") return 'W.' + l + '.' + t;
      if (m[1] === 'a' && l === 0) return 'xV';
      return { z: 'Z', a: 'A', b: 'B' }[m[1]] + '.' + l + '.' + t;
    } },
    { re: /\\mathbf x(?![A-Za-z])/y, key: () => 'xV' },
    { re: /\\mathbf y(?![A-Za-z])/y, key: () => 'yV' },
    // δ элемента: \delta^{[l](t)}_{i}
    { re: /\\delta\^\{\[(\d)\](?:\((\d+)\))?\}(?:_\{?(\d|[a-z])\}?)?/y, key: (m, c) => (num(m[3]) ? 'd.' + m[1] + '.' + m[3] + '.' + tOf(c, m[2]) : 'D.' + m[1] + '.' + tOf(c, m[2])) },
    // W, w, z, a, b со слоем: X^{[l](t)}_{ij} или _{\text{new}}
    { re: /([Wwzab])\^\{\[(\d)\](?:\((\d+)\))?\}(?:_\{(\\text\{new\}|[0-9a-z]{1,2})\})?/y, key: (m, c) => {
      const l = +m[2];
      const sub = m[4];
      const isNew = sub === '\\text{new}';
      const t = isNew ? c.t + 1 : tOf(c, m[3]);
      const L = m[1];
      if (L === 'W' || L === 'w') {
        if (sub && !isNew && /^\d\d$/.test(sub)) return 'w.' + l + '.' + sub[0] + '.' + sub[1] + '.' + t;
        return 'W.' + l + '.' + t;
      }
      if (sub && /^\d$/.test(sub)) return (L === 'a' && l === 0 ? 'x.' + sub : L + '.' + l + '.' + sub + '.' + t);
      if (L === 'a' && l === 0) return 'xV';
      return { z: 'Z', a: 'A', b: 'B' }[L] + '.' + l + '.' + t;
    } },
    // x_{j}, y_{i}
    { re: /x_\{?(\d)\}?/y, key: (m) => 'x.' + m[1] },
    { re: /y_\{?(\d)\}?/y, key: (m) => 'y.' + m[1] },
    // L^{(t)}
    { re: /L(?:\^\{\((\d+)\)\})?(?![A-Za-z])/y, key: (m, c) => 'L.' + tOf(c, m[1]) },
    { re: /\\eta(?![A-Za-z])/y, key: () => 'eta' },
    // одиночные x и y, если вход или выход один
    { re: /x(?![A-Za-z_'])/y, key: (m, c) => (c.n0 === 1 ? 'x.1' : 'xV') },
    { re: /y(?![A-Za-z_'])/y, key: (m, c) => (c.nL === 1 ? 'y.1' : 'yV') },
  ];
  /** Ключ градиента ∂L/∂X по ключу X. */
  function gradKey(k) {
    const q = k.split('.');
    const T = q[0];
    if (T === 'w') return 'gw.' + q.slice(1).join('.');
    if (T === 'W') return 'gW.' + q.slice(1).join('.');
    if (T === 'b') return 'gb.' + q.slice(1).join('.');
    if (T === 'B') return 'gB.' + q.slice(1).join('.');
    if (T === 'z') return 'd.' + q.slice(1).join('.');
    if (T === 'Z') return 'D.' + q.slice(1).join('.');
    if (T === 'a' && q[1] === String(LnOf.v)) return 'gy.' + q[2] + '.' + q[3];
    if (T === 'A' && q[1] === String(LnOf.v)) return 'gY.' + q[2];
    if (T === 'x') return 'gx.' + q[1] + '.' + LnOf.t;
    if (T === 'xV') return 'gX.' + LnOf.t;
    return null;
  }
  const LnOf = { v: 0, t: 0 };
  /** После команды с аргументом без скобок (\\hat x, e^x) разметке нужна своя группа. */
  const wrapTo = (out, s) => (/(\\[A-Za-z]+|[\^_])\s*$/.test(out) ? '{' + s + '}' : s);
  /** Разметить величины в TeX: \htmlData{nn=ключ}{…}. */
  function mark(src, c) {
    if (!src || !c) return src || '';
    if (c.ad) return c.ad.mark(src, c);
    LnOf.v = c.Ln;
    LnOf.t = c.t;
    let out = '';
    let i = 0;
    const S = String(src);
    while (i < S.length) {
      // дробь ∂L/∂X — целиком градиент, внутри — снова разметка
      if (S.startsWith('\\frac{', i)) {
        const e1 = brace(S, i + 5);
        const e2 = e1 > 0 && S[e1 + 1] === '{' ? brace(S, e1 + 1) : -1;
        if (e1 > 0 && e2 > 0) {
          const g1 = S.slice(i + 6, e1);
          const g2 = S.slice(e1 + 2, e2);
          const inner = '\\frac{' + mark(g1, c) + '}{' + mark(g2, c) + '}';
          let key = null;
          const lm = /^\\partial L(?:\^\{\((\d+)\)\})?$/.exec(g1.trim());
          if (lm && /^\\partial /.test(g2.trim())) {
            const arg = g2.trim().slice(9).trim();
            const sub = Object.assign({}, c, { t: tOf(c, lm[1]) });
            const one = whole(arg, sub);
            key = one ? gradKey(one) : null;
            LnOf.v = c.Ln;
            LnOf.t = c.t;
          }
          out += key ? wrapTo(out, '\\htmlData{nn=' + key + '}{' + inner + '}') : inner;
          i = e2 + 1;
          continue;
        }
      }
      // группы, в которых нет величин
      const grp = /^\\(text|operatorname|mathrm|begin|end|mathsf)\{/.exec(S.slice(i, i + 20));
      if (grp) {
        const e = brace(S, i + grp[0].length - 1);
        if (e > 0) { out += S.slice(i, e + 1); i = e + 1; continue; }
      }
      if (!isL(S[i - 1]) || S[i] === '\\') {
        let hit = null;
        for (const r of RX) {
          r.re.lastIndex = i;
          const m = r.re.exec(S);
          if (m && m.index === i) {
            const key = r.key(m, c);
            if (key) { hit = { len: m[0].length, key }; break; }
          }
        }
        if (hit && !(S[i] !== '\\' && isL(S[i - 1])) && !/\\(bar|overline|tilde)\s*$/.test(out)) {
          out += wrapTo(out, '\\htmlData{nn=' + hit.key + '}{' + S.slice(i, i + hit.len) + '}');
          i += hit.len;
          continue;
        }
      }
      if (S[i] === '\\') {
        const m = /^\\([A-Za-z]+|.)/.exec(S.slice(i));
        out += m[0];
        i += m[0].length;
        continue;
      }
      out += S[i];
      i++;
    }
    return out;
  }
  /** Ключ, если вся запись — одна величина (для знаменателя ∂L/∂X). */
  function whole(arg, c) {
    let a = arg.trim();
    if (a[0] === '{' && brace(a, 0) === a.length - 1) a = a.slice(1, -1).trim();
    for (const r of RX) {
      r.re.lastIndex = 0;
      const m = r.re.exec(a);
      if (m && m.index === 0 && m[0].length === a.length) return r.key(m, c);
    }
    return null;
  }
  /** Все ключи разметки в TeX (для тестов). */
  const keysIn = (tex) => [...String(tex).matchAll(/\\htmlData\{nn=([^}]+)\}/g)].map((m) => m[1]);

  /* ------------------------------------ карточка величины ------------------------------------ */
  const ls = (l, t) => '^{[' + l + ']' + (t ? '(' + t + ')' : '') + '}';
  const tsup = (t) => (t ? '^{(' + t + ')}' : '');
  /** Сколько шагов обучения в задаче (с добавленными учеником). */
  const updOf = (p) => {
    const G = MC.nnTrainer && MC.nnTrainer._pure;
    return G && G.updatesOf ? G.updatesOf(p) : p.dense.steps || 0;
  };
  const RUNS = new WeakMap();
  function itOf(p, t) {
    const U = Math.max(1, t);
    let m = RUNS.get(p.dense);
    if (!m) RUNS.set(p.dense, (m = new Map()));
    if (!m.has(U)) m.set(U, MC.nnArch.dense.runOf(p.dense, U));
    return m.get(U);
  }
  /** Имя величины в TeX. */
  function nameTex(p, key) {
    if (ADAPT[p.kind]) return ADAPT[p.kind].nameTex(p, key);
    const s = p.dense;
    const Ln = s.sizes.length - 1;
    const nL = s.sizes[Ln];
    const n0 = s.sizes[0];
    const q = key.split('.');
    const T = q[0];
    const [l, i, j] = q.slice(1).map(Number);
    const t = +q[q.length - 1] || 0;
    const yh = (ii, tt) => '\\hat y' + tsup(tt) + (nL > 1 ? '_{' + ii + '}' : '');
    switch (T) {
      case 'x': return n0 > 1 ? 'x_{' + q[1] + '}' : 'x';
      case 'xV': return '\\mathbf x';
      case 'y': return nL > 1 ? 'y_{' + q[1] + '}' : 'y';
      case 'yV': return '\\mathbf y';
      case 'w': return 'w' + ls(l, t) + '_{' + i + j + '}';
      case 'W': return 'W' + ls(l, t);
      case 'b': return 'b' + ls(l, t) + '_{' + i + '}';
      case 'B': return '\\mathbf b' + ls(l, t);
      case 'z': return 'z' + ls(l, t) + '_{' + i + '}';
      case 'Z': return '\\mathbf z' + ls(l, t);
      case 'a': return l === 0 ? (n0 > 1 ? 'x_{' + i + '}' : 'x') : l === Ln ? yh(i, t) : 'a' + ls(l, t) + '_{' + i + '}';
      case 'A': return l === 0 ? '\\mathbf x' : l === Ln ? '\\hat{\\mathbf y}' + tsup(t) : '\\mathbf a' + ls(l, t);
      case 'L': return 'L' + tsup(+q[1]);
      case 'd': return '\\delta' + ls(l, t) + '_{' + i + '}';
      case 'D': return '\\boldsymbol\\delta' + ls(l, t);
      case 'gw': return '\\frac{\\partial L' + tsup(t) + '}{\\partial w' + ls(l, t) + '_{' + i + j + '}}';
      case 'gW': return '\\frac{\\partial L' + tsup(t) + '}{\\partial W' + ls(l, t) + '}';
      case 'gb': return '\\frac{\\partial L' + tsup(t) + '}{\\partial b' + ls(l, t) + '_{' + i + '}}';
      case 'gB': return '\\frac{\\partial L' + tsup(t) + '}{\\partial \\mathbf b' + ls(l, t) + '}';
      case 'gy': return '\\frac{\\partial L' + tsup(t) + '}{\\partial ' + yh(+q[1], t) + '}';
      case 'gY': return '\\frac{\\partial L' + tsup(t) + '}{\\partial \\hat{\\mathbf y}' + tsup(t) + '}';
      case 'gx': return '\\frac{\\partial L' + tsup(t) + '}{\\partial ' + (n0 > 1 ? 'x_{' + q[1] + '}' : 'x') + '}';
      case 'gX': return '\\frac{\\partial L' + tsup(t) + '}{\\partial \\mathbf x}';
      case 'eta': return '\\eta';
      default: return key;
    }
  }
  /** Приводит ключ к каноническому: a слоя 0 → x, Z выхода линейной сети — то же, что ŷ, но остаётся z. */
  function canon(p, key) {
    const q = key.split('.');
    if (q[0] === 'a' && q[1] === '0') return 'x.' + q[2];
    if (q[0] === 'A' && q[1] === '0') return 'xV';
    return key;
  }

  /**
   * Карточка величины. K — помощники ядра (ntex, pn). Возвращает
   * {key, name, kind, what, value, shape, step, from: [TeX], parts: [ключи], used: [ключи], concepts, notes: [текст]} или null.
   */
  function info(p, key0, lang, K) {
    if (ADAPT[p.kind]) return ADAPT[p.kind].info(p, key0, lang, K);
    const key = canon(p, key0);
    const s = p.dense;
    const A = MC.nnArch.dense;
    const X = TX(lang);
    const Ln = s.sizes.length - 1;
    const nL = s.sizes[Ln];
    const q = key.split('.');
    const T = q[0];
    const tt = T === 'x' || T === 'xV' || T === 'y' || T === 'yV' || T === 'eta' ? 0 : +q[q.length - 1] || 0;
    const UP = Math.max(1, updOf(p));
    if (tt > UP) return null;
    const it = itOf(p, UP);
    const r = it[tt];
    if (!r) return null;
    if (/^(g|d$|D$)/.test(T) && tt > Math.max(0, UP - 1)) return null;
    const dg = (x, d) => (x && Math.abs(x) < 0.01 ? Math.max(d, Math.min(10, 3 - Math.floor(Math.log10(Math.abs(x))))) : d);
    const n = (v, d = 4) => K.ntex(v, lang, dg(v, d));
    const pn = (v, d = 4) => (v < 0 ? '(' + n(v, d) + ')' : n(v, d));
    const vec = (v, d = 4) => '\\begin{bmatrix}' + v.map((x) => n(x, d)).join(' \\\\ ') + '\\end{bmatrix}';
    const mat = (M, d = 4) => '\\begin{bmatrix}' + M.map((rw) => rw.map((x) => n(x, d)).join(' & ')).join(' \\\\ ') + '\\end{bmatrix}';
    const actOf = (l) => s.acts[l - 1];
    const NM = (k) => nameTex(p, k);
    const out = { key, name: NM(key), kind: '', what: '', value: null, shape: '', step: null, from: [], parts: [], used: [], concepts: [], notes: [] };
    const fK = (l, t) => 'f' + l + '_' + t;
    const dKey = (l, t) => (l === Ln ? 'o_' + t : 'd' + l + '_' + t);
    const [l, i, j] = q.slice(1).map(Number);
    const yhK = (ii, t) => 'a.' + Ln + '.' + ii + '.' + t;
    const aK = (ll, ii, t) => (ll === 0 ? 'x.' + ii : 'a.' + ll + '.' + ii + '.' + t);
    const ACTN = (A.ACT_NAME[lang] || A.ACT_NAME.ru);
    const actTex = (a, z) => (a === 'id' ? z : a === 'relu' ? '\\max(0,\\ ' + z + ')' : a === 'sig' ? '\\sigma(' + z + ')' : a === 'tanh' ? '\\tanh(' + z + ')' : z);
    const upd = (k0, kN, g, v0, gv, vN, d) => {
      out.from.push(NM(kN) + ' = ' + NM(k0) + ' + \\Bigl(-\\eta\\,' + NM(g) + '\\Bigr)');
      out.from.push('= ' + n(v0, 6) + ' + (-' + n(s.eta, 6) + '\\cdot ' + pn(gv, 6) + ') = ' + n(vN, 6));
      out.parts.push(k0, 'eta', g);
      out.concepts.push('gdstep');
    };
    switch (T) {
      case 'x': {
        const jj = +q[1];
        out.kind = X.kind.x; out.what = X.what.x(jj); out.value = n(s.x[jj - 1]);
        out.from.push(X.initial ? null : null); out.from = [];
        out.notes.push(X.initial);
        for (let ii = 1; ii <= s.sizes[1]; ii++) out.used.push('z.1.' + ii + '.0');
        out.concepts.push('vector');
        break;
      }
      case 'xV':
        out.kind = X.kind.x; out.what = X.what.xV; out.value = vec(s.x); out.shape = s.sizes[0] + '\\times 1';
        out.parts = s.x.map((_, jj) => 'x.' + (jj + 1)); out.used.push('Z.1.0'); out.concepts.push('vector'); out.notes.push(X.initial);
        break;
      case 'y': {
        const ii = +q[1];
        out.kind = X.kind.y; out.what = X.what.y(ii); out.value = n(s.y[ii - 1]); out.notes.push(X.initial);
        out.used.push('L.0', 'd.' + Ln + '.' + ii + '.0');
        break;
      }
      case 'yV':
        out.kind = X.kind.y; out.what = X.what.yV; out.value = vec(s.y); out.notes.push(X.initial); out.used.push('L.0', 'D.' + Ln + '.0');
        out.parts = s.y.map((_, ii) => 'y.' + (ii + 1));
        break;
      case 'eta':
        out.kind = X.kind.eta; out.what = X.what.eta; out.value = n(s.eta, 10); out.notes.push(X.initial); out.concepts.push('gdstep');
        for (let ll = 1; ll <= Ln; ll++) out.used.push('W.' + ll + '.1');
        break;
      case 'w': {
        out.kind = X.kind.w; out.what = X.what.w(l, i, j); out.value = n(r.net.W[l - 1][i - 1][j - 1], 6);
        if (tt === 0) out.notes.push(X.initial);
        else {
          const p0 = it[tt - 1];
          upd('w.' + l + '.' + i + '.' + j + '.' + (tt - 1), key, 'gw.' + l + '.' + i + '.' + j + '.' + (tt - 1), p0.net.W[l - 1][i - 1][j - 1], p0.bw.dW[l - 1][i - 1][j - 1], r.net.W[l - 1][i - 1][j - 1]);
          out.step = 'u' + l + '_' + (tt - 1);
        }
        out.used.push('z.' + l + '.' + i + '.' + tt, 'gw.' + l + '.' + i + '.' + j + '.' + tt, 'w.' + l + '.' + i + '.' + j + '.' + (tt + 1));
        if (l < Ln) for (let k = 1; k <= s.sizes[l + 1]; k++) void k;
        if (l > 1) out.used.push('d.' + (l - 1) + '.' + j + '.' + tt);
        out.concepts.push('matrix', 'affine');
        break;
      }
      case 'W': {
        const M = r.net.W[l - 1];
        out.kind = X.kind.W; out.what = X.what.W(l, s.sizes[l], s.sizes[l - 1]); out.value = mat(M, tt ? 6 : 4); out.shape = s.sizes[l] + '\\times' + s.sizes[l - 1];
        if (tt === 0) out.notes.push(X.initial);
        else {
          out.from.push(NM(key) + ' = ' + NM('W.' + l + '.' + (tt - 1)) + ' + \\Bigl(-\\eta\\,' + NM('gW.' + l + '.' + (tt - 1)) + '\\Bigr)');
          const r0 = it[tt - 1];
          out.from.push('= ' + mat(r0.net.W[l - 1], 6) + ' + \\Bigl(-' + n(s.eta, 6) + '\\cdot ' + mat(r0.bw.dW[l - 1], 6) + '\\Bigr) = ' + mat(M, 6));
          out.parts.push('W.' + l + '.' + (tt - 1), 'eta', 'gW.' + l + '.' + (tt - 1));
          out.step = 'u' + l + '_' + (tt - 1);
          out.concepts.push('gdstep');
        }
        M.forEach((rw, ii) => rw.forEach((_, jj) => out.parts.push('w.' + l + '.' + (ii + 1) + '.' + (jj + 1) + '.' + tt)));
        out.used.push('Z.' + l + '.' + tt, 'gW.' + l + '.' + tt);
        if (l > 1) out.used.push('D.' + (l - 1) + '.' + tt);
        out.concepts.push('matrix', 'matvec');
        break;
      }
      case 'b': {
        out.kind = X.kind.b; out.what = X.what.b(l, i); out.value = n(r.net.b[l - 1][i - 1], 6);
        if (tt === 0) out.notes.push(X.initial);
        else {
          const p0 = it[tt - 1];
          upd('b.' + l + '.' + i + '.' + (tt - 1), key, 'gb.' + l + '.' + i + '.' + (tt - 1), p0.net.b[l - 1][i - 1], p0.bw.db[l - 1][i - 1], r.net.b[l - 1][i - 1]);
          out.step = 'u' + l + '_' + (tt - 1);
        }
        out.used.push('z.' + l + '.' + i + '.' + tt, 'gb.' + l + '.' + i + '.' + tt);
        out.concepts.push('affine');
        break;
      }
      case 'B': {
        out.kind = X.kind.B; out.what = X.what.B(l); out.value = vec(r.net.b[l - 1], tt ? 6 : 4); out.shape = s.sizes[l] + '\\times 1';
        if (tt === 0) out.notes.push(X.initial);
        else {
          out.from.push(NM(key) + ' = ' + NM('B.' + l + '.' + (tt - 1)) + ' + \\Bigl(-\\eta\\,' + NM('gB.' + l + '.' + (tt - 1)) + '\\Bigr)');
          const r0 = it[tt - 1];
          out.from.push('= ' + vec(r0.net.b[l - 1], 6) + ' + \\Bigl(-' + n(s.eta, 6) + '\\cdot ' + vec(r0.bw.db[l - 1], 6) + '\\Bigr) = ' + vec(r.net.b[l - 1], 6));
          out.parts.push('B.' + l + '.' + (tt - 1), 'eta', 'gB.' + l + '.' + (tt - 1));
          out.step = 'u' + l + '_' + (tt - 1);
        }
        r.net.b[l - 1].forEach((_, ii) => out.parts.push('b.' + l + '.' + (ii + 1) + '.' + tt));
        out.used.push('Z.' + l + '.' + tt);
        out.concepts.push('vector', 'affine');
        break;
      }
      case 'z': {
        const w = r.net.W[l - 1][i - 1];
        const prev = r.fw.a[l - 1];
        const zv = r.fw.z[l][i - 1];
        out.kind = X.kind.z; out.what = X.what.z(l, i); out.value = n(zv); out.step = fK(l, tt);
        const terms = w.map((_, jj) => NM('w.' + l + '.' + i + '.' + (jj + 1) + '.' + tt) + '\\,' + NM(aK(l - 1, jj + 1, tt)));
        out.from.push(NM(key) + ' = \\sum_{j} w' + ls(l, tt) + '_{' + i + 'j}\\,a' + ls(l - 1, tt) + '_{j} + b' + ls(l, tt) + '_{' + i + '}');
        out.from.push('= ' + terms.join(' + ') + ' + ' + NM('b.' + l + '.' + i + '.' + tt));
        out.from.push('= ' + w.map((x, jj) => pn(x) + '\\cdot ' + pn(prev[jj])).join(' + ') + ' + ' + pn(r.net.b[l - 1][i - 1]) + ' = ' + n(zv));
        w.forEach((_, jj) => out.parts.push('w.' + l + '.' + i + '.' + (jj + 1) + '.' + tt, aK(l - 1, jj + 1, tt)));
        out.parts.push('b.' + l + '.' + i + '.' + tt);
        if (actOf(l) === 'id' && l === Ln) out.notes.push(lang === 'en' ? 'The output layer is linear: $\\hat y = z$.' : lang === 'uz' ? 'Chiqish qatlami chiziqli: $\\hat y = z$.' : 'Выходной слой линейный: $\\hat y = z$.');
        out.used.push(aK(l, i, tt), 'd.' + l + '.' + i + '.' + tt);
        out.concepts.push('affine', 'dot', 'sum');
        break;
      }
      case 'Z': {
        const z = r.fw.z[l];
        out.kind = X.kind.Z; out.what = X.what.Z(l); out.value = vec(z); out.shape = s.sizes[l] + '\\times 1'; out.step = fK(l, tt);
        out.from.push(NM(key) + ' = ' + NM('W.' + l + '.' + tt) + NM('A.' + (l - 1) + '.' + tt) + ' + ' + NM('B.' + l + '.' + tt));
        out.from.push('= ' + mat(r.net.W[l - 1]) + vec(r.fw.a[l - 1]) + ' + ' + vec(r.net.b[l - 1]) + ' = ' + vec(z));
        out.parts.push('W.' + l + '.' + tt, canon(p, 'A.' + (l - 1) + '.' + tt), 'B.' + l + '.' + tt);
        z.forEach((_, ii) => out.parts.push('z.' + l + '.' + (ii + 1) + '.' + tt));
        out.used.push('A.' + l + '.' + tt);
        out.concepts.push('matvec', 'affine');
        break;
      }
      case 'a': {
        const a = actOf(l);
        const av = r.fw.a[l][i - 1];
        const zv = r.fw.z[l][i - 1];
        out.kind = l === Ln ? X.kind.yh : X.kind.a; out.what = l === Ln ? X.what.yh(i) : X.what.a(l, i); out.value = n(av); out.step = fK(l, tt);
        const zN = NM('z.' + l + '.' + i + '.' + tt);
        if (a === 'softmax') {
          const z = r.fw.z[l];
          out.from.push(NM(key) + ' = \\frac{e^{' + zN + '}}{\\sum_k e^{z' + ls(l, tt) + '_k}} = \\frac{e^{' + n(zv) + '}}{' + z.map((x) => 'e^{' + n(x) + '}').join(' + ') + '} = ' + n(av));
          z.forEach((_, k) => out.parts.push('z.' + l + '.' + (k + 1) + '.' + tt));
          out.concepts.push('softmax', 'exp');
        } else {
          const chain = [NM(key), '\\varphi' + ls(l, tt) + '(' + zN + ')', actTex(a, zN), actTex(a, n(zv)), n(av)];
          out.from.push(chain.filter((x, k) => !k || x !== chain[k - 1]).join(' = '));
          out.parts.push('z.' + l + '.' + i + '.' + tt);
          out.concepts.push({ id: 'identity', relu: 'relu', sig: 'sigmoid', tanh: 'tanh' }[a], 'act');
          out.notes.push((lang === 'en' ? 'Activation of the layer: ' : lang === 'uz' ? 'Qatlam aktivatsiyasi: ' : 'Активация слоя: ') + ACTN[a] + '.');
        }
        if (l === Ln) out.used.push('L.' + tt, 'd.' + Ln + '.' + i + '.' + tt);
        else for (let k = 1; k <= s.sizes[l + 1]; k++) out.used.push('z.' + (l + 1) + '.' + k + '.' + tt);
        if (l < Ln) for (let k = 1; k <= s.sizes[l + 1]; k++) out.used.push('gw.' + (l + 1) + '.' + k + '.' + i + '.' + tt);
        break;
      }
      case 'A': {
        const av = r.fw.a[l];
        out.kind = l === Ln ? X.kind.yh : X.kind.A; out.what = l === Ln ? X.what.yh(nL > 1 ? 'k' : 1) : X.what.A(l); out.value = vec(av); out.shape = s.sizes[l] + '\\times 1'; out.step = fK(l, tt);
        out.from.push(NM(key) + ' = \\varphi' + ls(l, tt) + '(' + NM('Z.' + l + '.' + tt) + ') = ' + vec(av));
        out.parts.push('Z.' + l + '.' + tt);
        av.forEach((_, ii) => out.parts.push('a.' + l + '.' + (ii + 1) + '.' + tt));
        out.used.push(l === Ln ? 'L.' + tt : 'Z.' + (l + 1) + '.' + tt);
        out.concepts.push('act', 'vector');
        break;
      }
      case 'L': {
        const yh = r.fw.a[Ln];
        out.kind = X.kind.L; out.what = X.what.L; out.value = n(r.L, 5); out.step = 'loss_' + tt;
        const Y = (ii) => NM(yhK(ii, tt));
        const y = (ii) => NM('y.' + ii);
        if (s.loss === 'mse') {
          const w2 = (xs) => (xs.length > 1 ? '\\tfrac12\\Bigl(' + xs.join(' + ') + '\\Bigr)' : '\\tfrac12' + xs[0]);
          out.from.push(NM(key) + (nL > 1 ? ' = \\tfrac12\\sum_i(\\hat y_i - y_i)^{2}' : '') + ' = ' + w2(yh.map((_, ii) => '(' + Y(ii + 1) + ' - ' + y(ii + 1) + ')^{2}')));
          out.from.push('= ' + w2(yh.map((v, ii) => '(' + n(v) + ' - ' + pn(s.y[ii]) + ')^{2}')) + ' = ' + n(r.L, 5));
          out.concepts.push('mse');
        } else if (s.loss === 'bce') {
          out.from.push(NM(key) + ' = -\\sum_i\\bigl(y_i\\ln\\hat y_i + (1 - y_i)\\ln(1 - \\hat y_i)\\bigr)');
          out.from.push('= -\\Bigl(' + yh.map((v, ii) => n(s.y[ii]) + '\\ln ' + n(v) + ' + ' + n(1 - s.y[ii]) + '\\ln(1 - ' + n(v) + ')').join(' + ') + '\\Bigr) = ' + n(r.L, 5));
          out.concepts.push('bce', 'ln');
        } else {
          const c = s.y.indexOf(1);
          out.from.push(NM(key) + ' = -\\sum_k y_k\\ln\\hat y_k = -\\ln ' + Y(c + 1) + ' = -\\ln ' + n(yh[c]) + ' = ' + n(r.L, 5));
          out.concepts.push('ce', 'ln');
        }
        yh.forEach((_, ii) => out.parts.push(yhK(ii + 1, tt), 'y.' + (ii + 1)));
        out.used.push('gY.' + tt);
        if (tt + 1 < it.length) out.used.push('L.' + (tt + 1));
        break;
      }
      case 'd': {
        const dv = r.bw.delta[l][i - 1];
        out.kind = X.kind.d; out.what = X.what.d(l, i); out.value = n(dv); out.step = dKey(l, tt);
        if (l === Ln) {
          if (r.bw.simple || actOf(Ln) === 'id') {
            out.from.push(NM(key) + ' = \\frac{\\partial L}{\\partial z' + ls(l, tt) + '_{' + i + '}} = ' + NM(yhK(i, tt)) + ' - ' + NM('y.' + i) + ' = ' + n(r.fw.a[Ln][i - 1]) + ' - ' + pn(s.y[i - 1]) + ' = ' + n(dv));
            out.parts.push(yhK(i, tt), 'y.' + i);
            if (r.bw.simple) out.notes.push(X.simple);
          } else {
            out.from.push(NM(key) + ' = ' + NM('gy.' + i + '.' + tt) + '\\cdot\\varphi\'(' + NM('z.' + l + '.' + i + '.' + tt) + ') = ' + pn(r.bw.ga[i - 1]) + '\\cdot ' + pn(r.bw.phi[l][i - 1]) + ' = ' + n(dv));
            out.parts.push('gy.' + i + '.' + tt, 'z.' + l + '.' + i + '.' + tt);
          }
        } else {
          const up = r.net.W[l];
          const dn = r.bw.delta[l + 1];
          out.from.push(NM(key) + ' = \\varphi\'(' + NM('z.' + l + '.' + i + '.' + tt) + ')\\sum_k w' + ls(l + 1, tt) + '_{k' + i + '}\\,\\delta' + ls(l + 1, tt) + '_{k}');
          out.from.push('= \\varphi\'(' + NM('z.' + l + '.' + i + '.' + tt) + ')\\Bigl(' + up.map((_, k) => NM('w.' + (l + 1) + '.' + (k + 1) + '.' + i + '.' + tt) + '\\,' + NM('d.' + (l + 1) + '.' + (k + 1) + '.' + tt)).join(' + ') + '\\Bigr)');
          out.from.push('= ' + pn(r.bw.phi[l][i - 1]) + '\\cdot\\bigl(' + up.map((rw, k) => pn(rw[i - 1]) + '\\cdot ' + pn(dn[k])).join(' + ') + '\\bigr) = ' + n(dv));
          out.parts.push('z.' + l + '.' + i + '.' + tt);
          up.forEach((_, k) => out.parts.push('w.' + (l + 1) + '.' + (k + 1) + '.' + i + '.' + tt, 'd.' + (l + 1) + '.' + (k + 1) + '.' + tt));
          out.concepts.push('paths', 'dact');
        }
        for (let jj = 1; jj <= s.sizes[l - 1]; jj++) out.used.push('gw.' + l + '.' + i + '.' + jj + '.' + tt);
        out.used.push('gb.' + l + '.' + i + '.' + tt);
        if (l > 1) for (let jj = 1; jj <= s.sizes[l - 1]; jj++) out.used.push('d.' + (l - 1) + '.' + jj + '.' + tt);
        else for (let jj = 1; jj <= s.sizes[0]; jj++) out.used.push('gx.' + jj + '.' + tt);
        out.concepts.push('delta', 'chain');
        break;
      }
      case 'D': {
        const d = r.bw.delta[l];
        out.kind = X.kind.D; out.what = X.what.D(l); out.value = vec(d); out.shape = s.sizes[l] + '\\times 1'; out.step = dKey(l, tt);
        if (l === Ln) out.from.push(NM(key) + ' = \\frac{\\partial L}{\\partial \\mathbf z' + ls(l, tt) + '} = ' + vec(d));
        else {
          out.from.push(NM(key) + ' = (' + NM('W.' + (l + 1) + '.' + tt) + ')^{\\mathsf T}' + NM('D.' + (l + 1) + '.' + tt) + ' \\odot \\varphi\'(' + NM('Z.' + l + '.' + tt) + ')');
          out.from.push('= ' + vec(r.bw.back[l]) + ' \\odot ' + vec(r.bw.phi[l]) + ' = ' + vec(d));
          out.parts.push('W.' + (l + 1) + '.' + tt, 'D.' + (l + 1) + '.' + tt, 'Z.' + l + '.' + tt);
          out.concepts.push('transpose', 'hadamard');
        }
        d.forEach((_, ii) => out.parts.push('d.' + l + '.' + (ii + 1) + '.' + tt));
        out.used.push('gW.' + l + '.' + tt, 'gB.' + l + '.' + tt);
        out.concepts.push('delta');
        break;
      }
      case 'gw': {
        const g = r.bw.dW[l - 1][i - 1][j - 1];
        const av = r.fw.a[l - 1][j - 1];
        out.kind = X.kind.gw; out.what = X.what.gw; out.value = n(g); out.step = 'g' + l + '_' + tt;
        out.from.push(NM(key) + ' = \\frac{\\partial L}{\\partial z' + ls(l, tt) + '_{' + i + '}}\\cdot\\frac{\\partial z' + ls(l, tt) + '_{' + i + '}}{\\partial w' + ls(l, tt) + '_{' + i + j + '}} = ' + NM('d.' + l + '.' + i + '.' + tt) + '\\,' + NM(aK(l - 1, j, tt)));
        out.from.push('= ' + pn(r.bw.delta[l][i - 1]) + '\\cdot ' + pn(av) + ' = ' + n(g));
        out.parts.push('d.' + l + '.' + i + '.' + tt, aK(l - 1, j, tt));
        out.used.push('w.' + l + '.' + i + '.' + j + '.' + (tt + 1));
        out.concepts.push('partial', 'chain', 'gradient');
        break;
      }
      case 'gW': {
        out.kind = X.kind.gW; out.what = X.what.gW; out.value = mat(r.bw.dW[l - 1]); out.shape = s.sizes[l] + '\\times' + s.sizes[l - 1]; out.step = 'g' + l + '_' + tt;
        out.from.push(NM(key) + ' = ' + NM('D.' + l + '.' + tt) + '\\,(' + NM(canon(p, 'A.' + (l - 1) + '.' + tt)) + ')^{\\mathsf T} = ' + vec(r.bw.delta[l]) + '\\begin{bmatrix}' + r.fw.a[l - 1].map((x) => n(x)).join(' & ') + '\\end{bmatrix} = ' + mat(r.bw.dW[l - 1]));
        out.parts.push('D.' + l + '.' + tt, canon(p, 'A.' + (l - 1) + '.' + tt));
        out.used.push('W.' + l + '.' + (tt + 1));
        out.concepts.push('outer', 'gradient');
        break;
      }
      case 'gb': {
        const g = r.bw.db[l - 1][i - 1];
        out.kind = X.kind.gb; out.what = X.what.gb; out.value = n(g); out.step = 'g' + l + '_' + tt;
        out.from.push(NM(key) + ' = ' + NM('d.' + l + '.' + i + '.' + tt) + '\\cdot\\frac{\\partial z' + ls(l, tt) + '_{' + i + '}}{\\partial b' + ls(l, tt) + '_{' + i + '}} = ' + NM('d.' + l + '.' + i + '.' + tt) + '\\cdot 1 = ' + n(g));
        out.parts.push('d.' + l + '.' + i + '.' + tt);
        out.used.push('b.' + l + '.' + i + '.' + (tt + 1));
        out.concepts.push('partial', 'gradient');
        break;
      }
      case 'gB':
        out.kind = X.kind.gB; out.what = X.what.gB; out.value = vec(r.bw.db[l - 1]); out.step = 'g' + l + '_' + tt;
        out.from.push(NM(key) + ' = ' + NM('D.' + l + '.' + tt) + ' = ' + vec(r.bw.db[l - 1]));
        out.parts.push('D.' + l + '.' + tt); out.used.push('B.' + l + '.' + (tt + 1)); out.concepts.push('gradient');
        break;
      case 'gy': {
        const ii = +q[1];
        const v = r.fw.a[Ln][ii - 1];
        out.kind = X.kind.gy; out.what = X.what.gy; out.value = n(r.bw.ga[ii - 1]); out.step = 'o_' + tt;
        const Y = NM(yhK(ii, tt));
        const y = NM('y.' + ii);
        if (s.loss === 'mse') out.from.push(NM(key) + ' = ' + Y + ' - ' + y + ' = ' + n(v) + ' - ' + pn(s.y[ii - 1]) + ' = ' + n(r.bw.ga[ii - 1]));
        else if (s.loss === 'bce') out.from.push(NM(key) + ' = \\frac{' + Y + ' - ' + y + '}{' + Y + '(1 - ' + Y + ')} = \\frac{' + n(v) + ' - ' + pn(s.y[ii - 1]) + '}{' + n(v) + '\\cdot(1 - ' + n(v) + ')} = ' + n(r.bw.ga[ii - 1]));
        else out.from.push(NM(key) + ' = -\\frac{' + y + '}{' + Y + '} = -\\frac{' + n(s.y[ii - 1]) + '}{' + n(v) + '} = ' + n(r.bw.ga[ii - 1]));
        out.parts.push('L.' + tt, yhK(ii, tt), 'y.' + ii);
        out.used.push('d.' + Ln + '.' + ii + '.' + tt);
        out.concepts.push('partial', s.loss);
        break;
      }
      case 'gY':
        out.kind = X.kind.gY; out.what = X.what.gY; out.value = vec(r.bw.ga); out.step = 'o_' + tt;
        out.from.push(NM(key) + ' = ' + vec(r.bw.ga));
        r.bw.ga.forEach((_, ii) => out.parts.push('gy.' + (ii + 1) + '.' + tt)); out.used.push('D.' + Ln + '.' + tt); out.concepts.push('partial');
        break;
      case 'gx': {
        const jj = +q[1];
        const d1 = r.bw.delta[1];
        const g = r.net.W[0].reduce((x, rw, ii) => x + rw[jj - 1] * d1[ii], 0);
        out.kind = X.kind.gx; out.what = X.what.gx; out.value = n(g); out.step = dKey(1, tt);
        out.from.push(NM(key) + ' = \\sum_i w^{[1]}_{i' + jj + '}\\,\\delta^{[1]}_{i} = ' + r.net.W[0].map((rw, ii) => NM('w.1.' + (ii + 1) + '.' + jj + '.' + tt) + '\\,' + NM('d.1.' + (ii + 1) + '.' + tt)).join(' + '));
        out.from.push('= ' + r.net.W[0].map((rw, ii) => pn(rw[jj - 1]) + '\\cdot ' + pn(d1[ii])).join(' + ') + ' = ' + n(g));
        r.net.W[0].forEach((_, ii) => out.parts.push('w.1.' + (ii + 1) + '.' + jj + '.' + tt, 'd.1.' + (ii + 1) + '.' + tt));
        out.concepts.push('paths', 'chain');
        break;
      }
      case 'gX': {
        const d1 = r.bw.delta[1];
        const gx = s.x.map((_, jj) => r.net.W[0].reduce((x, rw, ii) => x + rw[jj] * d1[ii], 0));
        out.kind = X.kind.gX; out.what = X.what.gX; out.value = vec(gx); out.step = dKey(1, tt);
        out.from.push(NM(key) + ' = (' + NM('W.1.' + tt) + ')^{\\mathsf T}' + NM('D.1.' + tt) + ' = ' + vec(gx));
        out.parts.push('W.1.' + tt, 'D.1.' + tt); out.concepts.push('transpose', 'matvec');
        break;
      }
      default:
        return null;
    }
    // ссылки на несуществующее (следующий шаг обучения после последнего) — убрать
    const ok = (k) => {
      const z = k.split('.');
      if (['x', 'xV', 'y', 'yV', 'eta'].includes(z[0])) return true;
      const last = +z[z.length - 1];
      if (/^(g|d$|D$)/.test(z[0])) return last <= Math.max(0, UP - 1);
      return last <= UP;
    };
    out.parts = [...new Set(out.parts.map((k) => canon(p, k)))].filter((k) => k !== key && ok(k));
    out.used = [...new Set(out.used.map((k) => canon(p, k)))].filter((k) => k !== key && ok(k));
    out.concepts = [...new Set(out.concepts.filter(Boolean))];
    out.tag = { x: 'x', xV: 'x', y: 'y', yV: 'y', w: 'w', W: 'W', b: 'b', B: 'B', z: 'z', Z: 'Z', a: 'a', A: 'A', L: 'L', d: 'd', D: 'D', gw: 'gw', gW: 'gW', gb: 'gb', gB: 'gB', gy: 'gy', gY: 'gY', gx: 'gx', gX: 'gX', eta: 'eta' }[T];
    out.iter = ['x', 'xV', 'y', 'yV', 'eta'].includes(T) ? null : tt;
    return out;
  }

  /* ------------------------------------ интерфейс ------------------------------------ */
  const H = (...a) => MC.h(...a);
  const KTX = { trust: (c) => c.command === '\\htmlData', strict: (code) => (code === 'htmlExtension' ? 'ignore' : 'warn') };
  /** Отрисовать TeX с кликабельными величинами. */
  function renderInto(el, src, display, ctx) {
    const marked = ctx && ctx.p ? mark(src, ctxOf(ctx.p, ctx.t)) : src;
    const draw = () => {
      if (!root.katex) { el.textContent = src; return; }
      try {
        root.katex.render(marked, el, Object.assign({ throwOnError: false, displayMode: display }, KTX));
      } catch (e) {
        root.katex.render(src, el, { throwOnError: false, displayMode: display });
      }
      if (ctx && ctx.p) wire(el, ctx);
    };
    draw();
    if (!root.katex && MC.bus) MC.bus.on('mathready', draw);
    return el;
  }
  function wire(el, ctx) {
    el.querySelectorAll('[data-nn]').forEach((s) => {
      if (s.parentElement && s.parentElement.closest('[data-nn]') && s.closest('[data-nn]') !== s) { /* вложенная — своя */ }
      s.setAttribute('tabindex', '0');
      s.setAttribute('role', 'button');
      s.classList.add('nn-sv');
      try { s.setAttribute('aria-label', (ADAPT[ctx.p.kind] ? ADAPT[ctx.p.kind].kindOf(s.dataset.nn, ctx.lang, ctx.p) : TX(ctx.lang).kind[(s.dataset.nn.split('.')[0])]) || s.dataset.nn); } catch (e) { /* — */ }
    });
    if (el.__nnWired) { el.__nnCtx = ctx; return; }
    el.__nnWired = true;
    el.__nnCtx = ctx;
    // Величина под указателем — самая маленькая рамка [data-nn], в которую попала точка: в дробях KaTeX
    // служебные .vlist перекрывают знаменатель, и ev.target указывает на всю дробь, а не на W внутри неё.
    const pick = (ev) => {
      const t0 = ev.target.closest && ev.target.closest('[data-nn]');
      if (ev.clientX == null || (!ev.clientX && !ev.clientY)) return t0;
      let best = null;
      let area = Infinity;
      el.querySelectorAll('[data-nn]').forEach((q) => {
        const r = q.getBoundingClientRect();
        if (!r.width || ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) return;
        const a = r.width * r.height;
        if (a < area) { area = a; best = q; }
      });
      return best || t0;
    };
    const go = (ev) => {
      const s = ev.type === 'keydown' ? ev.target.closest && ev.target.closest('[data-nn]') : pick(ev);
      if (!s || !el.contains(s)) return;
      ev.preventDefault();
      ev.stopPropagation();
      open(s.dataset.nn, el.__nnCtx, s);
    };
    el.addEventListener('click', go);
    el.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') go(ev); });
    el.addEventListener('mousemove', (ev) => {
      const s = pick(ev);
      if (s && s.classList.contains('hov')) return;
      el.querySelectorAll('.nn-sv.hov').forEach((x) => x.classList.remove('hov'));
      if (s) s.classList.add('hov');
    });
    el.addEventListener('mouseleave', () => el.querySelectorAll('.nn-sv.hov').forEach((x) => x.classList.remove('hov')));
  }
  function tex(src, display, ctx) {
    return renderInto(H('div', { class: display ? 'nn-eq' : 'nn-eq-i' }), src, display, ctx);
  }
  /** Текст со вставками $…$: формулы — с кликабельными величинами. */
  function rich(tag, cls, text, ctx) {
    const el = H(tag, { class: cls });
    const parts = String(text || '').split('$');
    parts.forEach((part, k) => {
      if (!part) return;
      if (k % 2) el.append(renderInto(H('span'), part, false, ctx));
      else el.append(part);
    });
    return el;
  }

  let POP = null;
  /** Всплывающая карточка величины; trail — цепочка «откуда». */
  function open(key, ctx, anchor) {
    if (!ctx || !ctx.p) return null;
    const lang = ctx.lang || MC.lang || 'ru';
    const X = TX(lang);
    const D0 = info(ctx.p, key, lang, ctx.K);
    if (!D0) return null;
    // щелчок внутри открытой карточки — переход в глубину той же карточки
    const inside = !!(POP && POP.el.isConnected && anchor && POP.el.contains(anchor));
    let st = inside ? POP : null;
    if (!st) {
      if (POP) POP.close();
      const el = H('div', { class: 'nn-sym-pop', role: 'dialog', 'aria-modal': 'false' });
      st = { el, ctx, trail: [], i: -1, close: null };
      const onKey = (ev) => { if (ev.key === 'Escape') st.close(); };
      const onDown = (ev) => {
        if (!el.contains(ev.target) && !(ev.target.closest && ev.target.closest('[data-nn]'))) st.close();
      };
      st.close = () => {
        el.remove();
        root.document.removeEventListener('keydown', onKey);
        root.document.removeEventListener('mousedown', onDown);
        if (POP === st) POP = null;
        if (st.back && st.back.focus) try { st.back.focus({ preventScroll: true }); } catch (e) { /* — */ }
      };
      root.document.addEventListener('keydown', onKey);
      root.document.addEventListener('mousedown', onDown);
      root.document.body.append(el);
      POP = st;
      st.back = anchor;
    }
    // из карточки — в глубину (цепочка растёт), из формулы страницы — новая цепочка
    if (!inside) { st.trail = [key]; st.i = 0; st.back = anchor; } else {
      st.trail = st.trail.slice(0, st.i + 1).concat(key);
      st.i = st.trail.length - 1;
    }
    paint(st);
    if (!inside) place(st.el, anchor);
    const h = st.el.querySelector('.nn-sym-h');
    if (h && h.focus) try { h.focus({ preventScroll: true }); } catch (e) { /* — */ }
    return st.el;
  }
  function place(el, anchor) {
    const W = root.innerWidth || 1024;
    if (W <= 560 || !anchor || !anchor.getBoundingClientRect) { el.classList.add('sheet'); el.style.left = ''; el.style.top = ''; return; }
    el.classList.remove('sheet');
    const r = anchor.getBoundingClientRect();
    const w = Math.min(480, W - 24);
    el.style.width = w + 'px';
    let x = r.left + root.scrollX - 12;
    x = Math.max(root.scrollX + 12, Math.min(x, root.scrollX + W - w - 12));
    el.style.left = x + 'px';
    el.style.top = (r.bottom + root.scrollY + 8) + 'px';
    // не уходить за низ экрана: если места мало — над величиной
    const hgt = el.offsetHeight;
    const vh = root.innerHeight || 800;
    if (r.bottom + 8 + hgt > vh && r.top - 8 - hgt > 0) el.style.top = (r.top + root.scrollY - 8 - hgt) + 'px';
  }
  function paint(st) {
    const ctx = st.ctx;
    const lang = ctx.lang || MC.lang || 'ru';
    const X = TX(lang);
    const key = st.trail[st.i];
    const D = info(ctx.p, key, lang, ctx.K);
    const isOpen = (k) => !k || !ctx.isOpen || ctx.isOpen(k);
    const locked = D.step && !isOpen(D.step);
    const sub = Object.assign({}, ctx, { t: D.iter == null ? ctx.t : D.iter });
    const chipOf = (k) => {
      const I = info(ctx.p, k, lang, ctx.K);
      if (!I) return null;
      const b = H('button', { type: 'button', class: 'nn-sym-chip', 'data-k': k, title: I.kind });
      b.append(renderInto(H('span'), I.name, false, null));
      b.addEventListener('click', () => open(k, ctx, b));
      return b;
    };
    const close = MC.ui.button('', { small: true, icon: 'close', title: X.close });
    close.setAttribute('aria-label', X.close);
    close.addEventListener('click', () => st.close());
    const trail = H('nav', { class: 'nn-sym-trail', 'aria-label': X.trail }, st.trail.map((k, n) => {
      const I = info(ctx.p, k, lang, ctx.K);
      const b = H('button', { type: 'button', class: 'nn-sym-crumb', 'aria-current': String(n === st.i) });
      b.append(renderInto(H('span'), I ? I.name : k, false, null));
      b.addEventListener('click', () => { st.i = n; paint(st); });
      return b;
    }).flatMap((b, n) => (n ? [H('span', { class: 'nn-sym-sep', 'aria-hidden': 'true' }, '›'), b] : [b])));
    const head = H('div', { class: 'nn-sym-top' },
      st.i > 0 ? (() => { const b = MC.ui.button(X.back, { small: true, icon: 'back' }); b.addEventListener('click', () => { st.i--; paint(st); }); return b; })() : null,
      trail, close);
    const nameEl = renderInto(H('div', { class: 'nn-sym-name' }), D.name + (D.value != null && !locked ? ' = ' + D.value : ''), true, null);
    const hd = H('div', { class: 'nn-sym-h', tabindex: '-1' },
      H('div', { class: 'nn-sym-kind' }, D.kind + (D.iter != null ? ' · ' + X.stepT(D.iter) : '') + (D.shape ? ' · ' + X.shape + ' ' : '')),
      nameEl);
    if (D.shape) hd.firstChild.append(renderInto(H('span'), D.shape, false, null));
    const body = H('div', { class: 'nn-sym-b' });
    body.append(rich('p', 'nn-sym-what', D.what, null));
    D.notes.forEach((t) => body.append(rich('p', 'nn-sym-note', t, null)));
    if (D.from.length) {
      const sec = H('div', { class: 'nn-sym-sec' }, H('span', { class: 'tr-label' }, X.from));
      D.from.forEach((f, k) => {
        if (locked && k > 0 && /\d/.test(f.replace(/\[\d\]|\(\d+\)|_\{\d+\}|\^\{[^}]*\}/g, ''))) return;
        sec.append(renderInto(H('div', { class: 'nn-eq' }), f, true, sub));
      });
      body.append(sec);
    }
    if (locked) {
      const ttl = ctx.stepTitle ? ctx.stepTitle(D.step) : D.step;
      const row = H('div', { class: 'nn-item-shut' }, rich('span', null, X.locked(ttl), null));
      if (ctx.reveal) {
        const b = MC.ui.button(X.show, { small: true, icon: 'eye' });
        b.addEventListener('click', () => { ctx.reveal([D.step]); paint(st); });
        row.append(b);
      }
      body.append(row);
    }
    if (D.parts.length) body.append(H('div', { class: 'nn-sym-sec' }, H('span', { class: 'tr-label' }, X.parts), H('div', { class: 'nn-sym-chips' }, D.parts.map(chipOf))));
    if (D.used.length) body.append(H('div', { class: 'nn-sym-sec' }, H('span', { class: 'tr-label' }, X.used), H('div', { class: 'nn-sym-chips' }, D.used.map(chipOf))));
    if (D.concepts.length && MC.nnBase) {
      const cards = H('div', { class: 'nn-d-cards' });
      const chips = H('div', { class: 'nn-d-chips' }, H('span', { class: 'tr-label' }, X.concepts), ...D.concepts.filter((c) => MC.nnBase.CONCEPTS[c]).map((c) => {
        const t = MC.nnBase.conceptText(c, lang);
        const b = H('button', { type: 'button', class: 'nn-b-chip', 'data-concept': c });
        b.append(rich('span', null, t.title, null));
        b.addEventListener('click', () => {
          const ex = cards.querySelector(':scope > [data-concept="' + c + '"]');
          if (ex) { ex.remove(); return; }
          const card = MC.nnBase.card(c, { lang, ask: ctx.ask });
          if (card) cards.prepend(card);
        });
        return b;
      }));
      body.append(H('div', { class: 'nn-sym-sec' }, chips, cards));
    }
    const foot = H('div', { class: 'nn-sym-foot' });
    if (ctx.ask) {
      const a = MC.ui.button(X.ask, { small: true, icon: 'chat' });
      a.addEventListener('click', () => { ctx.ask(X.askText(D.name)); st.close(); });
      foot.append(a);
    }
    st.el.setAttribute('aria-label', D.kind);
    st.el.replaceChildren(head, hd, body, foot);
  }

  MC.nnSym = { ADAPT, TXT, mark, ctxOf, info, nameTex, keysIn, tex, rich, open, renderInto, KTX };
})(typeof window !== 'undefined' ? window : globalThis);

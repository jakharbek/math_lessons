/* =====================================================================================
 * Тренажёр «Функции потерь»: раздел «Куда растёт loss» (MC.lossGrowth) — #growth, <div id="ls-growth">.
 *
 * Потери могут расти и вправо (вес увеличивают), и влево (вес уменьшают); знак производной называет сторону роста, а шаг
 * −ηg всегда идёт в другую. Девять сцен:
 *   sign  — точка на кривой, что будет слева и справа;        both — два веса, одна формула, «if» не нужен;
 *   h     — откуда берётся знак: h с любой стороны;            zeros — три разных нуля;
 *   step  — слишком большой шаг;                               goal — не та цель и слабый сигнал (MSE против BCE, редкий класс);
 *   chain — цепочка w → z → a → L, скорость и приращение;      many — поверхность, у каждого веса своя сторона;
 *   guess — тренировка: назовите сторону роста и сторону шага.
 * Все объяснения собираются из посчитанных чисел (say.*); чистая часть работает в Node.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const R = String.raw;
  const K = MC.lossKit;
  const { pick, tex, par, rng } = K;
  const doc = root.document;
  const sig = (z) => 1 / (1 + Math.exp(-z));
  const soft = (z) => (z > 0 ? z + Math.log1p(Math.exp(-z)) : Math.log1p(Math.exp(z)));

  /** Кривые: f, производная d (в изломе — null), запись, отрезок, заготовки точек. */
  const FN = {
    sq: { f: (w) => w * w, d: (w) => 2 * w, tex: 'w^2', dtex: '2w', xr: [-4, 4], pts: [-3, 3, 0] },
    shift: { f: (w) => (w - 2) ** 2 + 1, d: (w) => 2 * (w - 2), tex: '(w-2)^2+1', dtex: '2(w-2)', xr: [-1.5, 5.5], pts: [1, 4, 2] },
    wave: { f: (w) => (w * w - 4) ** 2 / 8 + w / 2 + 2, d: (w) => (w * (w * w - 4)) / 2 + 0.5, tex: R`\frac{(w^2-4)^2}{8}+\frac w2+2`, dtex: R`\frac{w(w^2-4)}{2}+\frac12`, xr: [-3.4, 3.2], pts: [-1, 1, 2.6] },
    bce: { f: (w) => soft(-w), d: (w) => sig(w) - 1, tex: R`-\ln\sigma(w)`, dtex: R`\sigma(w)-1`, xr: [-5, 5], pts: [-3, 0, 4] },
    abs: { f: Math.abs, d: (w) => (w === 0 ? null : Math.sign(w)), tex: '|w|', dtex: R`\pm1`, xr: [-4, 4], pts: [-2, 2, 0] },
  };
  const near0 = (g) => g == null || Math.abs(g) < 1e-9;
  /** Сторона роста: −1 — влево, +1 — вправо, 0 — ни туда ни сюда. */
  const side = (g) => (near0(g) ? 0 : Math.sign(g));
  const quot = (f, w, h) => (f(w + h) - f(w)) / h;
  function probe(fn, w, dl, eta = 0.1) {
    const g = fn.d(w);
    const [Lm, L, Lp] = [fn.f(w - dl), fn.f(w), fn.f(w + dl)];
    return { w, dl, eta, g, s: side(g), Lm, L, Lp, x1: g == null ? w : w - eta * g };
  }
  /** Спуск: [{w, g, L}] — n шагов из w0. */
  function descend(fn, w0, eta, n) {
    const out = [];
    let w = w0;
    for (let i = 0; i <= n; i++) { const g = fn.d(w); out.push({ w, g, L: fn.f(w) }); w -= eta * g; }
    return out;
  }
  /** Два правила обновления: с проверкой знака и без неё. */
  const withIf = (w, g, eta) => (g > 0 ? w - eta * Math.abs(g) : g < 0 ? w + eta * Math.abs(g) : w);
  const noIf = (w, g, eta) => w - eta * g;
  /** Два веса: L = (w₁ − 1,5)² + w₂². */
  const TWO = { f: (a, b) => (a - 1.5) ** 2 + b * b, g: (a, b) => [2 * (a - 1.5), 2 * b] };
  const TILT = { f: (a, b) => 0.5 * a * a + 0.35 * a * b + 0.4 * b * b + 0.3, g: (a, b) => [a + 0.35 * b, 0.35 * a + 0.8 * b] };
  /** MSE = (a − y)² и BCE у одной сигмоиды: сигналы по a и по z. */
  function versus(z, y) {
    const a = sig(z);
    const s = a * (1 - a);
    const e = y ? -sig(-z) : a; // a − y без потери знаков
    const ga = { mse: 2 * e, bce: y ? -1 / a : 1 / sig(-z) };
    const gz = { mse: 2 * e * s, bce: e };
    return { z, y, a, s, ga, gz, L: { mse: e * e, bce: y ? soft(-z) : soft(z) }, ratio: gz.bce / gz.mse };
  }
  /** Редкий класс: k редких из n, вес редкого ω. Лучший постоянный ответ модели, которая не смотрит на вход. */
  function rare(n, k, om) {
    const p = (om * k) / (om * k + (n - k));
    return { n, k, om, p, acc: Math.max(k, n - k) / n, says: p > 0.5, gNo: (om * k) / n, gYes: (n - k) / n };
  }
  /** Цепочка одного нейрона: z = wx + b, a = σ(z), L = (a − y)²; dw — пробный сдвиг веса. */
  function chain(x, w, b, y, dw) {
    const at = (v) => { const z = v * x + b; const a = sig(z); return { z, a, L: (a - y) ** 2 }; };
    const [p, q] = [at(w), at(w + dw)];
    const d = { zw: x, az: p.a * (1 - p.a), La: 2 * (p.a - y) };
    return Object.assign({ x, w, b, y, dw, d, g: d.La * d.az * d.zw, dz: q.z - p.z, da: q.a - p.a, dL: q.L - p.L }, p);
  }

  /* ------------------------------------ тексты ------------------------------------ */
  const T = {
    tabs: { sign: ['Влево или вправо', 'Left or right', 'Chapga yoki o‘ngga'], both: ['Без «если»', 'Without “if”', '«Agar»siz'], h: ['Откуда знак', 'Where the sign comes from', 'Ishora qayerdan'], zeros: ['Три нуля', 'Three zeros', 'Uchta nol'], step: ['Размер шага', 'Size of the step', 'Qadam kattaligi'], goal: ['Не тот loss', 'The wrong loss', 'Noto‘g‘ri loss'], chain: ['Цепочка', 'The chain', 'Zanjir'], many: ['Много весов', 'Many weights', 'Ko‘p vazn'], guess: ['Проверить себя', 'Test yourself', 'O‘zingizni tekshiring'] },
    tabsL: ['Сцены раздела', 'Scenes of the section', 'Bo‘lim sahnalari'],
    lead: {
      sign: ['Потери могут расти в обе стороны: и когда вес увеличивают, и когда уменьшают. Потяните точку по кривой.', 'The loss can grow either way: when the weight is increased and when it is decreased. Drag the point along the curve.', 'Yo‘qotish ikki tomonga ham o‘sishi mumkin: vazn oshirilganda ham, kamaytirilganda ham. Nuqtani egri chiziq bo‘ylab torting.'],
      both: [R`Потери $L=(w_1-1{,}5)^2+w_2^2$ зависят от двух весов. При $w_1=w_2=0{,}5$ по первому они растут влево, по второму вправо, а формула обновления одна. Двигайте точки: стороны меняются, формула — нет.`, R`The loss $L=(w_1-1.5)^2+w_2^2$ depends on two weights. At $w_1=w_2=0.5$ it grows to the left along the first and to the right along the second, and the update formula is the same. Move the points: the sides change, the formula does not.`, R`$L=(w_1-1{,}5)^2+w_2^2$ yo‘qotish ikki vaznga bog‘liq. $w_1=w_2=0{,}5$ da u birinchisi bo‘yicha chapga, ikkinchisi bo‘yicha o‘ngga o‘sadi, yangilash formulasi esa bitta. Nuqtalarni suring: tomonlar o‘zgaradi, formula — yo‘q.`],
      h: ['Производную измеряют пробой: сдвинули вес на $h$, посмотрели на потери, вернули обратно. Пробовать можно с любой стороны.', 'The derivative is measured by a probe: shift the weight by $h$, look at the loss, put it back. You can probe from either side.', 'Hosila sinov bilan o‘lchanadi: vaznni $h$ ga surdik, yo‘qotishga qaradik, joyiga qaytardik. Istalgan tomondan sinash mumkin.'],
      zeros: ['К нулю здесь стремятся разные вещи, и их легко перепутать. Делайте шаги спуска и следите за столбцами.', 'Different things tend to zero here, and they are easy to confuse. Make descent steps and watch the columns.', 'Bu yerda turli narsalar nolga intiladi va ularni chalkashtirish oson. Tushish qadamlarini qiling va ustunlarni kuzating.'],
      step: ['Знак даёт верную сторону, но не говорит, сколько пройти. Увеличивайте $\\eta$ и смотрите, куда приземлится точка.', 'The sign gives the right side but does not say how far to go. Increase $\\eta$ and see where the point lands.', 'Ishora to‘g‘ri tomonni beradi, lekin qancha yurishni aytmaydi. $\\eta$ ni oshiring va nuqta qayerga tushishiga qarang.'],
      goal: ['Градиент честно ведёт туда, где меньше потери. Если потери выбраны неудачно, он честно ведёт не туда или почти не ведёт.', 'The gradient honestly leads to where the loss is smaller. If the loss is chosen badly, it honestly leads to the wrong place or barely leads at all.', 'Gradiyent halol ravishda yo‘qotish kamroq joyga olib boradi. Yo‘qotish yomon tanlansa, u halol ravishda noto‘g‘ri joyga boshlaydi yoki deyarli boshlamaydi.'],
      chain: ['Один нейрон, $L=(a-y)^2$. Сдвиньте вес чуть-чуть и проследите, как изменение проходит по цепочке до потерь.', 'One neuron, $L=(a-y)^2$. Shift the weight a little and follow the change along the chain to the loss.', 'Bitta neyron, $L=(a-y)^2$. Vaznni ozgina suring va o‘zgarish zanjir bo‘ylab yo‘qotishgacha qanday borishini kuzating.'],
      many: ['Теперь потери — поверхность над двумя весами. У каждого веса своя сторона роста, градиент собирает их в одну стрелку. Поверхность можно вращать.', 'Now the loss is a surface over two weights. Each weight has its own side of growth, and the gradient joins them into one arrow. The surface can be rotated.', 'Endi yo‘qotish — ikki vazn ustidagi sirt. Har bir vaznning o‘z o‘sish tomoni bor, gradiyent ularni bitta strelkaga yig‘adi. Sirtni aylantirish mumkin.'],
      guess: ['Смотрите только на кривую и точку. Назовите две стороны: куда потери растут и куда пойдёт шаг обучения.', 'Look only at the curve and the point. Name two sides: where the loss grows and where the training step goes.', 'Faqat egri chiziq va nuqtaga qarang. Ikki tomonni ayting: yo‘qotish qayerga o‘sadi va o‘qitish qadami qayerga boradi.'],
    },
    curve: ['Кривая', 'Curve', 'Egri chiziq'], w: ['Вес $w$', 'Weight $w$', 'Vazn $w$'], dl: ['Соседи на расстоянии $\\delta$', 'Neighbours at a distance $\\delta$', '$\\delta$ masofadagi qo‘shnilar'],
    up: ['сюда потери растут', 'the loss grows this way', 'yo‘qotish shu tomonga o‘sadi'], dn: ['сюда пойдёт шаг', 'the step goes this way', 'qadam shu tomonga boradi'], flat: ['наклона нет', 'no slope', 'qiyalik yo‘q'],
    where: ['Где', 'Where', 'Qayerda'], loss: ['Потери', 'Loss', 'Yo‘qotish'], change: ['Изменение', 'Change', 'O‘zgarish'], now: ['сейчас', 'now', 'hozir'], less: ['уменьшить', 'decrease', 'kamaytirish'], more: ['увеличить', 'increase', 'oshirish'],
    alt: ['Кривая потерь, точка текущего веса и стрелки: куда потери растут и куда идёт шаг', 'The loss curve, the point of the current weight and arrows: where the loss grows and where the step goes', 'Yo‘qotish egri chizig‘i, joriy vazn nuqtasi va strelkalar: yo‘qotish qayerga o‘sadi va qadam qayerga boradi'],
    eta: ['Темп обучения $\\eta$', 'Learning rate $\\eta$', 'O‘qitish tezligi $\\eta$'], ruleIf: ['С проверкой знака', 'With a sign check', 'Ishora tekshiruvi bilan'], ruleNo: ['Одна формула', 'One formula', 'Bitta formula'], grad: ['Градиент', 'Gradient', 'Gradiyent'], sideT: ['Потери растут', 'The loss grows', 'Yo‘qotish o‘sadi'], shift: ['Сдвиг $-\\eta g$', 'Shift $-\\eta g$', 'Siljish $-\\eta g$'], weight: ['Вес', 'Weight', 'Vazn'],
    left: ['влево', 'to the left', 'chapga'], right: ['вправо', 'to the right', 'o‘ngga'], none: ['никуда', 'nowhere', 'hech qayerga'],
    hsign: ['Сторона пробы', 'Side of the probe', 'Sinov tomoni'], hsize: ['Размер пробы', 'Size of the probe', 'Sinov kattaligi'], neg: ['$h<0$, левее', '$h<0$, to the left', '$h<0$, chaproq'], pos: ['$h>0$, правее', '$h>0$, to the right', '$h>0$, o‘ngroq'], quotR: ['Проба справа, $h>0$', 'Probe from the right, $h>0$', 'O‘ngdan sinov, $h>0$'], quotL: ['Проба слева, $h<0$', 'Probe from the left, $h<0$', 'Chapdan sinov, $h<0$'],
    stepB: ['Сделать шаг', 'Make a step', 'Qadam qilish'], again: ['Сначала', 'Start again', 'Boshidan'], floor: ['Высота дна кривой', 'Height of the bottom of the curve', 'Egri chiziq tubining balandligi'], no: ['Шаг', 'Step', 'Qadam'],
    zero: [[R`$h\to0$`, 'Пробу делают всё меньше, чтобы измерить наклон точнее. Это про измерение: вес не меняется.', 'The probe is made smaller and smaller to measure the slope better. It is about measuring: the weight does not change.', 'Qiyalikni aniqroq o‘lchash uchun sinov tobora kichraytiriladi. Bu o‘lchash haqida: vazn o‘zgarmaydi.'], [R`$L\to\min$`, 'Потери идут к самому низкому возможному значению. Оно не обязано быть нулём.', 'The loss goes to the lowest possible value. It does not have to be zero.', 'Yo‘qotish mumkin bo‘lgan eng past qiymatga boradi. U nol bo‘lishi shart emas.'], [R`$g\to0$`, 'На дне нет наклона, поэтому шаги становятся короче сами, даже при постоянном $\\eta$.', 'There is no slope at the bottom, so the steps get shorter by themselves even with a constant $\\eta$.', 'Tubda qiyalik yo‘q, shuning uchun $\\eta$ o‘zgarmasa ham qadamlar o‘z-o‘zidan qisqaradi.']],
    fc: ['Обещание $-\\eta g^2$', 'Promise $-\\eta g^2$', 'Va’da $-\\eta g^2$'], fact: ['На деле $\\Delta L$', 'In fact $\\Delta L$', 'Aslida $\\Delta L$'], was: ['Было', 'Before', 'Edi'], became: ['Стало', 'After', 'Bo‘ldi'],
    z: ['Оценка нейрона $z$', 'Score of the neuron $z$', 'Neyron bahosi $z$'], y: ['Правильный ответ $y$', 'The right answer $y$', 'To‘g‘ri javob $y$'], sigA: ['Сигнал по $a$', 'Signal at $a$', '$a$ bo‘yicha signal'], sigZ: ['Сигнал по $z$', 'Signal at $z$', '$z$ bo‘yicha signal'], weak: ['Цель верная, сигнал слабый', 'The goal is right, the signal is weak', 'Maqsad to‘g‘ri, signal kuchsiz'], wrong: ['Сигнал сильный, цель не та', 'The signal is strong, the goal is wrong', 'Signal kuchli, maqsad noto‘g‘ri'], pos100: ['Редких примеров из 100', 'Rare examples out of 100', '100 tadan kam uchraydigan misollar'], om: ['Вес редкого примера $\\omega$', 'Weight of a rare example $\\omega$', 'Kam misol vazni $\\omega$'],
    x: ['Вход $x$', 'Input $x$', 'Kirish $x$'], dw: ['Сдвиг $\\Delta w$', 'Shift $\\Delta w$', 'Siljish $\\Delta w$'],
    w1: ['Вес $w_1$', 'Weight $w_1$', 'Vazn $w_1$'], w2: ['Вес $w_2$', 'Weight $w_2$', 'Vazn $w_2$'], surf: ['Поверхность потерь над двумя весами с точкой, стрелками роста и шагом', 'The loss surface over two weights with the point, the arrows of growth and the step', 'Ikki vazn ustidagi yo‘qotish sirti: nuqta, o‘sish strelkalari va qadam'], leg: ['Оранжевая стрелка — градиент: туда потери растут быстрее всего. Синяя — шаг. Тонкие — вклад каждого веса.', 'The orange arrow is the gradient: the loss grows fastest there. The blue one is the step. The thin ones are the shares of each weight.', 'To‘q sariq strelka — gradiyent: yo‘qotish eng tez o‘sha tomonga o‘sadi. Ko‘k — qadam. Ingichkalari — har bir vaznning hissasi.'],
    gq: ['Куда потери растут?', 'Where does the loss grow?', 'Yo‘qotish qayerga o‘sadi?'], gs: ['Куда пойдёт шаг?', 'Where will the step go?', 'Qadam qayerga boradi?'], next: ['Следующая кривая', 'Next curve', 'Keyingi egri chiziq'], score: [(o) => 'Верно ' + o.ok + ' из ' + o.all + '.', (o) => o.ok + ' of ' + o.all + ' correct.', (o) => o.all + ' tadan ' + o.ok + ' tasi to‘g‘ri.'],
    pt: ['точка', 'point', 'nuqta'],
  };
  const NM = { sq: '$w^2$', shift: '$(w-2)^2+1$', wave: ['Две ямы', 'Two wells', 'Ikki chuqur'], bce: R`$-\ln\sigma(w)$`, abs: '$|w|$' };

  /* ------------------------------------ объяснения из чисел ------------------------------------ */
  const say = {
    sign(id, w, dl, lang) {
      const fn = FN[id];
      const P = probe(fn, w, dl);
      const n = (v, d) => tex(v, lang, d);
      const out = [];
      if (P.g == null) {
        out.push(pick(lang, [`В точке $w=0$ излом: слева наклон $-1$, справа $+1$. Потери растут в обе стороны, поэтому одной производной здесь нет. Программы берут любое число между ними, обычно $0$.`, `At $w=0$ there is a kink: the slope is $-1$ on the left and $+1$ on the right. The loss grows both ways, so there is no single derivative here. Programs take any number in between, usually $0$.`, `$w=0$ nuqtada sinish bor: chapda qiyalik $-1$, o‘ngda $+1$. Yo‘qotish ikki tomonga ham o‘sadi, shuning uchun yagona hosila yo‘q. Dasturlar oradagi istalgan sonni oladi, odatda $0$.`]));
        return out;
      }
      const g = n(P.g);
      if (!P.s) {
        const min = P.Lm > P.L && P.Lp > P.L;
        out.push(pick(lang, [`Производная $g=0$: вблизи точки потери почти не меняются. ` + (min ? 'Потери растут и влево, и вправо, значит это дно ямы: шаг равен нулю, вес стоит.' : 'Шаг равен нулю, хотя это не дно.'), `The derivative $g=0$: near the point the loss almost does not change. ` + (min ? 'The loss grows both to the left and to the right, so this is the bottom of a well: the step is zero and the weight stays.' : 'The step is zero although this is not the bottom.'), `Hosila $g=0$: nuqta yaqinida yo‘qotish deyarli o‘zgarmaydi. ` + (min ? 'Yo‘qotish chapga ham, o‘ngga ham o‘sadi, demak bu chuqur tubi: qadam nolga teng, vazn joyida turadi.' : 'Qadam nolga teng, garchi bu tub bo‘lmasa ham.')]));
        return out;
      }
      const R1 = P.s > 0;
      out.push(pick(lang, R1 ? [`Производная $g=${g}$ положительна. Если увеличить вес, потери вырастут; если уменьшить — упадут. Сторона роста — справа.`, `The derivative $g=${g}$ is positive. If the weight is increased, the loss grows; if it is decreased, the loss falls. The side of growth is on the right.`, `Hosila $g=${g}$ musbat. Vazn oshirilsa, yo‘qotish o‘sadi; kamaytirilsa, tushadi. O‘sish tomoni — o‘ngda.`]
        : [`Производная $g=${g}$ отрицательна. Если уменьшить вес, потери вырастут; если увеличить — упадут. Сторона роста — слева.`, `The derivative $g=${g}$ is negative. If the weight is decreased, the loss grows; if it is increased, the loss falls. The side of growth is on the left.`, `Hosila $g=${g}$ manfiy. Vazn kamaytirilsa, yo‘qotish o‘sadi; oshirilsa, tushadi. O‘sish tomoni — chapda.`]));
      const st = `w_{\\text{new}} = w + (-\\eta g) = ${n(w)} + ${par(-P.eta * P.g, lang)} = ${n(P.x1)}`;
      out.push(pick(lang, [`Шаг идёт в другую сторону сам: при $\\eta=${n(P.eta)}$ будет $${st}$.`, `The step goes the other way by itself: with $\\eta=${n(P.eta)}$ we get $${st}$.`, `Qadam o‘zi boshqa tomonga boradi: $\\eta=${n(P.eta)}$ da $${st}$.`]));
      if (P.Lm > P.L && P.Lp > P.L) out.push(pick(lang, [`Оба соседа выше: проба $\\delta=${n(dl)}$ перешагнула дно. Производная говорит о ближайшей окрестности точки — уменьшите $\\delta$.`, `Both neighbours are higher: the probe $\\delta=${n(dl)}$ stepped over the bottom. The derivative speaks about the closest surroundings of the point, so decrease $\\delta$.`, `Ikkala qo‘shni ham baland: $\\delta=${n(dl)}$ sinov tubdan oshib o‘tdi. Hosila nuqtaning eng yaqin atrofi haqida gapiradi — $\\delta$ ni kamaytiring.`]));
      else if (w * P.g < 0) out.push(pick(lang, [`Обратите внимание: $w$ ${w > 0 ? 'положителен, а $g$ отрицателен' : 'отрицателен, а $g$ положителен'}. «Влево» и «вправо» считают от текущего веса, а не от нуля на оси.`, `Note that $w$ is ${w > 0 ? 'positive and $g$ is negative' : 'negative and $g$ is positive'}. “Left” and “right” are counted from the current weight, not from zero on the axis.`, `E’tibor bering: $w$ ${w > 0 ? 'musbat, $g$ esa manfiy' : 'manfiy, $g$ esa musbat'}. «Chap» va «o‘ng» o‘qdagi noldan emas, joriy vazndan hisoblanadi.`]));
      return out;
    },
    both(w1, w2, eta, lang) {
      const g = TWO.g(w1, w2);
      const n = (v, d) => tex(v, lang, d);
      const [a, b] = [noIf(w1, g[0], eta), noIf(w2, g[1], eta)];
      const dL = TWO.f(a, b) - TWO.f(w1, w2);
      const g2 = g[0] ** 2 + g[1] ** 2;
      const out = [pick(lang, ['Проверка уже спрятана в вычитании: минус отрицательное число — это прибавление. Оба правила дают одни и те же веса.', 'The check is already hidden in the subtraction: minus a negative number is an addition. Both rules give the same weights.', 'Tekshiruv ayirishning ichida yashiringan: manfiy sonni ayirish — qo‘shish demak. Ikkala qoida bir xil vaznlarni beradi.'])];
      const rel = dL < -1e-12 ? 0 : dL > 1e-12 ? 1 : 2;
      out.push(pick(lang, [
        [`Обещание: $\\Delta L\\approx-\\eta\\sum g^2=${n(-eta * g2)}$, квадрат не бывает отрицательным, поэтому малый шаг всегда ведёт вниз. На деле $\\Delta L=${n(dL)}$.`, `Обещание $-\\eta\\sum g^2=${n(-eta * g2)}$ не сбылось: шаг слишком велик и перелетел дно, $\\Delta L=${n(dL)}$.`, 'Потери не изменились.'][rel],
        [`The promise: $\\Delta L\\approx-\\eta\\sum g^2=${n(-eta * g2)}$; a square is never negative, so a small step always leads down. In fact $\\Delta L=${n(dL)}$.`, `The promise $-\\eta\\sum g^2=${n(-eta * g2)}$ did not come true: the step is too large and flew over the bottom, $\\Delta L=${n(dL)}$.`, 'The loss has not changed.'][rel],
        [`Va’da: $\\Delta L\\approx-\\eta\\sum g^2=${n(-eta * g2)}$; kvadrat manfiy bo‘lmaydi, shuning uchun kichik qadam doim pastga olib boradi. Aslida $\\Delta L=${n(dL)}$.`, `$-\\eta\\sum g^2=${n(-eta * g2)}$ va’dasi bajarilmadi: qadam juda katta va tubdan oshib ketdi, $\\Delta L=${n(dL)}$.`, 'Yo‘qotish o‘zgarmadi.'][rel],
      ]));
      return out;
    },
    h(id, w, h, lang) {
      const fn = FN[id];
      const n = (v, d) => tex(v, lang, d);
      const q = quot(fn.f, w, h);
      const g = fn.d(w);
      const dL = fn.f(w + h) - fn.f(w);
      const out = [`$\\dfrac{L(w+h)-L(w)}{h}=\\dfrac{${n(dL, 6)}}{${n(h)}}=${n(q)}$`];
      if (g == null) out.push(pick(lang, ['Слева и справа получаются разные числа, и уменьшение $h$ не помогает. Это излом: производной здесь нет. Так же ведёт себя ReLU в нуле.', 'Different numbers come out on the left and on the right, and a smaller $h$ does not help. This is a kink: there is no derivative here. ReLU behaves the same way at zero.', 'Chap va o‘ngda turli sonlar chiqadi, $h$ ni kichraytirish yordam bermaydi. Bu sinish: bu yerda hosila yo‘q. ReLU ham nolda shunday.']));
      else {
        const c = dL < 0 ? 0 : dL > 0 ? 1 : 2;
        const back = n(quot(fn.f, w, -h));
        out.push(pick(lang, [`Потери ${['уменьшились', 'выросли', 'не изменились'][c]}, но важен не сам прирост, а его отношение к $h$. Проба с другой стороны даст отношение $${back}$. Чем меньше $|h|$, тем ближе оба к производной $${n(g)}$.`, `The loss ${['decreased', 'increased', 'did not change'][c]}, but what matters is not the change itself but its ratio to $h$. A probe from the other side gives the ratio $${back}$. The smaller $|h|$ is, the closer both are to the derivative $${n(g)}$.`, `Yo‘qotish ${['kamaydi', 'oshdi', 'o‘zgarmadi'][c]}, lekin muhimi o‘zgarishning o‘zi emas, uning $h$ ga nisbati. Boshqa tomondan sinov $${back}$ nisbatni beradi. $|h|$ qancha kichik bo‘lsa, ikkalasi ham $${n(g)}$ hosilaga shuncha yaqin.`]));
        out.push(pick(lang, ['После пробы вес возвращается на место. Это ещё не обучение.', 'After the probe the weight is put back. This is not training yet.', 'Sinovdan keyin vazn joyiga qaytadi. Bu hali o‘qitish emas.']));
      }
      return out;
    },
    zeros(c, path, lang) {
      const n = (v, d) => tex(v, lang, d);
      const q = path[path.length - 1];
      return [pick(lang, [`Сейчас $w=${n(q.w)}$, $g=${n(q.g)}$, $L=${n(q.L)}$. Наклон идёт к нулю, а потери — к ${c === 0 ? 'нулю только потому, что дно кривой здесь на нуле' : `$${n(c)}$: ниже эта кривая не бывает`}.`, `Now $w=${n(q.w)}$, $g=${n(q.g)}$, $L=${n(q.L)}$. The slope goes to zero, and the loss goes to ${c === 0 ? 'zero only because the bottom of the curve is at zero here' : `$${n(c)}$: this curve is never lower`}.`, `Hozir $w=${n(q.w)}$, $g=${n(q.g)}$, $L=${n(q.L)}$. Qiyalik nolga boradi, yo‘qotish esa ${c === 0 ? 'nolga — faqat bu yerda egri chiziq tubi nolda bo‘lgani uchun' : `$${n(c)}$ ga: bu egri chiziq undan past bo‘lmaydi`}.`]),
        pick(lang, ['Переключите высоту дна: потери сдвинутся целиком, а веса, градиенты и шаги останутся теми же.', 'Switch the height of the bottom: the whole loss shifts, while the weights, gradients and steps stay the same.', 'Tub balandligini almashtiring: yo‘qotish butunlay suriladi, vaznlar, gradiyentlar va qadamlar esa o‘sha qoladi.'])];
    },
    step(w, eta, lang) {
      const n = (v, d) => tex(v, lang, d);
      const g = 2 * w;
      const x = w - eta * g;
      const [a, b] = [w * w, x * x];
      const head = `$w_{\\text{new}}=${n(w)}+${par(-eta * g, lang)}=${n(x)}$. `;
      if (Math.abs(w) < 1e-9) return [head + pick(lang, ['Вес уже на дне, шаг нулевой.', 'The weight is already at the bottom, the step is zero.', 'Vazn allaqachon tubda, qadam nolga teng.'])];
      const k = eta < 0.5 - 1e-9 ? 0 : eta < 0.5 + 1e-9 ? 1 : eta < 1 - 1e-9 ? 2 : eta < 1 + 1e-9 ? 3 : 4;
      return [head + pick(lang, [
        ['Шаг не дошёл до дна, потери упали.', 'Шаг попал точно на дно. Так везёт только на такой ровной параболе.', 'Шаг перелетел дно, но приземлился ниже, чем был: потери всё же упали.', 'Точка перескочила на такую же высоту с другой стороны и будет прыгать туда и обратно.', 'Сторона была верной, а шаг слишком длинным: точка улетела выше прежнего. С каждым шагом будет только хуже.'][k],
        ['The step did not reach the bottom, the loss fell.', 'The step landed exactly at the bottom. Such luck happens only on so regular a parabola.', 'The step flew over the bottom but landed lower than before: the loss still fell.', 'The point jumped to the same height on the other side and will keep jumping back and forth.', 'The side was right but the step was too long: the point flew higher than before. Every next step will make it worse.'][k],
        ['Qadam tubgacha yetmadi, yo‘qotish tushdi.', 'Qadam aynan tubga tushdi. Bunday omad faqat shunday tekis parabolada bo‘ladi.', 'Qadam tubdan oshib o‘tdi, lekin avvalgidan pastroqqa tushdi: yo‘qotish baribir kamaydi.', 'Nuqta boshqa tomondagi xuddi shu balandlikka sakradi va u yoqdan bu yoqqa sakrayveradi.', 'Tomon to‘g‘ri edi, qadam esa juda uzun: nuqta avvalgidan balandroqqa uchib ketdi. Har keyingi qadam faqat yomonlashtiradi.'][k],
      ]), `$L:\\ ${n(a)}\\to ${n(b)}$`];
    },
    weak(z, y, lang) {
      const V = versus(z, y);
      const n = (v, d) => tex(v, lang, d);
      const right = (V.a > 0.5) === (y === 1);
      const r = n(V.ratio, 1);
      return pick(lang, [`Знак у обоих сигналов один: цель верная. Но MSE умножает свой на $\\sigma'(z)=${n(V.s, 6)}$, и сигнал BCE сильнее в $${r}$ ${MC.loss.raz(r)}. ` + (right ? 'Ответ уже на верной стороне, поэтому слабый сигнал здесь не беда.' : 'Модель ошибается, а веса с MSE почти не двигаются.'), `Both signals have the same sign: the goal is right. But MSE multiplies its own by $\\sigma'(z)=${n(V.s, 6)}$, and the signal of BCE is $${r}$ times as strong. ` + (right ? 'The answer is already on the right side, so a weak signal is no trouble here.' : 'The model is wrong, yet with MSE the weights barely move.'), `Ikkala signalning ishorasi bir xil: maqsad to‘g‘ri. Lekin MSE o‘zinikini $\\sigma'(z)=${n(V.s, 6)}$ ga ko‘paytiradi va BCE signali $${r}$ barobar kuchliroq. ` + (right ? 'Javob allaqachon to‘g‘ri tomonda, shuning uchun kuchsiz signal bu yerda muammo emas.' : 'Model xato qilyapti, MSE bilan esa vaznlar deyarli siljimaydi.')]);
    },
    rare(k, om, lang) {
      const Q = rare(100, k, om);
      const n = (v, d) => tex(v, lang, d);
      const pc = (v) => tex(100 * v, lang, 1) + (lang === 'en' ? '\\%' : '\\ \\%');
      const k3 = Q.says ? 0 : Math.abs(Q.p - 0.5) < 1e-9 ? 1 : 2;
      const [o, p, no] = [n(om), n(Q.p, 3), pc(1 - k / 100)];
      return pick(lang, [`Модель, которая всем отвечает «нет», права в $${no}$ случаев и не находит ни одного редкого примера. ` + [`С весом $\\omega=${o}$ лучший постоянный ответ уже $p=${p}>0{,}5$: редкий класс теперь перевешивает.`, `При $\\omega=${o}$ лучший постоянный ответ — ровно $p=0{,}5$: оба класса весят в потерях одинаково.`, `Для BCE лучший постоянный ответ — $p=${p}$, и потери этим довольны. Градиент не ошибся: ему поставили не ту цель. Увеличьте $\\omega$.`][k3],
        `A model that answers “no” to everyone is right in $${no}$ of cases and finds no rare example at all. ` + [`With the weight $\\omega=${o}$ the best constant answer is already $p=${p}>0.5$: the rare class now outweighs.`, `With $\\omega=${o}$ the best constant answer is exactly $p=0.5$: both classes weigh the same in the loss.`, `For BCE the best constant answer is $p=${p}$, and the loss is happy with it. The gradient made no mistake: it was given the wrong goal. Increase $\\omega$.`][k3],
        `Hammaga «yo‘q» deydigan model $${no}$ hollarda haq va bitta ham kam uchraydigan misolni topmaydi. ` + [`$\\omega=${o}$ vazn bilan eng yaxshi o‘zgarmas javob allaqachon $p=${p}>0{,}5$: kam sinf endi ustun keladi.`, `$\\omega=${o}$ da eng yaxshi o‘zgarmas javob aynan $p=0{,}5$: ikkala sinf yo‘qotishda bir xil vaznga ega.`, `BCE uchun eng yaxshi o‘zgarmas javob — $p=${p}$ va yo‘qotish bundan mamnun. Gradiyent xato qilmadi: unga noto‘g‘ri maqsad qo‘yildi. $\\omega$ ni oshiring.`][k3]]);
    },
    chain(C, lang) {
      const n = (v, d) => tex(v, lang, d);
      const p = (v, d) => par(v, lang, d);
      const pr = C.g * C.dw;
      const out = [`$\\dfrac{\\partial L}{\\partial w}=\\dfrac{\\partial L}{\\partial a}\\cdot\\dfrac{\\partial a}{\\partial z}\\cdot\\dfrac{\\partial z}{\\partial w}=${n(C.d.La)}\\cdot${p(C.d.az)}\\cdot${p(C.d.zw)}=${n(C.g, 5)}$`];
      out.push(pick(lang, [`Производная — скорость, а не приращение. Прогноз: $\\Delta L\\approx g\\,\\Delta w=${n(C.g, 5)}\\cdot${p(C.dw)}=${n(pr, 6)}$, на деле $${n(C.dL, 6)}$. ` + (Math.abs(C.dL - pr) <= 0.05 * Math.abs(C.dL) + 1e-9 ? 'Для такого сдвига прогноз почти точен.' : 'Сдвиг велик для прогноза по прямой: кривая успела изогнуться.'), `The derivative is a rate, not a change. Forecast: $\\Delta L\\approx g\\,\\Delta w=${n(C.g, 5)}\\cdot${p(C.dw)}=${n(pr, 6)}$, in fact $${n(C.dL, 6)}$. ` + (Math.abs(C.dL - pr) <= 0.05 * Math.abs(C.dL) + 1e-9 ? 'For such a shift the forecast is almost exact.' : 'The shift is large for a straight-line forecast: the curve has bent.'), `Hosila — tezlik, o‘zgarish emas. Bashorat: $\\Delta L\\approx g\\,\\Delta w=${n(C.g, 5)}\\cdot${p(C.dw)}=${n(pr, 6)}$, aslida $${n(C.dL, 6)}$. ` + (Math.abs(C.dL - pr) <= 0.05 * Math.abs(C.dL) + 1e-9 ? 'Bunday siljish uchun bashorat deyarli aniq.' : 'Siljish to‘g‘ri chiziqli bashorat uchun katta: egri chiziq egilib ulgurdi.')]));
      out.push(pick(lang, ['Число $x$ — данные, их не обучают, поэтому шаг делают только $w$ и $b$. Производные по $a$ и $z$ нужны лишь по дороге.', 'The number $x$ is data and is not trained, so only $w$ and $b$ make a step. The derivatives with respect to $a$ and $z$ are needed only on the way.', '$x$ soni — ma’lumot, u o‘qitilmaydi, shuning uchun faqat $w$ va $b$ qadam qiladi. $a$ va $z$ bo‘yicha hosilalar faqat yo‘l-yo‘lakay kerak.']));
      if (Math.abs(C.x) < 1e-9) out.push(pick(lang, ['При $x=0$ вес не влияет на ответ, и его градиент равен нулю.', 'With $x=0$ the weight does not affect the answer, and its gradient is zero.', '$x=0$ da vazn javobga ta’sir qilmaydi va uning gradiyenti nolga teng.']));
      return out;
    },
    many(w1, w2, eta, lang) {
      const g = TILT.g(w1, w2);
      const n = (v, d) => tex(v, lang, d);
      const [a, b] = [w1 - eta * g[0], w2 - eta * g[1]];
      const s = (i) => pick(lang, [['потери растут влево', 'наклона нет', 'потери растут вправо'], ['the loss grows to the left', 'there is no slope', 'the loss grows to the right'], ['yo‘qotish chapga o‘sadi', 'qiyalik yo‘q', 'yo‘qotish o‘ngga o‘sadi']])[side(g[i]) + 1];
      return [pick(lang, [`По $w_1$ ${s(0)}, по $w_2$ ${s(1)}. Каждый вес смотрит только на своё число в градиенте $(${n(g[0], 3)};\\ ${n(g[1], 3)})$.`, `Along $w_1$ ${s(0)}, along $w_2$ ${s(1)}. Each weight looks only at its own number in the gradient $(${n(g[0], 3)},\\ ${n(g[1], 3)})$.`, `$w_1$ bo‘yicha ${s(0)}, $w_2$ bo‘yicha ${s(1)}. Har bir vazn gradiyentdagi $(${n(g[0], 3)};\\ ${n(g[1], 3)})$ faqat o‘z soniga qaraydi.`]),
        pick(lang, [`Все веса шагают сразу, $L$: $${n(TILT.f(w1, w2), 3)}\\to ${n(TILT.f(a, b), 3)}$. В настоящей сети таких осей миллионы, но правило у каждой то же.`, `All the weights step at once, $L$: $${n(TILT.f(w1, w2), 3)}\\to ${n(TILT.f(a, b), 3)}$. A real network has millions of such axes, but the rule for each is the same.`, `Barcha vaznlar birdan qadam tashlaydi, $L$: $${n(TILT.f(w1, w2), 3)}\\to ${n(TILT.f(a, b), 3)}$. Haqiqiy tarmoqda bunday o‘qlar millionlab, lekin har birida qoida o‘sha.`])];
    },
  };
  /** Вопрос тренировки: кривая и точка, где сторона роста видна глазом. */
  function question(r) {
    const ids = Object.keys(FN);
    for (let k = 0; k < 60; k++) {
      const id = ids[Math.floor(r() * ids.length)];
      const [a, b] = FN[id].xr;
      const w = Math.round((a + (0.12 + 0.76 * r()) * (b - a)) * 10) / 10;
      const g = FN[id].d(w);
      if (g != null && Math.abs(g) > 0.15) return { id, w, s: side(g), g };
    }
    return { id: 'sq', w: 2, s: 1, g: 4 };
  }

  /* ------------------------------------ интерфейс ------------------------------------ */
  function mount(host, lang) {
    const U = K.ui(lang, 'loss-growth', { tab: 'sign', fn: 'sq', w: -3, dl: 0.1, a: 0.5, b: 0.5, eta: 0.1, hf: 'sq', hw: 3, h: 0.001, hs: 1, c: 1, n: 0, sw: 3, se: 0.1, z: -5, y: 1, k: 5, om: 1, x: 2, cw: 0.5, cb: 0, cy: 1, dw: 0.01, m1: -2, m2: 1.6, me: 0.4 });
    const { H, pref: P, save, rich, btn, seg, slide, table, stage, t } = U;
    const n = U.txt;
    const tx = (v, d) => '$' + U.tex(v, d) + '$';
    const lines = (box, a) => box.replaceChildren(...a.map((s) => H('p', null, rich(s))));
    const word = (s) => t(s > 0 ? T.right : s < 0 ? T.left : T.none);
    const pic = (o) => MC.lossCurve.pic(Object.assign({ lang, alt: t(T.alt), nf: (v) => n(v, 3), upText: t(T.up), dnText: t(T.dn), flat: t(T.flat), xl: 'w', yl: 'L' }, o));
    const clampTo = (x, [a, b], st = 0.05) => Math.max(a, Math.min(b, Math.round(x / st) * st));
    const layout = (ctl, fig, side2) => H('div', { class: 'ls-g' }, H('div', { class: 'ls-g-fig' }, fig), H('div', { class: 'ls-g-side' }, ctl, side2));
    let clean = null;

    const S = {
      sign(body) {
        const out = H('div', { class: 'ls-say', 'aria-live': 'polite' });
        const tab = H('div');
        const fn = () => FN[P.fn];
        const st = stage((W, grab) => {
          const Q = probe(fn(), P.w, P.dl);
          return pic({ W, fs: [{ f: fn().f }], xr: fn().xr, x0: P.w, g: Q.g, x1: Q.s ? Q.x1 : null, near: Math.max(P.dl, 0.5), onx: grab });
        }, (x) => { P.w = clampTo(x, fn().xr); sl.set(P.w); draw(); });
        const mk = () => slide(t(T.w), fn().xr[0], fn().xr[1], 0.05, P.w, (v) => { P.w = v; draw(); });
        let sl = mk();
        const slot = H('div', null, sl.el);
        const pts = H('div', { class: 'ls-pts' });
        const setPts = () => pts.replaceChildren(...fn().pts.map((v) => btn(`$w=${tex(v, lang)}$`, () => { P.w = v; sl.set(v); draw(); })));
        function draw() {
          save();
          const Q = probe(fn(), P.w, P.dl);
          const row = (nm, w, L) => { const d = L - Q.L; return { cells: [nm, tx(w), tx(L), d === 0 ? '' : (d > 0 ? '▲ +' : '▼ ') + n(d)], cls: d > 0 ? 'up' : d < 0 ? 'dn' : 'cur' }; };
          tab.replaceChildren(table([t(T.where), '$w$', t(T.loss) + ' $L$', t(T.change)], [row('← ' + t(T.less), P.w - P.dl, Q.Lm), row(t(T.now), P.w, Q.L), row(t(T.more) + ' →', P.w + P.dl, Q.Lp)]));
          lines(out, say.sign(P.fn, P.w, P.dl, lang));
          st.paint();
        }
        const cur = seg(t(T.curve), Object.keys(FN).map((k) => [k, t(NM[k])]), () => P.fn, (v) => { P.fn = v; P.w = fn().pts[0]; sl = mk(); slot.replaceChildren(sl.el); setPts(); draw(); });
        setPts();
        body.append(cur.el, layout(H('div', { class: 'ls-ctl' }, slot, pts, slide(t(T.dl), 0.01, 1, 0.01, P.dl, (v) => { P.dl = v; draw(); }).el), st.el, H('div', null, tab, out)));
        draw();
      },
      both(body) {
        const out = H('div', { class: 'ls-say', 'aria-live': 'polite' });
        const tab = H('div');
        const f = [(v) => (v - 1.5) ** 2, (v) => v * v];
        const key = ['a', 'b'];
        const sl = [];
        const st = [0, 1].map((i) => stage((W, grab) => { const g = i ? 2 * P.b : 2 * (P.a - 1.5); return pic({ W, H: Math.min(260, W * 0.6), fs: [{ f: f[i] }], xr: [-1.5, 3], yr: [-0.4, 6], x0: P[key[i]], g, x1: P[key[i]] - P.eta * g, onx: grab, xl: i ? 'w₂' : 'w₁', upText: t(T.up), dnText: t(T.dn) }); }, (x) => { P[key[i]] = clampTo(x, [-1.5, 3]); sl[i].set(P[key[i]]); draw(); }));
        function draw() {
          save();
          const g = TWO.g(P.a, P.b);
          tab.replaceChildren(table([t(T.weight), t(T.grad) + ' $g$', t(T.sideT), t(T.shift), t(T.ruleIf), t(T.ruleNo)], [0, 1].map((i) => { const w = P[key[i]]; return [`$w_${i + 1}=${U.tex(w)}$`, tx(g[i]), word(side(g[i])), tx(-P.eta * g[i]), tx(withIf(w, g[i], P.eta)), `$${U.tex(w)}+${U.par(-P.eta * g[i])}=${U.tex(noIf(w, g[i], P.eta))}$`]; })));
          lines(out, say.both(P.a, P.b, P.eta, lang));
          st.forEach((q) => q.paint());
        }
        sl.push(slide(t(T.w1), -1.5, 3, 0.05, P.a, (v) => { P.a = v; draw(); }), slide(t(T.w2), -1.5, 3, 0.05, P.b, (v) => { P.b = v; draw(); }));
        body.append(H('div', { class: 'ls-two' }, st.map((q) => q.el)), H('div', { class: 'ls-ctl row' }, sl.map((q) => q.el), slide(t(T.eta), 0.01, 1.2, 0.01, P.eta, (v) => { P.eta = v; draw(); }).el), tab, out);
        draw();
      },
      h(body) {
        const out = H('div', { class: 'ls-say', 'aria-live': 'polite' });
        const tab = H('div');
        const fn = () => FN[P.hf];
        const st = stage((W, grab) => {
          const h = P.h * P.hs;
          const q = quot(fn().f, P.hw, h);
          const y0 = fn().f(P.hw);
          return pic({ W, fs: [{ f: fn().f }, { f: (x) => y0 + q * (x - P.hw), cls: 'c-a' }], yr: MC.lossCurve.range([{ f: fn().f }], fn().xr, [y0, fn().f(P.hw + h)]), xr: fn().xr, x0: P.hw, side: false, marks: [{ x: P.hw + h, y: fn().f(P.hw + h), label: P.h >= 0.1 ? 'w + h' : '' }], onx: grab });
        }, (x) => { P.hw = clampTo(x, fn().xr); sl.set(P.hw); draw(); });
        let sl = slide(t(T.w), -4, 4, 0.05, P.hw, (v) => { P.hw = v; draw(); });
        function draw() {
          save();
          tab.replaceChildren(table(['$|h|$', t(T.quotL), t(T.quotR)], [1, 0.1, 0.01, 0.001].map((h) => ({ cells: [tx(h), tx(quot(fn().f, P.hw, -h)), tx(quot(fn().f, P.hw, h))], cls: h === P.h ? 'cur' : null }))));
          lines(out, say.h(P.hf, P.hw, P.h * P.hs, lang));
          st.paint();
        }
        body.append(seg(t(T.curve), [['sq', NM.sq], ['abs', NM.abs]], () => P.hf, (v) => { P.hf = v; P.hw = v === 'abs' ? 0 : 3; sl.set(P.hw); draw(); }).el,
          layout(H('div', { class: 'ls-ctl' }, sl.el, seg(t(T.hsign), [[-1, t(T.neg)], [1, t(T.pos)]], () => P.hs, (v) => { P.hs = v; draw(); }).el, seg(t(T.hsize), [1, 0.1, 0.01, 0.001].map((v) => [v, n(v)]), () => P.h, (v) => { P.h = v; draw(); }).el), st.el, H('div', null, tab, out)));
        draw();
      },
      zeros(body) {
        const out = H('div', { class: 'ls-say', 'aria-live': 'polite' });
        const tab = H('div');
        const fn = () => ({ f: (w) => (w - 2) ** 2 + P.c, d: (w) => 2 * (w - 2) });
        const st = stage((W) => { const path = descend(fn(), 4, 0.25, P.n); const q = path[P.n]; return pic({ W, fs: [{ f: fn().f }], xr: [-0.5, 4.5], yr: [-1.6, 6], x0: q.w, g: q.g, x1: q.w - 0.25 * q.g, marks: path.slice(0, -1).map((z) => ({ x: z.w, y: z.L, r: 3.5 })) }); });
        const go = btn(t(T.stepB), () => { P.n = Math.min(8, P.n + 1); draw(); }, 'play');
        function draw() {
          save();
          const path = descend(fn(), 4, 0.25, P.n);
          go.disabled = P.n >= 8;
          tab.replaceChildren(table([t(T.no), '$w$', '$g$', '$L$'], path.map((q, i) => ({ cells: [String(i), tx(q.w), tx(q.g), tx(q.L)], cls: i === P.n ? 'cur' : null }))));
          lines(out, say.zeros(P.c, path, lang));
          st.paint();
        }
        body.append(H('div', { class: 'ls-zero' }, T.zero.map((z) => H('div', null, H('b', null, rich(z[0])), H('p', null, rich(z[1 + K.ix(lang)]))))),
          layout(H('div', { class: 'ls-ctl' }, seg(t(T.floor), [[1, '1'], [0, '0'], [-1, '−1']], () => P.c, (v) => { P.c = v; draw(); }).el, H('div', { class: 'ls-pts' }, go, btn(t(T.again), () => { P.n = 0; draw(); }, 'reset'))), st.el, H('div', null, tab, out)));
        draw();
      },
      step(body) {
        const out = H('div', { class: 'ls-say', 'aria-live': 'polite' });
        const tab = H('div');
        const st = stage((W, grab) => pic({ W, fs: [{ f: FN.sq.f }], xr: [-6.6, 6.6], yr: [-1.5, 40], x0: P.sw, g: 2 * P.sw, x1: P.sw - P.se * 2 * P.sw, onx: grab }), (x) => { P.sw = clampTo(x, [-4, 4]); sw.set(P.sw); draw(); });
        const sw = slide(t(T.w), -4, 4, 0.05, P.sw, (v) => { P.sw = v; draw(); });
        const se = slide(t(T.eta), 0.01, 1.6, 0.01, P.se, (v) => { P.se = v; draw(); });
        function draw() {
          save();
          const g = 2 * P.sw;
          const x = P.sw - P.se * g;
          tab.replaceChildren(table([t(T.was) + ' $L$', t(T.became) + ' $L$', t(T.fc), t(T.fact)], [[tx(P.sw ** 2), tx(x * x), tx(-P.se * g * g), tx(x * x - P.sw ** 2)]]));
          lines(out, say.step(P.sw, P.se, lang));
          st.paint();
        }
        body.append(layout(H('div', { class: 'ls-ctl' }, sw.el, se.el, H('div', { class: 'ls-pts' }, [0.1, 0.5, 0.9, 1, 1.5].map((v) => btn(`$\\eta=${tex(v, lang)}$`, () => { P.se = v; se.set(v); draw(); })))), st.el, H('div', null, tab, out)));
        draw();
      },
      goal(body) {
        const o1 = H('div', { class: 'ls-say', 'aria-live': 'polite' });
        const o2 = H('div', { class: 'ls-say', 'aria-live': 'polite' });
        const tab = H('div');
        const bar = H('div');
        const F = { mse: (z) => versus(z, P.y).L.mse, bce: (z) => versus(z, P.y).L.bce };
        const st = stage((W, grab) => { const V = versus(P.z, P.y); return pic({ W, fs: [{ f: F.bce }, { f: F.mse, cls: 'c-a' }], xr: [-7, 7], yr: [-0.3, 7.4], x0: P.z, g: V.gz.bce, marks: [{ x: P.z, y: V.L.mse, label: 'MSE' }], xl: 'z', onx: grab }); }, (x) => { P.z = clampTo(x, [-7, 7]); sz.set(P.z); d1(); });
        const sz = slide(t(T.z), -7, 7, 0.05, P.z, (v) => { P.z = v; d1(); });
        function d1() {
          save();
          const V = versus(P.z, P.y);
          tab.replaceChildren(table(['', t(T.loss) + ' $L$', t(T.sigA), t(T.sigZ)], [['MSE', tx(V.L.mse), tx(V.ga.mse), tx(V.gz.mse)], ['BCE', tx(V.L.bce), tx(V.ga.bce, 3), tx(V.gz.bce)]]));
          lines(o1, [say.weak(P.z, P.y, lang)]);
          st.paint();
        }
        function d2() {
          save();
          bar.replaceChildren(H('div', { class: 'ls-hund', role: 'img', 'aria-label': P.k + ' / 100' }, Array.from({ length: 100 }, (_, i) => H('i', { class: i < P.k ? 'on' : null }))));
          lines(o2, [say.rare(P.k, P.om, lang)]);
        }
        body.append(H('h3', null, t(T.weak)), layout(H('div', { class: 'ls-ctl' }, seg(t(T.y), [[1, '1'], [0, '0']], () => P.y, (v) => { P.y = v; d1(); }).el, sz.el), st.el, H('div', null, tab, o1)),
          H('h3', null, t(T.wrong)), layout(H('div', { class: 'ls-ctl' }, slide(t(T.pos100), 1, 50, 1, P.k, (v) => { P.k = v; d2(); }).el, slide(t(T.om), 1, 30, 1, P.om, (v) => { P.om = v; d2(); }).el), bar, o2));
        d1();
        d2();
      },
      chain(body) {
        const out = H('div', { class: 'ls-say', 'aria-live': 'polite' });
        const row = H('div', { class: 'ls-chain' });
        const box = (nm, v, dv) => H('div', { class: 'ls-ch' }, H('b', null, rich('$' + nm + '$')), H('span', null, rich('$' + U.tex(v) + '$')), H('small', null, rich('$\\Delta=' + U.tex(dv, 5) + '$')));
        const link = (nm, v) => H('div', { class: 'ls-ln' }, H('small', null, rich('$' + nm + '$')), H('i', null, '→'), H('span', null, rich('$\\times\\,{' + U.par(v) + '}$')));
        function draw() {
          save();
          const C = chain(P.x, P.cw, P.cb, P.cy, P.dw);
          row.replaceChildren(box('w', C.w, C.dw), link(R`\partial z/\partial w`, C.d.zw), box('z', C.z, C.dz), link(R`\partial a/\partial z`, C.d.az), box('a', C.a, C.da), link(R`\partial L/\partial a`, C.d.La), box('L', C.L, C.dL));
          lines(out, say.chain(C, lang));
        }
        const s = (lb, k, a, b, st) => slide(lb, a, b, st, P[k], (v) => { P[k] = v; draw(); }).el;
        body.append(row, H('div', { class: 'ls-ctl row' }, s(t(T.w), 'cw', -4, 4, 0.05), s(t(T.x), 'x', -3, 3, 0.1), s('$b$', 'cb', -3, 3, 0.1), s(t(T.dw), 'dw', -1, 1, 0.01), seg(t(T.y), [[1, '1'], [0, '0']], () => P.cy, (v) => { P.cy = v; draw(); }).el), out);
        draw();
      },
      many(body) {
        const out = H('div', { class: 'ls-say', 'aria-live': 'polite' });
        const tab = H('div');
        const box = H('div', { class: 'ls-stage' });
        let v = null;
        const D = [-3, 3];
        function build() {
          box.replaceChildren();
          const W = Math.min(680, box.clientWidth || 560);
          v = new MC.Plot3D(box, { width: W, height: Math.round(W * (W < 460 ? 0.95 : 0.72)), x: D, y: D, z: [0, 11], label: t(T.surf), labels: { x: 'w₁', y: 'w₂', z: 'L' }, onview: () => paint() });
          v.setSurface(TILT.f, { n: W < 460 ? 20 : 28 });
          v.iso = MC.Plot3D.isolines(TILT.f, D, D, [0.6, 1.2, 2, 3, 4.5, 6.5], 40);
        }
        function paint() {
          if (!v) return;
          const [a, b] = [P.m1, P.m2];
          const g = TILT.g(a, b);
          const x = [a - P.me * g[0], b - P.me * g[1]];
          const z = TILT.f(a, b);
          v.begin();
          v.iso.forEach((q) => v.floorPath(q.segs, 'p3-contour'));
          const cl = (q) => Math.max(D[0], Math.min(D[1], q));
          const len = Math.hypot(...g);
          if (len > 1e-6) {
            const k = 1.3 / Math.max(...g.map(Math.abs));
            if (Math.abs(g[0]) > 1e-6) v.floorArrow(a, b, cl(a + g[0] * k), b, 'warm ls-thin');
            if (Math.abs(g[1]) > 1e-6) v.floorArrow(a, b, a, cl(b + g[1] * k), 'warm ls-thin');
            v.floorArrow(a, b, cl(a + g[0] * k), cl(b + g[1] * k), 'warm');
            v.floorArrow(a, b, x[0], x[1], 'accent');
            const up = [cl(a + g[0] * k * 0.6), cl(b + g[1] * k * 0.6)];
            const on = (q, r) => v.arrow3([a, b, z], [q, r, Math.min(11, TILT.f(q, r))], 'warm ls-thin');
            if (Math.abs(g[0]) > 1e-6) on(up[0], b);
            if (Math.abs(g[1]) > 1e-6) on(a, up[1]);
            v.arrow3([a, b, z], [up[0], up[1], Math.min(11, TILT.f(...up))], 'warm');
            v.arrow3([a, b, z], [x[0], x[1], TILT.f(...x)], 'accent');
            const pts = Array.from({ length: 17 }, (_, i) => { const s = i / 16; const p = [a + (x[0] - a) * s, b + (x[1] - b) * s]; return [p[0], p[1], TILT.f(...p)]; });
            v.line3(pts, 'curve accent', { bias: 0.2 });
          }
          v.line3([[a, b, 0], [a, b, z]], 'curve faint dash');
          v.floorDot(a, b, 'warm', 3.5);
          v.dot3(x[0], x[1], TILT.f(...x), 'accent', 5, { bias: 0.4 });
          v.dot3(a, b, z, 'warm', 6, { bias: 0.4 });
          v.render();
        }
        function draw() {
          save();
          const g = TILT.g(P.m1, P.m2);
          tab.replaceChildren(table([t(T.weight), '$g$', t(T.sideT), t(T.shift)], [P.m1, P.m2].map((w, i) => [`$w_${i + 1}=${U.tex(w)}$`, tx(g[i]), word(side(g[i])), tx(-P.me * g[i])])));
          lines(out, say.many(P.m1, P.m2, P.me, lang));
          paint();
        }
        const s1 = slide(t(T.w1), -2.8, 2.8, 0.1, P.m1, (q) => { P.m1 = q; draw(); });
        const s2 = slide(t(T.w2), -2.8, 2.8, 0.1, P.m2, (q) => { P.m2 = q; draw(); });
        const mv = btn(t(T.stepB), () => { const g = TILT.g(P.m1, P.m2); P.m1 -= P.me * g[0]; P.m2 -= P.me * g[1]; s1.set(P.m1); s2.set(P.m2); draw(); }, 'play');
        body.append(layout(H('div', { class: 'ls-ctl' }, s1.el, s2.el, slide(t(T.eta), 0.05, 1, 0.05, P.me, (q) => { P.me = q; draw(); }).el, H('div', { class: 'ls-pts' }, mv, btn(t(T.again), () => { P.m1 = -2; P.m2 = 1.6; s1.set(-2); s2.set(1.6); draw(); }, 'reset'))), H('div', null, box, H('p', { class: 'tr-note-small' }, t(T.leg))), H('div', null, tab, out)));
        build();
        draw();
        if (root.ResizeObserver) { let w = box.clientWidth; const ro = new root.ResizeObserver(() => { if (box.clientWidth && Math.abs(box.clientWidth - w) > 2) { w = box.clientWidth; build(); paint(); } }); ro.observe(box); clean = () => ro.disconnect(); }
      },
      guess(body) {
        const r = rng((Date.now() / 1000) | 0);
        const out = H('div', { class: 'ls-say', 'aria-live': 'polite' });
        const sc = { ok: 0, all: 0 };
        let Q = question(r);
        let got = {};
        const st = stage((W) => { const fn = FN[Q.id]; const done = got.up && got.dn; return pic({ W, fs: [{ f: fn.f }], xr: fn.xr, x0: Q.w, g: done ? Q.g : null, x1: done ? Q.w - 0.15 * Q.g : null, side: !!done }); });
        const ask = (k, lb, right) => {
          const b = [-1, 1].map((s) => { const e = btn((s < 0 ? '← ' : '') + word(s) + (s > 0 ? ' →' : ''), () => { if (got[k]) return; got[k] = s; sc.all++; if (s === right()) sc.ok++; draw(); }); e.dataset.s = s; return e; });
          return { k, b, right, el: H('div', { class: 'ls-ask' }, H('span', { class: 'ct-lbl' }, lb), H('div', { class: 'ls-pts' }, b)) };
        };
        const A = [ask('up', t(T.gq), () => Q.s), ask('dn', t(T.gs), () => -Q.s)];
        const nx = btn(t(T.next), () => { Q = question(r); got = {}; draw(); }, 'play');
        const cnt = H('p', { class: 'tr-note-small' });
        function draw() {
          A.forEach((q) => q.b.forEach((e) => { const s = +e.dataset.s; e.classList.toggle('good', !!got[q.k] && s === q.right()); e.classList.toggle('miss', got[q.k] === s && s !== q.right()); e.disabled = !!got[q.k]; }));
          cnt.textContent = sc.all ? t(T.score)(sc) : '';
          lines(out, got.up && got.dn ? say.sign(Q.id, Q.w, 0.05, lang) : []);
          st.paint();
        }
        body.append(layout(H('div', { class: 'ls-ctl' }, A.map((q) => q.el), nx, cnt), st.el, out));
        draw();
      },
    };
    const T0 = U.tabs(Object.keys(T.tabs).map((k) => [k, t(T.tabs[k])]), t(T.tabsL), (k, body) => {
      if (clean) { clean(); clean = null; }
      body.append(H('p', { class: 'ls-lead' }, rich(t(T.lead[k]))));
      S[k](body);
    });
    host.replaceChildren(H('div', { class: 'rl ls-grow' }, T0.bar, T0.body));
    T0.go(P.tab);
    return { go: T0.go };
  }
  function autoMount() {
    const host = doc && doc.getElementById('ls-growth');
    if (!host || host.dataset.on) return;
    host.dataset.on = '1';
    mount(host, MC.lang || 'ru');
  }
  if (doc && MC.bus) MC.bus.on('pageready', autoMount);
  MC.lossGrowth = { FN, TWO, TILT, side, quot, probe, descend, withIf, noIf, versus, rare, chain, question, say, T, mount };
})(typeof window !== 'undefined' ? window : globalThis);

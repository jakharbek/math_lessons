/* =====================================================================================
 * Тренажёр «Рекуррентная сеть»: величины LSTM и GRU как граф (MC.gatedQ) — кликабельные формулы (MC.nnSym) и блок «Что по
 * чему» (MC.nnWbw). Сами величины, формулы и производные — в графе движка (gated.js); здесь — ключи, карточки, схема.
 *
 *   Ключ величины — id@n (n — шаг обучения), градиент — g.id@n (у сумм вентилей и выхода это δ); вектор целиком —
 *   V_роль.t@n (V_af.2 — суммы вентиля f, V_f.2 — сам вентиль), параметр целиком — V_par.Uf@n; eta@0, tau@0, gn@n, kc@n.
 *   mark(tex, c), ctxOf(p, n), info(p, key, lang, K), nameTex(p, key), kindOf(key, lang) — адаптер MC.nnSym.ADAPT.
 *   layout(M, ширина) — схема «Что по чему»: столбец — момент времени, снизу вверх — от входа к ответу; память и состояние
 *   переходят в следующий столбец дорогами; общий вес — точка на каждой своей стрелке. Адаптер MC.nnWbw.ADAPT.
 * Проверка — tests/js/gatedtrainer.test.js (каждая производная — сдвигом, каждая карточка — на трёх языках).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const G = MC.gated;
  const { modelOf, CELL, GATE, GEN_RU, tr3, L3, fit, tight, vecOf, parOf, gradVec, odOf } = G;
  const J = (n) => Array.from({ length: n }, (_, k) => k + 1);
  const at = (id, n) => id + '@' + n;
  /** Данные: номера шага обучения у них нет. */
  const isData = (x) => x.kind === 'input';

  /* =================================================================================
   * Ключи и имена
   * ================================================================================= */
  function parse(key) {
    const m = /^(g\.)?([^@]+)(?:@(\d+))?$/.exec(key);
    if (!m) return null;
    const q = m[2].split('.');
    return { g: !!m[1], id: m[2], T: q[0], q, n: +(m[3] || 0), big: q[0].startsWith('V_') };
  }
  const updOf = (p) => {
    const T = MC.rnnTrainer && MC.rnnTrainer._pure;
    return Math.max(1, T && T.updatesOf ? T.updatesOf(p) : p[p.kind].steps || 0);
  };
  /** Роль вектора по приставке ключа: af → a.f, f → g.f, остальное — сама роль. */
  const roleOf = (M, z) => (M.C.gates.includes(z.slice(1)) && z[0] === 'a' && z.length === 2 ? 'a.' + z[1] : M.C.gates.includes(z) && z !== M.C.cand ? 'g.' + z : z);
  /** Вектор или параметр целиком: {ids — строки, tex(n), g(n), r, t, par}. */
  function bigOf(M, id) {
    const q = id.split('.');
    if (q[0] === 'V_par') return M.net[q[1]] ? { par: q[1], ids: parOf(M, q[1]), tex: (n) => M.N.M(q[1], n), g: (n) => M.N.dL(M.N.M(q[1], 0), n) } : null;
    // у LSTM «c» — и память, и буква кандидата; кандидат как вектор — роль k
    const v = vecOf(M, roleOf(M, q[0].slice(2)), +q[1]);
    return v ? Object.assign({}, v, { ids: v.ids.map((x) => [x]) }) : null;
  }
  const one = (ids) => ids.length === 1 && ids[0].length === 1;
  const vkey = (r, t) => 'V_' + (r[1] === '.' ? (r[0] === 'a' ? 'a' + r[2] : r[2]) : r) + '.' + t;
  /** Все векторы и параметры графа. */
  function bigs(M) {
    const d = M.dm;
    const out = [];
    const put = (r, t) => vecOf(M, r, t) && out.push(vkey(r, t));
    for (let t = 0; t <= d.T; t++) ['x', 'h', 'c', 'm', 'k', 's', 'yh', 'y'].filter((r) => !(r === 's' && M.lin)).forEach((r) => put(r, t));
    J(d.T).forEach((t) => M.C.gates.forEach((g) => {
      put('a.' + g, t);
      if (g !== M.C.cand) put('g.' + g, t);
    }));
    return out.concat(Object.keys(M.net).map((k) => 'V_par.' + k));
  }
  function nameTex(p, key) {
    const k = parse(key);
    const M = modelOf(p, k.n);
    if (k.T === 'eta') return '\\eta';
    if (k.T === 'tau') return '\\tau';
    if (k.T === 'gn' || k.T === 'kc') return M.N[k.T](k.n)[1];
    if (k.big) {
      const b = bigOf(M, k.id);
      if (one(b.ids)) return k.g ? M.gName(b.ids[0][0])[1] : M.BY[b.ids[0][0]].tex;
      return k.g ? b.g(k.n) : b.tex(k.n);
    }
    return k.g ? M.gName(k.id)[1] : M.BY[k.id].tex;
  }

  /* =================================================================================
   * Разметка формул
   * ================================================================================= */
  const DICT = new WeakMap();
  /** Словарь «TeX величины → ключ» для шагов обучения 0…U; сначала числа, затем векторы и матрицы. */
  function dict(p) {
    const U = updOf(p);
    const s = p[p.kind];
    const c = DICT.get(s);
    if (c && c.U >= U) return c;
    const map = new Map();
    const put = (tex, key) => {
      if (!map.has(tex)) map.set(tex, key);
    };
    for (let n = 0; n <= U; n++) {
      const M = modelOf(p, n);
      M.nodes.forEach((x) => {
        if (n && isData(x)) return;
        put(x.tex, at(x.id, n));
        if (x.role === 'a' || x.role === 's' || (M.lin && x.role === 'yh')) put(M.gName(x.id)[1], 'g.' + at(x.id, n));
      });
      bigs(M).forEach((id) => {
        const b = bigOf(M, id);
        const data = !b.par && isData(M.BY[b.ids[0][0]]);
        if (n && data) return;
        put(b.tex(n), at(id, n));
        if (!b.par && (b.r[0] === 'a' || b.r === 's' || (M.lin && b.r === 'yh'))) put(b.g(n), 'g.' + at(id, n));
      });
      if (s.clip > 0) ['gn', 'kc'].forEach((q) => put(M.N[q](n)[1], q + '@' + n));
    }
    put('\\eta', 'eta@0');
    if (s.clip > 0) put('\\tau', 'tau@0');
    const list = [...map].sort((a, b) => b[0].length - a[0].length);
    const res = { U, map, first: {} };
    list.forEach((e) => (res.first[e[0][0]] = res.first[e[0][0]] || []).push(e));
    DICT.set(s, res);
    return res;
  }
  function brace(s, i) {
    let q = 0;
    for (let k = i; k < s.length; k++) {
      if (s[k] === '{') q++;
      else if (s[k] === '}' && !--q) return k;
    }
    return -1;
  }
  const isL = (ch) => /[A-Za-z]/.test(ch || '');
  const ctxOf = (p, n) => ({ ad: ADAPT, p, t: n || 0 });
  const wrap = (out, key, s) => {
    const w = '\\htmlData{nn=' + key + '}{' + s + '}';
    return /(\\[A-Za-z]+|[\^_])\s*$/.test(out) ? '{' + w + '}' : w;
  };
  function mark(src, c) {
    const D = dict(c.p);
    const S = String(src || '');
    const M0 = modelOf(c.p, 0);
    let out = '';
    let i = 0;
    while (i < S.length) {
      if (S.startsWith('\\frac{', i)) {
        const e1 = brace(S, i + 5);
        const e2 = e1 > 0 && S[e1 + 1] === '{' ? brace(S, e1 + 1) : -1;
        if (e2 > 0) {
          const g1 = S.slice(i + 6, e1);
          const g2 = S.slice(e1 + 2, e2);
          const lm = /^\\partial L(?:\^\{\((\d+)\)\})?$/.exec(g1.trim());
          const arg = lm && /^\\partial /.test(g2.trim()) ? g2.trim().slice(9).trim() : null;
          const hit = arg && D.map.get(arg);
          if (hit) {
            // знаменатель пишется без номера шага: номер — у L, а если нет и там — у контекста
            const k = parse(hit);
            const own = k.n || (lm[1] != null ? +lm[1] : c.t);
            const b = k.big ? bigOf(M0, k.id) : null;
            const data = isData(M0.BY[b ? b.ids[0][0] : k.id]);
            out += wrap(out, 'g.' + at(k.id, own), '\\frac{\\partial \\htmlData{nn=L@' + own + '}{' + g1.trim().slice(9) + '}}{\\partial \\htmlData{nn=' + at(k.id, data ? 0 : own) + '}{' + arg + '}}');
          } else out += '\\frac{' + mark(g1, c) + '}{' + mark(g2, c) + '}';
          i = e2 + 1;
          continue;
        }
      }
      const grp = /^\\(text|operatorname|mathrm|begin|end|mathsf|htmlData)\{/.exec(S.slice(i, i + 20));
      if (grp) {
        let e = brace(S, i + grp[0].length - 1);
        if (grp[1] === 'htmlData' && S[e + 1] === '{') e = brace(S, e + 1);
        if (e > 0) {
          out += S.slice(i, e + 1);
          i = e + 1;
          continue;
        }
      }
      if (S[i] === '\\' || !isL(S[i - 1])) {
        const hit = (D.first[S[i]] || []).find(([tex]) => {
          if (!S.startsWith(tex, i)) return false;
          const nx = S.slice(i + tex.length);
          return !(isL(tex[tex.length - 1]) && isL(nx[0])) && nx[0] !== '_' && nx[0] !== "'" && !/^\^\{(\(|[a-z]\\,|[a-z]\})/.test(nx);
        });
        if (hit && !/\\(bar|overline|tilde|mathbf|boldsymbol|hat)\{?\s*$/.test(out)) {
          out += wrap(out, hit[1], hit[0]);
          i += hit[0].length;
          continue;
        }
      }
      if (S[i] === '\\') {
        const m = /^\\([A-Za-z]+|.)/.exec(S.slice(i));
        out += m ? m[0] : '\\';
        i += m ? m[0].length : 1;
        continue;
      }
      out += S[i++];
    }
    return out;
  }

  /* =================================================================================
   * Карточка величины
   * ================================================================================= */
  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  /** Что означает значение вентиля сейчас. */
  const pct = (v) => Math.round(v * 100) + '%';
  const TX = tr3({
    x: [['Вход', (x) => 'Элемент последовательности в момент ' + x.t + '. Его видят все вентили и кандидат этого момента.'], ['Input', (x) => 'The element of the sequence at time ' + x.t + '. All gates and the candidate of this moment see it.'], ['Kirish', (x) => 'Ketma-ketlikning ' + x.t + '-vaqtdagi elementi. Uni shu vaqtning barcha ventillari va nomzodi ko‘radi.']],
    h: [['Состояние', (x, m) => (x.t ? (m ? 'Та часть памяти, которую ячейка показывает наружу: ответу и вентилям следующего момента.' : 'Единственная память GRU: смесь прошлого состояния и кандидата. Её видят ответ и следующий момент.') : 'Начальное состояние: то, что ячейка «помнит» до первого элемента.')],
      ['State', (x, m) => (x.t ? (m ? 'The part of the memory the cell shows outside: to the answer and to the gates of the next moment.' : 'The only memory of a GRU: a mix of the past state and the candidate. The answer and the next moment see it.') : 'The initial state: what the cell “remembers” before the first element.')],
      ['Holat', (x, m) => (x.t ? (m ? 'Xotiraning yacheyka tashqariga — javobga va keyingi vaqt ventillariga ko‘rsatadigan qismi.' : 'GRU ning yagona xotirasi: o‘tgan holat va nomzod aralashmasi. Uni javob va keyingi vaqt ko‘radi.') : 'Boshlang‘ich holat: birinchi elementgacha yacheyka «eslab turgan» narsa.')]],
    c: [['Память', (x) => (x.t ? 'Дорога, по которой LSTM хранит информацию: старое, приглушённое вентилем забывания, плюс новое через входной вентиль. Наружу память видна только через $\\mathbf h$.' : 'Начальная память: с ней ячейка входит в первый момент.')],
      ['Memory', (x) => (x.t ? 'The road along which an LSTM keeps information: the old, damped by the forget gate, plus the new through the input gate. From outside the memory is seen only through $\\mathbf h$.' : 'The initial memory: the cell enters the first moment with it.')],
      ['Xotira', (x) => (x.t ? 'LSTM ma’lumotni saqlaydigan yo‘l: unutish ventili susaytirgan eskisi plyus kirish ventili orqali yangisi. Tashqaridan xotira faqat $\\mathbf h$ orqali ko‘rinadi.' : 'Boshlang‘ich xotira: yacheyka birinchi vaqtga u bilan kiradi.')]],
    m: [['Приглушённое прошлое', 'Прошлое состояние, умноженное на вентиль сброса: то, что увидит кандидат вместо $\\mathbf h_{t-1}$.'], ['Damped past', 'The past state multiplied by the reset gate: what the candidate sees instead of $\\mathbf h_{t-1}$.'], ['Susaytirilgan o‘tmish', 'Tashlash ventiliga ko‘paytirilgan o‘tgan holat: nomzod $\\mathbf h_{t-1}$ o‘rniga ko‘radigan narsa.']],
    a: [[(g, c) => 'Сумма ' + (c ? 'кандидата' : 'вентиля'), 'Вход и прошлое, сложенные с весами, плюс сдвиг — до активации.'], [(g, c) => 'Sum of the ' + (c ? 'candidate' : 'gate'), 'The input and the past added with weights plus the bias, before the activation.'], [(g, c) => (c ? 'Nomzod' : 'Ventil') + ' yig‘indisi', 'Kirish va o‘tmish vaznlar bilan qo‘shilgan plyus siljish — aktivatsiyagacha.']],
    gv: [(w, v) => 'Число от 0 до 1: ' + w + '. Сейчас — ' + v + '.', (w, v) => 'A number from 0 to 1: ' + w + '. Now — ' + v + '.', (w, v) => '0 dan 1 gacha son: ' + w + '. Hozir — ' + v + '.'],
    kv: [(w) => cap(w) + '. Кандидат — только предложение: в память попадёт доля, которую пропустит вентиль.', (w) => cap(w) + '. The candidate is only a proposal: the share let through by the gate gets into the memory.', (w) => cap(w) + '. Nomzod — faqat taklif: xotiraga ventil o‘tkazgan ulush tushadi.'],
    u: [(g) => 'Вес входа ' + g, (g) => 'Input weight of ' + g, (g) => cap(g) + ': kirish vazni'], uw: ['С каким весом вход этого момента входит в сумму. Один на все моменты времени.', 'The weight with which the input of the moment enters the sum. The same for all time steps.', 'Shu vaqt kirishi yig‘indiga qanday vazn bilan kirishi. Barcha vaqt qadamlariga bitta.'],
    w: [(g) => 'Вес прошлого ' + g, (g) => 'Weight of the past of ' + g, (g) => cap(g) + ': o‘tmish vazni'], ww: ['С каким весом прошлое состояние входит в сумму. Один на все моменты времени.', 'The weight with which the past state enters the sum. The same for all time steps.', 'O‘tgan holat yig‘indiga qanday vazn bilan kirishi. Barcha vaqt qadamlariga bitta.'],
    b: [(g) => 'Сдвиг ' + g, (g) => 'Bias of ' + g, (g) => cap(g) + ': siljish'], bw: ['Прибавляется к сумме: задаёт, открыт вентиль или закрыт, когда вход и прошлое молчат.', 'Is added to the sum: it sets whether the gate is open or closed when the input and the past are silent.', 'Yig‘indiga qo‘shiladi: kirish va o‘tmish jim bo‘lganda ventil ochiq yoki yopiqligini belgilaydi.'], bk: ['Прибавляется к сумме кандидата.', 'Is added to the sum of the candidate.', 'Nomzod yig‘indisiga qo‘shiladi.'],
    v: [['Вес выхода', 'Ведёт из состояния в ответ сети.'], ['Output weight', 'Leads from the state to the network’s answer.'], ['Chiqish vazni', 'Holatdan tarmoq javobiga olib boradi.']],
    by: [['Сдвиг выхода', 'Прибавляется к выходу до последней функции.'], ['Output bias', 'Is added to the output before the last function.'], ['Chiqish siljishi', 'Oxirgi funksiyagacha chiqishga qo‘shiladi.']],
    s: [['Выход до активации', 'Оценка ответа до сигмоиды или softmax.'], ['Output before the activation', 'The score of the answer before the sigmoid or softmax.'], ['Aktivatsiyagacha chiqish', 'Sigmoida yoki softmaxgacha javob bahosi.']],
    yh: [['Ответ сети', 'То, что сеть отвечает. Его сравнивают с правильным ответом.'], ['Network’s answer', 'What the network answers. It is compared with the correct answer.'], ['Tarmoq javobi', 'Tarmoq beradigan javob. U to‘g‘ri javob bilan solishtiriladi.']],
    y: [['Правильный ответ', 'С ним сравнивают ответ сети. Обучение его не меняет.'], ['Correct answer', 'The network’s answer is compared with it. Training does not change it.'], ['To‘g‘ri javob', 'Tarmoq javobi u bilan solishtiriladi. O‘qitish uni o‘zgartirmaydi.']],
    Lt: [['Потери момента', (x) => 'Насколько ответ в момент ' + x.t + ' далёк от правильного.'], ['Loss of the moment', (x) => 'How far the answer at time ' + x.t + ' is from the correct one.'], ['Vaqt yo‘qotishi', (x) => x.t + '-vaqtdagi javob to‘g‘risidan qanchalik uzoqligi.']],
    L: [['Потери', 'Одно число — насколько ответ далёк от правильного. Обучение уменьшает именно его.'], ['Loss', 'One number — how far the answer is from the correct one. Training decreases exactly this number.'], ['Yo‘qotish', 'Bitta son — javob to‘g‘risidan qanchalik uzoqligi. O‘qitish aynan shuni kamaytiradi.']],
    eta: [['Темп обучения', 'Какую долю градиента берут в шаг.'], ['Learning rate', 'What fraction of the gradient is taken into a step.'], ['O‘rganish tezligi', 'Qadamga gradiyentning qancha ulushi olinishi.']],
    tau: [['Порог обрезки', 'Градиент длиннее порога укорачивают ровно до него.'], ['Clipping threshold', 'A gradient longer than the threshold is shortened exactly to it.'], ['Qirqish chegarasi', 'Chegaradan uzun gradiyent aynan unga qadar qisqartiriladi.']],
    gn: [['Норма градиента', 'Длина вектора из градиентов всех параметров: корень из суммы их квадратов.'], ['Gradient norm', 'The length of the vector of the gradients of all parameters: the root of the sum of their squares.'], ['Gradiyent normasi', 'Barcha parametrlar gradiyentlaridan tuzilgan vektor uzunligi: kvadratlari yig‘indisining ildizi.']],
    kc: [['Множитель обрезки', 'На него умножаются все градиенты перед шагом: направление остаётся, длина не превышает порога.'], ['Clipping factor', 'All gradients are multiplied by it before the step: the direction stays, the length does not exceed the threshold.'], ['Qirqish ko‘paytuvchisi', 'Qadamdan oldin barcha gradiyentlar unga ko‘paytiriladi: yo‘nalish qoladi, uzunlik chegaradan oshmaydi.']],
    g: ['Градиент', 'Gradient', 'Gradiyent'], dy: ['Ошибка выхода', 'Output error', 'Chiqish xatosi'],
    da: [(c) => (c ? 'Ошибка кандидата' : 'Ошибка вентиля'), (c) => (c ? 'Error of the candidate' : 'Error of the gate'), (c) => (c ? 'Nomzod xatosi' : 'Ventil xatosi')],
    gp: ['Наклон потерь по этому параметру. Параметр один на все моменты времени, поэтому вклады моментов складываются.', 'The slope of the loss along this parameter. The parameter is the same for all time steps, so the contributions of the moments add up.', 'Yo‘qotishning shu parametr bo‘yicha qiyaligi. Parametr barcha vaqt qadamlariga bitta, shuning uchun vaqtlar hissalari qo‘shiladi.'],
    gy: ['Как меняются потери при малом изменении выхода. С этого числа начинается обратный проход.', 'How the loss changes under a small change of the output. The backward pass starts from this number.', 'Chiqish biroz o‘zgarganda yo‘qotish qanday o‘zgarishi. Teskari o‘tish shu sondan boshlanadi.'],
    ga: ['Производная потерь по сумме до активации: множитель $g(1 - g)$ у вентиля или $1 - \\tanh^2$ у кандидата уже учтён. Из неё получаются градиенты весов.', 'The derivative of the loss with respect to the sum before the activation: the factor $g(1 - g)$ of a gate or $1 - \\tanh^2$ of the candidate is already included. The gradients of the weights come from it.', 'Yo‘qotishning aktivatsiyagacha yig‘indi bo‘yicha hosilasi: ventilning $g(1 - g)$ yoki nomzodning $1 - \\tanh^2$ ko‘paytuvchisi hisobga olingan. Vaznlar gradiyentlari undan olinadi.'],
    gm1: [(n) => 'Как меняются потери при малом изменении этой величины.' + (n > 1 ? ' Она используется в нескольких местах (' + n + '), вклады складываются.' : ''), (n) => 'How the loss changes under a small change of this quantity.' + (n > 1 ? ' It is used in several places (' + n + '), the contributions add up.' : ''), (n) => 'Bu kattalik biroz o‘zgarganda yo‘qotish qanday o‘zgarishi.' + (n > 1 ? ' U bir nechta joyda (' + n + ') ishlatiladi, hissalar qo‘shiladi.' : '')],
    gd: ['Чувствительность потерь к данным: обучение их не меняет, но так видно, что повлияло на ошибку сильнее.', 'The sensitivity of the loss to the data: training does not change them, but this shows what affected the error more.', 'Yo‘qotishning ma’lumotlarga sezgirligi: o‘qitish ularni o‘zgartirmaydi, lekin xatoga nima ko‘proq ta’sir qilgani ko‘rinadi.'],
    vec: ['вектор целиком', 'the whole vector', 'butun vektor'], mat: ['матрица целиком: строка — число ячейки, столбец — откуда идёт вес', 'the whole matrix: a row is a number of the cell, a column is where the weight comes from', 'butun matritsa: satr — yacheyka soni, ustun — vazn qayerdan kelishi'],
    init: ['Начальное значение из условия задачи.', 'The initial value from the problem.', 'Masala shartidagi boshlang‘ich qiymat.'],
    simple: ['Выход и потери подобраны так, что производные сокращаются: $\\delta^{y} = \\hat y - y$.', 'The output and the loss are chosen so that the derivatives cancel: $\\delta^{y} = \\hat y - y$.', 'Chiqish va yo‘qotish shunday tanlanganki, hosilalar qisqaradi: $\\delta^{y} = \\hat y - y$.'],
    flat: ['Вентиль почти на краю: $g(1 - g)$ близко к нулю, и его веса почти не учатся.', 'The gate is almost at the edge: $g(1 - g)$ is close to zero, and its weights hardly learn.', 'Ventil deyarli chekkada: $g(1 - g)$ nolga yaqin va uning vaznlari deyarli o‘rganmaydi.'],
    grp: [{ in: 'Данные', y: 'Ответы', L: 'Потери', po: 'Выход', t: (t) => 'Момент ' + t }, { in: 'Data', y: 'Answers', L: 'Loss', po: 'Output', t: (t) => 'Time ' + t }, { in: 'Ma’lumotlar', y: 'Javoblar', L: 'Yo‘qotish', po: 'Chiqish', t: (t) => t + '-vaqt' }],
    hint: [
      { lstm: 'Каждая величина ячейки — узел схемы: столбец — момент времени, снизу вверх — от входа к ответу. Стрелки берутся из формул: $c_t = f_t c_{t-1} + i_t\\tilde c_t$ даёт стрелки из вентилей, кандидата и прошлой памяти. Дорога памяти $c_{t-1} \\to c_t$ идёт поверху, состояние $h_{t-1}$ спускается к вентилям следующего момента. Вес — одна величина, хотя точек у него несколько: по одной на каждый момент. Выберите верхнюю величину $T$ и нижнюю $B$: тренажёр найдёт все пути, перемножит локальные производные вдоль каждого и сложит вклады.',
        gru: 'Каждая величина ячейки — узел схемы: столбец — момент времени, снизу вверх — от входа к ответу. Стрелки берутся из формул: $h_t = (1 - z_t)h_{t-1} + z_t\\tilde h_t$ даёт стрелки из вентиля, кандидата и прошлого состояния. Прямая дорога $h_{t-1} \\to h_t$ идёт поверху, а к вентилям и к $m_t$ состояние спускается отдельно. Вес — одна величина, хотя точек у него несколько: по одной на каждый момент. Выберите верхнюю величину $T$ и нижнюю $B$: тренажёр найдёт все пути, перемножит локальные производные вдоль каждого и сложит вклады.' },
      { lstm: 'Every quantity of the cell is a node of the diagram: a column is a moment of time, from bottom to top — from the input to the answer. The arrows come from the formulas: $c_t = f_t c_{t-1} + i_t\\tilde c_t$ gives arrows from the gates, the candidate and the past memory. The memory road $c_{t-1} \\to c_t$ runs along the top, the state $h_{t-1}$ goes down to the gates of the next moment. A weight is one quantity although it has several dots: one for every moment. Pick the top quantity $T$ and the bottom one $B$: the trainer finds all paths, multiplies the local derivatives along each one and adds up the contributions.',
        gru: 'Every quantity of the cell is a node of the diagram: a column is a moment of time, from bottom to top — from the input to the answer. The arrows come from the formulas: $h_t = (1 - z_t)h_{t-1} + z_t\\tilde h_t$ gives arrows from the gate, the candidate and the past state. The direct road $h_{t-1} \\to h_t$ runs along the top, and the state goes down to the gates and to $m_t$ separately. A weight is one quantity although it has several dots: one for every moment. Pick the top quantity $T$ and the bottom one $B$: the trainer finds all paths, multiplies the local derivatives along each one and adds up the contributions.' },
      { lstm: 'Yacheykaning har bir kattaligi — sxema tuguni: ustun — vaqt qadami, pastdan yuqoriga — kirishdan javobga. Strelkalar formulalardan olinadi: $c_t = f_t c_{t-1} + i_t\\tilde c_t$ ventillardan, nomzoddan va o‘tgan xotiradan strelkalar beradi. $c_{t-1} \\to c_t$ xotira yo‘li yuqoridan o‘tadi, $h_{t-1}$ holat keyingi vaqt ventillariga tushadi. Vazn — bitta kattalik, garchi nuqtalari bir nechta bo‘lsa ham: har bir vaqtga bittadan. Ustki $T$ va ostki $B$ kattalikni tanlang: trenajyor barcha yo‘llarni topadi, har biri bo‘ylab mahalliy hosilalarni ko‘paytiradi va hissalarni qo‘shadi.',
        gru: 'Yacheykaning har bir kattaligi — sxema tuguni: ustun — vaqt qadami, pastdan yuqoriga — kirishdan javobga. Strelkalar formulalardan olinadi: $h_t = (1 - z_t)h_{t-1} + z_t\\tilde h_t$ ventildan, nomzoddan va o‘tgan holatdan strelkalar beradi. $h_{t-1} \\to h_t$ to‘g‘ri yo‘l yuqoridan o‘tadi, ventillarga va $m_t$ ga holat alohida tushadi. Vazn — bitta kattalik, garchi nuqtalari bir nechta bo‘lsa ham: har bir vaqtga bittadan. Ustki $T$ va ostki $B$ kattalikni tanlang: trenajyor barcha yo‘llarni topadi, har biri bo‘ylab mahalliy hosilalarni ko‘paytiradi va hissalarni qo‘shadi.' },
    ],
    xNote: ['Входы и начальное состояние — данные этой задачи: их накопленные показывают, как потери откликаются на них, но шаг обучения меняет только веса и сдвиги.', 'The inputs and the initial state are data of this problem: their accumulated derivatives show how the loss responds to them, but the training step changes only the weights and the biases.', 'Kirishlar va boshlang‘ich holat — shu masala ma’lumotlari: ularning yig‘ilgan hosilalari yo‘qotish ularga qanday javob berishini ko‘rsatadi, lekin o‘qitish qadami faqat vaznlar va siljishlarni o‘zgartiradi.'],
    fin: ['Последние накопленные — градиент по всем параметрам: ровно те производные, что в шагах задачи.', 'The last accumulated ones are the gradient with respect to all parameters: exactly the derivatives from the steps of the problem.', 'Oxirgi yig‘ilgan hosilalar — barcha parametrlar bo‘yicha gradiyent: masala qadamlaridagi aynan o‘sha hosilalar.'],
  });
  const CON = {
    x: ['vector'], y: [], a: ['dot', 'affine'], g: ['gate', 'sigmoid'], k: ['tanh', 'gate'], m: ['gate'], c: ['memcell', 'cec'], u: ['gate', 'sharedw'], w: ['gate', 'sharedw'], b: ['gate', 'affine'], v: ['dot', 'affine'], by: ['affine'], s: ['dot', 'affine'],
  };

  /** Название и смысл величины. */
  function about(kind, M, x, lang, X) {
    const lg = L3(lang);
    const g = x.g;
    const nm = g && GATE[kind][lg][g];
    const gen = g && (lg === 'ru' ? GEN_RU[g] : nm[0]);
    const cand = g === CELL[kind].cand;
    switch (x.role) {
      case 'a': return [X.a[0](g, cand), X.a[1]];
      case 'g': return [cap(nm[0].replace(/^the /, '')), X.gv(nm[1], pct(M.g[x.id]))];
      case 'k': return [cap(nm[0].replace(/^the /, '')), X.kv(nm[1])];
      case 'u': return [X.u(gen), X.uw];
      case 'w': return [X.w(gen), X.ww];
      case 'b': return [X.b(gen), cand ? X.bk : X.bw];
      default: { const q = X[x.role]; return [q[0], typeof q[1] === 'function' ? q[1](x, !!CELL[kind].mem) : q[1]]; }
    }
  }

  /** Формула вектора роли r: TeX через векторы. */
  function vecForm(M, b) {
    const { N, C, t: n } = M;
    const { r, t } = b;
    const od = odOf(M);
    const V = (q, u) => vecOf(M, q, u).tex(n);
    if (r[0] === 'a') {
      const g = r[2];
      return N.M('U' + g, n) + '\\,' + V('x', t) + ' + ' + N.M('W' + g, n) + '\\,' + (g === C.cand && !C.mem ? V('m', t) : V('h', t - 1)) + ' + ' + N.M('b' + g, n);
    }
    if (r[1] === '.') return '\\sigma(' + V('a.' + r[2], t) + ')';
    if (r === 'k') return '\\tanh(' + V('a.' + C.cand, t) + ')';
    if (r === 'm') return V('g.r', t) + od + V('h', t - 1);
    if (r === 'c' && t) return V('g.f', t) + od + V('c', t - 1) + ' + ' + V('g.i', t) + od + V('k', t);
    if (r === 'h' && t) return C.mem ? V('g.o', t) + od + '\\tanh(' + V('c', t) + ')' : '(1 - ' + V('g.z', t) + ')' + od + V('h', t - 1) + ' + ' + V('g.z', t) + od + V('k', t);
    if (r === 's' || (r === 'yh' && M.lin)) return N.M('V', n) + '\\,' + V('h', t) + ' + ' + N.M('by', n);
    if (r === 'yh') return (M.s.out === 'sig' ? '\\sigma' : '\\operatorname{softmax}') + '(' + V('s', t) + ')';
    return null;
  }

  /** Карточка величины — формат MC.nnSym.info. */
  function info(p, key0, lang, K) {
    const k = parse(key0);
    if (!k) return null;
    const kind = p.kind;
    const s = p[kind];
    const X = TX[L3(lang)];
    const U = updOf(p);
    const n = k.n;
    const isG = k.g || k.T === 'gn' || k.T === 'kc';
    if (n > (isG ? U - 1 : U)) return null;
    if (['tau', 'gn', 'kc'].includes(k.T) && !(s.clip > 0)) return null;
    const M = modelOf(p, n);
    const W = G.writer(M, lang, K);
    const { nt, pn } = W;
    const NM = (q) => nameTex(p, q);
    const gk = (q) => 'g.' + at(q, n);
    const vk = (q) => at(q, n);
    const out = { key: '', name: '', kind: '', what: '', value: null, shape: '', step: null, from: [], parts: [], used: [], concepts: [], notes: [], iter: n, tag: k.g ? 'g' : k.T };
    const fin = (key) => {
      out.key = key;
      out.name = NM(key);
      out.what = tight(fit(out.what, s));
      out.notes = out.notes.map((q) => tight(fit(q, s)));
      return done(out, p, U);
    };
    if (k.T === 'eta' || k.T === 'tau') {
      [out.kind, out.what] = X[k.T];
      out.value = nt(k.T === 'eta' ? s.eta : s.clip, 10);
      out.iter = null;
      out.notes.push(X.init);
      out.used = k.T === 'eta' ? M.nodes.filter((x) => x.kind === 'param').slice(0, 4).map((x) => at(x.id, 1)) : ['kc@0'];
      out.concepts.push(k.T === 'eta' ? 'gdstep' : 'clipping');
      return fin(k.T + '@0');
    }
    if (k.T === 'gn' || k.T === 'kc') {
      [out.kind, out.what] = X[k.T];
      out.step = 'cl_' + n;
      out.concepts.push('clipping', 'norm');
      const ps = M.nodes.filter((x) => x.kind === 'param');
      if (k.T === 'gn') {
        out.value = nt(M.norm);
        const tot = ps.reduce((q, x) => q + M.bar[x.id] ** 2, 0);
        const g2 = M.C.gates.map((g) => ps.filter((x) => x.g === g)).concat([ps.filter((x) => !x.g)]).map((l) => l.reduce((q, x) => q + M.bar[x.id] ** 2, 0));
        out.from.push(M.N.gn(n)[1] + ' = \\sqrt{\\sum_{\\theta}\\Bigl(\\frac{\\partial ' + M.N.L(n)[1] + '}{\\partial \\theta}\\Bigr)^{2}}', '= \\sqrt{' + W.plus(g2) + '} = \\sqrt{' + nt(tot) + '} = ' + nt(M.norm));
        out.parts = ps.map((x) => gk(x.id));
        out.used = ['kc@' + n];
      } else {
        out.value = nt(M.kap);
        out.from.push(M.N.kc(n)[1] + ' = \\min\\Bigl(1,\\ \\frac{\\tau}{' + M.N.gn(n)[1] + '}\\Bigr) = \\min\\Bigl(1,\\ \\frac{' + nt(s.clip) + '}{' + nt(M.norm) + '}\\Bigr) = ' + nt(M.kap));
        out.parts = ['tau@0', 'gn@' + n];
        out.used = ps.slice(0, 4).map((x) => at(x.id, n + 1));
      }
      return fin(k.T + '@' + n);
    }
    const kapT = (q) => (s.clip > 0 ? '\\,' + M.N.kc(q)[1] : '');
    /** Шаг спуска: откуда взялось новое значение параметра. */
    const stepFrom = (id, me) => {
      out.from.push(me + ' = ' + NM(at(id, n - 1)) + ' + \\Bigl(-\\eta' + kapT(n - 1) + '\\,' + NM('g.' + at(id, n - 1)) + '\\Bigr)');
      out.parts.unshift(at(id, n - 1), 'eta@0', ...(s.clip > 0 ? ['kc@' + (n - 1)] : []), 'g.' + at(id, n - 1));
      out.concepts.push('gdstep');
    };

    // ----- векторы и матрицы целиком
    if (k.big) {
      const b = bigOf(M, k.id);
      if (!b || b.ids.some((r) => r.some((q) => !M.BY[q]))) return null;
      const all = [].concat(...b.ids);
      if (one(b.ids)) return info(p, (k.g ? 'g.' : '') + at(all[0], n), lang, K);
      const nd = M.BY[all[0]];
      if (k.g && nd.role === 'y') return null;
      const nm = NM(key0);
      const [kd, wh] = about(kind, M, nd, lang, X);
      const V = (r, t) => vkey(r, t);
      out.value = W.mat(W.vals(b.ids, k.g ? M.bar : M.g));
      out.shape = b.ids.length + '\\times ' + b.ids[0].length;
      out.parts = all.map((q) => (k.g ? gk(q) : vk(q)));
      out.concepts.push(b.ids[0].length > 1 ? 'matrix' : 'vector');
      if (k.g) {
        out.step = nd.bar;
        const dl = nd.role === 'a';
        const io = nd.role === 's' || (M.lin && nd.role === 'yh');
        out.kind = dl ? X.da(nd.g === M.C.cand) : io ? X.dy : X.g;
        out.what = dl ? X.ga : io ? X.gy : nd.kind === 'param' ? X.gp : isData(nd) ? X.gd : X.gm1(1);
        if (b.par) {
          const er = nd.g ? 'a.' + nd.g : 's';
          const ts = nd.g ? J(M.dm.T) : M.dm.outs;
          const inp = b.par === 'V' ? (t) => ['h', t] : b.par[0] === 'U' ? (t) => ['x', t] : b.par[0] === 'W' ? (t) => (nd.g === M.C.cand && !M.C.mem ? ['m', t] : ['h', t - 1]) : null;
          out.from.push(nm + ' = ' + ts.map((t) => {
            const q = inp && vecOf(M, ...inp(t));
            const tx = q && q.tex(n);
            return vecOf(M, er, t).g(n) + (q ? '\\,' + (q.ids.length > 1 ? '(' + tx + ')^{\\mathsf T}' : tx) : '');
          }).join(' + '));
          ts.forEach((t) => out.parts.push('g.' + at(V(er, t), n)));
          out.used.push(at(k.id, n + 1));
          out.concepts.push('gradient', 'bptt', ...(inp ? ['outer'] : []));
        } else {
          const l = gradVec(M, W, b.r, b.t);
          if (l) out.from.push(nm + ' = ' + l.map((q) => q[0]).join(' + '), '= ' + l.map((q) => q[1]).join(' + ') + ' = ' + W.mat(W.vals(b.ids, M.bar)));
          out.concepts.push(...(dl ? ['delta', 'dact'] : io ? ['delta'] : nd.role === 'c' ? ['cec', 'paths'] : ['chain', 'paths']));
        }
        return fin(at('g.' + k.id, n));
      }
      out.step = nd.fw;
      out.kind = kd;
      out.what = (nd.role === 'g' ? cap(GATE[kind][L3(lang)][nd.g][1]) : wh.replace(/\.$/, '')) + ' — ' + (b.ids[0].length > 1 ? X.mat : X.vec) + '.';
      out.concepts.push(...(CON[nd.role] || []));
      if (b.par) {
        if (n > 0) stepFrom(k.id, nm);
        else out.notes.push(X.init);
        out.used.push(...(nd.g ? J(M.dm.T).map((t) => vk(V('a.' + nd.g, t))) : M.dm.outs.map((t) => vk(V('s', t)))), 'g.' + at(k.id, n));
      } else {
        const f = vecForm(M, b);
        if (f) out.from.push(nm + ' = ' + f);
        else out.notes.push(X.init);
        const us = [...new Set((M.uses[all[0]] || []).map((c) => M.BY[c]).map((c) => (['L', 'Lt'].includes(c.role) ? vk(c.id) : vk(V(c.role === 'a' ? 'a.' + c.g : c.role === 'g' ? 'g.' + c.g : c.role, c.t)))))];
        out.used.push(...us, 'g.' + at(k.id, n));
      }
      return fin(at(k.id, isData(nd) ? 0 : n));
    }

    const nd = M.BY[k.id];
    if (!nd) return null;
    const role = nd.role;
    if (!k.g) {
      const v = M.g[nd.id];
      const me = nd.tex;
      const L = role === 'L' || role === 'Lt';
      out.value = nt(v, nd.kind === 'param' ? 6 : L ? 5 : 4);
      [out.kind, out.what] = about(kind, M, nd, lang, X);
      out.step = nd.fw;
      if (nd.kind === 'param' && n > 0) {
        const P0 = modelOf(p, n - 1);
        stepFrom(nd.id, me);
        out.from.push('= ' + nt(P0.g[nd.id], 6) + ' + (-' + nt(s.eta, 6) + (s.clip > 0 ? '\\cdot ' + nt(P0.kap, 6) : '') + ')\\cdot ' + pn(P0.bar[nd.id], 6) + ' = ' + nt(v, 6));
      } else if (!nd.in) out.notes.push(X.init);
      else {
        out.from.push(me + ' = ' + nd.ftex, '= ' + W.num(nd.id) + ' = ' + nt(v, L ? 5 : 4));
        out.parts = nd.in.map(vk);
      }
      out.used = (M.uses[nd.id] || []).map(vk);
      if (nd.kind === 'param') out.used.push(at(nd.id, n + 1));
      if (!L && role !== 'y') out.used.push(gk(nd.id));
      out.concepts.push(...(CON[role] || []), ...(role === 'h' ? (M.C.mem ? ['rstate', 'memcell', 'tanh'] : ['gru', 'rstate']) : role === 'yh' ? [M.lin ? 'affine' : s.out === 'sig' ? 'sigmoid' : 'softmax'] : role === 'Lt' || (role === 'L' && !M.dm.all) || role === 'y' ? [s.loss] : role === 'L' ? ['sum'] : []));
      if (role === 'b' && nd.g === 'f') out.concepts.push('fbias');
      if (isData(nd)) out.iter = null;
      return fin(at(nd.id, isData(nd) ? 0 : n));
    }

    // ----- градиенты: сумма по стрелкам, которые выходят из величины
    if (role === 'L') return null;
    const id = nd.id;
    const me = NM(gk(id));
    const g = M.bar[id];
    const cs = M.uses[id] || [];
    const io = role === 's' || (role === 'yh' && M.lin);
    out.value = nt(g);
    out.step = nd.bar;
    out.kind = io ? X.dy : role === 'a' ? X.da(nd.g === M.C.cand) : X.g;
    out.what = io ? X.gy : role === 'a' ? X.ga : nd.kind === 'param' ? X.gp : isData(nd) ? X.gd : X.gm1(cs.length);
    if (io) {
      const [h, y] = ['yh', 'y'].map((q) => q + '.' + nd.t + '.' + nd.i);
      out.from.push(me + ' = ' + M.BY[h].tex + ' - ' + M.BY[y].tex, '= ' + nt(M.g[h]) + ' - ' + pn(M.g[y]) + ' = ' + nt(g));
      out.parts = [vk(h), vk(y)];
      if (!M.lin) out.notes.push(X.simple);
    } else {
      const fac = (t) => (MC.nnWbw ? MC.nnWbw.factor(t) : / [+-] /.test(t) ? '\\left(' + t + '\\right)' : t);
      const isL1 = (c) => c === 'L';
      const direct = role === 'yh' || role === 'y' || role === 'Lt';
      out.from.push(me + ' = ' + (direct ? cs.map((c) => [isL1(c) ? null : NM(gk(c)), M.BY[c].dtex[id] === '1' && !isL1(c) ? null : isL1(c) ? M.BY[c].dtex[id] : fac(M.BY[c].dtex[id])].filter(Boolean).join('\\cdot ')).join(' + ') : W.gradF(id)));
      const nums = direct ? cs.map((c) => (isL1(c) ? nt(M.BY[c].d[id](M.g)) : pn(M.bar[c]) + '\\cdot ' + pn(M.BY[c].d[id](M.g)))).join(' + ') : W.grad(id);
      out.from.push('= ' + nums + (nums === nt(g) ? '' : ' = ' + nt(g)));
      cs.forEach((c) => {
        const Q = M.BY[c];
        if (!isL1(c)) out.parts.push(gk(c));
        const pr = (Q.pairs || []).find((q) => q.includes(id));
        if (pr) out.parts.push(vk(pr[0] === id ? pr[1] : pr[0]));
        else if (Q.prs) Q.prs.forEach((q) => q.slice(0, 2).includes(id) && out.parts.push(vk(q[0] === id ? q[1] : q[0])));
        else if (Q.role === 'h') out.parts.push(...Q.in.map(vk));
        else if (Q.dtex[id] !== '1') out.parts.push(vk(c));
      });
      if (role === 'a' && nd.g !== M.C.cand) {
        const v = M.g[nd.g + id.slice(2)];
        if (v * (1 - v) < 0.05) out.notes.push(X.flat);
      }
    }
    if (nd.kind === 'param') out.used.push(at(id, n + 1), ...(s.clip > 0 ? ['gn@' + n] : []));
    else (nd.in || []).forEach((q) => out.used.push(gk(q)));
    out.concepts.push(...(io ? ['delta', 'chain'] : role === 'yh' || role === 'y' ? ['partial', s.loss] : nd.kind === 'param' ? ['gradient', 'sharedw', 'bptt'] : role === 'Lt' ? ['sum'] : role === 'a' ? ['delta', 'dact'] : role === 'c' ? ['cec', 'paths'] : ['chain', 'paths']));
    return fin(gk(id));
  }
  /** Убрать повторы и ссылки на то, чего нет (следующий шаг обучения, градиент потерь, вектор из одного числа). */
  function done(out, p, U) {
    const M = modelOf(p, 0);
    const ok = (key) => {
      const k = parse(key);
      if (k.n > (k.g || k.T === 'gn' || k.T === 'kc' ? U - 1 : U)) return null;
      if (['eta', 'tau', 'gn', 'kc'].includes(k.T)) return key;
      const pr = k.g ? 'g.' : '';
      if (k.big) {
        const b = bigOf(M, k.id);
        if (!b) return null;
        if (one(b.ids)) return ok(pr + at(b.ids[0][0], k.n));
        const x = M.BY[b.ids[0][0]];
        return k.g && x.role === 'y' ? null : pr + at(k.id, !k.g && isData(x) ? 0 : k.n);
      }
      const x = M.BY[k.id];
      if (!x || (k.g && x.role === 'L')) return null;
      return pr + at(x.id, !k.g && isData(x) ? 0 : k.n);
    };
    out.parts = [...new Set(out.parts.map(ok))].filter((q) => q && q !== out.key);
    out.used = [...new Set(out.used.map(ok))].filter((q) => q && q !== out.key && !out.parts.includes(q));
    out.concepts = [...new Set(out.concepts)];
    return out;
  }
  /** Короткое название для подписи и чтения вслух; вид ячейки берём из контекста разметки. */
  const kindOf = (key, lang, p) => {
    const k = parse(key);
    const X = TX[L3(lang)];
    if (!k) return key;
    if (!p) return k.g ? X.g : X[k.T] && typeof X[k.T][0] === 'string' ? X[k.T][0] : key;
    if (X[k.T] && ['eta', 'tau', 'gn', 'kc'].includes(k.T)) return X[k.T][0];
    const M = modelOf(p, 0);
    const b = k.big ? bigOf(M, k.id) : null;
    const x = M.BY[b ? b.ids[0][0] : k.id];
    if (!x) return key;
    return k.g ? (x.role === 'a' ? X.da(x.g === M.C.cand) : x.role === 's' || (M.lin && x.role === 'yh') ? X.dy : X.g) : about(p.kind, M, x, lang, X)[0];
  };

  /* =================================================================================
   * Схема «Что по чему»: имена узлов, группы, раскладка
   * ================================================================================= */
  function model(p, n = 0) {
    const M = modelOf(p, n);
    if (M.layout) return M;
    const { N, dm: d, C } = M;
    const it = n ? '(' + n + ')' : '';
    const LET = { x: 'x', h: 'h', c: 'c', m: 'm', a: 'a', k: C.cand + '̃', s: 's', yh: 'ŷ', y: 'y', Lt: 'L', L: 'L' };
    M.nodes.forEach((x) => {
      const r = x.role;
      const sup = isData(x) ? '' : it;
      const jn = (...a) => a.filter((q) => q !== '' && q != null).join(',');
      if (x.kind === 'param') {
        x.nm = { b: { u: 'u', w: 'w', b: 'b', v: 'v', by: 'b' }[r], sup: (x.g || (r === 'by' ? 'y' : '')) + sup, sub: x.j ? (M.net[x.key].length * M.net[x.key][0].length > 1 ? '' + x.i + x.j : '') : N.ix(M.net[x.key].length, x.i) };
        x.grp = x.g ? 'p' + x.g : 'po';
        return;
      }
      const io = ['s', 'yh', 'y'].includes(r);
      const len = r === 'x' ? d.nI : io ? d.nO : d.nH;
      x.nm = { b: r === 'g' ? x.g : LET[r], sup: (r === 'a' ? x.g : '') + sup, sub: r === 'L' ? '' : jn(io && !d.all ? '' : x.t, x.i ? N.ix(len, x.i) : '') };
      x.grp = r === 'y' ? 'y' : r === 'x' || isData(x) ? 'in' : r === 'L' || r === 'Lt' ? 'L' : 't' + x.t;
    });
    M.defBot = (C.mem ? 'Uf' : 'Uz') + '.1.1';
    M.softs = M.s.out === 'softmax' ? d.outs.map((t) => J(d.nO).map((i) => M.oid(t, i))) : [];
    M.layout = (W) => layout(M, W);
    M.final = (bars, f) => {
      const one1 = (key) => {
        const ids = parOf(M, key);
        return N.dL(N.M(key, 0), n) + ' = ' + (one(ids) ? f(bars[ids[0][0]]) : '\\begin{bmatrix}' + ids.map((r) => r.map((q) => f(bars[q])).join(' & ')).join(' \\\\ ') + '\\end{bmatrix}');
      };
      return C.gates.map((g) => ['U' + g, 'W' + g, 'b' + g]).concat([['V', 'by']]).map((ks) => ks.map(one1).join(',\\quad '));
    };
    return M;
  }

  function layout(M, W) {
    const { dm: d, C, BY } = M;
    const mem = !!C.mem;
    const nH = d.nH;
    const BW = 50;
    const ST = 58;
    const LN = nH * ST + 14; // ширина дорожки вентиля
    // ----- высоты рядов, снизу вверх
    const Y = {};
    const rows = mem ? [['x', 0], ['a', 142], ['g', 62], ['c', 84 + (nH - 1) * 6], ['h', 78 + (nH - 1) * 6]] : [['x', 0], ['a', 142], ['g', 62], ['m', 74], ['ah', 92], ['k', 62], ['h', 78 + (nH - 1) * 6]];
    rows.push(['s', 98 + (nH - 1) * 6]);
    if (!M.lin) rows.push(['yh', 62]);
    rows.push(['Lt', 66]);
    if (d.all) rows.push(['L', 62]);
    const Hh = 30 + rows.reduce((q, r) => q + r[1], 0) + 34;
    let y0 = Hh - 30;
    rows.forEach(([r, h], i) => {
      y0 -= i ? h : 0;
      Y[r] = y0;
    });
    // ----- дорожки ячейки слева направо
    const lanes = mem ? ['f', 'i', 'c', 'o'] : ['r', 'h', 'z'];
    const GAP = 26 + nH * 7;
    const lossW = 60 + d.nO * 52;
    const colW = Math.max(lanes.length * LN, lossW, d.nI * ST, d.nO * 82) + GAP;
    const c0W = nH * ST + 22;
    const need = 10 + c0W + d.T * colW + 10;
    const wAll = Math.round(Math.max(W, need));
    const extra = (wAll - need) / (d.T + 1);
    const colX = (t) => (t === 0 ? 10 + extra / 2 : 10 + c0W + extra + (t - 1) * (colW + extra) + GAP);
    const inW = colW - GAP;
    const laneC = (t, g) => colX(t) + ((lanes.indexOf(g) + 0.5) * inW) / lanes.length;
    const P = {};
    const inst = [];
    const segs = [];
    const put = (id, x, y, w, shape = 'box', h = 38) => {
      const q = { x, y, w, h, shape };
      if (!P[id]) P[id] = q;
      inst.push({ id, p: q });
      return q;
    };
    const row = (ids, cx, y, st) => ids.forEach((id, i) => BY[id] && put(id, cx + (i - (ids.length - 1) / 2) * st, y, BW));
    const at1 = (r, t, len) => J(len).map((i) => r + '.' + t + '.' + i);
    const hx = (t) => (t === 0 ? colX(0) + (nH * ST) / 2 : mem ? laneC(t, 'o') : (laneC(t, 'h') + laneC(t, 'z')) / 2);
    const cx = (t) => (t === 0 ? colX(0) + (nH * ST) / 2 : laneC(t, 'i'));
    for (let t = 0; t <= d.T; t++) {
      row(at1('h', t, nH), hx(t), Y.h, ST);
      if (mem) row(at1('c', t, nH), cx(t), Y.c, ST);
      if (!t) continue;
      const mid = colX(t) + inW / 2;
      row(at1('x', t, d.nI), mem ? mid : laneC(t, 'h'), Y.x, ST);
      C.gates.forEach((g) => {
        const up = !mem && g === 'h';
        row(at1('a' + g, t, nH), laneC(t, g), up ? Y.ah : Y.a, ST);
        row(at1(g === C.cand ? 'k' : g, t, nH), laneC(t, g), up ? Y.k : Y.g, ST);
      });
      if (!mem) row(at1('m', t, nH), laneC(t, 'r'), Y.m, ST);
      if (d.outs.includes(t)) {
        const ox = Math.min(Math.max(hx(t), colX(t) + lossW / 2), colX(t) + inW - lossW / 2);
        row(at1(M.lin ? 'yh' : 's', t, d.nO), ox, Y.s, 82);
        if (!M.lin) row(at1('yh', t, d.nO), ox, Y.yh, 82);
        const lx = ox - lossW / 2 + 30;
        put(d.all ? 'Lt.' + t : 'L', lx, Y.Lt, 54);
        J(d.nO).forEach((i) => put('y.' + t + '.' + i, lx + 34 + 52 * (i - 0.5), Y.Lt, 44, 'box', 34));
      }
    }
    if (d.all) put('L', (P['Lt.1'].x + P['Lt.' + d.T].x) / 2, Y.L, 58);

    // ----- стрелки
    const edge = (p, tx, ty, g) => {
      const dx = tx - p.x;
      const dy = ty - p.y;
      const f = Math.min(Math.abs(dx) > 1e-9 ? (p.w / 2 + g) / Math.abs(dx) : Infinity, Math.abs(dy) > 1e-9 ? (p.h / 2 + g) / Math.abs(dy) : Infinity);
      return [p.x + dx * f, p.y + dy * f];
    };
    const seg = (a, b, pairs, tip) => segs.push({ x1: a[0], y1: a[1], x2: b[0], y2: b[1], pairs, tip });
    const line = (pts, pairs, tip) => pts.slice(1).forEach((b, i) => seg(pts[i], b, pairs, tip && i === pts.length - 2));
    const dots = [];
    /** Место точки веса на отрезке: дальше всего от уже поставленных. */
    const place = (a, b, w, id, from) => {
      const best = [0.5, 0.42, 0.58, 0.34, 0.66, 0.27, 0.74].map((f) => {
        const q = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
        return { q, m: Math.min(26, ...dots.map((z) => Math.hypot(z[0] - q[0], z[1] - q[1]))) - Math.abs(f - 0.5) * 4 };
      }).sort((u, v) => v.m - u.m)[0].q;
      dots.push(best);
      seg(a, best, [[from, id]], false);
      seg(best, b, [[from, id], [w, id]], true);
      put(w, best[0], best[1], 0, 'dot', 0);
    };
    const railA = (i) => Y.a + 19 + 34 + (i - 1) * 7; // рельс состояния под суммами вентилей
    for (const x of M.nodes) {
      if (!x.in) continue;
      const b = P[x.id];
      if (x.pairs) {
        const prevH = x.pairs.filter(([, a]) => x.role === 'a' && BY[a].role === 'h');
        x.pairs.forEach(([w, a]) => {
          const q = P[a];
          const j = prevH.findIndex(([v]) => v === w);
          if (j >= 0) {
            // состояние прошлого момента: вниз по просвету, по рельсу под суммами и вверх к своей
            const vx = colX(x.t) - 8 - (nH - 1 - j) * 7 - 6;
            const yo = q.y + 19 + 7 + (nH - 1 - j) * 6;
            const ty = railA(j + 1);
            const bx = b.x - 13 - (nH - 1 - j) * 11;
            const pr = [[a, x.id]];
            line([[q.x, q.y + 20], [q.x, yo], [vx, yo], [vx, ty], [bx, ty]], pr, false);
            place([bx, ty], [bx, b.y + 21], w, x.id, a);
          } else place(edge(q, b.x + (x.role === 'a' ? 8 : 0), b.y, 1), x.role === 'a' ? edge({ x: b.x, y: b.y, w: b.w, h: b.h }, q.x, q.y, 3) : edge(b, q.x, q.y, 3), w, x.id, a);
        });
        const pl = put(x.bias, b.x + b.w / 2 + 4, b.y - 30, 24, 'pill', 17);
        seg([pl.x - 5, pl.y + 9], [b.x + b.w / 2 - 6, b.y - b.h / 2 - 1], [[x.bias, x.id]], false);
        continue;
      }
      for (const a of x.in) {
        const q = P[a];
        const A = BY[a];
        const pr = [[a, x.id]];
        if ((x.role === 'c' && A.role === 'c') || (x.role === 'h' && A.role === 'h')) {
          // дорога памяти (LSTM) или состояния (GRU): поверху в следующий столбец
          const yy = b.y - 19 - 9 - (nH - x.i) * 6;
          line([[q.x - 8, q.y - 20], [q.x - 8, yy], [b.x - 14, yy], [b.x - 14, b.y - 22]], pr, true);
        } else if (x.role === 'm' && A.role === 'h') {
          const vx = colX(x.t) - 8 - (nH - x.i) * 7 - 6;
          const yo = q.y + 19 + 7 + (nH - x.i) * 6;
          const yy = b.y + 19 + 9 + (x.i - 1) * 6;
          line([[q.x, q.y + 20], [q.x, yo], [vx, yo], [vx, yy], [b.x - 14, yy], [b.x - 14, b.y + 22]], pr, true);
        } else seg(edge(q, b.x, b.y, 1), edge(b, q.x, q.y, 3), pr, true);
      }
    }
    inst.sort((a, b) => (a.p.shape === 'dot') - (b.p.shape === 'dot'));
    return { W: wAll, H: Math.round(Hh), P, inst, segs, vert: false };
  }

  const ADAPT = { mark, ctxOf, info, nameTex, kindOf };
  G.KINDS.forEach((kind) => {
    if (MC.nnSym) MC.nnSym.ADAPT[kind] = ADAPT;
    if (MC.nnWbw) {
      MC.nnWbw.ADAPT[kind] = {
        model,
        text: (lang) => {
          const X = TX[L3(lang)];
          const nm = GATE[kind][L3(lang)];
          return { hint: X.hint[kind], xNote: X.xNote, fin: X.fin, grpName: (q) => (/^t\d/.test(q) ? X.grp.t(q.slice(1)) : X.grp[q] || cap(nm[q[1]][0].replace(/^the /, ''))) };
        },
      };
    }
  });
  MC.gatedQ = { model, modelOf, layout, parse, bigOf, bigs, nameTex, mark, ctxOf, info, updOf, TX, ADAPT, kindOf, vecForm };
})(typeof window !== 'undefined' ? window : globalThis);

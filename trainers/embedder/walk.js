/* =====================================================================================
 * Тренажёр «Embedder»: «Разбор по шагам» задачи (MC.nnWalkP, trainers/neural-net/walkp.js) и раздел #walk страницы.
 *
 *   walkOf(p, lang) — шаги для тетради: условие и по шагу на каждый шаг ленты, с формулами листа, пояснением и вопросами.
 * Число шагов задаёт сама задача. Рисунок шага — MC.embViews.netSvg в состоянии после этого шага.
 * Раздел страницы: переключатель формата — задачи KEYS, без закрытых шагов.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const WP = MC.nnWalkP;
  const EM = MC.emb;
  const { ix, KIND } = MC.embTexts;
  const R = String.raw;
  const LG = ['ru', 'en', 'uz'];
  const KEYS = [['cooc', 'em-cooc-cat'], ['lookup', 'em-lookup-repeat'], ['sgns', 'em-sgns-first'], ['cbow', 'em-cbow-step'], ['glove', 'em-glove-first'], ['sin', 'em-pos-sin2'], ['rope', 'em-pos-rope2'], ['sent', 'em-sent-mean'], ['contrast', 'em-nce-first']];
  const SHORT = { cooc: ['PPMI', 'PPMI', 'PPMI'], lookup: ['Слой эмбеддингов', 'Embedding layer', 'Embedding qatlami'], sgns: ['Skip-gram', 'Skip-gram', 'Skip-gram'], cbow: ['CBOW', 'CBOW', 'CBOW'], glove: ['GloVe', 'GloVe', 'GloVe'], sin: ['Синусоиды', 'Sinusoids', 'Sinusoidalar'], rope: ['RoPE', 'RoPE', 'RoPE'], sent: ['Поиск', 'Search', 'Qidiruv'], contrast: ['InfoNCE', 'InfoNCE', 'InfoNCE'] };
  const ruSteps = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'шага' : 'шагов');
  const PH = [{ given: 'Условие', fw: 'Прямой проход', bw: 'Обратный проход', up: 'Обновление', check: 'Проверка' }, { given: 'Statement', fw: 'Forward pass', bw: 'Backward pass', up: 'Update', check: 'Check' }, { given: 'Shart', fw: 'To‘g‘ri yo‘l', bw: 'Teskari yo‘l', up: 'Yangilash', check: 'Tekshirish' }];
  const PHF = [{ given: 'Условие', fw: 'Расчёт', check: 'Итог' }, { given: 'Statement', fw: 'Computation', check: 'Result' }, { given: 'Shart', fw: 'Hisob', check: 'Natija' }];
  const GIVEN = ['Условие', 'The statement', 'Shart'];
  const SOLVE = ['Решать эту задачу в тренажёре', 'Solve this problem in the trainer', 'Bu masalani trenajyorda yechish'];
  const PICK = ['Формат', 'Format', 'Format'];

  /** Вопросы: формат → основа ключа шага → [[вопрос, ответ] × …] на трёх языках. */
  const QA = {
    cooc: {
      cn: [[['Считать ли соседа, если он стоит слева?', 'Да. Окно смотрит в обе стороны, поэтому каждая пара мест даёт два счёта: слово видит соседа, а сосед — слово. Таблица получается симметричной.']], [['Does a neighbour on the left count?', 'Yes. The window looks both ways, so every pair of places gives two counts: the word sees the neighbour and the neighbour sees the word. The table is symmetric.']], [['Chapda turgan qo‘shni ham sanaladimi?', 'Ha. Oyna ikki tomonga qaraydi, shuning uchun har bir juft o‘rin ikkita sanoq beradi: so‘z qo‘shnini, qo‘shni esa so‘zni ko‘radi. Jadval simmetrik chiqadi.']]],
      pm: [[['Почему не взять просто счёт соседств?', 'Частое слово соседствует со всеми. PMI делит счёт на то, что получилось бы случайно, и оставляет только удивительные соседства.'], ['Что значит PMI = 0?', 'Слова встречаются рядом ровно так часто, как при случайном порядке. Больше нуля — чаще, меньше — реже.']], [['Why not just take the counts?', 'A frequent word stands next to everything. PMI divides the count by what chance would give and leaves only the surprising neighbours.'], ['What does PMI = 0 mean?', 'The words meet exactly as often as in a random order. Above zero means more often, below zero less often.']], [['Nega shunchaki sanoqni olmaymiz?', 'Tez-tez uchraydigan so‘z hamma bilan yonma-yon turadi. PMI sanoqni tasodifda chiqadigan songa bo‘ladi va faqat ajablanarli qo‘shniliklarni qoldiradi.'], ['PMI = 0 nimani bildiradi?', 'So‘zlar tasodifiy tartibdagidek tez-tez uchraydi. Noldan katta — ko‘proq, kichik — kamroq.']]],
      cs: [[['Почему косинус, а не расстояние?', 'Длина строки зависит от того, сколько у слова соседей. Косинус смотрит только на направление, то есть на то, какие это соседи.']], [['Why the cosine and not the distance?', 'The length of a row depends on how many neighbours the word has. The cosine looks only at the direction, that is, at which neighbours they are.']], [['Nega masofa emas, kosinus?', 'Satr uzunligi so‘zning nechta qo‘shnisi borligiga bog‘liq. Kosinus faqat yo‘nalishga, ya’ni qaysi qo‘shnilar ekaniga qaraydi.']]],
    },
    lookup: {
      lk: [[['Где здесь умножение на one-hot?', R`Взять строку $r$ — то же самое, что умножить one-hot вектор на $E$: все слагаемые, кроме одного, равны нулю. Поэтому слой сразу берёт строку и не тратит время на нули.`]], [['Where is the multiplication by one-hot?', R`Taking the row $r$ is the same as multiplying a one-hot vector by $E$: all terms but one are zero. So the layer takes the row at once and spends no time on zeros.`]], [['One-hot ga ko‘paytirish qayerda?', R`$r$ satrni olish — one-hot vektorni $E$ ga ko‘paytirish bilan bir xil: bittadan boshqa barcha qo‘shiluvchilar nol. Shuning uchun qatlam satrni darhol oladi va nollarga vaqt sarflamaydi.`]]],
      ge: [[['Почему повторённое слово получило больший градиент?', 'Оно вошло в среднее дважды. Каждое вхождение добавляет свой вклад в одну и ту же строку.'], ['А строки остальных слов?', 'Их градиент — ноль, и обновлять их не нужно. На настоящем словаре это экономит почти всю работу.']], [['Why did the repeated word get a larger gradient?', 'It entered the mean twice. Every occurrence adds its contribution to the same row.'], ['What about the rows of the other words?', 'Their gradient is zero and they need no update. With a real vocabulary this saves almost all the work.']], [['Nega takrorlangan so‘z kattaroq gradiyent oldi?', 'U o‘rtachaga ikki marta kirgan. Har bir kirish o‘sha bitta satrga o‘z hissasini qo‘shadi.'], ['Qolgan so‘zlarning satrlari-chi?', 'Ularning gradiyenti nol, yangilash kerak emas. Haqiqiy lug‘atda bu deyarli butun ishni tejaydi.']]],
    },
    sgns: {
      sc: [[['Почему у слова два вектора?', R`Вектор $v$ — когда слово стоит в центре, вектор $u$ — когда оно сосед. С одним вектором слово сильнее всего притягивалось бы к самому себе, а рядом с собой слова стоят редко.`]], [['Why does a word have two vectors?', R`The vector $v$ is for the centre, the vector $u$ for a neighbour. With one vector a word would be pulled most strongly to itself, though words rarely stand next to themselves.`]], [['Nega so‘zning ikkita vektori bor?', R`$v$ vektor — so‘z markazda turganda, $u$ — qo‘shni bo‘lganda. Bitta vektor bo‘lsa, so‘z eng ko‘p o‘ziga tortilardi, holbuki so‘zlar o‘z yonida kam turadi.`]]],
      do: [[[R`Почему $\delta = \sigma(s) - t$ и для шума тоже?`, R`У соседа цель $t = 1$, у шума $t = 0$. Для соседа $\delta < 0$ — вектор притянется, для шума $\delta > 0$ — оттолкнётся. Формула одна.`]], [[R`Why is $\delta = \sigma(s) - t$ for the noise too?`, R`The target is $t = 1$ for the neighbour and $t = 0$ for the noise. For the neighbour $\delta < 0$ and the vector is pulled in, for the noise $\delta > 0$ and it is pushed away. The formula is the same.`]], [[R`Nega shovqin uchun ham $\delta = \sigma(s) - t$?`, R`Qo‘shnida maqsad $t = 1$, shovqinda $t = 0$. Qo‘shni uchun $\delta < 0$ — vektor tortiladi, shovqin uchun $\delta > 0$ — itariladi. Formula bitta.`]]],
      uu: [[[R`Какой $v$ брать при обновлении $u$?`, 'Старый — тот, с которым был прямой проход. Все градиенты взяты в одной точке, поэтому порядок обновления не важен.']], [[R`Which $v$ is used when updating $u$?`, 'The old one, from the forward pass. All gradients are taken at one point, so the order of the updates does not matter.']], [[R`$u$ ni yangilashda qaysi $v$ olinadi?`, 'Eskisi — to‘g‘ri yo‘ldagi. Barcha gradiyentlar bitta nuqtada olingan, shuning uchun yangilash tartibi muhim emas.']]],
    },
    cbow: {
      mn: [[['Теряется ли порядок слов?', 'Да. Среднее одинаково для «кот пьёт» и «пьёт кот». Отсюда и имя: continuous bag of words, непрерывный мешок слов.']], [['Is the word order lost?', 'Yes. The mean is the same for “cat drinks” and “drinks cat”. Hence the name: continuous bag of words.']], [['So‘zlar tartibi yo‘qoladimi?', 'Ha. «Mushuk ichadi» va «ichadi mushuk» uchun o‘rtacha bir xil. Nomi ham shundan: continuous bag of words — uzluksiz so‘zlar xaltasi.']]],
      pr: [[['Почему в больших словарях так не делают?', 'Знаменатель softmax складывает все слова словаря, а их могут быть сотни тысяч. Поэтому придумали отрицательные примеры и иерархический softmax.']], [['Why is this not done with large vocabularies?', 'The denominator of the softmax adds up all the words, and there may be hundreds of thousands of them. That is why negative samples and the hierarchical softmax were invented.']], [['Nega katta lug‘atlarda bunday qilinmaydi?', 'Softmax maxraji lug‘atdagi barcha so‘zlarni qo‘shadi, ular esa yuz minglab bo‘lishi mumkin. Shuning uchun manfiy misollar va ierarxik softmax o‘ylab topilgan.']]],
    },
    glove: {
      wt: [[['Зачем вес, если есть логарифм?', R`Логарифм сжимает большие числа, но пара, встреченная один раз, может быть случайной. Вес $f(X)$ делает её голос тише, а у пар чаще $x_{\max}$ голос не растёт выше 1.`]], [['Why a weight if there is a logarithm?', R`The logarithm squeezes large numbers, but a pair met once may be an accident. The weight $f(X)$ lowers its voice, and for pairs above $x_{\max}$ the voice does not grow past 1.`]], [['Logarifm bo‘lsa, vazn nega kerak?', R`Logarifm katta sonlarni siqadi, lekin bir marta uchragan juftlik tasodif bo‘lishi mumkin. $f(X)$ vazn uning ovozini pasaytiradi, $x_{\max}$ dan ko‘p uchragan juftliklarda esa ovoz 1 dan oshmaydi.`]]],
      er: [[['Для чего сдвиги $b$?', 'Они забирают на себя частоту самих слов. Тогда вектору остаётся объяснить только то, что особенного в этой паре.']], [['What are the biases $b$ for?', 'They take over the frequency of the words themselves. Then the vectors have to explain only what is special about the pair.']], [['$b$ siljishlar nima uchun?', 'Ular so‘zlarning o‘z chastotasini zimmasiga oladi. Shunda vektorlarga faqat shu juftlikning o‘ziga xosligini tushuntirish qoladi.']]],
    },
    sin: {
      pe: [[['Почему нельзя просто прибавить номер места?', 'Номер растёт без предела и на длинном тексте заглушил бы сам эмбеддинг. Синус и косинус всегда лежат между −1 и 1.']], [['Why not just add the place number?', 'The number grows without limit and would drown the embedding in a long text. Sine and cosine always lie between −1 and 1.']], [['Nega o‘rin raqamini shunchaki qo‘shib bo‘lmaydi?', 'Raqam cheksiz o‘sadi va uzun matnda embeddingning o‘zini bosib ketardi. Sinus va kosinus doim −1 va 1 orasida.']]],
      sh: [[['Откуда взялась разность?', R`Из формулы $\sin\alpha\sin\beta + \cos\alpha\cos\beta = \cos(\alpha - \beta)$. Сами места исчезли, остался сдвиг.`]], [['Where does the difference come from?', R`From $\sin\alpha\sin\beta + \cos\alpha\cos\beta = \cos(\alpha - \beta)$. The places themselves are gone, only the shift is left.`]], [['Ayirma qayerdan keldi?', R`$\sin\alpha\sin\beta + \cos\alpha\cos\beta = \cos(\alpha - \beta)$ formuladan. O‘rinlarning o‘zi yo‘qoldi, faqat siljish qoldi.`]]],
    },
    rope: {
      rq: [[['Почему поворот, а не сложение?', 'Поворот не меняет длину вектора: смысл слова не искажается. Место записано только в угле.']], [['Why a rotation and not a sum?', 'A rotation keeps the length of the vector, so the meaning is not distorted. The place is written only in the angle.']], [['Nega qo‘shish emas, burish?', 'Burish vektor uzunligini o‘zgartirmaydi: so‘z ma’nosi buzilmaydi. O‘rin faqat burchakda yozilgan.']]],
      sh: [[['Почему повёрнуты оба вектора, а важна разность углов?', 'Если повернуть оба вектора на один угол, произведение не изменится. Общий поворот сокращается, остаётся угол между местами.']], [['Why does only the difference of the angles matter if both vectors are rotated?', 'If both vectors are rotated by the same angle, the product does not change. The common rotation cancels, the angle between the places is left.']], [['Ikkala vektor burilgan bo‘lsa, nega burchaklar farqi muhim?', 'Ikkala vektor bir xil burchakka burilsa, ko‘paytma o‘zgarmaydi. Umumiy burish qisqaradi, o‘rinlar orasidagi burchak qoladi.']]],
    },
    sent: {
      po: [[['Что будет, если PAD не исключить?', 'Сумма та же, а делитель больше: вектор короткого текста станет короче. Косинус от этого не изменится, а скалярное произведение уменьшится. Если же у PAD свой ненулевой вектор, собьётся и направление.']], [['What if PAD is not excluded?', 'The sum is the same but the divisor is larger: the vector of a short text shrinks. The cosine does not change, but the dot product gets smaller. If PAD has a non-zero vector of its own, the direction is spoiled too.']], [['PAD chiqarib tashlanmasa nima bo‘ladi?', 'Yig‘indi o‘sha, bo‘luvchi kattaroq: qisqa matn vektori qisqaradi. Kosinus bundan o‘zgarmaydi, skalyar ko‘paytma esa kamayadi. Agar PAD ning o‘z nolmas vektori bo‘lsa, yo‘nalish ham buziladi.']]],
      be: [[['Как это работает на миллионе текстов?', 'Векторы текстов считают заранее и хранят в индексе. Для запроса считают один вектор и ищут ближайшие — обычно приближённо, чтобы не сравнивать со всеми.']], [['How does this work for a million texts?', 'The text vectors are computed beforehand and kept in an index. For a query one vector is computed and the closest ones are found, usually approximately, so as not to compare with all.']], [['Bu million matnda qanday ishlaydi?', 'Matn vektorlari oldindan hisoblanib, indeksda saqlanadi. So‘rov uchun bitta vektor hisoblanadi va eng yaqinlari topiladi — odatda taxminiy, hammasi bilan solishtirmaslik uchun.']]],
    },
    contrast: {
      sc: [[['Откуда берутся отрицательные примеры?', 'Из того же пакета. Ответ на чужой вопрос почти наверняка не подходит, поэтому размечать отдельные плохие пары не нужно.']], [['Where do the negative samples come from?', 'From the same batch. The answer to another question almost certainly does not fit, so there is no need to label bad pairs.']], [['Manfiy misollar qayerdan olinadi?', 'O‘sha paketning o‘zidan. Begona savolning javobi deyarli aniq mos kelmaydi, shuning uchun yomon juftlarni alohida belgilash shart emas.']]],
      pr: [[['Что делает температура?', R`Деление на $\tau < 1$ увеличивает разности, и softmax становится резче: модель внимательнее к самым похожим чужим парам. В CLIP температуру учат вместе с сетью.`]], [['What does the temperature do?', R`Dividing by $\tau < 1$ enlarges the differences and the softmax gets sharper: the model attends more to the most similar strangers. In CLIP the temperature is learned with the network.`]], [['Harorat nima qiladi?', R`$\tau < 1$ ga bo‘lish farqlarni kattalashtiradi va softmax keskinlashadi: model eng o‘xshash begona juftlarga ko‘proq e’tibor beradi. CLIP da harorat tarmoq bilan birga o‘qitiladi.`]]],
    },
  };

  const qaKind = (p) => (p.kind === 'pos' ? p.pos.mode : p.kind);
  function walkOf(p, lang) {
    const G = MC.embedderTrainer._pure;
    const i = ix(lang);
    const D = EM.dataOf(p);
    const S = G.statement(p, lang);
    const plan = new Map(G.plan(p, 'guided', lang).map((s) => [s.key, s]));
    const used = new Set();
    const qa = (base) => { const q = QA[qaKind(p)][base]; if (!q || used.has(base)) return []; used.add(base); return q[i].map(([x, ...a]) => ({ q: x, a })); };
    const steps = [{ id: 'given', phase: 'given', title: GIVEN[i], tex: [S.formula], text: [S.task].concat(S.extra || []), qa: [], round: [], keys: [], hl: null, gphase: D.steps[0].key }];
    const last = D.steps[D.steps.length - 1].key;
    D.steps.forEach((s) => {
      const st = plan.get(s.key);
      const ex = G.explain(p, s.key, lang);
      steps.push({
        id: s.key, phase: EM.trainable(p.kind) ? (s.ph === 'fw' && s.t > 0 && s.t === p[p.kind].steps ? 'check' : s.ph) : s.key === last ? 'check' : 'fw', title: st.title, tex: MC.embSheet.linesOf(p, s.key, lang).filter((l) => l.tex).map((l) => l.tex),
        text: [G.stepIntro(p, st, lang, 'guided')].concat(ex ? [ex] : []), qa: qa(s.base), round: [], keys: [s.key], hl: null, gphase: s.key,
      });
    });
    steps.forEach((x, k) => { x.n = k + 1; x.of = steps.length; });
    return { t: 0, count: steps.length, steps, table: null, arch: KIND[LG[i]][p.kind], nt: (v) => G.ntex(v, lang, 4), gv: (v) => G.ntex(v, lang, 8) };
  }
  const TXOF = (k) => {
    const P = EM.trainable(k) ? PH : PHF;
    return {
      ru: {
        about: (n, a) => 'Ваша задача целиком (' + a + ') — разбор из ' + n + ' ' + ruSteps(n) + '. Число шагов задают сами данные. Шаги, которые вы ещё не решили, закрыты.',
        aboutSolo: (n) => 'Каждый шаг — формулы для тетради, рисунок в этом состоянии и вопросы, которые обычно возникают. Всего шагов: ' + n + '.',
        phase: P[0], solve: SOLVE[0], printSub: (n) => 'Разбор из ' + n + ' ' + ruSteps(n) + ' · Математика по косточкам · тренажёр «Embedder»',
      },
      en: {
        about: (n, a) => 'Your whole problem (' + a + ') in ' + n + ' steps. The data set the number of steps. The steps you have not solved yet are closed.',
        aboutSolo: (n) => 'Every step has formulas for your notebook, the figure in this state and the questions that usually come up. Steps in total: ' + n + '.',
        phase: P[1], solve: SOLVE[1], printSub: (n) => 'Walkthrough in ' + n + ' steps · Math, bone by bone · practice “Embedder”',
      },
      uz: {
        about: (n, a) => 'Masalangiz to‘liq (' + a + ') — ' + n + ' qadamli tahlil. Qadamlar sonini ma’lumotlarning o‘zi belgilaydi. Hali yechmagan qadamlaringiz yopiq.',
        aboutSolo: (n) => 'Har bir qadamda daftar uchun formulalar, shu holatdagi rasm va odatda tug‘iladigan savollar bor. Jami qadamlar: ' + n + '.',
        phase: P[2], solve: SOLVE[2], printSub: (n) => n + ' qadamli tahlil · Matematika: mayda detallarigacha · «Embedder» mashqi',
      },
    };
  };
  EM.KINDS.forEach((k) => { WP.ADAPT[k] = { single: true, walkOf, views: () => MC.embViews, TX: TXOF(k), core: () => MC.embedderTrainer._pure }; });

  function mountPage() {
    const host = root.document && root.document.getElementById('em-walk');
    if (!host || host.childNodes.length) return;
    const G = MC.embedderTrainer._pure;
    const lang = MC.lang || 'ru';
    const bank = G.bankProblems(lang);
    const box = MC.h('div', {});
    let cur = (MC.storage.get('em-walk', null) || {}).k;
    if (!KEYS.some(([k]) => k === cur)) cur = 'sgns';
    let w = null;
    const seg = MC.h('div', { class: 'tr-seg tk-algs', role: 'radiogroup', 'aria-label': PICK[ix(lang)] }, KEYS.map(([k]) => {
      const b = MC.h('button', { type: 'button', role: 'radio', 'data-k': k }, SHORT[k][ix(lang)]);
      b.addEventListener('click', () => { cur = k; MC.storage.set('em-walk', { k }); draw(); });
      return b;
    }));
    function draw() {
      if (w && w.destroy) w.destroy();
      seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.k === cur)));
      const p = bank.find((q) => q.key === KEYS.find(([k]) => k === cur)[1]);
      w = WP.mount(p, { lang, G, solo: true, mode: 'guided', ask: MC.assistant && MC.assistant.ask ? (t) => MC.assistant.ask(t) : null });
      const b = MC.ui.button(SOLVE[ix(lang)], { small: true, icon: 'arrow' });
      b.addEventListener('click', () => { root.location.hash = 'share=' + G.encodeShare([p], 'train'); });
      box.replaceChildren(w.el, MC.h('p', { class: 'nn-wk-solve' }, b));
    }
    draw();
    host.append(seg, box);
  }
  MC.embWalk = { KEYS, QA, walkOf, mountPage, SHORT };
  if (root.document && MC.bus) MC.bus.on('pageready', mountPage);
})(typeof window !== 'undefined' ? window : globalThis);

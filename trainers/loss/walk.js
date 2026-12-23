/* =====================================================================================
 * Тренажёр «Функции потерь»: «Разбор по шагам» задачи (MC.nnWalkP, trainers/neural-net/walkp.js) и раздел #walk страницы.
 *
 *   walkOf(p, lang) — шаги для тетради: условие и по шагу на каждый шаг ленты, с формулами листа, пояснением и вопросами.
 * Число шагов задаёт сама задача. Рисунок шага — MC.lossViews.netSvg в состоянии после этого шага.
 * Раздел страницы: переключатель формата — задачи KEYS, без закрытых шагов.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const WP = MC.nnWalkP;
  const LS = MC.loss;
  const { ix, KIND } = MC.lossTexts;
  const R = String.raw;
  const LG = ['ru', 'en', 'uz'];
  const KEYS = [['right', 'ls-grow-right'], ['left', 'ls-grow-left'], ['reg', 'ls-reg-mse'], ['bin', 'ls-bin-bce'], ['versus', 'ls-versus-75'], ['multi', 'ls-multi-first'], ['dist', 'ls-dist-coin'], ['dice', 'ls-dice-two'], ['triplet', 'ls-triplet-pull']];
  const SHORT = { right: ['Рост вправо', 'Growth to the right', 'O‘ngga o‘sish'], left: ['Рост влево', 'Growth to the left', 'Chapga o‘sish'], reg: ['MSE', 'MSE', 'MSE'], bin: ['BCE', 'BCE', 'BCE'], versus: ['MSE и BCE', 'MSE and BCE', 'MSE va BCE'], multi: ['Softmax + CE', 'Softmax + CE', 'Softmax + CE'], dist: ['Энтропия и KL', 'Entropy and KL', 'Entropiya va KL'], dice: ['Dice', 'Dice', 'Dice'], triplet: ['Triplet', 'Triplet', 'Triplet'] };
  const ruSteps = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'шага' : 'шагов');
  const PH = [{ given: 'Условие', fw: 'Прямой проход', bw: 'Обратный проход', up: 'Обновление', check: 'Проверка' }, { given: 'Statement', fw: 'Forward pass', bw: 'Backward pass', up: 'Update', check: 'Check' }, { given: 'Shart', fw: 'To‘g‘ri yo‘l', bw: 'Teskari yo‘l', up: 'Yangilash', check: 'Tekshirish' }];
  const PHF = [{ given: 'Условие', fw: 'Расчёт', check: 'Итог' }, { given: 'Statement', fw: 'Computation', check: 'Result' }, { given: 'Shart', fw: 'Hisob', check: 'Natija' }];
  const GIVEN = ['Условие', 'The statement', 'Shart'];
  const SOLVE = ['Решать эту задачу в тренажёре', 'Solve this problem in the trainer', 'Bu masalani trenajyorda yechish'];
  const PICK = ['Формат', 'Format', 'Format'];

  /** Вопросы: формат → основа ключа шага → [[вопрос, ответ] × …] на трёх языках. */
  const QA = {
    grow: {
      ls: [[[R`Потери уже есть. Почему нельзя сразу сказать, куда двигать вес?`, R`Одно число говорит, насколько всё плохо, но не говорит, с какой стороны лучше. На двух склонах чаши потери могут быть одинаковыми, а двигаться нужно в разные стороны.`]], [[R`The loss is known. Why can we not say at once where to move the weight?`, R`One number tells how bad things are but not which side is better. On the two slopes of the bowl the loss may be the same, while the moves must be opposite.`]], [[R`Yo‘qotish ma’lum. Nega vaznni qayerga surishni darhol aytib bo‘lmaydi?`, R`Bitta son ishlar qanchalik yomonligini aytadi, qaysi tomon yaxshiroq ekanini esa aytmaydi. Kosaning ikki yonbag‘rida yo‘qotish bir xil bo‘lishi mumkin, surish esa turli tomonga kerak.`]]],
      df: [[[R`Можно ли взять $h$ отрицательным?`, R`Да. Тогда меняют знак и разность потерь, и сам сдвиг, а отношение остаётся почти тем же. Знак производной всегда относится к увеличению веса, а не к тому, куда вы сдвинули его для пробы.`], [R`Это уже шаг обучения?`, R`Нет. Сдвиг $h$ — измерение: посмотрели и вернулись. Вес изменится только на шаге обновления.`]], [[R`May $h$ be negative?`, R`Yes. Then both the difference of the losses and the shift change sign, and the quotient stays almost the same. The sign of the derivative always refers to increasing the weight, not to where you moved it for the probe.`], [R`Is this already a training step?`, R`No. The shift $h$ is a measurement: we looked and came back. The weight changes only at the update step.`]], [[R`$h$ ni manfiy olish mumkinmi?`, R`Ha. Unda yo‘qotishlar farqi ham, siljishning o‘zi ham ishorasini o‘zgartiradi, nisbat esa deyarli o‘sha qoladi. Hosila ishorasi doim vaznni oshirishga tegishli, sinov uchun qayerga surganingizga emas.`], [R`Bu o‘qitish qadamimi?`, R`Yo‘q. $h$ siljish — o‘lchash: qaradik va qaytdik. Vazn faqat yangilash qadamida o‘zgaradi.`]]],
      gr: [[[R`Производная минус — значит потери падают?`, R`Она говорит условно: если увеличить вес, потери упадут. Сам вес пока стоит на месте. И если его уменьшить, потери вырастут: сторона роста — слева.`], [R`Плюс — это всегда плохо, а минус — хорошо?`, R`Нет. Знак — только указатель стороны. На любом склоне можно спуститься, если пойти против знака.`]], [[R`The derivative is negative. Does it mean the loss is falling?`, R`It is conditional: if the weight is increased, the loss goes down. The weight itself stays where it is. And if it is decreased, the loss goes up: the side of growth is on the left.`], [R`Is plus always bad and minus good?`, R`No. The sign only points to a side. You can go down any slope if you go against the sign.`]], [[R`Hosila manfiy — yo‘qotish kamayyaptimi?`, R`U shartli aytadi: vazn oshirilsa, yo‘qotish kamayadi. Vaznning o‘zi hali joyida turibdi. Kamaytirilsa, yo‘qotish oshadi: o‘sish tomoni chapda.`], [R`Plyus doim yomon, minus yaxshimi?`, R`Yo‘q. Ishora — faqat tomon ko‘rsatkichi. Ishoraga qarshi yurilsa, har qanday yonbag‘irdan tushish mumkin.`]]],
      uw: [[[R`Почему нет проверки «если градиент плюс, то вычесть, иначе прибавить»?`, R`Она уже внутри формулы. При $g < 0$ сдвиг $-\eta g$ положителен, при $g > 0$ — отрицателен. Программа с проверкой и без неё даёт одни и те же числа.`]], [[R`Why is there no check “if the gradient is positive subtract, otherwise add”?`, R`It is already inside the formula. With $g < 0$ the shift $-\eta g$ is positive, with $g > 0$ it is negative. A program with the check and one without it give the same numbers.`]], [[R`Nega «gradiyent musbat bo‘lsa ayir, aks holda qo‘sh» tekshiruvi yo‘q?`, R`U formulaning ichida. $g < 0$ da $-\eta g$ siljish musbat, $g > 0$ da manfiy. Tekshiruvli va tekshiruvsiz dastur bir xil sonlarni beradi.`]]],
      dl: [[[R`Почему обещание производной не сбылось точно?`, R`Производная — это скорость в одной точке. Пока вес идёт к минимуму, наклон уменьшается, и потери падают медленнее обещанного. Чем короче шаг, тем точнее прогноз.`]], [[R`Why did the promise of the derivative not come true exactly?`, R`The derivative is the rate at one point. While the weight moves to the minimum, the slope decreases and the loss falls slower than promised. The shorter the step, the better the forecast.`]], [[R`Nega hosila va’dasi aniq bajarilmadi?`, R`Hosila — bitta nuqtadagi tezlik. Vazn minimumga borar ekan, qiyalik kamayadi va yo‘qotish va’da qilingandan sekinroq tushadi. Qadam qancha qisqa bo‘lsa, bashorat shuncha aniq.`]]],
    },
    reg: {
      er: [[[R`Почему ответ минус правильный, а не наоборот?`, R`Для квадрата и модуля сами потери не изменятся, но поменяется знак сигнала, и его пришлось бы исправлять дальше. С $e = \hat y - y$ плюс значит «завысили», и ответ нужно уменьшить.`]], [[R`Why the answer minus the right one and not the other way round?`, R`For the square and the absolute value the loss itself does not change, but the sign of the signal does, and it would have to be fixed later. With $e = \hat y - y$ a plus means “too high”, so the answer must be decreased.`]], [[R`Nega javob minus to‘g‘risi, aksincha emas?`, R`Kvadrat va modul uchun yo‘qotishning o‘zi o‘zgarmaydi, lekin signal ishorasi o‘zgaradi va uni keyin tuzatish kerak bo‘lardi. $e = \hat y - y$ da plyus «baland» degani, javobni kamaytirish kerak.`]]],
      do: [[[R`Откуда двойка и деление на число примеров?`, R`Двойка — из производной квадрата, деление — из среднего. Их часто прячут в темп обучения, поэтому в разных учебниках градиент отличается множителем.`]], [[R`Where do the two and the division by the number of examples come from?`, R`The two comes from the derivative of the square, the division from the mean. They are often hidden in the learning rate, so the gradient differs by a factor in different textbooks.`]], [[R`Ikki va misollar soniga bo‘lish qayerdan?`, R`Ikki — kvadrat hosilasidan, bo‘lish — o‘rtachadan. Ular ko‘pincha o‘qitish tezligiga yashiriladi, shuning uchun turli darsliklarda gradiyent ko‘paytuvchi bilan farq qiladi.`]]],
      gw: [[[R`Почему сигнал умножается на вход $x$?`, R`Вес действует на ответ через вход: чем больше $x$, тем сильнее отзовётся ответ на тот же сдвиг веса. При $x = 0$ вес на этот пример не влияет совсем.`]], [[R`Why is the signal multiplied by the input $x$?`, R`The weight acts on the answer through the input: the larger $x$ is, the stronger the answer reacts to the same shift of the weight. With $x = 0$ the weight does not affect this example at all.`]], [[R`Nega signal $x$ kirishga ko‘paytiriladi?`, R`Vazn javobga kirish orqali ta’sir qiladi: $x$ qancha katta bo‘lsa, javob vaznning o‘sha siljishiga shuncha kuchli javob beradi. $x = 0$ da vazn bu misolga umuman ta’sir qilmaydi.`]]],
    },
    bin: {
      ls: [[[R`Почему логарифм, а не просто $1 - a$?`, R`Логарифм наказывает уверенную ошибку почти без предела: при $a \to 0$ потери $-\ln a$ растут бесконечно. У $1 - a$ штраф никогда не больше единицы, и сигнал на краю сигмоиды гаснет.`]], [[R`Why a logarithm and not just $1 - a$?`, R`The logarithm punishes a confident error almost without limit: as $a \to 0$, the loss $-\ln a$ grows to infinity. With $1 - a$ the penalty never exceeds one, and the signal fades at the edge of the sigmoid.`]], [[R`Nega shunchaki $1 - a$ emas, logarifm?`, R`Logarifm ishonchli xatoni deyarli cheksiz jazolaydi: $a \to 0$ da $-\ln a$ yo‘qotish cheksiz o‘sadi. $1 - a$ da jarima birdan oshmaydi va sigmoida chetida signal so‘nadi.`]]],
      do: [[[R`Куда делась производная сигмоиды?`, R`Сократилась. Производная потерь по $a$ содержит $a(1 - a)$ в знаменателе, а производная сигмоиды — в числителе. Осталось $a - y$: ответ минус цель.`]], [[R`Where did the derivative of the sigmoid go?`, R`It cancelled. The derivative of the loss with respect to $a$ has $a(1 - a)$ in the denominator, and the derivative of the sigmoid has it in the numerator. What is left is $a - y$: the answer minus the target.`]], [[R`Sigmoida hosilasi qayerga ketdi?`, R`Qisqardi. Yo‘qotishning $a$ bo‘yicha hosilasi maxrajida $a(1 - a)$ bor, sigmoida hosilasi esa suratda. $a - y$ qoldi: javob minus maqsad.`]]],
    },
    versus: {
      lv: [[[R`Какие потери «правильнее»: у BCE число больше?`, R`Сравнивать их между собой нельзя, это разные мерки. Важно другое: какой сигнал они посылают весам.`]], [[R`Which loss is “more right” if that of BCE is larger?`, R`They cannot be compared with each other, these are different yardsticks. What matters is the signal they send to the weights.`]], [[R`BCE soni kattaroq bo‘lsa, qaysi yo‘qotish «to‘g‘riroq»?`, R`Ularni o‘zaro solishtirib bo‘lmaydi, bular turli o‘lchovlar. Muhimi — ular vaznlarga qanday signal yuborishi.`]]],
      gz: [[[R`Градиент MSE ошибается?`, R`Нет. Знак у обоих верный. Просто на плоском краю сигмоиды он умножен на почти ноль, и шаг получается крошечным.`]], [[R`Is the gradient of MSE wrong?`, R`No. Both have the right sign. It is just multiplied by almost zero at the flat edge of the sigmoid, and the step is tiny.`]], [[R`MSE gradiyenti xatomi?`, R`Yo‘q. Ikkalasining ishorasi to‘g‘ri. Faqat sigmoidaning yassi chetida u deyarli nolga ko‘paytirilgan va qadam juda kichik chiqadi.`]]],
      cp: [[[R`Нельзя ли просто увеличить $\eta$ для MSE?`, R`Тогда шаг станет огромным там, где сигмоида крутая: отношение сигналов меняется от точки к точке. Один множитель это не исправит.`]], [[R`Could we just increase $\eta$ for MSE?`, R`Then the step becomes huge where the sigmoid is steep: the ratio of the signals changes from point to point. A single factor does not fix it.`]], [[R`MSE uchun $\eta$ ni shunchaki oshirib bo‘lmaydimi?`, R`Unda sigmoida tik joyda qadam juda katta bo‘lib ketadi: signallar nisbati nuqtadan nuqtaga o‘zgaradi. Bitta ko‘paytuvchi buni tuzatmaydi.`]]],
    },
    multi: {
      ls: [[[R`Почему в потери входит только вероятность правильного класса?`, R`Остальные участвуют через softmax: сумма вероятностей равна 1, поэтому рост чужих вероятностей уменьшает правильную.`]], [[R`Why does only the probability of the right class enter the loss?`, R`The others take part through the softmax: the probabilities sum to 1, so when the others grow the right one shrinks.`]], [[R`Nega yo‘qotishga faqat to‘g‘ri sinf ehtimolligi kiradi?`, R`Qolganlari softmax orqali qatnashadi: ehtimolliklar yig‘indisi 1, shuning uchun boshqalarining o‘sishi to‘g‘risini kamaytiradi.`]]],
      do: [[[R`Чему равна сумма всех $\delta_k$?`, R`Нулю: сумма вероятностей равна 1 и сумма целей равна 1. Сколько прибавили правильному классу, столько же вместе отняли у остальных.`]], [[R`What is the sum of all $\delta_k$?`, R`Zero: the probabilities sum to 1 and so do the targets. As much as the right class gains, the others lose together.`]], [[R`Barcha $\delta_k$ yig‘indisi nechaga teng?`, R`Nolga: ehtimolliklar yig‘indisi 1, maqsadlar yig‘indisi ham 1. To‘g‘ri sinfga qancha qo‘shilsa, qolganlaridan birgalikda shuncha olinadi.`]]],
    },
    dist: {
      en: [[[R`Почему вероятность умножается на логарифм?`, R`Логарифм — неожиданность одного исхода, вероятность — как часто он случается. Произведение — вклад исхода в среднюю неожиданность.`]], [[R`Why is the probability multiplied by the logarithm?`, R`The logarithm is the surprise of one outcome, the probability is how often it happens. The product is the contribution of the outcome to the mean surprise.`]], [[R`Nega ehtimollik logarifmga ko‘paytiriladi?`, R`Logarifm — bitta natijaning kutilmaganligi, ehtimollik — u qanchalik tez-tez bo‘lishi. Ko‘paytma — natijaning o‘rtacha kutilmaganlikka hissasi.`]]],
      kl: [[[R`Могут ли потери быть нулевыми?`, R`KL — да, когда модель угадала распределение. Перекрёстная энтропия — нет, если в данных есть случайность: ниже $H(p)$ она не опустится.`]], [[R`Can the loss be zero?`, R`KL can, when the model has guessed the distribution. Cross-entropy cannot if the data are random: it never goes below $H(p)$.`]], [[R`Yo‘qotish nol bo‘lishi mumkinmi?`, R`KL — ha, model taqsimotni topganda. Kross-entropiya — yo‘q, agar ma’lumotda tasodifiylik bo‘lsa: u $H(p)$ dan pastga tushmaydi.`]]],
      kr: [[[R`Почему в обратную сторону другое число?`, R`Усредняют по другим весам: сначала по $p$, теперь по $q$. Поэтому KL — не расстояние: у расстояния туда и обратно одинаково.`]], [[R`Why is the number different the other way round?`, R`The mean is taken with other weights: first $p$, now $q$. So KL is not a distance: a distance is the same both ways.`]], [[R`Nega teskari tomonda boshqa son?`, R`O‘rtacha boshqa vaznlar bilan olinadi: avval $p$, endi $q$. Shuning uchun KL — masofa emas: masofa borib-kelishda bir xil.`]]],
    },
    dice: {
      ov: [[[R`Почему пиксели фона не видны в числителе?`, R`Они умножены на метку 0. Верно найденный фон не прибавляет очков — поэтому ответ «всё фон» не выглядит хорошим.`]], [[R`Why are the background pixels not in the numerator?`, R`They are multiplied by the label 0. Background found correctly adds no points, so the answer “all background” does not look good.`]], [[R`Nega fon piksellari suratda ko‘rinmaydi?`, R`Ular 0 belgiga ko‘paytirilgan. To‘g‘ri topilgan fon ball qo‘shmaydi — shuning uchun «hammasi fon» javobi yaxshi ko‘rinmaydi.`]]],
      do: [[[R`Почему сигнал пикселя зависит от остальных?`, R`Все они входят в общие $I$ и $S$. Изменился один пиксель — изменился знаменатель, а с ним и доля каждого.`]], [[R`Why does the signal of a pixel depend on the others?`, R`They all enter the common $I$ and $S$. If one pixel changes, the denominator changes, and with it the share of each.`]], [[R`Nega piksel signali qolganlariga bog‘liq?`, R`Hammasi umumiy $I$ va $S$ ga kiradi. Bitta piksel o‘zgarsa, maxraj, u bilan har birining ulushi ham o‘zgaradi.`]]],
    },
    triplet: {
      ls: [[[R`Зачем зазор?`, R`Без него годилось бы решение, где все векторы совпали: оба расстояния нулевые, потери нулевые, а толку нет.`]], [[R`What is the margin for?`, R`Without it a solution where all vectors coincide would do: both distances are zero, the loss is zero, and it is useless.`]], [[R`Zaxira nima uchun?`, R`Usiz barcha vektorlar ustma-ust tushgan yechim ham yarardi: ikkala masofa nol, yo‘qotish nol, foydasi esa yo‘q.`]]],
      gv: [[[R`Почему у якоря два слагаемых?`, R`Он стоит в обоих расстояниях: одно тянет его к похожему, другое отталкивает от чужого. Сигналы складываются.`]], [[R`Why does the anchor have two terms?`, R`It stands in both distances: one pulls it to the positive, the other pushes it away from the negative. The signals add up.`]], [[R`Nega langarda ikki qo‘shiluvchi bor?`, R`U ikkala masofada turadi: biri o‘xshashga tortadi, ikkinchisi begonadan itaradi. Signallar qo‘shiladi.`]]],
    },
  };

  function walkOf(p, lang) {
    const G = MC.lossTrainer._pure;
    const i = ix(lang);
    const D = LS.dataOf(p);
    const S = G.statement(p, lang);
    const plan = new Map(G.plan(p, 'guided', lang).map((s) => [s.key, s]));
    const used = new Set();
    const qa = (base) => { const q = QA[p.kind][base]; if (!q || used.has(base)) return []; used.add(base); return q[i].map(([x, ...a]) => ({ q: x, a })); };
    const steps = [{ id: 'given', phase: 'given', title: GIVEN[i], tex: [S.formula], text: [S.task].concat(S.extra || []), qa: [], round: [], keys: [], hl: null, gphase: D.steps[0].key }];
    const last = D.steps[D.steps.length - 1].key;
    D.steps.forEach((s) => {
      const st = plan.get(s.key);
      const ex = G.explain(p, s.key, lang);
      steps.push({
        id: s.key, phase: LS.trainable(p.kind) ? (s.ph === 'fw' && s.t > 0 && s.t === p[p.kind].steps ? 'check' : s.ph) : s.key === last ? 'check' : 'fw', title: st.title, tex: MC.lossSheet.linesOf(p, s.key, lang).filter((l) => l.tex).map((l) => l.tex),
        text: [G.stepIntro(p, st, lang, 'guided')].concat(ex ? [ex] : []), qa: qa(s.base), round: [], keys: [s.key], hl: null, gphase: s.key,
      });
    });
    steps.forEach((x, k) => { x.n = k + 1; x.of = steps.length; });
    return { t: 0, count: steps.length, steps, table: null, arch: KIND[LG[i]][p.kind], nt: (v) => G.ntex(v, lang, 4), gv: (v) => G.ntex(v, lang, 8) };
  }
  const TXOF = (k) => {
    const P = LS.trainable(k) ? PH : PHF;
    return {
      ru: {
        about: (n, a) => 'Ваша задача целиком (' + a + ') — разбор из ' + n + ' ' + ruSteps(n) + '. Число шагов задают сами данные. Шаги, которые вы ещё не решили, закрыты.',
        aboutSolo: (n) => 'Каждый шаг — формулы для тетради, рисунок в этом состоянии и вопросы, которые обычно возникают. Всего шагов: ' + n + '.',
        phase: P[0], solve: SOLVE[0], printSub: (n) => 'Разбор из ' + n + ' ' + ruSteps(n) + ' · Математика по косточкам · тренажёр «Функции потерь»',
      },
      en: {
        about: (n, a) => 'Your whole problem (' + a + ') in ' + n + ' steps. The data set the number of steps. The steps you have not solved yet are closed.',
        aboutSolo: (n) => 'Every step has formulas for your notebook, the figure in this state and the questions that usually come up. Steps in total: ' + n + '.',
        phase: P[1], solve: SOLVE[1], printSub: (n) => 'Walkthrough in ' + n + ' steps · Math, bone by bone · practice “Loss functions”',
      },
      uz: {
        about: (n, a) => 'Masalangiz to‘liq (' + a + ') — ' + n + ' qadamli tahlil. Qadamlar sonini ma’lumotlarning o‘zi belgilaydi. Hali yechmagan qadamlaringiz yopiq.',
        aboutSolo: (n) => 'Har bir qadamda daftar uchun formulalar, shu holatdagi rasm va odatda tug‘iladigan savollar bor. Jami qadamlar: ' + n + '.',
        phase: P[2], solve: SOLVE[2], printSub: (n) => n + ' qadamli tahlil · Matematika: mayda detallarigacha · «Yo‘qotish funksiyalari» mashqi',
      },
    };
  };
  LS.KINDS.forEach((k) => { WP.ADAPT[k] = { single: true, walkOf, views: () => MC.lossViews, TX: TXOF(k), core: () => MC.lossTrainer._pure }; });

  function mountPage() {
    const host = root.document && root.document.getElementById('ls-walk');
    if (!host || host.childNodes.length) return;
    const G = MC.lossTrainer._pure;
    const lang = MC.lang || 'ru';
    const bank = G.bankProblems(lang);
    const box = MC.h('div', {});
    let cur = (MC.storage.get('ls-walk', null) || {}).k;
    if (!KEYS.some(([k]) => k === cur)) cur = 'left';
    let w = null;
    const seg = MC.h('div', { class: 'tr-seg tk-algs', role: 'radiogroup', 'aria-label': PICK[ix(lang)] }, KEYS.map(([k]) => {
      const b = MC.h('button', { type: 'button', role: 'radio', 'data-k': k }, SHORT[k][ix(lang)]);
      b.addEventListener('click', () => { cur = k; MC.storage.set('ls-walk', { k }); draw(); });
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
  MC.lossWalk = { KEYS, QA, walkOf, mountPage, SHORT };
  if (root.document && MC.bus) MC.bus.on('pageready', mountPage);
})(typeof window !== 'undefined' ? window : globalThis);

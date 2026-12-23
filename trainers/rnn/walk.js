/* =====================================================================================
 * Тренажёр «Рекуррентная сеть» — «Разбор по шагам — как в тетради» (MC.rnnWalk).
 *
 * walkOf(p, lang, n, K) раскладывает шаг обучения n задачи на страницы тетради: условие → по шагу на каждый шаг времени
 * вперёд → ответ → потери → δ° выхода и градиенты V, c → по шагу на каждый шаг времени назад (∂L/∂h_t и δ_t) → сбор
 * градиентов U, W, b по времени → обрезка (если есть) → обновление → проверка. Число шагов задаёт длина последовательности.
 * Интерфейс (виды, печать, закрытые шаги) — общий: trainers/neural-net/walkp.js, адаптер ADAPT.rnn.
 * Раздел страницы #walk (<div id="rn-walk">) — тот же разбор сети задачи KEY набора, открытый целиком.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const A = MC.nnArch.rnn;
  const WP = MC.nnWalkP;
  const R = String.raw;
  const KEY = 'rn-first-t2';
  const KEYS = { rnn: KEY, lstm: 'ls-first-t2', gru: 'gr-first-t2' };
  const ruSteps = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'шага' : 'шагов');
  const TX = {
    ru: {
      about: (n, arch) => 'Ваша задача целиком: сеть ' + arch + ', один шаг обучения — ' + n + ' ' + ruSteps(n) + '. Чем длиннее последовательность, тем больше шагов: каждый шаг времени проходится дважды — вперёд и назад. Шаги, которые вы ещё не решили, закрыты.',
      cell: 'Ячейка',
      aboutSolo: (n, arch) => 'Сеть ' + arch + ', один шаг обучения — ' + n + ' ' + ruSteps(n) + '. Возьмите тетрадь и пройдите их по порядку: каждое следующее число получается из уже записанных.',
      printSub: (n) => 'Разбор из ' + n + ' ' + ruSteps(n) + ' · Математика по косточкам · тренажёр «Рекуррентная сеть»',
      askText: (k, n, t) => 'Объясни шаг ' + k + ' из ' + n + ' («' + t + '») разбора рекуррентной сети: откуда каждое число и почему так.',
      solve: 'Решить эту сеть в тренажёре',
      tGiven: 'Условие и обозначения', tCell: (t) => 'Прямой проход: шаг времени ' + t, tOut: 'Прямой проход: ответ сети', tLoss: 'Считаем ошибку', tDo: 'Ошибка выхода δ°', tGv: 'Градиенты выходного слоя',
      tBack: (t) => 'Назад во времени: шаг ' + t, tG: { U: 'Градиент весов входа: сумма по времени', W: 'Градиент весов памяти: сумма по времени', b: 'Градиент сдвига: сумма по времени' }, tClip: 'Обрезка градиента', tUv: 'Обновление: выходной слой', tUh: 'Обновление: ячейка', tCheck: 'Проверка: та же последовательность, новые параметры',
      pGiven: (T, all) => R`Последовательность из ${T} шагов. На каждом шаге ячейка берёт новый вход $\mathbf x_t$ и свою память $\mathbf h_{t-1}$. Параметры $U$, $W$, $\mathbf b$ — одни на все шаги. ` + (all ? 'Ответ сеть даёт на каждом шаге.' : 'Ответ читаем один раз — после последнего шага.'),
      pFirst: R`Предыдущего шага нет, поэтому место памяти занимает начальное состояние $\mathbf h_0$ из условия.`, pCell: (t) => R`Формула та же, что на шаге ${t - 1}: поменялись вход и память. В память теперь подставляем только что найденное $\mathbf h_{${t - 1}}$.`,
      pKeep: R`Запишите $\mathbf z_t$ и $\mathbf h_t$: состояние пойдёт в следующий шаг, а на обратном пути понадобятся оба.`,
      pOut: 'Ответ — обычный линейный слой от состояния, при необходимости с сигмоидой или softmax. Память наружу не видна, видно только его.', pLoss: 'Прямой проход закончен: сравниваем ответ с правильным.', pLossAll: 'Потери последовательности — сумма потерь тех шагов, где есть ответ.',
      pDo: R`$\delta^{\circ} = \partial L/\partial o$ — с этого числа начинается обратный путь.`, pGv: R`Вес $v$ умножается на состояние, поэтому его градиент — $\delta^{\circ}$ на это состояние; при нескольких ответах вклады складываются.`,
      pLast: 'Последний шаг времени: будущего нет, ошибка приходит только через ответ.', pNext: 'Ответа на этом шаге нет: ошибка приходит только из будущего — через следующее состояние.', pBoth: 'Два пути: через ответ этого шага и через следующее состояние. Вклады складываются.',
      pD: R`Умножаем на производную активации — получается $\delta_t = \partial L/\partial z_t$. Каждый шаг назад — ещё один множитель $w\,\varphi'(z)$, поэтому ошибка обычно тает.`,
      pG: { U: R`Один и тот же вес $U$ работал на каждом шаге времени. Его градиент — сумма вкладов $\delta_t x_t^{\mathsf T}$ всех шагов.`, W: R`Вес памяти на шаге $t$ умножался на $h_{t-1}$, поэтому вклад шага — $\delta_t h_{t-1}^{\mathsf T}$. Вклад первого шага равен нулю, если $h_0 = 0$.`, b: R`Сдвиг входит с множителем $1$: его градиент — просто сумма всех $\delta_t$.` },
      pClip: (cut) => (cut ? 'Норма всех градиентов больше порога: умножаем их все на один множитель κ < 1. Направление не меняется, шаг становится короче.' : 'Норма не больше порога: обрезать нечего, κ = 1.'),
      pUp: R`Каждый параметр сдвигаем против градиента: $\theta + (-\eta\,\partial L/\partial\theta)$.`, pUpC: 'Меняется одна ячейка — значит, сразу все шаги времени.',
      pCheck: (down, pred, far) => 'Прогоняем ту же последовательность ещё раз. Потери ' + (down ? 'уменьшились' : 'не уменьшились — шаг η слишком велик для этой точки') + R`. Прогноз по градиенту: $\Delta L \approx ` + pred + '$.' + (far ? ' Он считает, что наклон по пути не меняется; шаг здесь большой, поэтому прогноз заметно расходится с настоящим изменением.' : ''),
      q: {
        shared: ['Почему веса одни на все шаги?', 'Сеть — это одна ячейка, которую применяют раз за разом. Поэтому она умеет обрабатывать последовательность любой длины, а параметров у неё не становится больше.'],
        old: ['Почему для $\\delta_t$ берём старые веса?', 'Все производные считаются в одной точке — на весах прямого прохода. Новые веса появятся только на обновлении.'],
        sign: ['Что означает знак $\\delta^{\\circ}$?', 'Если $\\delta^{\\circ} < 0$, увеличение $o$ уменьшает потери; если $\\delta^{\\circ} > 0$ — увеличивает. Модуль показывает, насколько сильно.'],
        h0: ['Что будет, если $h_0 \\ne 0$?', 'Тогда память есть уже на первом шаге, и у $W$ появляется вклад первого шага $\\delta_1 h_0^{\\mathsf T}$. Само $h_0$ тоже можно обучать: $\\partial L/\\partial h_0 = W^{\\mathsf T}\\delta_1$.'],
        order: ['Можно ли посчитать шаги времени не по порядку?', 'Нет. $h_t$ нужен для $h_{t+1}$, поэтому вперёд идём слева направо. Назад — наоборот: $\\delta_t$ нужен для $\\delta_{t-1}$.'],
        fade: ['Почему градиент затухает?', 'На пути в прошлое ошибка раз за разом умножается на $w\\,\\varphi\'(z)$. Если модуль меньше 1, через много шагов остаётся почти ноль; если больше 1 — ошибка взрывается.'],
        two: ['Почему вклады складываются?', 'Состояние влияет на потери двумя путями. Цепное правило для нескольких путей: производные по путям складываются.'],
        sum: ['Почему градиент — сумма, а не последнее значение?', 'Вес использован несколько раз. Сдвинув его, мы сдвигаем все шаги времени сразу, и каждый меняет потери. Забыть слагаемое — самая частая ошибка в BPTT.'],
        clip: ['Зачем обрезать градиент?', 'Если градиент взорвался, один шаг может унести параметры очень далеко. Обрезка по норме ограничивает длину шага, сохраняя направление.'],
      },
    },
    en: {
      about: (n, arch) => 'Your whole problem: the network ' + arch + ', one training step — ' + n + ' steps. The longer the sequence, the more steps: every time step is passed twice, forward and back. Steps you have not solved yet are closed.',
      cell: 'The cell',
      aboutSolo: (n, arch) => 'The network ' + arch + ', one training step — ' + n + ' steps. Take a notebook and go through them in order: every next number comes from those already written.',
      printSub: (n) => 'Walkthrough in ' + n + ' steps · Math, bone by bone · the “Recurrent network” trainer',
      askText: (k, n, t) => 'Explain step ' + k + ' of ' + n + ' (“' + t + '”) of the walkthrough of a recurrent network: where every number comes from and why.',
      solve: 'Solve this network in the trainer',
      tGiven: 'Given and notation', tCell: (t) => 'Forward pass: time step ' + t, tOut: 'Forward pass: the network’s answer', tLoss: 'Computing the loss', tDo: 'The output error δ°', tGv: 'Gradients of the output layer',
      tBack: (t) => 'Back in time: step ' + t, tG: { U: 'The gradient of the input weights: a sum over time', W: 'The gradient of the memory weights: a sum over time', b: 'The gradient of the bias: a sum over time' }, tClip: 'Gradient clipping', tUv: 'Update: the output layer', tUh: 'Update: the cell', tCheck: 'Check: the same sequence, new parameters',
      pGiven: (T, all) => R`A sequence of ${T} steps. At every step the cell takes the new input $\mathbf x_t$ and its memory $\mathbf h_{t-1}$. The parameters $U$, $W$, $\mathbf b$ are the same for all steps. ` + (all ? 'The network answers at every step.' : 'The answer is read once — after the last step.'),
      pFirst: R`There is no previous step, so the initial state $\mathbf h_0$ from the problem takes the place of the memory.`, pCell: (t) => R`The formula is the same as at step ${t - 1}: only the input and the memory changed. The memory is now the state $\mathbf h_{${t - 1}}$ we have just found.`,
      pKeep: R`Write down $\mathbf z_t$ and $\mathbf h_t$: the state goes to the next step, and the way back needs both.`,
      pOut: 'The answer is an ordinary linear layer on top of the state, with a sigmoid or softmax if needed. The memory is not visible outside, only the answer is.', pLoss: 'The forward pass is done: we compare the answer with the correct one.', pLossAll: 'The loss of the sequence is the sum of the losses of the steps that have an answer.',
      pDo: R`$\delta^{\circ} = \partial L/\partial o$ — the way back starts from this number.`, pGv: R`The weight $v$ is multiplied by the state, so its gradient is $\delta^{\circ}$ times that state; with several answers the contributions add up.`,
      pLast: 'The last time step: there is no future, the error comes only through the answer.', pNext: 'There is no answer at this step: the error comes only from the future — through the next state.', pBoth: 'Two paths: through the answer of this step and through the next state. The contributions add up.',
      pD: R`Multiply by the derivative of the activation to get $\delta_t = \partial L/\partial z_t$. Every step back is one more factor $w\,\varphi'(z)$, so the error usually fades.`,
      pG: { U: R`The same weight $U$ worked at every time step. Its gradient is the sum of the contributions $\delta_t x_t^{\mathsf T}$ of all steps.`, W: R`At step $t$ the memory weight was multiplied by $h_{t-1}$, so the contribution of the step is $\delta_t h_{t-1}^{\mathsf T}$. The contribution of the first step is zero if $h_0 = 0$.`, b: R`The bias enters with the factor $1$: its gradient is simply the sum of all $\delta_t$.` },
      pClip: (cut) => (cut ? 'The norm of all gradients exceeds the threshold: we multiply them all by one factor κ < 1. The direction does not change, the step becomes shorter.' : 'The norm does not exceed the threshold: nothing to clip, κ = 1.'),
      pUp: R`Every parameter moves against its gradient: $\theta + (-\eta\,\partial L/\partial\theta)$.`, pUpC: 'One cell changes — and so do all time steps at once.',
      pCheck: (down, pred, far) => 'We run the same sequence once more. The loss ' + (down ? 'went down' : 'did not go down — the step η is too big at this point') + R`. The gradient forecast: $\Delta L \approx ` + pred + '$.' + (far ? ' It assumes that the slope stays the same along the way; the step here is large, so the forecast differs noticeably from the real change.' : ''),
      q: {
        shared: ['Why are the weights the same for all steps?', 'The network is one cell applied again and again. That is why it can process a sequence of any length without getting more parameters.'],
        old: ['Why does $\\delta_t$ use the old weights?', 'All derivatives are taken at one point — at the weights of the forward pass. The new weights appear only at the update.'],
        sign: ['What does the sign of $\\delta^{\\circ}$ mean?', 'If $\\delta^{\\circ} < 0$, increasing $o$ decreases the loss; if $\\delta^{\\circ} > 0$, it increases the loss. The absolute value says how strongly.'],
        h0: ['What if $h_0 \\ne 0$?', 'Then there is memory already at the first step, and $W$ gets the contribution of the first step $\\delta_1 h_0^{\\mathsf T}$. The state $h_0$ itself can be trained too: $\\partial L/\\partial h_0 = W^{\\mathsf T}\\delta_1$.'],
        order: ['Can the time steps be computed in another order?', 'No. $h_t$ is needed for $h_{t+1}$, so forward we go left to right. Backward it is the other way round: $\\delta_t$ is needed for $\\delta_{t-1}$.'],
        fade: ['Why does the gradient vanish?', 'On its way into the past the error is multiplied by $w\\,\\varphi\'(z)$ again and again. If the absolute value is below 1, almost nothing is left after many steps; if it is above 1, the error explodes.'],
        two: ['Why do the contributions add up?', 'The state affects the loss along two paths. The chain rule for several paths: the derivatives along the paths are added.'],
        sum: ['Why is the gradient a sum and not the last value?', 'The weight is used several times. Moving it moves all time steps at once, and each of them changes the loss. Forgetting a term is the most common mistake in BPTT.'],
        clip: ['Why clip the gradient?', 'If the gradient explodes, a single step can throw the parameters very far. Clipping by norm limits the length of the step and keeps its direction.'],
      },
    },
    uz: {
      about: (n, arch) => 'Masalangiz to‘liq: ' + arch + ' tarmoq, bitta o‘qitish qadami — ' + n + ' qadam. Ketma-ketlik qancha uzun bo‘lsa, qadamlar shuncha ko‘p: har bir vaqt qadami ikki marta — oldinga va orqaga — o‘tiladi. Siz hali yechmagan qadamlar yopiq.',
      cell: 'Yacheyka',
      aboutSolo: (n, arch) => arch + ' tarmoq, bitta o‘qitish qadami — ' + n + ' qadam. Daftar oling va ularni tartib bilan o‘ting: har bir keyingi son yozib bo‘lingan sonlardan chiqadi.',
      printSub: (n) => n + ' qadamli tahlil · Matematika: mayda detallarigacha · «Rekurrent tarmoq» mashqi',
      askText: (k, n, t) => 'Rekurrent tarmoq tahlilidagi ' + n + ' tadan ' + k + '-qadamni («' + t + '») tushuntir: har bir son qayerdan va nega shunday.',
      solve: 'Bu tarmoqni trenajyorda yechish',
      tGiven: 'Shart va belgilashlar', tCell: (t) => 'To‘g‘ri o‘tish: ' + t + '-vaqt qadami', tOut: 'To‘g‘ri o‘tish: tarmoq javobi', tLoss: 'Xatoni hisoblaymiz', tDo: 'Chiqish xatosi δ°', tGv: 'Chiqish qatlami gradiyentlari',
      tBack: (t) => 'Vaqt bo‘ylab orqaga: ' + t + '-qadam', tG: { U: 'Kirish vaznlari gradiyenti: vaqt bo‘yicha yig‘indi', W: 'Xotira vaznlari gradiyenti: vaqt bo‘yicha yig‘indi', b: 'Siljish gradiyenti: vaqt bo‘yicha yig‘indi' }, tClip: 'Gradiyentni qirqish', tUv: 'Yangilash: chiqish qatlami', tUh: 'Yangilash: yacheyka', tCheck: 'Tekshiruv: o‘sha ketma-ketlik, yangi parametrlar',
      pGiven: (T, all) => R`${T} qadamli ketma-ketlik. Har qadamda yacheyka yangi $\mathbf x_t$ kirishni va o‘z xotirasi $\mathbf h_{t-1}$ ni oladi. $U$, $W$, $\mathbf b$ parametrlar barcha qadamlar uchun bitta. ` + (all ? 'Tarmoq har qadamda javob beradi.' : 'Javob bir marta — oxirgi qadamdan keyin o‘qiladi.'),
      pFirst: R`Oldingi qadam yo‘q, shuning uchun xotira o‘rnida shartdagi boshlang‘ich holat $\mathbf h_0$ turadi.`, pCell: (t) => R`Formula ${t - 1}-qadamdagi bilan bir xil: faqat kirish va xotira o‘zgardi. Xotira o‘rniga endi hozirgina topilgan $\mathbf h_{${t - 1}}$ ni qo‘yamiz.`,
      pKeep: R`$\mathbf z_t$ va $\mathbf h_t$ ni yozib qo‘ying: holat keyingi qadamga o‘tadi, orqaga yo‘lda esa ikkalasi ham kerak.`,
      pOut: 'Javob — holat ustidagi oddiy chiziqli qatlam, kerak bo‘lsa sigmoida yoki softmax bilan. Xotira tashqaridan ko‘rinmaydi, faqat javob ko‘rinadi.', pLoss: 'To‘g‘ri o‘tish tugadi: javobni to‘g‘risi bilan solishtiramiz.', pLossAll: 'Ketma-ketlik yo‘qotishi — javobi bor qadamlar yo‘qotishlarining yig‘indisi.',
      pDo: R`$\delta^{\circ} = \partial L/\partial o$ — orqaga yo‘l shu sondan boshlanadi.`, pGv: R`$v$ vazn holatga ko‘paytiriladi, shuning uchun gradiyenti — $\delta^{\circ}$ ko‘paytirilgan shu holat; javoblar bir nechta bo‘lsa, hissalar qo‘shiladi.`,
      pLast: 'Oxirgi vaqt qadami: kelajak yo‘q, xato faqat javob orqali keladi.', pNext: 'Bu qadamda javob yo‘q: xato faqat kelajakdan — keyingi holat orqali keladi.', pBoth: 'Ikki yo‘l: shu qadam javobi orqali va keyingi holat orqali. Hissalar qo‘shiladi.',
      pD: R`Aktivatsiya hosilasiga ko‘paytirsak, $\delta_t = \partial L/\partial z_t$ chiqadi. Orqaga har bir qadam — yana bitta $w\,\varphi'(z)$ ko‘paytuvchi, shuning uchun xato odatda so‘nadi.`,
      pG: { U: R`Bitta $U$ vazn har bir vaqt qadamida ishlagan. Uning gradiyenti — barcha qadamlar $\delta_t x_t^{\mathsf T}$ hissalarining yig‘indisi.`, W: R`$t$ qadamda xotira vazni $h_{t-1}$ ga ko‘paytirilgan, shuning uchun qadam hissasi — $\delta_t h_{t-1}^{\mathsf T}$. $h_0 = 0$ bo‘lsa, birinchi qadam hissasi nolga teng.`, b: R`Siljish $1$ ko‘paytuvchi bilan kiradi: gradiyenti — barcha $\delta_t$ larning yig‘indisi.` },
      pClip: (cut) => (cut ? 'Barcha gradiyentlar normasi chegaradan katta: hammasini bitta κ < 1 ga ko‘paytiramiz. Yo‘nalish o‘zgarmaydi, qadam qisqaradi.' : 'Norma chegaradan katta emas: qirqadigan narsa yo‘q, κ = 1.'),
      pUp: R`Har bir parametrni gradiyentga qarshi siljitamiz: $\theta + (-\eta\,\partial L/\partial\theta)$.`, pUpC: 'Bitta yacheyka o‘zgaradi — demak, barcha vaqt qadamlari birdaniga.',
      pCheck: (down, pred, far) => 'O‘sha ketma-ketlikni yana bir marta o‘tkazamiz. Yo‘qotish ' + (down ? 'kamaydi' : 'kamaymadi — bu nuqtada η qadam juda katta') + R`. Gradiyent bo‘yicha bashorat: $\Delta L \approx ` + pred + '$.' + (far ? ' U yo‘l davomida qiyalik o‘zgarmaydi deb hisoblaydi; bu yerda qadam katta, shuning uchun bashorat haqiqiy o‘zgarishdan sezilarli farq qiladi.' : ''),
      q: {
        shared: ['Nega vaznlar barcha qadamlar uchun bitta?', 'Tarmoq — qayta-qayta qo‘llanadigan bitta yacheyka. Shuning uchun u istalgan uzunlikdagi ketma-ketlikni qayta ishlaydi, parametrlari esa ko‘paymaydi.'],
        old: ['Nega $\\delta_t$ uchun eski vaznlar olinadi?', 'Barcha hosilalar bitta nuqtada — to‘g‘ri o‘tish vaznlarida hisoblanadi. Yangi vaznlar faqat yangilashda paydo bo‘ladi.'],
        sign: ['$\\delta^{\\circ}$ ishorasi nimani bildiradi?', '$\\delta^{\\circ} < 0$ bo‘lsa, $o$ ni oshirish yo‘qotishni kamaytiradi; $\\delta^{\\circ} > 0$ bo‘lsa — oshiradi. Moduli qanchalik kuchli ekanini ko‘rsatadi.'],
        h0: ['$h_0 \\ne 0$ bo‘lsa nima bo‘ladi?', 'Unda xotira birinchi qadamdayoq bor va $W$ da birinchi qadam hissasi $\\delta_1 h_0^{\\mathsf T}$ paydo bo‘ladi. $h_0$ ning o‘zini ham o‘qitish mumkin: $\\partial L/\\partial h_0 = W^{\\mathsf T}\\delta_1$.'],
        order: ['Vaqt qadamlarini boshqa tartibda hisoblasa bo‘ladimi?', 'Yo‘q. $h_t$ $h_{t+1}$ uchun kerak, shuning uchun oldinga chapdan o‘ngga boramiz. Orqaga — aksincha: $\\delta_t$ $\\delta_{t-1}$ uchun kerak.'],
        fade: ['Nega gradiyent so‘nadi?', 'O‘tmishga yo‘lda xato qayta-qayta $w\\,\\varphi\'(z)$ ga ko‘paytiriladi. Moduli 1 dan kichik bo‘lsa, ko‘p qadamdan keyin deyarli nol qoladi; 1 dan katta bo‘lsa — xato portlaydi.'],
        two: ['Nega hissalar qo‘shiladi?', 'Holat yo‘qotishga ikki yo‘l bilan ta’sir qiladi. Bir nechta yo‘l uchun zanjir qoidasi: yo‘llar bo‘yicha hosilalar qo‘shiladi.'],
        sum: ['Nega gradiyent oxirgi qiymat emas, yig‘indi?', 'Vazn bir necha marta ishlatilgan. Uni siljitsak, barcha vaqt qadamlari birdaniga siljiydi va har biri yo‘qotishni o‘zgartiradi. Qo‘shiluvchini unutish — BPTT dagi eng ko‘p uchraydigan xato.'],
        clip: ['Gradiyentni nega qirqamiz?', 'Gradiyent portlasa, bitta qadam parametrlarni juda uzoqqa olib ketishi mumkin. Norma bo‘yicha qirqish qadam uzunligini cheklaydi, yo‘nalishini saqlaydi.'],
      },
    },
  };

  function walkOf(p, lang, n, K) {
    const s = p.rnn;
    const lg = TX[lang] ? lang : 'ru';
    const X = A.vecAll(TX[lg], s);
    const Q = Object.assign({}, WP.TX[lg].q, X.q);
    // общие вопросы разбора написаны для активации a — в рекуррентной сети это состояние h
    ['sig', 'tanh'].forEach((k) => { Q[k] = Q[k].map((x) => x.replace(/\ba\b(?=(\(1 - a\)|\)|\^2|\$))/g, 'h')); });
    const N = A.names(s);
    const d = N.dm;
    const it = A.runOf(s, n + 1);
    const r = it[n];
    const r2 = it[n + 1];
    const { net, fw, bw } = r;
    const J = (k) => Array.from({ length: k }, (_, i) => i + 1);
    const dg = (x) => (x && Math.abs(x) < 0.01 ? Math.max(4, Math.min(10, 3 - Math.floor(Math.log10(Math.abs(x))))) : 4);
    const nt = (x) => K.ntex(x, lang, dg(x));
    const pn = (x) => K.pn(x, lang, dg(x));
    const gv = (x) => K.ntex(x, lang, 8);
    const rv = (x) => (Math.abs(x) >= 1e6 || (x && Math.abs(x) < 1e-4) ? x : Number(x.toFixed(dg(x))));
    const pw = (x) => (n ? nt(x) : gv(x)); // параметры: в начале — как заданы
    const steps = [];
    const rounds = [];
    const qa = (...ks) => ks.map((k) => ({ q: Q[k][0], a: [Q[k][1]] }));
    const chk = (q, exact, shown) => {
      if (Number.isFinite(shown) && nt(exact) !== nt(shown)) rounds.push(WP.TX[lg].rnote(q, nt(shown), nt(exact)));
    };
    const add = (o) => steps.push(Object.assign({ text: [], qa: [], round: rounds.splice(0), hl: null, gphase: 'fw' }, o));
    const dot = (ws, as) => ws.map((w, i) => pn(w) + '\\cdot ' + pn(as[i])).join(' + ');
    const rdot = (ws, as) => ws.reduce((q, w, i) => q + rv(w) * rv(as[i]), 0);
    const col = (names) => names.join(',\\quad ');

    // условие
    const fz = { tanh: '\\tanh', sig: '\\sigma', relu: '\\operatorname{ReLU}' }[s.act];
    const fo = { id: '', sig: '\\sigma', softmax: '\\operatorname{softmax}' }[s.out];
    const LF = { mse: R`\tfrac12\sum_i(\hat y_i - y_i)^2`, bce: R`-\bigl(y\ln\hat y + (1 - y)\ln(1 - \hat y)\bigr)`, ce: R`-\sum_i y_i\ln\hat y_i` };
    const lossT = (d.nO === 1 && s.loss === 'mse' ? R`\tfrac12(\hat y - y)^2` : LF[s.loss]);
    add({
      id: 'given', phase: 'given', title: X.tGiven,
      tex: [
        col(J(d.T).map((t) => J(d.nI).map((j) => N.xT(t, j) + ' = ' + gv(s.x[t - 1][j - 1])).join(',\\ '))),
        col(J(d.nH).map((i) => N.hT(0, i, n) + ' = ' + gv(s.h0[i - 1]))) + ',\\qquad ' + col(d.outs.map((t) => J(d.nO).map((i) => N.yT(t, i) + ' = ' + gv(A.yOf(s, t)[i - 1])).join(',\\ '))),
        ...J(d.nH).map((i) => J(d.nI).map((j) => N.uT(i, j, n) + ' = ' + pw(net.U[i - 1][j - 1])).concat(J(d.nH).map((j) => N.wT(i, j, n) + ' = ' + pw(net.W[i - 1][j - 1])), [N.bT(i, n) + ' = ' + pw(net.b[i - 1])]).join(',\\ ')),
        ...J(d.nO).map((i) => J(d.nH).map((j) => N.vT(i, j, n) + ' = ' + pw(net.V[i - 1][j - 1])).concat([N.cT(i, n) + ' = ' + pw(net.c[i - 1])]).join(',\\ ')),
        A.vecTex(R`z_t = U x_t + W h_{t-1} + b,\qquad h_t = ` + fz + '(z_t)', s),
        A.vecTex(d.all ? R`\hat y_t = ` + (fo ? fo + '(V h_t + c)' : 'V h_t + c') : R`\hat y = ` + (fo ? fo + '(' : '') + 'V h_{' + d.T + '} + c' + (fo ? ')' : ''), s) + ',\\qquad L = ' + lossT + ',\\qquad \\eta = ' + gv(s.eta) + (s.clip > 0 ? ',\\qquad \\tau = ' + gv(s.clip) : ''),
      ],
      text: [X.pGiven(d.T, d.all)], qa: qa('shared', 'digits', 'h0'), keys: [], hl: { stage: 'x' },
    });
    // вперёд по времени
    const actLine = (t, i) => {
      const zv = fw.z[t][i - 1];
      const hv = fw.h[t][i - 1];
      if (s.act === 'relu') return N.hT(t, i, n) + ' = \\max(0,\\ ' + nt(zv) + ') = ' + nt(hv);
      chk(N.hT(t, i, n), hv, A.ACTF[s.act](rv(zv)));
      return N.hT(t, i, n) + ' = ' + fz + '(' + nt(zv) + ') = ' + nt(hv);
    };
    for (let t = 1; t <= d.T; t++) {
      const tex = [];
      J(d.nH).forEach((i) => {
        const ws = net.U[i - 1].concat(net.W[i - 1]);
        const as = s.x[t - 1].concat(fw.h[t - 1]);
        const zv = fw.z[t][i - 1];
        tex.push(N.zT(t, i, n) + ' = ' + J(d.nI).map((j) => N.uT(i, j, n) + N.xT(t, j)).concat(J(d.nH).map((j) => N.wT(i, j, n) + N.hT(t - 1, j, n)), [N.bT(i, n)]).join(' + '));
        tex.push('= ' + dot(ws, as) + ' + ' + pn(net.b[i - 1]) + ' = ' + nt(zv));
        chk(N.zT(t, i, n), zv, rdot(ws, as) + rv(net.b[i - 1]));
        tex.push(actLine(t, i));
      });
      add({ id: 'cell-' + t, phase: 'fw', title: X.tCell(t), tex, text: [t === 1 ? X.pFirst : X.pCell(t), X.pKeep], qa: t === 1 ? qa(s.act) : t === 2 ? qa('order') : [], keys: ['s' + t + '_' + n], hl: { stage: 'h', time: t } });
    }
    // ответ
    {
      const tex = [];
      d.outs.forEach((t) => {
        J(d.nO).forEach((i) => {
          tex.push(N.oT(t, i, n) + ' = ' + J(d.nH).map((j) => N.vT(i, j, n) + N.hT(t, j, n)).concat([N.cT(i, n)]).join(' + ') + ' = ' + dot(net.V[i - 1], fw.h[t]) + ' + ' + pn(net.c[i - 1]) + ' = ' + nt(fw.o[t][i - 1]));
          chk(N.oT(t, i, n), fw.o[t][i - 1], rdot(net.V[i - 1], fw.h[t]) + rv(net.c[i - 1]));
        });
        if (s.out === 'sig') J(d.nO).forEach((i) => tex.push(N.yhT(t, i, n) + ' = \\sigma(' + nt(fw.o[t][i - 1]) + ') = ' + nt(fw.yh[t][i - 1])));
        if (s.out === 'softmax') {
          const ex = fw.o[t].map(Math.exp);
          tex.push('\\sum_k e^{o_k} = ' + ex.map(nt).join(' + ') + ' = ' + nt(ex.reduce((a, b) => a + b, 0)));
          J(d.nO).forEach((i) => tex.push(N.yhT(t, i, n) + ' = \\frac{' + nt(ex[i - 1]) + '}{' + nt(ex.reduce((a, b) => a + b, 0)) + '} = ' + nt(fw.yh[t][i - 1])));
        }
      });
      add({ id: 'out', phase: 'fw', title: X.tOut, tex, text: [X.pOut], keys: ['fo_' + n], hl: { stage: 'o' } });
    }
    // потери
    {
      const tex = [];
      d.outs.forEach((t) => {
        const y = A.yOf(s, t);
        const yh = fw.yh[t];
        const lhs = d.all ? N.LtT(t, n) : N.LT(n);
        if (s.loss === 'mse') {
          const sq = yh.map((v, i) => '(' + nt(v) + ' - ' + pn(y[i]) + ')^2').join(' + ');
          tex.push(lhs + ' = \\tfrac12' + (d.nO > 1 ? '\\bigl(' + sq + '\\bigr)' : sq) + ' = ' + nt(r.Lt[t]));
          chk(lhs, r.Lt[t], 0.5 * yh.reduce((q, v, i) => q + (rv(v) - y[i]) ** 2, 0));
        } else if (s.loss === 'bce') {
          tex.push(lhs + ' = ' + yh.map((v, i) => (y[i] ? '-' + (y[i] === 1 ? '' : gv(y[i]) + '\\cdot ') + '\\ln ' + nt(v) : '') + (1 - y[i] ? '-' + (y[i] === 0 ? '' : gv(1 - y[i]) + '\\cdot ') + '\\ln(1 - ' + nt(v) + ')' : '')).join(' ') + ' = ' + nt(r.Lt[t]));
        } else tex.push(lhs + ' = -\\ln ' + nt(yh[y.indexOf(1)]) + ' = ' + nt(r.Lt[t]));
      });
      if (d.all) tex.push(N.LT(n) + ' = ' + d.outs.map((t) => nt(r.Lt[t])).join(' + ') + ' = ' + nt(r.L));
      add({ id: 'loss', phase: 'fw', title: X.tLoss, tex, text: [X.pLoss].concat(d.all ? [X.pLossAll] : []), qa: s.loss === 'mse' ? qa('half') : [], keys: ['loss_' + n], hl: { stage: 'L' } });
    }
    // δ° и градиенты выхода
    {
      const tex = [];
      d.outs.forEach((t) => J(d.nO).forEach((i) => {
        const a = fw.yh[t][i - 1];
        const y = A.yOf(s, t)[i - 1];
        const v = bw.dO[t][i - 1];
        const df = N.yhT(t, i, n) + ' - ' + N.yT(t, i);
        if (bw.simple) {
          tex.push(N.dOT(t, i, n) + ' = ' + df + ' = ' + nt(a) + ' - ' + pn(y) + ' = ' + nt(v));
          chk(N.dOT(t, i, n), v, rv(a) - y);
        } else tex.push(N.dOT(t, i, n) + ' = (' + df + ')\\,' + N.yhT(t, i, n) + '(1 - ' + N.yhT(t, i, n) + ') = ' + pn(a - y) + '\\cdot ' + nt(a) + '\\cdot ' + nt(1 - a) + ' = ' + nt(v));
      }));
      add({ id: 'dout', phase: 'bw', title: X.tDo, tex, text: [X.pDo], qa: qa('sign'), keys: ['o_' + n], hl: { stage: 'o' }, gphase: 'bw' });
      const g = [];
      J(d.nO).forEach((i) => {
        const ds = d.outs.map((t) => bw.dO[t][i - 1]);
        J(d.nH).forEach((j) => {
          const hs = d.outs.map((t) => fw.h[t][j - 1]);
          g.push(N.dL(N.vT(i, j, n), n) + ' = ' + d.outs.map((t) => N.dOT(t, i, n) + '\\,' + N.hT(t, j, n)).join(' + ') + ' = ' + dot(ds, hs) + ' = ' + nt(bw.gV[i - 1][j - 1]));
          chk(N.dL(N.vT(i, j, n), n), bw.gV[i - 1][j - 1], rdot(ds, hs));
        });
        g.push(N.dL(N.cT(i, n), n) + ' = ' + ds.map(pn).join(' + ') + (ds.length > 1 ? ' = ' + nt(bw.gc[i - 1]) : ''));
      });
      add({ id: 'gv', phase: 'bw', title: X.tGv, tex: g, text: [X.pGv], keys: ['gv_' + n], hl: { stage: 'o' }, gphase: 'bw' });
    }
    // назад во времени
    for (let t = d.T; t >= 1; t--) {
      const hasO = !!bw.fromOut[t];
      const hasN = !!bw.fromNext[t];
      const tex = [];
      J(d.nH).forEach((j) => {
        const ws = [].concat(hasO ? net.V.map((q) => q[j - 1]) : [], hasN ? net.W.map((q) => q[j - 1]) : []);
        const ds = [].concat(hasO ? bw.dO[t] : [], hasN ? bw.dz[t + 1] : []);
        const sy = [].concat(hasO ? J(d.nO).map((i) => N.vT(i, j, n) + '\\,' + N.dOT(t, i, n)) : [], hasN ? J(d.nH).map((i) => N.wT(i, j, n) + '\\,' + N.dT(t + 1, i, n)) : []);
        const gh = bw.gh[t][j - 1];
        const q = N.dL(N.hT(t, j, n), n);
        tex.push(q + ' = ' + sy.join(' + ') + ' = ' + dot(ws, ds) + ' = ' + nt(gh));
        chk(q, gh, rdot(ws, ds));
        const hv = fw.h[t][j - 1];
        const ph = bw.phi[t][j - 1];
        const fT = s.act === 'tanh' ? '1 - ' + pn(hv) + '^2' : s.act === 'sig' ? nt(hv) + '\\cdot ' + nt(1 - hv) : '[\\,' + nt(fw.z[t][j - 1]) + ' > 0\\,]';
        tex.push("\\varphi'(" + N.zT(t, j, n) + ') = ' + fT + ' = ' + nt(ph));
        chk("\\varphi'(" + N.zT(t, j, n) + ')', ph, s.act === 'tanh' ? 1 - rv(hv) ** 2 : s.act === 'sig' ? rv(hv) * rv(1 - hv) : ph);
        tex.push(N.dT(t, j, n) + ' = ' + pn(gh) + '\\cdot ' + pn(ph) + ' = ' + nt(bw.dz[t][j - 1]));
        chk(N.dT(t, j, n), bw.dz[t][j - 1], rv(gh) * rv(ph));
      });
      add({ id: 'back-' + t, phase: 'bw', title: X.tBack(t), tex, text: [hasO && hasN ? X.pBoth : hasO ? X.pLast : X.pNext, X.pD], qa: t === d.T ? qa(...(s.act === 'relu' ? [] : ['old'])) : t === d.T - 1 ? qa(hasO ? 'two' : 'fade') : [], keys: ['b' + t + '_' + n], hl: { stage: 'h', time: t }, gphase: 'bw' });
    }
    // сбор по времени
    const gather = (k, cells) => {
      const tex = cells.map(([q, sy, ds, as, g]) => {
        chk(q, g, as ? rdot(ds, as) : ds.reduce((a, v) => a + rv(v), 0));
        return q + ' = ' + sy.join(' + ') + ' = ' + (as ? dot(ds, as) : ds.map(pn).join(' + ')) + ' = ' + nt(g);
      });
      add({ id: 'g' + k, phase: 'bw', title: X.tG[k], tex, text: [X.pG[k]], qa: k === 'U' ? qa('sum') : [], keys: ['gu_' + n], hl: { stage: 'p' }, gphase: 'bw' });
    };
    const TS = J(d.T);
    const dz = (i) => TS.map((t) => bw.dz[t][i - 1]);
    gather('U', J(d.nH).flatMap((i) => J(d.nI).map((j) => [N.dL(N.uT(i, j, n), n), TS.map((t) => N.dT(t, i, n) + '\\,' + N.xT(t, j)), dz(i), TS.map((t) => s.x[t - 1][j - 1]), bw.gU[i - 1][j - 1]])));
    gather('W', J(d.nH).flatMap((i) => J(d.nH).map((j) => [N.dL(N.wT(i, j, n), n), TS.map((t) => N.dT(t, i, n) + '\\,' + N.hT(t - 1, j, n)), dz(i), TS.map((t) => fw.h[t - 1][j - 1]), bw.gW[i - 1][j - 1]])));
    gather('b', J(d.nH).map((i) => [N.dL(N.bT(i, n), n), TS.map((t) => N.dT(t, i, n)), dz(i), null, bw.gb[i - 1]]));
    // обрезка
    const all = [].concat(...bw.gU, ...bw.gW, bw.gb, ...bw.gV, bw.gc);
    const S2 = all.reduce((q, g) => q + g * g, 0);
    if (s.clip > 0) {
      add({ id: 'clip', phase: 'bw', title: X.tClip, tex: [N.gnT(n) + ' = \\sqrt{' + all.map((g) => pn(g) + '^2').join(' + ') + '} = ' + nt(bw.norm), N.kcT(n) + ' = \\min\\Bigl(1,\\ \\frac{' + gv(s.clip) + '}{' + nt(bw.norm) + '}\\Bigr) = ' + nt(bw.kap)], text: [X.pClip(bw.kap < 1)], qa: qa('clip'), keys: ['cl_' + n], hl: { stage: 'p' }, gphase: 'bw' });
    }
    // обновление
    const k = bw.kap;
    const table = [];
    const upd = (key, rows) => rows.map(([sym, sym1, w, g, w1]) => {
      table.push({ tex: sym, was: w, g, now: w1, key });
      chk(sym1, w1, (n ? rv(w) : w) + rv(-s.eta * rv(k) * rv(g)));
      return sym1 + ' = ' + pw(w) + ' + (-' + gv(s.eta) + (s.clip > 0 ? '\\cdot ' + nt(k) : '') + '\\cdot ' + pn(g) + ') = ' + pw(w) + ' + ' + pn(-s.eta * k * g) + ' = ' + nt(w1);
    });
    const mat = (f, m0, g, m1) => m0.flatMap((row, i) => row.map((w, j) => [f(i + 1, j + 1, n), f(i + 1, j + 1, n + 1), w, g[i][j], m1[i][j]]));
    const vec = (f, v0, g, v1) => v0.map((w, i) => [f(i + 1, n), f(i + 1, n + 1), w, g[i], v1[i]]);
    const uv = upd('uv_' + n, mat(N.vT, net.V, bw.gV, r2.net.V).concat(vec(N.cT, net.c, bw.gc, r2.net.c)));
    add({ id: 'upv', phase: 'up', title: X.tUv, tex: uv, text: [X.pUp], qa: qa('minus'), keys: ['uv_' + n, 'gv_' + n], hl: { stage: 'o' }, gphase: 'up' });
    const uh = upd('uh_' + n, mat(N.uT, net.U, bw.gU, r2.net.U).concat(mat(N.wT, net.W, bw.gW, r2.net.W), vec(N.bT, net.b, bw.gb, r2.net.b)));
    add({ id: 'uph', phase: 'up', title: X.tUh, tex: uh, text: [X.pUp, X.pUpC], keys: ['uh_' + n, 'gu_' + n], hl: { stage: 'p' }, gphase: 'up' });
    // проверка
    const dL = r2.L - r.L;
    const pred = -s.eta * k * S2;
    add({
      id: 'check', phase: 'check', title: X.tCheck,
      tex: [
        ...TS.map((t) => col(J(d.nH).map((i) => N.hT(t, i, n + 1) + ' = ' + nt(r2.fw.h[t][i - 1])))),
        ...d.outs.map((t) => col(J(d.nO).map((i) => N.yhT(t, i, n + 1) + ' = ' + nt(r2.fw.yh[t][i - 1])))),
        N.LT(n + 1) + ' = ' + nt(r2.L) + ',\\qquad \\Delta L = ' + nt(r2.L) + ' - ' + pn(r.L) + ' = ' + nt(dL),
        '-\\eta' + (s.clip > 0 ? '\\,\\kappa' : '') + '\\,\\|\\nabla L\\|^2 = -' + gv(s.eta) + (s.clip > 0 ? '\\cdot ' + nt(k) : '') + '\\cdot ' + nt(S2) + ' = ' + nt(pred),
      ],
      text: [X.pCheck(dL < 0, nt(pred), !(dL / pred > 0.67 && dL / pred < 1.5))], qa: qa('pred'), keys: TS.map((t) => 's' + t + '_' + (n + 1)).concat(['fo_' + (n + 1), 'loss_' + (n + 1), 'gv_' + n, 'gu_' + n]), hl: { stage: 'L' }, gphase: 're',
    });
    const of = steps.length;
    steps.forEach((x, i) => { x.n = i + 1; x.of = of; });
    return { t: n, count: of, steps, table, L0: r.L, L1: r2.L, arch: A.archShort(s), nt, gv };
  }

  WP.ADAPT.rnn = { walkOf, views: () => MC.rnnViews, TX, core: () => MC.rnnTrainer._pure };

  /** Раздел страницы: разбор сети KEY целиком и кнопка «Решить эту сеть в тренажёре» (ссылка #share=). */
  function mountPage() {
    const host = root.document && root.document.getElementById('rn-walk');
    if (!host || host.childNodes.length) return;
    const G = MC.rnnTrainer._pure;
    const lang = MC.lang || 'ru';
    const all = G.bankProblems(lang);
    const box = MC.h('div');
    const seg = MC.h('div', { class: 'tr-seg rn-wk-kinds', role: 'radiogroup', 'aria-label': (TX[lang] || TX.ru).cell });
    let w = null;
    /** Разбор одной ячейки: простая, LSTM или GRU — та же последовательность, свои веса. */
    const show = (kind) => {
      const p = all.find((q) => q.key === KEYS[kind]);
      if (w && w.destroy) w.destroy();
      w = WP.mount(p, { lang, G, solo: true, mode: 'guided', ask: MC.assistant && MC.assistant.ask ? (t) => MC.assistant.ask(t) : null });
      const b = MC.ui.button((TX[lang] || TX.ru).solve, { small: true, icon: 'arrow' });
      b.addEventListener('click', () => {
        root.location.hash = 'share=' + G.encodeShare([p], 'train');
      });
      box.replaceChildren(w.el, MC.h('p', { class: 'nn-wk-solve' }, b));
      seg.querySelectorAll('button').forEach((q) => q.setAttribute('aria-checked', String(q.dataset.k === kind)));
    };
    Object.keys(KEYS).forEach((k) => {
      const b = MC.h('button', { type: 'button', role: 'radio', 'data-k': k, 'aria-checked': 'false' }, k.toUpperCase());
      b.addEventListener('click', () => show(k));
      seg.append(b);
    });
    host.append(seg, box);
    show('rnn');
  }
  MC.rnnWalk = { TX, walkOf, KEY, KEYS, mountPage };
  if (root.document && MC.bus) MC.bus.on('pageready', mountPage);
})(typeof window !== 'undefined' ? window : globalThis);

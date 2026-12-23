/* =====================================================================================
 * Тренажёр «Рекуррентная сеть» — «Разбор по шагам — как в тетради» для LSTM и GRU (MC.gatedWalk).
 *
 * walkOf(p, lang, n, K) раскладывает шаг обучения n на страницы тетради: условие → в каждый момент вперёд: вентили, память и
 * состояние (у GRU — вентили, кандидат, смесь) → ответ → потери → ошибка выхода и градиенты V → в каждый момент назад: градиенты
 * состояния (и памяти), ошибки вентилей → сбор градиентов каждого вентиля по времени → обрезка → обновление → проверка.
 * Все строки строятся из графа величин: формула буквами и та же формула с числами (writer из gsheet.js). «Округление»
 * отмечено там, где счёт по записанным числам даёт другую последнюю цифру.
 * Интерфейс — общий: trainers/neural-net/walkp.js, адаптеры ADAPT.lstm и ADAPT.gru.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const G = MC.gated;
  const WP = MC.nnWalkP;
  const { tr3, L3, fit, tight, GATE, GEN_RU } = G;
  const R = String.raw;
  const J = (k) => Array.from({ length: k }, (_, i) => i + 1);
  const ruSteps = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'шага' : 'шагов');

  const T = tr3({
    about: [
      (n, arch) => 'Ваша задача целиком: сеть ' + arch + ', один шаг обучения — ' + n + ' ' + ruSteps(n) + '. Каждый момент времени проходится дважды — вперёд и назад, и каждый раз через все вентили. Шаги, которые вы ещё не решили, закрыты.',
      (n, arch) => 'Your whole problem: the network ' + arch + ', one training step — ' + n + ' steps. Every moment of time is passed twice, forward and back, and each time through all the gates. Steps you have not solved yet are closed.',
      (n, arch) => 'Masalangiz to‘liq: ' + arch + ' tarmoq, bitta o‘qitish qadami — ' + n + ' qadam. Har bir vaqt ikki marta — oldinga va orqaga — va har safar barcha ventillar orqali o‘tiladi. Siz hali yechmagan qadamlar yopiq.'],
    aboutSolo: [
      (n, arch) => 'Сеть ' + arch + ', один шаг обучения — ' + n + ' ' + ruSteps(n) + '. Возьмите тетрадь и пройдите их по порядку: каждый момент времени проходится через все вентили вперёд, а потом назад.',
      (n, arch) => 'The network ' + arch + ', one training step — ' + n + ' steps. Take a notebook and go through them in order: every moment of time passes through all the gates forward, and then back.',
      (n, arch) => arch + ' tarmoq, bitta o‘qitish qadami — ' + n + ' qadam. Daftar oling va ularni tartib bilan o‘ting: har bir vaqt avval oldinga, keyin orqaga barcha ventillar orqali o‘tadi.'],
    printSub: [
      (n) => 'Разбор из ' + n + ' ' + ruSteps(n) + ' · Математика по косточкам · тренажёр «Рекуррентная сеть»',
      (n) => 'Walkthrough in ' + n + ' steps · Math, bone by bone · the “Recurrent network” trainer',
      (n) => n + ' qadamli tahlil · Matematika: mayda detallarigacha · «Rekurrent tarmoq» mashqi'],
    askText: [
      (k, n, t) => 'Объясни шаг ' + k + ' из ' + n + ' («' + t + '») разбора ячейки с вентилями: откуда каждое число и почему так.',
      (k, n, t) => 'Explain step ' + k + ' of ' + n + ' (“' + t + '”) of the walkthrough of a gated cell: where every number comes from and why.',
      (k, n, t) => 'Ventilli yacheyka tahlilidagi ' + n + ' tadan ' + k + '-qadamni («' + t + '») tushuntir: har bir son qayerdan va nega shunday.'],
    tGiven: ['Условие и обозначения', 'Given and notation', 'Shart va belgilashlar'],
    tGate: [{ lstm: (t) => 'Момент ' + t + ': три вентиля и кандидат', gru: (t) => 'Момент ' + t + ': вентили обновления и сброса' }, { lstm: (t) => 'Time ' + t + ': three gates and the candidate', gru: (t) => 'Time ' + t + ': the update and reset gates' }, { lstm: (t) => t + '-vaqt: uchta ventil va nomzod', gru: (t) => t + '-vaqt: yangilash va tashlash ventillari' }],
    tCand: [(t) => 'Момент ' + t + ': приглушённое прошлое и кандидат', (t) => 'Time ' + t + ': the damped past and the candidate', (t) => t + '-vaqt: susaytirilgan o‘tmish va nomzod'],
    tMem: [{ lstm: (t) => 'Момент ' + t + ': память и состояние', gru: (t) => 'Момент ' + t + ': новое состояние' }, { lstm: (t) => 'Time ' + t + ': the memory and the state', gru: (t) => 'Time ' + t + ': the new state' }, { lstm: (t) => t + '-vaqt: xotira va holat', gru: (t) => t + '-vaqt: yangi holat' }],
    tOut: ['Ответ сети', 'The network’s answer', 'Tarmoq javobi'], tLoss: ['Считаем ошибку', 'Computing the loss', 'Xatoni hisoblaymiz'], tDy: ['Ошибка выхода', 'The output error', 'Chiqish xatosi'], tGv: ['Градиенты выходного слоя', 'Gradients of the output layer', 'Chiqish qatlami gradiyentlari'],
    tB: [{ lstm: (t) => 'Назад, момент ' + t + ': градиенты состояния и памяти', gru: (t) => 'Назад, момент ' + t + ': градиент состояния' }, { lstm: (t) => 'Back, time ' + t + ': the gradients of the state and the memory', gru: (t) => 'Back, time ' + t + ': the gradient of the state' }, { lstm: (t) => 'Orqaga, ' + t + '-vaqt: holat va xotira gradiyentlari', gru: (t) => 'Orqaga, ' + t + '-vaqt: holat gradiyenti' }],
    tE: [(t) => 'Назад, момент ' + t + ': ошибки вентилей и кандидата', (t) => 'Back, time ' + t + ': the errors of the gates and the candidate', (t) => 'Orqaga, ' + t + '-vaqt: ventillar va nomzod xatolari'],
    tG: [(g) => 'Градиенты ' + g + ': сумма по времени', (g) => 'Gradients of ' + g + ': a sum over time', (g) => g + ' gradiyentlari: vaqt bo‘yicha yig‘indi'],
    tClip: ['Обрезка градиента', 'Gradient clipping', 'Gradiyentni qirqish'], tUv: ['Обновление: выходной слой', 'Update: the output layer', 'Yangilash: chiqish qatlami'], tU: [(g) => 'Обновление: ' + g, (g) => 'Update: ' + g, (g) => 'Yangilash: ' + g],
    tCheck: ['Проверка: та же последовательность, новые параметры', 'Check: the same sequence, new parameters', 'Tekshiruv: o‘sha ketma-ketlik, yangi parametrlar'],
    pGiven: [
      { lstm: 'Ячейка несёт через время две вещи: память $\\mathbf c$ и состояние $\\mathbf h$. У трёх вентилей и у кандидата свои веса $U$, $W$ и сдвиг $\\mathbf b$, и все они одни на все моменты.', gru: 'Ячейка несёт через время одно состояние $\\mathbf h$. У двух вентилей и у кандидата свои веса $U$, $W$ и сдвиг $\\mathbf b$, и все они одни на все моменты.' },
      { lstm: 'The cell carries two things through time: the memory $\\mathbf c$ and the state $\\mathbf h$. The three gates and the candidate have their own weights $U$, $W$ and bias $\\mathbf b$, the same for all moments.', gru: 'The cell carries one state $\\mathbf h$ through time. The two gates and the candidate have their own weights $U$, $W$ and bias $\\mathbf b$, the same for all moments.' },
      { lstm: 'Yacheyka vaqt bo‘ylab ikki narsani olib o‘tadi: $\\mathbf c$ xotira va $\\mathbf h$ holat. Uchta ventil va nomzodning o‘z $U$, $W$ vaznlari va $\\mathbf b$ siljishi bor, ularning hammasi barcha vaqtlar uchun bitta.', gru: 'Yacheyka vaqt bo‘ylab bitta $\\mathbf h$ holatni olib o‘tadi. Ikkita ventil va nomzodning o‘z $U$, $W$ vaznlari va $\\mathbf b$ siljishi bor, ularning hammasi barcha vaqtlar uchun bitta.' }],
    pGate: [
      'Каждый вентиль — маленький нейрон: сумма входа и прошлого состояния с весами, затем сигмоида. Получается доля от 0 до 1.', 'Every gate is a small neuron: a weighted sum of the input and the past state, then the sigmoid. The result is a share from 0 to 1.', 'Har bir ventil — kichik neyron: kirish va o‘tgan holatning vaznli yig‘indisi, keyin sigmoida. 0 dan 1 gacha ulush chiqadi.'],
    pGate2: [
      (t) => 'Те же веса, что в момент ' + (t - 1) + ': изменились только вход и прошлое состояние $\\mathbf h_{' + (t - 1) + '}$.', (t) => 'The same weights as at time ' + (t - 1) + ': only the input and the past state $\\mathbf h_{' + (t - 1) + '}$ have changed.', (t) => (t - 1) + '-vaqtdagi o‘sha vaznlar: faqat kirish va o‘tgan $\\mathbf h_{' + (t - 1) + '}$ holat o‘zgardi.'],
    pCand: [
      'Вентиль сброса приглушает прошлое только для кандидата. Кандидат — предложение, что могло бы стать новым состоянием.', 'The reset gate damps the past only for the candidate. The candidate is a proposal of what could become the new state.', 'Tashlash ventili o‘tmishni faqat nomzod uchun susaytiradi. Nomzod — yangi holat bo‘lishi mumkin bo‘lgan taklif.'],
    pMem: [
      { lstm: 'Старая память умножается на вентиль забывания, кандидат — на входной вентиль, результаты складываются. Состояние — та часть памяти, которую открыл выходной вентиль.', gru: 'Смесь двух состояний: доля $1 - \\mathbf z_t$ от старого и доля $\\mathbf z_t$ от кандидата. Вместе доли дают 1.' },
      { lstm: 'The old memory is multiplied by the forget gate, the candidate — by the input gate, and the results are added. The state is the part of the memory opened by the output gate.', gru: 'A mix of two states: a share $1 - \\mathbf z_t$ of the old one and a share $\\mathbf z_t$ of the candidate. Together the shares give 1.' },
      { lstm: 'Eski xotira unutish ventiliga, nomzod kirish ventiliga ko‘paytiriladi va natijalar qo‘shiladi. Holat — xotiraning chiqish ventili ochgan qismi.', gru: 'Ikki holat aralashmasi: eskisidan $1 - \\mathbf z_t$ ulush va nomzoddan $\\mathbf z_t$ ulush. Ulushlar birga 1 ni beradi.' }],
    pOut: ['Ответ видит только состояние: обычный линейный слой, при необходимости с сигмоидой или softmax.', 'The answer sees only the state: an ordinary linear layer, with a sigmoid or softmax if needed.', 'Javob faqat holatni ko‘radi: oddiy chiziqli qatlam, kerak bo‘lsa sigmoida yoki softmax bilan.'],
    pLoss: ['Прямой проход закончен: сравниваем ответ с правильным.', 'The forward pass is over: we compare the answer with the correct one.', 'To‘g‘ri o‘tish tugadi: javobni to‘g‘risi bilan solishtiramiz.'],
    pDy: ['Производная потерь по выходу до активации: у выбранных пар выхода и потерь всё сокращается до разности. С этого числа начинается обратный путь.', 'The derivative of the loss with respect to the output before the activation: for the chosen pairs of output and loss everything cancels down to a difference. The way back starts from this number.', 'Yo‘qotishning aktivatsiyagacha chiqish bo‘yicha hosilasi: tanlangan chiqish va yo‘qotish juftliklarida hammasi ayirmagacha qisqaradi. Orqaga yo‘l shu sondan boshlanadi.'],
    pGv: ['Вес $v$ умножается на состояние, поэтому его градиент — ошибка выхода на это состояние.', 'The weight $v$ is multiplied by the state, so its gradient is the output error times that state.', '$v$ vazn holatga ko‘paytiriladi, shuning uchun gradiyenti — chiqish xatosi ko‘paytirilgan shu holat.'],
    pB: [
      { lstm: 'Будущего ещё нет: состояние влияет на потери только через ответ, а память — только через состояние этого же момента.', gru: 'Будущего ещё нет: состояние влияет на потери только через ответ.' },
      { lstm: 'There is no future yet: the state affects the loss only through the answer, and the memory — only through the state of the same moment.', gru: 'There is no future yet: the state affects the loss only through the answer.' },
      { lstm: 'Hali kelajak yo‘q: holat yo‘qotishga faqat javob orqali, xotira esa faqat shu vaqt holati orqali ta’sir qiladi.', gru: 'Hali kelajak yo‘q: holat yo‘qotishga faqat javob orqali ta’sir qiladi.' }],
    pB2: [
      { lstm: 'Состояние вошло во все четыре суммы следующего момента — четыре вклада. У памяти два пути: через своё состояние и прямая дорога в следующую память, где стоит только множитель $\\mathbf f_{t+1}$.', gru: 'Состояние ушло в следующий момент по четырём путям: в два вентиля, в приглушённое прошлое и по прямой дороге с множителем $1 - \\mathbf z_{t+1}$. Все вклады складываются.' },
      { lstm: 'The state entered all four sums of the next moment — four contributions. The memory has two paths: through its own state and the direct road into the next memory, where the only factor is $\\mathbf f_{t+1}$.', gru: 'The state went into the next moment along four paths: into two gates, into the damped past and along the direct road with the factor $1 - \\mathbf z_{t+1}$. All contributions add up.' },
      { lstm: 'Holat keyingi vaqtning to‘rttala yig‘indisiga kirgan — to‘rtta hissa. Xotiraning ikki yo‘li bor: o‘z holati orqali va keyingi xotiraga to‘g‘ri yo‘l, unda faqat $\\mathbf f_{t+1}$ ko‘paytuvchi turadi.', gru: 'Holat keyingi vaqtga to‘rt yo‘l bilan o‘tgan: ikki ventilga, susaytirilgan o‘tmishga va $1 - \\mathbf z_{t+1}$ ko‘paytuvchili to‘g‘ri yo‘l bo‘ylab. Barcha hissalar qo‘shiladi.' }],
    pBo: ['У этого момента есть свой ответ, поэтому прибавляется ещё один вклад — через него.', 'This moment has its own answer, so one more contribution is added — through it.', 'Bu vaqtning o‘z javobi bor, shuning uchun u orqali yana bitta hissa qo‘shiladi.'],
    pE: [
      'Для каждого вентиля два шага: сначала производная по самому вентилю — градиент того, что он пропускал, умноженный на то, что через него шло; затем множитель $g(1 - g)$ сигмоиды. У кандидата вместо него $1 - \\tanh^2$.',
      'Two steps for every gate: first the derivative with respect to the gate itself — the gradient of what it let into, times what went through it; then the factor $g(1 - g)$ of the sigmoid. For the candidate it is $1 - \\tanh^2$ instead.',
      'Har bir ventil uchun ikki qadam: avval ventilning o‘zi bo‘yicha hosila — u o‘tkazgan joy gradiyenti undan o‘tgan narsaga ko‘paytiriladi; keyin sigmoidaning $g(1 - g)$ ko‘paytuvchisi. Nomzodda uning o‘rniga $1 - \\tanh^2$.'],
    pG: ['Один и тот же вес работал в каждый момент времени, поэтому его градиент — сумма вкладов: ошибка вентиля на то, на что вес умножался.', 'The same weight worked at every moment of time, so its gradient is a sum of contributions: the error of the gate times what the weight was multiplied by.', 'Bitta vazn har bir vaqtda ishlagan, shuning uchun gradiyenti — hissalar yig‘indisi: ventil xatosi ko‘paytirilgan vazn ko‘paytirilgan narsa.'],
    pGr: ['У кандидата GRU веса $W^{h}$ умножались не на $\\mathbf h_{t-1}$, а на приглушённое прошлое $\\mathbf m_t$ — его и ставим в сумму.', 'In the GRU candidate the weights $W^{h}$ were multiplied not by $\\mathbf h_{t-1}$ but by the damped past $\\mathbf m_t$ — so it goes into the sum.', 'GRU nomzodida $W^{h}$ vaznlar $\\mathbf h_{t-1}$ ga emas, susaytirilgan o‘tmish $\\mathbf m_t$ ga ko‘paytirilgan — yig‘indiga ham u qo‘yiladi.'],
    pClip: [(cut) => (cut ? 'Норма всех градиентов больше порога: умножаем их все на один множитель κ < 1. Направление не меняется, шаг становится короче.' : 'Норма не больше порога: обрезать нечего, κ = 1.'), (cut) => (cut ? 'The norm of all gradients exceeds the threshold: we multiply them all by one factor κ < 1. The direction does not change, the step becomes shorter.' : 'The norm does not exceed the threshold: nothing to clip, κ = 1.'), (cut) => (cut ? 'Barcha gradiyentlar normasi chegaradan katta: hammasini bitta κ < 1 ga ko‘paytiramiz. Yo‘nalish o‘zgarmaydi, qadam qisqaradi.' : 'Norma chegaradan katta emas: qirqadigan narsa yo‘q, κ = 1.')],
    pUp: ['Каждый параметр сдвигаем против градиента: $\\theta + (-\\eta\\,\\partial L/\\partial\\theta)$.', 'Every parameter moves against its gradient: $\\theta + (-\\eta\\,\\partial L/\\partial\\theta)$.', 'Har bir parametrni gradiyentga qarshi siljitamiz: $\\theta + (-\\eta\\,\\partial L/\\partial\\theta)$.'],
    pCheck: [
      (down, pred, far) => 'Прогоняем ту же последовательность ещё раз. Потери ' + (down ? 'уменьшились' : 'не уменьшились — шаг η слишком велик для этой точки') + R`. Прогноз по градиенту: $\Delta L \approx ` + pred + '$.' + (far ? ' Он считает, что наклон по пути не меняется; шаг здесь большой, поэтому прогноз заметно расходится с настоящим изменением.' : ''),
      (down, pred, far) => 'We run the same sequence once more. The loss ' + (down ? 'went down' : 'did not go down — the step η is too big at this point') + R`. The gradient forecast: $\Delta L \approx ` + pred + '$.' + (far ? ' It assumes that the slope stays the same along the way; the step here is large, so the forecast differs noticeably from the real change.' : ''),
      (down, pred, far) => 'O‘sha ketma-ketlikni yana bir marta o‘tkazamiz. Yo‘qotish ' + (down ? 'kamaydi' : 'kamaymadi — bu nuqtada η qadam juda katta') + R`. Gradiyent bo‘yicha bashorat: $\Delta L \approx ` + pred + '$.' + (far ? ' U yo‘l davomida qiyalik o‘zgarmaydi deb hisoblaydi; bu yerda qadam katta, shuning uchun bashorat haqiqiy o‘zgarishdan sezilarli farq qiladi.' : '')],
    rnotes: [(l) => 'Если считать по уже округлённым числам этого разбора, последние знаки разойдутся: ' + l + '. Слева — счёт по округлённым, справа — точное значение, его мы и пишем; в тетради верны оба.', (l) => 'If you compute from the already rounded numbers of this walkthrough, the last digits differ: ' + l + '. On the left is the result from rounded numbers, on the right the exact value, which we write; both are correct in a notebook.', (l) => 'Bu tahlilning yaxlitlangan sonlari bilan hisoblansa, oxirgi raqamlar farq qiladi: ' + l + '. Chapda — yaxlitlangan sonlar bo‘yicha hisob, o‘ngda — aniq qiymat, biz shuni yozamiz; daftarda ikkalasi ham to‘g‘ri.'],
    q: [
      {
        why: ['Зачем вентилю сигмоида, а кандидату tanh?', 'Вентиль — доля, поэтому его значения должны лежать между 0 и 1. Кандидат — содержимое памяти: ему нужны и плюс, и минус, иначе память могла бы только расти.'],
        same: ['Почему все вентили смотрят на одно и то же?', 'Вход и прошлое состояние — всё, что ячейка знает в этот момент. Разные решения получаются из-за разных весов: каждый вентиль учится замечать своё.'],
        sig: ['Почему производная вентиля — $g(1 - g)$?', 'Производная сигмоиды выражается через её же значение: $\\sigma\'(a) = \\sigma(a)(1 - \\sigma(a))$. Поэтому на обратном пути экспоненту считать не нужно: хватает записанного $g$.'],
        tanh: ['Почему производная кандидата — $1 - \\tanh^2$?', '$(\\tanh a)\' = 1 - \\tanh^2 a$: производная выражается через уже записанное значение кандидата.'],
        mid: ['Что значит, что вентиль равен 0,5?', 'Проходит ровно половина. Так бывает, когда сумма равна нулю: вентиль ещё не выбрал, открываться или закрываться.'],
        two: ['Зачем хранить и память, и состояние?', 'Память — архив, состояние — то, что сейчас показано. Сеть может держать что-то в памяти и не показывать, пока это не нужно.'],
        one: ['Почему вентиль обновления один на старое и новое?', 'Доли $1 - z$ и $z$ в сумме дают 1: сколько взяли нового, столько стёрли старого. Поэтому состояние остаётся между −1 и 1, если начиналось там.'],
        road: ['Чем прямая дорога лучше обычной ячейки?', 'В простой ячейке каждый шаг назад умножает градиент на вес и на производную активации. Здесь стоит только вентиль: если он близок к 1, градиент почти не теряется.'],
        old: ['Почему берём старые веса?', 'Все производные считаются в одной точке — на весах прямого прохода. Новые веса появятся только на обновлении.'],
        edge: ['Почему почти закрытый вентиль учится медленно?', 'Множитель $g(1 - g)$ у него близок к нулю: при $g = 0{,}5$ это $0{,}25$, а при $g = 0{,}98$ — всего около $0{,}02$.'],
        sum: ['Почему градиент — сумма, а не последнее значение?', 'Вес использован в каждый момент. Сдвинув его, мы сдвигаем все моменты сразу, и каждый меняет потери. Забыть слагаемое — самая частая ошибка.'],
        clip: ['Зачем обрезать градиент?', 'Вентили спасают от затухания, но не от взрыва. Обрезка по норме ограничивает длину шага, сохраняя направление.'],
      },
      {
        why: ['Why does a gate use the sigmoid and the candidate tanh?', 'A gate is a share, so its values must lie between 0 and 1. The candidate is the content of the memory: it needs both plus and minus, otherwise the memory could only grow.'],
        same: ['Why do all gates look at the same things?', 'The input and the past state are all the cell knows at this moment. Different decisions come from different weights: every gate learns to notice its own things.'],
        sig: ['Why is the derivative of a gate $g(1 - g)$?', 'The derivative of the sigmoid is expressed through its own value: $\\sigma\'(a) = \\sigma(a)(1 - \\sigma(a))$. So on the way back no exponent is needed: the written $g$ is enough.'],
        tanh: ['Why is the derivative of the candidate $1 - \\tanh^2$?', '$(\\tanh a)\' = 1 - \\tanh^2 a$: the derivative is expressed through the already written value of the candidate.'],
        mid: ['What does a gate equal to 0.5 mean?', 'Exactly half gets through. This happens when the sum is zero: the gate has not yet decided whether to open or to close.'],
        two: ['Why keep both the memory and the state?', 'The memory is the archive, the state is what is shown now. The network can hold something in the memory and not show it until it is needed.'],
        one: ['Why is one update gate used for both the old and the new?', 'The shares $1 - z$ and $z$ add up to 1: as much of the old is erased as of the new is taken. So the state stays between −1 and 1 if it started there.'],
        road: ['Why is the direct road better than a simple cell?', 'In a simple cell every step back multiplies the gradient by a weight and by the derivative of the activation. Here there is only a gate: if it is close to 1, almost nothing of the gradient is lost.'],
        old: ['Why do we take the old weights?', 'All derivatives are computed at one point — at the weights of the forward pass. The new weights appear only at the update.'],
        edge: ['Why does an almost closed gate learn slowly?', 'Its factor $g(1 - g)$ is close to zero: at $g = 0.5$ it is $0.25$, and at $g = 0.98$ only about $0.02$.'],
        sum: ['Why is the gradient a sum and not the last value?', 'The weight is used at every moment. Moving it moves all moments at once, and each changes the loss. Forgetting a term is the most common mistake.'],
        clip: ['Why clip the gradient?', 'Gates save from vanishing but not from exploding. Clipping by norm limits the length of the step and keeps the direction.'],
      },
      {
        why: ['Nega ventilda sigmoida, nomzodda esa tanh?', 'Ventil — ulush, shuning uchun qiymatlari 0 va 1 orasida bo‘lishi kerak. Nomzod — xotira mazmuni: unga musbat ham, manfiy ham kerak, aks holda xotira faqat o‘sardi.'],
        same: ['Nega barcha ventillar bitta narsaga qaraydi?', 'Kirish va o‘tgan holat — yacheyka shu vaqtda biladigan hamma narsa. Turli qarorlar turli vaznlardan chiqadi: har bir ventil o‘zinikini payqashni o‘rganadi.'],
        sig: ['Nega ventil hosilasi $g(1 - g)$?', 'Sigmoida hosilasi uning o‘z qiymati orqali yoziladi: $\\sigma\'(a) = \\sigma(a)(1 - \\sigma(a))$. Shuning uchun orqaga yo‘lda eksponentani hisoblash shart emas: yozib qo‘yilgan $g$ yetarli.'],
        tanh: ['Nega nomzod hosilasi $1 - \\tanh^2$?', '$(\\tanh a)\' = 1 - \\tanh^2 a$: hosila nomzodning yozib qo‘yilgan qiymati orqali yoziladi.'],
        mid: ['Ventil 0,5 ga teng bo‘lsa, bu nimani bildiradi?', 'Aynan yarmi o‘tadi. Bu yig‘indi nolga teng bo‘lganda bo‘ladi: ventil ochilish yoki yopilishni hali tanlamagan.'],
        two: ['Nega xotirani ham, holatni ham saqlaymiz?', 'Xotira — arxiv, holat — hozir ko‘rsatilgani. Tarmoq biror narsani xotirada tutib, kerak bo‘lmaguncha ko‘rsatmasligi mumkin.'],
        one: ['Nega eskisi va yangisi uchun bitta yangilash ventili?', '$1 - z$ va $z$ ulushlar yig‘indisi 1: yangisidan qancha olinsa, eskisidan shuncha o‘chiriladi. Shuning uchun holat −1 va 1 orasida boshlangan bo‘lsa, shu yerda qoladi.'],
        road: ['To‘g‘ri yo‘l oddiy yacheykadan nimasi bilan yaxshi?', 'Oddiy yacheykada har bir orqaga qadam gradiyentni vaznga va aktivatsiya hosilasiga ko‘paytiradi. Bu yerda faqat ventil turadi: u 1 ga yaqin bo‘lsa, gradiyent deyarli yo‘qolmaydi.'],
        old: ['Nega eski vaznlarni olamiz?', 'Barcha hosilalar bitta nuqtada — to‘g‘ri o‘tish vaznlarida hisoblanadi. Yangi vaznlar faqat yangilashda paydo bo‘ladi.'],
        edge: ['Nega deyarli yopiq ventil sekin o‘rganadi?', 'Uning $g(1 - g)$ ko‘paytuvchisi nolga yaqin: $g = 0{,}5$ da $0{,}25$, $g = 0{,}98$ da esa bor-yo‘g‘i taxminan $0{,}02$.'],
        sum: ['Nega gradiyent oxirgi qiymat emas, yig‘indi?', 'Vazn har bir vaqtda ishlatilgan. Uni siljitsak, barcha vaqtlar birdaniga siljiydi va har biri yo‘qotishni o‘zgartiradi. Qo‘shiluvchini unutish — eng ko‘p uchraydigan xato.'],
        clip: ['Gradiyentni nega qirqamiz?', 'Ventillar so‘nishdan saqlaydi, portlashdan emas. Norma bo‘yicha qirqish qadam uzunligini cheklaydi, yo‘nalishini saqlaydi.'],
      },
    ],
  });

  function walkOf(p, lang, n, K) {
    const kind = p.kind;
    const s = p[kind];
    const lg = L3(lang);
    const X = T[lg];
    const F = (v) => tight(fit(v, s));
    const it = G.runOf(p, n + 1);
    const M = it[n];
    const M2 = it[n + 1];
    const { N, dm: d, BY, bar, C } = M;
    const g = M.g;
    const W = G.writer(M, lang, K);
    const { nt, pn } = W;
    const gv = (x) => K.ntex(x, lang, 8);
    const rv = (x) => {
      const q = Number(String(K.num(x, lang, 4)).replace(',', '.').replace('−', '-'));
      return Number.isFinite(q) && Math.abs(q - x) <= 1e-3 ? q : x;
    };
    const steps = [];
    const rounds = [];
    const Q = Object.assign({}, WP.TX[lg].q, X.q);
    const qa = (...ks) => ks.map((k) => ({ q: F(Q[k][0]), a: [F(Q[k][1])] }));
    const add = (o) => steps.push(Object.assign({ text: [], qa: [], round: rounds.length ? [X.rnotes(rounds.splice(0).join('; '))] : [], hl: null, gphase: 'fw' }, o, { text: (o.text || []).map(F) }));
    const chk = (name, exact, shown) => {
      if (Number.isFinite(shown) && nt(exact) !== nt(shown)) rounds.push('$' + name + '$: $' + nt(shown) + '$ → $' + nt(exact) + '$');
    };
    const rg = {};
    M.nodes.forEach((x) => { rg[x.id] = rv(g[x.id]); });
    const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
    const gname = (q) => (lg === 'ru' ? GEN_RU[q] : GATE[kind][lg][q][0]);
    /** Величина прямого прохода: формула буквами, затем с числами. */
    const fwd = (id) => {
      const x = BY[id];
      if (!x.act) chk(x.tex, g[id], x.f(rg)); // σ, tanh и softmax от округлённого числа — на калькуляторе; суммы и произведения — в тетради
      return x.act || (x.role === 'h' && C.mem) ? [x.tex + ' = ' + x.ftex + ' = ' + W.num(id) + ' = ' + nt(g[id])] : [x.tex + ' = ' + x.ftex, '= ' + W.num(id) + ' = ' + nt(g[id])];
    };
    /** Производная: сумма по стрелкам буквами, затем числами. */
    const bwd = (id) => {
      const l = W.terms(id);
      chk(W.dN(id), bar[id], l.reduce((q, z) => q + rv(bar[z.c]) * BY[z.c].d[id](rg), 0));
      const num = W.grad(id);
      const one = num === nt(bar[id]) || num === pn(bar[id]);
      return l.length > 1 && !one ? [W.dN(id) + ' = ' + W.gradF(id), '= ' + num + ' = ' + nt(bar[id])] : [W.dN(id) + ' = ' + W.gradF(id) + (one ? '' : ' = ' + num) + ' = ' + nt(bar[id])];
    };
    const at = (r, t) => J(d.nH).map((i) => r + '.' + t + '.' + i);
    const lines = (ids, f) => [].concat(...ids.map(f));
    const list = (ids, f) => ids.map((id) => BY[id].tex + ' = ' + f(g[id])).join(',\\quad ');
    const par = (q) => M.nodes.filter((x) => x.kind === 'param' && (q ? x.g === q : !x.g)).map((x) => x.id);

    // ---------- условие
    const nI = J(d.nI);
    const fm = G.gateFormulas(kind, s).map((f) => f.replace(/^\$|\$$/g, ''));
    const nf = G.netFormula(kind, s);
    add({
      id: 'given', phase: 'given', title: X.tGiven,
      tex: [
        list([].concat(...J(d.T).map((t) => nI.map((j) => 'x.' + t + '.' + j))), gv),
        list(at('h', 0).concat(C.mem ? at('c', 0) : []), gv) + ',\\qquad ' + list(M.nodes.filter((x) => x.role === 'y').map((x) => x.id), gv),
        ...C.gates.map((q) => list(par(q), n ? nt : gv)), list(par(''), n ? nt : gv),
        ...fm, ...nf.split(',\\qquad ').filter((f) => !fm.includes(f)),
        '\\eta = ' + gv(s.eta) + (s.clip > 0 ? ',\\qquad \\tau = ' + gv(s.clip) : ''),
      ],
      text: [X.pGiven[kind]], qa: qa('digits', 'same', 'why'), hl: { stage: 'x' }, keys: [],
    });
    // ---------- вперёд
    J(d.T).forEach((t) => {
      const gs = C.gates.filter((q) => C.fw[q] === 'g');
      add({ id: 'g-' + t, phase: 'fw', title: X.tGate[kind](t), tex: [].concat(...gs.map((q) => lines(at('a' + q, t).concat(at(q === C.cand ? 'k' : q, t)), fwd))), text: [X.pGate].concat(t > 1 ? [X.pGate2(t)] : []), qa: t === 1 ? qa('sig', 'mid') : [], keys: ['g' + t + '_' + n], hl: { stage: 'gate', time: t } });
      if (!C.mem) add({ id: 'k-' + t, phase: 'fw', title: X.tCand(t), tex: lines(at('m', t).concat(at('ah', t), at('k', t)), fwd), text: [X.pCand], qa: t === 1 ? qa('tanh') : [], keys: ['k' + t + '_' + n], hl: { stage: 'cand', time: t } });
      add({ id: 'm-' + t, phase: 'fw', title: X.tMem[kind](t), tex: lines((C.mem ? at('c', t) : []).concat(at('h', t)), fwd), text: [X.pMem[kind]], qa: t === 1 ? qa(C.mem ? 'two' : 'one') : [], keys: ['m' + t + '_' + n], hl: { stage: 'h', time: t } });
    });
    const outs = (r) => [].concat(...d.outs.map((t) => J(d.nO).map((i) => r + '.' + t + '.' + i)));
    add({ id: 'out', phase: 'fw', title: X.tOut, tex: lines((M.lin ? [] : outs('s')).concat(outs('yh')), fwd), text: [X.pOut], keys: ['fo_' + n], hl: { stage: 'o' } });
    const ls = d.all ? d.outs.map((t) => 'Lt.' + t).concat('L') : ['L'];
    add({ id: 'loss', phase: 'loss', title: X.tLoss, tex: lines(ls, (id) => [BY[id].tex + ' = ' + BY[id].ftex, '= ' + W.num(id) + ' = ' + nt(g[id], 5)]), text: [X.pLoss], qa: s.loss === 'mse' ? qa('half') : [], keys: ['loss_' + n], hl: { stage: 'L' } });
    // ---------- назад
    const io = outs(M.lin ? 'yh' : 's');
    add({ id: 'dy', phase: 'bw', title: X.tDy, tex: io.map((id, k) => W.dN(id) + ' = ' + BY[outs('yh')[k]].tex + ' - ' + BY[outs('y')[k]].tex + ' = ' + nt(g[outs('yh')[k]]) + ' - ' + pn(g[outs('y')[k]]) + ' = ' + nt(bar[id])), text: [X.pDy], keys: ['dy_' + n], hl: { stage: 'o' }, gphase: 'bw' });
    add({ id: 'gv', phase: 'bw', title: X.tGv, tex: lines(par(''), bwd), text: [X.pGv], keys: ['gv_' + n], hl: { stage: 'p', gate: 'y' }, gphase: 'bw' });
    for (let t = d.T; t >= 1; t--) {
      const last = t === d.T;
      add({ id: 'b-' + t, phase: 'bw', title: X.tB[kind](t), tex: lines(at('h', t).concat(C.mem ? at('c', t) : []), bwd), text: [last ? X.pB[kind] : X.pB2[kind]].concat(!last && d.outs.includes(t) ? [X.pBo] : []), qa: last ? qa('old') : t === d.T - 1 ? qa('road') : [], keys: ['b' + t + '_' + n], hl: { stage: 'h', time: t }, gphase: 'bw' });
      const rs = C.mem ? ['f', 'af', 'i', 'ai', 'o', 'ao', 'k', 'ac'] : ['k', 'ah', 'm', 'r', 'ar', 'z', 'az'];
      add({ id: 'e-' + t, phase: 'bw', title: X.tE(t), tex: lines([].concat(...rs.map((r) => at(r, t))), bwd), text: [X.pE], qa: last ? qa('edge') : [], keys: ['e' + t + '_' + n], hl: { stage: 'gate', time: t }, gphase: 'bw' });
    }
    C.gates.forEach((q, k) => add({ id: 'G-' + q, phase: 'bw', title: X.tG(cap(gname(q)) === gname(q) || lg !== 'uz' ? gname(q) : cap(gname(q))), tex: lines(par(q), bwd), text: [X.pG].concat(!C.mem && q === C.cand ? [X.pGr] : []), qa: k ? [] : qa('sum'), keys: ['g' + q + '_' + n], hl: { stage: 'p', gate: q }, gphase: 'bw' }));
    // ---------- обрезка
    const all = M.nodes.filter((x) => x.kind === 'param');
    const S2 = all.reduce((q, x) => q + bar[x.id] ** 2, 0);
    const kap = M.kap;
    const cut = s.clip > 0;
    if (cut) add({ id: 'clip', phase: 'bw', title: X.tClip, tex: [N.gn(n)[1] + ' = \\sqrt{' + all.map((x) => K.sqTex(pn(bar[x.id]))).join(' + ') + '} = ' + nt(M.norm), N.kc(n)[1] + ' = \\min\\Bigl(1,\\ \\frac{' + gv(s.clip) + '}{' + nt(M.norm) + '}\\Bigr) = ' + nt(kap)], text: [X.pClip(kap < 1)], qa: qa('clip'), keys: ['cl_' + n], hl: { stage: 'p' }, gphase: 'bw' });
    // ---------- обновление
    const table = [];
    const pw = n ? nt : gv;
    const upd = (ids) => ids.map((id) => {
      const x = BY[id];
      const w1 = M2.g[id];
      table.push({ tex: x.tex, was: g[id], g: bar[id], now: w1 });
      const dw = -s.eta * (cut ? kap : 1) * bar[id];
      chk(M2.BY[id].tex, w1, (n ? rv(g[id]) : g[id]) + rv(-s.eta * (cut ? rv(kap) : 1) * rv(bar[id])));
      return M2.BY[id].tex + ' = ' + pw(g[id]) + ' + (-' + gv(s.eta) + (cut ? '\\cdot ' + nt(kap) : '') + '\\cdot ' + pn(bar[id]) + ') = ' + pw(g[id]) + ' + ' + pn(dw) + ' = ' + nt(w1);
    });
    C.gates.forEach((q, k) => add({ id: 'u-' + q, phase: 'up', title: X.tU(GATE[kind][lg][q][0]), tex: upd(par(q)), text: k ? [] : [X.pUp], qa: k ? [] : qa('minus'), keys: ['u' + q + '_' + n, 'g' + q + '_' + n], hl: { stage: 'p', gate: q }, gphase: 'up' }));
    add({ id: 'u-v', phase: 'up', title: X.tUv, tex: upd(par('')), text: [], keys: ['uv_' + n, 'gv_' + n], hl: { stage: 'p', gate: 'y' }, gphase: 'up' });
    // ---------- проверка
    const dL = M2.g.L - g.L;
    const pred = -s.eta * (cut ? kap : 1) * S2;
    const l2 = (ids) => ids.map((id) => M2.BY[id].tex + ' = ' + nt(M2.g[id])).join(',\\quad ');
    add({
      id: 'check', phase: 'check', title: X.tCheck,
      tex: [].concat(...J(d.T).map((t) => (C.mem ? [l2(at('c', t).concat(at('h', t)))] : [l2(at('h', t))])), [l2(outs('yh')),
        M2.BY.L.tex + ' = ' + nt(M2.g.L) + ',\\qquad \\Delta L = ' + nt(M2.g.L) + ' - ' + pn(g.L) + ' = ' + nt(dL),
        '-\\eta' + (cut ? '\\,\\kappa' : '') + '\\,\\|\\nabla L\\|^2 = -' + gv(s.eta) + (cut ? '\\cdot ' + nt(kap) : '') + '\\cdot ' + nt(S2) + ' = ' + nt(pred)]),
      text: [X.pCheck(dL < 0, nt(pred), !(dL / pred > 0.67 && dL / pred < 1.5))], qa: qa('pred'), keys: [].concat(...J(d.T).map((t) => ['g' + t, 'm' + t].concat(C.mem ? [] : ['k' + t]).map((k) => k + '_' + (n + 1))), ['fo_' + (n + 1), 'loss_' + (n + 1), 'gv_' + n], C.gates.map((q) => 'g' + q + '_' + n)), hl: { stage: 'L' }, gphase: 're',
    });
    const of = steps.length;
    steps.forEach((x, i) => { x.n = i + 1; x.of = of; });
    return { t: n, count: of, steps, table, L0: g.L, L1: M2.g.L, arch: kind.toUpperCase() + ' ' + G.archShort(s), nt, gv };
  }

  G.KINDS.forEach((kind) => { WP.ADAPT[kind] = { walkOf, views: () => MC.rnnViews, TX: T, core: () => MC.rnnTrainer._pure }; });
  MC.gatedWalk = { TX: T, walkOf };
})(typeof window !== 'undefined' ? window : globalThis);

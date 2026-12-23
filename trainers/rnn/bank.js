/* =====================================================================================
 * Встроенный набор тренажёра «Рекуррентная сеть» (MC.rnnBank): задачи, которые работают без ИИ-сервера.
 * Каждую задачу проверяет validate ядра (tests/js/rnntrainer.test.js и gatedtrainer.test.js): размеры в пределах LIM, нет излома ReLU,
 * числа конечны, потери после каждого шага обучения меньше, чем до него. Тексты — на трёх языках.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const t3 = (ru, en, uz) => ({ ru, en, uz });
  const R = String.raw;
  const rnn = (x, U, W, b, V, c, y, o) => Object.assign({ x, h0: b.map(() => 0), U, W, b, V, c, y, act: 'tanh', out: 'id', loss: 'mse', mode: 'last', clip: 0, eta: 0.1, steps: 1 }, o);
  /** Ячейка с вентилями: веса буквы — [u, w, b] у одного нейрона или [U, W, b] у матриц. */
  const gated = (g, x, V, by, y, o) => {
    const gates = Object.fromEntries(Object.entries(g).map(([k, [U, W, b]]) => [k, Array.isArray(U) ? { U, W, b } : { U: [[U]], W: [[W]], b: [b] }]));
    return Object.assign({ x, h0: Object.values(gates)[0].b.map(() => 0), gates, V, by, y, out: 'id', loss: 'mse', mode: 'last', clip: 0, eta: 0.1, steps: 1 }, o);
  };
  MC.rnnBank = [
    // ------------------------------------------------------------------ уровень 1
    {
      key: 'rn-first-t2', kind: 'rnn', level: 1,
      title: t3('Первая рекуррентная сеть: два шага времени', 'The first recurrent network: two time steps', 'Birinchi rekurrent tarmoq: ikki vaqt qadami'),
      story: t3('На вход приходят два числа подряд, память — одно число. Ответ читается после второго шага.', 'Two numbers arrive one after another, the memory is one number. The answer is read after the second step.', 'Kirishga ketma-ket ikki son keladi, xotira — bitta son. Javob ikkinchi qadamdan keyin o‘qiladi.'),
      idea: t3(R`Вес $w$ один, а в градиенте два слагаемых — по одному на шаг времени; при $h_0 = 0$ первое равно нулю.`, R`There is one weight $w$, but its gradient has two terms — one per time step; with $h_0 = 0$ the first one is zero.`, R`$w$ vazn bitta, gradiyentida esa ikki qo‘shiluvchi — har vaqt qadamiga bittadan; $h_0 = 0$ da birinchisi nolga teng.`),
      rnn: rnn([[1], [0.5]], [[0.5]], [[0.8]], [0], [[1]], [0], [[1]], { eta: 0.5 }),
    },
    {
      key: 'rn-relu-sum', kind: 'rnn', level: 1,
      title: t3('ReLU-ячейка складывает последовательность', 'A ReLU cell adds up the sequence', 'ReLU yacheyka ketma-ketlikni qo‘shadi'),
      story: t3(R`При $u = w = 1$ и $b = 0$ ячейка с ReLU копит сумму входов: $1$, $3$, $6$. Здесь память чуть «протекает»: $w = 0{,}9$. Нужно выучить сумму трёх чисел.`, R`With $u = w = 1$ and $b = 0$ a ReLU cell accumulates the sum of the inputs: $1$, $3$, $6$. Here the memory leaks a little: $w = 0.9$. The network has to learn the sum of three numbers.`, R`$u = w = 1$ va $b = 0$ da ReLU yacheyka kirishlar yig‘indisini to‘playdi: $1$, $3$, $6$. Bu yerda xotira biroz «sizadi»: $w = 0{,}9$. Uch son yig‘indisini o‘rganish kerak.`),
      idea: t3(R`У ReLU $\varphi' = 1$: по пути в прошлое ошибка каждый раз умножается только на $w$.`, R`For ReLU $\varphi' = 1$: on its way into the past the error is multiplied only by $w$ each time.`, R`ReLU da $\varphi' = 1$: o‘tmishga yo‘lda xato har safar faqat $w$ ga ko‘paytiriladi.`),
      rnn: rnn([[1], [2], [3]], [[1]], [[0.9]], [0], [[1]], [0], [[6]], { act: 'relu', eta: 0.01 }),
    },
    {
      key: 'rn-fade-t3', kind: 'rnn', level: 1,
      title: t3('Первый вход тает в памяти', 'The first input fades in the memory', 'Birinchi kirish xotirada so‘nadi'),
      story: t3('Сигнал приходит только на первом шаге, дальше — нули. Прямой и обратный проход без обновления весов.', 'The signal arrives only at the first step, then come zeros. A forward and a backward pass without updating the weights.', 'Signal faqat birinchi qadamda keladi, keyin — nollar. Vaznlarni yangilamasdan to‘g‘ri va teskari o‘tish.'),
      idea: t3(R`$\delta_1$ получается из $\delta_3$ двумя умножениями на $w\,\varphi'$ — вот как затухает градиент.`, R`$\delta_1$ comes from $\delta_3$ by two multiplications by $w\,\varphi'$ — this is how the gradient vanishes.`, R`$\delta_1$ $\delta_3$ dan $w\,\varphi'$ ga ikki marta ko‘paytirib olinadi — gradiyent shunday so‘nadi.`),
      rnn: rnn([[1], [0], [0]], [[1]], [[0.5]], [0], [[2]], [0], [[1]], { steps: 0 }),
    },
    {
      key: 'rn-temp', kind: 'rnn', level: 1,
      title: t3('Прогноз температуры по трём дням', 'Temperature forecast from three days', 'Uch kun bo‘yicha harorat prognozi'),
      story: t3('Отклонения температуры от нормы за три дня (в десятках градусов); сеть предсказывает четвёртый день.', 'Deviations of the temperature from the norm over three days (in tens of degrees); the network predicts the fourth day.', 'Uch kunlik haroratning me’yordan og‘ishi (o‘nlab daraja); tarmoq to‘rtinchi kunni bashorat qiladi.'),
      idea: t3('Все три дня проходят через одни и те же веса; прогноз — чтение из последнего состояния.', 'All three days go through the same weights; the forecast is read from the last state.', 'Uchala kun bir xil vaznlardan o‘tadi; prognoz — oxirgi holatdan o‘qish.'),
      rnn: rnn([[0.2], [0.4], [0.5]], [[1]], [[0.6]], [0.1], [[0.8]], [0], [[0.7]], { eta: 0.2, labels: { x: ['1', '2', '3'], y: [] } }),
    },
    {
      key: 'rn-negw', kind: 'rnn', level: 1,
      title: t3('Отрицательный вес памяти', 'A negative memory weight', 'Manfiy xotira vazni'),
      story: t3(R`При $w < 0$ состояние качается: прошлое входит в сумму с обратным знаком.`, R`With $w < 0$ the state swings: the past enters the sum with the opposite sign.`, R`$w < 0$ da holat tebranadi: o‘tmish yig‘indiga teskari ishora bilan kiradi.`),
      idea: t3('Следите за знаками: ошибка на шаге назад тоже меняет знак.', 'Watch the signs: the error also changes its sign one step back.', 'Ishoralarga e’tibor bering: bir qadam orqada xato ham ishorasini o‘zgartiradi.'),
      rnn: rnn([[1], [-1]], [[0.6]], [[-1]], [0.2], [[1.5]], [0.1], [[-0.5]], { eta: 0.1 }),
    },
    // ------------------------------------------------------------------ LSTM и GRU: уровень 1
    {
      key: 'ls-first-t2', kind: 'lstm', level: 1,
      title: t3('Первая ячейка LSTM: два шага времени', 'The first LSTM cell: two time steps', 'Birinchi LSTM yacheykasi: ikki vaqt qadami'),
      story: t3('Одно число на входе, одно в памяти. Сдвиг вентиля забывания равен 1 — так LSTM обычно и начинают обучать, чтобы память сначала сохранялась.', 'One number at the input, one in the memory. The bias of the forget gate is 1 — this is how LSTM training usually starts, so that the memory is kept at first.', 'Kirishda bitta son, xotirada bitta son. Unutish ventilining siljishi 1 ga teng — LSTM odatda shunday boshlanadi, avvaliga xotira saqlanib tursin.'),
      idea: t3(R`Память меняется сложением: $c_t = f_t c_{t-1} + i_t\tilde c_t$; обучающий сигнал к $c_1$ приходит с множителем $f_2$.`, R`The memory changes by addition: $c_t = f_t c_{t-1} + i_t\tilde c_t$; the training signal reaches $c_1$ with the factor $f_2$.`, R`Xotira qo‘shish bilan o‘zgaradi: $c_t = f_t c_{t-1} + i_t\tilde c_t$; o‘rgatuvchi signal $c_1$ ga $f_2$ ko‘paytuvchi bilan keladi.`),
      lstm: gated({ f: [0.5, 0.5, 1], i: [1, 0.5, 0], o: [1, -0.5, 0], c: [1, 0.5, 0] }, [[1], [0.5]], [[1]], [0], [[1]], { c0: [0], eta: 0.5 }),
    },
    {
      key: 'gr-first-t2', kind: 'gru', level: 1,
      title: t3('Первая ячейка GRU: два шага времени', 'The first GRU cell: two time steps', 'Birinchi GRU yacheykasi: ikki vaqt qadami'),
      story: t3('Те же два входа и та же цель, что у первой LSTM, но вентилей два, а отдельной памяти нет.', 'The same two inputs and the same target as for the first LSTM, but there are two gates and no separate memory.', 'Birinchi LSTM dagi o‘sha ikki kirish va o‘sha maqsad, lekin ventil ikkita, alohida xotira esa yo‘q.'),
      idea: t3(R`Состояние — смесь: доля $z_t$ кандидата и доля $1 - z_t$ прошлого; вентиль сброса влияет только на кандидата.`, R`The state is a blend: the share $z_t$ of the candidate and the share $1 - z_t$ of the past; the reset gate affects only the candidate.`, R`Holat — aralashma: nomzodning $z_t$ ulushi va o‘tmishning $1 - z_t$ ulushi; tashlash ventili faqat nomzodga ta’sir qiladi.`),
      gru: gated({ z: [1, 0.5, 0], r: [0.5, 0.5, 0], h: [1, 0.5, 0] }, [[1], [0.5]], [[1]], [0], [[1]], { eta: 0.5 }),
    },
    {
      key: 'ls-keep-t3', kind: 'lstm', level: 1,
      title: t3('Память держит первый вход', 'The memory holds the first input', 'Xotira birinchi kirishni saqlaydi'),
      story: t3('Сигнал приходит только на первом шаге, дальше нули. Вентиль забывания почти открыт. Сравните с задачей «Первый вход тает в памяти» у простой ячейки. Обновления весов нет.', 'The signal arrives only at the first step, then come zeros. The forget gate is almost open. Compare with the problem “The first input fades in the memory” for the simple cell. No weight update.', 'Signal faqat birinchi qadamda keladi, keyin nollar. Unutish ventili deyarli ochiq. Oddiy yacheykaning «Birinchi kirish xotirada so‘nadi» masalasi bilan solishtiring. Vaznlar yangilanmaydi.'),
      idea: t3(R`По памяти градиент умножается только на $f_t \approx 0{,}95$, поэтому к первому шагу он доходит почти целым.`, R`Along the memory the gradient is multiplied only by $f_t \approx 0.95$, so it reaches the first step almost intact.`, R`Xotira bo‘ylab gradiyent faqat $f_t \approx 0{,}95$ ga ko‘paytiriladi, shuning uchun birinchi qadamga deyarli butun yetib keladi.`),
      lstm: gated({ f: [0, 0, 3], i: [4, 0, -2], o: [0, 0, 1], c: [2, 0, 0] }, [[1], [0], [0]], [[1]], [0], [[1]], { c0: [0], steps: 0 }),
    },
    {
      key: 'gr-copy-t3', kind: 'gru', level: 1,
      title: t3('GRU пропускает паузу', 'A GRU skips the pause', 'GRU tanaffusni o‘tkazib yuboradi'),
      story: t3('Вход есть только на первом шаге. Вентиль обновления открывается на сигнал и почти закрыт на нулях. Обновления весов нет.', 'There is an input only at the first step. The update gate opens at the signal and is almost closed at zeros. No weight update.', 'Kirish faqat birinchi qadamda bor. Yangilash ventili signalda ochiladi, nollarda deyarli yopiq. Vaznlar yangilanmaydi.'),
      idea: t3(R`Пока $z_t$ мал, состояние просто копируется, а градиент идёт прямым путём с множителем $1 - z_t$.`, R`While $z_t$ is small, the state is simply copied, and the gradient takes the direct path with the factor $1 - z_t$.`, R`$z_t$ kichik bo‘lsa, holat shunchaki nusxalanadi, gradiyent esa $1 - z_t$ ko‘paytuvchi bilan to‘g‘ri yo‘ldan ketadi.`),
      gru: gated({ z: [5, 0, -3], r: [0, 0, 0], h: [2, 0.5, 0] }, [[1], [0], [0]], [[1]], [0], [[1]], { steps: 0 }),
    },
    // ------------------------------------------------------------------ уровень 2
    {
      key: 'rn-all-t3', kind: 'rnn', level: 2,
      title: t3('Ответ на каждом шаге: потери складываются', 'An answer at every step: the losses add up', 'Har qadamda javob: yo‘qotishlar qo‘shiladi'),
      story: t3('Сеть предсказывает следующий элемент ряда после каждого входа.', 'The network predicts the next element of the series after every input.', 'Tarmoq har kirishdan keyin qatorning keyingi elementini bashorat qiladi.'),
      idea: t3(R`У $h_1$ и $h_2$ два пути к потерям — через свой ответ и через следующее состояние: $\frac{\partial L}{\partial h_t} = v\,\delta^{\circ}_t + w\,\delta_{t+1}$.`, R`$h_1$ and $h_2$ have two paths to the loss — through their own answer and through the next state: $\frac{\partial L}{\partial h_t} = v\,\delta^{\circ}_t + w\,\delta_{t+1}$.`, R`$h_1$ va $h_2$ dan yo‘qotishga ikki yo‘l bor — o‘z javobi orqali va keyingi holat orqali: $\frac{\partial L}{\partial h_t} = v\,\delta^{\circ}_t + w\,\delta_{t+1}$.`),
      rnn: rnn([[0.5], [1], [0.5]], [[1]], [[0.5]], [0], [[1]], [0.2], [[1], [0.5], [0]], { mode: 'all', eta: 0.1 }),
    },
    {
      key: 'rn-state2', kind: 'rnn', level: 2,
      title: t3('Состояние из двух чисел', 'A state of two numbers', 'Ikki sonli holat'),
      story: t3(R`Память — вектор $\mathbf h_t$ из двух чисел, $W$ — матрица $2\times 2$: каждый нейрон видит всё прошлое состояние.`, R`The memory is a vector $\mathbf h_t$ of two numbers, $W$ is a $2\times 2$ matrix: every neuron sees the whole previous state.`, R`Xotira — ikki sonli $\mathbf h_t$ vektor, $W$ — $2\times 2$ matritsa: har bir neyron butun oldingi holatni ko‘radi.`),
      idea: t3(R`Вперёд идёт строка $W$, назад — столбец: $W^{\mathsf T}\boldsymbol\delta_{t+1}$.`, R`Forward goes a row of $W$, back — a column: $W^{\mathsf T}\boldsymbol\delta_{t+1}$.`, R`Oldinga $W$ satri, orqaga — ustuni ketadi: $W^{\mathsf T}\boldsymbol\delta_{t+1}$.`),
      rnn: rnn([[1], [-0.5]], [[0.5], [-1]], [[0.6, -0.4], [0.2, 0.5]], [0, 0.1], [[1, -0.5]], [0], [[1]], { eta: 0.2 }),
    },
    {
      key: 'rn-spam-sig', kind: 'rnn', level: 2,
      title: t3('Тон отзыва: сигмоида на последнем шаге', 'Review tone: a sigmoid at the last step', 'Sharh ohangi: oxirgi qadamda sigmoida'),
      story: t3('Слова отзыва заменены числами: «не» — $-1$, «плохо» — $-0{,}5$, «совсем» — $0{,}5$. Сеть даёт вероятность, что отзыв хороший.', 'The words of a review are replaced by numbers: “not” — $-1$, “bad” — $-0.5$, “at all” — $0.5$. The network gives the probability that the review is good.', 'Sharh so‘zlari sonlar bilan almashtirilgan: «emas» — $-1$, «yomon» — $-0{,}5$, «sira» — $0{,}5$. Tarmoq sharh yaxshi bo‘lish ehtimolini beradi.'),
      idea: t3(R`Сигмоида с бинарной перекрёстной энтропией даёт на выходе $\delta^{\circ} = \hat y - y$ — дальше обычный BPTT.`, R`A sigmoid with binary cross-entropy gives $\delta^{\circ} = \hat y - y$ at the output — then comes ordinary BPTT.`, R`Binar kross-entropiyali sigmoida chiqishda $\delta^{\circ} = \hat y - y$ beradi — keyin oddiy BPTT.`),
      rnn: rnn([[-1], [-0.5], [0.5]], [[1]], [[-0.8]], [0], [[2]], [0], [[1]], { out: 'sig', loss: 'bce', eta: 0.3 }),
    },
    {
      key: 'rn-h0', kind: 'rnn', level: 2,
      title: t3('Начальное состояние не нулевое', 'A non-zero initial state', 'Noldan farqli boshlang‘ich holat'),
      story: t3(R`Последовательность продолжает прежнюю: память пришла с прошлого куска текста, $h_0 = (0{,}5;\ -0{,}5)$.`, R`The sequence continues a previous one: the memory came from the last chunk of text, $h_0 = (0.5,\ -0.5)$.`, R`Ketma-ketlik oldingisini davom ettiradi: xotira matnning oldingi bo‘lagidan kelgan, $h_0 = (0{,}5;\ -0{,}5)$.`),
      idea: t3(R`При $h_0 \ne 0$ первый шаг времени тоже даёт вклад в $\frac{\partial L}{\partial W}$: $\boldsymbol\delta_1 h_0^{\mathsf T}$.`, R`With $h_0 \ne 0$ the first time step also contributes to $\frac{\partial L}{\partial W}$: $\boldsymbol\delta_1 h_0^{\mathsf T}$.`, R`$h_0 \ne 0$ da birinchi vaqt qadami ham $\frac{\partial L}{\partial W}$ ga hissa qo‘shadi: $\boldsymbol\delta_1 h_0^{\mathsf T}$.`),
      rnn: rnn([[0.5], [1]], [[1], [0.5]], [[0.5, 0.5], [-0.5, 1]], [0, 0], [[1, 1]], [0], [[0]], { h0: [0.5, -0.5], act: 'sig', eta: 0.2 }),
    },
    {
      key: 'rn-in2', kind: 'rnn', level: 2,
      title: t3('Два признака на каждом шаге', 'Two features at every step', 'Har qadamda ikki belgi'),
      story: t3('Каждый день — два числа: спрос и цена. Память — одно число, ответ — прогноз.', 'Every day brings two numbers: demand and price. The memory is one number, the answer is a forecast.', 'Har kuni ikki son: talab va narx. Xotira — bitta son, javob — prognoz.'),
      idea: t3(R`Градиент строки $U$ — сумма по времени $\delta_t\mathbf x_t^{\mathsf T}$: у каждого признака своя сумма.`, R`The gradient of a row of $U$ is the sum over time $\delta_t\mathbf x_t^{\mathsf T}$: every feature has its own sum.`, R`$U$ satri gradiyenti — vaqt bo‘yicha $\delta_t\mathbf x_t^{\mathsf T}$ yig‘indi: har belgining o‘z yig‘indisi bor.`),
      rnn: rnn([[1, 0.5], [0.8, 0.6], [1.2, 0.4]], [[0.6, -0.8]], [[0.5]], [0.1], [[1.5]], [-0.2], [[1]], { eta: 0.1 }),
    },
    {
      key: 'rn-sig-mse', kind: 'rnn', level: 2,
      title: t3('Сигмоида и внутри, и на выходе', 'A sigmoid both inside and at the output', 'Sigmoida ham ichida, ham chiqishda'),
      story: t3('Сигмоидная ячейка и сигмоидный выход с квадратичными потерями — так писали первые рекуррентные сети.', 'A sigmoid cell and a sigmoid output with squared loss — this is how the first recurrent networks were written.', 'Sigmoidali yacheyka va kvadratik yo‘qotishli sigmoidali chiqish — ilk rekurrent tarmoqlar shunday yozilgan.'),
      idea: t3(R`$\sigma' \le 0{,}25$: каждый шаг назад гасит ошибку не меньше чем вчетверо (при $|w| \le 1$).`, R`$\sigma' \le 0.25$: every step back reduces the error at least fourfold (for $|w| \le 1$).`, R`$\sigma' \le 0{,}25$: orqaga har qadam xatoni kamida to‘rt marta so‘ndiradi ($|w| \le 1$ da).`),
      rnn: rnn([[1], [0], [1]], [[1]], [[1]], [-0.5], [[2]], [-1], [[1]], { act: 'sig', out: 'sig', eta: 1 }),
    },
    // ------------------------------------------------------------------ LSTM и GRU: уровень 2
    {
      key: 'ls-spam', kind: 'lstm', level: 2,
      title: t3('Отзыв из трёх слов: хороший или плохой', 'A review of three words: good or bad', 'Uch so‘zli sharh: yaxshimi yoki yomonmi'),
      story: t3('У каждого слова одна оценка: «не» — −1, «плохой» — −0,5, «фильм» — 0. Сигмоида даёт вероятность хорошего отзыва. Память и состояние начинаются не с нуля.', 'Every word has one score: “not” is −1, “bad” is −0.5, “movie” is 0. The sigmoid gives the probability of a good review. The memory and the state do not start from zero.', 'Har bir so‘zning bitta bahosi bor: «emas» — −1, «yomon» — −0,5, «film» — 0. Sigmoida yaxshi sharh ehtimolini beradi. Xotira va holat noldan boshlanmaydi.'),
      idea: t3(R`Пара «сигмоида и перекрёстная энтропия» даёт $\delta^{y} = \hat y - y$; дальше ошибка расходится по четырём суммам каждого шага.`, R`The pair “sigmoid and cross-entropy” gives $\delta^{y} = \hat y - y$; then the error spreads over the four sums of every step.`, R`«Sigmoida va kross-entropiya» juftligi $\delta^{y} = \hat y - y$ ni beradi; keyin xato har qadamning to‘rtta yig‘indisiga tarqaladi.`),
      lstm: gated({ f: [0.5, 0, 1], i: [-1, 0.5, 0], o: [0.5, 1, 0.5], c: [1, -0.5, 0.2] }, [[-1], [-0.5], [0]], [[2]], [0], [[1]], { h0: [0.1], c0: [0.2], out: 'sig', loss: 'bce', eta: 0.5, labels: { x: ['1', '2', '3'], y: [] } }),
    },
    {
      key: 'gr-stream', kind: 'gru', level: 2,
      title: t3('GRU отвечает на каждом шаге', 'A GRU answers at every step', 'GRU har qadamda javob beradi'),
      story: t3('Сеть следит за потоком нулей и единиц и на каждом шаге говорит, была ли уже единица.', 'The network watches a stream of zeros and ones and says at every step whether a one has already appeared.', 'Tarmoq nol va birlar oqimini kuzatib, har qadamda bir uchradimi, deb aytadi.'),
      idea: t3(R`У $\frac{\partial L}{\partial h_t}$ теперь пять слагаемых: ответ этого шага и четыре пути в будущее.`, R`Now $\frac{\partial L}{\partial h_t}$ has five terms: the answer of this step and four paths into the future.`, R`Endi $\frac{\partial L}{\partial h_t}$ da besh qo‘shiluvchi bor: shu qadam javobi va kelajakka to‘rt yo‘l.`),
      gru: gated({ z: [2, 0, -1], r: [0, 1, 0.5], h: [1.5, 1, 0] }, [[0], [1], [0]], [[3]], [-1], [[0], [1], [1]], { out: 'sig', loss: 'bce', mode: 'all', eta: 0.3 }),
    },
    {
      key: 'gr-two-units', kind: 'gru', level: 2,
      title: t3('GRU с состоянием из двух чисел', 'A GRU with a state of two numbers', 'Ikki sonli holatga ega GRU'),
      story: t3('Два нейрона, матрицы $W$ размера 2×2. Нужны все градиенты одного прохода, без обновления.', 'Two neurons, matrices $W$ of size 2×2. All gradients of one pass are needed, with no update.', 'Ikki neyron, 2×2 o‘lchamli $W$ matritsalar. Bitta o‘tishning barcha gradiyentlari kerak, yangilashsiz.'),
      idea: t3(R`Вперёд идёт строка матрицы, назад — столбец; вентиль каждого нейрона действует только на своё число.`, R`A row of the matrix goes forward, a column goes back; the gate of each neuron acts only on its own number.`, R`Oldinga matritsa satri, orqaga ustuni ketadi; har neyronning ventili faqat o‘z soniga ta’sir qiladi.`),
      gru: gated({ z: [[[1], [-1]], [[0.5, 0], [0, 0.5]], [0, 0]], r: [[[0.5], [1]], [[0, 1], [1, 0]], [0, 0]], h: [[[1], [0.5]], [[0.5, -0.5], [1, 0.2]], [0, 0.1]] }, [[1], [-0.5]], [[1, -1]], [0], [[0.5]], { h0: [0.2, -0.1], steps: 0 }),
    },
    // ------------------------------------------------------------------ уровень 3
    {
      key: 'rn-char-softmax', kind: 'rnn', level: 3,
      title: t3('Буквенная модель: угадать следующую букву', 'A character model: guess the next letter', 'Harfli model: keyingi harfni topish'),
      story: t3('Слово «abb» по буквам: вход — one-hot код буквы, цель каждого шага — следующая буква (a → b → b). Так устроены языковые модели в самом малом размере.', 'The word “abb” letter by letter: the input is the one-hot code of a letter, the target of every step is the next letter (a → b → b). This is a language model of the smallest size.', '«abb» so‘zi harfma-harf: kirish — harfning one-hot kodi, har qadam maqsadi — keyingi harf (a → b → b). Bu eng kichik o‘lchamdagi til modeli.'),
      idea: t3(R`На каждом шаге softmax и перекрёстная энтропия: $\boldsymbol\delta^{\circ}_t = \hat{\mathbf y}_t - \mathbf y_t$; градиент $V$ — сумма по шагам.`, R`Softmax and cross-entropy at every step: $\boldsymbol\delta^{\circ}_t = \hat{\mathbf y}_t - \mathbf y_t$; the gradient of $V$ is a sum over the steps.`, R`Har qadamda softmax va kross-entropiya: $\boldsymbol\delta^{\circ}_t = \hat{\mathbf y}_t - \mathbf y_t$; $V$ gradiyenti — qadamlar bo‘yicha yig‘indi.`),
      rnn: rnn([[1, 0], [0, 1]], [[1, -1], [0.5, 0.5]], [[0.5, 0], [-0.5, 1]], [0, 0], [[1, 0], [-1, 1]], [0, 0], [[0, 1], [0, 1]], { out: 'softmax', loss: 'ce', mode: 'all', eta: 0.5, labels: { x: ['a', 'b'], y: ['a', 'b'] } }),
    },
    {
      key: 'rn-clip', kind: 'rnn', level: 3,
      title: t3('Градиент взрывается — обрезаем', 'The gradient explodes — we clip it', 'Gradiyent portlaydi — qirqamiz'),
      story: t3(R`ReLU-ячейка с $w = 2$: каждый шаг назад удваивает ошибку. Порог обрезки $\tau = 1$.`, R`A ReLU cell with $w = 2$: every step back doubles the error. The clipping threshold is $\tau = 1$.`, R`$w = 2$ li ReLU yacheyka: orqaga har qadam xatoni ikki barobar oshiradi. Qirqish chegarasi $\tau = 1$.`),
      idea: t3(R`Обрезка по норме умножает все градиенты на одно $\kappa$ — шаг короче, направление то же.`, R`Clipping by norm multiplies all gradients by one $\kappa$ — the step is shorter, the direction is the same.`, R`Norma bo‘yicha qirqish barcha gradiyentlarni bitta $\kappa$ ga ko‘paytiradi — qadam qisqaroq, yo‘nalish o‘sha.`),
      rnn: rnn([[1], [0.5], [1], [0.5]], [[0.5]], [[2]], [0], [[1]], [0], [[4]], { act: 'relu', clip: 1, eta: 0.05 }),
    },
    {
      key: 'rn-two-steps', kind: 'rnn', level: 3,
      title: t3('Два шага обучения подряд', 'Two training steps in a row', 'Ketma-ket ikki o‘qitish qadami'),
      story: t3('Одна последовательность, две итерации: после каждой веса новые и весь проход во времени считается заново.', 'One sequence, two iterations: after each one the weights are new and the whole pass through time is computed again.', 'Bitta ketma-ketlik, ikki iteratsiya: har biridan keyin vaznlar yangi va vaqt bo‘ylab o‘tish qaytadan hisoblanadi.'),
      idea: t3(R`Градиенты второго шага считаются с новыми весами $\theta^{(1)}$ — старые состояния уже не годятся.`, R`The gradients of the second step are computed with the new weights $\theta^{(1)}$ — the old states no longer fit.`, R`Ikkinchi qadam gradiyentlari yangi $\theta^{(1)}$ vaznlar bilan hisoblanadi — eski holatlar endi yaramaydi.`),
      rnn: rnn([[1], [-1], [1]], [[0.8]], [[0.5]], [0], [[1]], [0], [[1.2]], { eta: 0.2, steps: 2 }),
    },
    {
      key: 'rn-long-t4', kind: 'rnn', level: 3,
      title: t3('Четыре шага и сигмоида на каждом', 'Four steps with a sigmoid at each', 'To‘rt qadam va har birida sigmoida'),
      story: t3('Сеть следит за потоком нулей и единиц и на каждом шаге отвечает: было ли среди двух последних входов две единицы подряд.', 'The network watches a stream of zeros and ones and answers at every step whether the last two inputs were two ones in a row.', 'Tarmoq nol va birlar oqimini kuzatib, har qadamda oxirgi ikki kirish ketma-ket ikki bir bo‘lganmi, deb javob beradi.'),
      idea: t3(R`Ошибка четвёртого ответа доходит до первого шага через три умножения на $W^{\mathsf T}$ и $\varphi'$, а ближние ответы добавляют свои вклады по дороге.`, R`The error of the fourth answer reaches the first step through three multiplications by $W^{\mathsf T}$ and $\varphi'$, and the nearer answers add their contributions on the way.`, R`To‘rtinchi javob xatosi birinchi qadamga $W^{\mathsf T}$ va $\varphi'$ ga uch marta ko‘paytirish orqali yetadi, yaqin javoblar yo‘l-yo‘lakay o‘z hissasini qo‘shadi.`),
      rnn: rnn([[1], [1], [0], [1]], [[1]], [[1]], [-0.5], [[2]], [-1], [[0], [1], [0], [0]], { out: 'sig', loss: 'bce', mode: 'all', eta: 0.05 }),
    },
    {
      key: 'rn-lang3', kind: 'rnn', level: 3,
      title: t3('Язык предложения: три слова, два класса', 'The language of a phrase: three words, two classes', 'Gap tili: uch so‘z, ikki sinf'),
      story: t3('Каждое слово — два признака. После третьего слова softmax выбирает один из двух языков; градиент обрезается порогом $\\tau = 0{,}5$.', 'Every word is two features. After the third word softmax chooses one of two languages; the gradient is clipped at the threshold $\\tau = 0.5$.', 'Har bir so‘z — ikki belgi. Uchinchi so‘zdan keyin softmax ikki tildan birini tanlaydi; gradiyent $\\tau = 0{,}5$ chegara bilan qirqiladi.'),
      idea: t3('Всё вместе: матрицы, softmax, BPTT на три шага и обрезка — как в настоящем обучении рекуррентной сети.', 'Everything together: matrices, softmax, BPTT over three steps and clipping — as in real training of a recurrent network.', 'Hammasi birga: matritsalar, softmax, uch qadamli BPTT va qirqish — rekurrent tarmoqni haqiqiy o‘qitishdagidek.'),
      rnn: rnn([[1, 0], [0.5, 1], [0, 1]], [[0.5, -0.5], [1, 0.5]], [[0.5, 0.2], [-0.3, 0.4]], [0.1, 0], [[1, -1], [-1, 1]], [0, 0], [[1, 0]], { out: 'softmax', loss: 'ce', clip: 0.5, eta: 0.5, labels: { x: [], y: ['uz', 'en'] } }),
    },
    // ------------------------------------------------------------------ LSTM и GRU: уровень 3
    {
      key: 'ls-softmax-clip', kind: 'lstm', level: 3,
      title: t3('LSTM угадывает следующую букву', 'An LSTM guesses the next letter', 'LSTM keyingi harfni topadi'),
      story: t3(R`Буквы «а» и «б» записаны как one-hot. На каждом шаге softmax предсказывает следующую букву строки «абба»; градиент обрезается порогом $\tau = 1$.`, R`The letters “a” and “b” are one-hot vectors. At every step softmax predicts the next letter of the string “abba”; the gradient is clipped at the threshold $\tau = 1$.`, R`«a» va «b» harflari one-hot ko‘rinishida yozilgan. Har qadamda softmax «abba» satrining keyingi harfini bashorat qiladi; gradiyent $\tau = 1$ chegarada qirqiladi.`),
      idea: t3('Так обучают посимвольную языковую модель: вентили, softmax на каждом шаге, BPTT и обрезка градиента.', 'This is how a character language model is trained: gates, softmax at every step, BPTT and gradient clipping.', 'Harf darajasidagi til modeli shunday o‘qitiladi: ventillar, har qadamda softmax, BPTT va gradiyentni qirqish.'),
      lstm: gated({ f: [[[0.5, -0.5]], [[0.5]], [1]], i: [[[1, 0.5]], [[-0.5]], [0]], o: [[[0.5, 1]], [[1]], [0]], c: [[[1, -1]], [[0.5]], [0]] }, [[1, 0], [0, 1], [0, 1]], [[-1], [1]], [0, 0], [[0, 1], [0, 1], [1, 0]], { c0: [0], out: 'softmax', loss: 'ce', mode: 'all', clip: 1, eta: 0.5, labels: { x: ['a', 'b', 'b'], y: ['a', 'b'] } }),
    },
    {
      key: 'gr-two-steps', kind: 'gru', level: 3,
      title: t3('Два шага обучения GRU', 'Two training steps of a GRU', 'GRU ning ikki o‘qitish qadami'),
      story: t3('Последовательность из четырёх чисел и две итерации: после каждой меняются все одиннадцать параметров, и вентили открываются уже иначе.', 'A sequence of four numbers and two iterations: after each one all eleven parameters change, and the gates open differently.', 'To‘rt sonli ketma-ketlik va ikki iteratsiya: har biridan keyin barcha o‘n bir parametr o‘zgaradi va ventillar boshqacha ochiladi.'),
      idea: t3(R`Градиент доходит до первого шага двумя видами путей: через вентили и кандидата (быстро затухает) и напрямую (множитель $1 - z_t$).`, R`The gradient reaches the first step by two kinds of paths: through the gates and the candidate (it fades fast) and directly (the factor $1 - z_t$).`, R`Gradiyent birinchi qadamga ikki xil yo‘l bilan yetadi: ventillar va nomzod orqali (tez so‘nadi) hamda to‘g‘ridan to‘g‘ri ($1 - z_t$ ko‘paytuvchi).`),
      gru: gated({ z: [0.5, 0.5, -0.5], r: [1, -0.5, 0.5], h: [1, 1, 0] }, [[1], [-0.5], [0], [0.5]], [[1.5]], [0], [[1]], { eta: 0.3, steps: 2 }),
    },
    {
      key: 'ls-two-units', kind: 'lstm', level: 3,
      title: t3('LSTM с двумя ячейками памяти', 'An LSTM with two memory cells', 'Ikki xotira yacheykali LSTM'),
      story: t3('Первая ячейка памяти хранит долго, вторая — коротко: сдвиги их вентилей забывания 2 и −1. Обновления весов нет.', 'The first memory cell keeps for long, the second — for a short time: the biases of their forget gates are 2 and −1. No weight update.', 'Birinchi xotira yacheykasi uzoq, ikkinchisi qisqa saqlaydi: unutish ventillarining siljishlari 2 va −1. Vaznlar yangilanmaydi.'),
      idea: t3(R`Каждое число памяти забывается своим вентилем: сравните $\frac{\partial L}{\partial c_{1,1}}$ и $\frac{\partial L}{\partial c_{1,2}}$.`, R`Every number of the memory is forgotten by its own gate: compare $\frac{\partial L}{\partial c_{1,1}}$ and $\frac{\partial L}{\partial c_{1,2}}$.`, R`Xotiraning har bir soni o‘z ventili bilan unutiladi: $\frac{\partial L}{\partial c_{1,1}}$ va $\frac{\partial L}{\partial c_{1,2}}$ ni solishtiring.`),
      lstm: gated({ f: [[[0], [0]], [[0.5, 0], [0, 0.5]], [2, -1]], i: [[[1], [1]], [[0, 0.5], [-0.5, 0]], [0, 0]], o: [[[0.5], [-0.5]], [[0, 0], [1, 0]], [0.5, 0.5]], c: [[[1], [1.5]], [[0.5, 0], [0, 0.5]], [0, 0]] }, [[1], [-0.5]], [[1, 1]], [0], [[1]], { h0: [0, 0], c0: [0.5, 0.5], steps: 0 }),
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);

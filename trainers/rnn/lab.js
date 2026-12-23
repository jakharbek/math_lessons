/* =====================================================================================
 * Тренажёр «Рекуррентная сеть», раздел «Тест RNN» (MC.rnnLab) — лаборатория поверх движка MC.rnnCells (cells.js):
 *   «Обучить на тексте» — посимвольная модель на тексте ученика: потери против ln V, дописанный текст, память по буквам;
 *   «Своя последовательность» — числа через ячейку задачи или готовую память: h_t, влияние ∂h_T/∂x_t, опыты;
 *   «Затухание и взрыв» — ‖∂L/∂s_t‖ на пути в прошлое у RNN (tanh, ReLU), GRU и LSTM, обрезка;
 *   «Кто дольше помнит» — три ячейки учатся одной задаче с памятью.
 *
 * Чистая часть работает в Node (tests/js/rnntrainer.test.js): parseSeq, cellOf, seqReport, gradReport, raceReport, textReport —
 * выводы собираются из посчитанных чисел. Интерфейс — mount(host); раздел <div id="rn-test"> подключается по pageready,
 * карточка задачи получает кнопку cardLink(p, ctx). Текст ученика не покидает браузер и не сохраняется в ссылках.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const doc = root.document;
  const C = () => MC.rnnCells;
  const NM = { rnn: 'RNN tanh', relu: 'RNN ReLU', gru: 'GRU', lstm: 'LSTM' };
  const CLS = { rnn: 'curve', relu: 'curve teal', gru: 'curve warm', lstm: 'curve accent' };

  const TXT = {
    ru: {
      link: 'Тест RNN', tabs: { text: 'Обучить на тексте', seq: 'Своя последовательность', grad: 'Затухание и взрыв', race: 'Кто дольше помнит' }, tabsL: 'Части лаборатории',
      start: 'Обучать', pause: 'Пауза', again: 'Начать заново', one: 'Один шаг', ask: 'Спросить наставника', cell: 'Ячейка', updates: 'обновления', concl: 'Вывод',
      text: 'Ваш текст', textHint: (n, v) => 'До ' + n + ' символов, не больше ' + v + ' разных. Текст остаётся в браузере и никуда не отправляется.',
      samples: [['Стихи', 'Мороз и солнце; день чудесный! Ещё ты дремлешь, друг прелестный — пора, красавица, проснись: открой сомкнуты негой взоры навстречу северной Авроры, звездою севера явись!'], ['Скороговорка', 'карл у клары украл кораллы, а клара у карла украла кларнет. карл у клары украл кораллы, а клара у карла украла кларнет.'], ['Скобки', '(()) ((())) () (()) () ((())) (()) () (((()))) () (()) ((())) () (()) (((()))) (()) ()']],
      err: { short: 'Нужно хотя бы 12 символов.', vocab: 'Слишком много разных символов: оставьте не больше 48.', same: 'Нужны хотя бы два разных символа.' }, cut: 'Взяты первые 400 символов.',
      H: 'Размер состояния', k: 'Кусок для BPTT $k$', lr: 'Темп $\\eta$', clip: 'Обрезать градиент, $\\tau = 5$', loss: 'потери на букву', base: 'наугад, ln V', acc: 'верных букв', gn: 'норма градиента', par: 'параметров',
      lossT: 'Потери на букву по обновлениям', gen: 'Сеть дописывает сама', temp: 'Температура', other: 'Ещё вариант', genHint: 'Первые буквы — ваши, дальше каждую следующую букву выбирает сеть и сама же читает её на следующем шаге.',
      mem: 'Что хранит память', memHint: 'Цвет буквы — значение выбранной ячейки состояния сразу после чтения этой буквы. Строка карты — одна ячейка, столбец — буква. Щёлкните букву, чтобы увидеть догадки сети, или строку карты, чтобы выбрать ячейку.', unit: 'Ячейка памяти', next: (c) => 'После «' + c + '» сеть ждёт', right: 'в тексте', sp: 'пробел',
      textR: (o) => (o.bad ? 'Потери стали бесконечными: шаг слишком велик. Уменьшите темп или включите обрезку и начните заново.' : !o.it ? 'Сеть ещё не обучалась: все буквы для неё почти равновероятны. Нажмите «Обучать».' : 'После ' + o.it + ' обновлений потери ' + o.L + ' против ' + o.base + ' наугад. Букв, между которыми она колеблется: ' + o.n + ' вместо ' + o.V + '. Следующую букву она угадывает в ' + o.acc + ' случаев.' + (o.memo ? ' Это заучивание: текст короткий, и сеть его запомнила. На другом тексте такая точность не сохранится.' : '')),
      src: 'Память', preset: { fade: 'угасает, w = 0,5', keep: 'хранит, w = 1', boom: 'взрывается, w = 1,5', rot: 'поворот', zero: 'нет памяти, w = 0', lstm: 'LSTM, помнит', gru: 'GRU, помнит', task: 'из задачи' }, taskOff: 'Нажмите «Тест RNN» в карточке задачи — здесь появится её ячейка.', act: 'Активация',
      seq: 'Входы по шагам', seqHint: (n) => (n > 1 ? 'Числа одного шага — через пробел (' + n + ' числа), шаги — через «;».' : 'Числа через «;», до 40 шагов.'), seqBad: 'Не удалось прочитать: нужны от 1 до 40 шагов, в каждом столько чисел, сколько входов у ячейки.',
      kinds: { imp: 'Импульс', one: 'Постоянный', alt: 'Чередование', rnd: 'Случайные' }, hT: 'Состояние по шагам', memL: 'память c', gT: 'Насколько открыты вентили', gAvg: ' (среднее по нейронам)', gateNote: 'Готовая ячейка с вентилями: вход, не равный нулю, открывает запись, а без него старое хранится.', inflT: 'Сколько от входа $x_t$ осталось в последнем состоянии', inflY: '‖∂h_T/∂x_t‖', exp: 'Опыт', exps: { none: 'нет', rev: 'обратный порядок', ch: 'изменить один вход', longer: 'добавить 10 нулей' }, at: 'Шаг', delta: 'Изменить на', orig: 'исходная', changed: 'изменённая', step: 'шаг',
      seqR: (o) => 'Последнее состояние: ' + o.h + '. ' + (o.none ? 'Ни один вход на него не влияет: производная равна нулю на каждом шаге. Так бывает, когда ReLU отключил нейрон ($z \\le 0$).' : 'Сильнее всего на него влияет вход шага ' + o.best + '. ' + (o.first === 0 ? 'От первого входа не осталось ничего: ' : 'Влияние первого входа ' + o.first + ' — ' + o.rel + ' от самого сильного: ') + { gone: 'сеть его забыла.', weak: 'он почти забыт.', kept: 'он ещё в памяти.', grow: 'память его усиливает.' }[o.kind]),
      expR: { rev: (d) => 'В обратном порядке последнее состояние сместилось на ' + d + (d === '0' ? ': для этой ячейки порядок не важен.' : ': те же числа, но порядок для сети имеет значение.'), ch: (d, t, e) => 'Вход шага ' + t + ' изменился, последнее состояние сместилось на ' + d + '. По производной ожидалось ' + e + '.', longer: (d) => 'Десять нулей спустя состояние сместилось на ' + d + '. Так видно, сколько память держится без новых входов.' },
      T: 'Шагов $T$', scale: 'Масштаб $W$', bias: 'Сдвиг «помнить»', biasHint: 'Начальный сдвиг вентилей GRU и LSTM: чем он больше, тем охотнее ячейка сначала хранит память.', gclip: 'Обрезка, порог', noclip: 'нет', gradT: 'Градиент на пути в прошлое, в степенях десяти', gradY: 'log₁₀', seed: 'Другие случайные веса',
      gradTh: ['Ячейка', 'Множитель за шаг', 'Дошло до первого шага', 'Норма градиента', 'После обрезки'], gradHint: 'Ошибка есть только на последнем шаге. Кривая показывает, какая её доля доходит до памяти шага $t$: у RNN и GRU — до $h_t$, у LSTM — до ячейки $c_t$. Среднее по пяти случайным ячейкам с 16 нейронами.',
      gradR: (o) => o.list.map((q) => q.name + ' — ' + { gone: 'градиент затух', weak: 'градиент ослаб', ok: 'градиент дошёл', boom: 'градиент взорвался' }[q.kind] + ' (' + q.v + ')').join('; ') + '. ' + (o.boom ? (o.clip ? 'Обрезка ограничила норму градиента: взрыв больше не сломает обучение. ' : 'Включите обрезку: она ограничит норму градиента. ') : '') + (o.gone ? 'Затухание обрезкой не лечится: увеличивать нечего. Помогает другой путь для памяти, как у GRU и LSTM, и сдвиг «помнить».' : 'До первого шага доходит заметная доля градиента у всех ячеек: такую зависимость можно выучить.'),
      task: 'Задача', tasks: { first: 'вспомнить первый символ', major: 'каких символов больше' }, taskD: { first: (T) => 'Первый символ — A или B, дальше ' + (T - 1) + ' шагов шума. В конце нужно назвать первый символ: помочь может только память.', major: (T) => 'Приходят ' + (T % 2 ? T : T + 1) + ' символов A и B вперемешку. В конце нужно сказать, каких было больше: придётся считать.' },
      raceT: 'Доля верных ответов на 100 новых примерах', raceTh: ['Ячейка', 'Параметров', 'Верных ответов', 'Научилась'], at2: (n) => 'на обновлении ' + n, notYet: 'пока нет', raceEnd: 'Пройдено 1000 обновлений.',
      raceR: (o) => (!o.it ? 'Угадывание даёт около 50 %. Запустите обучение: все три ячейки получают одни и те же примеры.' : (o.done.length ? 'Научились: ' + o.done.map((q) => q[0] + ' (обновление ' + q[1] + ')').join(', ') + '. ' : 'Пока ни одна ячейка не держит 95 %. ') + (o.rest.length ? 'Ещё нет: ' + o.rest.map((q) => q[0] + ' (' + q[1] + ')').join(', ') + '. ' : '') + (o.rnnOnly ? 'Обычной RNN мешает затухание: градиент от конца почти не доходит до нужного входа. GRU и LSTM умеют переносить память почти без изменений: вентиль близок к 1, и новое к ней прибавляется.' : o.rest.length ? '' : 'Справились все. ' + (o.slow ? 'Но обычной RNN понадобилось в ' + o.slow + ' ' + o.slowW + ' больше обновлений, чем самой быстрой ячейке: ошибка от конца доходит до нужного входа ослабленной.' : o.more ? 'Увеличьте число шагов, чтобы увидеть разницу.' : 'Заметной разницы в скорости на этой задаче нет.'))),
    },
    en: {
      link: 'RNN Test', tabs: { text: 'Train on a text', seq: 'Your own sequence', grad: 'Vanishing and exploding', race: 'Who remembers longer' }, tabsL: 'Parts of the laboratory',
      start: 'Train', pause: 'Pause', again: 'Start over', one: 'One step', ask: 'Ask the tutor', cell: 'Cell', updates: 'updates', concl: 'Conclusion',
      text: 'Your text', textHint: (n, v) => 'Up to ' + n + ' characters, at most ' + v + ' different ones. The text stays in the browser and is not sent anywhere.',
      samples: [['A poem', 'Tyger Tyger, burning bright, in the forests of the night; what immortal hand or eye, could frame thy fearful symmetry? In what distant deeps or skies, burnt the fire of thine eyes?'], ['A tongue twister', 'she sells sea shells by the sea shore. the shells she sells are sea shells, i am sure. she sells sea shells by the sea shore.'], ['Brackets', '(()) ((())) () (()) () ((())) (()) () (((()))) () (()) ((())) () (()) (((()))) (()) ()']],
      err: { short: 'At least 12 characters are needed.', vocab: 'Too many different characters: keep at most 48.', same: 'At least two different characters are needed.' }, cut: 'The first 400 characters are used.',
      H: 'State size', k: 'BPTT chunk $k$', lr: 'Rate $\\eta$', clip: 'Clip the gradient, $\\tau = 5$', loss: 'loss per letter', base: 'guessing, ln V', acc: 'correct letters', gn: 'gradient norm', par: 'parameters',
      lossT: 'Loss per letter by updates', gen: 'The network writes on its own', temp: 'Temperature', other: 'Another version', genHint: 'The first letters are yours; then the network picks every next letter and reads it itself at the next step.',
      mem: 'What the memory stores', memHint: 'The colour of a letter is the value of the chosen state unit right after reading that letter. A row of the map is one unit, a column is a letter. Click a letter to see the guesses of the network, or a row to choose a unit.', unit: 'Memory unit', next: (c) => 'After “' + c + '” the network expects', right: 'in the text', sp: 'space',
      textR: (o) => (o.bad ? 'The loss became infinite: the step is too large. Lower the rate or turn on clipping and start over.' : !o.it ? 'The network has not been trained yet: all letters are almost equally likely to it. Press “Train”.' : 'After ' + o.it + ' updates the loss is ' + o.L + ' against ' + o.base + ' for guessing. The number of letters it hesitates between: ' + o.n + ' instead of ' + o.V + '. It guesses the next letter ' + o.acc + ' of the time.' + (o.memo ? ' This is memorization: the text is short and the network has learned it by heart. On another text this accuracy will not hold.' : '')),
      src: 'Memory', preset: { fade: 'fades, w = 0.5', keep: 'keeps, w = 1', boom: 'explodes, w = 1.5', rot: 'rotation', zero: 'no memory, w = 0', lstm: 'LSTM, remembers', gru: 'GRU, remembers', task: 'from the problem' }, taskOff: 'Press “RNN Test” in a problem card and its cell will appear here.', act: 'Activation',
      seq: 'Inputs by steps', seqHint: (n) => (n > 1 ? 'Numbers of one step are separated by a space (' + n + ' numbers), steps by “;”.' : 'Numbers separated by “;”, up to 40 steps.'), seqBad: 'Cannot read this: 1 to 40 steps are needed, each with as many numbers as the cell has inputs.',
      kinds: { imp: 'Impulse', one: 'Constant', alt: 'Alternating', rnd: 'Random' }, memL: 'memory c', gT: 'How far the gates are open', gAvg: ' (average over the neurons)', gateNote: 'A ready gated cell: a non-zero input opens the writing, and without it the old content is kept.', hT: 'The state by steps', inflT: 'How much of the input $x_t$ is left in the last state', inflY: '‖∂h_T/∂x_t‖', exp: 'Experiment', exps: { none: 'none', rev: 'reverse order', ch: 'change one input', longer: 'add 10 zeros' }, at: 'Step', delta: 'Change by', orig: 'original', changed: 'changed', step: 'step',
      seqR: (o) => 'The last state: ' + o.h + '. ' + (o.none ? 'No input affects it: the derivative is zero at every step. This happens when ReLU has switched the neuron off ($z \\le 0$).' : 'The input of step ' + o.best + ' affects it the most. ' + (o.first === 0 ? 'Nothing is left of the first input: ' : 'The influence of the first input is ' + o.first + ', that is ' + o.rel + ' of the strongest: ') + { gone: 'the network has forgotten it.', weak: 'it is almost forgotten.', kept: 'it is still in memory.', grow: 'the memory amplifies it.' }[o.kind]),
      expR: { rev: (d) => 'In reverse order the last state moved by ' + d + (d === '0' ? ': the order does not matter for this cell.' : ': the same numbers, but their order matters to the network.'), ch: (d, t, e) => 'The input of step ' + t + ' changed and the last state moved by ' + d + '. The derivative predicted ' + e + '.', longer: (d) => 'Ten zeros later the state moved by ' + d + '. This shows how long the memory lasts without new inputs.' },
      T: 'Steps $T$', scale: 'Scale of $W$', bias: '“Remember” bias', biasHint: 'The initial bias of the GRU and LSTM gates: the larger it is, the more willingly the cell keeps its memory at first.', gclip: 'Clipping, threshold', noclip: 'none', gradT: 'The gradient on its way to the past, in powers of ten', gradY: 'log₁₀', seed: 'Other random weights',
      gradTh: ['Cell', 'Factor per step', 'Reached the first step', 'Gradient norm', 'After clipping'], gradHint: 'The error exists only at the last step. The curve shows what share of it reaches the memory of step $t$: $h_t$ for RNN and GRU, the cell $c_t$ for LSTM. The average over five random cells with 16 neurons.',
      gradR: (o) => o.list.map((q) => q.name + ' — ' + { gone: 'the gradient vanished', weak: 'the gradient weakened', ok: 'the gradient arrived', boom: 'the gradient exploded' }[q.kind] + ' (' + q.v + ')').join('; ') + '. ' + (o.boom ? (o.clip ? 'Clipping limited the gradient norm: the explosion will no longer break training. ' : 'Turn on clipping: it will limit the gradient norm. ') : '') + (o.gone ? 'Clipping does not cure vanishing: there is nothing to enlarge. What helps is another path for the memory, as in GRU and LSTM, and the “remember” bias.' : 'A noticeable share of the gradient reaches the first step in all cells: such a dependency can be learned.'),
      task: 'Task', tasks: { first: 'recall the first symbol', major: 'which symbols are more frequent' }, taskD: { first: (T) => 'The first symbol is A or B, then come ' + (T - 1) + ' steps of noise. At the end the first symbol must be named: only memory can help.', major: (T) => (T % 2 ? T : T + 1) + ' symbols A and B arrive mixed. At the end one must say which were more frequent: counting is needed.' },
      raceT: 'Share of correct answers on 100 new examples', raceTh: ['Cell', 'Parameters', 'Correct answers', 'Learned'], at2: (n) => 'at update ' + n, notYet: 'not yet', raceEnd: '1000 updates are done.',
      raceR: (o) => (!o.it ? 'Guessing gives about 50%. Start the training: all three cells get the same examples.' : (o.done.length ? 'Learned: ' + o.done.map((q) => q[0] + ' (update ' + q[1] + ')').join(', ') + '. ' : 'No cell holds 95% yet. ') + (o.rest.length ? 'Not yet: ' + o.rest.map((q) => q[0] + ' (' + q[1] + ')').join(', ') + '. ' : '') + (o.rnnOnly ? 'The plain RNN suffers from vanishing: the gradient from the end hardly reaches the needed input. GRU and LSTM can carry the memory almost unchanged: the gate is close to 1 and the new content is added to it.' : o.rest.length ? '' : 'All of them cope. ' + (o.slow ? 'But the plain RNN needed ' + o.slow + ' times more updates than the fastest cell: the error from the end reaches the needed input weakened.' : o.more ? 'Increase the number of steps to see the difference.' : 'There is no clear difference in speed on this task.'))),
    },
    uz: {
      link: 'RNN testi', tabs: { text: 'Matnda o‘qitish', seq: 'O‘z ketma-ketligingiz', grad: 'So‘nish va portlash', race: 'Kim uzoqroq eslaydi' }, tabsL: 'Laboratoriya qismlari',
      start: 'O‘qitish', pause: 'Pauza', again: 'Boshidan boshlash', one: 'Bitta qadam', ask: 'Ustozdan so‘rash', cell: 'Yacheyka', updates: 'yangilashlar', concl: 'Xulosa',
      text: 'Matningiz', textHint: (n, v) => n + ' tagacha belgi, turli belgilar ' + v + ' tadan ko‘p emas. Matn brauzerda qoladi va hech qayerga yuborilmaydi.',
      samples: [['Maqollar', 'Bilim olish igna bilan quduq qazishdek. Ko‘p o‘qigan ko‘p biladi, ko‘p bilgan ko‘p ko‘radi. Oz-oz o‘rganib dono bo‘lur, qatra-qatra yig‘ilib daryo bo‘lur.'], ['Tez aytish', 'oq choynakka oq qopqoq, ko‘k choynakka ko‘k qopqoq. oq choynakka oq qopqoq, ko‘k choynakka ko‘k qopqoq.'], ['Qavslar', '(()) ((())) () (()) () ((())) (()) () (((()))) () (()) ((())) () (()) (((()))) (()) ()']],
      err: { short: 'Kamida 12 ta belgi kerak.', vocab: 'Turli belgilar juda ko‘p: 48 tadan oshirmang.', same: 'Kamida ikkita turli belgi kerak.' }, cut: 'Dastlabki 400 belgi olindi.',
      H: 'Holat o‘lchami', k: 'BPTT bo‘lagi $k$', lr: 'Tezlik $\\eta$', clip: 'Gradiyentni kesish, $\\tau = 5$', loss: 'harfga yo‘qotish', base: 'tavakkal, ln V', acc: 'to‘g‘ri harflar', gn: 'gradiyent normasi', par: 'parametrlar',
      lossT: 'Yangilashlar bo‘yicha harfga yo‘qotish', gen: 'Tarmoq o‘zi yozadi', temp: 'Harorat', other: 'Yana bir variant', genHint: 'Birinchi harflar sizniki, keyin har bir navbatdagi harfni tarmoq tanlaydi va keyingi qadamda uni o‘zi o‘qiydi.',
      mem: 'Xotira nimani saqlaydi', memHint: 'Harf rangi — shu harf o‘qilgandan keyin tanlangan holat yacheykasining qiymati. Xaritaning satri — bitta yacheyka, ustuni — harf. Tarmoq taxminlarini ko‘rish uchun harfni, yacheykani tanlash uchun satrni bosing.', unit: 'Xotira yacheykasi', next: (c) => '«' + c + '» dan keyin tarmoq kutadi', right: 'matnda', sp: 'bo‘shliq',
      textR: (o) => (o.bad ? 'Yo‘qotish cheksiz bo‘lib ketdi: qadam juda katta. Tezlikni kamaytiring yoki kesishni yoqing va boshidan boshlang.' : !o.it ? 'Tarmoq hali o‘qitilmagan: uning uchun barcha harflar deyarli teng ehtimolli. «O‘qitish»ni bosing.' : o.it + ' ta yangilashdan keyin yo‘qotish ' + o.L + ', tavakkalda ' + o.base + '. U ikkilanadigan harflar soni: ' + o.V + ' o‘rniga ' + o.n + '. Keyingi harfni ' + o.acc + ' hollarda topadi.' + (o.memo ? ' Bu yodlash: matn qisqa va tarmoq uni yodlab olgan. Boshqa matnda bunday aniqlik saqlanmaydi.' : '')),
      src: 'Xotira', preset: { fade: 'so‘nadi, w = 0,5', keep: 'saqlaydi, w = 1', boom: 'portlaydi, w = 1,5', rot: 'burish', zero: 'xotirasiz, w = 0', lstm: 'LSTM, eslaydi', gru: 'GRU, eslaydi', task: 'masaladan' }, taskOff: 'Masala kartasida «RNN testi»ni bosing — uning yacheykasi shu yerda paydo bo‘ladi.', act: 'Aktivatsiya',
      seq: 'Qadamlar bo‘yicha kirishlar', seqHint: (n) => (n > 1 ? 'Bir qadam sonlari bo‘shliq bilan (' + n + ' ta son), qadamlar «;» bilan ajratiladi.' : 'Sonlar «;» bilan, 40 qadamgacha.'), seqBad: 'O‘qib bo‘lmadi: 1 dan 40 gacha qadam kerak, har birida yacheyka kirishlari soniga teng son.',
      kinds: { imp: 'Impuls', one: 'O‘zgarmas', alt: 'Almashinuvchi', rnd: 'Tasodifiy' }, memL: 'xotira c', gT: 'Ventillar qanchalik ochiq', gAvg: ' (neyronlar bo‘yicha o‘rtacha)', gateNote: 'Tayyor ventilli yacheyka: noldan farqli kirish yozishni ochadi, usiz esa eskisi saqlanadi.', hT: 'Qadamlar bo‘yicha holat', inflT: '$x_t$ kirishdan oxirgi holatda qancha qolgan', inflY: '‖∂h_T/∂x_t‖', exp: 'Tajriba', exps: { none: 'yo‘q', rev: 'teskari tartib', ch: 'bitta kirishni o‘zgartirish', longer: '10 ta nol qo‘shish' }, at: 'Qadam', delta: 'O‘zgartirish', orig: 'dastlabki', changed: 'o‘zgartirilgan', step: 'qadam',
      seqR: (o) => 'Oxirgi holat: ' + o.h + '. ' + (o.none ? 'Unga hech bir kirish ta’sir qilmaydi: hosila har qadamda nolga teng. ReLU neyronni o‘chirib qo‘yganda ($z \\le 0$) shunday bo‘ladi.' : 'Unga eng kuchli ta’sir qiladigan kirish — ' + o.best + '-qadamniki. ' + (o.first === 0 ? 'Birinchi kirishdan hech narsa qolmagan: ' : 'Birinchi kirish ta’siri ' + o.first + ', ya’ni eng kuchlisining ' + o.rel + ' qismi: ') + { gone: 'tarmoq uni unutgan.', weak: 'u deyarli unutilgan.', kept: 'u hali xotirada.', grow: 'xotira uni kuchaytiradi.' }[o.kind]),
      expR: { rev: (d) => 'Teskari tartibda oxirgi holat ' + d + ' ga siljidi' + (d === '0' ? ': bu yacheyka uchun tartib muhim emas.' : ': sonlar o‘sha, lekin tartib tarmoq uchun muhim.'), ch: (d, t, e) => t + '-qadam kirishi o‘zgardi, oxirgi holat ' + d + ' ga siljidi. Hosila bo‘yicha kutilgani ' + e + '.', longer: (d) => 'O‘nta noldan keyin holat ' + d + ' ga siljidi. Yangi kirishlarsiz xotira qancha turishi shundan ko‘rinadi.' },
      T: 'Qadamlar $T$', scale: '$W$ masshtabi', bias: '«Eslash» siljishi', biasHint: 'GRU va LSTM ventillarining boshlang‘ich siljishi: u qancha katta bo‘lsa, yacheyka boshida xotirani shuncha ko‘proq saqlaydi.', gclip: 'Kesish, chegara', noclip: 'yo‘q', gradT: 'O‘tmish yo‘lidagi gradiyent, o‘n darajalarida', gradY: 'log₁₀', seed: 'Boshqa tasodifiy vaznlar',
      gradTh: ['Yacheyka', 'Bir qadam ko‘paytuvchisi', 'Birinchi qadamga yetgani', 'Gradiyent normasi', 'Kesishdan keyin'], gradHint: 'Xato faqat oxirgi qadamda. Egri chiziq uning qancha qismi $t$-qadam xotirasiga yetishini ko‘rsatadi: RNN va GRU da $h_t$ ga, LSTM da $c_t$ yacheykasiga. 16 neyronli beshta tasodifiy yacheyka bo‘yicha o‘rtacha.',
      gradR: (o) => o.list.map((q) => q.name + ' — ' + { gone: 'gradiyent so‘ndi', weak: 'gradiyent kuchsizlandi', ok: 'gradiyent yetib keldi', boom: 'gradiyent portladi' }[q.kind] + ' (' + q.v + ')').join('; ') + '. ' + (o.boom ? (o.clip ? 'Kesish gradiyent normasini chekladi: portlash endi o‘qitishni buzmaydi. ' : 'Kesishni yoqing: u gradiyent normasini cheklaydi. ') : '') + (o.gone ? 'So‘nish kesish bilan davolanmaydi: kattalashtiradigan narsa yo‘q. GRU va LSTM dagidek xotira uchun boshqa yo‘l va «eslash» siljishi yordam beradi.' : 'Barcha yacheykalarda gradiyentning sezilarli qismi birinchi qadamga yetadi: bunday bog‘liqlikni o‘rganish mumkin.'),
      task: 'Masala', tasks: { first: 'birinchi belgini eslash', major: 'qaysi belgilar ko‘proq' }, taskD: { first: (T) => 'Birinchi belgi — A yoki B, keyin ' + (T - 1) + ' qadam shovqin. Oxirida birinchi belgini aytish kerak: faqat xotira yordam beradi.', major: (T) => 'Aralash ' + (T % 2 ? T : T + 1) + ' ta A va B belgisi keladi. Oxirida qaysi biri ko‘pligini aytish kerak: sanashga to‘g‘ri keladi.' },
      raceT: '100 ta yangi misolda to‘g‘ri javoblar ulushi', raceTh: ['Yacheyka', 'Parametrlar', 'To‘g‘ri javoblar', 'O‘rgandi'], at2: (n) => n + '-yangilashda', notYet: 'hali yo‘q', raceEnd: '1000 ta yangilash bajarildi.',
      raceR: (o) => (!o.it ? 'Tavakkal 50 % atrofida beradi. O‘qitishni boshlang: uchala yacheyka bir xil misollarni oladi.' : (o.done.length ? 'O‘rgandi: ' + o.done.map((q) => q[0] + ' (' + q[1] + '-yangilash)').join(', ') + '. ' : 'Hozircha hech bir yacheyka 95 % ni ushlab turmayapti. ') + (o.rest.length ? 'Hali yo‘q: ' + o.rest.map((q) => q[0] + ' (' + q[1] + ')').join(', ') + '. ' : '') + (o.rnnOnly ? 'Oddiy RNN ga so‘nish xalaqit beradi: oxiridagi gradiyent kerakli kirishga deyarli yetmaydi. GRU va LSTM xotirani deyarli o‘zgartirmasdan olib o‘ta oladi: ventil 1 ga yaqin, yangisi esa unga qo‘shiladi.' : o.rest.length ? '' : 'Hammasi uddaladi. ' + (o.slow ? 'Lekin oddiy RNN ga eng tez yacheykadan ' + o.slow + ' marta ko‘p yangilash kerak bo‘ldi: oxiridagi xato kerakli kirishga zaiflashib yetadi.' : o.more ? 'Farqni ko‘rish uchun qadamlar sonini oshiring.' : 'Bu masalada tezlikda sezilarli farq yo‘q.'))),
    },
  };
  const TX = (l) => TXT[l] || TXT.ru;

  /* ------------------------------------------------------------------ числа и выводы (чистая часть) */
  function num(v, lang, d = 3) {
    if (!Number.isFinite(v)) return v > 0 ? '∞' : v < 0 ? '−∞' : '—';
    const a = Math.abs(v);
    let s;
    if (v !== 0 && (a < 10 ** -d || a >= 1e5)) {
      const [m, e] = v.toExponential(1).split('e');
      const sup = String(+e).replace(/[0-9-]/g, (q) => (q === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[+q]));
      s = m + '·10' + sup;
    } else s = String(+v.toFixed(a >= 100 ? 0 : a >= 10 ? 1 : d));
    s = s.replace('-', '−');
    return lang === 'en' ? s : s.replace('.', ',');
  }
  const LESS = { ru: 'меньше 1\u00a0%', en: 'less than 1%', uz: '1\u00a0% dan kam' };
  const pct = (v, lang, words) => (v > 0 && v < 0.01 ? (words ? LESS[lang] || LESS.ru : lang === 'en' ? '<1%' : '<\u00a01\u00a0%') : Math.round(v * 100) + (lang === 'en' ? '%' : '\u00a0%'));
  /** «1; 0; 0,5» или «1 0; 0 1» → [[1], [0], [0.5]]; null — не разобралось. */
  function parseSeq(s, nI, max = 40) {
    const steps = String(s).replace(/−/g, '-').replace(/(\d),(\d)/g, '$1.$2').split(/[;\n]+/).map((q) => q.trim()).filter(Boolean);
    if (!steps.length || steps.length > max) return null;
    const out = steps.map((q) => q.split(/[\s,]+/).map(Number));
    return out.every((r) => r.length === nI && r.every((v) => Number.isFinite(v) && Math.abs(v) <= 100)) ? out : null;
  }
  const seqText = (xs, lang) => xs.map((r) => r.map((v) => String(+v.toFixed(3)).replace('.', lang === 'en' ? '.' : ',')).join(' ')).join('; ');
  /** Готовые ячейки с вентилями, один нейрон: ненулевой вход открывает запись, без него содержимое хранится. */
  const gate1 = (u, w, b) => ({ U: [[u]], W: [[w]], b: [b] });
  const READY = {
    lstm: { h0: [0], c0: [0], gates: { f: gate1(0, 0, 4), i: gate1(4, 0, -2), o: gate1(0, 0, 4), c: gate1(2, 0, 0) } },
    gru: { h0: [0], gates: { z: gate1(6, 0, -4), r: gate1(0, 0, 0), h: gate1(2, 0, 0) } },
  };
  const inputs = (cell) => (cell.gates ? Object.values(cell.gates)[0].U : cell.U)[0].length;
  /** Ячейка: готовая память (один нейрон; поворот — два) или ячейка задачи. */
  function cellOf(id, act, p) {
    if (id === 'task' && p) return p[p.kind];
    if (READY[id]) return READY[id];
    const n = id === 'rot' ? 2 : 1;
    const W = MC.rnnCustom ? MC.rnnCustom.PRESETS[id](n) : [[1]];
    return { act, h0: Array(n).fill(0), U: Array.from({ length: n }, (_, i) => [i ? 0 : 1]), W, b: Array(n).fill(0) };
  }
  const KINDS = {
    imp: (n, nI) => Array.from({ length: n }, (_, t) => Array(nI).fill(t ? 0 : 1)),
    one: (n, nI) => Array.from({ length: n }, () => Array(nI).fill(0.5)),
    alt: (n, nI) => Array.from({ length: n }, (_, t) => Array(nI).fill(t % 2 ? -1 : 1)),
    rnd: (n, nI, seed = 1) => { const r = C().mulberry32(seed); return Array.from({ length: n }, () => Array.from({ length: nI }, () => Math.round((r() * 2 - 1) * 10) / 10)); },
  };
  const variant = (xs, e) => (e.kind === 'rev' ? xs.slice().reverse() : e.kind === 'longer' ? xs.concat(Array.from({ length: 10 }, () => xs[0].map(() => 0))) : e.kind === 'ch' ? xs.map((r, t) => (t + 1 === e.t ? r.map((v, j) => (j ? v : v + e.d)) : r)) : null);
  function seqReport(R, lang, e, R2) {
    const X = TX(lang);
    const inf = R.infl.slice(1);
    const mx = Math.max(...inf);
    const rel = mx > 0 ? inf[0] / mx : 0;
    const out = [X.seqR({ none: !(mx > 0), h: R.h[R.T].map((v) => num(v, lang)).join(lang === 'en' ? ', ' : '; '), best: inf.indexOf(mx) + 1, first: inf[0] === 0 ? 0 : num(inf[0], lang), rel: pct(rel, lang, true), kind: rel < 0.01 ? 'gone' : rel < 0.1 ? 'weak' : !R.g && R.T > 1 && inf[0] > 1.05 * inf[R.T - 1] ? 'grow' : 'kept' })];
    if (R2 && e) {
      const a = R.h[R.T];
      const b = R2.h[R2.T];
      const dist = Math.sqrt(a.reduce((q, v, i) => q + (b[i] - v) ** 2, 0));
      const pred = e.kind === 'ch' ? Math.sqrt(R.J[e.t].reduce((q, r) => q + (r[0] * e.d) ** 2, 0)) : 0;
      out.push(X.expR[e.kind](num(dist, lang, 4), e.t, num(pred, lang, 4)));
    }
    return out;
  }
  const kindOf = (r) => (r < 1e-3 ? 'gone' : r < 0.1 ? 'weak' : r > 10 ? 'boom' : 'ok');
  function gradReport(list, clip, lang) {
    const q = list.map((r) => ({ name: NM[r.type], kind: kindOf(r.ratio[0]), v: '×' + num(r.ratio[0], lang, 2) }));
    return TX(lang).gradR({ list: q, clip: clip > 0, boom: q.some((x) => x.kind === 'boom'), gone: q.some((x) => x.kind === 'gone' || x.kind === 'weak') });
  }
  const RACE_T = 40; // наибольшая длина в «Кто дольше помнит»
  function raceReport(R, lang) {
    const done = R.runs.filter((r) => r.done != null).map((r) => [NM[r.type], r.done, r.type]);
    const rest = R.runs.filter((r) => r.done == null).map((r) => [NM[r.type], pct(r.acc, lang), r.type]);
    // все научились, но RNN — намного позже: разница уже видна, советовать «увеличьте T» нечего
    const rnn = done.find((q) => q[2] === 'rnn');
    const ratio = rnn && !rest.length ? Math.round(rnn[1] / Math.max(1, Math.min(...done.map((q) => q[1])))) : 0;
    const slowW = ratio % 10 >= 2 && ratio % 10 <= 4 && (ratio % 100 < 10 || ratio % 100 > 20) ? 'раза' : 'раз';
    return TX(lang).raceR({ it: R.it, done, rest, slow: ratio >= 3 ? ratio : 0, slowW, more: R.T < RACE_T, rnnOnly: done.length > 0 && rest.length === 1 && rest[0][2] === 'rnn' });
  }
  function textReport(L, lang) {
    const acc = L.it ? L.accuracy() : 0;
    return TX(lang).textR({ bad: L.bad, it: L.it, L: num(L.smooth || 0, lang, 2), base: num(L.base, lang, 2), n: num(Math.exp(Math.min(20, L.smooth || 0)), lang, 1), V: L.prep.vocab.length, acc: pct(acc, lang), memo: acc > 0.9 });
  }

  /* ------------------------------------------------------------------ интерфейс */
  let task = null;
  const live = [];
  const DEF = { tab: 'text', type: 'lstm', H: 32, k: 24, lr: 0.005, clip: true, temp: 0.5, src: 'fade', act: 'tanh', gT: 30, gS: 1, gB: 1, gC: 0, rTask: 'first', rT: 40, rB: 3 };
  function mount(host, o = {}) {
    const H = MC.h;
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const pref = Object.assign({}, DEF, MC.storage.get('rnn-lab', {}) || {});
    const save = () => MC.storage.set('rnn-lab', pref);
    const btn = (t, icon, fn, primary) => MC.ui.button(t, { small: true, icon, onclick: fn, kind: primary ? 'primary' : null });
    const rich = (t) => MC.fig.rich(MC.nnArch.rnn.tight(t));
    const seg = (label, opts, get, set) => {
      const g = H('div', { class: 'tr-seg ct-seg', role: 'radiogroup', 'aria-label': label });
      const draw = () => {
        const had = g.contains(doc.activeElement);
        g.replaceChildren(...opts.map(([v, t, off]) => {
        const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(get() === v), disabled: off || null }, t);
        b.addEventListener('click', () => { if (get() !== v) { set(v); save(); draw(); } });
        return b;
        }));
        // кнопки новые — фокус клавиатуры остаётся на выбранной
        const cur = had && g.querySelector('[aria-checked="true"]');
        if (cur) cur.focus();
      };
      draw();
      const w = H('div', { class: 'ct-ctl' }, H('span', { class: 'ct-lbl' }, rich(label)), g);
      w.redraw = (list) => { if (list) opts = list; draw(); };
      return w;
    };
    const slide = (label, min, max, step, key, on, fmt) => {
      const s = MC.fig.slider({ label, min, max, step, value: pref[key], fmt: fmt || ((v) => num(v, lang, 2)), oninput: (v) => { pref[key] = v; save(); on(); } });
      s.el.classList.add('rl-sl');
      return s.el;
    };
    const chart = (box, h, x, y, ax, draw, label) => {
      const w = Math.max(280, Math.min(720, box.clientWidth || 640));
      box.replaceChildren();
      const p = new MC.Plot(box, { width: w, height: h, x, y, label });
      p.axes(ax);
      draw(p);
      return p;
    };
    const legend = (items) => H('div', { class: 'rl-leg' }, items.map(([cls, t]) => H('span', null, H('i', { class: cls.replace(/curve ?/, '') || 'ink' }), t)));
    const concl = (getText) => {
      const p = H('p');
      const b = btn(X.ask, 'chat', () => MC.assistant && MC.assistant.ask(X.ask, p.textContent));
      const el = H('div', { class: 'rl-con' }, H('span', { class: 'ct-lbl' }, X.concl), p, MC.assistant ? b : null);
      return { el, set: () => { p.textContent = getText(); } };
    };
    /** Обучение по кадрам: шаги укладываются в бюджет времени кадра, рисунки — не чаще раза в 250 мс. */
    function loop(stepOne, paint) {
      let id = null;
      let last = 0;
      const api = {
        on: () => id != null,
        start() { if (id == null) id = root.requestAnimationFrame(tick); },
        stop() { if (id != null) root.cancelAnimationFrame(id); id = null; },
      };
      const tick = (t) => {
        id = null;
        if (!box.isConnected) return;
        const t0 = root.performance.now();
        let go = true;
        while (go && root.performance.now() - t0 < 12) go = stepOne();
        if (go) id = root.requestAnimationFrame(tick);
        if (!go || t - last > 250) { last = t; paint(); }
      };
      return api;
    }

    const box = H('div', { class: 'rl' });
    const ids = Object.keys(X.tabs);
    if (!ids.includes(pref.tab)) pref.tab = 'text';
    const parts = {};
    const uid = MC.util.uid('rl');
    const tabs = H('div', { class: 'tr-seg rl-tabs', role: 'tablist', 'aria-label': X.tabsL }, ids.map((k) => {
      const b = H('button', { type: 'button', role: 'tab', id: uid + 't' + k, 'aria-controls': uid + k, 'data-k': k }, X.tabs[k]);
      b.addEventListener('click', () => show(k));
      b.addEventListener('keydown', (e) => {
        const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!d) return;
        e.preventDefault();
        const n = ids[(ids.indexOf(k) + d + ids.length) % ids.length];
        show(n);
        tabs.querySelector('[data-k="' + n + '"]').focus();
      });
      return b;
    }));
    const body = H('div', { class: 'rl-body' });
    box.append(tabs, body);
    host.replaceChildren(box);
    const MAKE = { text: textTab, seq: seqTab, grad: gradTab, race: raceTab };
    function show(k) {
      Object.entries(parts).forEach(([q, p]) => { if (q !== k) { p.el.hidden = true; if (p.stop) p.stop(); } });
      pref.tab = k;
      save();
      tabs.querySelectorAll('button').forEach((b) => {
        const on = b.dataset.k === k;
        b.setAttribute('aria-selected', String(on));
        b.setAttribute('aria-checked', String(on));
        b.tabIndex = on ? 0 : -1;
      });
      if (!parts[k]) {
        const el = H('div', { class: 'rl-part', role: 'tabpanel', id: uid + k, 'aria-labelledby': uid + 't' + k });
        body.append(el);
        parts[k] = MAKE[k](el) || {};
        parts[k].el = el;
      }
      parts[k].el.hidden = false;
      parts[k].paint();
    }

    /* ---- обучение на тексте */
    function textTab(el) {
      let L = null;
      let P = null;
      let unit = 0;
      let pos = 0;
      let genSeed = 1;
      const ta = H('textarea', { class: 'rl-ta', rows: '4', spellcheck: 'false', 'aria-label': X.text, maxlength: '2000' });
      ta.value = X.samples[0][1];
      const msg = H('p', { class: 'ct-msg', role: 'status' });
      const run = loop(() => {
        for (let i = 0; i < 4; i++) L.step();
        return !L.bad && L.it < 6000;
      }, paint);
      const go = btn(X.start, 'play', () => { if (run.on()) run.stop(); else if (L && !L.bad) run.start(); paint(); }, true);
      const reset = () => {
        run.stop();
        P = C().prepText(ta.value);
        msg.textContent = P.err ? X.err[P.err] : P.cut ? X.cut : '';
        L = P.err ? null : new (C().TextLab)(P, { type: pref.type, H: pref.H, k: pref.k, lr: pref.lr, clip: pref.clip ? 5 : 0 });
        unit = 0;
        if (L) unitSl.input.max = L.net.H;
        unitSl.set(1);
        pos = Math.min(pos, L ? P.ids.length - 2 : 0);
        out.hidden = !L;
        go.disabled = !L;
        paint();
      };
      ta.addEventListener('input', () => { root.clearTimeout(ta._t); ta._t = root.setTimeout(reset, 400); });
      const clip = MC.fig.check(X.clip, pref.clip, (v) => { pref.clip = v; save(); reset(); });
      const ro = H('div', { class: 'readout rl-ro' });
      const R = MC.fig.readout(ro, [['it', X.updates], ['L', X.loss], ['base', X.base], ['acc', X.acc], ['gn', X.gn], ['par', X.par]].map(([key, label]) => ({ key, label })));
      const lossBox = H('div', { class: 'fig-plot' });
      const gen = H('p', { class: 'rl-gen' });
      const strip = H('div', { class: 'rl-strip' });
      const cv = H('canvas', { class: 'rl-map', role: 'img', 'aria-label': X.mem });
      const unitSl = MC.fig.slider({ label: X.unit, min: 1, max: 32, step: 1, value: 1, fmt: (v) => String(v), oninput: (v) => { unit = v - 1; paintMem(); } });
      unitSl.el.classList.add('rl-sl');
      const guess = H('div', { class: 'rl-guess', 'aria-live': 'polite' });
      const con = concl(() => (L ? textReport(L, lang) : ''));
      const show1 = (c) => (c === ' ' ? '␣' : c);
      const out = H('div', { class: 'rl-out' },
        ro, H('h3', null, X.lossT), lossBox, con.el,
        H('h3', null, X.gen), H('p', { class: 'ct-muted' }, X.genHint), gen,
        H('div', { class: 'ct-acts' }, slide(X.temp, 0, 1.5, 0.1, 'temp', () => paintGen()), btn(X.other, 'reset', () => { genSeed++; paintGen(); })),
        H('h3', null, X.mem), H('p', { class: 'ct-muted' }, X.memHint), unitSl.el, strip, cv, guess);
      let read = [];
      function paintGen() {
        if (!L) return;
        const pr = P.text.slice(0, 5);
        gen.replaceChildren(H('b', null, pr), L.bad ? '…' : L.sample(160, pref.temp, pr, genSeed).slice([...pr].length));
      }
      const shade = (v) => (v >= 0 ? 'var(--accent)' : 'var(--warm)');
      function paintMem() {
        if (!L || L.bad) return;
        const chars = [...P.text];
        strip.replaceChildren(...chars.map((c, t) => {
          const v = read[t].h[unit];
          const b = H('button', { type: 'button', 'aria-pressed': String(t === pos), tabindex: t === pos ? '0' : '-1', 'aria-label': (c === ' ' ? X.sp : c) + ', ' + num(v, lang, 2), style: 'background:color-mix(in srgb, ' + shade(v) + ' ' + Math.round(Math.min(1, Math.abs(v)) * 70) + '%, transparent)' }, show1(c));
          b.addEventListener('click', () => { pos = t; paintMem(); strip.children[pos].focus({ preventScroll: true }); });
          return b;
        }));
        const HN = L.net.H;
        const n = chars.length;
        const dpr = Math.min(2, root.devicePixelRatio || 1);
        const w = cv.clientWidth || 640;
        const rh = HN > 32 ? 4 : 6;
        cv.style.height = HN * rh + 'px';
        cv.width = w * dpr;
        cv.height = HN * rh * dpr;
        const g = cv.getContext('2d');
        const css = root.getComputedStyle(cv);
        const [ca, cw, cf] = ['--accent', '--warm', '--fg'].map((k) => css.getPropertyValue(k).trim());
        g.scale(dpr, dpr);
        const cwid = w / n;
        for (let t = 0; t < n; t++) for (let i = 0; i < HN; i++) {
          const v = read[t].h[i];
          g.globalAlpha = Math.min(1, Math.abs(v));
          g.fillStyle = v >= 0 ? ca : cw;
          g.fillRect(t * cwid, i * rh, Math.max(cwid, 0.6), rh);
        }
        g.globalAlpha = 1;
        g.strokeStyle = cf;
        g.strokeRect(0.5, unit * rh + 0.5, w - 1, rh - 1);
        g.strokeRect(pos * cwid + 0.5, 0.5, Math.max(1, cwid - 1), HN * rh - 1);
        const q = read[pos];
        const top = Array.from(q.p, (v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 6);
        if (q.next != null && !top.some((x) => x[1] === q.next)) top[5] = [q.p[q.next], q.next];
        guess.replaceChildren(H('span', { class: 'ct-lbl' }, X.next(chars.slice(Math.max(0, pos - 9), pos + 1).join(''))),
          H('div', { class: 'rl-bars' }, top.map(([v, i]) => H('div', { class: 'rl-bar' + (i === q.next ? ' ok' : '') }, H('b', null, show1(P.vocab[i])), H('span', { class: 'rl-tr' }, H('i', { style: 'width:' + (v * 100).toFixed(1) + '%' })), H('span', null, pct(v, lang)), H('em', null, i === q.next ? X.right : '')))));
      }
      cv.addEventListener('click', (e) => {
        const r = cv.getBoundingClientRect();
        unit = Math.max(0, Math.min(L.net.H - 1, Math.floor(((e.clientY - r.top) / r.height) * L.net.H)));
        pos = Math.max(0, Math.min(P.ids.length - 1, Math.floor(((e.clientX - r.left) / r.width) * P.ids.length)));
        unitSl.set(unit + 1);
        paintMem();
      });
      function paint() {
        go.replaceChildren(MC.ui.icon(run.on() ? 'pause' : 'play'), run.on() ? X.pause : X.start);
        if (!L) return;
        unitSl.input.max = L.net.H;
        read = L.read();
        const l = L.last;
        R.set('it', String(L.it));
        R.set('L', L.bad ? '∞' : L.smooth == null ? '—' : num(L.smooth, lang, 2), 'accent');
        R.set('base', num(L.base, lang, 2));
        R.set('acc', L.it && !L.bad ? pct(L.accuracy(), lang) : '—');
        R.set('gn', l ? num(l.gn, lang, 2) : '—', l && l.clipped ? 'warm' : '');
        R.set('par', String(L.net.size));
        const h = L.hist;
        chart(lossBox, 220, [0, Math.max(50, L.it)], [0, Math.max(L.base * 1.15, ...h.map((q) => Math.min(q[1], L.base * 1.6)))], { zero: true, xLabel: X.updates }, (p) => {
          p.seg(0, L.base, Math.max(50, L.it), L.base, 'guide');
          p.text(Math.max(50, L.it), L.base, X.base, 'lbl', { anchor: 'end', dy: -6 });
          if (h.length > 1) p.path(h, 'curve accent');
        }, X.lossT);
        con.set();
        paintGen();
        paintMem();
      }
      el.append(H('div', { class: 'rl-set' },
        H('label', { class: 'ct-lbl' }, X.text), H('div', { class: 'ct-acts' }, X.samples.map(([t, s]) => btn(t, null, () => { ta.value = s; pos = 0; reset(); }))), ta, H('p', { class: 'ct-muted' }, X.textHint(C().TEXT_MAX, C().VOCAB_MAX)), msg,
        H('div', { class: 'ct-row' }, seg(X.cell, [['rnn', 'RNN'], ['gru', 'GRU'], ['lstm', 'LSTM']], () => pref.type, (v) => { pref.type = v; reset(); }), seg(X.H, [[16, '16'], [32, '32'], [48, '48']], () => pref.H, (v) => { pref.H = v; reset(); }),
          seg(X.k, [[4, '4'], [12, '12'], [24, '24'], [48, '48']], () => pref.k, (v) => { pref.k = v; reset(); }), seg(X.lr, [0.002, 0.005, 0.01, 0.05].map((v) => [v, num(v, lang)]), () => pref.lr, (v) => { pref.lr = v; reset(); })),
        clip.el,
        H('div', { class: 'ct-acts' }, go, btn(X.one, 'step', () => { if (L) { run.stop(); L.step(); paint(); } }), btn(X.again, 'reset', reset))), out);
      reset();
      return { paint, stop: run.stop };
    }

    /* ---- своя последовательность */
    function seqTab(el) {
      const e = { kind: 'none', t: 1, d: 1 };
      let cell = cellOf(pref.src === 'task' && !task ? 'fade' : pref.src, pref.act, task);
      if (pref.src === 'task' && !task) pref.src = 'fade';
      let xs = KINDS.imp(12, inputs(cell));
      let seed = 1;
      const inp = H('input', { type: 'text', class: 'rl-in', 'aria-label': X.seq, spellcheck: 'false', autocomplete: 'off' });
      const hintP = H('p', { class: 'ct-muted' });
      const msg = H('p', { class: 'ct-msg', role: 'alert' });
      const hBox = H('div', { class: 'fig-plot' });
      const iBox = H('div', { class: 'fig-plot' });
      const leg = H('div');
      const gBox = H('div', { class: 'fig-plot' });
      const gLeg = H('div');
      const gateBox = H('div', { hidden: '' }, H('h3', null, X.gT), gLeg, gBox);
      const note = H('p', { class: 'ct-muted', hidden: '' }, X.gateNote);
      const extra = H('div', { class: 'ct-row' });
      const con = concl(() => txt);
      let txt = '';
      const srcOpts = () => ['fade', 'keep', 'boom', 'rot', 'zero', 'lstm', 'gru', 'task'].map((k) => [k, X.preset[k], k === 'task' && !task]);
      const setSrc = (v) => {
        pref.src = v;
        save();
        cell = cellOf(v, pref.act, task);
        if (v === 'task') xs = task[task.kind].x.map((r) => r.slice());
        else if (xs[0].length !== 1) xs = KINDS.imp(12, 1);
        sync();
      };
      const src = seg(X.src, srcOpts(), () => pref.src, setSrc);
      const act = seg(X.act, [['tanh', 'tanh'], ['relu', 'ReLU'], ['sig', 'σ']], () => pref.act, (v) => { pref.act = v; cell = cellOf(pref.src, v, task); paint(); });
      const sync = () => { inp.value = seqText(xs, lang); e.t = Math.min(e.t, xs.length); extraDraw(); paint(); };
      inp.addEventListener('input', () => {
        const q = parseSeq(inp.value, inputs(cell));
        msg.textContent = q ? '' : X.seqBad;
        if (q) { xs = q; e.t = Math.min(e.t, xs.length); extraDraw(); paint(); }
      });
      const expSeg = seg(X.exp, Object.entries(X.exps), () => e.kind, (v) => { e.kind = v; extraDraw(); paint(); });
      function extraDraw() {
        if (e.kind !== 'ch') { extra.replaceChildren(); return; }
        extra.replaceChildren(MC.fig.slider({ label: X.at, min: 1, max: xs.length, step: 1, value: e.t, fmt: String, oninput: (v) => { e.t = v; paint(); } }).el, MC.fig.slider({ label: X.delta, min: -2, max: 2, step: 0.1, value: e.d, fmt: (v) => num(v, lang, 1), oninput: (v) => { e.d = v; paint(); } }).el);
        extra.querySelectorAll('.ctl').forEach((q) => q.classList.add('rl-sl'));
      }
      function paint() {
        act.hidden = pref.src === 'task' || !!cell.gates;
        note.hidden = !READY[pref.src];
        hintP.textContent = X.seqHint(inputs(cell));
        const R = C().rollout(cell, xs);
        const ys = variant(xs, e);
        const R2 = ys && C().rollout(cell, ys);
        const all = R.h.concat(R2 ? R2.h : [], R.c || []).flat();
        const lo = Math.min(0, ...all);
        const hi = Math.max(0.1, ...all);
        const T = Math.max(R.T, R2 ? R2.T : 0);
        const pad = (hi - lo) * 0.08;
        const cl = ['curve accent', 'curve warm', 'curve teal'];
        const yf = [lo - pad, hi + pad];
        chart(hBox, 240, [0, T], yf, { zero: true, xLabel: X.step, xCount: Math.min(10, T) }, (p) => {
          const nH = R.h[0].length;
          // память LSTM — чернилами, у второго нейрона бледнее
          if (R.c) for (let i = 0; i < nH; i++) p.path(R.c.map((q, t) => [t, q[i]]), i ? 'curve faint' : 'curve');
          for (let i = 0; i < nH; i++) {
            if (R2) p.path(R2.h.map((q, t) => [t, q[i]]), cl[i] + ' dash');
            p.path(R.h.map((q, t) => [t, q[i]]), cl[i]);
            if (T <= 24) R.h.forEach((q, t) => p.dot(t, q[i], cl[i].replace('curve ', ''), 3, 'main'));
          }
        }, X.hT);
        const nm = (i) => (R.h[0].length > 1 ? 'h' + '₁₂₃'[i] : 'h');
        leg.replaceChildren(legend(R.h[0].map((_, i) => [cl[i], nm(i)]).concat(R.c ? R.h[0].map((_, i) => [i ? 'curve faint' : 'curve', X.memL + (R.h[0].length > 1 ? '₁₂'[i] : '')]) : [], R2 ? [['curve dash', X.changed]] : [])));
        gateBox.hidden = !R.g;
        if (R.g) {
          const gs = Object.keys(R.g);
          chart(gBox, 160, [0.6, Math.max(2, R.T) + 0.4], [0, 1.05], { zero: true, xCount: Math.min(10, R.T) }, (p) => gs.forEach((k, i) => {
            const pts = R.g[k].slice(1).map((q, t) => [t + 1, q.reduce((a, v) => a + v, 0) / q.length]);
            p.path(pts, cl[i]);
            if (R.T <= 24) pts.forEach((q) => p.dot(q[0], q[1], cl[i].replace('curve ', ''), 3, 'main'));
          }), X.gT);
          gLeg.replaceChildren(legend(gs.map((k, i) => [cl[i], k])), R.h[0].length > 1 ? H('span', { class: 'ct-muted' }, X.gAvg) : '');
        }
        const mx = Math.max(...R.infl.slice(1)) || 1;
        chart(iBox, 180, [0.4, R.T + 0.6], [0, mx * 1.12], { zero: true, xTicks: R.infl.slice(1).map((_, i) => i + 1).filter((t) => R.T <= 14 || t === 1 || t % 5 === 0) }, (p) => {
          for (let t = 1; t <= R.T; t++) p.polygon([[t - 0.35, 0], [t + 0.35, 0], [t + 0.35, R.infl[t]], [t - 0.35, R.infl[t]]], 'poly rl-b' + (e.kind === 'ch' && e.t === t ? ' warm' : ''));
        }, X.inflY);
        txt = seqReport(R, lang, e, R2).join(' ');
        con.set();
      }
      el.append(H('div', { class: 'rl-set' }, src, H('p', { class: 'ct-muted rl-off' }, task ? '' : X.taskOff), act, note,
        H('span', { class: 'ct-lbl' }, X.seq), inp, hintP, msg,
        H('div', { class: 'ct-acts' }, Object.entries(X.kinds).map(([k, t]) => btn(t, null, () => { xs = KINDS[k](Math.max(8, xs.length), inputs(cell), seed++); msg.textContent = ''; sync(); }))), expSeg, extra),
      H('div', { class: 'rl-out' }, H('h3', null, X.hT), leg, hBox, gateBox, H('h3', null, rich(X.inflT)), iBox, con.el));
      sync();
      return { paint, useTask() { src.redraw(srcOpts()); el.querySelector('.rl-off').textContent = ''; setSrc('task'); src.redraw(); msg.textContent = ''; } };
    }

    /* ---- затухание и взрыв */
    function gradTab(el) {
      let seed = 3;
      const cBox = H('div', { class: 'fig-plot' });
      const tb = H('tbody');
      let list = [];
      const con = concl(() => gradReport(list, pref.gC, lang));
      function paint() {
        list = C().TYPES.map((type) => C().gradFlow({ type, T: pref.gT, scale: pref.gS, forget: pref.gB, clip: pref.gC, seed }));
        const lg = (v) => Math.log10(Math.max(1e-16, v));
        const all = list.flatMap((r) => r.ratio.map(lg));
        const lo = Math.max(-12, Math.min(-1, ...all));
        const hi = Math.min(12, Math.max(1, ...all));
        chart(cBox, 280, [1, pref.gT], [lo - 0.4, hi + 0.4], { zero: true, xLabel: X.step + ' t', yLabel: X.gradY }, (p) => {
          p.seg(1, 0, pref.gT, 0, 'guide');
          list.forEach((r) => p.path(r.ratio.map((v, t) => [t + 1, lg(v)]), CLS[r.type]));
        }, X.gradT);
        tb.replaceChildren(...list.map((r) => H('tr', null, H('td', null, NM[r.type]), H('td', null, '×' + num(r.per, lang, 2)), H('td', null, '×' + num(r.ratio[0], lang, 2)), H('td', null, num(r.g, lang, 2)), H('td', null, num(r.gc, lang, 2)))));
        con.set();
      }
      el.append(H('div', { class: 'rl-set' }, slide(X.T, 5, 60, 1, 'gT', paint, String), slide(X.scale, 0.3, 3, 0.1, 'gS', paint), slide(X.bias, 0, 4, 0.5, 'gB', paint), H('p', { class: 'ct-muted' }, X.biasHint),
        seg(X.gclip, [[0, X.noclip], [1, '1'], [5, '5']], () => pref.gC, (v) => { pref.gC = v; paint(); }), H('div', { class: 'ct-acts' }, btn(X.seed, 'reset', () => { seed += 7; paint(); }))),
      H('div', { class: 'rl-out' }, H('h3', null, X.gradT), legend(C().TYPES.map((t) => [CLS[t], NM[t]])), cBox, H('p', { class: 'ct-muted' }, rich(X.gradHint)),
        H('div', { class: 'table-wrap' }, H('table', { class: 'data' }, H('thead', null, H('tr', null, X.gradTh.map((h) => H('th', null, h)))), tb)), con.el));
      return { paint };
    }

    /* ---- кто дольше помнит */
    function raceTab(el) {
      let R = null;
      const desc = H('p', { class: 'ct-muted' });
      const cBox = H('div', { class: 'fig-plot' });
      const tb = H('tbody');
      const con = concl(() => raceReport(R, lang) + (R.it >= 1000 ? ' ' + X.raceEnd : ''));
      const run = loop(() => {
        R.step();
        if (R.it % 10 === 0) R.measure();
        return R.it < 1000 && !(R.it % 10 === 0 && R.runs.every((r) => r.done != null));
      }, paint);
      const go = btn(X.start, 'play', () => { if (run.on()) run.stop(); else if (R.it < 1000) run.start(); paint(); }, true);
      const reset = () => {
        run.stop();
        R = new (C().Race)({ task: pref.rTask, T: pref.rT, forget: pref.rB });
        paint();
      };
      function paint() {
        go.replaceChildren(MC.ui.icon(run.on() ? 'pause' : 'play'), run.on() ? X.pause : X.start);
        desc.textContent = X.taskD[pref.rTask](pref.rT);
        chart(cBox, 260, [0, Math.max(100, R.it)], [0, 1.05], { zero: true, xLabel: X.updates }, (p) => {
          p.seg(0, 0.5, Math.max(100, R.it), 0.5, 'guide');
          R.runs.forEach((r) => p.path(r.hist, CLS[r.type]));
        }, X.raceT);
        tb.replaceChildren(...R.runs.map((r) => H('tr', null, H('td', null, NM[r.type]), H('td', null, String(r.net.size)), H('td', null, pct(r.acc, lang)), H('td', null, r.done == null ? X.notYet : X.at2(r.done)))));
        con.set();
      }
      el.append(H('div', { class: 'rl-set' }, seg(X.task, Object.entries(X.tasks), () => pref.rTask, (v) => { pref.rTask = v; reset(); }), desc, slide(X.T, 5, RACE_T, 1, 'rT', reset, String), slide(X.bias, 0, 4, 0.5, 'rB', reset), H('p', { class: 'ct-muted' }, X.biasHint),
        H('div', { class: 'ct-acts' }, go, btn(X.again, 'reset', reset))),
      H('div', { class: 'rl-out' }, H('h3', null, X.raceT), legend(['rnn', 'gru', 'lstm'].map((t) => [CLS[t], NM[t]])), cBox, H('div', { class: 'table-wrap' }, H('table', { class: 'data' }, H('thead', null, H('tr', null, X.raceTh.map((h) => H('th', null, h)))), tb)), con.el));
      reset();
      return { paint, stop: run.stop };
    }

    show(pref.tab);
    let lw = box.clientWidth;
    if (root.ResizeObserver) new root.ResizeObserver(() => {
      if (Math.abs(box.clientWidth - lw) < 8) return;
      lw = box.clientWidth;
      parts[pref.tab].paint();
    }).observe(box);
    if (MC.bus) MC.bus.on('themechange', () => root.setTimeout(() => box.isConnected && parts[pref.tab].paint(), 30));
    const api = { el: box, show, useTask() { show('seq'); parts.seq.useTask(); } };
    live.push(api);
    return api;
  }

  /** Кнопка «Тест RNN» в карточке задачи: ячейка и входы задачи — во вкладке «Своя последовательность». */
  function cardLink(p, ctx) {
    if (!doc || (ctx && ctx.exam) || !doc.getElementById('rn-test')) return null;
    const b = MC.ui.button(TX((ctx && ctx.lang) || MC.lang).link, { small: true, icon: 'links', onclick: () => {
      task = p;
      autoMount();
      live.forEach((q) => q.useTask());
      const sec = doc.getElementById('rn-test');
      sec.scrollIntoView({ behavior: root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    } });
    return { el: MC.h('div', { class: 'ct-link' }, b), update() {}, destroy() {} };
  }
  function autoMount() {
    const host = doc && doc.getElementById('rn-test');
    if (!host || host.dataset.on) return;
    host.dataset.on = '1';
    mount(host, {});
  }
  if (doc && MC.bus) MC.bus.on('pageready', autoMount);

  MC.rnnLab = { TXT, NM, KINDS, READY, num, pct, parseSeq, seqText, cellOf, variant, seqReport, gradReport, raceReport, textReport, kindOf, mount, cardLink };
})(typeof window !== 'undefined' ? window : globalThis);

/* =====================================================================================
 * Встроенный набор тренажёра «Обратное распространение ошибки»: задачи на случай, когда ИИ-сервер не запущен.
 * Здесь — только условия; все числа считает тренажёр (bp.js → data, движок MC.backprop урока 8.1).
 * Каждую задачу на трёх языках проверяет tests/js/bptrainer.test.js: проходит validate, эталон каждого шага
 * проходит собственную проверку в обоих режимах, ответы-выражения через имена принимаются.
 * Граф: inputs — [имя, значение], nodes — [имя, действие, [входы]] в порядке вычисления (последний узел — выход).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const t3 = (ru, en, uz) => ({ ru, en, uz });

  MC.bpBank = [
    /* ------------------------------- вычислительный граф ------------------------------- */
    {
      key: 'sum-times', kind: 'graph', level: 1,
      graph: { inputs: [['x', 2], ['y', 3], ['z', -1]], nodes: [['q', 'add', ['x', 'y']], ['f', 'mul', ['q', 'z']]] },
      title: t3('Сумма, умноженная на число', 'A sum times a number', 'Songa ko‘paytirilgan yig‘indi'),
      idea: t3('Узел умножения отдаёт каждому входу сопряжённое, умноженное на другой вход; узел сложения передаёт его без изменений.', 'A product node gives each input the adjoint times the other input; a sum node passes it on unchanged.', 'Ko‘paytirish tuguni har bir kirishga qo‘shmani boshqa kirishga ko‘paytirib beradi; qo‘shish tuguni uni o‘zgartirmay uzatadi.'),
    },
    {
      key: 'fork', kind: 'graph', level: 1,
      graph: { inputs: [['x', 2], ['y', 3]], nodes: [['a', 'mul', ['x', 'y']], ['b', 'sq', ['x']], ['f', 'add', ['a', 'b']]] },
      title: t3('Развилка: $x$ идёт двумя путями', 'A fork: $x$ goes along two paths', 'Tarmoqlanish: $x$ ikki yo‘ldan boradi'),
      idea: t3('$x$ входит и в $a = xy$, и в $b = x^2$: его сопряжённое — сумма двух вкладов, $\\bar x = \\bar a\\,y + \\bar b\\cdot 2x$.', '$x$ enters both $a = xy$ and $b = x^2$: its adjoint is the sum of two contributions, $\\bar x = \\bar a\\,y + \\bar b\\cdot 2x$.', '$x$ ham $a = xy$ ga, ham $b = x^2$ ga kiradi: uning qo‘shmasi ikki hissa yig‘indisi, $\\bar x = \\bar a\\,y + \\bar b\\cdot 2x$.'),
    },
    {
      key: 'relu-square', kind: 'graph', level: 1,
      graph: { inputs: [['x', 2], ['w', -1], ['b', 3]], nodes: [['m', 'mul', ['w', 'x']], ['z', 'add', ['m', 'b']], ['r', 'relu', ['z']], ['f', 'sq', ['r']]] },
      title: t3('Нейрон с ReLU и квадратом', 'A neuron with ReLU and a square', 'ReLU va kvadratli neyron'),
      idea: t3('$z = 1 > 0$, поэтому ReLU пропускает сопряжённое целиком: местная производная равна 1.', '$z = 1 > 0$, so ReLU lets the adjoint through in full: the local derivative is 1.', '$z = 1 > 0$, shuning uchun ReLU qo‘shmani to‘liq o‘tkazadi: mahalliy hosila 1 ga teng.'),
    },
    {
      key: 'max-gate', kind: 'graph', level: 1,
      graph: { inputs: [['x', 3], ['y', 1], ['z', 2]], nodes: [['m', 'max', ['x', 'y']], ['f', 'mul', ['m', 'z']]] },
      title: t3('Узел max — маршрутизатор', 'The max node is a router', 'max tuguni — yo‘naltiruvchi'),
      idea: t3('max отдаёт всё сопряжённое большему входу, а меньшему — ноль: $\\bar y = 0$, хотя $y$ участвовал в вычислении.', 'max gives the whole adjoint to the larger input and zero to the smaller one: $\\bar y = 0$ although $y$ took part in the computation.', 'max butun qo‘shmani kattaroq kirishga beradi, kichigiga esa nol: $y$ hisoblashda qatnashgan bo‘lsa ham $\\bar y = 0$.'),
    },
    {
      key: 'two-paths', kind: 'graph', level: 2,
      graph: { inputs: [['x', 2], ['y', 1]], nodes: [['a', 'add', ['x', 'y']], ['b', 'mul', ['x', 'a']], ['f', 'sub', ['b', 'y']]] },
      title: t3('Два пути к каждому входу', 'Two paths to each input', 'Har bir kirishga ikki yo‘l'),
      idea: t3('И $x$, и $y$ влияют на $f$ двумя путями; обратный проход складывает вклады сам, если идти строго от выхода к входам.', 'Both $x$ and $y$ affect $f$ along two paths; the backward pass adds the contributions by itself if it goes strictly from the output to the inputs.', '$x$ ham, $y$ ham $f$ ga ikki yo‘l bilan ta’sir qiladi; teskari o‘tish chiqishdan kirishlarga qat’iy yursa, hissalarni o‘zi qo‘shadi.'),
    },
    {
      key: 'ratio', kind: 'graph', level: 2,
      graph: { inputs: [['x', 3], ['y', 2]], nodes: [['s', 'add', ['x', 'y']], ['d', 'sub', ['x', 'y']], ['f', 'div', ['d', 's']]] },
      title: t3('Частное разности и суммы', 'The ratio of a difference and a sum', 'Ayirma va yig‘indi nisbati'),
      idea: t3('У деления две местные производные: $1/s$ по числителю и $-d/s^2$ по знаменателю.', 'Division has two local derivatives: $1/s$ for the numerator and $-d/s^2$ for the denominator.', 'Bo‘lishning ikki mahalliy hosilasi bor: suratga $1/s$ va maxrajga $-d/s^2$.'),
    },
    {
      key: 'sigmoid-mse', kind: 'graph', level: 2,
      graph: { inputs: [['w', 2], ['x', 1], ['b', -2], ['y', 0]], nodes: [['m', 'mul', ['w', 'x']], ['z', 'add', ['m', 'b']], ['a', 'sig', ['z']], ['L', 'hsd', ['a', 'y']]] },
      title: t3('Нейрон с сигмоидой как граф', 'A sigmoid neuron as a graph', 'Sigmoidali neyron graf sifatida'),
      idea: t3('Местная производная сигмоиды выражается через её значение: $a(1 - a) = 0{,}25$ при $z = 0$.', 'The local derivative of the sigmoid is expressed through its value: $a(1 - a) = 0.25$ at $z = 0$.', 'Sigmoida mahalliy hosilasi uning qiymati orqali ifodalanadi: $z = 0$ da $a(1 - a) = 0{,}25$.'),
    },
    {
      key: 'tanh-gate', kind: 'graph', level: 2,
      graph: { inputs: [['x', 0.5], ['y', 1]], nodes: [['u', 'mul', ['x', 'y']], ['t', 'tanh', ['u']], ['f', 'mul', ['t', 'x']]] },
      title: t3('tanh и вход, который нужен дважды', 'tanh and an input that is needed twice', 'tanh va ikki marta kerak bo‘lgan kirish'),
      idea: t3('$x$ идёт и под tanh, и в последнее умножение; местная производная tanh — $1 - t^2$.', '$x$ goes both under tanh and into the last product; the local derivative of tanh is $1 - t^2$.', '$x$ ham tanh ostiga, ham oxirgi ko‘paytmaga boradi; tanh mahalliy hosilasi — $1 - t^2$.'),
    },
    {
      key: 'log-sum-exp', kind: 'graph', level: 3,
      graph: { inputs: [['x', 1], ['y', 2]], nodes: [['p', 'mul', ['x', 'y']], ['q', 'exp', ['p']], ['r', 'add', ['q', 'y']], ['f', 'ln', ['r']]] },
      title: t3('Экспонента под логарифмом', 'An exponential under a logarithm', 'Logarifm ostidagi eksponenta'),
      idea: t3('Местная производная $e^p$ — само значение узла $q$; у $\\ln r$ — $1/r$.', 'The local derivative of $e^p$ is the node’s own value $q$; for $\\ln r$ it is $1/r$.', '$e^p$ ning mahalliy hosilasi — tugunning o‘z qiymati $q$; $\\ln r$ niki — $1/r$.'),
    },
    {
      key: 'logistic-bce', kind: 'graph', level: 3,
      graph: { inputs: [['w', 1], ['x', 2], ['b', -1], ['y', 1]], nodes: [['m', 'mul', ['w', 'x']], ['z', 'add', ['m', 'b']], ['a', 'sig', ['z']], ['L', 'bce', ['a', 'y']]] },
      title: t3('Логистическая регрессия: перекрёстная энтропия', 'Logistic regression: cross-entropy', 'Logistik regressiya: kross-entropiya'),
      idea: t3('Произведение $\\bar a \\cdot a(1 - a)$ сокращается до $a - y$ — вот почему сигмоиду учат с перекрёстной энтропией.', 'The product $\\bar a \\cdot a(1 - a)$ reduces to $a - y$ — this is why the sigmoid is trained with cross-entropy.', '$\\bar a \\cdot a(1 - a)$ ko‘paytma $a - y$ ga qisqaradi — sigmoida shuning uchun kross-entropiya bilan o‘qitiladi.'),
    },

    /* ------------------------------- обучение нейрона ------------------------------- */
    {
      key: 'neuron-linear', kind: 'neuron', level: 1, neuron: { w: 1, b: 0, x: 2, y: 3, act: 'id', loss: 'mse', eta: 0.1, steps: 1 },
      title: t3('Линейный нейрон: один шаг', 'A linear neuron: one step', 'Chiziqli neyron: bir qadam'),
      idea: t3('Без активации $\\delta = a - y$, а градиент по весу — $\\delta x$: вход усиливает поправку веса.', 'Without an activation $\\delta = a - y$, and the weight gradient is $\\delta x$: the input amplifies the weight correction.', 'Aktivatsiyasiz $\\delta = a - y$, og‘irlik bo‘yicha gradiyent esa $\\delta x$: kirish og‘irlik tuzatishini kuchaytiradi.'),
    },
    {
      key: 'neuron-relu', kind: 'neuron', level: 1, neuron: { w: 1, b: 1, x: 1, y: 4, act: 'relu', loss: 'mse', eta: 0.25, steps: 2 },
      title: t3('Нейрон с ReLU: два шага', 'A ReLU neuron: two steps', 'ReLU neyron: ikki qadam'),
      idea: t3('Пока $z > 0$, ReLU не мешает: $\\varphi\'(z) = 1$, и потери падают с каждым шагом.', 'While $z > 0$, ReLU does not interfere: $\\varphi\'(z) = 1$, and the loss falls with every step.', '$z > 0$ ekan, ReLU xalaqit bermaydi: $\\varphi\'(z) = 1$, yo‘qotish har qadamda kamayadi.'),
    },
    {
      key: 'neuron-sigmoid', kind: 'neuron', level: 2, neuron: { w: 2, b: -2, x: 1, y: 1, act: 'sig', loss: 'mse', eta: 1, steps: 1 },
      title: t3('Сигмоида и квадратичные потери', 'A sigmoid and the squared loss', 'Sigmoida va kvadratik yo‘qotish'),
      idea: t3('С квадратичными потерями в $\\delta$ остаётся множитель $\\sigma\'(z) \\le 0{,}25$ — градиент сигмоиды слабый.', 'With the squared loss $\\delta$ keeps the factor $\\sigma\'(z) \\le 0.25$ — the sigmoid’s gradient is weak.', 'Kvadratik yo‘qotishda $\\delta$ da $\\sigma\'(z) \\le 0{,}25$ ko‘paytuvchi qoladi — sigmoida gradiyenti zaif.'),
    },
    {
      key: 'neuron-bce', kind: 'neuron', level: 2, neuron: { w: 0, b: 0, x: 2, y: 1, act: 'sig', loss: 'bce', eta: 0.5, steps: 2 },
      title: t3('Логистический нейрон: два шага', 'A logistic neuron: two steps', 'Logistik neyron: ikki qadam'),
      idea: t3('С перекрёстной энтропией $\\delta = a - y$ — множитель $\\sigma\'(z)$ сократился.', 'With cross-entropy $\\delta = a - y$ — the factor $\\sigma\'(z)$ cancels.', 'Kross-entropiya bilan $\\delta = a - y$ — $\\sigma\'(z)$ ko‘paytuvchi qisqarib ketdi.'),
    },
    {
      key: 'neuron-tanh', kind: 'neuron', level: 3, neuron: { w: 0.5, b: 0, x: 2, y: 1, act: 'tanh', loss: 'mse', eta: 0.5, steps: 2 },
      title: t3('Нейрон с tanh: два шага', 'A tanh neuron: two steps', 'tanh neyron: ikki qadam'),
      idea: t3('$\\tanh\'(z) = 1 - a^2$: чем ближе выход к $\\pm 1$, тем меньше поправка.', '$\\tanh\'(z) = 1 - a^2$: the closer the output to $\\pm 1$, the smaller the correction.', '$\\tanh\'(z) = 1 - a^2$: chiqish $\\pm 1$ ga qancha yaqin bo‘lsa, tuzatish shuncha kichik.'),
    },

    /* ------------------------------- линейный слой ------------------------------- */
    {
      key: 'layer-2x2', kind: 'layer', level: 1, layer: { W: [[1, 2], [-1, 3]], b: [0, 1], x: [2, -1], up: [1, -2], act: 'id' },
      title: t3('Слой 2×2 без активации', 'A 2×2 layer without activation', 'Aktivatsiyasiz 2×2 qatlam'),
      idea: t3('$\\bar W = \\bar z\\,x^{\\mathsf T}$ — внешнее произведение: форма та же, что у $W$; $\\bar x = W^{\\mathsf T}\\bar z$.', '$\\bar W = \\bar z\\,x^{\\mathsf T}$ is an outer product: the same shape as $W$; $\\bar x = W^{\\mathsf T}\\bar z$.', '$\\bar W = \\bar z\\,x^{\\mathsf T}$ — tashqi ko‘paytma: shakli $W$ niki bilan bir xil; $\\bar x = W^{\\mathsf T}\\bar z$.'),
    },
    {
      key: 'layer-1x3', kind: 'layer', level: 1, layer: { W: [[2, -1, 1]], b: [1], x: [1, 2, 3], up: [3], act: 'id' },
      title: t3('Один нейрон, три входа', 'One neuron, three inputs', 'Bitta neyron, uchta kirish'),
      idea: t3('Строка $\\bar W$ — это $\\bar z$, умноженное на вход: большой вход — большая поправка веса.', 'The row $\\bar W$ is $\\bar z$ times the input: a large input means a large weight correction.', '$\\bar W$ satri — kirishga ko‘paytirilgan $\\bar z$: katta kirish — katta og‘irlik tuzatishi.'),
    },
    {
      key: 'layer-relu', kind: 'layer', level: 2, layer: { W: [[1, 0, -1], [2, 1, 0]], b: [-1, -1], x: [2, 1, 3], up: [1, 2], act: 'relu' },
      title: t3('Слой с ReLU: выключенный нейрон', 'A ReLU layer: a switched-off neuron', 'ReLU qatlam: o‘chgan neyron'),
      idea: t3('У первого нейрона $z_1 < 0$: ReLU обнуляет его $\\bar z_1$, и вся строка $\\bar W$ — нули.', 'The first neuron has $z_1 < 0$: ReLU zeroes its $\\bar z_1$, and the whole row of $\\bar W$ is zero.', 'Birinchi neyronda $z_1 < 0$: ReLU uning $\\bar z_1$ ini nolga aylantiradi va $\\bar W$ ning butun satri — nollar.'),
    },
    {
      key: 'layer-sigmoid', kind: 'layer', level: 3, layer: { W: [[1, -1], [0, 2]], b: [0, -1], x: [1, 1], up: [1, -1], act: 'sig' },
      title: t3('Слой с сигмоидой', 'A sigmoid layer', 'Sigmoidali qatlam'),
      idea: t3('$\\bar z = \\bar a \\odot a \\odot (1 - a)$ — поэлементно, затем те же формулы, что у слоя без активации.', '$\\bar z = \\bar a \\odot a \\odot (1 - a)$ element-wise, then the same formulas as for a layer without activation.', '$\\bar z = \\bar a \\odot a \\odot (1 - a)$ — elementma-element, keyin aktivatsiyasiz qatlamdagi formulalar.'),
    },

    /* ------------------------------- сеть из двух слоёв ------------------------------- */
    {
      key: 'mlp-relu', kind: 'mlp', level: 2, mlp: { x: [1, 2], W1: [[1, -1], [2, 1]], b1: [0, -1], W2: [[1, 2]], b2: [0], y: [3], act: 'relu', out: 'linear', eta: 0.1, steps: 0 },
      title: t3('Сеть 2–2–1 с ReLU', 'A 2–2–1 network with ReLU', 'ReLU bilan 2–2–1 tarmoq'),
      idea: t3('Ошибка $\\delta^2$ уходит в скрытый слой через $(W^2)^{\\mathsf T}$; у нейрона с $z^1 < 0$ она гаснет.', 'The error $\\delta^2$ goes back to the hidden layer through $(W^2)^{\\mathsf T}$; at the neuron with $z^1 < 0$ it dies.', '$\\delta^2$ xato $(W^2)^{\\mathsf T}$ orqali yashirin qatlamga qaytadi; $z^1 < 0$ bo‘lgan neyronda u so‘nadi.'),
    },
    {
      key: 'mlp-sigmoid', kind: 'mlp', level: 2, mlp: { x: [1, -1], W1: [[1, 0], [0, 1]], b1: [0, 0], W2: [[2, -2]], b2: [0], y: [1], act: 'sig', out: 'linear', eta: 0.5, steps: 0 },
      title: t3('Сеть 2–2–1 с сигмоидой', 'A 2–2–1 network with a sigmoid', 'Sigmoidali 2–2–1 tarmoq'),
      idea: t3('Скрытые нейроны симметричны: $\\sigma(1)$ и $\\sigma(-1)$ дают одинаковые $\\sigma\'$, но разные знаки $\\delta^1$.', 'The hidden neurons are symmetric: $\\sigma(1)$ and $\\sigma(-1)$ give equal $\\sigma\'$ but different signs of $\\delta^1$.', 'Yashirin neyronlar simmetrik: $\\sigma(1)$ va $\\sigma(-1)$ bir xil $\\sigma\'$ beradi, lekin $\\delta^1$ ishoralari har xil.'),
    },
    {
      key: 'mlp-softmax', kind: 'mlp', level: 3, mlp: { x: [2, 1], W1: [[1, 0], [-1, 1]], b1: [0, 2], W2: [[1, -1], [0, 1]], b2: [0, 0], y: [0, 1], act: 'relu', out: 'softmax', eta: 0.1, steps: 1 },
      title: t3('Классификатор 2–2–2 с softmax и шагом', 'A 2–2–2 classifier with softmax and a step', 'Softmax va qadamli 2–2–2 klassifikator'),
      idea: t3('С softmax и перекрёстной энтропией $\\delta^2 = p - y$; после шага спуска потери должны уменьшиться.', 'With softmax and cross-entropy $\\delta^2 = p - y$; after a descent step the loss must decrease.', 'Softmax va kross-entropiya bilan $\\delta^2 = p - y$; tushish qadamidan keyin yo‘qotish kamayishi kerak.'),
    },
    {
      key: 'mlp-tanh2', kind: 'mlp', level: 3, mlp: { x: [1, 0.5], W1: [[0.5, -1], [1, 1]], b1: [0, -1], W2: [[1, 0], [-1, 1]], b2: [0, 0.5], y: [1, 0], act: 'tanh', out: 'linear', eta: 0.1, steps: 1 },
      title: t3('Сеть 2–2–2 с tanh и шагом', 'A 2–2–2 network with tanh and a step', 'tanh va qadamli 2–2–2 tarmoq'),
      idea: t3('Каждый скрытый нейрон собирает ошибки обоих выходов: $(W^2)^{\\mathsf T}\\delta^2$ — сумма по столбцу.', 'Each hidden neuron collects the errors of both outputs: $(W^2)^{\\mathsf T}\\delta^2$ is a sum over a column.', 'Har bir yashirin neyron ikkala chiqish xatolarini yig‘adi: $(W^2)^{\\mathsf T}\\delta^2$ — ustun bo‘yicha yig‘indi.'),
    },

    /* ------------------------------- проверка градиента ------------------------------- */
    {
      key: 'check-clean', kind: 'gradcheck', level: 2,
      graph: { inputs: [['x', 1], ['y', 2]], nodes: [['a', 'mul', ['x', 'y']], ['f', 'add', ['a', 'x']]] },
      check: { param: 'y', h: 0.01, bug: 'none' },
      title: t3('Проверка: градиент верен', 'A check: the gradient is right', 'Tekshirish: gradiyent to‘g‘ri'),
      idea: t3('Функция линейна по $y$, поэтому центральная разность совпадает с градиентом почти до последнего знака.', 'The function is linear in $y$, so the central difference matches the gradient almost to the last digit.', 'Funksiya $y$ bo‘yicha chiziqli, shuning uchun markaziy ayirma gradiyent bilan deyarli oxirgi raqamgacha mos.'),
    },
    {
      key: 'check-fork', kind: 'gradcheck', level: 2,
      graph: { inputs: [['x', 2], ['y', 3]], nodes: [['a', 'mul', ['x', 'y']], ['b', 'sq', ['x']], ['f', 'add', ['a', 'b']]] },
      check: { param: 'x', h: 0.01, bug: 'path' },
      title: t3('Проверка: потерянный вклад на развилке', 'A check: a lost contribution at a fork', 'Tekshirish: tarmoqlanishdagi yo‘qolgan hissa'),
      idea: t3('Коллега записал $\\bar x = \\ldots$ вместо $\\bar x \\mathrel{+}= \\ldots$ — второй путь перезаписал первый.', 'The colleague wrote $\\bar x = \\ldots$ instead of $\\bar x \\mathrel{+}= \\ldots$ — the second path overwrote the first.', 'Hamkasb $\\bar x \\mathrel{+}= \\ldots$ o‘rniga $\\bar x = \\ldots$ yozgan — ikkinchi yo‘l birinchisini ustidan yozib yuborgan.'),
    },
    {
      key: 'check-sigmoid', kind: 'gradcheck', level: 3,
      graph: { inputs: [['w', 1], ['x', 2], ['b', -1], ['y', 1]], nodes: [['m', 'mul', ['w', 'x']], ['z', 'add', ['m', 'b']], ['a', 'sig', ['z']], ['L', 'hsd', ['a', 'y']]] },
      check: { param: 'w', h: 0.01, bug: 'local' },
      title: t3('Проверка: забытая производная сигмоиды', 'A check: the forgotten sigmoid derivative', 'Tekshirish: unutilgan sigmoida hosilasi'),
      idea: t3('Без множителя $a(1 - a)$ градиент получается в несколько раз больше настоящего — разность это сразу выдаёт.', 'Without the factor $a(1 - a)$ the gradient comes out several times larger than the true one — the difference gives it away at once.', '$a(1 - a)$ ko‘paytuvchisiz gradiyent haqiqiysidan bir necha marta katta chiqadi — ayirma buni darhol fosh qiladi.'),
    },
    {
      key: 'check-tanh', kind: 'gradcheck', level: 3,
      graph: { inputs: [['w', 1], ['x', 0.5]], nodes: [['z', 'mul', ['w', 'x']], ['t', 'tanh', ['z']], ['f', 'mul', ['t', 'x']]] },
      check: { param: 'w', h: 0.01, bug: 'sign' },
      title: t3('Проверка: перепутан знак', 'A check: a flipped sign', 'Tekshirish: ishora adashgan'),
      idea: t3('При перепутанном знаке $r = 1$: градиент и разность равны по модулю и противоположны.', 'With a flipped sign $r = 1$: the gradient and the difference are equal in size and opposite.', 'Ishora adashganda $r = 1$: gradiyent va ayirma moduli teng, ishoralari qarama-qarshi.'),
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);

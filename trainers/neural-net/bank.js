/* =====================================================================================
 * Встроенный набор тренажёра «Нейронная сеть» (MC.nnBank): задачи, которые работают без ИИ-сервера.
 * Каждую задачу проверяет validate ядра (tests/js/nntrainer.test.js): устройство сети, нет излома ReLU,
 * числа конечны, потери после шага меньше, чем до него. Тексты — на трёх языках.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const t3 = (ru, en, uz) => ({ ru, en, uz });
  const dense = (sizes, acts, loss, x, y, W, b, eta, steps, labels) => Object.assign({ sizes, acts, loss, x, y, W, b, eta, steps }, labels ? { labels } : {});
  MC.nnBank = [
    // ------------------------------------------------------------------ уровень 1
    {
      key: 'nn-lin-221', kind: 'dense', level: 1,
      title: t3('Линейная сеть 2–2–1', 'A linear 2–2–1 network', 'Chiziqli 2–2–1 tarmoq'),
      story: t3('Самая простая полносвязная сеть: все активации линейные, поэтому видно, как числа текут по матрицам.', 'The simplest fully connected network: all activations are linear, so you can see how the numbers flow through the matrices.', 'Eng oddiy to‘liq bog‘langan tarmoq: barcha aktivatsiyalar chiziqli, shuning uchun sonlar matritsalar orqali qanday oqishi ko‘rinadi.'),
      idea: t3('Прямой проход — умножение матрицы на вектор; обратный — та же матрица, только транспонированная.', 'The forward pass is a matrix times a vector; the backward pass is the same matrix, transposed.', 'To‘g‘ri o‘tish — matritsaning vektorga ko‘paytmasi; teskari o‘tish — xuddi shu matritsa, faqat transponirlangan.'),
      dense: dense([2, 2, 1], ['id', 'id'], 'mse', [1, 2], [3], [[[1, -1], [0.5, 1]], [[2, 1]]], [[0, 1], [0.5]], 0.02, 1),
    },
    {
      key: 'nn-relu-121', kind: 'dense', level: 1,
      title: t3('Один вход, два нейрона ReLU', 'One input, two ReLU neurons', 'Bitta kirish, ikkita ReLU neyron'),
      story: t3('Скрытый слой из двух ReLU: один нейрон пропускает сигнал, другой гасит.', 'A hidden layer of two ReLUs: one neuron passes the signal, the other one kills it.', 'Ikki ReLU li yashirin qatlam: bir neyron signalni o‘tkazadi, ikkinchisi so‘ndiradi.'),
      idea: t3('Погашенный ReLU-нейрон не получает градиента: его веса на этом примере не меняются.', 'A ReLU neuron that is off gets no gradient: its weights do not change on this example.', 'So‘ngan ReLU neyron gradiyent olmaydi: bu misolda uning vaznlari o‘zgarmaydi.'),
      dense: dense([1, 2, 1], ['relu', 'id'], 'mse', [2], [1], [[[1], [-1]], [[1, 2]]], [[0.5, 1], [0]], 0.1, 1),
    },
    {
      key: 'nn-lin-211-rate', kind: 'dense', level: 1,
      title: t3('Прогноз курса по двум дням', 'Forecasting a rate from two days', 'Ikki kunlik kurs bo‘yicha bashorat'),
      story: t3('Сеть 2–2–1 получает курс валюты за два дня (сум) и предсказывает курс на следующий день. Числа не нормированы — посмотрите, какими огромными становятся градиенты.', 'A 2–2–1 network gets a currency rate for two days and predicts the rate for the next day. The numbers are not normalized — see how huge the gradients become.', '2–2–1 tarmoq ikki kunlik valyuta kursini (so‘m) oladi va keyingi kun kursini bashorat qiladi. Sonlar normallashtirilmagan — gradiyentlar qanchalik ulkan bo‘lishini ko‘ring.'),
      idea: t3('Без нормирования входов градиенты огромны, поэтому шаг $\\eta$ приходится брать крошечным.', 'Without normalizing the inputs the gradients are huge, so the step $\\eta$ has to be tiny.', 'Kirishlar normallashtirilmasa, gradiyentlar ulkan, shuning uchun $\\eta$ qadamni juda kichik olish kerak.'),
      dense: dense([2, 2, 1], ['id', 'id'], 'mse', [12084.47, 12101.96], [12121.4], [[[0.5, -0.3], [0.8, 0.2]], [[0.7, -0.5]]], [[0.1, -0.2], [0.05]], 2e-9, 1,
        { x: ['08.12', '09.12'], y: ['10.12'] }),
    },
    {
      key: 'nn-relu-221', kind: 'dense', level: 1,
      title: t3('Сеть 2–2–1 с ReLU', 'A 2–2–1 network with ReLU', 'ReLU li 2–2–1 tarmoq'),
      story: t3('Два входа, скрытый слой ReLU и линейный выход: так устроена регрессия нейросетью.', 'Two inputs, a ReLU hidden layer and a linear output: this is how a neural network does regression.', 'Ikki kirish, ReLU yashirin qatlam va chiziqli chiqish: neyron tarmoq regressiyasi shunday tuzilgan.'),
      idea: t3('$\\delta^{[1]} = (W^{[2]})^{\\mathsf T}\\delta^{[2]} \\odot [z^{[1]} > 0]$: ReLU пропускает ошибку только через включённые нейроны.', '$\\delta^{[1]} = (W^{[2]})^{\\mathsf T}\\delta^{[2]} \\odot [z^{[1]} > 0]$: ReLU passes the error only through the active neurons.', '$\\delta^{[1]} = (W^{[2]})^{\\mathsf T}\\delta^{[2]} \\odot [z^{[1]} > 0]$: ReLU xatoni faqat yoqilgan neyronlar orqali o‘tkazadi.'),
      dense: dense([2, 2, 1], ['relu', 'id'], 'mse', [1, -1], [2], [[[1, 2], [2, -1]], [[1, 0.5]]], [[0.5, 0], [0]], 0.1, 1),
    },
    {
      key: 'nn-lin-212-back', kind: 'dense', level: 1,
      title: t3('Только прямой и обратный проход', 'Only the forward and backward pass', 'Faqat to‘g‘ri va teskari o‘tish'),
      story: t3('Задача без шага обучения: найдите все градиенты одного примера.', 'A problem without a training step: find all the gradients of one example.', 'O‘qitish qadamisiz masala: bitta misolning barcha gradiyentlarini toping.'),
      idea: t3('Градиент матрицы $\\frac{\\partial L}{\\partial W} = \\boldsymbol\\delta\\,\\mathbf a^{\\mathsf T}$ — внешнее произведение, его форма совпадает с $W$.', 'The matrix gradient $\\frac{\\partial L}{\\partial W} = \\boldsymbol\\delta\\,\\mathbf a^{\\mathsf T}$ is an outer product; its shape matches $W$.', 'Matritsa gradiyenti $\\frac{\\partial L}{\\partial W} = \\boldsymbol\\delta\\,\\mathbf a^{\\mathsf T}$ — tashqi ko‘paytma, shakli $W$ bilan bir xil.'),
      dense: dense([2, 1, 2], ['relu', 'id'], 'mse', [2, 1], [1, 0], [[[1, -1]], [[2], [-1]]], [[0.5], [0, 1]], 0.1, 0),
    },
    // ------------------------------------------------------------------ уровень 2
    {
      key: 'nn-sig-221', kind: 'dense', level: 2,
      title: t3('Сигмоида в скрытом слое', 'A sigmoid in the hidden layer', 'Yashirin qatlamda sigmoida'),
      story: t3('Скрытые нейроны с сигмоидой и линейный выход.', 'Hidden neurons with a sigmoid and a linear output.', 'Sigmoidali yashirin neyronlar va chiziqli chiqish.'),
      idea: t3('$\\sigma\'(z) = a(1 - a)$ берётся из уже посчитанного выхода нейрона: обратный проход не пересчитывает экспоненты.', '$\\sigma\'(z) = a(1 - a)$ is taken from the neuron output already computed: the backward pass does not recompute exponentials.', '$\\sigma\'(z) = a(1 - a)$ allaqachon hisoblangan neyron chiqishidan olinadi: teskari o‘tish eksponentalarni qayta hisoblamaydi.'),
      dense: dense([2, 2, 1], ['sig', 'id'], 'mse', [1, 0], [1], [[[0, 1], [1, -1]], [[1, 1]]], [[0, 0], [0]], 0.5, 1),
    },
    {
      key: 'nn-sig-221-walk', kind: 'dense', level: 2,
      title: t3('Сеть из разбора в 20 шагов', 'The network from the 20-step walkthrough', '20 qadamli tahlildagi tarmoq'),
      story: t3('Та же сеть 2–2–1, что в «Разборе вручную» ниже на странице: сигмоида в обоих слоях, квадратичная ошибка, $\\eta = 0{,}5$. Решите шаг обучения сами — каждое число проверит тренажёр.', 'The same 2–2–1 network as in the “Worked by hand” walkthrough below on the page: a sigmoid in both layers, the squared loss, $\\eta = 0.5$. Do the training step yourself — the trainer checks every number.', 'Sahifadagi «Qo‘lda tahlil»dagi xuddi shu 2–2–1 tarmoq: ikkala qatlamda sigmoida, kvadratik xato, $\\eta = 0{,}5$. O‘qitish qadamini o‘zingiz bajaring — har bir sonni mashq tekshiradi.'),
      idea: t3('$\\delta$ выходного нейрона — произведение двух звеньев: $(\\hat y - y)\\cdot\\hat y(1 - \\hat y)$; у скрытого — ещё вес ребра и $a(1 - a)$.', '$\\delta$ of the output neuron is the product of two links: $(\\hat y - y)\\cdot\\hat y(1 - \\hat y)$; a hidden one adds the edge weight and $a(1 - a)$.', 'Chiqish neyronining $\\delta$ si — ikki bo‘g‘in ko‘paytmasi: $(\\hat y - y)\\cdot\\hat y(1 - \\hat y)$; yashirinida — yana qirra vazni va $a(1 - a)$.'),
      dense: dense([2, 2, 1], ['sig', 'sig'], 'mse', [1, 0.5], [1], [[[0.5, -0.2], [0.3, 0.8]], [[0.7, -0.4]]], [[0.1, -0.1], [0.2]], 0.5, 1),
    },
    {
      key: 'nn-sig-221-notebook', kind: 'dense', level: 2,
      title: t3('Сеть из разбора в 10 шагов', 'The network from the 10-step walkthrough', '10 qadamli tahlildagi tarmoq'),
      story: t3('Сеть 2–2–1 из «Разбора вручную» в 10 шагов ниже на странице: сигмоида в обоих слоях, квадратичная ошибка, $\\eta = 0{,}5$, вход $x = (1;\\ 2)$. Решите шаг обучения сами — каждое число проверит тренажёр.', 'The 2–2–1 network from the 10-step “Worked by hand” walkthrough below on the page: a sigmoid in both layers, the squared loss, $\\eta = 0.5$, the input $x = (1, 2)$. Do the training step yourself — the trainer checks every number.', 'Sahifadagi 10 qadamli «Qo‘lda tahlil»dagi 2–2–1 tarmoq: ikkala qatlamda sigmoida, kvadratik xato, $\\eta = 0{,}5$, kirish $x = (1;\\ 2)$. O‘qitish qadamini o‘zingiz bajaring — har bir sonni mashq tekshiradi.'),
      idea: t3('Градиент по весу — это $\\delta$ нейрона, умноженная на то, что приходит по этому весу: у выходного нейрона это выход скрытого слоя, у скрытого — вход сети.', 'The gradient with respect to a weight is the neuron’s $\\delta$ times whatever arrives along that weight: for the output neuron it is an output of the hidden layer, for a hidden neuron it is an input of the network.', 'Vazn bo‘yicha gradiyent — neyronning $\\delta$ sining shu vazn bo‘ylab keladigan narsaga ko‘paytmasi: chiqish neyronida bu yashirin qatlam chiqishi, yashirin neyronda — tarmoq kirishi.'),
      dense: dense([2, 2, 1], ['sig', 'sig'], 'mse', [1, 2], [1], [[[0.1, 0.2], [-0.1, 0.3]], [[0.4, -0.5]]], [[0.1, -0.2], [0.2]], 0.5, 1),
    },
    {
      key: 'nn-tanh-121', kind: 'dense', level: 2,
      title: t3('tanh и квадратичные потери', 'tanh and squared loss', 'tanh va kvadratik yo‘qotish'),
      story: t3('Один вход, два нейрона tanh, линейный выход.', 'One input, two tanh neurons, a linear output.', 'Bitta kirish, ikkita tanh neyron, chiziqli chiqish.'),
      idea: t3('$\\tanh\'(z) = 1 - a^2$: чем ближе выход к $\\pm1$, тем слабее проходит градиент.', '$\\tanh\'(z) = 1 - a^2$: the closer the output is to $\\pm1$, the weaker the gradient passes.', '$\\tanh\'(z) = 1 - a^2$: chiqish $\\pm1$ ga qanchalik yaqin bo‘lsa, gradiyent shuncha zaif o‘tadi.'),
      dense: dense([1, 2, 1], ['tanh', 'id'], 'mse', [0.5], [1], [[[1], [-2]], [[1, 0.5]]], [[0, 1], [0]], 0.3, 1),
    },
    {
      key: 'nn-bce-221', kind: 'dense', level: 2,
      title: t3('Классификатор: сигмоида и перекрёстная энтропия', 'A classifier: sigmoid and cross-entropy', 'Klassifikator: sigmoida va kross-entropiya'),
      story: t3('Сеть решает, относится ли точка к классу 1. Выход — вероятность.', 'The network decides whether a point belongs to class 1. The output is a probability.', 'Tarmoq nuqta 1-sinfga tegishlimi, hal qiladi. Chiqish — ehtimollik.'),
      idea: t3('Сигмоида с перекрёстной энтропией дают $\\delta^{[L]} = \\hat y - y$: производная сигмоиды сокращается.', 'A sigmoid with cross-entropy gives $\\delta^{[L]} = \\hat y - y$: the sigmoid’s derivative cancels.', 'Kross-entropiyali sigmoida $\\delta^{[L]} = \\hat y - y$ beradi: sigmoida hosilasi qisqaradi.'),
      dense: dense([2, 2, 1], ['relu', 'sig'], 'bce', [1, 2], [1], [[[1, -1], [0.5, 0.5]], [[1, -2]]], [[0.5, 0], [0]], 0.5, 1),
    },
    {
      key: 'nn-sig-231', kind: 'dense', level: 2,
      title: t3('Три скрытых нейрона', 'Three hidden neurons', 'Uchta yashirin neyron'),
      story: t3('Сеть 2–3–1: матрица первого слоя $3\\times2$, второго — $1\\times3$.', 'A 2–3–1 network: the first layer matrix is $3\\times2$, the second one $1\\times3$.', '2–3–1 tarmoq: birinchi qatlam matritsasi $3\\times2$, ikkinchisi — $1\\times3$.'),
      idea: t3('Форма каждой матрицы — (нейронов в слое) × (входов слоя); градиент имеет ту же форму.', 'The shape of every matrix is (neurons in the layer) × (layer inputs); the gradient has the same shape.', 'Har bir matritsa shakli — (qatlamdagi neyronlar) × (qatlam kirishlari); gradiyent ham shu shaklda.'),
      dense: dense([2, 3, 1], ['sig', 'id'], 'mse', [1, -1], [0.5], [[[1, 0], [0, 1], [1, 1]], [[1, -1, 0.5]]], [[0, 0, 0], [0]], 0.5, 1),
    },
    {
      key: 'nn-tanh-321', kind: 'dense', level: 2,
      title: t3('Три входа, сигмоида на выходе', 'Three inputs, a sigmoid output', 'Uchta kirish, chiqishda sigmoida'),
      story: t3('Сеть 3–2–1 с tanh внутри и бинарным выходом.', 'A 3–2–1 network with tanh inside and a binary output.', 'Ichida tanh va binar chiqishli 3–2–1 tarmoq.'),
      idea: t3('Ошибка скрытого нейрона — сумма по всем путям наверх, умноженная на производную его активации.', 'The error of a hidden neuron is the sum over all paths upward, times the derivative of its activation.', 'Yashirin neyron xatosi — yuqoriga barcha yo‘llar bo‘yicha yig‘indi, uning aktivatsiyasi hosilasiga ko‘paytirilgan.'),
      dense: dense([3, 2, 1], ['tanh', 'sig'], 'bce', [1, 0, -1], [0], [[[0.5, 1, -0.5], [-1, 0.5, 0.5]], [[1, -1]]], [[0, 0], [0.5]], 1, 1),
    },
    {
      key: 'nn-lin-222', kind: 'dense', level: 2,
      title: t3('Два выхода сразу', 'Two outputs at once', 'Bir vaqtda ikki chiqish'),
      story: t3('Сеть 2–2–2 предсказывает два числа; потери — сумма по обоим выходам.', 'A 2–2–2 network predicts two numbers; the loss is a sum over both outputs.', '2–2–2 tarmoq ikki sonni bashorat qiladi; yo‘qotish — ikkala chiqish bo‘yicha yig‘indi.'),
      idea: t3('Скрытый нейрон влияет на оба выхода — в $\\delta^{[1]}$ складываются два вклада.', 'A hidden neuron affects both outputs — two contributions add up in $\\delta^{[1]}$.', 'Yashirin neyron ikkala chiqishga ta’sir qiladi — $\\delta^{[1]}$ da ikki hissa qo‘shiladi.'),
      dense: dense([2, 2, 2], ['sig', 'id'], 'mse', [1, 1], [1, 0], [[[1, -1], [-1, 2]], [[1, 1], [0.5, -1]]], [[0, -1], [0, 0]], 0.5, 1),
    },
    // ------------------------------------------------------------------ уровень 3
    {
      key: 'nn-soft-232', kind: 'dense', level: 3,
      title: t3('Softmax и перекрёстная энтропия', 'Softmax and cross-entropy', 'Softmax va kross-entropiya'),
      story: t3('Классификация на два класса: выход softmax даёт вероятности, правильный класс — второй.', 'Two-class classification: the softmax output gives probabilities, the correct class is the second one.', 'Ikki sinfli tasniflash: softmax chiqishi ehtimolliklarni beradi, to‘g‘ri sinf — ikkinchisi.'),
      idea: t3('Для softmax с перекрёстной энтропией $\\boldsymbol\\delta^{[L]} = \\hat{\\mathbf y} - \\mathbf y$ — вероятность правильного класса тянется вверх, остальных — вниз.', 'For softmax with cross-entropy $\\boldsymbol\\delta^{[L]} = \\hat{\\mathbf y} - \\mathbf y$ — the probability of the correct class is pulled up, the others down.', 'Kross-entropiyali softmax uchun $\\boldsymbol\\delta^{[L]} = \\hat{\\mathbf y} - \\mathbf y$ — to‘g‘ri sinf ehtimolligi yuqoriga, qolganlari pastga tortiladi.'),
      dense: dense([2, 3, 2], ['relu', 'softmax'], 'ce', [1, -1], [0, 1], [[[1, -1], [0.5, 0.5], [-1, -1]], [[1, -1, 0.5], [-1, 1, 0.5]]], [[0, 0.5, 0.5], [0, 0]], 0.5, 1),
    },
    {
      key: 'nn-deep-2221', kind: 'dense', level: 3,
      title: t3('Два скрытых слоя', 'Two hidden layers', 'Ikkita yashirin qatlam'),
      story: t3('Сеть 2–2–2–1: ошибка проходит назад через два слоя.', 'A 2–2–2–1 network: the error goes back through two layers.', '2–2–2–1 tarmoq: xato ikki qatlam orqali orqaga o‘tadi.'),
      idea: t3('Каждый слой назад — одно и то же правило: $\\boldsymbol\\delta^{[l]} = (W^{[l+1]})^{\\mathsf T}\\boldsymbol\\delta^{[l+1]} \\odot \\varphi\'(\\mathbf z^{[l]})$.', 'Every layer backwards is the same rule: $\\boldsymbol\\delta^{[l]} = (W^{[l+1]})^{\\mathsf T}\\boldsymbol\\delta^{[l+1]} \\odot \\varphi\'(\\mathbf z^{[l]})$.', 'Orqaga har bir qatlam — bir xil qoida: $\\boldsymbol\\delta^{[l]} = (W^{[l+1]})^{\\mathsf T}\\boldsymbol\\delta^{[l+1]} \\odot \\varphi\'(\\mathbf z^{[l]})$.'),
      dense: dense([2, 2, 2, 1], ['tanh', 'relu', 'id'], 'mse', [1, 0.5], [1], [[[0.5, -1], [1, 1]], [[1, -0.5], [0.5, 1]], [[1, -1]]], [[0, 0], [0.5, 0], [0]], 0.2, 1),
    },
    {
      key: 'nn-sig-121-2steps', kind: 'dense', level: 3,
      title: t3('Два шага обучения подряд', 'Two training steps in a row', 'Ketma-ket ikki o‘qitish qadami'),
      story: t3('Сделайте два полных шага и посмотрите, как падают потери.', 'Make two full steps and watch the loss go down.', 'Ikki to‘liq qadam qiling va yo‘qotish qanday tushishini kuzating.'),
      idea: t3('Второй шаг начинается с новых весов: прямой проход проверки первого шага и есть начало второго.', 'The second step starts from the new weights: the check forward pass of the first step is the start of the second one.', 'Ikkinchi qadam yangi vaznlardan boshlanadi: birinchi qadam tekshiruvi to‘g‘ri o‘tishi — ikkinchisining boshi.'),
      dense: dense([1, 2, 1], ['sig', 'id'], 'mse', [1], [2], [[[1], [-1]], [[1, 1]]], [[0, 0], [0]], 0.5, 2),
    },
    {
      key: 'nn-soft-223', kind: 'dense', level: 3,
      title: t3('Три класса', 'Three classes', 'Uchta sinf'),
      story: t3('Сеть 2–2–3 с softmax: правильный класс — первый.', 'A 2–2–3 network with softmax: the correct class is the first one.', 'Softmax li 2–2–3 tarmoq: to‘g‘ri sinf — birinchisi.'),
      idea: t3('Softmax связывает выходы: увеличить вероятность одного класса — значит уменьшить остальные.', 'Softmax ties the outputs together: raising the probability of one class means lowering the others.', 'Softmax chiqishlarni bog‘laydi: bitta sinf ehtimolligini oshirish — qolganlarini kamaytirish demak.'),
      dense: dense([2, 2, 3], ['tanh', 'softmax'], 'ce', [1, 1], [1, 0, 0], [[[1, -0.5], [0.5, 1]], [[1, -1], [0.5, 0.5], [-1, 1]]], [[0, 0], [0, 0, 0]], 1, 1),
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);

/* =====================================================================================
 * Тренажёр «Нейронная сеть» — «Математическая база» (MC.nnBase): справочник понятий, на которых стоит каждая формула
 * разбора и листа расшифровки, и раскрытие строки «ещё подробнее» без предела глубины.
 *
 * Данные (чистые, работают в Node):
 *   CONCEPTS[id] = {lesson, rel: [id…], f: TeX ключевой формулы, ru|en|uz: [название, кратко, идея, определение, почему так, пример]};
 *   уровни понятия раскрываются по одному: идея → определение → почему так (вывод) → пример; rel — связанные понятия.
 *   detect(tex) — какие понятия использует формула (по записи TeX); symbols(tex, lang) — обозначения формулы и их смысл.
 * Интерфейс (браузер):
 *   attach(el, line, ctx) — кнопка «Подробнее» у строки: под строкой — поэлементные выкладки line.more (у каждой — своя
 *   «Подробнее», и так дальше), обозначения и понятия; щелчок по понятию открывает его карточку, в ней — «Ещё подробнее»
 *   по уровням и связанные понятия (тоже карточками, вложенно). ctx = {lang, ask(text)}.
 *   card(id, ctx) — карточка понятия; openIndex(lang, id?, ctx) — окно «Математическая база» со всеми понятиями.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const R = String.raw;

  const LEVELS = {
    ru: ['Идея', 'Определение', 'Почему так', 'Пример'],
    en: ['Idea', 'Definition', 'Why it is so', 'Example'],
    uz: ['G‘oya', 'Ta’rif', 'Nega shunday', 'Misol'],
  };

  /* --------------------------------- понятия --------------------------------- */
  const CONCEPTS = {
    vector: {
      lesson: '3.1', rel: ['matrix', 'dot', 'norm'], f: R`\mathbf x = \begin{bmatrix} x_1 \\ x_2 \\ \vdots \\ x_n \end{bmatrix} \in \mathbb R^n`,
      ru: ['Вектор', 'Упорядоченный список чисел — столбец.',
        R`Вектор — это несколько чисел, собранных в столбец, чтобы действовать с ними сразу. Входы сети $\mathbf x$, выходы слоя $\mathbf a^{[l]}$, ошибки $\boldsymbol\delta^{[l]}$ — векторы: по числу на нейрон.`,
        R`Вектор размерности $n$ — упорядоченный набор $(x_1, \dots, x_n)$ действительных чисел, $\mathbf x \in \mathbb R^n$. Число $x_j$ — его $j$-я компонента. Полужирная буква ($\mathbf x$, $\mathbf z$) — вектор, обычная с индексом ($x_j$, $z_i$) — его компонента.`,
        R`Порядок важен: $x_1$ — всегда первый признак, и вес $w_{i1}$ всегда умножается именно на него. Поэтому вектор записывают столбцом и нумеруют компоненты: так одна формула $\mathbf z = W\mathbf x + \mathbf b$ заменяет $n$ одинаковых формул.`,
        R`Курс за два дня — вектор из двух компонент: $\mathbf x = \begin{bmatrix} 12084{,}47 \\ 12101{,}96 \end{bmatrix}$, $x_1 = 12084{,}47$, $x_2 = 12101{,}96$, $\mathbf x \in \mathbb R^2$.`],
      en: ['Vector', 'An ordered list of numbers — a column.',
        R`A vector is several numbers collected into a column so that we can act on all of them at once. The inputs $\mathbf x$, a layer's outputs $\mathbf a^{[l]}$ and the errors $\boldsymbol\delta^{[l]}$ are vectors: one number per neuron.`,
        R`A vector of dimension $n$ is an ordered tuple $(x_1, \dots, x_n)$ of real numbers, $\mathbf x \in \mathbb R^n$. The number $x_j$ is its $j$-th component. A bold letter ($\mathbf x$, $\mathbf z$) is a vector, a plain letter with an index ($x_j$, $z_i$) is a component.`,
        R`The order matters: $x_1$ is always the first feature, and the weight $w_{i1}$ always multiplies exactly it. That is why a vector is written as a numbered column: one formula $\mathbf z = W\mathbf x + \mathbf b$ then replaces $n$ identical formulas.`,
        R`The exchange rate on two days is a vector with two components: $\mathbf x = \begin{bmatrix} 12084.47 \\ 12101.96 \end{bmatrix}$, $x_1 = 12084.47$, $x_2 = 12101.96$, $\mathbf x \in \mathbb R^2$.`],
      uz: ['Vektor', 'Sonlarning tartiblangan ro‘yxati — ustun.',
        R`Vektor — bir nechta sonni bir vaqtda ular bilan amal bajarish uchun ustunga yig‘ish. Tarmoq kirishlari $\mathbf x$, qatlam chiqishlari $\mathbf a^{[l]}$, xatolar $\boldsymbol\delta^{[l]}$ — vektorlar: har bir neyronga bittadan son.`,
        R`$n$ o‘lchamli vektor — haqiqiy sonlarning tartiblangan to‘plami $(x_1, \dots, x_n)$, $\mathbf x \in \mathbb R^n$. $x_j$ soni — uning $j$-komponentasi. Qalin harf ($\mathbf x$, $\mathbf z$) — vektor, indeksli oddiy harf ($x_j$, $z_i$) — komponenta.`,
        R`Tartib muhim: $x_1$ — har doim birinchi belgi, $w_{i1}$ vazn har doim aynan unga ko‘paytiriladi. Shuning uchun vektor raqamlangan ustun ko‘rinishida yoziladi: bitta $\mathbf z = W\mathbf x + \mathbf b$ formulasi $n$ ta bir xil formulaning o‘rnini bosadi.`,
        R`Ikki kunlik kurs — ikki komponentali vektor: $\mathbf x = \begin{bmatrix} 12084{,}47 \\ 12101{,}96 \end{bmatrix}$, $x_1 = 12084{,}47$, $x_2 = 12101{,}96$, $\mathbf x \in \mathbb R^2$.`],
    },
    matrix: {
      lesson: '3.2', rel: ['vector', 'matvec', 'transpose'], f: R`W = \begin{bmatrix} w_{11} & w_{12} \\ w_{21} & w_{22} \end{bmatrix} \in \mathbb R^{n_l \times n_{l-1}}`,
      ru: ['Матрица', 'Таблица чисел: строки и столбцы.',
        R`Матрица весов $W^{[l]}$ хранит все связи слоя: строка $i$ — веса, с которыми нейрон $i$ смотрит на входы, столбец $j$ — то, как вход $j$ влияет на все нейроны слоя.`,
        R`Матрица размера $m \times n$ — прямоугольная таблица чисел $w_{ij}$ из $m$ строк и $n$ столбцов; первый индекс — номер строки, второй — столбца. У слоя $l$ размер $W^{[l]}$ — $n_l \times n_{l-1}$: строк столько, сколько нейронов в слое, столбцов — сколько чисел приходит снизу.`,
        R`Такая форма выбрана ради умножения на вектор: $W\mathbf a$ определено, только когда число столбцов $W$ равно длине $\mathbf a$. Индексы $w_{ij}$ читаются «к нейрону $i$ от входа $j$» — в формуле $z_i = \sum_j w_{ij} a_j$ они стоят в порядке «куда, откуда».`,
        R`$W^{[1]} = \begin{bmatrix} 0{,}5 & -0{,}3 \\ 0{,}8 & 0{,}2 \end{bmatrix}$: $w_{12} = -0{,}3$ — вес связи от входа 2 к нейрону 1. Размер $2 \times 2$: два нейрона, два входа; параметров вместе со сдвигами $2\cdot 2 + 2 = 6$.`],
      en: ['Matrix', 'A table of numbers: rows and columns.',
        R`The weight matrix $W^{[l]}$ stores all connections of a layer: row $i$ holds the weights neuron $i$ looks at the inputs with, column $j$ shows how input $j$ affects all neurons of the layer.`,
        R`An $m \times n$ matrix is a rectangular table of numbers $w_{ij}$ with $m$ rows and $n$ columns; the first index is the row, the second the column. For layer $l$ the size of $W^{[l]}$ is $n_l \times n_{l-1}$: as many rows as neurons in the layer, as many columns as numbers coming from below.`,
        R`This shape is chosen for multiplication by a vector: $W\mathbf a$ is defined only when the number of columns of $W$ equals the length of $\mathbf a$. The indices $w_{ij}$ read “to neuron $i$ from input $j$” — in $z_i = \sum_j w_{ij} a_j$ they stand in the order “where to, where from”.`,
        R`$W^{[1]} = \begin{bmatrix} 0.5 & -0.3 \\ 0.8 & 0.2 \end{bmatrix}$: $w_{12} = -0.3$ is the weight of the connection from input 2 to neuron 1. The size is $2 \times 2$: two neurons, two inputs; with the biases there are $2\cdot 2 + 2 = 6$ parameters.`],
      uz: ['Matritsa', 'Sonlar jadvali: satrlar va ustunlar.',
        R`$W^{[l]}$ vaznlar matritsasi qatlamning barcha bog‘lanishlarini saqlaydi: $i$-satr — $i$-neyron kirishlarga qaraydigan vaznlar, $j$-ustun — $j$-kirish qatlamning barcha neyronlariga qanday ta’sir qilishi.`,
        R`$m \times n$ o‘lchamli matritsa — $m$ ta satr va $n$ ta ustundan iborat $w_{ij}$ sonlarning to‘rtburchak jadvali; birinchi indeks — satr raqami, ikkinchisi — ustun. $l$-qatlamda $W^{[l]}$ o‘lchami $n_l \times n_{l-1}$: satrlar soni — qatlamdagi neyronlar soni, ustunlar soni — pastdan keladigan sonlar soni.`,
        R`Bu shakl vektorga ko‘paytirish uchun tanlangan: $W\mathbf a$ faqat $W$ ning ustunlari soni $\mathbf a$ uzunligiga teng bo‘lganda aniqlangan. $w_{ij}$ indekslari «$j$-kirishdan $i$-neyronga» deb o‘qiladi — $z_i = \sum_j w_{ij} a_j$ formulasida ular «qayerga, qayerdan» tartibida turadi.`,
        R`$W^{[1]} = \begin{bmatrix} 0{,}5 & -0{,}3 \\ 0{,}8 & 0{,}2 \end{bmatrix}$: $w_{12} = -0{,}3$ — 2-kirishdan 1-neyronga bog‘lanish vazni. O‘lcham $2 \times 2$: ikki neyron, ikki kirish; siljishlar bilan birga $2\cdot 2 + 2 = 6$ ta parametr.`],
    },
    sum: {
      lesson: '1.1', rel: ['dot', 'matvec'], f: R`\sum_{j=1}^{n} c_j = c_1 + c_2 + \dots + c_n`,
      ru: ['Знак суммы Σ', 'Короткая запись сложения многих слагаемых.',
        R`$\sum$ (сигма) говорит: «сложи все такие слагаемые». Нейрон складывает входы с весами, потери складывают ошибки выходов, а обратный проход складывает вклады всех путей.`,
        R`$\sum_{j=1}^{n} c_j$ — сумма $c_1 + c_2 + \dots + c_n$; $j$ — индекс суммирования, он пробегает значения от 1 до $n$, а после сложения исчезает (поэтому его можно назвать любой буквой).`,
        R`Запись нужна, когда число слагаемых зависит от размера слоя: формула $z_i = \sum_j w_{ij}a_j + b_i$ верна и для 2, и для 1000 входов. Сумма линейна: $\sum (\alpha c_j + d_j) = \alpha \sum c_j + \sum d_j$ — поэтому производная суммы равна сумме производных.`,
        R`$\sum_{j=1}^{2} w_{1j}x_j = w_{11}x_1 + w_{12}x_2 = 0{,}5\cdot 12084{,}47 + (-0{,}3)\cdot 12101{,}96 = 6042{,}235 - 3630{,}588 = 2411{,}647$.`],
      en: ['The summation sign Σ', 'A short way to write the addition of many terms.',
        R`$\sum$ (sigma) says: “add up all such terms”. A neuron adds the weighted inputs, the loss adds the errors of the outputs, and the backward pass adds the contributions of all paths.`,
        R`$\sum_{j=1}^{n} c_j$ is the sum $c_1 + c_2 + \dots + c_n$; $j$ is the summation index, it runs from 1 to $n$ and disappears after the addition (so it may be called by any letter).`,
        R`The notation is needed when the number of terms depends on the size of a layer: $z_i = \sum_j w_{ij}a_j + b_i$ holds for 2 inputs and for 1000. The sum is linear: $\sum (\alpha c_j + d_j) = \alpha \sum c_j + \sum d_j$ — that is why the derivative of a sum is the sum of the derivatives.`,
        R`$\sum_{j=1}^{2} w_{1j}x_j = w_{11}x_1 + w_{12}x_2 = 0.5\cdot 12084.47 + (-0.3)\cdot 12101.96 = 6042.235 - 3630.588 = 2411.647$.`],
      uz: ['Σ yig‘indi belgisi', 'Ko‘p qo‘shiluvchilarni qo‘shishning qisqa yozuvi.',
        R`$\sum$ (sigma) aytadi: «barcha shunday qo‘shiluvchilarni qo‘sh». Neyron kirishlarni vaznlar bilan qo‘shadi, yo‘qotish chiqishlar xatolarini qo‘shadi, teskari o‘tish esa barcha yo‘llar hissasini qo‘shadi.`,
        R`$\sum_{j=1}^{n} c_j$ — $c_1 + c_2 + \dots + c_n$ yig‘indi; $j$ — yig‘ish indeksi, u 1 dan $n$ gacha qiymatlarni oladi va qo‘shgandan keyin yo‘qoladi (shuning uchun uni istalgan harf bilan atash mumkin).`,
        R`Yozuv qo‘shiluvchilar soni qatlam o‘lchamiga bog‘liq bo‘lganda kerak: $z_i = \sum_j w_{ij}a_j + b_i$ formulasi 2 ta kirish uchun ham, 1000 ta uchun ham to‘g‘ri. Yig‘indi chiziqli: $\sum (\alpha c_j + d_j) = \alpha \sum c_j + \sum d_j$ — shuning uchun yig‘indining hosilasi hosilalar yig‘indisiga teng.`,
        R`$\sum_{j=1}^{2} w_{1j}x_j = w_{11}x_1 + w_{12}x_2 = 0{,}5\cdot 12084{,}47 + (-0{,}3)\cdot 12101{,}96 = 6042{,}235 - 3630{,}588 = 2411{,}647$.`],
    },
    dot: {
      lesson: '3.1', rel: ['vector', 'sum', 'matvec', 'affine'], f: R`\mathbf w \cdot \mathbf a = \sum_{j=1}^{n} w_j a_j`,
      ru: ['Скалярное произведение', 'Сумма попарных произведений двух векторов.',
        R`Нейрон «голосует»: каждый вход умножается на свой вес, и всё складывается. Большой положительный вес — вход тянет $z$ вверх, отрицательный — вниз, около нуля — вход почти не влияет.`,
        R`Для векторов одинаковой длины $\mathbf w, \mathbf a \in \mathbb R^n$: $\mathbf w \cdot \mathbf a = \mathbf w^{\mathsf T}\mathbf a = \sum_{j=1}^{n} w_j a_j$ — число. Строка $i$ матрицы $W$, умноженная скалярно на вход, даёт $z_i$ без сдвига.`,
        R`Геометрически $\mathbf w \cdot \mathbf a = \|\mathbf w\|\,\|\mathbf a\|\cos\theta$: произведение велико, когда векторы сонаправлены, и равно нулю, когда они перпендикулярны. Поэтому нейрон «узнаёт» входы, похожие по направлению на его веса. Произведение линейно по каждому вектору, отсюда $\partial(\mathbf w\cdot\mathbf a)/\partial w_j = a_j$.`,
        R`$\begin{bmatrix} 0{,}5 & -0{,}3 \end{bmatrix}\cdot\begin{bmatrix} 12084{,}47 \\ 12101{,}96 \end{bmatrix} = 6042{,}235 + (-3630{,}588) = 2411{,}647$.`],
      en: ['Dot product', 'The sum of pairwise products of two vectors.',
        R`A neuron “votes”: every input is multiplied by its weight and everything is added up. A large positive weight pulls $z$ up, a negative one pulls it down, a weight near zero leaves the input almost without effect.`,
        R`For vectors of equal length $\mathbf w, \mathbf a \in \mathbb R^n$: $\mathbf w \cdot \mathbf a = \mathbf w^{\mathsf T}\mathbf a = \sum_{j=1}^{n} w_j a_j$ — a number. Row $i$ of the matrix $W$ dotted with the input gives $z_i$ without the bias.`,
        R`Geometrically $\mathbf w \cdot \mathbf a = \|\mathbf w\|\,\|\mathbf a\|\cos\theta$: the product is large when the vectors point the same way and zero when they are perpendicular. So a neuron “recognises” inputs similar in direction to its weights. The product is linear in each vector, hence $\partial(\mathbf w\cdot\mathbf a)/\partial w_j = a_j$.`,
        R`$\begin{bmatrix} 0.5 & -0.3 \end{bmatrix}\cdot\begin{bmatrix} 12084.47 \\ 12101.96 \end{bmatrix} = 6042.235 + (-3630.588) = 2411.647$.`],
      uz: ['Skalyar ko‘paytma', 'Ikki vektorning juft ko‘paytmalari yig‘indisi.',
        R`Neyron «ovoz beradi»: har bir kirish o‘z vazniga ko‘paytiriladi va hammasi qo‘shiladi. Katta musbat vazn $z$ ni yuqoriga tortadi, manfiy — pastga, nolga yaqin vazn esa kirish ta’sirini deyarli yo‘qotadi.`,
        R`Bir xil uzunlikdagi $\mathbf w, \mathbf a \in \mathbb R^n$ vektorlar uchun: $\mathbf w \cdot \mathbf a = \mathbf w^{\mathsf T}\mathbf a = \sum_{j=1}^{n} w_j a_j$ — son. $W$ matritsaning $i$-satri kirishga skalyar ko‘paytirilsa, siljishsiz $z_i$ chiqadi.`,
        R`Geometrik ma’nosi: $\mathbf w \cdot \mathbf a = \|\mathbf w\|\,\|\mathbf a\|\cos\theta$ — vektorlar bir yo‘nalishda bo‘lsa ko‘paytma katta, perpendikulyar bo‘lsa nol. Shuning uchun neyron yo‘nalishi vaznlariga o‘xshash kirishlarni «taniydi». Ko‘paytma har bir vektor bo‘yicha chiziqli, demak $\partial(\mathbf w\cdot\mathbf a)/\partial w_j = a_j$.`,
        R`$\begin{bmatrix} 0{,}5 & -0{,}3 \end{bmatrix}\cdot\begin{bmatrix} 12084{,}47 \\ 12101{,}96 \end{bmatrix} = 6042{,}235 + (-3630{,}588) = 2411{,}647$.`],
    },
    matvec: {
      lesson: '3.3', rel: ['matrix', 'dot', 'affine', 'transpose'], f: R`(W\mathbf a)_i = \sum_{j} w_{ij} a_j`,
      ru: ['Произведение матрицы на вектор', 'Каждая строка матрицы скалярно умножается на вектор.',
        R`Это все нейроны слоя сразу: $W\mathbf a$ — столбец, в котором $i$-е число — взвешенная сумма нейрона $i$. Одна запись вместо отдельной формулы для каждого нейрона.`,
        R`Для $W \in \mathbb R^{m\times n}$ и $\mathbf a \in \mathbb R^n$: $W\mathbf a \in \mathbb R^m$, $(W\mathbf a)_i = \sum_{j=1}^{n} w_{ij}a_j$ — строка $i$ на столбец $\mathbf a$. Число столбцов $W$ должно совпадать с длиной $\mathbf a$, иначе произведение не определено.`,
        R`Правило «строка на столбец» — это скалярное произведение, повторённое для каждой строки. То же произведение можно читать по столбцам: $W\mathbf a = a_1\,\mathbf w_{:1} + \dots + a_n\,\mathbf w_{:n}$ — смесь столбцов с коэффициентами-входами. Отсюда видно, что вход $a_j$ влияет на все нейроны через свой столбец.`,
        R`$\begin{bmatrix} 0{,}5 & -0{,}3 \\ 0{,}8 & 0{,}2 \end{bmatrix}\begin{bmatrix} 2 \\ 1 \end{bmatrix} = \begin{bmatrix} 0{,}5\cdot 2 + (-0{,}3)\cdot 1 \\ 0{,}8\cdot 2 + 0{,}2\cdot 1 \end{bmatrix} = \begin{bmatrix} 0{,}7 \\ 1{,}8 \end{bmatrix}$.`],
      en: ['Matrix–vector product', 'Every row of the matrix is dotted with the vector.',
        R`This is all neurons of a layer at once: $W\mathbf a$ is a column whose $i$-th number is the weighted sum of neuron $i$. One formula instead of a separate one per neuron.`,
        R`For $W \in \mathbb R^{m\times n}$ and $\mathbf a \in \mathbb R^n$: $W\mathbf a \in \mathbb R^m$, $(W\mathbf a)_i = \sum_{j=1}^{n} w_{ij}a_j$ — row $i$ times the column $\mathbf a$. The number of columns of $W$ must equal the length of $\mathbf a$, otherwise the product is undefined.`,
        R`The rule “row times column” is the dot product repeated for every row. The same product can be read by columns: $W\mathbf a = a_1\,\mathbf w_{:1} + \dots + a_n\,\mathbf w_{:n}$ — a mix of the columns with the inputs as coefficients. This shows that the input $a_j$ affects all neurons through its column.`,
        R`$\begin{bmatrix} 0.5 & -0.3 \\ 0.8 & 0.2 \end{bmatrix}\begin{bmatrix} 2 \\ 1 \end{bmatrix} = \begin{bmatrix} 0.5\cdot 2 + (-0.3)\cdot 1 \\ 0.8\cdot 2 + 0.2\cdot 1 \end{bmatrix} = \begin{bmatrix} 0.7 \\ 1.8 \end{bmatrix}$.`],
      uz: ['Matritsani vektorga ko‘paytirish', 'Matritsaning har bir satri vektorga skalyar ko‘paytiriladi.',
        R`Bu qatlamning barcha neyronlari bir vaqtda: $W\mathbf a$ — ustun, uning $i$-soni $i$-neyronning vaznli yig‘indisi. Har bir neyron uchun alohida formula o‘rniga bitta yozuv.`,
        R`$W \in \mathbb R^{m\times n}$ va $\mathbf a \in \mathbb R^n$ uchun: $W\mathbf a \in \mathbb R^m$, $(W\mathbf a)_i = \sum_{j=1}^{n} w_{ij}a_j$ — $i$-satr $\mathbf a$ ustunga. $W$ ustunlari soni $\mathbf a$ uzunligiga teng bo‘lishi kerak, aks holda ko‘paytma aniqlanmagan.`,
        R`«Satr ustunga» qoidasi — har bir satr uchun takrorlangan skalyar ko‘paytma. Xuddi shu ko‘paytmani ustunlar bo‘yicha o‘qish mumkin: $W\mathbf a = a_1\,\mathbf w_{:1} + \dots + a_n\,\mathbf w_{:n}$ — koeffitsiyentlari kirishlar bo‘lgan ustunlar aralashmasi. Bundan $a_j$ kirish o‘z ustuni orqali barcha neyronlarga ta’sir qilishi ko‘rinadi.`,
        R`$\begin{bmatrix} 0{,}5 & -0{,}3 \\ 0{,}8 & 0{,}2 \end{bmatrix}\begin{bmatrix} 2 \\ 1 \end{bmatrix} = \begin{bmatrix} 0{,}5\cdot 2 + (-0{,}3)\cdot 1 \\ 0{,}8\cdot 2 + 0{,}2\cdot 1 \end{bmatrix} = \begin{bmatrix} 0{,}7 \\ 1{,}8 \end{bmatrix}$.`],
    },
    affine: {
      lesson: '8.3', rel: ['matvec', 'act', 'dot'], f: R`\mathbf z^{[l]} = W^{[l]}\mathbf a^{[l-1]} + \mathbf b^{[l]}`,
      ru: ['Взвешенная сумма и сдвиг (слой Dense)', R`Линейная часть нейрона: $z = \mathbf w\cdot\mathbf a + b$.`,
        R`Нейрон сначала считает одно число $z$ — «насколько входы похожи на то, что я ищу», — а сдвиг $b$ задаёт порог: при каком уровне входов нейрон начинает отвечать.`,
        R`Слой Dense (полносвязный): $\mathbf z^{[l]} = W^{[l]}\mathbf a^{[l-1]} + \mathbf b^{[l]}$, затем $\mathbf a^{[l]} = \varphi(\mathbf z^{[l]})$. Поэлементно: $z_i = \sum_j w_{ij}a_j + b_i$. Каждый нейрон связан с каждым нейроном слоя ниже — отсюда «полносвязный».`,
        R`Без сдвига $z = 0$ при нулевом входе, и разделяющая граница нейрона всегда проходит через начало координат; $b$ двигает её. Без активации два слоя схлопываются в один: $W_2(W_1\mathbf a + \mathbf b_1) + \mathbf b_2 = (W_2W_1)\mathbf a + (W_2\mathbf b_1 + \mathbf b_2)$ — поэтому нелинейность $\varphi$ обязательна.`,
        R`$z_1 = 0{,}5\cdot 12084{,}47 + (-0{,}3)\cdot 12101{,}96 + 0{,}1 = 2411{,}747$.`],
      en: ['Weighted sum and bias (Dense layer)', R`The linear part of a neuron: $z = \mathbf w\cdot\mathbf a + b$.`,
        R`A neuron first computes one number $z$ — “how similar the inputs are to what I look for” — and the bias $b$ sets the threshold: at what level of inputs the neuron starts to respond.`,
        R`A Dense (fully connected) layer: $\mathbf z^{[l]} = W^{[l]}\mathbf a^{[l-1]} + \mathbf b^{[l]}$, then $\mathbf a^{[l]} = \varphi(\mathbf z^{[l]})$. Elementwise: $z_i = \sum_j w_{ij}a_j + b_i$. Every neuron is connected to every neuron of the layer below — hence “fully connected”.`,
        R`Without a bias $z = 0$ for a zero input, and the decision boundary of a neuron always passes through the origin; $b$ shifts it. Without an activation two layers collapse into one: $W_2(W_1\mathbf a + \mathbf b_1) + \mathbf b_2 = (W_2W_1)\mathbf a + (W_2\mathbf b_1 + \mathbf b_2)$ — so the nonlinearity $\varphi$ is essential.`,
        R`$z_1 = 0.5\cdot 12084.47 + (-0.3)\cdot 12101.96 + 0.1 = 2411.747$.`],
      uz: ['Vaznli yig‘indi va siljish (Dense qatlam)', R`Neyronning chiziqli qismi: $z = \mathbf w\cdot\mathbf a + b$.`,
        R`Neyron avval bitta $z$ sonni hisoblaydi — «kirishlar men qidirganga qanchalik o‘xshash», $b$ siljish esa chegarani belgilaydi: kirishlarning qaysi darajasida neyron javob bera boshlaydi.`,
        R`Dense (to‘liq bog‘langan) qatlam: $\mathbf z^{[l]} = W^{[l]}\mathbf a^{[l-1]} + \mathbf b^{[l]}$, keyin $\mathbf a^{[l]} = \varphi(\mathbf z^{[l]})$. Elementlab: $z_i = \sum_j w_{ij}a_j + b_i$. Har bir neyron pastki qatlamning har bir neyroni bilan bog‘langan — shuning uchun «to‘liq bog‘langan».`,
        R`Siljishsiz nol kirishda $z = 0$, neyronning ajratuvchi chegarasi har doim koordinatalar boshidan o‘tadi; $b$ uni suradi. Aktivatsiyasiz ikki qatlam bittaga birlashadi: $W_2(W_1\mathbf a + \mathbf b_1) + \mathbf b_2 = (W_2W_1)\mathbf a + (W_2\mathbf b_1 + \mathbf b_2)$ — shuning uchun $\varphi$ nochiziqlilik shart.`,
        R`$z_1 = 0{,}5\cdot 12084{,}47 + (-0{,}3)\cdot 12101{,}96 + 0{,}1 = 2411{,}747$.`],
    },
    transpose: {
      lesson: '3.3', rel: ['matrix', 'matvec', 'paths'], f: R`(W^{\mathsf T})_{ji} = w_{ij}`,
      ru: ['Транспонирование', 'Строки становятся столбцами.',
        R`При обратном проходе ошибка идёт по тем же связям, но в обратную сторону: от нейронов к их входам. Транспонированная матрица $W^{\mathsf T}$ — та же таблица связей, прочитанная «от входа».`,
        R`Для $W \in \mathbb R^{m\times n}$ матрица $W^{\mathsf T} \in \mathbb R^{n\times m}$ с элементами $(W^{\mathsf T})_{ji} = w_{ij}$. Свойства: $(W^{\mathsf T})^{\mathsf T} = W$, $(AB)^{\mathsf T} = B^{\mathsf T}A^{\mathsf T}$; для вектора $\mathbf a^{\mathsf T}$ — строка.`,
        R`Почему в обратном проходе $W^{\mathsf T}$: вход $a_j$ попадает в каждое $z_i$ с весом $w_{ij}$, значит $\partial L/\partial a_j = \sum_i w_{ij}\,\delta_i$ — сумма по столбцу $j$. Сумма по столбцу $W$ — это строка $j$ матрицы $W^{\mathsf T}$, отсюда $\partial L/\partial\mathbf a = W^{\mathsf T}\boldsymbol\delta$.`,
        R`$\begin{bmatrix} 0{,}5 & -0{,}3 \\ 0{,}8 & 0{,}2 \end{bmatrix}^{\mathsf T} = \begin{bmatrix} 0{,}5 & 0{,}8 \\ -0{,}3 & 0{,}2 \end{bmatrix}$.`],
      en: ['Transpose', 'Rows become columns.',
        R`In the backward pass the error travels along the same connections, but in the opposite direction: from neurons to their inputs. The transposed matrix $W^{\mathsf T}$ is the same table of connections read “from the input”.`,
        R`For $W \in \mathbb R^{m\times n}$ the matrix $W^{\mathsf T} \in \mathbb R^{n\times m}$ has entries $(W^{\mathsf T})_{ji} = w_{ij}$. Properties: $(W^{\mathsf T})^{\mathsf T} = W$, $(AB)^{\mathsf T} = B^{\mathsf T}A^{\mathsf T}$; for a vector, $\mathbf a^{\mathsf T}$ is a row.`,
        R`Why $W^{\mathsf T}$ in the backward pass: the input $a_j$ enters every $z_i$ with the weight $w_{ij}$, so $\partial L/\partial a_j = \sum_i w_{ij}\,\delta_i$ — a sum down column $j$. A sum down a column of $W$ is row $j$ of $W^{\mathsf T}$, hence $\partial L/\partial\mathbf a = W^{\mathsf T}\boldsymbol\delta$.`,
        R`$\begin{bmatrix} 0.5 & -0.3 \\ 0.8 & 0.2 \end{bmatrix}^{\mathsf T} = \begin{bmatrix} 0.5 & 0.8 \\ -0.3 & 0.2 \end{bmatrix}$.`],
      uz: ['Transponirlash', 'Satrlar ustunga aylanadi.',
        R`Teskari o‘tishda xato xuddi shu bog‘lanishlar bo‘ylab, lekin teskari tomonga boradi: neyronlardan ularning kirishlariga. $W^{\mathsf T}$ transponirlangan matritsa — xuddi shu bog‘lanishlar jadvali, «kirish tomonidan» o‘qilgan.`,
        R`$W \in \mathbb R^{m\times n}$ uchun $W^{\mathsf T} \in \mathbb R^{n\times m}$ matritsa elementlari $(W^{\mathsf T})_{ji} = w_{ij}$. Xossalari: $(W^{\mathsf T})^{\mathsf T} = W$, $(AB)^{\mathsf T} = B^{\mathsf T}A^{\mathsf T}$; vektor uchun $\mathbf a^{\mathsf T}$ — satr.`,
        R`Nega teskari o‘tishda $W^{\mathsf T}$: $a_j$ kirish har bir $z_i$ ga $w_{ij}$ vazn bilan kiradi, demak $\partial L/\partial a_j = \sum_i w_{ij}\,\delta_i$ — $j$-ustun bo‘yicha yig‘indi. $W$ ning ustuni bo‘yicha yig‘indi $W^{\mathsf T}$ ning $j$-satri, shundan $\partial L/\partial\mathbf a = W^{\mathsf T}\boldsymbol\delta$.`,
        R`$\begin{bmatrix} 0{,}5 & -0{,}3 \\ 0{,}8 & 0{,}2 \end{bmatrix}^{\mathsf T} = \begin{bmatrix} 0{,}5 & 0{,}8 \\ -0{,}3 & 0{,}2 \end{bmatrix}$.`],
    },
    outer: {
      lesson: '8.3', rel: ['matrix', 'transpose', 'partial', 'delta'], f: R`\frac{\partial L}{\partial W} = \boldsymbol\delta\,\mathbf a^{\mathsf T},\quad \Bigl(\frac{\partial L}{\partial W}\Bigr)_{ij} = \delta_i a_j`,
      ru: [R`Внешнее произведение $\boldsymbol\delta\mathbf a^{\mathsf T}$`, 'Столбец на строку — целая матрица.',
        R`Градиент по весу $w_{ij}$ — «ошибка того, кто получает» ($\delta_i$) на «сигнал того, кто отправляет» ($a_j$). Все такие произведения сразу — матрица $\boldsymbol\delta\mathbf a^{\mathsf T}$ того же размера, что $W$.`,
        R`Для $\boldsymbol\delta \in \mathbb R^m$ и $\mathbf a \in \mathbb R^n$: $\boldsymbol\delta\mathbf a^{\mathsf T} \in \mathbb R^{m\times n}$, элемент $(i, j)$ равен $\delta_i a_j$. В отличие от скалярного произведения ($\mathbf a^{\mathsf T}\mathbf b$ — число), здесь столбец умножается на строку.`,
        R`$w_{ij}$ входит только в $z_i = \sum_k w_{ik}a_k + b_i$, и $\partial z_i/\partial w_{ij} = a_j$. По цепному правилу $\partial L/\partial w_{ij} = \frac{\partial L}{\partial z_i}\frac{\partial z_i}{\partial w_{ij}} = \delta_i a_j$. Если вход $a_j = 0$ (например, ReLU не пропустил сигнал), весь столбец $j$ градиента — нули.`,
        R`$\begin{bmatrix} 2 \\ -1 \end{bmatrix}\begin{bmatrix} 3 & 0{,}5 \end{bmatrix} = \begin{bmatrix} 6 & 1 \\ -3 & -0{,}5 \end{bmatrix}$.`],
      en: [R`Outer product $\boldsymbol\delta\mathbf a^{\mathsf T}$`, 'A column times a row — a whole matrix.',
        R`The gradient with respect to a weight $w_{ij}$ is “the error of the receiver” ($\delta_i$) times “the signal of the sender” ($a_j$). All such products at once form the matrix $\boldsymbol\delta\mathbf a^{\mathsf T}$ of the same size as $W$.`,
        R`For $\boldsymbol\delta \in \mathbb R^m$ and $\mathbf a \in \mathbb R^n$: $\boldsymbol\delta\mathbf a^{\mathsf T} \in \mathbb R^{m\times n}$, the entry $(i, j)$ equals $\delta_i a_j$. Unlike the dot product ($\mathbf a^{\mathsf T}\mathbf b$ is a number), here a column multiplies a row.`,
        R`$w_{ij}$ enters only $z_i = \sum_k w_{ik}a_k + b_i$, and $\partial z_i/\partial w_{ij} = a_j$. By the chain rule $\partial L/\partial w_{ij} = \frac{\partial L}{\partial z_i}\frac{\partial z_i}{\partial w_{ij}} = \delta_i a_j$. If an input $a_j = 0$ (say, ReLU blocked the signal), the whole column $j$ of the gradient is zero.`,
        R`$\begin{bmatrix} 2 \\ -1 \end{bmatrix}\begin{bmatrix} 3 & 0.5 \end{bmatrix} = \begin{bmatrix} 6 & 1 \\ -3 & -0.5 \end{bmatrix}$.`],
      uz: [R`Tashqi ko‘paytma $\boldsymbol\delta\mathbf a^{\mathsf T}$`, 'Ustun satrga — butun matritsa.',
        R`$w_{ij}$ vazn bo‘yicha gradiyent — «qabul qiluvchining xatosi» ($\delta_i$) «jo‘natuvchining signali» ($a_j$) ga ko‘paytmasi. Barcha shunday ko‘paytmalar birga — $W$ bilan bir xil o‘lchamdagi $\boldsymbol\delta\mathbf a^{\mathsf T}$ matritsa.`,
        R`$\boldsymbol\delta \in \mathbb R^m$ va $\mathbf a \in \mathbb R^n$ uchun: $\boldsymbol\delta\mathbf a^{\mathsf T} \in \mathbb R^{m\times n}$, $(i, j)$ elementi $\delta_i a_j$ ga teng. Skalyar ko‘paytmadan farqli ($\mathbf a^{\mathsf T}\mathbf b$ — son), bu yerda ustun satrga ko‘paytiriladi.`,
        R`$w_{ij}$ faqat $z_i = \sum_k w_{ik}a_k + b_i$ ga kiradi va $\partial z_i/\partial w_{ij} = a_j$. Zanjir qoidasi bo‘yicha $\partial L/\partial w_{ij} = \frac{\partial L}{\partial z_i}\frac{\partial z_i}{\partial w_{ij}} = \delta_i a_j$. Agar $a_j = 0$ bo‘lsa (masalan, ReLU signalni o‘tkazmagan), gradiyentning butun $j$-ustuni nol.`,
        R`$\begin{bmatrix} 2 \\ -1 \end{bmatrix}\begin{bmatrix} 3 & 0{,}5 \end{bmatrix} = \begin{bmatrix} 6 & 1 \\ -3 & -0{,}5 \end{bmatrix}$.`],
    },
    hadamard: {
      lesson: '8.2', rel: ['vector', 'dact', 'delta'], f: R`(\mathbf u \odot \mathbf v)_i = u_i v_i`,
      ru: ['Поэлементное произведение ⊙', 'Числа на одинаковых местах перемножаются.',
        R`Каждый нейрон пропускает ошибку через свою активацию независимо от других: ошибку нейрона $i$ умножают на его $\varphi'(z_i)$. Знак $\odot$ записывает это для всего слоя сразу.`,
        R`Для векторов одной длины $(\mathbf u\odot\mathbf v)_i = u_i v_i$ (произведение Адамара). Это не скалярное произведение: результат — вектор той же длины, а не число.`,
        R`Активация действует поэлементно, $a_i = \varphi(z_i)$, поэтому её якобиан диагональный: $\partial a_i/\partial z_k = 0$ при $i \ne k$. Умножение на диагональную матрицу $\mathrm{diag}(\varphi'(\mathbf z))$ и есть $\odot\,\varphi'(\mathbf z)$. У softmax якобиан не диагональный, и $\odot$ к нему не применяют.`,
        R`$\begin{bmatrix} 3 \\ -2 \end{bmatrix}\odot\begin{bmatrix} 1 \\ 0 \end{bmatrix} = \begin{bmatrix} 3 \\ 0 \end{bmatrix}$ — так ReLU с $z_2 < 0$ обнуляет ошибку второго нейрона.`],
      en: ['Elementwise product ⊙', 'Numbers in the same places are multiplied.',
        R`Each neuron passes the error through its own activation independently of the others: the error of neuron $i$ is multiplied by its $\varphi'(z_i)$. The sign $\odot$ writes this for the whole layer at once.`,
        R`For vectors of equal length $(\mathbf u\odot\mathbf v)_i = u_i v_i$ (the Hadamard product). It is not the dot product: the result is a vector of the same length, not a number.`,
        R`An activation acts elementwise, $a_i = \varphi(z_i)$, so its Jacobian is diagonal: $\partial a_i/\partial z_k = 0$ for $i \ne k$. Multiplying by the diagonal matrix $\mathrm{diag}(\varphi'(\mathbf z))$ is exactly $\odot\,\varphi'(\mathbf z)$. Softmax has a non-diagonal Jacobian, and $\odot$ is not used for it.`,
        R`$\begin{bmatrix} 3 \\ -2 \end{bmatrix}\odot\begin{bmatrix} 1 \\ 0 \end{bmatrix} = \begin{bmatrix} 3 \\ 0 \end{bmatrix}$ — this is how ReLU with $z_2 < 0$ zeroes the error of the second neuron.`],
      uz: ['Elementlab ko‘paytma ⊙', 'Bir xil o‘rindagi sonlar ko‘paytiriladi.',
        R`Har bir neyron xatoni boshqalardan mustaqil ravishda o‘z aktivatsiyasidan o‘tkazadi: $i$-neyron xatosi uning $\varphi'(z_i)$ ga ko‘paytiriladi. $\odot$ belgisi buni butun qatlam uchun birdaniga yozadi.`,
        R`Bir xil uzunlikdagi vektorlar uchun $(\mathbf u\odot\mathbf v)_i = u_i v_i$ (Adamar ko‘paytmasi). Bu skalyar ko‘paytma emas: natija son emas, xuddi shu uzunlikdagi vektor.`,
        R`Aktivatsiya elementlab ta’sir qiladi, $a_i = \varphi(z_i)$, shuning uchun uning yakobiani diagonal: $i \ne k$ da $\partial a_i/\partial z_k = 0$. $\mathrm{diag}(\varphi'(\mathbf z))$ diagonal matritsaga ko‘paytirish aynan $\odot\,\varphi'(\mathbf z)$. Softmax yakobiani diagonal emas, unga $\odot$ qo‘llanilmaydi.`,
        R`$\begin{bmatrix} 3 \\ -2 \end{bmatrix}\odot\begin{bmatrix} 1 \\ 0 \end{bmatrix} = \begin{bmatrix} 3 \\ 0 \end{bmatrix}$ — $z_2 < 0$ bo‘lgan ReLU ikkinchi neyron xatosini shunday nolga aylantiradi.`],
    },
    act: {
      lesson: '8.3', rel: ['relu', 'sigmoid', 'tanh', 'identity', 'softmax', 'dact', 'affine'], f: R`\mathbf a = \varphi(\mathbf z)`,
      ru: ['Функция активации', 'Нелинейность, которую нейрон применяет к своему $z$.',
        R`Активация решает, что нейрон передаст дальше: обрежет отрицательное (ReLU), сожмёт в вероятность (сигмоида) или оставит как есть (линейная — на выходе регрессии).`,
        R`$\varphi: \mathbb R \to \mathbb R$ применяется к каждому $z_i$ отдельно: $a_i = \varphi(z_i)$. Частые варианты: $\mathrm{ReLU}(z) = \max(0, z)$, $\sigma(z) = 1/(1 + e^{-z})$, $\tanh z$, линейная $\varphi(z) = z$; softmax действует на весь вектор выхода.`,
        R`Без нелинейности любая глубокая сеть равна одному линейному слою (композиция линейных — линейна). С нелинейной $\varphi$ сеть с одним скрытым слоем приближает любую непрерывную функцию на отрезке (теорема об универсальной аппроксимации) — при достаточном числе нейронов.`,
        R`$z = -1{,}5$: $\mathrm{ReLU} = 0$, $\sigma \approx 0{,}1824$, $\tanh \approx -0{,}9051$, линейная $= -1{,}5$.`],
      en: ['Activation function', 'The nonlinearity a neuron applies to its $z$.',
        R`The activation decides what a neuron passes on: it cuts off the negative (ReLU), squeezes into a probability (sigmoid) or leaves it as is (linear — at the output of a regression).`,
        R`$\varphi: \mathbb R \to \mathbb R$ is applied to every $z_i$ separately: $a_i = \varphi(z_i)$. Common choices: $\mathrm{ReLU}(z) = \max(0, z)$, $\sigma(z) = 1/(1 + e^{-z})$, $\tanh z$, linear $\varphi(z) = z$; softmax acts on the whole output vector.`,
        R`Without a nonlinearity any deep network equals one linear layer (a composition of linear maps is linear). With a nonlinear $\varphi$ a network with one hidden layer approximates any continuous function on an interval (the universal approximation theorem) — given enough neurons.`,
        R`$z = -1.5$: $\mathrm{ReLU} = 0$, $\sigma \approx 0.1824$, $\tanh \approx -0.9051$, linear $= -1.5$.`],
      uz: ['Aktivatsiya funksiyasi', 'Neyron o‘z $z$ iga qo‘llaydigan nochiziqlilik.',
        R`Aktivatsiya neyron nimani uzatishini hal qiladi: manfiyni kesadi (ReLU), ehtimollikka siqadi (sigmoida) yoki o‘zgarishsiz qoldiradi (chiziqli — regressiya chiqishida).`,
        R`$\varphi: \mathbb R \to \mathbb R$ har bir $z_i$ ga alohida qo‘llanadi: $a_i = \varphi(z_i)$. Ko‘p uchraydiganlari: $\mathrm{ReLU}(z) = \max(0, z)$, $\sigma(z) = 1/(1 + e^{-z})$, $\tanh z$, chiziqli $\varphi(z) = z$; softmax butun chiqish vektoriga ta’sir qiladi.`,
        R`Nochiziqliliksiz har qanday chuqur tarmoq bitta chiziqli qatlamga teng (chiziqlilar kompozitsiyasi chiziqli). Nochiziqli $\varphi$ bilan bitta yashirin qatlamli tarmoq kesmadagi istalgan uzluksiz funksiyani yaqinlashtiradi (universal yaqinlashtirish teoremasi) — neyronlar yetarli bo‘lsa.`,
        R`$z = -1{,}5$: $\mathrm{ReLU} = 0$, $\sigma \approx 0{,}1824$, $\tanh \approx -0{,}9051$, chiziqli $= -1{,}5$.`],
    },
    relu: {
      lesson: '8.3', rel: ['act', 'dact', 'hadamard'], f: R`\mathrm{ReLU}(z) = \max(0, z),\quad \mathrm{ReLU}'(z) = \begin{cases} 1, & z > 0 \\ 0, & z < 0 \end{cases}`,
      ru: ['ReLU', 'Пропускает положительное, обнуляет отрицательное.',
        R`ReLU — «выпрямитель»: нейрон молчит, пока $z \le 0$, и отвечает пропорционально $z$, когда $z > 0$. Сеть из таких кусочно-линейных нейронов собирает сложные функции из кусочков прямых.`,
        R`$\mathrm{ReLU}(z) = \max(0, z)$. Производная: $1$ при $z > 0$, $0$ при $z < 0$; в точке $0$ производной нет (излом), на практике берут $0$.`,
        R`Справа производная равна 1 при любом $z$, поэтому градиент не «затухает», как у сигмоиды — глубокие сети учатся быстрее. Цена: если $z < 0$ на всех примерах, производная всегда 0, веса нейрона перестают меняться — «мёртвый нейрон».`,
        R`$\mathrm{ReLU}(2{,}3) = 2{,}3$, производная $1$; $\mathrm{ReLU}(-0{,}7) = 0$, производная $0$ — ошибка через этот нейрон назад не идёт.`],
      en: ['ReLU', 'Passes the positive, zeroes the negative.',
        R`ReLU is a “rectifier”: a neuron stays silent while $z \le 0$ and responds in proportion to $z$ when $z > 0$. A network of such piecewise-linear neurons builds complex functions out of pieces of lines.`,
        R`$\mathrm{ReLU}(z) = \max(0, z)$. Derivative: $1$ for $z > 0$, $0$ for $z < 0$; at $0$ there is no derivative (a kink), in practice $0$ is used.`,
        R`On the right the derivative is 1 for every $z$, so the gradient does not “fade” as with the sigmoid — deep networks learn faster. The price: if $z < 0$ on all examples, the derivative is always 0 and the neuron’s weights stop changing — a “dead neuron”.`,
        R`$\mathrm{ReLU}(2.3) = 2.3$, derivative $1$; $\mathrm{ReLU}(-0.7) = 0$, derivative $0$ — no error flows back through this neuron.`],
      uz: ['ReLU', 'Musbatni o‘tkazadi, manfiyni nolga aylantiradi.',
        R`ReLU — «to‘g‘rilagich»: $z \le 0$ ekan, neyron jim, $z > 0$ bo‘lganda $z$ ga proporsional javob beradi. Bunday bo‘lakli-chiziqli neyronlar tarmog‘i murakkab funksiyalarni to‘g‘ri chiziq bo‘laklaridan yig‘adi.`,
        R`$\mathrm{ReLU}(z) = \max(0, z)$. Hosila: $z > 0$ da $1$, $z < 0$ da $0$; $0$ nuqtada hosila yo‘q (sinish), amalda $0$ olinadi.`,
        R`O‘ngda hosila istalgan $z$ da 1, shuning uchun gradiyent sigmoidadagidek «so‘nmaydi» — chuqur tarmoqlar tezroq o‘rganadi. Narxi: agar barcha misollarda $z < 0$ bo‘lsa, hosila doim 0, neyron vaznlari o‘zgarmay qoladi — «o‘lik neyron».`,
        R`$\mathrm{ReLU}(2{,}3) = 2{,}3$, hosila $1$; $\mathrm{ReLU}(-0{,}7) = 0$, hosila $0$ — bu neyron orqali xato orqaga bormaydi.`],
    },
    sigmoid: {
      lesson: '8.3', rel: ['act', 'dact', 'exp', 'bce'], f: R`\sigma(z) = \frac{1}{1 + e^{-z}},\quad \sigma'(z) = \sigma(z)\bigl(1 - \sigma(z)\bigr)`,
      ru: ['Сигмоида σ', R`Сжимает любое число в интервал $(0;\ 1)$.`,
        R`Сигмоида превращает «уверенность» $z$ в вероятность: $z = 0$ — пятьдесят на пятьдесят, большое положительное — почти 1, большое отрицательное — почти 0.`,
        R`$\sigma(z) = \frac{1}{1 + e^{-z}}$, $\sigma(0) = 0{,}5$, $\sigma(-z) = 1 - \sigma(z)$. Производная $\sigma'(z) = \sigma(z)(1 - \sigma(z))$, наибольшая — $0{,}25$ при $z = 0$.`,
        R`Вывод производной: $\sigma = (1 + e^{-z})^{-1}$, $\sigma' = (1 + e^{-z})^{-2}e^{-z} = \frac{1}{1 + e^{-z}}\cdot\frac{e^{-z}}{1 + e^{-z}} = \sigma(1 - \sigma)$. Так как $\sigma' \le 0{,}25$, каждый сигмоидный слой уменьшает ошибку минимум вчетверо — в глубоких сетях градиент затухает; при $|z| > 5$ нейрон насыщен ($\sigma' < 0{,}007$).`,
        R`$\sigma(2) = \frac{1}{1 + e^{-2}} \approx \frac{1}{1{,}1353} \approx 0{,}8808$, $\sigma'(2) \approx 0{,}8808\cdot 0{,}1192 \approx 0{,}1050$.`],
      en: ['Sigmoid σ', 'Squeezes any number into the interval $(0, 1)$.',
        R`The sigmoid turns a “confidence” $z$ into a probability: $z = 0$ is fifty-fifty, a large positive value is almost 1, a large negative one is almost 0.`,
        R`$\sigma(z) = \frac{1}{1 + e^{-z}}$, $\sigma(0) = 0.5$, $\sigma(-z) = 1 - \sigma(z)$. The derivative is $\sigma'(z) = \sigma(z)(1 - \sigma(z))$, the largest value is $0.25$ at $z = 0$.`,
        R`Deriving it: $\sigma = (1 + e^{-z})^{-1}$, $\sigma' = (1 + e^{-z})^{-2}e^{-z} = \frac{1}{1 + e^{-z}}\cdot\frac{e^{-z}}{1 + e^{-z}} = \sigma(1 - \sigma)$. Since $\sigma' \le 0.25$, every sigmoid layer shrinks the error at least fourfold — the gradient fades in deep networks; for $|z| > 5$ the neuron is saturated ($\sigma' < 0.007$).`,
        R`$\sigma(2) = \frac{1}{1 + e^{-2}} \approx \frac{1}{1.1353} \approx 0.8808$, $\sigma'(2) \approx 0.8808\cdot 0.1192 \approx 0.1050$.`],
      uz: ['Sigmoida σ', R`Istalgan sonni $(0;\ 1)$ oraliqqa siqadi.`,
        R`Sigmoida $z$ «ishonch»ni ehtimollikka aylantiradi: $z = 0$ — ellikka ellik, katta musbat — deyarli 1, katta manfiy — deyarli 0.`,
        R`$\sigma(z) = \frac{1}{1 + e^{-z}}$, $\sigma(0) = 0{,}5$, $\sigma(-z) = 1 - \sigma(z)$. Hosila $\sigma'(z) = \sigma(z)(1 - \sigma(z))$, eng kattasi — $z = 0$ da $0{,}25$.`,
        R`Hosilani chiqarish: $\sigma = (1 + e^{-z})^{-1}$, $\sigma' = (1 + e^{-z})^{-2}e^{-z} = \frac{1}{1 + e^{-z}}\cdot\frac{e^{-z}}{1 + e^{-z}} = \sigma(1 - \sigma)$. $\sigma' \le 0{,}25$ bo‘lgani uchun har bir sigmoid qatlam xatoni kamida to‘rt marta kamaytiradi — chuqur tarmoqlarda gradiyent so‘nadi; $|z| > 5$ da neyron to‘yingan ($\sigma' < 0{,}007$).`,
        R`$\sigma(2) = \frac{1}{1 + e^{-2}} \approx \frac{1}{1{,}1353} \approx 0{,}8808$, $\sigma'(2) \approx 0{,}8808\cdot 0{,}1192 \approx 0{,}1050$.`],
    },
    tanh: {
      lesson: '8.3', rel: ['act', 'dact', 'sigmoid', 'exp'], f: R`\tanh z = \frac{e^{z} - e^{-z}}{e^{z} + e^{-z}},\quad \tanh' z = 1 - \tanh^2 z`,
      ru: ['Гиперболический тангенс tanh', R`Сжимает число в $(-1;\ 1)$, нуль остаётся нулём.`,
        R`Как сигмоида, но симметрично относительно нуля: отрицательные $z$ дают отрицательный выход. Средний выход слоя ближе к нулю — следующему слою легче учиться.`,
        R`$\tanh z = \frac{e^{z} - e^{-z}}{e^{z} + e^{-z}}$, $\tanh 0 = 0$, $\tanh(-z) = -\tanh z$. Производная $1 - \tanh^2 z$, наибольшая — $1$ при $z = 0$.`,
        R`Связь с сигмоидой: $\tanh z = 2\sigma(2z) - 1$. Производная по правилу частного: $\tanh' = \frac{(e^z + e^{-z})^2 - (e^z - e^{-z})^2}{(e^z + e^{-z})^2} = 1 - \tanh^2 z$. При $|z| > 3$ производная меньше $0{,}01$ — насыщение.`,
        R`$\tanh 1 \approx 0{,}7616$, $\tanh' 1 = 1 - 0{,}7616^2 \approx 0{,}42$.`],
      en: ['Hyperbolic tangent tanh', 'Squeezes a number into $(-1, 1)$, zero stays zero.',
        R`Like the sigmoid, but symmetric about zero: negative $z$ give a negative output. The mean output of a layer is closer to zero — the next layer learns more easily.`,
        R`$\tanh z = \frac{e^{z} - e^{-z}}{e^{z} + e^{-z}}$, $\tanh 0 = 0$, $\tanh(-z) = -\tanh z$. The derivative is $1 - \tanh^2 z$, the largest value is $1$ at $z = 0$.`,
        R`Relation to the sigmoid: $\tanh z = 2\sigma(2z) - 1$. The derivative by the quotient rule: $\tanh' = \frac{(e^z + e^{-z})^2 - (e^z - e^{-z})^2}{(e^z + e^{-z})^2} = 1 - \tanh^2 z$. For $|z| > 3$ the derivative is below $0.01$ — saturation.`,
        R`$\tanh 1 \approx 0.7616$, $\tanh' 1 = 1 - 0.7616^2 \approx 0.42$.`],
      uz: ['Giperbolik tangens tanh', R`Sonni $(-1;\ 1)$ ga siqadi, nol nolligicha qoladi.`,
        R`Sigmoida kabi, lekin nolga nisbatan simmetrik: manfiy $z$ manfiy chiqish beradi. Qatlamning o‘rtacha chiqishi nolga yaqinroq — keyingi qatlamga o‘rganish osonroq.`,
        R`$\tanh z = \frac{e^{z} - e^{-z}}{e^{z} + e^{-z}}$, $\tanh 0 = 0$, $\tanh(-z) = -\tanh z$. Hosila $1 - \tanh^2 z$, eng kattasi — $z = 0$ da $1$.`,
        R`Sigmoida bilan bog‘liqlik: $\tanh z = 2\sigma(2z) - 1$. Bo‘linma qoidasi bo‘yicha hosila: $\tanh' = \frac{(e^z + e^{-z})^2 - (e^z - e^{-z})^2}{(e^z + e^{-z})^2} = 1 - \tanh^2 z$. $|z| > 3$ da hosila $0{,}01$ dan kichik — to‘yinish.`,
        R`$\tanh 1 \approx 0{,}7616$, $\tanh' 1 = 1 - 0{,}7616^2 \approx 0{,}42$.`],
    },
    identity: {
      lesson: '8.3', rel: ['act', 'mse', 'affine'], f: R`\varphi(z) = z,\quad \varphi'(z) = 1`,
      ru: ['Линейная активация', 'Ничего не меняет: $a = z$.',
        R`На выходе регрессии ответ — любое число (курс, цена), поэтому его не сжимают: выход сети равен $z$ последнего слоя.`,
        R`$\varphi(z) = z$, $\varphi'(z) = 1$. В обратном проходе такой слой передаёт ошибку без изменения: $\delta = \partial L/\partial a$.`,
        R`Во скрытых слоях линейная активация бесполезна: композиция линейных слоёв — один линейный слой, глубина ничего не добавляет. В паре с квадратичными потерями на выходе даёт простую ошибку $\delta^{[L]} = \hat y - y$.`,
        R`$z = 6400{,}3$ → $\hat y = 6400{,}3$; ошибка выхода $\delta = \hat y - y$ передаётся назад как есть.`],
      en: ['Linear activation', 'Changes nothing: $a = z$.',
        R`At the output of a regression the answer is any number (a rate, a price), so it is not squeezed: the network output equals the $z$ of the last layer.`,
        R`$\varphi(z) = z$, $\varphi'(z) = 1$. In the backward pass such a layer passes the error unchanged: $\delta = \partial L/\partial a$.`,
        R`In hidden layers a linear activation is useless: a composition of linear layers is one linear layer, depth adds nothing. Together with the squared loss at the output it gives the simple error $\delta^{[L]} = \hat y - y$.`,
        R`$z = 6400.3$ → $\hat y = 6400.3$; the output error $\delta = \hat y - y$ is passed back as it is.`],
      uz: ['Chiziqli aktivatsiya', 'Hech narsani o‘zgartirmaydi: $a = z$.',
        R`Regressiya chiqishida javob — istalgan son (kurs, narx), shuning uchun u siqilmaydi: tarmoq chiqishi oxirgi qatlamning $z$ iga teng.`,
        R`$\varphi(z) = z$, $\varphi'(z) = 1$. Teskari o‘tishda bunday qatlam xatoni o‘zgarishsiz uzatadi: $\delta = \partial L/\partial a$.`,
        R`Yashirin qatlamlarda chiziqli aktivatsiya foydasiz: chiziqli qatlamlar kompozitsiyasi — bitta chiziqli qatlam, chuqurlik hech narsa qo‘shmaydi. Chiqishda kvadratik yo‘qotish bilan birga oddiy $\delta^{[L]} = \hat y - y$ xatoni beradi.`,
        R`$z = 6400{,}3$ → $\hat y = 6400{,}3$; chiqish xatosi $\delta = \hat y - y$ orqaga o‘zgarishsiz uzatiladi.`],
    },
    softmax: {
      lesson: '8.3', rel: ['exp', 'ce', 'act', 'partial'], f: R`\hat y_k = \frac{e^{z_k}}{\sum_i e^{z_i}},\quad \frac{\partial \hat y_i}{\partial z_k} = \hat y_i(\delta_{ik} - \hat y_k)`,
      ru: ['Softmax', 'Превращает числа в вероятности классов.',
        R`Каждый выходной нейрон даёт «счёт» класса $z_k$; softmax делает из счётов распределение: все числа положительны и в сумме дают 1. Больший счёт — большая вероятность.`,
        R`$\hat y_k = e^{z_k}/\sum_i e^{z_i}$. Свойства: $\hat y_k > 0$, $\sum_k \hat y_k = 1$, $\mathrm{softmax}(\mathbf z + c) = \mathrm{softmax}(\mathbf z)$ (сдвиг всех счётов не меняет ответ). Якобиан $\partial\hat y_i/\partial z_k = \hat y_i(\delta_{ik} - \hat y_k)$, где $\delta_{ik}$ — символ Кронекера (1 при $i = k$, иначе 0).`,
        R`Производная при $i = k$: $\frac{e^{z_k}S - e^{z_k}e^{z_k}}{S^2} = \hat y_k(1 - \hat y_k)$, $S = \sum e^{z_i}$; при $i \ne k$: $-\frac{e^{z_i}e^{z_k}}{S^2} = -\hat y_i\hat y_k$. С перекрёстной энтропией всё сокращается: $\partial L/\partial z_k = \hat y_k - y_k$. На практике из $\mathbf z$ вычитают $\max z$, чтобы $e^{z}$ не переполнялось.`,
        R`$\mathbf z = (2;\ 1;\ 0)$: $e^{\mathbf z} \approx (7{,}389;\ 2{,}718;\ 1)$, сумма $\approx 11{,}107$, $\hat{\mathbf y} \approx (0{,}665;\ 0{,}245;\ 0{,}090)$.`],
      en: ['Softmax', 'Turns numbers into class probabilities.',
        R`Every output neuron gives a class “score” $z_k$; softmax makes a distribution out of the scores: all numbers are positive and add up to 1. A larger score means a larger probability.`,
        R`$\hat y_k = e^{z_k}/\sum_i e^{z_i}$. Properties: $\hat y_k > 0$, $\sum_k \hat y_k = 1$, $\mathrm{softmax}(\mathbf z + c) = \mathrm{softmax}(\mathbf z)$ (shifting all scores does not change the answer). The Jacobian is $\partial\hat y_i/\partial z_k = \hat y_i(\delta_{ik} - \hat y_k)$, where $\delta_{ik}$ is the Kronecker delta (1 for $i = k$, otherwise 0).`,
        R`The derivative for $i = k$: $\frac{e^{z_k}S - e^{z_k}e^{z_k}}{S^2} = \hat y_k(1 - \hat y_k)$, $S = \sum e^{z_i}$; for $i \ne k$: $-\frac{e^{z_i}e^{z_k}}{S^2} = -\hat y_i\hat y_k$. With the cross-entropy everything cancels: $\partial L/\partial z_k = \hat y_k - y_k$. In practice $\max z$ is subtracted from $\mathbf z$ so that $e^{z}$ does not overflow.`,
        R`$\mathbf z = (2, 1, 0)$: $e^{\mathbf z} \approx (7.389, 2.718, 1)$, the sum is $\approx 11.107$, $\hat{\mathbf y} \approx (0.665, 0.245, 0.090)$.`],
      uz: ['Softmax', 'Sonlarni sinflar ehtimolliklariga aylantiradi.',
        R`Har bir chiqish neyroni sinf «hisobi» $z_k$ ni beradi; softmax hisoblardan taqsimot yasaydi: barcha sonlar musbat va yig‘indisi 1. Hisob katta — ehtimollik katta.`,
        R`$\hat y_k = e^{z_k}/\sum_i e^{z_i}$. Xossalari: $\hat y_k > 0$, $\sum_k \hat y_k = 1$, $\mathrm{softmax}(\mathbf z + c) = \mathrm{softmax}(\mathbf z)$ (barcha hisoblarni surish javobni o‘zgartirmaydi). Yakobian $\partial\hat y_i/\partial z_k = \hat y_i(\delta_{ik} - \hat y_k)$, bunda $\delta_{ik}$ — Kroneker belgisi ($i = k$ da 1, aks holda 0).`,
        R`$i = k$ da hosila: $\frac{e^{z_k}S - e^{z_k}e^{z_k}}{S^2} = \hat y_k(1 - \hat y_k)$, $S = \sum e^{z_i}$; $i \ne k$ da: $-\frac{e^{z_i}e^{z_k}}{S^2} = -\hat y_i\hat y_k$. Kross-entropiya bilan hammasi qisqaradi: $\partial L/\partial z_k = \hat y_k - y_k$. Amalda $e^{z}$ to‘lib ketmasligi uchun $\mathbf z$ dan $\max z$ ayiriladi.`,
        R`$\mathbf z = (2;\ 1;\ 0)$: $e^{\mathbf z} \approx (7{,}389;\ 2{,}718;\ 1)$, yig‘indi $\approx 11{,}107$, $\hat{\mathbf y} \approx (0{,}665;\ 0{,}245;\ 0{,}090)$.`],
    },
    exp: {
      lesson: '1.4', rel: ['ln', 'sigmoid', 'softmax'], f: R`e^{x},\quad (e^{x})' = e^{x},\quad e \approx 2{,}71828`,
      ru: ['Экспонента $e^x$', 'Показательная функция с основанием $e$.',
        R`$e^x$ всегда положительна и быстро растёт; ею удобно делать из любых чисел положительные «веса» — так устроены сигмоида и softmax.`,
        R`$e = \lim_{n\to\infty}(1 + 1/n)^n \approx 2{,}71828$, $e^{x}e^{y} = e^{x+y}$, $e^0 = 1$, $e^{-x} = 1/e^x$. Единственная функция (с $f(0) = 1$), равная своей производной: $(e^x)' = e^x$.`,
        R`Из $e^{x+h} = e^x e^h$ следует $\frac{e^{x+h} - e^x}{h} = e^x\frac{e^h - 1}{h} \to e^x$, потому что $\lim_{h\to 0}\frac{e^h - 1}{h} = 1$ — это и есть определение числа $e$. По цепному правилу $(e^{-z})' = -e^{-z}$.`,
        R`$e^{2} \approx 7{,}389$, $e^{-2} \approx 0{,}1353$, $e^{1} \cdot e^{1} = e^{2}$.`],
      en: ['Exponential $e^x$', 'The exponential function with base $e$.',
        R`$e^x$ is always positive and grows fast; it is convenient for turning any numbers into positive “weights” — the sigmoid and softmax are built this way.`,
        R`$e = \lim_{n\to\infty}(1 + 1/n)^n \approx 2.71828$, $e^{x}e^{y} = e^{x+y}$, $e^0 = 1$, $e^{-x} = 1/e^x$. The only function (with $f(0) = 1$) equal to its own derivative: $(e^x)' = e^x$.`,
        R`From $e^{x+h} = e^x e^h$ we get $\frac{e^{x+h} - e^x}{h} = e^x\frac{e^h - 1}{h} \to e^x$, because $\lim_{h\to 0}\frac{e^h - 1}{h} = 1$ — this is exactly the definition of $e$. By the chain rule $(e^{-z})' = -e^{-z}$.`,
        R`$e^{2} \approx 7.389$, $e^{-2} \approx 0.1353$, $e^{1} \cdot e^{1} = e^{2}$.`],
      uz: ['Eksponenta $e^x$', '$e$ asosli ko‘rsatkichli funksiya.',
        R`$e^x$ har doim musbat va tez o‘sadi; u bilan istalgan sonlardan musbat «vaznlar» yasash qulay — sigmoida va softmax shunday tuzilgan.`,
        R`$e = \lim_{n\to\infty}(1 + 1/n)^n \approx 2{,}71828$, $e^{x}e^{y} = e^{x+y}$, $e^0 = 1$, $e^{-x} = 1/e^x$. O‘z hosilasiga teng yagona funksiya ($f(0) = 1$ bilan): $(e^x)' = e^x$.`,
        R`$e^{x+h} = e^x e^h$ dan $\frac{e^{x+h} - e^x}{h} = e^x\frac{e^h - 1}{h} \to e^x$ kelib chiqadi, chunki $\lim_{h\to 0}\frac{e^h - 1}{h} = 1$ — bu aynan $e$ sonining ta’rifi. Zanjir qoidasi bo‘yicha $(e^{-z})' = -e^{-z}$.`,
        R`$e^{2} \approx 7{,}389$, $e^{-2} \approx 0{,}1353$, $e^{1} \cdot e^{1} = e^{2}$.`],
    },
    ln: {
      lesson: '1.4', rel: ['exp', 'bce', 'ce'], f: R`\ln x,\quad (\ln x)' = \frac{1}{x},\quad e^{\ln x} = x`,
      ru: ['Натуральный логарифм ln', 'Обратная к $e^x$: в какую степень возвести $e$.',
        R`В потерях классификации $-\ln p$ — «штраф за удивление»: $p = 1$ (сеть уверена и права) — штраф 0, $p \to 0$ (уверенная ошибка) — штраф растёт без предела.`,
        R`$\ln x$ определён при $x > 0$: $\ln x = y \iff e^y = x$. Свойства: $\ln 1 = 0$, $\ln(ab) = \ln a + \ln b$, $\ln(1/x) = -\ln x$; производная $(\ln x)' = 1/x$.`,
        R`Производная из обратной функции: $e^{\ln x} = x$, дифференцируем по цепному правилу: $e^{\ln x}\cdot(\ln x)' = 1$, то есть $x\,(\ln x)' = 1$. Логарифм превращает произведение вероятностей независимых примеров в сумму — поэтому потери складывают $-\ln$ по примерам (метод правдоподобия).`,
        R`$-\ln 0{,}9 \approx 0{,}105$, $-\ln 0{,}5 \approx 0{,}693$, $-\ln 0{,}01 \approx 4{,}605$.`],
      en: ['Natural logarithm ln', 'The inverse of $e^x$: the power to raise $e$ to.',
        R`In classification losses $-\ln p$ is a “penalty for surprise”: $p = 1$ (the network is sure and right) costs 0, $p \to 0$ (a confident mistake) costs without bound.`,
        R`$\ln x$ is defined for $x > 0$: $\ln x = y \iff e^y = x$. Properties: $\ln 1 = 0$, $\ln(ab) = \ln a + \ln b$, $\ln(1/x) = -\ln x$; the derivative is $(\ln x)' = 1/x$.`,
        R`The derivative from the inverse function: $e^{\ln x} = x$; differentiating by the chain rule, $e^{\ln x}\cdot(\ln x)' = 1$, that is $x\,(\ln x)' = 1$. The logarithm turns the product of probabilities of independent examples into a sum — that is why losses add $-\ln$ over examples (maximum likelihood).`,
        R`$-\ln 0.9 \approx 0.105$, $-\ln 0.5 \approx 0.693$, $-\ln 0.01 \approx 4.605$.`],
      uz: ['Natural logarifm ln', '$e^x$ ga teskari: $e$ ni qaysi darajaga ko‘tarish kerak.',
        R`Klassifikatsiya yo‘qotishlarida $-\ln p$ — «hayratlanish jarimasi»: $p = 1$ (tarmoq ishonchli va to‘g‘ri) — jarima 0, $p \to 0$ (ishonchli xato) — jarima cheksiz o‘sadi.`,
        R`$\ln x$ $x > 0$ da aniqlangan: $\ln x = y \iff e^y = x$. Xossalari: $\ln 1 = 0$, $\ln(ab) = \ln a + \ln b$, $\ln(1/x) = -\ln x$; hosila $(\ln x)' = 1/x$.`,
        R`Hosila teskari funksiyadan: $e^{\ln x} = x$, zanjir qoidasi bo‘yicha differensiallaymiz: $e^{\ln x}\cdot(\ln x)' = 1$, ya’ni $x\,(\ln x)' = 1$. Logarifm mustaqil misollar ehtimolliklari ko‘paytmasini yig‘indiga aylantiradi — shuning uchun yo‘qotishlar misollar bo‘yicha $-\ln$ ni qo‘shadi (haqiqatga o‘xshashlik usuli).`,
        R`$-\ln 0{,}9 \approx 0{,}105$, $-\ln 0{,}5 \approx 0{,}693$, $-\ln 0{,}01 \approx 4{,}605$.`],
    },
    derivative: {
      lesson: '2.2', rel: ['partial', 'chain', 'linear'], f: R`f'(x) = \lim_{h\to 0}\frac{f(x + h) - f(x)}{h}`,
      ru: ['Производная', 'Скорость изменения функции в точке.',
        R`Производная отвечает на вопрос обучения: «если чуть-чуть изменить это число, во сколько раз сильнее изменится результат и в какую сторону?»`,
        R`$f'(x) = \lim_{h\to 0}\frac{f(x + h) - f(x)}{h}$ — предел отношения приращения функции к приращению аргумента. Геометрически — наклон касательной к графику в точке $x$.`,
        R`Рядом с точкой функция почти прямая: $f(x + h) \approx f(x) + f'(x)h$, ошибка мала по сравнению с $h$. Поэтому знак $f'$ говорит, куда двигаться, чтобы $f$ уменьшилась, а величина — насколько это действенно. Правила: $(cf)' = cf'$, $(f + g)' = f' + g'$, $(fg)' = f'g + fg'$.`,
        R`$f(x) = x^2$ в точке $3$: $\frac{(3 + h)^2 - 9}{h} = 6 + h \to 6$. Проверка разностью: $h = 0{,}001$ даёт $6{,}001$.`],
      en: ['Derivative', 'The rate of change of a function at a point.',
        R`The derivative answers the question of learning: “if this number changes a tiny bit, how many times more does the result change, and in which direction?”`,
        R`$f'(x) = \lim_{h\to 0}\frac{f(x + h) - f(x)}{h}$ — the limit of the ratio of the increment of the function to the increment of the argument. Geometrically it is the slope of the tangent to the graph at $x$.`,
        R`Near a point the function is almost a line: $f(x + h) \approx f(x) + f'(x)h$, with an error small compared to $h$. So the sign of $f'$ tells where to move to decrease $f$, and its size tells how effective that is. Rules: $(cf)' = cf'$, $(f + g)' = f' + g'$, $(fg)' = f'g + fg'$.`,
        R`$f(x) = x^2$ at $3$: $\frac{(3 + h)^2 - 9}{h} = 6 + h \to 6$. Checking with a difference: $h = 0.001$ gives $6.001$.`],
      uz: ['Hosila', 'Funksiyaning nuqtadagi o‘zgarish tezligi.',
        R`Hosila o‘qitish savoliga javob beradi: «bu sonni ozgina o‘zgartirsak, natija necha marta kuchliroq va qaysi tomonga o‘zgaradi?»`,
        R`$f'(x) = \lim_{h\to 0}\frac{f(x + h) - f(x)}{h}$ — funksiya orttirmasining argument orttirmasiga nisbati limiti. Geometrik ma’nosi — $x$ nuqtada grafikka urinmaning qiyaligi.`,
        R`Nuqta yaqinida funksiya deyarli to‘g‘ri chiziq: $f(x + h) \approx f(x) + f'(x)h$, xato $h$ ga nisbatan kichik. Shuning uchun $f'$ ishorasi $f$ kamayishi uchun qayerga yurishni, kattaligi esa bu qanchalik samarali ekanini aytadi. Qoidalar: $(cf)' = cf'$, $(f + g)' = f' + g'$, $(fg)' = f'g + fg'$.`,
        R`$f(x) = x^2$, $3$ nuqtada: $\frac{(3 + h)^2 - 9}{h} = 6 + h \to 6$. Ayirma bilan tekshirish: $h = 0{,}001$ da $6{,}001$.`],
    },
    partial: {
      lesson: '2.5', rel: ['derivative', 'gradient', 'chain'], f: R`\frac{\partial L}{\partial w} = \lim_{h\to 0}\frac{L(w + h, \dots) - L(w, \dots)}{h}`,
      ru: ['Частная производная ∂', 'Производная по одной переменной, остальные закреплены.',
        R`Потери зависят от всех весов сразу. $\partial L/\partial w_{ij}$ — как изменятся потери, если пошевелить только этот вес, а остальные не трогать.`,
        R`$\frac{\partial f}{\partial x_k}(\mathbf x) = \lim_{h\to 0}\frac{f(\mathbf x + h\mathbf e_k) - f(\mathbf x)}{h}$, где $\mathbf e_k$ — единичный вектор по $k$-й переменной. Знак $\partial$ («де круглое») отличает её от обычной производной $d$.`,
        R`Считается как обычная производная, если остальные переменные считать числами: $\frac{\partial}{\partial w}(wx + b) = x$, $\frac{\partial}{\partial b}(wx + b) = 1$. Все частные производные вместе дают градиент; при малых изменениях всех переменных $\Delta f \approx \sum_k \frac{\partial f}{\partial x_k}\Delta x_k$ (полный дифференциал).`,
        R`$f(w, b) = (wx + b - y)^2$ при $x = 2$, $y = 1$, $w = 1$, $b = 0$: $\partial f/\partial w = 2(wx + b - y)x = 2\cdot 1\cdot 2 = 4$, $\partial f/\partial b = 2(wx + b - y) = 2$.`],
      en: ['Partial derivative ∂', 'A derivative in one variable with the others held fixed.',
        R`The loss depends on all weights at once. $\partial L/\partial w_{ij}$ tells how the loss changes if only this weight is wiggled and the rest are left alone.`,
        R`$\frac{\partial f}{\partial x_k}(\mathbf x) = \lim_{h\to 0}\frac{f(\mathbf x + h\mathbf e_k) - f(\mathbf x)}{h}$, where $\mathbf e_k$ is the unit vector along the $k$-th variable. The sign $\partial$ (“curly d”) distinguishes it from the ordinary derivative $d$.`,
        R`It is computed like an ordinary derivative, treating the other variables as numbers: $\frac{\partial}{\partial w}(wx + b) = x$, $\frac{\partial}{\partial b}(wx + b) = 1$. All partial derivatives together form the gradient; for small changes of all variables $\Delta f \approx \sum_k \frac{\partial f}{\partial x_k}\Delta x_k$ (the total differential).`,
        R`$f(w, b) = (wx + b - y)^2$ with $x = 2$, $y = 1$, $w = 1$, $b = 0$: $\partial f/\partial w = 2(wx + b - y)x = 2\cdot 1\cdot 2 = 4$, $\partial f/\partial b = 2(wx + b - y) = 2$.`],
      uz: ['Xususiy hosila ∂', 'Bitta o‘zgaruvchi bo‘yicha hosila, qolganlari mahkamlangan.',
        R`Yo‘qotish barcha vaznlarga bir vaqtda bog‘liq. $\partial L/\partial w_{ij}$ — faqat shu vaznni qimirlatib, qolganlariga tegmasak, yo‘qotish qanday o‘zgaradi.`,
        R`$\frac{\partial f}{\partial x_k}(\mathbf x) = \lim_{h\to 0}\frac{f(\mathbf x + h\mathbf e_k) - f(\mathbf x)}{h}$, bunda $\mathbf e_k$ — $k$-o‘zgaruvchi bo‘yicha birlik vektor. $\partial$ belgisi uni oddiy $d$ hosiladan ajratadi.`,
        R`Qolgan o‘zgaruvchilarni son deb hisoblab, oddiy hosila kabi hisoblanadi: $\frac{\partial}{\partial w}(wx + b) = x$, $\frac{\partial}{\partial b}(wx + b) = 1$. Barcha xususiy hosilalar birga gradiyentni beradi; barcha o‘zgaruvchilar kichik o‘zgarganda $\Delta f \approx \sum_k \frac{\partial f}{\partial x_k}\Delta x_k$ (to‘liq differensial).`,
        R`$x = 2$, $y = 1$, $w = 1$, $b = 0$ da $f(w, b) = (wx + b - y)^2$: $\partial f/\partial w = 2(wx + b - y)x = 2\cdot 1\cdot 2 = 4$, $\partial f/\partial b = 2(wx + b - y) = 2$.`],
    },
    chain: {
      lesson: '2.4', rel: ['derivative', 'paths', 'delta'], f: R`\frac{dL}{dw} = \frac{dL}{dz}\cdot\frac{dz}{dw}`,
      ru: ['Цепное правило', 'Производная сложной функции — произведение производных звеньев.',
        R`Вес влияет на потери не напрямую, а по цепочке: $w \to z \to a \to \hat y \to L$. Во сколько раз меняется каждое звено, во столько раз и перемножаются влияния.`,
        R`Если $L = f(g(w))$, то $\frac{dL}{dw} = f'(g(w))\,g'(w)$, или в обозначениях Лейбница $\frac{dL}{dw} = \frac{dL}{dz}\frac{dz}{dw}$, где $z = g(w)$.`,
        R`При малом $h$: $g(w + h) \approx g(w) + g'(w)h$ — внутреннее звено сдвигается на $g'(w)h$; внешнее отвечает на этот сдвиг в $f'$ раз: $f(g(w + h)) \approx f(g(w)) + f'(g(w))\,g'(w)h$. Коэффициент при $h$ и есть производная. Обратный проход — это цепное правило, вычисленное с конца, чтобы общие множители считались один раз.`,
        R`$L = (3w - 1)^2$: звенья $z = 3w - 1$, $L = z^2$; $\frac{dL}{dw} = 2z\cdot 3$; при $w = 1$: $z = 2$, $\frac{dL}{dw} = 12$.`],
      en: ['Chain rule', 'The derivative of a composite function is the product of the derivatives of its links.',
        R`A weight affects the loss not directly but along a chain: $w \to z \to a \to \hat y \to L$. However many times each link amplifies a change, the influences multiply by that much.`,
        R`If $L = f(g(w))$, then $\frac{dL}{dw} = f'(g(w))\,g'(w)$, or in Leibniz notation $\frac{dL}{dw} = \frac{dL}{dz}\frac{dz}{dw}$ with $z = g(w)$.`,
        R`For a small $h$: $g(w + h) \approx g(w) + g'(w)h$ — the inner link shifts by $g'(w)h$; the outer one responds to this shift $f'$ times: $f(g(w + h)) \approx f(g(w)) + f'(g(w))\,g'(w)h$. The coefficient of $h$ is the derivative. The backward pass is the chain rule evaluated from the end, so that common factors are computed once.`,
        R`$L = (3w - 1)^2$: links $z = 3w - 1$, $L = z^2$; $\frac{dL}{dw} = 2z\cdot 3$; at $w = 1$: $z = 2$, $\frac{dL}{dw} = 12$.`],
      uz: ['Zanjir qoidasi', 'Murakkab funksiya hosilasi — zvenolar hosilalarining ko‘paytmasi.',
        R`Vazn yo‘qotishga bevosita emas, zanjir bo‘ylab ta’sir qiladi: $w \to z \to a \to \hat y \to L$. Har bir zveno o‘zgarishni necha marta kuchaytirsa, ta’sirlar shuncha marta ko‘paytiriladi.`,
        R`Agar $L = f(g(w))$ bo‘lsa, $\frac{dL}{dw} = f'(g(w))\,g'(w)$, yoki Leybnits belgilashida $\frac{dL}{dw} = \frac{dL}{dz}\frac{dz}{dw}$, bunda $z = g(w)$.`,
        R`Kichik $h$ da: $g(w + h) \approx g(w) + g'(w)h$ — ichki zveno $g'(w)h$ ga siljiydi; tashqisi bu siljishga $f'$ marta javob beradi: $f(g(w + h)) \approx f(g(w)) + f'(g(w))\,g'(w)h$. $h$ oldidagi koeffitsiyent — hosila. Teskari o‘tish — umumiy ko‘paytuvchilar bir marta hisoblanishi uchun oxiridan hisoblangan zanjir qoidasi.`,
        R`$L = (3w - 1)^2$: zvenolar $z = 3w - 1$, $L = z^2$; $\frac{dL}{dw} = 2z\cdot 3$; $w = 1$ da: $z = 2$, $\frac{dL}{dw} = 12$.`],
    },
    paths: {
      lesson: '8.2', rel: ['chain', 'transpose', 'delta', 'sum'], f: R`\frac{\partial L}{\partial a_j} = \sum_{i}\frac{\partial L}{\partial z_i}\frac{\partial z_i}{\partial a_j} = \sum_i \delta_i w_{ij}`,
      ru: ['Цепное правило для нескольких путей', 'Если влияние идёт по нескольким путям, вклады складываются.',
        R`Выход скрытого нейрона идёт ко всем нейронам слоя выше. Изменив его, мы меняем потери через каждый из них — значит, общее влияние — сумма влияний по всем путям.`,
        R`Если $L = f(z_1, \dots, z_m)$ и каждое $z_i$ зависит от $a$, то $\frac{\partial L}{\partial a} = \sum_{i=1}^{m}\frac{\partial L}{\partial z_i}\frac{\partial z_i}{\partial a}$. В векторной записи — произведение якобианов: $\frac{\partial L}{\partial\mathbf a} = J^{\mathsf T}\frac{\partial L}{\partial\mathbf z}$, для слоя Dense $J = W$.`,
        R`Это следует из полного дифференциала: $dL = \sum_i \frac{\partial L}{\partial z_i}dz_i$ и $dz_i = \frac{\partial z_i}{\partial a}da$. Подставив, получаем коэффициент при $da$. Забыть один путь — частая ошибка: градиент получится неполным.`,
        R`$a$ идёт в $z_1 = 2a$ и $z_2 = -a$, $\delta_1 = 0{,}5$, $\delta_2 = 3$: $\frac{\partial L}{\partial a} = 0{,}5\cdot 2 + 3\cdot(-1) = -2$.`],
      en: ['Chain rule over several paths', 'If the influence goes along several paths, the contributions add up.',
        R`The output of a hidden neuron goes to all neurons of the layer above. Changing it changes the loss through each of them — so the total influence is the sum of the influences along all paths.`,
        R`If $L = f(z_1, \dots, z_m)$ and every $z_i$ depends on $a$, then $\frac{\partial L}{\partial a} = \sum_{i=1}^{m}\frac{\partial L}{\partial z_i}\frac{\partial z_i}{\partial a}$. In vector form it is a product of Jacobians: $\frac{\partial L}{\partial\mathbf a} = J^{\mathsf T}\frac{\partial L}{\partial\mathbf z}$, for a Dense layer $J = W$.`,
        R`It follows from the total differential: $dL = \sum_i \frac{\partial L}{\partial z_i}dz_i$ and $dz_i = \frac{\partial z_i}{\partial a}da$. Substituting gives the coefficient of $da$. Forgetting one path is a common mistake: the gradient comes out incomplete.`,
        R`$a$ goes into $z_1 = 2a$ and $z_2 = -a$, $\delta_1 = 0.5$, $\delta_2 = 3$: $\frac{\partial L}{\partial a} = 0.5\cdot 2 + 3\cdot(-1) = -2$.`],
      uz: ['Bir nechta yo‘l uchun zanjir qoidasi', 'Ta’sir bir nechta yo‘l bo‘ylab borsa, hissalar qo‘shiladi.',
        R`Yashirin neyron chiqishi yuqori qatlamning barcha neyronlariga boradi. Uni o‘zgartirsak, yo‘qotish ularning har biri orqali o‘zgaradi — demak, umumiy ta’sir barcha yo‘llar bo‘yicha ta’sirlar yig‘indisi.`,
        R`Agar $L = f(z_1, \dots, z_m)$ va har bir $z_i$ $a$ ga bog‘liq bo‘lsa, $\frac{\partial L}{\partial a} = \sum_{i=1}^{m}\frac{\partial L}{\partial z_i}\frac{\partial z_i}{\partial a}$. Vektor yozuvida — yakobianlar ko‘paytmasi: $\frac{\partial L}{\partial\mathbf a} = J^{\mathsf T}\frac{\partial L}{\partial\mathbf z}$, Dense qatlam uchun $J = W$.`,
        R`Bu to‘liq differensialdan kelib chiqadi: $dL = \sum_i \frac{\partial L}{\partial z_i}dz_i$ va $dz_i = \frac{\partial z_i}{\partial a}da$. O‘rniga qo‘yib, $da$ oldidagi koeffitsiyentni olamiz. Bitta yo‘lni unutish — ko‘p uchraydigan xato: gradiyent to‘liq bo‘lmaydi.`,
        R`$a$ $z_1 = 2a$ va $z_2 = -a$ ga boradi, $\delta_1 = 0{,}5$, $\delta_2 = 3$: $\frac{\partial L}{\partial a} = 0{,}5\cdot 2 + 3\cdot(-1) = -2$.`],
    },
    delta: {
      lesson: '8.3', rel: ['chain', 'paths', 'hadamard', 'dact', 'outer'], f: R`\boldsymbol\delta^{[l]} = \frac{\partial L}{\partial\mathbf z^{[l]}} = (W^{[l+1]})^{\mathsf T}\boldsymbol\delta^{[l+1]} \odot \varphi'(\mathbf z^{[l]})`,
      ru: ['Ошибка нейрона δ', 'Производная потерь по $z$ нейрона.',
        R`$\delta_i$ — «насколько этот нейрон виноват»: как изменятся потери, если его сумма $z_i$ чуть изменится. Зная $\delta$, градиенты весов получаются одним умножением.`,
        R`$\delta^{[l]}_i = \partial L/\partial z^{[l]}_i$. Выходной слой: $\boldsymbol\delta^{[L]} = \frac{\partial L}{\partial\hat{\mathbf y}}\odot\varphi'(\mathbf z^{[L]})$ (для пар «линейный + MSE», «сигмоида + BCE», «softmax + CE» — просто $\hat{\mathbf y} - \mathbf y$). Скрытый: $\boldsymbol\delta^{[l]} = (W^{[l+1]})^{\mathsf T}\boldsymbol\delta^{[l+1]}\odot\varphi'(\mathbf z^{[l]})$.`,
        R`$z_i$ влияет на $L$ через $a_i = \varphi(z_i)$, а $a_i$ — через все $z^{[l+1]}_k$: по цепному правилу для путей $\delta_i = \varphi'(z_i)\sum_k w^{[l+1]}_{ki}\delta^{[l+1]}_k$. Ошибки считаются от выхода к входу — каждая использует уже найденные ошибки слоя выше (поэтому «обратное распространение»). Веса $W^{[l+1]}$ берутся старые, до обновления.`,
        R`$\delta^{[2]} = -16477{,}0111$, $w^{[2]}_{11} = 0{,}7$, $\varphi' = 1$: $\delta^{[1]}_1 = 1\cdot 0{,}7\cdot(-16477{,}0111) = -11533{,}9078$.`],
      en: ['Neuron error δ', 'The derivative of the loss with respect to a neuron’s $z$.',
        R`$\delta_i$ is “how much this neuron is to blame”: how the loss changes if its sum $z_i$ changes slightly. Knowing $\delta$, the weight gradients come out in one multiplication.`,
        R`$\delta^{[l]}_i = \partial L/\partial z^{[l]}_i$. Output layer: $\boldsymbol\delta^{[L]} = \frac{\partial L}{\partial\hat{\mathbf y}}\odot\varphi'(\mathbf z^{[L]})$ (for the pairs “linear + MSE”, “sigmoid + BCE”, “softmax + CE” simply $\hat{\mathbf y} - \mathbf y$). Hidden: $\boldsymbol\delta^{[l]} = (W^{[l+1]})^{\mathsf T}\boldsymbol\delta^{[l+1]}\odot\varphi'(\mathbf z^{[l]})$.`,
        R`$z_i$ affects $L$ through $a_i = \varphi(z_i)$, and $a_i$ through all $z^{[l+1]}_k$: by the chain rule over paths $\delta_i = \varphi'(z_i)\sum_k w^{[l+1]}_{ki}\delta^{[l+1]}_k$. The errors are computed from the output to the input — each uses the already found errors of the layer above (hence “backpropagation”). The weights $W^{[l+1]}$ are the old ones, before the update.`,
        R`$\delta^{[2]} = -16477.0111$, $w^{[2]}_{11} = 0.7$, $\varphi' = 1$: $\delta^{[1]}_1 = 1\cdot 0.7\cdot(-16477.0111) = -11533.9078$.`],
      uz: ['Neyron xatosi δ', 'Yo‘qotishning neyron $z$ i bo‘yicha hosilasi.',
        R`$\delta_i$ — «bu neyron qanchalik aybdor»: uning $z_i$ yig‘indisi ozgina o‘zgarsa, yo‘qotish qanday o‘zgaradi. $\delta$ ma’lum bo‘lsa, vaznlar gradiyentlari bitta ko‘paytirish bilan chiqadi.`,
        R`$\delta^{[l]}_i = \partial L/\partial z^{[l]}_i$. Chiqish qatlami: $\boldsymbol\delta^{[L]} = \frac{\partial L}{\partial\hat{\mathbf y}}\odot\varphi'(\mathbf z^{[L]})$ («chiziqli + MSE», «sigmoida + BCE», «softmax + CE» juftlari uchun oddiy $\hat{\mathbf y} - \mathbf y$). Yashirin: $\boldsymbol\delta^{[l]} = (W^{[l+1]})^{\mathsf T}\boldsymbol\delta^{[l+1]}\odot\varphi'(\mathbf z^{[l]})$.`,
        R`$z_i$ $L$ ga $a_i = \varphi(z_i)$ orqali, $a_i$ esa barcha $z^{[l+1]}_k$ orqali ta’sir qiladi: yo‘llar uchun zanjir qoidasi bo‘yicha $\delta_i = \varphi'(z_i)\sum_k w^{[l+1]}_{ki}\delta^{[l+1]}_k$. Xatolar chiqishdan kirishga qarab hisoblanadi — har biri yuqori qatlamning topilgan xatolaridan foydalanadi (shuning uchun «teskari tarqalish»). $W^{[l+1]}$ vaznlar eski, yangilanishdan oldingisi olinadi.`,
        R`$\delta^{[2]} = -16477{,}0111$, $w^{[2]}_{11} = 0{,}7$, $\varphi' = 1$: $\delta^{[1]}_1 = 1\cdot 0{,}7\cdot(-16477{,}0111) = -11533{,}9078$.`],
    },
    dact: {
      lesson: '8.3', rel: ['act', 'derivative', 'hadamard', 'delta'], f: R`\varphi'(z):\ \mathrm{ReLU}' = [z > 0],\ \sigma' = \sigma(1 - \sigma),\ \tanh' = 1 - \tanh^2`,
      ru: ['Производная активации φ′', 'Во сколько раз активация усиливает малое изменение $z$.',
        R`Ошибка, проходя назад через нейрон, умножается на $\varphi'(z)$. Где $\varphi'$ близка к нулю (ReLU при $z < 0$, насыщенная сигмоида), ошибка гаснет и веса ниже почти не учатся.`,
        R`$\varphi'(z)$ — обычная производная функции активации в точке $z$ нейрона: линейная — $1$; ReLU — $1$ при $z > 0$ и $0$ при $z < 0$; сигмоида — $\sigma(z)(1 - \sigma(z)) \le 0{,}25$; tanh — $1 - \tanh^2 z \le 1$.`,
        R`Удобство сигмоиды и tanh: производная выражается через уже посчитанный выход $a$ ($\sigma' = a(1 - a)$, $\tanh' = 1 - a^2$) — при обратном проходе не нужно снова считать экспоненты. Произведение многих $\varphi' < 1$ по слоям быстро стремится к нулю — затухание градиента.`,
        R`$a = \sigma(z) = 0{,}8808$: $\sigma' = 0{,}8808\cdot(1 - 0{,}8808) \approx 0{,}105$ — ошибка уменьшится почти в 10 раз.`],
      en: ['Derivative of the activation φ′', 'How many times the activation amplifies a small change of $z$.',
        R`Passing back through a neuron the error is multiplied by $\varphi'(z)$. Where $\varphi'$ is close to zero (ReLU for $z < 0$, a saturated sigmoid), the error fades and the weights below hardly learn.`,
        R`$\varphi'(z)$ is the ordinary derivative of the activation at the neuron’s $z$: linear — $1$; ReLU — $1$ for $z > 0$ and $0$ for $z < 0$; sigmoid — $\sigma(z)(1 - \sigma(z)) \le 0.25$; tanh — $1 - \tanh^2 z \le 1$.`,
        R`A convenience of the sigmoid and tanh: the derivative is expressed through the already computed output $a$ ($\sigma' = a(1 - a)$, $\tanh' = 1 - a^2$) — the backward pass need not compute exponentials again. The product of many $\varphi' < 1$ over layers quickly tends to zero — the vanishing gradient.`,
        R`$a = \sigma(z) = 0.8808$: $\sigma' = 0.8808\cdot(1 - 0.8808) \approx 0.105$ — the error shrinks almost 10 times.`],
      uz: ['Aktivatsiya hosilasi φ′', 'Aktivatsiya $z$ ning kichik o‘zgarishini necha marta kuchaytiradi.',
        R`Xato neyron orqali orqaga o‘tib, $\varphi'(z)$ ga ko‘paytiriladi. $\varphi'$ nolga yaqin joyda (ReLU $z < 0$ da, to‘yingan sigmoida) xato so‘nadi va pastdagi vaznlar deyarli o‘rganmaydi.`,
        R`$\varphi'(z)$ — aktivatsiya funksiyasining neyron $z$ nuqtasidagi oddiy hosilasi: chiziqli — $1$; ReLU — $z > 0$ da $1$, $z < 0$ da $0$; sigmoida — $\sigma(z)(1 - \sigma(z)) \le 0{,}25$; tanh — $1 - \tanh^2 z \le 1$.`,
        R`Sigmoida va tanh qulayligi: hosila allaqachon hisoblangan $a$ chiqish orqali ifodalanadi ($\sigma' = a(1 - a)$, $\tanh' = 1 - a^2$) — teskari o‘tishda eksponentalarni qayta hisoblash shart emas. Qatlamlar bo‘yicha ko‘p $\varphi' < 1$ ning ko‘paytmasi tezda nolga intiladi — gradiyentning so‘nishi.`,
        R`$a = \sigma(z) = 0{,}8808$: $\sigma' = 0{,}8808\cdot(1 - 0{,}8808) \approx 0{,}105$ — xato deyarli 10 marta kamayadi.`],
    },
    gradient: {
      lesson: '2.5', rel: ['partial', 'gdstep', 'norm', 'linear'], f: R`\nabla L = \Bigl(\frac{\partial L}{\partial\theta_1}, \dots, \frac{\partial L}{\partial\theta_n}\Bigr)`,
      ru: ['Градиент ∇', 'Вектор всех частных производных.',
        R`Градиент показывает направление, в котором потери растут быстрее всего. Обучение идёт в противоположную сторону — вниз по склону.`,
        R`$\nabla L(\boldsymbol\theta) = \bigl(\partial L/\partial\theta_1, \dots, \partial L/\partial\theta_n\bigr)$, где $\boldsymbol\theta$ — все веса и сдвиги сети. Для матрицы весов его записывают матрицей того же размера: $\partial L/\partial W$.`,
        R`При малом сдвиге $\Delta\boldsymbol\theta$: $\Delta L \approx \nabla L\cdot\Delta\boldsymbol\theta = \|\nabla L\|\,\|\Delta\boldsymbol\theta\|\cos\alpha$. Среди сдвигов одной длины $\Delta L$ наибольшее при $\alpha = 0$ (вдоль градиента) и наименьшее (самое отрицательное) при $\alpha = \pi$ — против градиента.`,
        R`$L(w, b) = (2w + b - 1)^2$ при $w = 1$, $b = 0$: $\nabla L = (2\cdot 1\cdot 2;\ 2\cdot 1) = (4;\ 2)$.`],
      en: ['Gradient ∇', 'The vector of all partial derivatives.',
        R`The gradient points in the direction in which the loss grows fastest. Learning goes the opposite way — downhill.`,
        R`$\nabla L(\boldsymbol\theta) = \bigl(\partial L/\partial\theta_1, \dots, \partial L/\partial\theta_n\bigr)$, where $\boldsymbol\theta$ are all weights and biases of the network. For a weight matrix it is written as a matrix of the same size: $\partial L/\partial W$.`,
        R`For a small shift $\Delta\boldsymbol\theta$: $\Delta L \approx \nabla L\cdot\Delta\boldsymbol\theta = \|\nabla L\|\,\|\Delta\boldsymbol\theta\|\cos\alpha$. Among shifts of the same length $\Delta L$ is largest at $\alpha = 0$ (along the gradient) and smallest (most negative) at $\alpha = \pi$ — against the gradient.`,
        R`$L(w, b) = (2w + b - 1)^2$ at $w = 1$, $b = 0$: $\nabla L = (2\cdot 1\cdot 2, 2\cdot 1) = (4, 2)$.`],
      uz: ['Gradiyent ∇', 'Barcha xususiy hosilalar vektori.',
        R`Gradiyent yo‘qotish eng tez o‘sadigan yo‘nalishni ko‘rsatadi. O‘qitish qarama-qarshi tomonga — qiyalikdan pastga boradi.`,
        R`$\nabla L(\boldsymbol\theta) = \bigl(\partial L/\partial\theta_1, \dots, \partial L/\partial\theta_n\bigr)$, bunda $\boldsymbol\theta$ — tarmoqning barcha vaznlari va siljishlari. Vaznlar matritsasi uchun u xuddi shu o‘lchamdagi matritsa bilan yoziladi: $\partial L/\partial W$.`,
        R`Kichik $\Delta\boldsymbol\theta$ siljishda: $\Delta L \approx \nabla L\cdot\Delta\boldsymbol\theta = \|\nabla L\|\,\|\Delta\boldsymbol\theta\|\cos\alpha$. Bir xil uzunlikdagi siljishlar orasida $\Delta L$ $\alpha = 0$ da (gradiyent bo‘ylab) eng katta, $\alpha = \pi$ da — gradiyentga qarshi — eng kichik (eng manfiy).`,
        R`$w = 1$, $b = 0$ da $L(w, b) = (2w + b - 1)^2$: $\nabla L = (2\cdot 1\cdot 2;\ 2\cdot 1) = (4;\ 2)$.`],
    },
    gdstep: {
      lesson: '6.1', rel: ['gradient', 'linear', 'norm'], f: R`\theta_{\text{new}} = \theta + (-\eta\,g),\quad g = \frac{\partial L}{\partial\theta}`,
      ru: ['Шаг градиентного спуска', R`Новый параметр = старый + сдвиг $(-\eta g)$.`,
        R`Каждый вес сдвигается против своего градиента: если увеличение веса увеличивает потери ($g > 0$), вес уменьшают, и наоборот. Темп обучения $\eta$ — размер шага.`,
        R`$\theta_{\text{new}} = \theta + (-\eta\,\partial L/\partial\theta)$ для каждого веса и сдвига одновременно: все градиенты считаются при старых весах, потом все веса обновляются. Сдвиг $-\eta g$ записан со своим знаком.`,
        R`По линейному приближению $\Delta L \approx \nabla L\cdot\Delta\boldsymbol\theta = -\eta\|\nabla L\|^2 \le 0$: при достаточно малом $\eta$ потери убывают. Слишком большой $\eta$ выводит за область, где приближение верно, — потери растут или скачут; слишком маленький — обучение медленное.`,
        R`$w = 0{,}5$, $g = -1{,}394\cdot 10^{8}$, $\eta = 2\cdot 10^{-9}$: сдвиг $-\eta g = 0{,}2788$, $w_{\text{new}} = 0{,}5 + 0{,}2788 = 0{,}7788$.`],
      en: ['Gradient descent step', R`New parameter = old + shift $(-\eta g)$.`,
        R`Each weight moves against its gradient: if increasing a weight increases the loss ($g > 0$), the weight is decreased, and vice versa. The learning rate $\eta$ is the step size.`,
        R`$\theta_{\text{new}} = \theta + (-\eta\,\partial L/\partial\theta)$ for every weight and bias at once: all gradients are computed at the old weights, then all weights are updated. The shift $-\eta g$ is written with its own sign.`,
        R`By the linear approximation $\Delta L \approx \nabla L\cdot\Delta\boldsymbol\theta = -\eta\|\nabla L\|^2 \le 0$: for a small enough $\eta$ the loss decreases. Too large an $\eta$ leaves the region where the approximation holds — the loss grows or jumps; too small makes learning slow.`,
        R`$w = 0.5$, $g = -1.394\cdot 10^{8}$, $\eta = 2\cdot 10^{-9}$: the shift $-\eta g = 0.2788$, $w_{\text{new}} = 0.5 + 0.2788 = 0.7788$.`],
      uz: ['Gradiyent tushish qadami', R`Yangi parametr = eski + $(-\eta g)$ siljish.`,
        R`Har bir vazn o‘z gradiyentiga qarshi suriladi: vaznni oshirish yo‘qotishni oshirsa ($g > 0$), vazn kamaytiriladi, va aksincha. $\eta$ o‘rganish tezligi — qadam o‘lchami.`,
        R`$\theta_{\text{new}} = \theta + (-\eta\,\partial L/\partial\theta)$ barcha vazn va siljishlar uchun bir vaqtda: barcha gradiyentlar eski vaznlarda hisoblanadi, keyin barcha vaznlar yangilanadi. $-\eta g$ siljish o‘z ishorasi bilan yoziladi.`,
        R`Chiziqli yaqinlashtirish bo‘yicha $\Delta L \approx \nabla L\cdot\Delta\boldsymbol\theta = -\eta\|\nabla L\|^2 \le 0$: $\eta$ yetarlicha kichik bo‘lsa, yo‘qotish kamayadi. Juda katta $\eta$ yaqinlashtirish to‘g‘ri bo‘lgan sohadan chiqaradi — yo‘qotish o‘sadi yoki sakraydi; juda kichigi — o‘qitish sekin.`,
        R`$w = 0{,}5$, $g = -1{,}394\cdot 10^{8}$, $\eta = 2\cdot 10^{-9}$: siljish $-\eta g = 0{,}2788$, $w_{\text{new}} = 0{,}5 + 0{,}2788 = 0{,}7788$.`],
    },
    mse: {
      lesson: '8.3', rel: ['derivative', 'identity', 'delta', 'sum'], f: R`L = \tfrac12\sum_i(\hat y_i - y_i)^2,\quad \frac{\partial L}{\partial\hat y_i} = \hat y_i - y_i`,
      ru: ['Квадратичные потери (MSE)', 'Половина суммы квадратов ошибок.',
        R`Ошибка $\hat y - y$ возводится в квадрат: знак не важен, большие промахи штрафуются сильнее малых (вдвое больший промах — вчетверо больший штраф).`,
        R`$L = \tfrac12\sum_i(\hat y_i - y_i)^2$; множитель $\tfrac12$ взят, чтобы производная была ровно $\hat y_i - y_i$. Без него ($\sum(\hat y - y)^2$) производная $2(\hat y - y)$ — меняется только масштаб градиента, а значит, и подходящий $\eta$.`,
        R`$\frac{\partial}{\partial\hat y_i}\tfrac12(\hat y_i - y_i)^2 = \tfrac12\cdot 2(\hat y_i - y_i)\cdot 1$ (цепное правило). Минимум потерь — при $\hat y = y$. Квадрат делает потери гладкими и выпуклыми по $\hat y$; если ошибки шума нормальны, MSE — это метод максимального правдоподобия.`,
        R`$\hat y = -4355{,}6111$, $y = 12121{,}4$: ошибка $\hat y - y = -16477{,}0111$, $L = \tfrac12\cdot 16477{,}0111^2 \approx 1{,}357\cdot 10^{8}$, $\partial L/\partial\hat y = -16477{,}0111$.`],
      en: ['Squared loss (MSE)', 'Half the sum of the squared errors.',
        R`The error $\hat y - y$ is squared: the sign does not matter, and large misses are penalised more than small ones (a miss twice as large costs four times as much).`,
        R`$L = \tfrac12\sum_i(\hat y_i - y_i)^2$; the factor $\tfrac12$ is taken so that the derivative is exactly $\hat y_i - y_i$. Without it ($\sum(\hat y - y)^2$) the derivative is $2(\hat y - y)$ — only the scale of the gradient changes, and so does the suitable $\eta$.`,
        R`$\frac{\partial}{\partial\hat y_i}\tfrac12(\hat y_i - y_i)^2 = \tfrac12\cdot 2(\hat y_i - y_i)\cdot 1$ (chain rule). The minimum of the loss is at $\hat y = y$. The square makes the loss smooth and convex in $\hat y$; if the noise is normal, MSE is maximum likelihood.`,
        R`$\hat y = -4355.6111$, $y = 12121.4$: the error $\hat y - y = -16477.0111$, $L = \tfrac12\cdot 16477.0111^2 \approx 1.357\cdot 10^{8}$, $\partial L/\partial\hat y = -16477.0111$.`],
      uz: ['Kvadratik yo‘qotish (MSE)', 'Xatolar kvadratlari yig‘indisining yarmi.',
        R`$\hat y - y$ xato kvadratga ko‘tariladi: ishora muhim emas, katta xatolar kichiklardan kuchliroq jarimalanadi (ikki marta katta xato — to‘rt marta katta jarima).`,
        R`$L = \tfrac12\sum_i(\hat y_i - y_i)^2$; $\tfrac12$ ko‘paytuvchi hosila aynan $\hat y_i - y_i$ bo‘lishi uchun olingan. Usiz ($\sum(\hat y - y)^2$) hosila $2(\hat y - y)$ — faqat gradiyent masshtabi va demak, mos $\eta$ o‘zgaradi.`,
        R`$\frac{\partial}{\partial\hat y_i}\tfrac12(\hat y_i - y_i)^2 = \tfrac12\cdot 2(\hat y_i - y_i)\cdot 1$ (zanjir qoidasi). Yo‘qotish minimumi — $\hat y = y$ da. Kvadrat yo‘qotishni $\hat y$ bo‘yicha silliq va qavariq qiladi; shovqin normal bo‘lsa, MSE — maksimal haqiqatga o‘xshashlik usuli.`,
        R`$\hat y = -4355{,}6111$, $y = 12121{,}4$: xato $\hat y - y = -16477{,}0111$, $L = \tfrac12\cdot 16477{,}0111^2 \approx 1{,}357\cdot 10^{8}$, $\partial L/\partial\hat y = -16477{,}0111$.`],
    },
    bce: {
      lesson: '8.3', rel: ['ln', 'sigmoid', 'delta'], f: R`L = -\bigl(y\ln\hat y + (1 - y)\ln(1 - \hat y)\bigr)`,
      ru: ['Бинарная перекрёстная энтропия (BCE)', 'Потери для ответа «да/нет» с вероятностью.',
        R`Сеть говорит вероятность $\hat y$ того, что ответ 1. Если на самом деле 1 — штраф $-\ln\hat y$, если 0 — штраф $-\ln(1 - \hat y)$. Уверенная ошибка стоит очень дорого.`,
        R`$L = -\bigl(y\ln\hat y + (1 - y)\ln(1 - \hat y)\bigr)$, $y \in \{0, 1\}$, $\hat y \in (0;\ 1)$. Производная $\frac{\partial L}{\partial\hat y} = \frac{\hat y - y}{\hat y(1 - \hat y)}$.`,
        R`С сигмоидой на выходе: $\frac{\partial L}{\partial z} = \frac{\hat y - y}{\hat y(1 - \hat y)}\cdot\hat y(1 - \hat y) = \hat y - y$ — дробь сокращается, и градиент не затухает даже при насыщенной сигмоиде. С MSE вместо BCE у насыщенной сигмоиды градиент был бы почти нулевым.`,
        R`$y = 1$, $\hat y = 0{,}8$: $L = -\ln 0{,}8 \approx 0{,}223$, $\delta = 0{,}8 - 1 = -0{,}2$.`],
      en: ['Binary cross-entropy (BCE)', 'The loss for a “yes/no” answer with a probability.',
        R`The network states a probability $\hat y$ that the answer is 1. If it really is 1, the penalty is $-\ln\hat y$; if 0, it is $-\ln(1 - \hat y)$. A confident mistake is very expensive.`,
        R`$L = -\bigl(y\ln\hat y + (1 - y)\ln(1 - \hat y)\bigr)$, $y \in \{0, 1\}$, $\hat y \in (0, 1)$. The derivative is $\frac{\partial L}{\partial\hat y} = \frac{\hat y - y}{\hat y(1 - \hat y)}$.`,
        R`With a sigmoid at the output: $\frac{\partial L}{\partial z} = \frac{\hat y - y}{\hat y(1 - \hat y)}\cdot\hat y(1 - \hat y) = \hat y - y$ — the fraction cancels, and the gradient does not fade even for a saturated sigmoid. With MSE instead of BCE a saturated sigmoid would give an almost zero gradient.`,
        R`$y = 1$, $\hat y = 0.8$: $L = -\ln 0.8 \approx 0.223$, $\delta = 0.8 - 1 = -0.2$.`],
      uz: ['Binar kross-entropiya (BCE)', '«Ha/yo‘q» javobi uchun ehtimollikli yo‘qotish.',
        R`Tarmoq javob 1 bo‘lish ehtimolligi $\hat y$ ni aytadi. Haqiqatda 1 bo‘lsa — jarima $-\ln\hat y$, 0 bo‘lsa — $-\ln(1 - \hat y)$. Ishonchli xato juda qimmat.`,
        R`$L = -\bigl(y\ln\hat y + (1 - y)\ln(1 - \hat y)\bigr)$, $y \in \{0, 1\}$, $\hat y \in (0;\ 1)$. Hosila $\frac{\partial L}{\partial\hat y} = \frac{\hat y - y}{\hat y(1 - \hat y)}$.`,
        R`Chiqishda sigmoida bilan: $\frac{\partial L}{\partial z} = \frac{\hat y - y}{\hat y(1 - \hat y)}\cdot\hat y(1 - \hat y) = \hat y - y$ — kasr qisqaradi va to‘yingan sigmoidada ham gradiyent so‘nmaydi. BCE o‘rniga MSE bo‘lsa, to‘yingan sigmoida deyarli nol gradiyent berardi.`,
        R`$y = 1$, $\hat y = 0{,}8$: $L = -\ln 0{,}8 \approx 0{,}223$, $\delta = 0{,}8 - 1 = -0{,}2$.`],
    },
    ce: {
      lesson: '8.3', rel: ['ln', 'softmax', 'delta'], f: R`L = -\sum_k y_k\ln\hat y_k,\quad \frac{\partial L}{\partial z_k} = \hat y_k - y_k`,
      ru: ['Перекрёстная энтропия (CE)', 'Потери классификации на несколько классов.',
        R`Ответ — один класс из нескольких ($\mathbf y$ — вектор из нулей и одной единицы). Потери — это $-\ln$ вероятности, которую сеть дала правильному классу; остальные вероятности влияют через softmax.`,
        R`$L = -\sum_k y_k\ln\hat y_k$; при $\mathbf y = \mathbf e_c$ (верный класс $c$) $L = -\ln\hat y_c$. Производная по выходу $\partial L/\partial\hat y_k = -y_k/\hat y_k$, по счёту класса (с softmax) $\partial L/\partial z_k = \hat y_k - y_k$.`,
        R`Через якобиан softmax: $\frac{\partial L}{\partial z_k} = \sum_i -\frac{y_i}{\hat y_i}\hat y_i(\delta_{ik} - \hat y_k) = -y_k + \hat y_k\sum_i y_i = \hat y_k - y_k$ (так как $\sum_i y_i = 1$). Градиент тянет вверх счёт верного класса и вниз — остальных, пропорционально их вероятностям.`,
        R`$\hat{\mathbf y} = (0{,}665;\ 0{,}245;\ 0{,}090)$, верный класс 2: $L = -\ln 0{,}245 \approx 1{,}406$, $\boldsymbol\delta = (0{,}665;\ -0{,}755;\ 0{,}090)$.`],
      en: ['Cross-entropy (CE)', 'The loss for classification into several classes.',
        R`The answer is one class out of several ($\mathbf y$ is a vector of zeros and a single one). The loss is $-\ln$ of the probability the network gave to the correct class; the other probabilities act through softmax.`,
        R`$L = -\sum_k y_k\ln\hat y_k$; for $\mathbf y = \mathbf e_c$ (correct class $c$) $L = -\ln\hat y_c$. The derivative with respect to the output is $\partial L/\partial\hat y_k = -y_k/\hat y_k$, with respect to a class score (with softmax) $\partial L/\partial z_k = \hat y_k - y_k$.`,
        R`Through the softmax Jacobian: $\frac{\partial L}{\partial z_k} = \sum_i -\frac{y_i}{\hat y_i}\hat y_i(\delta_{ik} - \hat y_k) = -y_k + \hat y_k\sum_i y_i = \hat y_k - y_k$ (since $\sum_i y_i = 1$). The gradient pulls the score of the correct class up and the others down, in proportion to their probabilities.`,
        R`$\hat{\mathbf y} = (0.665, 0.245, 0.090)$, correct class 2: $L = -\ln 0.245 \approx 1.406$, $\boldsymbol\delta = (0.665, -0.755, 0.090)$.`],
      uz: ['Kross-entropiya (CE)', 'Bir nechta sinfga klassifikatsiya yo‘qotishi.',
        R`Javob — bir nechtadan bitta sinf ($\mathbf y$ — nollar va bitta birdan iborat vektor). Yo‘qotish — tarmoq to‘g‘ri sinfga bergan ehtimollikning $-\ln$ i; boshqa ehtimolliklar softmax orqali ta’sir qiladi.`,
        R`$L = -\sum_k y_k\ln\hat y_k$; $\mathbf y = \mathbf e_c$ da (to‘g‘ri sinf $c$) $L = -\ln\hat y_c$. Chiqish bo‘yicha hosila $\partial L/\partial\hat y_k = -y_k/\hat y_k$, sinf hisobi bo‘yicha (softmax bilan) $\partial L/\partial z_k = \hat y_k - y_k$.`,
        R`Softmax yakobiani orqali: $\frac{\partial L}{\partial z_k} = \sum_i -\frac{y_i}{\hat y_i}\hat y_i(\delta_{ik} - \hat y_k) = -y_k + \hat y_k\sum_i y_i = \hat y_k - y_k$ ($\sum_i y_i = 1$ bo‘lgani uchun). Gradiyent to‘g‘ri sinf hisobini yuqoriga, qolganlarini esa ehtimolliklariga proporsional ravishda pastga tortadi.`,
        R`$\hat{\mathbf y} = (0{,}665;\ 0{,}245;\ 0{,}090)$, to‘g‘ri sinf 2: $L = -\ln 0{,}245 \approx 1{,}406$, $\boldsymbol\delta = (0{,}665;\ -0{,}755;\ 0{,}090)$.`],
    },
    norm: {
      lesson: '3.1', rel: ['vector', 'gradient', 'gdstep'], f: R`\|\mathbf v\| = \sqrt{\textstyle\sum_i v_i^2},\quad \|W\|_F = \sqrt{\textstyle\sum_{i,j} w_{ij}^2}`,
      ru: ['Норма ‖·‖', 'Длина вектора или «размер» матрицы.',
        R`Норма градиента говорит, насколько круто потери меняются от параметров; отношение нормы шага к норме весов — какую долю весов меняет одно обновление.`,
        R`Евклидова норма $\|\mathbf v\| = \sqrt{v_1^2 + \dots + v_n^2}$; для матрицы — норма Фробениуса $\|W\|_F = \sqrt{\sum_{i,j}w_{ij}^2}$ (матрица как длинный вектор). Свойства: $\|\mathbf v\| \ge 0$, $\|c\mathbf v\| = |c|\,\|\mathbf v\|$, $\|\mathbf u + \mathbf v\| \le \|\mathbf u\| + \|\mathbf v\|$.`,
        R`По теореме Пифагора $\sqrt{v_1^2 + v_2^2}$ — длина стрелки с катетами $v_1$, $v_2$; в $n$ измерениях — то же по индукции. $\|\nabla L\|^2 = \sum(\partial L/\partial\theta)^2$ входит в предсказание $\Delta L \approx -\eta\|\nabla L\|^2$.`,
        R`$\|(3;\ 4)\| = \sqrt{9 + 16} = 5$; $\Bigl\|\begin{bmatrix} 1 & 2 \\ 2 & 4 \end{bmatrix}\Bigr\|_F = \sqrt{1 + 4 + 4 + 16} = 5$.`],
      en: ['Norm ‖·‖', 'The length of a vector or the “size” of a matrix.',
        R`The norm of the gradient tells how steeply the loss changes with the parameters; the ratio of the step norm to the weight norm tells what fraction of the weights one update changes.`,
        R`The Euclidean norm $\|\mathbf v\| = \sqrt{v_1^2 + \dots + v_n^2}$; for a matrix — the Frobenius norm $\|W\|_F = \sqrt{\sum_{i,j}w_{ij}^2}$ (the matrix as a long vector). Properties: $\|\mathbf v\| \ge 0$, $\|c\mathbf v\| = |c|\,\|\mathbf v\|$, $\|\mathbf u + \mathbf v\| \le \|\mathbf u\| + \|\mathbf v\|$.`,
        R`By Pythagoras $\sqrt{v_1^2 + v_2^2}$ is the length of an arrow with legs $v_1$, $v_2$; in $n$ dimensions the same holds by induction. $\|\nabla L\|^2 = \sum(\partial L/\partial\theta)^2$ enters the prediction $\Delta L \approx -\eta\|\nabla L\|^2$.`,
        R`$\|(3, 4)\| = \sqrt{9 + 16} = 5$; $\Bigl\|\begin{bmatrix} 1 & 2 \\ 2 & 4 \end{bmatrix}\Bigr\|_F = \sqrt{1 + 4 + 4 + 16} = 5$.`],
      uz: ['Norma ‖·‖', 'Vektor uzunligi yoki matritsa «o‘lchami».',
        R`Gradiyent normasi yo‘qotish parametrlarga qarab qanchalik keskin o‘zgarishini aytadi; qadam normasining vaznlar normasiga nisbati — bitta yangilanish vaznlarning qancha qismini o‘zgartirishini.`,
        R`Evklid normasi $\|\mathbf v\| = \sqrt{v_1^2 + \dots + v_n^2}$; matritsa uchun — Frobenius normasi $\|W\|_F = \sqrt{\sum_{i,j}w_{ij}^2}$ (matritsa uzun vektor sifatida). Xossalari: $\|\mathbf v\| \ge 0$, $\|c\mathbf v\| = |c|\,\|\mathbf v\|$, $\|\mathbf u + \mathbf v\| \le \|\mathbf u\| + \|\mathbf v\|$.`,
        R`Pifagor teoremasi bo‘yicha $\sqrt{v_1^2 + v_2^2}$ — katetlari $v_1$, $v_2$ bo‘lgan strelka uzunligi; $n$ o‘lchamda — induksiya bo‘yicha xuddi shunday. $\|\nabla L\|^2 = \sum(\partial L/\partial\theta)^2$ $\Delta L \approx -\eta\|\nabla L\|^2$ bashoratiga kiradi.`,
        R`$\|(3;\ 4)\| = \sqrt{9 + 16} = 5$; $\Bigl\|\begin{bmatrix} 1 & 2 \\ 2 & 4 \end{bmatrix}\Bigr\|_F = \sqrt{1 + 4 + 4 + 16} = 5$.`],
    },
    linear: {
      lesson: '2.6', rel: ['derivative', 'gradient', 'gdstep'], f: R`L(\boldsymbol\theta + \Delta\boldsymbol\theta) \approx L(\boldsymbol\theta) + \nabla L\cdot\Delta\boldsymbol\theta`,
      ru: ['Линейное приближение', 'Вблизи точки функция почти совпадает с касательной.',
        R`Градиентный спуск верит касательной: «если сдвинуть веса на $\Delta\boldsymbol\theta$, потери изменятся примерно на $\nabla L\cdot\Delta\boldsymbol\theta$». Сравнение с настоящим $\Delta L$ показывает, не велик ли шаг.`,
        R`Для дифференцируемой $L$: $L(\boldsymbol\theta + \Delta\boldsymbol\theta) = L(\boldsymbol\theta) + \nabla L\cdot\Delta\boldsymbol\theta + o(\|\Delta\boldsymbol\theta\|)$ — остаток мал по сравнению с длиной шага. Это первый член ряда Тейлора; следующий — квадратичный, с матрицей вторых производных.`,
        R`При шаге спуска $\Delta\boldsymbol\theta = -\eta\nabla L$: $\Delta L \approx -\eta\|\nabla L\|^2$. Если реальное $\Delta L$ сильно отличается от этого числа, шаг вышел за область, где кривизна мала: квадратичный член $\tfrac12\Delta\boldsymbol\theta^{\mathsf T}H\Delta\boldsymbol\theta$ сравним с линейным — $\eta$ стоит уменьшить.`,
        R`$L = w^2$ при $w = 1$, $\eta = 0{,}1$: $\nabla L = 2$, прогноз $\Delta L \approx -0{,}1\cdot 4 = -0{,}4$; точно: $w_{\text{new}} = 0{,}8$, $\Delta L = 0{,}64 - 1 = -0{,}36$ — близко.`],
      en: ['Linear approximation', 'Near a point a function almost coincides with its tangent.',
        R`Gradient descent trusts the tangent: “if the weights shift by $\Delta\boldsymbol\theta$, the loss changes by about $\nabla L\cdot\Delta\boldsymbol\theta$”. Comparing with the real $\Delta L$ shows whether the step is too large.`,
        R`For a differentiable $L$: $L(\boldsymbol\theta + \Delta\boldsymbol\theta) = L(\boldsymbol\theta) + \nabla L\cdot\Delta\boldsymbol\theta + o(\|\Delta\boldsymbol\theta\|)$ — the remainder is small compared with the step length. This is the first term of the Taylor series; the next one is quadratic, with the matrix of second derivatives.`,
        R`For a descent step $\Delta\boldsymbol\theta = -\eta\nabla L$: $\Delta L \approx -\eta\|\nabla L\|^2$. If the real $\Delta L$ differs a lot from this number, the step left the region of small curvature: the quadratic term $\tfrac12\Delta\boldsymbol\theta^{\mathsf T}H\Delta\boldsymbol\theta$ is comparable to the linear one — $\eta$ should be decreased.`,
        R`$L = w^2$ at $w = 1$, $\eta = 0.1$: $\nabla L = 2$, the forecast $\Delta L \approx -0.1\cdot 4 = -0.4$; exactly: $w_{\text{new}} = 0.8$, $\Delta L = 0.64 - 1 = -0.36$ — close.`],
      uz: ['Chiziqli yaqinlashtirish', 'Nuqta yaqinida funksiya deyarli urinmaga mos keladi.',
        R`Gradiyent tushish urinmaga ishonadi: «vaznlarni $\Delta\boldsymbol\theta$ ga sursak, yo‘qotish taxminan $\nabla L\cdot\Delta\boldsymbol\theta$ ga o‘zgaradi». Haqiqiy $\Delta L$ bilan solishtirish qadam katta emasligini ko‘rsatadi.`,
        R`Differensiallanuvchi $L$ uchun: $L(\boldsymbol\theta + \Delta\boldsymbol\theta) = L(\boldsymbol\theta) + \nabla L\cdot\Delta\boldsymbol\theta + o(\|\Delta\boldsymbol\theta\|)$ — qoldiq qadam uzunligiga nisbatan kichik. Bu Teylor qatorining birinchi hadi; keyingisi — ikkinchi hosilalar matritsasi bilan kvadratik had.`,
        R`$\Delta\boldsymbol\theta = -\eta\nabla L$ tushish qadamida: $\Delta L \approx -\eta\|\nabla L\|^2$. Haqiqiy $\Delta L$ bu sondan ancha farq qilsa, qadam egrilik kichik sohadan chiqqan: $\tfrac12\Delta\boldsymbol\theta^{\mathsf T}H\Delta\boldsymbol\theta$ kvadratik had chiziqli bilan taqqoslanarli — $\eta$ ni kamaytirish kerak.`,
        R`$w = 1$, $\eta = 0{,}1$ da $L = w^2$: $\nabla L = 2$, bashorat $\Delta L \approx -0{,}1\cdot 4 = -0{,}4$; aniq: $w_{\text{new}} = 0{,}8$, $\Delta L = 0{,}64 - 1 = -0{,}36$ — yaqin.`],
    },
    sci: {
      lesson: '1.1', rel: ['gdstep'], f: R`1{,}394\cdot 10^{8} = 139\,400\,000,\quad 2\cdot 10^{-9} = 0{,}000\,000\,002`,
      ru: ['Запись числа со степенью десяти', R`$m\cdot 10^{k}$ — мантисса и порядок.`,
        R`Градиенты при больших входах огромны, а темп обучения крошечный — такие числа удобно писать как «столько-то на десять в степени»: сразу видно порядок величины.`,
        R`$m\cdot 10^{k}$, где $1 \le |m| < 10$ — мантисса, $k$ — целый порядок. $10^{k}$ при $k > 0$ — единица с $k$ нулями, при $k < 0$ — $1/10^{|k|}$. Произведение: $(a\cdot 10^{k})(b\cdot 10^{n}) = ab\cdot 10^{k+n}$.`,
        R`Порядки складываются при умножении — поэтому $\eta g$ легко оценить в уме: $2\cdot 10^{-9}\cdot 1{,}4\cdot 10^{8} = 2{,}8\cdot 10^{-1} = 0{,}28$. Тренажёр показывает 4 значащие цифры мантиссы; точные числа — в формулах ниже по ленте.`,
        R`$-1{,}394\cdot 10^{8} = -139\,400\,000$; $2\cdot 10^{-9}\cdot(-1{,}394\cdot 10^{8}) = -2{,}788\cdot 10^{-1} = -0{,}2788$.`],
      en: ['Numbers with a power of ten', R`$m\cdot 10^{k}$ — the mantissa and the order.`,
        R`With large inputs the gradients are huge and the learning rate is tiny — such numbers are conveniently written as “so much times ten to a power”: the order of magnitude is visible at once.`,
        R`$m\cdot 10^{k}$, where $1 \le |m| < 10$ is the mantissa and $k$ the integer order. $10^{k}$ for $k > 0$ is a one with $k$ zeros, for $k < 0$ it is $1/10^{|k|}$. Product: $(a\cdot 10^{k})(b\cdot 10^{n}) = ab\cdot 10^{k+n}$.`,
        R`Orders add up under multiplication — so $\eta g$ is easy to estimate mentally: $2\cdot 10^{-9}\cdot 1.4\cdot 10^{8} = 2.8\cdot 10^{-1} = 0.28$. The trainer shows 4 significant digits of the mantissa; the exact numbers are in the formulas further down the tape.`,
        R`$-1.394\cdot 10^{8} = -139{,}400{,}000$; $2\cdot 10^{-9}\cdot(-1.394\cdot 10^{8}) = -2.788\cdot 10^{-1} = -0.2788$.`],
      uz: ['O‘nning darajasi bilan son yozish', R`$m\cdot 10^{k}$ — mantissa va tartib.`,
        R`Katta kirishlarda gradiyentlar juda katta, o‘rganish tezligi esa juda kichik — bunday sonlarni «shuncha karra o‘n darajasi» ko‘rinishida yozish qulay: kattalik tartibi darhol ko‘rinadi.`,
        R`$m\cdot 10^{k}$, bunda $1 \le |m| < 10$ — mantissa, $k$ — butun tartib. $k > 0$ da $10^{k}$ — $k$ ta nolli bir, $k < 0$ da — $1/10^{|k|}$. Ko‘paytma: $(a\cdot 10^{k})(b\cdot 10^{n}) = ab\cdot 10^{k+n}$.`,
        R`Ko‘paytirishda tartiblar qo‘shiladi — shuning uchun $\eta g$ ni xayolan baholash oson: $2\cdot 10^{-9}\cdot 1{,}4\cdot 10^{8} = 2{,}8\cdot 10^{-1} = 0{,}28$. Trenajyor mantissaning 4 ta qiymatli raqamini ko‘rsatadi; aniq sonlar — lentadagi keyingi formulalarda.`,
        R`$-1{,}394\cdot 10^{8} = -139\,400\,000$; $2\cdot 10^{-9}\cdot(-1{,}394\cdot 10^{8}) = -2{,}788\cdot 10^{-1} = -0{,}2788$.`],
    },
  };
  const ORDER = ['vector', 'matrix', 'sum', 'dot', 'matvec', 'transpose', 'outer', 'hadamard', 'norm', 'sci', 'affine', 'act', 'identity', 'relu', 'sigmoid', 'tanh', 'softmax', 'exp', 'ln', 'derivative', 'partial', 'chain', 'paths', 'dact', 'delta', 'gradient', 'gdstep', 'linear', 'mse', 'bce', 'ce'];

  /* ------------------------------ обозначения ------------------------------ */
  const SYMBOLS = [
    { re: /\\mathbf x(?![a-z])|x_\{?\d|\bx_j/, tex: R`\mathbf x,\ x_j`, ru: 'вход сети (данные примера)', en: 'the network input (the example’s data)', uz: 'tarmoq kirishi (misol ma’lumotlari)' },
    { re: /W\^\{\[|w\^\{\[|w_\{\d|w_\{i|\\mathbf w/, tex: R`W^{[l]},\ w_{ij}`, ru: 'веса слоя $l$: связь к нейрону $i$ от входа $j$', en: 'the weights of layer $l$: the connection to neuron $i$ from input $j$', uz: '$l$-qatlam vaznlari: $j$-kirishdan $i$-neyronga bog‘lanish' },
    { re: /\\mathbf b|b\^\{\[|b_\{?\d/, tex: R`\mathbf b^{[l]},\ b_i`, ru: 'сдвиг (bias) нейрона', en: 'the bias of a neuron', uz: 'neyron siljishi (bias)' },
    { re: /\\mathbf z|z\^\{\[|z_\{?\d|z_i|z_k|\(z/, tex: R`\mathbf z^{[l]},\ z_i`, ru: 'взвешенная сумма нейрона до активации', en: 'the weighted sum of a neuron before the activation', uz: 'aktivatsiyadan oldingi neyron vaznli yig‘indisi' },
    { re: /\\mathbf a|a\^\{\[|a_\{?\d|a_j/, tex: R`\mathbf a^{[l]},\ a_i`, ru: 'выход нейрона после активации', en: 'the output of a neuron after the activation', uz: 'aktivatsiyadan keyingi neyron chiqishi' },
    { re: /\\hat\{?\\?m?a?t?h?b?f?\s?y|\\hat y/, tex: R`\hat{\mathbf y},\ \hat y_i`, ru: 'ответ сети (выход последнего слоя)', en: 'the network’s answer (the output of the last layer)', uz: 'tarmoq javobi (oxirgi qatlam chiqishi)' },
    { re: /(^|[^\\a-z])y_\{?\d|\\mathbf y|(^|[^a-z\\])y(?![a-z])/, tex: R`\mathbf y,\ y_i`, ru: 'правильный ответ примера', en: 'the correct answer of the example', uz: 'misolning to‘g‘ri javobi' },
    { re: /(^|[^a-z\\])L(?![a-z])/, tex: 'L', ru: 'потери — число, которое обучение уменьшает', en: 'the loss — the number training decreases', uz: 'yo‘qotish — o‘qitish kamaytiradigan son' },
    { re: /\\delta/, tex: R`\boldsymbol\delta^{[l]},\ \delta_i`, ru: R`ошибка нейрона $\partial L/\partial z$`, en: R`the neuron error $\partial L/\partial z$`, uz: R`neyron xatosi $\partial L/\partial z$` },
    { re: /\\eta/, tex: R`\eta`, ru: 'темп обучения (learning rate) — размер шага', en: 'the learning rate — the step size', uz: 'o‘rganish tezligi (learning rate) — qadam o‘lchami' },
    { re: /\\varphi/, tex: R`\varphi,\ \varphi'`, ru: 'функция активации и её производная', en: 'the activation function and its derivative', uz: 'aktivatsiya funksiyasi va uning hosilasi' },
    { re: /\\partial/, tex: R`\partial`, ru: 'частная производная', en: 'a partial derivative', uz: 'xususiy hosila' },
    { re: /\^\{\[\d\]\}|\^\{\[l/, tex: R`{}^{[l]}`, ru: 'номер слоя (в квадратных скобках, не степень)', en: 'the layer number (in brackets, not a power)', uz: 'qatlam raqami (kvadrat qavsda, daraja emas)' },
    { re: /\^\{\(\d\)\}|_\{\\text\{new\}\}/, tex: R`{}^{(t)},\ {}_{\text{new}}`, ru: 'номер шага обучения / значение после шага', en: 'the training step number / the value after the step', uz: 'o‘qitish qadami raqami / qadamdan keyingi qiymat' },
  ];

  /** Какие понятия использует формула: по записи TeX. */
  function detect(tex) {
    const s = String(tex || '');
    const out = [];
    const add = (id) => { if (!out.includes(id)) out.push(id); };
    const nb = (s.match(/\\begin\{bmatrix\}/g) || []).length;
    if (/\\end\{bmatrix\}\s*\\begin\{bmatrix\}/.test(s) || /\\end\{bmatrix\}\s*\\mathbf|W\^\{\[\d\]\}\s*\\mathbf a|W\^\{\[\d\]\}\s*\\mathbf x|W\^\{\[\d\]\}\s*\\hat/.test(s)) add('matvec');
    if (/\\mathsf T/.test(s)) add(/\\partial L\}\{\\partial W/.test(s) ? 'outer' : 'transpose');
    if (/\\odot/.test(s)) add('hadamard');
    if (/\\sum/.test(s)) add('sum');
    if (/\\cdot/.test(s) && /\+/.test(s) && /[wz]/.test(s) && !/\\eta/.test(s)) add('dot');
    if (/\\mathbf b|b\^\{\[|b_\{\d/.test(s) && /z/.test(s) && /=/.test(s) && !/\\partial/.test(s) && !/\\eta|\\text\{new\}/.test(s)) add('affine');
    if (/\\max\s*\(0|\\mathrm\{ReLU\}|\[z\s*>\s*0\]/.test(s)) add('relu');
    if (/\\sigma/.test(s)) add('sigmoid');
    if (/\\tanh/.test(s)) add('tanh');
    if (/softmax/.test(s)) add('softmax');
    if (/e\^\{/.test(s) && !/\\cdot\s*10\^/.test(s.replace(/e\^\{/g, ''))) add('exp');
    if (/\\ln/.test(s)) add('ln');
    if (/\\varphi'|\\sigma'|\\varphi\^\{?\\prime/.test(s)) add('dact');
    else if (/\\varphi/.test(s)) add('act');
    if (/\\partial/.test(s)) add('partial');
    if (/\\delta/.test(s)) add('delta');
    if (/\\delta/.test(s) && /\\partial/.test(s)) add('chain');
    if (/\(W\^\{\[\d\]\}\)\^\{\\mathsf T\}|w\^\{\[\d\]\}_\{k/.test(s)) add('paths');
    if (/\\eta/.test(s) && !/\\nabla/.test(s)) add('gdstep');
    if (/\\nabla/.test(s)) add('gradient');
    if (/\\Delta L|\\approx\s*-\\eta/.test(s)) add('linear');
    if (/\\\|/.test(s)) add('norm');
    if (/\\tfrac12|\\frac\{1\}\{2\}/.test(s) && /\^2/.test(s)) add('mse');
    if (/\\ln\s*\(1\s*-|1 - y/.test(s)) add('bce');
    if (/\\cdot\s*10\^\{/.test(s)) add('sci');
    if (nb && !out.some((c) => ['matvec', 'outer', 'transpose', 'hadamard'].includes(c))) add(nb > 1 || /&/.test(s) ? 'matrix' : 'vector');
    return out;
  }

  /** Свои обозначения вида задачи (kind → список как SYMBOLS): у LSTM и GRU буквы значат не то же, что у простой ячейки. */
  const SYMBOLS_FOR = {};
  /** Обозначения формулы: [{tex, text}]; kind — вид задачи. */
  function symbols(tex, lang, kind) {
    const s = String(tex || '');
    return (SYMBOLS_FOR[kind] || SYMBOLS).filter((q) => q.re.test(s)).map((q) => ({ tex: q.tex, text: q[lang] || q.ru }));
  }

  const conceptText = (id, lang) => {
    const c = CONCEPTS[id];
    if (!c) return null;
    const t = c[lang] || c.ru;
    return { id, title: t[0], short: t[1], levels: t.slice(2), heads: LEVELS[lang] || LEVELS.ru, f: c.f, rel: c.rel, lesson: c.lesson };
  };

  /* -------------------------------- интерфейс -------------------------------- */
  const UI = {
    ru: { more: 'Подробнее', less: 'Свернуть', deeper: (k, n) => 'Ещё подробнее (' + k + ' из ' + n + ')', all: 'Всё понятие раскрыто', used: 'Что здесь используется', syms: 'Обозначения',
      steps: 'По шагам', rel: 'Связанные понятия', lesson: (id) => 'Урок ' + id, soon: 'скоро', base: 'Математическая база', baseHint: 'Понятия, на которых стоит каждая формула тренажёра: от вектора до обратного распространения. Каждое раскрывается по уровням: идея → определение → почему так → пример.',
      ask: 'Спросить наставника', askConcept: (t) => 'Объясни понятие «' + t + '» ещё подробнее, с выводом и примером на числах моей задачи.', close: 'Закрыть', open: 'Открыть', search: 'Найти понятие',
      sign: (a, b) => 'Знак: $' + a + '$; модули: $' + b + '$.', zero: 'Один из множителей равен нулю — произведение $0$.', reluPos: 'положительно — ReLU пропускает его без изменений', reluNeg: 'не больше нуля — ReLU даёт $0$' },
    en: { more: 'More detail', less: 'Collapse', deeper: (k, n) => 'Even more detail (' + k + ' of ' + n + ')', all: 'The whole concept is open', used: 'What is used here', syms: 'Notation',
      steps: 'Step by step', rel: 'Related concepts', lesson: (id) => 'Lesson ' + id, soon: 'coming soon', base: 'Mathematical foundations', baseHint: 'The concepts every formula of the trainer rests on: from a vector to backpropagation. Each opens level by level: idea → definition → why it is so → example.',
      ask: 'Ask the tutor', askConcept: (t) => 'Explain the concept “' + t + '” in even more detail, with a derivation and an example on the numbers of my problem.', close: 'Close', open: 'Open', search: 'Find a concept',
      sign: (a, b) => 'Sign: $' + a + '$; absolute values: $' + b + '$.', zero: 'One of the factors is zero — the product is $0$.', reluPos: 'is positive — ReLU passes it unchanged', reluNeg: 'is not above zero — ReLU gives $0$' },
    uz: { more: 'Batafsil', less: 'Yig‘ish', deeper: (k, n) => 'Yana batafsil (' + n + ' tadan ' + k + ')', all: 'Tushuncha to‘liq ochildi', used: 'Bu yerda nima ishlatilgan', syms: 'Belgilashlar',
      steps: 'Qadamma-qadam', rel: 'Bog‘liq tushunchalar', lesson: (id) => id + '-dars', soon: 'tez orada', base: 'Matematik asos', baseHint: 'Trenajyorning har bir formulasi tayanadigan tushunchalar: vektordan teskari tarqalishgacha. Har biri darajama-daraja ochiladi: g‘oya → ta’rif → nega shunday → misol.',
      ask: 'Ustozdan so‘rash', askConcept: (t) => '«' + t + '» tushunchasini yana batafsil, chiqarilishi va mening masalam sonlaridagi misol bilan tushuntir.', close: 'Yopish', open: 'Ochish', search: 'Tushunchani topish',
      sign: (a, b) => 'Ishora: $' + a + '$; modullar: $' + b + '$.', zero: 'Ko‘paytuvchilardan biri nol — ko‘paytma $0$.', reluPos: 'musbat — ReLU uni o‘zgarishsiz o‘tkazadi', reluNeg: 'noldan katta emas — ReLU $0$ beradi' },
  };
  const UX = (lang) => UI[lang] || UI.ru;
  const H = (...a) => MC.h(...a);
  const rich = (tag, cls, text) => {
    const e = H(tag, { class: cls }, text);
    if (MC.math) MC.math.render(e);
    return e;
  };
  const texEl = (src) => {
    const d = H('div', { class: 'nn-eq' });
    if (MC.math && MC.math.set) MC.math.set(d, src, true);
    else d.textContent = src;
    return d;
  };
  const lessonLink = (id, lang) => {
    const X = UX(lang);
    const L = MC.course && MC.course.byId ? MC.course.byId(id) : null;
    const ready = L && L.status === 'ready' && !(lang !== 'ru' && L.ruOnly);
    if (!ready || !MC.page || !MC.page.rootPath) return H('span', { class: 'nn-b-lesson soon' }, X.lesson(id) + ' · ' + X.soon);
    return H('a', { class: 'nn-b-lesson', href: MC.course.href(id, MC.page.rootPath(), lang === 'ru' ? undefined : lang) }, X.lesson(id) + (lang === 'en' ? ' “' : ' «') + (L.short || L.title) + (lang === 'en' ? '”' : '»'));
  };

  /** Карточка понятия: уровни по одному («Ещё подробнее»), связанные понятия — вложенные карточки. */
  function card(id, ctx = {}, trail = []) {
    const lang = ctx.lang || MC.lang || 'ru';
    const X = UX(lang);
    const c = conceptText(id, lang);
    if (!c) return null;
    const el = H('div', { class: 'nn-b-card', 'data-concept': id });
    let shown = Math.max(1, Math.min(c.levels.length, ctx.level || 1));
    const close = MC.ui && MC.ui.button ? MC.ui.button('', { small: true, icon: 'close', title: X.close }) : H('button', { type: 'button' }, '×');
    close.classList.add('nn-b-x');
    close.setAttribute('aria-label', X.close);
    close.addEventListener('click', () => el.remove());
    const head = H('div', { class: 'nn-b-h' }, H('div', { class: 'nn-b-ht' }, rich('span', 'nn-b-title', c.title), rich('span', 'nn-b-short', c.short)), close);
    const body = H('div', { class: 'nn-b-body' });
    const foot = H('div', { class: 'nn-b-foot' });
    const subs = H('div', { class: 'nn-b-subs' });
    function render() {
      body.replaceChildren(texEl(c.f), ...c.levels.slice(0, shown).map((t, k) => H('div', { class: 'nn-b-lv' }, H('span', { class: 'nn-b-lvh' }, (k + 1) + ' · ' + c.heads[k]), rich('p', 'nn-b-lvt', t))));
      const btns = [];
      if (shown < c.levels.length) {
        const b = MC.ui.button(X.deeper(shown + 1, c.levels.length), { small: true, icon: 'down' });
        b.classList.add('nn-b-deeper');
        b.addEventListener('click', () => { shown++; render(); });
        btns.push(b);
      } else btns.push(H('span', { class: 'nn-b-all' }, X.all));
      if (ctx.ask) {
        const a = MC.ui.button(X.ask, { small: true, icon: 'chat' });
        a.addEventListener('click', () => ctx.ask(X.askConcept(c.title.replace(/\$/g, ''))));
        btns.push(a);
      }
      btns.push(lessonLink(c.lesson, lang));
      foot.replaceChildren(...btns);
    }
    const rel = H('div', { class: 'nn-b-rel' }, H('span', { class: 'tr-label' }, X.rel), ...c.rel.filter((r) => CONCEPTS[r]).map((r) => chip(r, lang, (q) => {
      const ex = subs.querySelector(':scope > [data-concept="' + q + '"]');
      if (ex) { ex.remove(); return; }
      const inner = card(q, ctx, trail.concat(id));
      if (inner) { subs.prepend(inner); if (inner.scrollIntoView) inner.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    }, trail.includes(r) || r === id)));
    render();
    el.append(head, body, foot, rel, subs);
    return el;
  }

  /** Кнопка-понятие. */
  function chip(id, lang, on, seen) {
    const c = conceptText(id, lang);
    const b = H('button', { type: 'button', class: 'nn-b-chip' + (seen ? ' seen' : ''), 'data-concept': id, title: c ? c.short.replace(/\$/g, '') : id });
    b.append(rich('span', null, c ? c.title : id));
    b.addEventListener('click', () => on(id));
    return b;
  }

  /**
   * «Подробнее» у строки: el — элемент строки (формула или текст), line — {tex | text, more?: [строки], c?: [понятия]}.
   * Раскрытие вкладывается без предела: у строк line.more — свои «Подробнее».
   */
  function attach(el, line, ctx = {}) {
    const lang = ctx.lang || MC.lang || 'ru';
    const X = UX(lang);
    const src = line.tex || line.text || '';
    // то, что уже раскрыто у строк выше (родителей), во вложенных строках не повторяется
    const seenC = ctx.seenC || [];
    const seenS = ctx.seenS || [];
    const ids = (line.c || []).concat(detect(src)).filter((id, k, a) => CONCEPTS[id] && a.indexOf(id) === k && !seenC.includes(id));
    const syms = line.text ? [] : symbols(src, lang, ctx.sym && ctx.sym.p && ctx.sym.p.kind).filter((q) => !seenS.includes(q.tex));
    const more = Array.isArray(line.more) ? line.more : [];
    if (!ids.length && !more.length && !syms.length) return el;
    const wrap = H('div', { class: 'nn-d' });
    const btn = H('button', { type: 'button', class: 'nn-d-btn', 'aria-expanded': 'false', title: X.more, 'aria-label': X.more }, MC.ui && MC.ui.icon ? MC.ui.icon('plus') : '+');
    const row = H('div', { class: 'nn-d-row' });
    if (el.parentNode) el.parentNode.replaceChild(wrap, el);
    row.append(el, btn);
    wrap.append(row);
    let box = null;
    btn.addEventListener('click', () => {
      if (box) {
        box.remove();
        box = null;
        btn.setAttribute('aria-expanded', 'false');
        btn.classList.remove('on');
        return;
      }
      box = H('div', { class: 'nn-d-box' });
      // в тренажёре величины в формулах кликабельны (MC.nnSym, ctx.sym — задача и итерация)
      const S = ctx.sym && MC.nnSym ? MC.nnSym : null;
      if (more.length) {
        const list = H('div', { class: 'nn-d-steps' }, H('span', { class: 'tr-label' }, X.steps));
        for (const m of more) {
          const e = m.tex ? (S ? S.tex(m.tex, true, ctx.sym) : texEl(m.tex)) : S ? S.rich('p', 'nn-item-txt', m.text || '', ctx.sym) : rich('p', 'nn-item-txt', m.text || '');
          list.append(e);
          attach(e, m, Object.assign({}, ctx, { seenC: seenC.concat(ids), seenS: seenS.concat(syms.map((q) => q.tex)) }));
        }
        box.append(list);
      }
      if (syms.length) {
        const dl = H('dl', { class: 'nn-d-syms' });
        for (const q of syms) {
          const dt = H('dt');
          if (S) S.renderInto(dt, q.tex, false, ctx.sym);
          else MC.math.set(dt, q.tex, false);
          dl.append(dt, rich('dd', null, q.text));
        }
        box.append(H('div', { class: 'nn-d-sec' }, H('span', { class: 'tr-label' }, X.syms), dl));
      }
      if (ids.length) {
        const cards = H('div', { class: 'nn-d-cards' });
        const chips = H('div', { class: 'nn-d-chips' }, H('span', { class: 'tr-label' }, X.used), ...ids.map((id) => chip(id, lang, (q) => {
          const ex = cards.querySelector(':scope > [data-concept="' + q + '"]');
          if (ex) { ex.remove(); return; }
          const c = card(q, ctx);
          if (c) cards.prepend(c);
        })));
        box.append(chips, cards);
      }
      wrap.append(box);
      btn.setAttribute('aria-expanded', 'true');
      btn.classList.add('on');
    });
    return wrap;
  }

  /** Окно «Математическая база»: список понятий слева, карточка справа. */
  function openIndex(lang, id, ctx = {}) {
    lang = lang || MC.lang || 'ru';
    const X = UX(lang);
    const dlg = H('dialog', { class: 'nn-b-dlg', 'aria-label': X.base });
    const close = MC.ui.button('', { small: true, icon: 'close', title: X.close });
    close.setAttribute('aria-label', X.close);
    close.addEventListener('click', () => dlg.close());
    const q = H('input', { type: 'search', class: 'nn-b-q', placeholder: X.search, 'aria-label': X.search });
    const list = H('div', { class: 'nn-b-list', role: 'list' });
    const view = H('div', { class: 'nn-b-view' });
    const show = (cid) => {
      const c = card(cid, Object.assign({}, ctx, { lang }));
      if (!c) return;
      c.querySelector('.nn-b-x').remove();
      view.replaceChildren(c);
      list.querySelectorAll('.nn-b-chip').forEach((b) => b.setAttribute('aria-current', String(b.dataset.concept === cid)));
    };
    const fill = () => {
      const s = q.value.trim().toLowerCase();
      list.replaceChildren(...ORDER.filter((cid) => {
        if (!s) return true;
        const c = conceptText(cid, lang);
        return (c.title + ' ' + c.short + ' ' + c.levels.join(' ')).toLowerCase().includes(s);
      }).map((cid) => chip(cid, lang, show)));
    };
    q.addEventListener('input', fill);
    fill();
    dlg.append(H('div', { class: 'nn-b-dh' }, H('div', null, H('h3', null, X.base), H('p', { class: 'tr-note-small' }, X.baseHint)), close),
      H('div', { class: 'nn-b-dbody' }, H('div', { class: 'nn-b-side' }, q, list), view));
    dlg.addEventListener('close', () => dlg.remove());
    root.document.body.append(dlg);
    if (dlg.showModal) dlg.showModal();
    else dlg.setAttribute('open', '');
    show(id && CONCEPTS[id] ? id : ORDER[0]);
    return dlg;
  }

  /** Кнопка «Математическая база» (для панелей). */
  function indexButton(lang, ctx) {
    const b = MC.ui.button(UX(lang).base, { small: true, icon: 'book' });
    b.addEventListener('click', () => openIndex(lang, null, ctx));
    return b;
  }


  /* ------------------------- поэлементные выкладки (more) -------------------------
   * steps(nt, pn, lang) — строители строк «По шагам» для «Подробнее»: каждое число раскладывается на действия,
   * у действий — свои «Подробнее» (знак и модули произведения, экспонента, деление). nt(x, d) — число TeX по языку,
   * pn(x, d) — то же в скобках, если отрицательно. Строка: {tex, c?: [понятия], more?: [строки]} или {text, …}. */
  function steps(nt, pn, lang) {
    const X = UX(lang);
    const sg = (v) => (v < 0 ? '-' : '+');
    /** Произведение a·b с разбором знака и модулей. */
    const prod = (a, b, lhs, d = 4) => {
      const p = a * b;
      const line = { tex: (lhs ? lhs + ' = ' : '') + pn(a, d) + '\\cdot ' + pn(b, d) + ' = ' + nt(p, d) };
      if (a === 0 || b === 0) line.more = [{ text: X.zero }];
      else line.more = [{ text: X.sign('(' + sg(a) + ')\\cdot(' + sg(b) + ') = (' + sg(p) + ')', nt(Math.abs(a), d) + '\\cdot ' + nt(Math.abs(b), d) + ' = ' + nt(Math.abs(p), d)) }];
      return line;
    };
    /** Сумма чисел со знаками. */
    const plus = (vals, d = 4) => vals.map((v, k) => (k === 0 ? nt(v, d) : v < 0 ? ' - ' + nt(-v, d) : ' + ' + nt(v, d))).join('');
    const sumLine = (vals, total, d = 4) => ({ tex: plus(vals, d) + ' = ' + nt(total, d), c: ['sum'] });
    /** Скалярное произведение (и сдвиг): каждое произведение, затем сумма. lhs(j) — подпись слагаемого. */
    const dot = (ws, as, b, lhs) => {
      const ps = ws.map((w, j) => w * as[j]);
      const out = ps.map((_, j) => prod(ws[j], as[j], lhs ? lhs(j) : null));
      const vals = b == null ? ps : ps.concat([b]);
      const tot = vals.reduce((x, v) => x + v, 0);
      if (vals.length > 1) out.push(Object.assign(sumLine(vals, tot), { c: b == null ? ['sum', 'dot'] : ['sum', 'affine'] }));
      return out;
    };
    /** Активация одного нейрона: a = φ(z) по действиям. */
    const act = (A, z, a) => {
      if (A === 'sig') {
        const E = Math.exp(-z);
        return [
          { tex: 'e^{-z} = e^{' + nt(-z) + '} = ' + nt(E), c: ['exp'] },
          { tex: '1 + e^{-z} = 1 + ' + nt(E) + ' = ' + nt(1 + E) },
          { tex: '\\sigma(z) = \\frac{1}{1 + e^{-z}} = \\frac{1}{' + nt(1 + E) + '} = ' + nt(a), c: ['sigmoid'] },
        ];
      }
      if (A === 'tanh') {
        const P = Math.exp(z);
        const Q = Math.exp(-z);
        return [
          { tex: 'e^{z} = e^{' + nt(z) + '} = ' + nt(P), c: ['exp'] },
          { tex: 'e^{-z} = e^{' + nt(-z) + '} = ' + nt(Q), c: ['exp'] },
          { tex: '\\tanh z = \\frac{e^{z} - e^{-z}}{e^{z} + e^{-z}} = \\frac{' + nt(P - Q) + '}{' + nt(P + Q) + '} = ' + nt(a), c: ['tanh'] },
        ];
      }
      if (A === 'relu') return [{ text: '$z = ' + nt(z) + '$ ' + (z > 0 ? X.reluPos : X.reluNeg) + ': $\\max(0,\\ ' + nt(z) + ') = ' + nt(a) + '$.', c: ['relu'] }];
      if (A === 'id') return [{ tex: 'a = \\varphi(z) = z = ' + nt(z), c: ['identity'] }];
      return [];
    };
    /** Производная активации в точке. */
    const dact = (A, z, a, phi) => {
      if (A === 'sig') return [{ tex: "\\sigma'(z) = \\sigma(z)\\bigl(1 - \\sigma(z)\\bigr) = " + nt(a) + '\\cdot(1 - ' + nt(a) + ') = ' + nt(a) + '\\cdot ' + nt(1 - a) + ' = ' + nt(phi), c: ['sigmoid', 'dact'] }];
      if (A === 'tanh') return [{ tex: "\\tanh' z = 1 - \\tanh^2 z = 1 - " + (/10\^/.test(pn(a)) ? '(' + pn(a) + ')' : pn(a)) + '^{2} = 1 - ' + nt(a * a) + ' = ' + nt(phi), c: ['tanh', 'dact'] }];
      if (A === 'relu') return [{ tex: "\\mathrm{ReLU}'(z) = [z > 0] = [\\," + nt(z) + ' > 0\\,] = ' + nt(phi), c: ['relu', 'dact'] }];
      if (A === 'id') return [{ tex: "\\varphi'(z) = 1", c: ['identity', 'dact'] }];
      return [];
    };
    /** Softmax: экспоненты, их сумма, доля класса i. */
    const softmax = (z, i) => {
      const E = z.map(Math.exp);
      const S = E.reduce((x, v) => x + v, 0);
      return z.map((zv, k) => ({ tex: 'e^{z_{' + (k + 1) + '}} = e^{' + nt(zv) + '} = ' + nt(E[k]), c: ['exp'] }))
        .concat([{ tex: '\\sum_k e^{z_k} = ' + plus(E) + ' = ' + nt(S), c: ['sum'] },
          { tex: '\\hat y_{' + (i + 1) + '} = \\frac{' + nt(E[i]) + '}{' + nt(S) + '} = ' + nt(E[i] / S), c: ['softmax'] }]);
    };
    /** Шаг спуска для одного параметра: сдвиг −η·g, затем сложение. */
    const step = (w, eta, g, wnew) => {
      const sh = -eta * g;
      return [
        Object.assign(prod(-eta, g, '-\\eta\\cdot g', 6), { c: ['gdstep'] }),
        { tex: nt(w, 6) + ' + ' + pn(sh, 6) + ' = ' + nt(wnew, 6), c: ['gdstep'] },
      ];
    };
    /** Слагаемое квадратичных потерь: ошибка, квадрат, половина. */
    const mse = (yh, y, d = 4) => {
      const e = yh - y;
      return [
        { tex: '\\hat y - y = ' + nt(yh) + ' - ' + pn(y) + ' = ' + nt(e) },
        Object.assign(prod(e, e, '(\\hat y - y)^{2}'), { c: ['mse'] }),
        { tex: '\\tfrac12\\cdot ' + nt(e * e) + ' = ' + nt(e * e / 2, d), c: ['mse'] },
      ];
    };
    /** Ошибка скрытого нейрона: сумма по связям вверх (со своими произведениями), затем умножение на φ′. */
    const hidden = (ws, ds, phi, back, delta) => [
      { tex: '\\sum_k w_{ki}\\,\\delta_k = ' + ws.map((w, k) => pn(w) + '\\cdot ' + pn(ds[k])).join(' + ') + ' = ' + nt(back), c: ['paths', 'sum'], more: dot(ws, ds, null) },
      Object.assign(prod(back, phi, "\\delta_i = \\Bigl(\\sum_k w_{ki}\\delta_k\\Bigr)\\varphi'(z_i)"), { c: ['delta', 'dact'] }),
    ];
    return { prod, plus, sumLine, dot, act, dact, softmax, step, mse, hidden };
  }

  MC.nnBase = { steps, CONCEPTS, ORDER, LEVELS, SYMBOLS, SYMBOLS_FOR, UI, detect, symbols, conceptText, card, attach, openIndex, indexButton };
})(typeof window !== 'undefined' ? window : globalThis);

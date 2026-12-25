/* Урок 7.83 «Литература» (Куликов, «Алгебра и теория чисел», с. 544):
 * рисунок 1 «Годы изданий» — 28 книг списка на шкале 1936–1980, цвет и форма точки — тема книги
 *   (логика и множества, линейная алгебра, алгебра, теория чисел); выбор темы подсвечивает её книги;
 * рисунок 2 «Что читать к главе» — глава Куликова 1–17 → книги списка с обоснованием и уроки курса по главе.
 * Таблица BOOKS — единственный источник: годы, авторы и названия — по с. 544 (это подписи рисунков, не цитаты:
 * особенности набора — только в цитатах урока),
 * тема, «переводная», «задачник» и главы — по разборам урока (те же главы, что в раскрытиях № 1–28). */
(function () {
  'use strict';
  const F = MC.fig;
  const H = MC.h;
  const S = MC.svg;

  /* n — номер в списке, au — авторы, ti — название, y — год, t — тема, tr — переводная, pb — задачник, ch — главы Куликова */
  const BOOKS = [
    { n: 1, au: 'И. В. Арнольд', ti: 'Теория чисел', y: 1939, t: 'nt', ch: [11, 12] },
    { n: 2, au: 'А. А. Бухштаб', ti: 'Теория чисел', y: 1966, t: 'nt', ch: [11, 12] },
    { n: 3, au: 'И. М. Виноградов', ti: 'Основы теории чисел', y: 1976, t: 'nt', ch: [11, 12] },
    { n: 4, au: 'Б. Л. Ван-дер-Варден', ti: 'Алгебра', y: 1976, t: 'alg', tr: true, ch: [3, 10, 13, 14, 15, 17] },
    { n: 5, au: 'Д. Гейл', ti: 'Теория линейных экономических моделей', y: 1963, t: 'lin', tr: true, ch: [9] },
    { n: 6, au: 'Ж. Дьедонне', ti: 'Линейная алгебра и элементарная геометрия', y: 1972, t: 'lin', tr: true, ch: [7, 8] },
    { n: 7, au: 'И. М. Гельфанд', ti: 'Лекции по линейной алгебре', y: 1966, t: 'lin', ch: [7, 8] },
    { n: 8, au: 'Л. А. Калужнин', ti: 'Введение в общую алгебру', y: 1973, t: 'alg', ch: [2, 3, 10] },
    { n: 9, au: 'М. И. Каргаполов, Ю. И. Мерзляков', ti: 'Основы теории групп', y: 1972, t: 'alg', ch: [10] },
    { n: 10, au: 'А. И. Кострикин', ti: 'Введение в алгебру', y: 1977, t: 'alg', ch: [5, 6, 7, 10, 13, 14] },
    { n: 11, au: 'А. Г. Курош', ti: 'Курс высшей алгебры', y: 1971, t: 'alg', ch: [4, 5, 6, 7, 8, 14, 15, 16] },
    { n: 12, au: 'А. Г. Курош', ti: 'Лекции по общей алгебре', y: 1962, t: 'alg', ch: [3, 10, 13] },
    { n: 13, au: 'И. А. Лавров, Л. Л. Максимова', ti: 'Задачи по теории множеств, математической логике и теории алгоритмов', y: 1975, t: 'logic', pb: true, ch: [1, 2] },
    { n: 14, au: 'А. И. Мальцев', ti: 'Основы линейной алгебры', y: 1970, t: 'lin', ch: [5, 6, 7, 8] },
    { n: 15, au: 'А. И. Мальцев', ti: 'Алгебраические системы', y: 1970, t: 'alg', ch: [3] },
    { n: 16, au: 'А. А. Марков', ti: 'Теория алгоритмов', y: 1954, t: 'logic', ch: [1] },
    { n: 17, au: 'Э. Мендельсон', ti: 'Введение в математическую логику', y: 1971, t: 'logic', tr: true, ch: [1] },
    { n: 18, au: 'П. С. Новиков', ti: 'Элементы математической логики', y: 1973, t: 'logic', ch: [1] },
    { n: 19, au: 'М. М. Постников', ti: 'Теория Галуа', y: 1963, t: 'alg', ch: [16, 17] },
    { n: 20, au: 'И. В. Проскуряков', ti: 'Сборник задач по линейной алгебре', y: 1967, t: 'lin', pb: true, ch: [5, 6, 7, 8] },
    { n: 21, au: 'Е. Слупецкий, Л. Борковский', ti: 'Элементы математической логики и теории множеств', y: 1965, t: 'logic', tr: true, ch: [1, 2] },
    { n: 22, au: 'Р. Р. Столл', ti: 'Множества, логика, аксиоматические теории', y: 1968, t: 'logic', tr: true, ch: [1, 2] },
    { n: 23, au: 'Д. К. Фаддеев, И. С. Соминский', ti: 'Сборник задач по высшей алгебре', y: 1977, t: 'alg', pb: true, ch: [4, 5, 6, 14, 15, 16] },
    { n: 24, au: 'С. Феферман', ti: 'Числовые системы', y: 1971, t: 'alg', tr: true, ch: [4] },
    { n: 25, au: 'Р. Фор, А. Кофман, М. Дени-Папен', ti: 'Современная математика', y: 1966, t: 'logic', tr: true, ch: [2, 3] },
    { n: 26, au: 'Г. Хассе', ti: 'Лекции по теории чисел', y: 1953, t: 'nt', tr: true, ch: [11, 12] },
    { n: 27, au: 'П. Халмош', ti: 'Конечномерные векторные пространства', y: 1963, t: 'lin', tr: true, ch: [7, 8] },
    { n: 28, au: 'М. Холл', ti: 'Комбинаторика', y: 1970, t: 'lin', tr: true, ch: [9] },
  ];
  const TOPICS = ['logic', 'lin', 'alg', 'nt'];
  const COLOR = { logic: 'var(--fg)', lin: 'var(--accent)', alg: 'var(--warm)', nt: 'var(--teal)' };

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Годы изданий: 28 книг списка',
      t2: 'Что читать к главе',
      aria1: 'Шкала годов 1936–1980: каждая книга списка — точка над годом издания',
      all: 'все',
      topic: { logic: 'логика и множества', lin: 'линейная алгебра', alg: 'алгебра', nt: 'теория чисел' },
      topicShort: { logic: 'логика', lin: 'лин. алгебра', alg: 'алгебра', nt: 'теория чисел' },
      rN: 'книг', rFirst: 'самая ранняя', rLast: 'самая новая', rTr: 'переводных',
      allInfo: '28 книг 1939–1977 годов: до 1960 года — 3, в 1960-е — 10, в 1970-е — 15; медиана — 1970 год. Выберите тему или нажмите на точку.',
      topicInfo: (name, k) => name + ': ' + MC.i18n.count(k, { ru: ['книга', 'книги', 'книг'] }) + ' по годам издания.',
      tr: 'переводная', pb: 'задачник',
      toQuote: (n) => 'цитата № ' + n,
      chs: (list) => (list.length > 1 ? 'к главам ' : 'к главе ') + list.join(', '),
      bookAria: (b, topic) => '№ ' + b.n + ', ' + b.au + ', ' + b.y + ', ' + topic,
      chLabel: 'глава',
      aria2: 'Столбики: число книг списка к каждой главе Куликова 1–17',
      barAria: (n, k) => 'Глава ' + n + ': ' + MC.i18n.count(k, { ru: ['книга', 'книги', 'книг'] }),
      rBooks: 'книг', rPb: 'задачников', rTr2: 'переводных',
      chHead: (name, title, p0, p1) => name + ' «' + title + '», с. ' + p0 + '–' + p1,
      lessons: 'Уроки курса: ',
      recs: 'Книги из списка Куликова к этой главе:',
      why: [
        'Учебник теории чисел: делимость и сравнения — темы глав 11–12.',
        'Подробный учебник теории чисел: делимость, цепные дроби, сравнения, первообразные корни и индексы, распределение простых чисел.',
        'Короткая классика теории чисел с вопросами и численными примерами к каждой главе: делимость, сравнения, первообразные корни и индексы.',
        'Классический курс абстрактной алгебры: группы, кольца, полиномы, расширения полей и теория Галуа.',
        'Линейные неравенства, линейное программирование, теоремы двойственности, матричные игры — материал главы 9.',
        'Векторные пространства и скалярное произведение как основа элементарной геометрии.',
        'Короткие лекции: n-мерные и евклидовы пространства, линейные операторы, собственные векторы.',
        'Введение в общую алгебру: множества, отношения, операции, группы.',
        'Монография о группах: подгруппы, смежные классы, нормальные делители, фактор-группы и многое сверх главы 10.',
        'Университетский учебник алгебры: системы уравнений, определители, векторные пространства, группы, кольца, полиномы.',
        'Классический курс высшей алгебры: определители, матрицы, системы, комплексные числа, полиномы и их корни, линейные пространства и операторы.',
        'Лекции по общей алгебре: группы, кольца, решётки, универсальные алгебры.',
        'Задачник: множества, математическая логика, теория алгоритмов — упражнения к главам 1–2.',
        'Учебник линейной алгебры: матрицы, определители, векторные пространства, линейные операторы, евклидовы пространства.',
        'Книга об алгебраических системах — множествах с операциями и отношениями; к § 5 главы 3 (урок 7.17), где Куликов вводит это понятие.',
        'Строгая теория алгоритмов (нормальные алгорифмы Маркова) — за пределами книги Куликова: что такое алгоритм, точно.',
        'Учебник математической логики: исчисление высказываний, исчисление предикатов, формальная арифметика.',
        'Курс математической логики: исчисление высказываний и исчисление предикатов.',
        'Теория Галуа: расширения полей и разрешимость уравнений в радикалах.',
        'Задачник по линейной алгебре: определители, системы, матрицы, векторные пространства, линейные преобразования.',
        'Учебник польских логиков: логика высказываний и предикатов, множества и отношения.',
        'Множества, логика и аксиоматический метод.',
        'Классический задачник по высшей алгебре: комплексные числа, определители, матрицы, системы, полиномы, симметрические функции.',
        'Числовые системы, построенные аксиоматически: от натуральных чисел до комплексных.',
        'Популярное изложение «новой математики»: множества, отношения, алгебраические структуры.',
        'Лекции по теории чисел немецкого алгебраиста Г. Хассе.',
        'Линейная алгебра «без координат»: векторные пространства, линейные операторы, скалярное произведение.',
        'Комбинаторика; симплекс-метод в § 3 главы 9 Куликов излагает по Холлу: «мы следуем Холлу» (урок 7.48).',
      ],
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'Years of publication: the 28 books of the list',
      t2: 'What to read for a chapter',
      aria1: 'Time scale 1936–1980: every book of the list is a dot above its year of publication',
      all: 'all',
      topic: { logic: 'logic and sets', lin: 'linear algebra', alg: 'algebra', nt: 'number theory' },
      topicShort: { logic: 'logic', lin: 'lin. algebra', alg: 'algebra', nt: 'number theory' },
      rN: 'books', rFirst: 'earliest', rLast: 'latest', rTr: 'translated',
      allInfo: '28 books of 1939–1977: before 1960 — 3, in the 1960s — 10, in the 1970s — 15; the median is 1970. Choose a topic or click a dot.',
      topicInfo: (name, k) => name + ': ' + MC.i18n.count(k, { en: ['book', 'books'] }) + ' by year of publication.',
      tr: 'translated', pb: 'problem book',
      toQuote: (n) => 'quote No. ' + n,
      chs: (list) => (list.length > 1 ? 'for chapters ' : 'for chapter ') + list.join(', '),
      bookAria: (b, topic) => 'No. ' + b.n + ', ' + b.au + ', ' + b.y + ', ' + topic,
      chLabel: 'chapter',
      aria2: 'Bars: the number of books of the list for each of Kulikov’s chapters 1–17',
      barAria: (n, k) => 'Chapter ' + n + ': ' + MC.i18n.count(k, { en: ['book', 'books'] }),
      rBooks: 'books', rPb: 'problem books', rTr2: 'translated',
      chHead: (name, title, p0, p1) => name + ' “' + title + '”, pp. ' + p0 + '–' + p1,
      lessons: 'Course lessons: ',
      recs: 'Books from Kulikov’s list for this chapter:',
      why: [
        'A number theory textbook: divisibility and congruences — the topics of chapters 11–12.',
        'A detailed number theory textbook: divisibility, continued fractions, congruences, primitive roots and indices, distribution of primes.',
        'A short classic of number theory with questions and numerical examples for every chapter: divisibility, congruences, primitive roots and indices.',
        'The classical course of abstract algebra: groups, rings, polynomials, field extensions and Galois theory.',
        'Linear inequalities, linear programming, duality theorems, matrix games — the material of chapter 9.',
        'Vector spaces and the scalar product as the basis of elementary geometry.',
        'Short lectures: n-dimensional and Euclidean spaces, linear operators, eigenvectors.',
        'An introduction to general algebra: sets, relations, operations, groups.',
        'A monograph on groups: subgroups, cosets, normal subgroups, quotient groups and much beyond chapter 10.',
        'A university algebra textbook: systems of equations, determinants, vector spaces, groups, rings, polynomials.',
        'The classical course of higher algebra: determinants, matrices, systems, complex numbers, polynomials and their roots, linear spaces and operators.',
        'Lectures on general algebra: groups, rings, lattices, universal algebras.',
        'A problem book: sets, mathematical logic, theory of algorithms — exercises for chapters 1–2.',
        'A linear algebra textbook: matrices, determinants, vector spaces, linear operators, Euclidean spaces.',
        'A book on algebraic systems — sets with operations and relations; for § 5 of chapter 3 (lesson 7.17), where Kulikov introduces the notion.',
        'A rigorous theory of algorithms (Markov normal algorithms) — beyond Kulikov’s book: what an algorithm is, precisely.',
        'A textbook of mathematical logic: propositional calculus, predicate calculus, formal arithmetic.',
        'A course of mathematical logic: propositional and predicate calculus.',
        'Galois theory: field extensions and solvability of equations in radicals.',
        'A linear algebra problem book: determinants, systems, matrices, vector spaces, linear transformations.',
        'A textbook by Polish logicians: propositional and predicate logic, sets and relations.',
        'Sets, logic and the axiomatic method.',
        'The classical problem book in higher algebra: complex numbers, determinants, matrices, systems, polynomials, symmetric functions.',
        'Number systems built axiomatically: from natural to complex numbers.',
        'A popular account of the “new mathematics”: sets, relations, algebraic structures.',
        'Lectures on number theory by the German algebraist H. Hasse.',
        'Linear algebra “without coordinates”: vector spaces, linear operators, scalar product.',
        'Combinatorics; Kulikov presents the simplex method in § 3 of chapter 9 “following Hall” (lesson 7.48).',
      ],
    },
    uz: {
      fig: (n) => n + '-rasm',
      /* авторы и названия — латиницей, чтобы книгу можно было найти, в скобках — перевод названия (как в цитатах урока) */
      books: [
        ['I. V. Arnold', 'Teoriya chisel (Sonlar nazariyasi)'],
        ['A. A. Buxshtab', 'Teoriya chisel (Sonlar nazariyasi)'],
        ['I. M. Vinogradov', 'Osnovi teorii chisel (Sonlar nazariyasi asoslari)'],
        ['B. L. Van-der-Varden', 'Algebra'],
        ['D. Geyl', 'Teoriya lineynix ekonomicheskix modeley (Chiziqli iqtisodiy modellar nazariyasi)'],
        ['J. Dyedonne', 'Lineynaya algebra i elementarnaya geometriya (Chiziqli algebra va elementar geometriya)'],
        ['I. M. Gelfand', 'Leksii po lineynoy algebre (Chiziqli algebradan ma’ruzalar)'],
        ['L. A. Kalujnin', 'Vvedeniye v obshuyu algebru (Umumiy algebraga kirish)'],
        ['M. I. Kargapolov, Yu. I. Merzlyakov', 'Osnovi teorii grupp (Gruppalar nazariyasi asoslari)'],
        ['A. I. Kostrikin', 'Vvedeniye v algebru (Algebraga kirish)'],
        ['A. G. Kurosh', 'Kurs visshey algebri (Oliy algebra kursi)'],
        ['A. G. Kurosh', 'Leksii po obshey algebre (Umumiy algebradan ma’ruzalar)'],
        ['I. A. Lavrov, L. L. Maksimova', 'Zadachi po teorii mnojestv, matematicheskoy logike i teorii algoritmov (To‘plamlar nazariyasi, matematik mantiq va algoritmlar nazariyasidan masalalar)'],
        ['A. I. Malsev', 'Osnovi lineynoy algebri (Chiziqli algebra asoslari)'],
        ['A. I. Malsev', 'Algebraicheskiye sistemi (Algebraik sistemalar)'],
        ['A. A. Markov', 'Teoriya algoritmov (Algoritmlar nazariyasi)'],
        ['E. Mendelson', 'Vvedeniye v matematicheskuyu logiku (Matematik mantiqqa kirish)'],
        ['P. S. Novikov', 'Elementi matematicheskoy logiki (Matematik mantiq elementlari)'],
        ['M. M. Postnikov', 'Teoriya Galua (Galua nazariyasi)'],
        ['I. V. Proskuryakov', 'Sbornik zadach po lineynoy algebre (Chiziqli algebradan masalalar to‘plami)'],
        ['Ye. Slupetskiy, L. Borkovskiy', 'Elementi matematicheskoy logiki i teorii mnojestv (Matematik mantiq va to‘plamlar nazariyasi elementlari)'],
        ['R. R. Stoll', 'Mnojestva, logika, aksiomaticheskiye teorii (To‘plamlar, mantiq, aksiomatik nazariyalar)'],
        ['D. K. Faddeyev, I. S. Sominskiy', 'Sbornik zadach po visshey algebre (Oliy algebradan masalalar to‘plami)'],
        ['S. Feferman', 'Chisloviye sistemi (Son sistemalari)'],
        ['R. For, A. Kofman, M. Deni-Papen', 'Sovremennaya matematika (Zamonaviy matematika)'],
        ['G. Xasse', 'Leksii po teorii chisel (Sonlar nazariyasidan ma’ruzalar)'],
        ['P. Xalmosh', 'Konechnomerniye vektorniye prostranstva (Chekli o‘lchamli vektor fazolar)'],
        ['M. Xoll', 'Kombinatorika'],
      ],
      t1: 'Nashr yillari: ro‘yxatdagi 28 ta kitob',
      t2: 'Bobga nima o‘qish kerak',
      aria1: '1936–1980-yillar shkalasi: ro‘yxatdagi har bir kitob — nashr yili ustidagi belgi',
      all: 'hammasi',
      topic: { logic: 'mantiq va to‘plamlar', lin: 'chiziqli algebra', alg: 'algebra', nt: 'sonlar nazariyasi' },
      topicShort: { logic: 'mantiq', lin: 'chiz. algebra', alg: 'algebra', nt: 'sonlar nazariyasi' },
      rN: 'kitob', rFirst: 'eng eskisi', rLast: 'eng yangisi', rTr: 'tarjima',
      allInfo: '1939–1977-yillardagi 28 ta kitob: 1960-yilgacha — 3, 1960-yillarda — 10, 1970-yillarda — 15; mediana — 1970-yil. Mavzuni tanlang yoki belgini bosing.',
      topicInfo: (name, k) => name + ': ' + k + ' ta kitob nashr yillari bo‘yicha.',
      tr: 'tarjima', pb: 'masalalar to‘plami',
      toQuote: (n) => n + '-iqtibos',
      chs: (list) => list.join(', ') + (list.length > 1 ? '-boblarga' : '-bobga'),
      bookAria: (b, topic) => b.n + '-raqam, ' + b.au + ', ' + b.y + ', ' + topic,
      chLabel: 'bob',
      aria2: 'Ustunlar: Kulikovning 1–17-boblari uchun ro‘yxatdagi kitoblar soni',
      barAria: (n, k) => n + '-bob: ' + k + ' ta kitob',
      rBooks: 'kitob', rPb: 'masalalar to‘plami', rTr2: 'tarjima',
      chHead: (name, title, p0, p1) => name + ' «' + title + '», ' + p0 + '–' + p1 + '-betlar',
      lessons: 'Kurs darslari: ',
      recs: 'Kulikov ro‘yxatidan shu bobga kitoblar:',
      why: [
        'Sonlar nazariyasi darsligi: bo‘linish va taqqoslamalar — 11–12-boblar mavzulari.',
        'Sonlar nazariyasining batafsil darsligi: bo‘linish, zanjir kasrlar, taqqoslamalar, boshlang‘ich ildizlar va indekslar, tub sonlarning taqsimlanishi.',
        'Sonlar nazariyasining qisqa klassikasi, har bir bobga savollar va sonli misollar bilan: bo‘linish, taqqoslamalar, boshlang‘ich ildizlar va indekslar.',
        'Abstrakt algebraning klassik kursi: gruppalar, halqalar, polinomlar, maydon kengaytmalari va Galua nazariyasi.',
        'Chiziqli tengsizliklar, chiziqli dasturlash, ikkilanganlik teoremalari, matritsali o‘yinlar — 9-bob materiali.',
        'Vektor fazolar va skalyar ko‘paytma elementar geometriya asosi sifatida.',
        'Qisqa ma’ruzalar: n o‘lchamli va Yevklid fazolari, chiziqli operatorlar, xos vektorlar.',
        'Umumiy algebraga kirish: to‘plamlar, munosabatlar, amallar, gruppalar.',
        'Gruppalar haqida monografiya: qism gruppalar, qo‘shni sinflar, normal bo‘luvchilar, faktor-gruppalar va 10-bobdan ancha ko‘p narsa.',
        'Universitet algebra darsligi: tenglamalar sistemalari, determinantlar, vektor fazolar, gruppalar, halqalar, polinomlar.',
        'Oliy algebraning klassik kursi: determinantlar, matritsalar, sistemalar, kompleks sonlar, polinomlar va ularning ildizlari, chiziqli fazolar va operatorlar.',
        'Umumiy algebra bo‘yicha ma’ruzalar: gruppalar, halqalar, panjaralar, universal algebralar.',
        'Masalalar to‘plami: to‘plamlar, matematik mantiq, algoritmlar nazariyasi — 1–2-boblarga mashqlar.',
        'Chiziqli algebra darsligi: matritsalar, determinantlar, vektor fazolar, chiziqli operatorlar, Yevklid fazolari.',
        'Algebraik sistemalar — amallar va munosabatlar berilgan to‘plamlar haqidagi kitob; Kulikov bu tushunchani kiritgan 3-bobning 5-§ iga (7.17-dars).',
        'Algoritmlarning qat’iy nazariyasi (Markovning normal algorifmlari) — Kulikov kitobidan tashqarida: algoritm aniq nima.',
        'Matematik mantiq darsligi: mulohazalar hisobi, predikatlar hisobi, formal arifmetika.',
        'Matematik mantiq kursi: mulohazalar va predikatlar hisobi.',
        'Galua nazariyasi: maydon kengaytmalari va tenglamalarning radikallarda yechiluvchanligi.',
        'Chiziqli algebra bo‘yicha masalalar to‘plami: determinantlar, sistemalar, matritsalar, vektor fazolar, chiziqli almashtirishlar.',
        'Polyak mantiqchilarining darsligi: mulohazalar va predikatlar mantiqi, to‘plamlar va munosabatlar.',
        'To‘plamlar, mantiq va aksiomatik usul.',
        'Oliy algebra bo‘yicha klassik masalalar to‘plami: kompleks sonlar, determinantlar, matritsalar, sistemalar, polinomlar, simmetrik funksiyalar.',
        'Aksiomatik qurilgan son sistemalari: natural sonlardan kompleks sonlargacha.',
        '«Yangi matematika»ning ommabop bayoni: to‘plamlar, munosabatlar, algebraik strukturalar.',
        'Nemis algebraisti G. Xassening sonlar nazariyasidan ma’ruzalari.',
        '«Koordinatasiz» chiziqli algebra: vektor fazolar, chiziqli operatorlar, skalyar ko‘paytma.',
        'Kombinatorika; 9-bobning 3-§ ida Kulikov simpleks usulni Xoll bo‘yicha bayon qiladi: «biz Xollga ergashamiz» (7.48-dars).',
      ],
    },
  });
  if (T.books) BOOKS.forEach((b, i) => { [b.au, b.ti] = T.books[i]; });

  const width = (fig) => MC.util.clamp(Math.round(fig.plot.clientWidth || 720), 300, 720);
  function onResize(fn) {
    let rt = 0;
    let last = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(() => {
        const w = window.innerWidth;
        if (w !== last) {
          last = w;
          fn();
        }
      }, 120);
    });
  }
  const root = () => (MC.page && MC.page.rootPath ? MC.page.rootPath() : '../../');
  const quoteLink = (n) => H('a', { href: '#s' + n }, T.toQuote(n));

  /** Значок темы: логика — круг, линейная алгебра — квадрат, алгебра — ромб, теория чисел — треугольник. */
  function mark(t, x, y, r) {
    const c = COLOR[t];
    let el;
    if (t === 'logic') el = S('circle', { cx: x, cy: y, r });
    else if (t === 'lin') el = S('rect', { x: x - r * 0.88, y: y - r * 0.88, width: r * 1.76, height: r * 1.76 });
    else if (t === 'alg') el = S('polygon', { points: [[x, y - r * 1.15], [x + r * 1.15, y], [x, y + r * 1.15], [x - r * 1.15, y]].map((p) => p.join(',')).join(' ') });
    else el = S('polygon', { points: [[x, y - r * 1.15], [x + r * 1.05, y + r * 0.8], [x - r * 1.05, y + r * 0.8]].map((p) => p.join(',')).join(' ') });
    el.style.fill = c;
    el.style.stroke = 'var(--card)';
    el.style.strokeWidth = '1.5';
    return el;
  }
  function legendIcon(t) {
    const svg = S('svg', { width: 14, height: 14, viewBox: '0 0 14 14', 'aria-hidden': 'true' });
    svg.appendChild(mark(t, 7, 7, 5));
    svg.style.verticalAlign = '-2px';
    svg.style.marginRight = '5px';
    return svg;
  }
  function entry(b) {
    const tags = [b.tr ? T.tr : '', b.pb ? T.pb : ''].filter(Boolean);
    return [b.y + ' — № ' + b.n + ' ' + b.au + '. ' + b.ti + (tags.length ? ' (' + tags.join(', ') + ')' : '') + ' · ', quoteLink(b.n)];
  }

  /* ------------------- Рисунок 1: годы изданий ------------------- */
  MC.widget('littimeline', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let topic = 'all';
    let sel = null;
    const seg = F.seg([{ value: 'all', label: T.all }, ...TOPICS.map((t) => ({ value: t, label: T.topicShort[t] }))], topic, (v) => {
      topic = v;
      sel = null;
      draw();
    });
    fig.controls.append(seg.el);
    const legend = H('div', { class: 'lt-legend' });
    legend.style.cssText = 'display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: 13px; color: var(--fg3);';
    for (const t of TOPICS) legend.append(H('span', null, legendIcon(t), T.topic[t]));
    fig.plot.after(legend);
    const ro = F.readout(fig.readout, [
      { key: 'n', label: T.rN },
      { key: 'first', label: T.rFirst },
      { key: 'last', label: T.rLast },
      { key: 'tr', label: T.rTr },
    ]);
    const info = H('div', { class: 'fig-note', 'aria-live': 'polite' });
    fig.note.replaceWith(info);
    const Y0 = 1936;
    const Y1 = 1980;

    function draw() {
      const focusKey = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-key');
      const W = width(fig);
      const pad = 14;
      const r = W < 480 ? 6 : 8;
      const sx = (y) => pad + ((y - Y0) / (Y1 - Y0)) * (W - 2 * pad);
      // укладка без наложений: каждая точка — как можно ниже над осью
      const placed = [];
      const sorted = BOOKS.slice().sort((a, b) => a.y - b.y || a.n - b.n);
      for (const b of sorted) {
        const x = sx(b.y);
        let h = r;
        for (;;) {
          const hit = placed.some((p) => Math.hypot(p.x - x, p.h - h) < 2 * r + 2);
          if (!hit) break;
          h += 1;
        }
        placed.push({ b, x, h });
      }
      const top = Math.max(...placed.map((p) => p.h)) + r + 8;
      const axisY = top;
      const Hh = axisY + 30;
      const svg = S('svg', { viewBox: '0 0 ' + W + ' ' + Hh, class: 'pl', role: 'group', 'aria-label': T.aria1 });
      svg.appendChild(S('line', { class: 'axis', x1: pad, y1: axisY, x2: W - pad, y2: axisY }));
      const step = W < 480 ? 10 : 5;
      for (let y = 1940; y <= Y1; y += 5) {
        svg.appendChild(S('line', { class: 'axis', x1: sx(y), y1: axisY, x2: sx(y), y2: axisY + (y % 10 ? 4 : 7) }));
        if (y % step === 0) {
          const t = S('text', { class: 'tick-label', x: sx(y), y: axisY + 21, 'text-anchor': 'middle' }, String(y));
          t.style.fontSize = '12px';
          t.style.fill = 'var(--fg3)';
          svg.appendChild(t);
        }
      }
      for (const p of placed) {
        const on = topic === 'all' || p.b.t === topic;
        const g = S('g', { tabindex: '0', role: 'button', 'aria-pressed': String(sel === p.b.n), 'aria-label': T.bookAria(p.b, T.topic[p.b.t]), 'data-key': 'b' + p.b.n });
        g.style.cursor = 'pointer';
        g.style.opacity = on || sel === p.b.n ? '1' : '0.18';
        const m = mark(p.b.t, p.x, axisY - p.h, sel === p.b.n ? r + 2 : r);
        if (sel === p.b.n) {
          m.style.stroke = 'var(--fg)';
          m.style.strokeWidth = '2';
        }
        g.appendChild(S('title', null, '№ ' + p.b.n + ' · ' + p.b.au + ' · ' + p.b.y));
        g.appendChild(m);
        const pick = () => {
          sel = sel === p.b.n ? null : p.b.n;
          draw();
        };
        g.addEventListener('click', pick);
        g.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            pick();
          }
        });
        svg.appendChild(g);
      }
      fig.plot.replaceChildren(svg);
      if (focusKey) {
        const g = svg.querySelector('[data-key="' + focusKey + '"]');
        if (g) g.focus({ preventScroll: true });
      }

      const scope = BOOKS.filter((b) => topic === 'all' || b.t === topic).sort((a, b) => a.y - b.y || a.n - b.n);
      ro.set('n', String(scope.length), 'accent');
      ro.set('first', String(scope[0].y));
      ro.set('last', String(scope[scope.length - 1].y));
      ro.set('tr', String(scope.filter((b) => b.tr).length));
      info.replaceChildren();
      if (sel) {
        const b = BOOKS.find((x) => x.n === sel);
        info.append(H('span', null, legendIcon(b.t), T.topic[b.t] + ' · '), ...entry(b), ' · ' + T.chs(b.ch) + '. ' + T.why[b.n - 1]);
      } else if (topic === 'all') {
        info.append(T.allInfo);
      } else {
        info.append(T.topicInfo(T.topic[topic], scope.length));
        const ul = H('ul');
        ul.style.margin = '6px 0 0';
        for (const b of scope) ul.append(H('li', null, ...entry(b)));
        info.append(ul);
      }
    }
    draw();
    onResize(draw);
  });

  /* ------------------- Рисунок 2: что читать к главе ------------------- */
  function chapterData() {
    const toc = MC.course.bookToc('kulikov');
    if (!toc) return null;
    const end = toc.back.length ? toc.back[0].page - 1 : null;
    return toc.chapters.map((c, i, arr) => {
      const p0 = c.paragraphs[0].page;
      const p1 = i < arr.length - 1 ? arr[i + 1].paragraphs[0].page - 1 : end;
      const ls = [];
      for (const p of c.paragraphs) {
        if (p.lesson && p.lesson.status === 'ready') ls.push(p.lesson);
        for (const e of p.extras) if (e.status === 'ready') ls.push(e);
      }
      return { n: c.n, name: c.name, title: c.title, p0, p1, lessons: ls };
    });
  }

  MC.widget('litbychapter', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    const data = chapterData();
    if (!data) return;
    let ch = MC.util.clamp(cfg.ch || 9, 1, 17);
    const sl = F.slider({ label: T.chLabel, min: 1, max: 17, step: 1, value: ch, fmt: (v) => String(Math.round(v)), oninput: (v) => {
      ch = Math.round(v);
      draw();
    } });
    fig.controls.append(sl.el);
    const ro = F.readout(fig.readout, [
      { key: 'n', label: T.rBooks },
      { key: 'pb', label: T.rPb },
      { key: 'tr', label: T.rTr2 },
    ]);
    const info = H('div', { class: 'fig-note', 'aria-live': 'polite' });
    fig.note.replaceWith(info);
    const counts = data.map((c) => BOOKS.filter((b) => b.ch.includes(c.n)).length);
    const maxC = Math.max(...counts);

    /** Столбики: сколько книг списка подходит к каждой главе; выбранная глава — синяя, щелчок выбирает главу. */
    function bars() {
      const focusKey = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-key');
      const W = width(fig);
      const pad = 4;
      const top = 20;
      const hMax = W < 480 ? 70 : 90;
      const Hh = top + hMax + 24;
      const bw = (W - 2 * pad) / data.length;
      const svg = S('svg', { viewBox: '0 0 ' + W + ' ' + Hh, class: 'pl', role: 'group', 'aria-label': T.aria2 });
      svg.appendChild(S('line', { class: 'axis', x1: pad, y1: top + hMax, x2: W - pad, y2: top + hMax }));
      data.forEach((c, i) => {
        const on = c.n === ch;
        const h = (counts[i] / maxC) * hMax;
        const x = pad + i * bw;
        const g = S('g', { tabindex: '0', role: 'button', 'aria-pressed': String(on), 'aria-label': T.barAria(c.n, counts[i]), 'data-key': 'c' + c.n });
        g.style.cursor = 'pointer';
        g.appendChild(S('rect', { x: x, y: top - 18, width: bw, height: hMax + 42, fill: 'transparent' }));
        const r = S('rect', { x: x + bw * 0.15, y: top + hMax - h, width: bw * 0.7, height: h, rx: 2 });
        r.style.fill = on ? 'var(--accent)' : 'var(--curve)';
        g.appendChild(r);
        const v = S('text', { x: x + bw / 2, y: top + hMax - h - 5, 'text-anchor': 'middle' }, String(counts[i]));
        v.style.fontSize = '12px';
        v.style.fill = on ? 'var(--accent)' : 'var(--fg3)';
        g.appendChild(v);
        const lab = S('text', { x: x + bw / 2, y: top + hMax + 17, 'text-anchor': 'middle' }, String(c.n));
        lab.style.fontSize = '12px';
        lab.style.fill = on ? 'var(--accent)' : 'var(--fg3)';
        if (on) lab.style.fontWeight = '600';
        g.appendChild(lab);
        const pick = () => {
          ch = c.n;
          sl.set(ch);
          draw();
        };
        g.addEventListener('click', pick);
        g.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            pick();
          }
        });
        svg.appendChild(g);
      });
      fig.plot.replaceChildren(svg);
      if (focusKey) {
        const g = svg.querySelector('[data-key="' + focusKey + '"]');
        if (g) g.focus({ preventScroll: true });
      }
    }

    function draw() {
      bars();
      const c = data.find((x) => x.n === ch);
      const recs = BOOKS.filter((b) => b.ch.includes(ch));
      ro.set('n', String(recs.length), 'accent');
      ro.set('pb', String(recs.filter((b) => b.pb).length));
      ro.set('tr', String(recs.filter((b) => b.tr).length));
      info.replaceChildren();
      info.append(H('p', { style: 'margin: 0; color: var(--fg); font-weight: 500;' }, T.chHead(c.name, c.title, c.p0, c.p1)));
      const lp = H('p', { style: 'margin: 4px 0 0;' }, T.lessons);
      c.lessons.forEach((l, i) => lp.append(i ? ', ' : '', H('a', { href: MC.course.href(l.id, root()) }, l.id)));
      info.append(lp);
      info.append(H('p', { style: 'margin: 10px 0 0;' }, T.recs));
      const ul = H('ul');
      ul.style.margin = '4px 0 0';
      for (const b of recs.slice().sort((a, b2) => a.n - b2.n)) {
        const tags = [b.tr ? T.tr : '', b.pb ? T.pb : ''].filter(Boolean);
        ul.append(H('li', null, legendIcon(b.t), H('b', null, '№ ' + b.n + ' '), b.au + '. ' + b.ti + ' (' + b.y + (tags.length ? '; ' + tags.join(', ') : '') + '). ' + T.why[b.n - 1] + ' · ', quoteLink(b.n)));
      }
      info.append(ul);
    }
    draw();
    onResize(bars);
  });
})();

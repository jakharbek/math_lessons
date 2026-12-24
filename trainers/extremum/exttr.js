/* =====================================================================================
 * Тренажёр «Экстремумы» (trainers/extremum): экземпляр ядра тренажёров с десятью форматами.
 *
 *   MC.extTrainer._pure = MC.bpTrainer.make({...}) — то же ядро, что у остальных тренажёров на app.js; форматы — MC.nnArch.plot,
 *   crit, kink, second, seg, line, param, opt, two, lagr (extremum.js, движок — engine.js, тексты — steptext.js, help.js и
 *   texts.js). Здесь — схема ответа ИИ, системная инструкция и запрос. Данные любой задачи модель присылает в одном поле ex:
 *   лишние для формата поля пустые.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const X = MC.extTexts;
  const { KINDS, LIM: L } = MC.extremum;
  const str = { type: 'string' };
  const nm = { type: 'number' };
  const arr = (items) => ({ type: 'array', items });
  const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
  const SCHEMA = obj({
    problems: arr(obj({
      kind: { type: 'string', enum: KINDS }, level: { type: 'integer', enum: [1, 2, 3] }, title: str, story: str, idea: str,
      ex: obj({ pts: arr(str), f: str, a: str, b: str, set: str, conds: arr(str), q: str, y: str, goal: { type: 'string', enum: ['max', 'min', ''] }, g: str, c: str }),
      answers: obj({ out: nm, grad: arr(nm) }),
    })),
  });

  const SYSTEM = X.split({ s: [
    [
      'Ты составляешь задачи для тренажёра «Экстремумы» курса «Математика по косточкам». Ученик решает их вручную: производная, критические точки, знаки, тип, локальные и глобальные максимумы и минимумы. Ответ — только JSON по схеме, без пояснений.',
      'Данные задачи — в объекте ex. Заполняй только поля своего формата, остальные оставь пустыми: "" или [].',
      'Запись формул: x^2, sqrt(x+1), cbrt(x), abs(x), exp(x) или e^x, ln(x), sin, cos, arctan, pi; умножение — *. Числа — строки: "2", "-1/2", "pi/2", "inf", "-inf".',
      'kind = plot — ex.pts: ' + L.nodes[0] + '–' + L.nodes[1] + ' вершин ломаной "x; y" слева направо. Соседние высоты различаются.',
      'kind = crit — ex.f: функция от x, у которой 1–' + L.pts + ' критические точки и в каждой существует производная. Хорошо, если среди них бывает точка без экстремума.',
      'kind = kink — ex.f: с модулем или кубическим корнем, чтобы хотя бы в одной точке производной не было, а функция была определена.',
      'kind = second — ex.f: гладкая функция с 1–' + L.pts + ' критическими точками. На уровнях 2 и 3 можно взять точку, где вторая производная равна нулю.',
      'kind = seg — ex.f и концы отрезка ex.a < ex.b: на нём функция непрерывна.',
      'kind = line — ex.f и ex.set: "(0; inf)", "[0; 3)", "(-inf; inf)". Хотя бы один конец не входит; у открытых концов есть предел, конечный или бесконечный.',
      'kind = param — ex.f от x с буквами a и b, входящими линейно; ex.conds: "x0" (в точке экстремум) или "x0; y0" (экстремум, равный y0). Точка даёт одно уравнение, точка со значением — два; уравнений столько же, сколько букв.',
      'kind = opt — текстовая задача. ex.q — величина Q от x и y, ex.y — связь y через x, ex.a и ex.b — границы для x, ex.goal — "max" или "min". Лучшая точка одна и лежит внутри. В story объясни словами, что такое x, y и Q, и дай все числа, но не формулы связи.',
      'kind = two — ex.f от x и y: 1–' + L.pts + ' критические точки, в каждой определитель матрицы Гессе не ноль.',
      'kind = lagr — ex.f и ex.g от x и y, ex.c — число: экстремум f на линии g = c. Не больше ' + L.pts + ' точек.',
      'Числа бери небольшие, корни уравнений — целые или простые: считают вручную. Уровень 1 — один приём; уровень 2 — дробь, экспонента, лишний корень; уровень 3 — несколько приёмов и ловушка.',
      'answers — твои ответы, тренажёр сверит их со своим расчётом. out: plot, seg — наибольшее значение; line — верхняя граница (бесконечна — 0); crit, kink, second, two — значение в первом экстремуме слева (нет экстремумов — 0); param — число a; opt — лучшее Q; lagr — условный максимум, а если его нет — минимум. grad — [].',
      'title — короткое название (до 60 символов, без формул), story — 0–3 предложения контекста, idea — одна фраза: чему учит задача. Не пиши ответы в title, story и idea. Формулы в тексте — в $…$ (TeX).',
    ].join('\n'),
    [
      'You write problems for the “Extrema” practice page of the course “Math, bone by bone”. The student solves them by hand: the derivative, critical points, signs, types, local and global maxima and minima. Reply with JSON per the schema only, no explanations.',
      'The data of a problem are in the object ex. Fill only the fields of the chosen format and leave the others empty: "" or [].',
      'Notation: x^2, sqrt(x+1), cbrt(x), abs(x), exp(x) or e^x, ln(x), sin, cos, arctan, pi; multiplication is *. Numbers are strings: "2", "-1/2", "pi/2", "inf", "-inf".',
      'kind = plot — ex.pts: ' + L.nodes[0] + '–' + L.nodes[1] + ' vertices "x; y" of a polyline from left to right. Neighbouring heights differ.',
      'kind = crit — ex.f: a function of x with 1–' + L.pts + ' critical points, the derivative exists at each of them. It is good if a point without an extremum is sometimes among them.',
      'kind = kink — ex.f with an absolute value or a cube root, so that at least at one point there is no derivative while the function is defined.',
      'kind = second — ex.f: a smooth function with 1–' + L.pts + ' critical points. At levels 2 and 3 a point with a zero second derivative is allowed.',
      'kind = seg — ex.f and the ends of the segment ex.a < ex.b: the function is continuous on it.',
      'kind = line — ex.f and ex.set: "(0; inf)", "[0; 3)", "(-inf; inf)". At least one end is excluded; at the open ends there is a limit, finite or infinite.',
      'kind = param — ex.f in x with the letters a and b entering linearly; ex.conds: "x0" (an extremum at the point) or "x0; y0" (an extremum equal to y0). A point gives one equation, a point with a value gives two; there are as many equations as letters.',
      'kind = opt — a word problem. ex.q is the quantity Q in x and y, ex.y is y through x, ex.a and ex.b are the bounds for x, ex.goal is "max" or "min". There is one best point and it lies inside. In story explain in words what x, y and Q are and give all numbers, but not the linking formula.',
      'kind = two — ex.f in x and y: 1–' + L.pts + ' critical points, the determinant of the Hessian is not zero at each.',
      'kind = lagr — ex.f and ex.g in x and y, ex.c is a number: the extremum of f on the line g = c. At most ' + L.pts + ' points.',
      'Take small numbers and whole or simple roots: everything is computed by hand. Level 1 — one technique; level 2 — a fraction, an exponential, an extra root; level 3 — several techniques and a trap.',
      'answers are your own answers; the trainer checks them against its computation. out: plot, seg — the greatest value; line — the upper bound (0 if infinite); crit, kink, second, two — the value at the first extremum from the left (0 if none); param — the number a; opt — the best Q; lagr — the constrained maximum or, if there is none, the minimum. grad is [].',
      'title — a short name (up to 60 characters, no formulas), story — 0–3 sentences of context, idea — one sentence on what the problem teaches. Do not put answers into title, story or idea. Formulas in text go in $…$ (TeX).',
    ].join('\n'),
    [
      'Sen «Matematika: mayda detallarigacha» kursining «Ekstremumlar» mashqi uchun masalalar tuzasan. O‘quvchi ularni qo‘lda yechadi: hosila, kritik nuqtalar, ishoralar, tur, lokal va global maksimum va minimumlar. Javob — faqat sxema bo‘yicha JSON, izohlarsiz.',
      'Masala ma’lumotlari — ex obyektida. Faqat o‘z formatingning maydonlarini to‘ldir, qolganlarini bo‘sh qoldir: "" yoki [].',
      'Yozuv: x^2, sqrt(x+1), cbrt(x), abs(x), exp(x) yoki e^x, ln(x), sin, cos, arctan, pi; ko‘paytirish — *. Sonlar — satr: "2", "-1/2", "pi/2", "inf", "-inf".',
      'kind = plot — ex.pts: siniq chiziqning chapdan o‘ngga ' + L.nodes[0] + '–' + L.nodes[1] + ' ta "x; y" uchi. Qo‘shni balandliklar har xil.',
      'kind = crit — ex.f: 1–' + L.pts + ' kritik nuqtali x funksiyasi, har birida hosila mavjud. Ular orasida ba’zan ekstremumsiz nuqta bo‘lsa yaxshi.',
      'kind = kink — modul yoki kub ildizli ex.f: kamida bitta nuqtada hosila yo‘q, funksiya esa aniqlangan.',
      'kind = second — ex.f: 1–' + L.pts + ' kritik nuqtali silliq funksiya. 2- va 3-darajada ikkinchi hosilasi nol bo‘lgan nuqta mumkin.',
      'kind = seg — ex.f va kesma uchlari ex.a < ex.b: unda funksiya uzluksiz.',
      'kind = line — ex.f va ex.set: "(0; inf)", "[0; 3)", "(-inf; inf)". Kamida bitta uchi kirmaydi; ochiq uchlarda chekli yoki cheksiz limit bor.',
      'kind = param — a va b harflari chiziqli kirgan x funksiyasi ex.f; ex.conds: "x0" (nuqtada ekstremum) yoki "x0; y0" (y0 ga teng ekstremum). Nuqta bitta, qiymatli nuqta ikkita tenglama beradi; tenglamalar soni harflar soniga teng.',
      'kind = opt — matnli masala. ex.q — x va y ga bog‘liq Q kattalik, ex.y — y ning x orqali ifodasi, ex.a va ex.b — x chegaralari, ex.goal — "max" yoki "min". Eng yaxshi nuqta bitta va ichkarida. story da x, y va Q nimaligini so‘z bilan tushuntir va barcha sonlarni ber, lekin bog‘lovchi formulani yozma.',
      'kind = two — x va y li ex.f: 1–' + L.pts + ' kritik nuqta, har birida Gesse matritsasi determinanti noldan farqli.',
      'kind = lagr — x va y li ex.f va ex.g, ex.c — son: f ning g = c chiziqdagi ekstremumi. Ko‘pi bilan ' + L.pts + ' nuqta.',
      'Kichik sonlar ol, tenglama ildizlari butun yoki oddiy bo‘lsin: qo‘lda hisoblanadi. 1-daraja — bitta usul; 2-daraja — kasr, eksponenta, ortiqcha ildiz; 3-daraja — bir necha usul va tuzoq.',
      'answers — sening javoblaring, mashq ularni o‘z hisobi bilan solishtiradi. out: plot, seg — eng katta qiymat; line — yuqori chegara (cheksiz bo‘lsa 0); crit, kink, second, two — chapdan birinchi ekstremumdagi qiymat (bo‘lmasa 0); param — a soni; opt — eng yaxshi Q; lagr — shartli maksimum, u bo‘lmasa minimum. grad — [].',
      'title — qisqa nom (60 belgigacha, formulasiz), story — 0–3 gapli kontekst, idea — bitta gap: masala nimaga o‘rgatadi. title, story va idea ga javoblarni yozma. Matndagi formulalar — $…$ ichida (TeX).',
    ].join('\n'),
  ] });
  const REQ = {
    ru: {
      head: (n) => 'Составь ' + n + ' ' + (n === 1 ? 'задачу' : n < 5 ? 'задачи' : 'задач') + ' для тренажёра «Экстремумы».',
      level: (lv, d) => 'Уровень ' + lv + ': ' + d, kinds: 'Форматы (распредели задачи между ними): ', wishes: 'Пожелания ученика: ',
      similar: () => 'Сделай задачу на тот же приём, что эта, но с другой функцией и числами: ', repair: (list) => 'Тренажёр нашёл ошибки в задачах:\n' + list + '\nИсправь эти задачи (остальные оставь как есть) и пришли все задачи заново по той же схеме.',
    },
    en: {
      head: (n) => 'Write ' + n + ' problem' + (n === 1 ? '' : 's') + ' for the “Extrema” practice page.',
      level: (lv, d) => 'Level ' + lv + ': ' + d, kinds: 'Formats (spread the problems among them): ', wishes: 'Student’s wishes: ',
      similar: () => 'Make a problem on the same technique as this one, but with another function and other numbers: ', repair: (list) => 'The trainer found errors in the problems:\n' + list + '\nFix these problems (keep the others as they are) and send all the problems again by the same schema.',
    },
    uz: {
      head: (n) => '«Ekstremumlar» mashqi uchun ' + n + ' ta masala tuz.',
      level: (lv, d) => lv + '-daraja: ' + d, kinds: 'Formatlar (masalalarni ular orasida taqsimla): ', wishes: 'O‘quvchining istaklari: ',
      similar: () => 'Shu masaladagi usulga, lekin boshqa funksiya va sonli masala tuz: ', repair: (list) => 'Mashq masalalarda xatolar topdi:\n' + list + '\nShu masalalarni tuzat (qolganlarini o‘zgartirma) va barcha masalalarni o‘sha sxema bo‘yicha qaytadan yubor.',
    },
  };
  const arch = {};
  KINDS.forEach((k) => { arch[k] = MC.nnArch[k]; });
  MC.extTrainer = MC.extTrainer || {};
  MC.extTrainer._pure = MC.bpTrainer.make({
    id: 'extremum', kinds: KINDS, arch, tables: X.tables, cats: X.CATS, schema: SCHEMA, system: { ru: SYSTEM.ru.s, en: SYSTEM.en.s, uz: SYSTEM.uz.s }, req: REQ,
    defaultOrder: { level: 1, kinds: ['plot', 'crit', 'seg'], count: 3, wishes: '', custom: null },
    bank: () => MC.extremumBank || [], shareTag: 'extremum', relTol: 0, approx: true, backupFormat: 'mc-extremum-trainer-backup',
  });
})(typeof window !== 'undefined' ? window : globalThis);

/* =====================================================================================
 * Тренажёр «Предел» (trainers/limit): экземпляр ядра тренажёров с двенадцатью форматами.
 *
 *   MC.limitTrainer._pure = MC.bpTrainer.make({...}) — то же ядро, что у остальных тренажёров на app.js; форматы — MC.nnArch.look,
 *   algebra, sides, infty, trig, expo, lhop, eps, seq, dq, path, squeeze (limit.js, движок — series.js, тексты — steptext.js,
 *   help.js и texts.js). Здесь — схема ответа ИИ, системная инструкция и запрос. Данные любой задачи модель присылает в одном
 *   поле lim: лишние для формата поля пустые.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const X = MC.limitTexts;
  const L = MC.limit.LIM;
  const str = { type: 'string' };
  const nm = { type: 'number' };
  const arr = (items) => ({ type: 'array', items });
  const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
  const SCHEMA = obj({
    problems: arr(obj({
      kind: { type: 'string', enum: MC.limit.KINDS }, level: { type: 'integer', enum: [1, 2, 3] }, title: str, story: str, idea: str,
      lim: obj({ f: str, a: str, l: str, r: str, c: str, base: str, pow: str, eps: nm, paths: arr(str), m: str, g: str, lo: nm, hi: nm }),
      answers: obj({ out: nm, grad: arr(nm) }),
    })),
  });

  const SYSTEM = X.split({ s: [
    [
      'Ты составляешь задачи для тренажёра «Предел» курса «Математика по косточкам». Ученик решает их вручную: вид неопределённости, преобразование, предел, проверка числом. Ответ — только JSON по схеме, без пояснений.',
      'Данные задачи — в объекте lim. Заполняй только поля своего формата, остальные оставь пустыми: "", 0, [].',
      'Запись формул: x^2, sqrt(x+1), cbrt(x), abs(x), exp(x) или e^x, ln(x), sin, cos, tan, arctan, pi; умножение — *. Точка a — строка: "2", "-1", "1/2", "pi/2", "inf", "-inf"; односторонняя — "0+".',
      'kind = look — lim.f и конечная точка a: функция определена при a ± 0,1, a ± 0,01, a ± 0,001 (в самой точке — не обязательно).',
      'kind = algebra — lim.f — дробь с видом 0/0 в точке a: два многочлена либо разность (сумма) с одним или двумя квадратными корнями с одной стороны и многочлен с другой. Предел конечен.',
      'kind = sides — кусочная функция: lim.l при x < a, lim.r при x > a, lim.c — значение в точке ("" — не определена). Или найти k: буква k линейно входит ровно в одну из формул l, r, а c пусто.',
      'kind = infty — lim.f и a = "inf" или "-inf": дробь вида ∞/∞ из многочленов и корней либо разность ∞ − ∞ с квадратным корнем.',
      'kind = trig — lim.f при x → 0 (a не нужна): произведение и частное до четырёх множителей вида sin(3*x), 1-cos(x), ln(1+2*x), exp(x)-1, sqrt(1+x)-1, tan(x)-sin(x), степени x; вид 0/0.',
      'kind = expo — lim.base, lim.pow и a: основание стремится к 1, показатель — к бесконечности, предел произведения (base − 1)·pow — число по модулю не больше 8.',
      'kind = lhop — lim.f — дробь и точка a: не больше ' + L.rounds + ' шагов правила Лопиталя. На уровне 3 можно дать ловушку: дробь без неопределённости.',
      'kind = eps — lim.f — многочлен первой или второй степени, a — число, lim.eps от ' + L.eps[0] + ' до ' + L.eps[1] + '; график выходит из полосы L ± eps с обеих сторон.',
      'kind = seq — lim.f — формула a_n от n (n = 1, 2, …), можно (-1)^n; lim.eps такое, что номер N не больше ' + L.N + '.',
      'kind = dq — lim.f — многочлен, дробь из многочленов или корень из многочлена, a — точка, где функция определена.',
      'kind = path — lim.f от x и y с пределом в (0; 0), lim.paths — 2–' + L.paths + ' пути "t; t^2" (x(t); y(t) → 0). Если предела нет, пути должны это показать.',
      'kind = squeeze — lim.m стремится к нулю в точке a, lim.g колеблется ровно от lim.lo до lim.hi (например, sin(1/x), от −1 до 1). Если m меняет знак около a, то lo = −hi.',
      'Числа берите небольшие: их считают вручную. Уровень 1 — один приём; уровень 2 — корни, эквивалентные с коэффициентом, два шага; уровень 3 — несколько приёмов и ловушки.',
      'answers — твои ответы, тренажёр сверит их со своим расчётом: out — предел (если он бесконечен или не существует, запиши 0), grad — [].',
      'title — короткое название (до 60 символов, без формул), story — 0–2 предложения контекста, idea — одна фраза: чему учит задача. Не пиши ответы в title, story и idea. Формулы в тексте — в $…$ (TeX).',
    ].join('\n'),
    [
      'You write problems for the “Limit” practice page of the course “Math, bone by bone”. The student solves them by hand: the indeterminate form, the transformation, the limit, a numerical check. Reply with JSON per the schema only, no explanations.',
      'The data of a problem are in the object lim. Fill only the fields of the chosen format and leave the others empty: "", 0, [].',
      'Notation: x^2, sqrt(x+1), cbrt(x), abs(x), exp(x) or e^x, ln(x), sin, cos, tan, arctan, pi; multiplication is *. The point a is a string: "2", "-1", "1/2", "pi/2", "inf", "-inf"; a one-sided one is "0+".',
      'kind = look — lim.f and a finite point a: the function is defined at a ± 0.1, a ± 0.01, a ± 0.001 (not necessarily at the point itself).',
      'kind = algebra — lim.f is a fraction of the form 0/0 at a: two polynomials, or a difference (sum) with one or two square roots on one side and a polynomial on the other. The limit is finite.',
      'kind = sides — a piecewise function: lim.l for x < a, lim.r for x > a, lim.c is the value at the point ("" — undefined). Or find k: the letter k enters exactly one of the formulas l, r linearly, and c is empty.',
      'kind = infty — lim.f and a = "inf" or "-inf": a fraction ∞/∞ made of polynomials and roots, or a difference ∞ − ∞ with a square root.',
      'kind = trig — lim.f as x → 0 (a is not needed): a product and quotient of up to four factors like sin(3*x), 1-cos(x), ln(1+2*x), exp(x)-1, sqrt(1+x)-1, tan(x)-sin(x), powers of x; the form is 0/0.',
      'kind = expo — lim.base, lim.pow and a: the base tends to 1, the exponent to infinity, the limit of (base − 1)·pow is a number of absolute value at most 8.',
      'kind = lhop — lim.f is a fraction and a is a point: at most ' + L.rounds + ' rounds of L’Hôpital’s rule. At level 3 a trap is allowed: a fraction without an indeterminate form.',
      'kind = eps — lim.f is a polynomial of degree one or two, a is a number, lim.eps from ' + L.eps[0] + ' to ' + L.eps[1] + '; the graph leaves the band L ± eps on both sides.',
      'kind = seq — lim.f is the formula of a_n in n (n = 1, 2, …), (-1)^n is allowed; lim.eps is such that the number N is at most ' + L.N + '.',
      'kind = dq — lim.f is a polynomial, a ratio of polynomials or a square root of a polynomial, a is a point where the function is defined.',
      'kind = path — lim.f in x and y with the limit at (0, 0), lim.paths — 2–' + L.paths + ' paths "t; t^2" (x(t); y(t) → 0). If there is no limit, the paths must show it.',
      'kind = squeeze — lim.m tends to zero at a, lim.g oscillates exactly from lim.lo to lim.hi (for example sin(1/x) from −1 to 1). If m changes its sign near a, then lo = −hi.',
      'Take small numbers: they are computed by hand. Level 1 — one technique; level 2 — roots, equivalents with a coefficient, two rounds; level 3 — several techniques and traps.',
      'answers are your own answers; the trainer checks them against its computation: out is the limit (write 0 if it is infinite or does not exist), grad is [].',
      'title — a short name (up to 60 characters, no formulas), story — 0–2 sentences of context, idea — one sentence on what the problem teaches. Do not put answers into title, story or idea. Formulas in text go in $…$ (TeX).',
    ].join('\n'),
    [
      'Sen «Matematika: mayda detallarigacha» kursining «Limit» mashqi uchun masalalar tuzasan. O‘quvchi ularni qo‘lda yechadi: aniqmaslik ko‘rinishi, shakl almashtirish, limit, son bilan tekshirish. Javob — faqat sxema bo‘yicha JSON, izohlarsiz.',
      'Masala ma’lumotlari — lim obyektida. Faqat o‘z formatingning maydonlarini to‘ldir, qolganlarini bo‘sh qoldir: "", 0, [].',
      'Yozuv: x^2, sqrt(x+1), cbrt(x), abs(x), exp(x) yoki e^x, ln(x), sin, cos, tan, arctan, pi; ko‘paytirish — *. a nuqta — satr: "2", "-1", "1/2", "pi/2", "inf", "-inf"; bir tomonlama — "0+".',
      'kind = look — lim.f va chekli a nuqta: funksiya a ± 0,1, a ± 0,01, a ± 0,001 da aniqlangan (nuqtaning o‘zida shart emas).',
      'kind = algebra — lim.f — a nuqtada 0/0 ko‘rinishidagi kasr: ikki ko‘phad yoki bir tomonda bir-ikki kvadrat ildizli ayirma (yig‘indi), ikkinchisida ko‘phad. Limit chekli.',
      'kind = sides — bo‘lakli funksiya: x < a da lim.l, x > a da lim.r, lim.c — nuqtadagi qiymat ("" — aniqlanmagan). Yoki k ni topish: k harfi l, r formulalarning faqat bittasiga chiziqli kiradi, c esa bo‘sh.',
      'kind = infty — lim.f va a = "inf" yoki "-inf": ko‘phadlar va ildizlardan ∞/∞ kasr yoki kvadrat ildizli ∞ − ∞ ayirma.',
      'kind = trig — x → 0 da lim.f (a kerak emas): sin(3*x), 1-cos(x), ln(1+2*x), exp(x)-1, sqrt(1+x)-1, tan(x)-sin(x), x darajalari kabi to‘rttagacha ko‘paytuvchining ko‘paytma va bo‘linmasi; ko‘rinishi 0/0.',
      'kind = expo — lim.base, lim.pow va a: asos 1 ga, daraja cheksizlikka intiladi, (base − 1)·pow limiti — moduli 8 dan oshmaydigan son.',
      'kind = lhop — lim.f — kasr va a nuqta: Lopital qoidasi ko‘pi bilan ' + L.rounds + ' marta. 3-darajada tuzoq berish mumkin: aniqmasligi yo‘q kasr.',
      'kind = eps — lim.f — birinchi yoki ikkinchi darajali ko‘phad, a — son, lim.eps ' + L.eps[0] + ' dan ' + L.eps[1] + ' gacha; grafik L ± eps yo‘lagidan ikkala tomonda chiqadi.',
      'kind = seq — lim.f — n ga bog‘liq a_n formulasi (n = 1, 2, …), (-1)^n mumkin; lim.eps shundayki, N raqami ' + L.N + ' dan oshmaydi.',
      'kind = dq — lim.f — ko‘phad, ko‘phadlar nisbati yoki ko‘phad ildizi, a — funksiya aniqlangan nuqta.',
      'kind = path — x va y li lim.f, limit (0; 0) da, lim.paths — 2–' + L.paths + ' ta "t; t^2" yo‘l (x(t); y(t) → 0). Limit bo‘lmasa, yo‘llar buni ko‘rsatishi kerak.',
      'kind = squeeze — lim.m a nuqtada nolga intiladi, lim.g aynan lim.lo dan lim.hi gacha tebranadi (masalan, sin(1/x), −1 dan 1 gacha). m ishorasi a yaqinida o‘zgarsa, lo = −hi.',
      'Kichik sonlar ol: ular qo‘lda hisoblanadi. 1-daraja — bitta usul; 2-daraja — ildizlar, koeffitsiyentli ekvivalentlar, ikki qadam; 3-daraja — bir necha usul va tuzoqlar.',
      'answers — sening javoblaring, mashq ularni o‘z hisobi bilan solishtiradi: out — limit (cheksiz yoki mavjud bo‘lmasa, 0 yoz), grad — [].',
      'title — qisqa nom (60 belgigacha, formulasiz), story — 0–2 gapli kontekst, idea — bitta gap: masala nimaga o‘rgatadi. title, story va idea ga javoblarni yozma. Matndagi formulalar — $…$ ichida (TeX).',
    ].join('\n'),
  ] });
  const REQ = {
    ru: {
      head: (n) => 'Составь ' + n + ' ' + (n === 1 ? 'задачу' : n < 5 ? 'задачи' : 'задач') + ' для тренажёра «Предел».',
      level: (lv, d) => 'Уровень ' + lv + ': ' + d, kinds: 'Форматы (распредели задачи между ними): ', wishes: 'Пожелания ученика: ',
      similar: () => 'Сделай задачу на тот же приём, что эта, но с другой функцией и числами: ', repair: (list) => 'Тренажёр нашёл ошибки в задачах:\n' + list + '\nИсправь эти задачи (остальные оставь как есть) и пришли все задачи заново по той же схеме.',
    },
    en: {
      head: (n) => 'Write ' + n + ' problem' + (n === 1 ? '' : 's') + ' for the “Limit” practice page.',
      level: (lv, d) => 'Level ' + lv + ': ' + d, kinds: 'Formats (spread the problems among them): ', wishes: 'Student’s wishes: ',
      similar: () => 'Make a problem on the same technique as this one, but with another function and other numbers: ', repair: (list) => 'The trainer found errors in the problems:\n' + list + '\nFix these problems (keep the others as they are) and send all the problems again by the same schema.',
    },
    uz: {
      head: (n) => '«Limit» mashqi uchun ' + n + ' ta masala tuz.',
      level: (lv, d) => lv + '-daraja: ' + d, kinds: 'Formatlar (masalalarni ular orasida taqsimla): ', wishes: 'O‘quvchining istaklari: ',
      similar: () => 'Shu masaladagi usulga, lekin boshqa funksiya va sonli masala tuz: ', repair: (list) => 'Mashq masalalarda xatolar topdi:\n' + list + '\nShu masalalarni tuzat (qolganlarini o‘zgartirma) va barcha masalalarni o‘sha sxema bo‘yicha qaytadan yubor.',
    },
  };
  // тренажёр одной составляющей (trainers/limit/<slug>/): свой формат, свой набор, в инструкции ИИ — только его строка
  const part = MC.limitPart || null;
  const kinds = part ? [part.kind] : MC.limit.KINDS;
  const sys = (s) => (part ? s.split('\n').filter((l) => !l.startsWith('kind = ') || l.startsWith('kind = ' + part.kind + ' ')).join('\n') : s);
  const arch = {};
  kinds.forEach((k) => { arch[k] = MC.nnArch[k]; });

  const pure = MC.bpTrainer.make({
    id: part ? part.id : 'limit', kinds, arch, tables: X.tables, cats: X.CATS, schema: SCHEMA, system: { ru: sys(SYSTEM.ru.s), en: sys(SYSTEM.en.s), uz: sys(SYSTEM.uz.s) }, req: REQ,
    defaultOrder: { level: 1, kinds: part ? kinds : ['look', 'algebra', 'infty'], count: 3, wishes: '', custom: null },
    bank: () => (part ? (MC.limitBank || []).filter((p) => p.kind === part.kind).concat((MC.limitPartData && MC.limitPartData.bank) || []) : MC.limitBank || []),
    shareTag: 'limit', relTol: 0, approx: true, backupFormat: 'mc-' + (part ? part.id : 'limit-trainer') + '-backup',
  });
  MC.limitTrainer = MC.limitTrainer || {};
  MC.limitTrainer._pure = pure;
})(typeof window !== 'undefined' ? window : globalThis);

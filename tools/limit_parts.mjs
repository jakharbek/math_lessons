/* Страницы «Предел» по составляющим: node tools/limit_parts.mjs [--check]
 *
 * Собирает trainers/limit/<slug>/index.html, en/… и uz/… (36 страниц) и карту приёмов на страницах общего тренажёра
 * (между <!-- parts --> и <!-- /parts -->). Источники: тексты — tools/limit/content.mjs, список приёмов — course.js (parent: 'limit'),
 * навыки и задачи — trainers/limit/<slug>/part.js, вкладки лаборатории — parts.js. Собранные страницы руками не правьте.
 * --check — только сверить: код выхода 1, если страница устарела (так же проверяет tests/js/limitparts.test.js). */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import content from './limit/content.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LANGS = ['ru', 'en', 'uz'];
/* Скрипты страницы по порядку; part.js — данные приёма. */
const SCRIPTS = ['assets/js/calc.js', 'assets/js/plot3d.js', 'trainers/backprop/bp.js', 'trainers/neural-net/mathbase.js',
  ...['parts', 'series', 'limit', 'steptext', 'help', 'texts', 'base', 'sheet', 'bank'].map((f) => `trainers/limit/${f}.js`), 'trainers/loss/kit.js', 'trainers/limit/drill.js', 'PART', 'trainers/limit/limittr.js',
  'trainers/neural-net/symbols.js', 'trainers/neural-net/sheet.js', ...['quant', 'chart', 'views', 'net3d', 'solve'].map((f) => `trainers/limit/${f}.js`),
  'trainers/neural-net/walkp.js', ...['walk', 'dep', 'lab', 'custom'].map((f) => `trainers/limit/${f}.js`), 'trainers/backprop/app.js'];

const require = createRequire(import.meta.url);
['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js', ...SCRIPTS.filter((f) => !/PART|calc\.js|plot3d|app\.js/.test(f))].forEach((f) => require(path.join(ROOT, f)));
const MC = globalThis.MC;
const D = MC.limitDrill;
const S = MC.limSeries;

/** «lim f = значение» формулой: значение считает движок. */
function lm(f, a) {
  const ast = MC.expr.compile(f, ['x']).ast;
  const L = S.limit(ast, S.at(a));
  if (!/^(num|inf|-inf)$/.test(L.kind)) throw new Error('content.mjs: ' + f + ' → ' + L.kind);
  return '$' + D.lim(f, a).replace('\\lim_', '\\lim\\limits_') + ' = ' + (L.kind === 'num' ? D.fr(L.v) : MC.limit.limTex(L, 'en')) + '$';
}
const TEXT = content({ lm });

const W = {
  site: ['Математика по косточкам', 'Math, bone by bone', 'Matematika: mayda detallarigacha'],
  up: ['Тренажёр «Предел»', 'Practice “Limits”', '«Limit» mashqi'],
  no: [(i, n) => `приём ${i} из ${n}`, (i, n) => `technique ${i} of ${n}`, (i, n) => `${n} usuldan ${i}-si`],
  way: ['Разделы тренажёра', 'Sections of the trainer', 'Mashq bo‘limlari'],
  wayI: [['idea', ['Идея', 'The idea', 'G‘oya']], ['skills', ['Навыки', 'Skills', 'Ko‘nikmalar']], ['order', ['Задачи', 'Problems', 'Masalalar']], ['walk', ['Разбор', 'Worked examples', 'Tahlil']], ['limit-test', ['Лаборатория', 'The lab', 'Laboratoriya']], ['parts', ['Все приёмы', 'All techniques', 'Barcha usullar']]],
  plan: ['Порядок действий', 'The order of steps', 'Amallar tartibi'],
  skills: ['Навыки: по одному шагу', 'Skills: one step at a time', 'Ko‘nikmalar: qadamma-qadam'],
  skillsP: [
    (n, g, m) => `Приём разобран на ${n === 5 ? 'пять навыков' : 'шесть навыков'}. Каждый — одно короткое действие со своим правилом, примером и вопросами, которые не кончаются: числа каждый раз новые. Навык освоен после ${g} верных ответов подряд, и вопросы по ходу серии становятся труднее. Непрочитанная запись ошибкой не считается. В конце — режим «Вперемешку»: ${m} вопросов без подсказки, какой это навык.`,
    (n, g, m) => `The technique is split into ${n === 5 ? 'five' : 'six'} skills. Each one is a single short action with its own rule, an example and questions that never run out: the numbers are new every time. A skill is mastered after ${g} correct answers in a row, and the questions get harder along the way. An entry that cannot be read is not a mistake. At the end there is the “All mixed” mode: ${m} questions without a hint which skill it is.`,
    (n, g, m) => `Usul ${n === 5 ? 'besh' : 'olti'} ko‘nikmaga bo‘lingan. Har biri — o‘z qoidasi, misoli va tugamaydigan savollari bor bitta qisqa amal: sonlar har safar yangi. Ketma-ket ${g} ta to‘g‘ri javobdan keyin ko‘nikma egallanadi, savollar esa borgan sari qiyinlashadi. O‘qilmagan yozuv xato hisoblanmaydi. Oxirida «Aralash» rejimi bor: qaysi ko‘nikma ekani aytilmagan ${m} ta savol.`,
  ],
  sheet: ['Шпаргалка', 'Cheat sheet', 'Shpargalka'],
  miss: ['Частые ошибки', 'Common mistakes', 'Ko‘p uchraydigan xatolar'],
  missH: [['Что пишут', 'What people write', 'Nima yozishadi'], ['Почему это неверно', 'Why it is wrong', 'Nega noto‘g‘ri'], ['Как правильно', 'The right way', 'Qanday to‘g‘ri']],
  order: ['Задачи целиком', 'Whole problems', 'To‘liq masalalar'],
  orderP: [
    (n) => `Навыки по отдельности готовы — теперь весь путь от условия до ответа. В наборе ${n} задач этого приёма, они работают без сервера. Новые составит ИИ-наставник курса (Claude через claude-server на вашем компьютере); каждую присланную задачу тренажёр сначала решает сам. Ниже — «Своя задача» с вашей функцией.`,
    (n) => `The separate skills are ready, and now comes the whole way from the condition to the answer. The set has ${n} problems of this technique, and they work without the server. The AI tutor of the course (Claude through claude-server on your computer) composes new ones; the trainer first solves every received problem itself. Below is “Your own problem” with your function.`,
    (n) => `Alohida ko‘nikmalar tayyor — endi shartdan javobgacha bo‘lgan butun yo‘l. To‘plamda shu usulga oid ${n} ta masala bor, ular serversiz ishlaydi. Yangilarini kursning SI ustozi (kompyuteringizdagi claude-server orqali Claude) tuzadi; har bir kelgan masalani trenajyor avval o‘zi yechadi. Pastda — o‘z funksiyangiz bilan «O‘z masalangiz».`,
  ],
  solve: ['Решение', 'Solution', 'Yechish'],
  walk: ['Разбор вручную', 'Worked by hand', 'Qo‘lda tahlil'],
  walkP: ['Те же задачи, записанные так, как их пишут в тетради: условие, шаги, итог. Выберите пример, прочитайте шаг и попробуйте продолжить сами, прежде чем открыть следующий.', 'The same kind of problems written the way they are written in a notebook: the condition, the steps, the result. Choose an example, read a step and try to continue on your own before opening the next one.', 'Shu turdagi masalalar daftarga yozilgandek: shart, qadamlar, natija. Misolni tanlang, qadamni o‘qing va keyingisini ochishdan oldin o‘zingiz davom ettirib ko‘ring.'],
  lab: ['Лаборатория', 'The lab', 'Laboratoriya'],
  labP: {
    calc: ['<strong>Любой предел</strong> — впишите свою функцию и точку, и тренажёр разберёт её: вид, обе стороны, скорость.', '<strong>Any limit</strong>: type your own function and point, and the trainer analyses it: the form, both sides, the rate.', '<strong>Istalgan limit</strong> — o‘z funksiyangiz va nuqtangizni yozing, trenajyor uni tahlil qiladi: ko‘rinish, ikkala tomon, tezlik.'],
    eps: ['<strong>Игра ε–δ</strong> — ответьте окном на точность и посмотрите, выходит ли график из полосы.', '<strong>The ε–δ game</strong>: answer an accuracy with a window and see whether the graph leaves the band.', '<strong>ε–δ o‘yini</strong> — aniqlikka oyna bilan javob bering va grafik yo‘lakdan chiqadimi, qarang.'],
    race: ['<strong>Кто быстрее</strong> — две функции наперегонки к бесконечности: видно, где одна обгоняет другую.', '<strong>Who is faster</strong>: two functions race to infinity, and you see where one overtakes the other.', '<strong>Kim tezroq</strong> — ikki funksiya cheksizlik tomon poyga qiladi: biri ikkinchisini qayerda quvib o‘tishi ko‘rinadi.'],
    comp: ['<strong>Где ломается компьютер</strong> — почему слишком маленький шаг портит ответ.', '<strong>Where the computer breaks</strong>: why too small a step spoils the answer.', '<strong>Kompyuter qayerda buziladi</strong> — nega juda kichik qadam javobni buzadi.'],
    path: ['<strong>Дорога к точке</strong> — выберите путь на плоскости и следите за высотой.', '<strong>The road to the point</strong>: choose a path on the plane and watch the height.', '<strong>Nuqtaga yo‘l</strong> — tekislikda yo‘l tanlang va balandlikni kuzating.'],
    seq: ['<strong>Когда хватит шагов</strong> — с какого номера ошибка укладывается в ε.', '<strong>When there are enough steps</strong>: from which number on the error fits into ε.', '<strong>Qadamlar qachon yetadi</strong> — qaysi raqamdan boshlab xato ε ga sig‘adi.'],
  },
  syntax: ['Как вводить ответ', 'How to enter an answer', 'Javob qanday kiritiladi'],
  syntaxP: [
    (v) => `<strong>Числа</strong> — как на калькуляторе: <code>2</code>, <code>-1,5</code>, <code>5/12</code>, <code>sqrt(2)/4</code>, <code>e^2</code>. <strong>Предел</strong> бывает и не числом: <code>inf</code>, <code>-inf</code>, <code>нет</code> или кнопки под полем. <strong>Выражения</strong> пишутся через ${v}: подойдёт любая равносильная запись, потому что сравниваются значения, а не буквы.`,
    (v) => `<strong>Numbers</strong> are typed as on a calculator: <code>2</code>, <code>-1.5</code>, <code>5/12</code>, <code>sqrt(2)/4</code>, <code>e^2</code>. <strong>A limit</strong> is not always a number: <code>inf</code>, <code>-inf</code>, <code>none</code> or the buttons under the field. <strong>Expressions</strong> are written in ${v}: any equivalent form will do, because values are compared and not letters.`,
    (v) => `<strong>Sonlar</strong> — kalkulyatordagidek: <code>2</code>, <code>-1,5</code>, <code>5/12</code>, <code>sqrt(2)/4</code>, <code>e^2</code>. <strong>Limit</strong> har doim ham son emas: <code>inf</code>, <code>-inf</code>, <code>yo‘q</code> yoki maydon ostidagi tugmalar. <strong>Ifodalar</strong> ${v} orqali yoziladi: har qanday teng kuchli yozuv to‘g‘ri keladi, chunki harflar emas, qiymatlar solishtiriladi.`,
  ],
  parts: ['Все двенадцать приёмов', 'All twelve techniques', 'Barcha o‘n ikki usul'],
  partsP: ['У каждого приёма свой тренажёр. Идите по порядку или сразу к тому, что не получается. Когда освоите несколько, проверьте себя в <a href="{up}">общем тренажёре</a>: там задачи вперемешку и приём нужно узнать самому.', 'Every technique has its own trainer. Go in order or straight to the one that does not work out. When you have mastered several, test yourself in the <a href="{up}">general trainer</a>: there the problems are mixed, and you have to recognise the technique yourself.', 'Har bir usulning o‘z mashqi bor. Tartib bilan boring yoki darrov chiqmayotganiga o‘ting. Bir nechtasini egallagach, <a href="{up}">umumiy mashqda</a> o‘zingizni sinang: u yerda masalalar aralash, usulni o‘zingiz tanishingiz kerak.'],
  mainP: ['Если какой-то приём не получается, откройте его отдельный тренажёр. Там он разобран на пять-шесть навыков: у каждого правило, пример и вопросы, которые не кончаются, а затем задачи только этого приёма.', 'If a technique does not work out, open its own trainer. There it is split into five or six skills, each with a rule, an example and questions that never run out, followed by problems of this technique only.', 'Agar biror usul chiqmasa, uning alohida mashqini oching. U yerda usul besh-olti ko‘nikmaga bo‘lingan: har birida qoida, misol va tugamaydigan savollar, keyin faqat shu usul masalalari bor.'],
  mainH: ['По одному приёму: двенадцать отдельных тренажёров', 'One technique at a time: twelve separate trainers', 'Bittadan usul: o‘n ikkita alohida mashq'],
  prev: ['Предыдущий приём', 'Previous technique', 'Oldingi usul'], next: ['Следующий приём', 'Next technique', 'Keyingi usul'],
};
const VARS = { seq: ['n'], path: ['x', 'y', 't', 'k'], dq: ['x', 'h'], eps: ['eps'] };

const parts = MC.course.trainers.filter((t) => t.parent === 'limit');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (s) => esc(s).replace(/"/g, '&quot;');
const name = (p, L) => { const s = p.i18n.title[L].replace(/^[^:]+: /, ''); return /^\p{L}{2}/u.test(s) ? s[0].toUpperCase() + s.slice(1) : s; };
const slugOf = (p) => p.folder.split('/')[1];

/** Карта приёмов: ссылки на все тренажёры с прогрессом навыков; here — приём этой страницы. */
function map(L, base, here) {
  return `<ol class="lp-map">\n${parts.map((p) => `      <li><a href="${base}${slugOf(p)}/index.html"${p === here ? ' aria-current="page"' : ''}><span class="lp-mk" aria-hidden="true">${esc(p.mark)}</span><span class="lp-mt"><b>${esc(name(p, L))}</b><span>${esc(p.i18n.summary[L])}</span><small data-lp="${p.part}"></small></span></a></li>`).join('\n')}\n    </ol>`;
}

function page(p, L) {
  const i = LANGS.indexOf(L);
  const t = (a) => esc(MC.limitTexts.tight(D.loc(a, L)));
  const w = (k) => W[k][i];
  const c = TEXT[p.part];
  const pre = '../../../' + (L === 'ru' ? '' : '../');
  const slug = slugOf(p);
  const n = parts.indexOf(p);
  delete MC.limitPartData;
  const file = path.join(ROOT, 'trainers/limit', slug, 'part.js');
  delete require.cache[file];
  require(file);
  const data = MC.limitPartData;
  const count = data.bank.length + MC.limitBank.filter((b) => b.kind === p.part).length;
  const tabs = MC.limitParts.find((q) => q.kind === p.part).tabs;
  const scripts = SCRIPTS.map((f) => pre + (f === 'PART' ? `trainers/limit/${slug}/part.js` : f)).join(',');
  const table = (head, rows) => `<div class="table-wrap">\n      <table class="data">\n        <thead><tr>${head.map((h) => `<th>${t(h)}</th>`).join('')}</tr></thead>\n        <tbody>\n${rows.map((r) => `          <tr>${r.map((x) => `<td>${t(x)}</td>`).join('')}</tr>`).join('\n')}\n        </tbody>\n      </table>\n    </div>`;
  const code = (VARS[p.part] || ['x']).map((v) => `<code>${v}</code>`).join(', ');
  const nav = [[parts[n - 1], 'prev'], [parts[n + 1], 'next']].filter(([q]) => q).map(([q, k]) => `<a class="lp-go ${k}" href="../${slugOf(q)}/index.html"><small>${w(k)}</small><b>${esc(name(q, L))}</b></a>`).join('\n      ');
  return `<!doctype html>
<html lang="${L}" data-trainer="${p.id}" data-part="${p.part}">
<!-- Собрано tools/limit_parts.mjs -->
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(p.i18n.title[L])} — ${w('site')}</title>
  <meta name="description" content="${attr(p.i18n.summary[L])}">
  <link rel="icon" href="${pre}assets/img/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600&family=STIX+Two+Text:ital,wght@0,400;0,500;1,400&family=JetBrains+Mono:wght@400&display=swap">
  <link rel="stylesheet" href="${pre}assets/css/course.css">
  <script src="${pre}assets/js/boot.js" data-root="${pre}" data-page="app" data-scripts="${scripts}"></script>
</head>
<body>
<section class="lesson-hero wrap-xs trainer-hero">
  <p class="lp-crumb rise"><a href="../index.html">${w('up')}</a><span>${w('no')(n + 1, parts.length)}</span></p>
  <h1 class="rise">${esc(name(p, L))}</h1>
  <p class="dek rise">${t(c.d)}</p>
  <nav class="lp-way rise" aria-label="${w('way')}">${W.wayI.map(([id, s]) => `<a href="#${id}">${s[i]}</a>`).join('')}</nav>
</section>

<main class="lesson trainer" id="trainer">
  <section id="idea">
    <h2>${t(c.idea.h)}</h2>
    ${c.idea.p.map((x) => `<p>${t(x)}</p>`).join('\n    ')}
    ${c.idea.f ? `<div class="eq nonum">$$${esc(D.locTex(c.idea.f, L))}$$</div>\n    ` : ''}<div id="lp-scene"></div>
  </section>

  <section id="plan">
    <h2>${w('plan')}</h2>
    <ol>
${c.plan.map((x) => `      <li>${t(x)}</li>`).join('\n')}
    </ol>
  </section>

  <section id="skills">
    <h2>${w('skills')}</h2>
    <p>${w('skillsP')(data.skills.length, D.GOAL, D.MIXGOAL)}</p>
    <div id="lp-skills"></div>
  </section>

  <section id="sheet">
    <h2>${w('sheet')}</h2>
    ${table(c.sheet.head, c.sheet.rows)}
  </section>

  <section id="mistakes">
    <h2>${w('miss')}</h2>
    ${table(W.missH, c.miss)}
  </section>

  <section id="order">
    <h2>${w('order')}</h2>
    <p>${w('orderP')(count)}</p>
    <div id="lm-order"></div>
  </section>

  <section id="solve">
    <h2>${w('solve')}</h2>
    <div id="lm-solve"></div>
  </section>

  <section id="walk">
    <h2>${w('walk')}</h2>
    <p>${w('walkP')}</p>
    <div id="lm-walk"></div>
  </section>

  <section id="limit-test">
    <h2>${w('lab')}</h2>
    <p>${tabs.map((k) => W.labP[k][i]).join(' ')}</p>
    <div id="lm-test"></div>
  </section>

  <section id="syntax">
    <h2>${w('syntax')}</h2>
    <p>${w('syntaxP')(code)}</p>
  </section>

  <section id="parts">
    <h2>${w('parts')}</h2>
    <p>${w('partsP').replace('{up}', '../index.html')}</p>
    ${map(L, '../', p)}
    <nav class="lp-pn">
      ${nav}
    </nav>
  </section>
</main>
</body>
</html>
`;
}

/** Все файлы: [путь, содержимое]. */
export function build() {
  const out = [];
  LANGS.forEach((L, i) => {
    const dir = (L === 'ru' ? '' : L + '/') + 'trainers/limit/';
    parts.forEach((p) => out.push([dir + slugOf(p) + '/index.html', page(p, L)]));
    const main = fs.readFileSync(path.join(ROOT, dir + 'index.html'), 'utf8');
    const block = `<!-- parts -->\n    <h2>${W.mainH[i]}</h2>\n    <p>${W.mainP[i]}</p>\n    ${map(L, '', null)}\n    <!-- /parts -->`;
    if (!main.includes('<!-- parts -->')) throw new Error(dir + 'index.html: нет места <!-- parts --> … <!-- /parts -->');
    out.push([dir + 'index.html', main.replace(/<!-- parts -->[\s\S]*?<!-- \/parts -->/, () => block)]);
  });
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv.includes('--check');
  let old = 0;
  for (const [f, s] of build()) {
    const full = path.join(ROOT, f);
    if (fs.existsSync(full) && fs.readFileSync(full, 'utf8') === s) continue;
    old++;
    if (check) console.log('устарела: ' + f);
    else { fs.mkdirSync(path.dirname(full), { recursive: true }); fs.writeFileSync(full, s); }
  }
  console.log(check ? (old ? 'Пересоберите: node tools/limit_parts.mjs' : 'Страницы актуальны') : 'Записано страниц: ' + old);
  if (check && old) process.exitCode = 1;
}

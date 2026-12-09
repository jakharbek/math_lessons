#!/usr/bin/env node
/**
 * Сквозная проверка тренажёра «Цепное правило» в браузере с подставным claude-server (к Claude не обращается):
 * заказ примеров (JSON по схеме) → численная проверка → ошибочный пример уходит на исправление → решение:
 * неверный ответ с узнаванием типичной ошибки, верный ответ, подсказки → наставник видит пример и эталон,
 * у каждого примера свой диалог → без сервера: карточка «сервер не запущен» и встроенный набор → en и uz.
 *
 *   node tools/qa_trainer.mjs [--shots out/] [--katex-dir path/katex] [--theme dark]
 *
 * Нужен пакет playwright.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null);
const shots = opt('--shots');
const katexDir = opt('--katex-dir');
const theme = opt('--theme') || 'light';

/* ------------------------------ ответы подставной модели ------------------------------ */
const good = {
  level: 2, kind: 'derivative', title: 'Экспонента от синуса', note: '',
  fn: { name: 'f', args: ['x'], tex: 'e^{\\sin 3x}', expr: 'e^(sin(3*x))' }, wrt: 'x',
  vars: [{ name: 'x', min: -2, max: 2 }], point: [],
  answer: { tex: '3\\cos 3x\\, e^{\\sin 3x}', expr: '3*cos(3*x)*e^(sin(3*x))' },
  layers: [{ tex: 'y = e^v', dtex: '\\dfrac{dy}{dv} = e^v' }, { tex: 'v = \\sin u', dtex: '\\dfrac{dv}{du} = \\cos u' }, { tex: 'u = 3x', dtex: '\\dfrac{du}{dx} = 3' }],
  hints: ['Какая операция выполняется последней? Это экспонента.', 'Производная $e^v$ равна $e^v$; не забудьте про $v = \\sin 3x$.'],
  solution: 'По цепному правилу: $$f\'(x) = e^{\\sin 3x}\\cdot\\cos 3x\\cdot 3.$$',
  mistakes: [{ expr: 'cos(3*x)*e^(sin(3*x))', text: 'Забыт множитель $3$ — производная внутреннего звена $u = 3x$.' }],
};
// второй пример — с ошибкой в ответе (нет множителя 2): тренажёр должен вернуть его на исправление
const broken = {
  level: 2, kind: 'derivative', title: 'Логарифм квадрата', note: '',
  fn: { name: 'g', args: ['x'], tex: '\\ln(x^2+1)', expr: 'ln(x^2+1)' }, wrt: 'x',
  vars: [{ name: 'x', min: -2, max: 2 }], point: [],
  answer: { tex: '\\dfrac{x}{x^2+1}', expr: 'x/(x^2+1)' },
  layers: [{ tex: 'y = \\ln u', dtex: '\\dfrac{dy}{du} = \\dfrac1u' }, { tex: 'u = x^2+1', dtex: '\\dfrac{du}{dx} = 2x' }],
  hints: ['Внешняя функция — логарифм.'], solution: '$$g\'(x) = \\dfrac{2x}{x^2+1}$$',
  mistakes: [{ expr: '1/(x^2+1)', text: 'Забыта производная $x^2+1$.' }],
};
const fixed = Object.assign({}, broken, { answer: { tex: '\\dfrac{2x}{x^2+1}', expr: '2*x/(x^2+1)' } });
const FREE_HINT = 'Что вычисляется **последним**, когда считаем значение функции?';
const TUTOR = 'Посмотрите на **внутреннее звено** $u = 3x$: какова его производная?';

const requests = [];
let generations = 0;
let guidedFills = 0;
let checks = 0;
const mock = http.createServer((req, res) => {
  const cors = { 'Access-Control-Allow-Origin': req.headers.origin || '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
  if (req.method === 'OPTIONS') return res.writeHead(204, cors).end();
  if (req.url === '/health') return res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }).end(JSON.stringify({ ok: true, images: true }));
  if (req.url === '/v1/chat/completions') {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', async () => {
      const j = JSON.parse(body || '{}');
      if (!j.messages) return res.writeHead(400, { ...cors, 'Content-Type': 'application/json' }).end(JSON.stringify({ error: { message: 'messages required' } }));
      requests.push(j);
      // помощь в свободной цепочке: подсказка — текст, «заполнить» — нарочно неверное звено (тренажёр должен его отвергнуть)
      // «Шаблон»: «заполнить» поле — сначала верное значение, потом нарочно неверное (тренажёр подставит свой ответ)
      // «Проверить поле»: ИИ всегда отвечает «верно» — во второй раз это расходится с вердиктом тренажёра («неверно»)
      if (j.json_schema && j.json_schema.properties && j.json_schema.properties.verdict) {
        checks++;
        await new Promise((r) => setTimeout(r, 150));
        const content = { verdict: 'correct', summary: 'Верно: производная $e^u$ по $u$ — снова $e^u$.', steps: ['Звено $f = e^u$ — показательная функция от $u$.', 'По таблице $(e^u)\' = e^u$, это и записано.'], advice: 'Переходите к следующему звену.' };
        return res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }).end(JSON.stringify({ choices: [{ index: 0, message: { role: 'assistant', content: JSON.stringify(content) }, finish_reason: 'stop' }] }));
      }
      if (j.json_schema && j.json_schema.properties && j.json_schema.properties.value) {
        guidedFills++;
        await new Promise((r) => setTimeout(r, 150));
        const content = guidedFills === 1 ? { value: 'e^u', hint: 'Последним берётся экспонента.' } : { value: '2u', hint: 'Неверно нарочно.' };
        return res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }).end(JSON.stringify({ choices: [{ index: 0, message: { role: 'assistant', content: JSON.stringify(content) }, finish_reason: 'stop' }] }));
      }
      if (j.json_schema && j.json_schema.properties && j.json_schema.properties.hint) {
        await new Promise((r) => setTimeout(r, 150));
        const fill = !!j.json_schema.properties.n;
        const content = fill ? { n: 'f', e: 'x', l: 'df/dx', d: '1', hint: 'Внешнее действие — показательная функция.' } : { hint: FREE_HINT };
        return res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }).end(JSON.stringify({ choices: [{ index: 0, message: { role: 'assistant', content: JSON.stringify(content) }, finish_reason: 'stop' }] }));
      }
      if (j.json_schema) {
        generations++;
        const problems = generations === 1 ? [good, broken] : [fixed];
        await new Promise((r) => setTimeout(r, 300));
        const out = { choices: [{ index: 0, message: { role: 'assistant', content: JSON.stringify({ problems }) }, finish_reason: 'stop' }] };
        return res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }).end(JSON.stringify(out));
      }
      res.writeHead(200, { ...cors, 'Content-Type': 'text/event-stream' });
      for (let i = 0; i < TUTOR.length; i += 8) {
        res.write('data: ' + JSON.stringify({ choices: [{ delta: { content: TUTOR.slice(i, i + 8) } }] }) + '\n\n');
        await new Promise((r) => setTimeout(r, 3));
      }
      res.end('data: [DONE]\n\n');
    });
    return;
  }
  res.writeHead(404, cors).end();
});
await new Promise((r) => mock.listen(0, '127.0.0.1', r));
const mockUrl = 'http://127.0.0.1:' + mock.address().port;

/* ------------------------------ статический сервер курса ------------------------------ */
const site = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return res.writeHead(404).end();
  const type = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }[path.extname(p)] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': type });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => site.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + site.address().port + '/';

const browser = await chromium.launch();
async function newPage(url, settingsUrl, width = 1440) {
  const ctx = await browser.newContext({ viewport: { width, height: 960 }, colorScheme: theme, deviceScaleFactor: 1 });
  await ctx.addInitScript((u) => {
    if (!localStorage.getItem('mc:qa-init')) {
      localStorage.setItem('mc:assistant-settings', JSON.stringify({ url: u, model: 'sonnet', effort: 'low', token: '' }));
      localStorage.setItem('mc:qa-init', '1');
    }
  }, settingsUrl);
  // диалоги подтверждения («Показать решение?», «Очистить список?») — соглашаемся
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept());
  if (katexDir) {
    await page.route(/cdn\.jsdelivr\.net\/npm\/katex@[^/]+\/dist\/(.*)$/, (route) => {
      const file = path.join(katexDir, 'dist', route.request().url().replace(/^.*\/dist\//, ''));
      if (fs.existsSync(file)) route.fulfill({ path: file });
      else route.abort();
    });
  }
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource|net::ERR|ERR_TUNNEL|fonts\.g|ERR_CONNECTION_REFUSED/.test(m.text())) errors.push(m.text());
  });
  await page.goto(base + url, { waitUntil: 'load' });
  await page.waitForSelector('.tr-card');
  await page.waitForTimeout(katexDir ? 900 : 300);
  return { ctx, page, errors };
}
const shot = async (page, name, full = false) => {
  if (!shots) return;
  fs.mkdirSync(shots, { recursive: true });
  await page.screenshot({ path: path.join(shots, name + '.png'), fullPage: full });
};
const steps = [];
const ok = (s) => {
  steps.push(s);
  console.log('✓ ' + s);
};

try {
  /* 1. Заказ у ИИ: исправление ошибочного примера */
  const { ctx, page, errors } = await newPage('trainers/chain-rule/index.html', mockUrl);
  await page.waitForSelector('.tr-server[data-status="online"]');
  // без контрольных плитки «контрольные» нет, и на её месте не должно быть текста «null»
  assert.ok(!/null|undefined/.test(await page.textContent('.tr-stats')), 'в счётчиках нет «null»');
  ok('страница открылась, сервер на связи');
  await page.click('.tr-level:not(.tr-section) >> nth=1');
  await page.fill('#tr-order textarea[aria-label="Пожелания"]', 'побольше логарифмов');
  await page.click('.tr-prompt > summary');
  const prompt = await page.inputValue('.tr-prompt textarea');
  assert.match(prompt, /Уровень: средний/);
  assert.match(prompt, /Мои пожелания: побольше логарифмов/);
  ok('запрос собран из настроек и пожеланий');
  await page.fill('.tr-prompt textarea', prompt + '\nИ ещё: только целые коэффициенты.');
  assert.match(await page.textContent('.tr-prompt .tr-note-small'), /изменён вручную/);
  ok('запрос можно править вручную');
  await shot(page, 'trainer-order', true);
  await page.click('button:has-text("Заказать примеры")');
  await page.waitForSelector('.tr-msg.ok', { timeout: 15000 });
  assert.equal(generations, 2, 'ошибочный пример должен уйти на исправление');
  const first = requests[0];
  assert.ok(first.json_schema && first.json_schema.properties.problems, 'запрос со схемой');
  assert.equal(first.stream, false);
  assert.match(first.messages[1].content, /И ещё: только целые коэффициенты/);
  assert.match(first.messages[0].content, /Синтаксис тренажёра/);
  const repair = requests[1].messages[requests[1].messages.length - 1].content;
  assert.match(repair, /Пример 2/);
  assert.match(repair, /answer\.expr не равен производной/);
  assert.equal(await page.locator('.tr-pill').count(), 2);
  ok('ИИ прислал 2 примера; ошибочный ушёл на исправление и вернулся верным');

  /* 2. Ход решения: цепочка звеньев */
  const chain = '#tr-panel-chain';
  assert.ok(await page.isVisible(chain), 'вкладка «Цепочка» открыта по умолчанию');
  const linkIn = (k) => page.locator(chain + ' .tr-crow').nth(k).locator('.tr-field').nth(0);
  const derIn = (k) => page.locator(chain + ' .tr-crow').nth(k).locator('.tr-field').nth(1);
  const markOf = (k, d) => page.locator(chain + ' .tr-crow').nth(k).locator('.tr-mark').nth(d);
  await linkIn(0).fill('e^x');
  await page.waitForFunction(() => /через u/.test(document.querySelector('#tr-panel-chain .tr-crow .tr-csub').textContent));
  ok('цепочка: во внешнем звене x не принимается — подсказка «запишите через u»');
  await linkIn(0).fill('e^u');
  await derIn(0).fill('e^u');
  await linkIn(1).fill('sin(3x)');
  await derIn(1).fill('cos(3x)');
  // отметки обновляются с задержкой после ввода — ждём обе, а не только сборку цепочки
  await page.waitForFunction(() => {
    const rows = document.querySelectorAll('#tr-panel-chain .tr-crow');
    return document.querySelector('#tr-panel-chain .tr-compose').dataset.s === 'ok' && rows[0].querySelectorAll('.tr-mark')[1].dataset.s === 'ok' && rows[1].querySelectorAll('.tr-mark')[1].dataset.s === 'bad';
  });
  assert.equal(await markOf(0, 1).getAttribute('data-s'), 'ok');
  assert.equal(await markOf(1, 1).getAttribute('data-s'), 'bad');
  assert.match(await page.locator(chain + ' .tr-crow').nth(1).locator('.tr-csub').nth(1).textContent(), /производная звена равна/);
  assert.equal(await page.isVisible(chain + ' .tr-asm'), false);
  ok('цепочка: звенья собираются в функцию; неверная производная звена отмечена с примером точки');
  // клавиатура вставляет в поле с курсором
  await derIn(1).fill('');
  await derIn(1).focus();
  await page.click('.tr-key:has-text("cos")');
  await page.keyboard.type('3x');
  await page.click('.tr-key:has-text(")")');
  await page.keyboard.type('*3');
  assert.equal(await derIn(1).inputValue(), 'cos(3x)*3');
  ok('клавиатура формул вставляет в поле, где стоит курсор');
  // клавиши переменных — те, что допустимы в поле с курсором; выделенное оборачивается функцией
  const varKeys = () => page.$$eval('.tr-keys .tr-key.var', (bs) => bs.map((b) => b.textContent));
  assert.deepEqual(await varKeys(), ['x'], 'в нижнем звене — переменная примера');
  await page.locator(chain + ' .tr-crow').nth(0).locator('.tr-field').nth(1).focus();
  assert.deepEqual(await varKeys(), ['u'], 'во внешнем звене — переменная звена');
  await derIn(1).focus();
  await derIn(1).evaluate((el) => el.setSelectionRange(0, 7));
  await page.click('.tr-key:has-text("ln")');
  assert.equal(await derIn(1).inputValue(), 'ln(cos(3x))*3');
  await derIn(1).fill('cos(3x)*3');
  await page.focus('.tr-input');
  await page.click('.tr-key.var:has-text("x")');
  await page.fill('.tr-input', '3cos(3');
  await page.click('.tr-key.var:has-text("x")');
  await page.waitForSelector('.tr-preview .tr-fixparens');
  assert.match(await page.textContent('.tr-preview .tr-fixparens'), /«\)»/);
  await page.click('.tr-preview .tr-fixparens');
  assert.equal(await page.inputValue('.tr-input'), '3cos(3x)');
  assert.equal(await page.locator('.tr-preview.bad').count(), 0);
  await page.fill('.tr-input', '2sqrt(2)');
  assert.equal((await page.textContent('.tr-preview .tr-pval')).trim(), '≈ 2,8284');
  await page.fill('.tr-input', '3/4');
  assert.equal((await page.textContent('.tr-preview .tr-pval')).trim(), '= 0,75');
  await page.fill('.tr-input', '');
  ok('клавиши переменных поля, обёртка выделенного функцией, «Дописать «)»», значение числа в «Вы ввели»');
  // редактор формулы: кнопка в поле → окно с клавиатурой, черновиком, значением в точке → «Применить»
  const li0 = page.locator(chain + ' .tr-crow').nth(0).locator('.tr-field').nth(0);
  const was = await li0.inputValue();
  await li0.focus();
  const opener = page.locator(chain + ' .tr-crow').nth(0).locator('.tr-calc-open').first();
  assert.equal(await opener.isVisible(), true, 'кнопка редактора видна у поля в фокусе');
  assert.equal(await page.locator(chain + ' .tr-crow').nth(1).locator('.tr-calc-open').first().isVisible(), false, 'у других полей — нет');
  await opener.click();
  await page.waitForSelector('dialog.mc-calc[open]');
  assert.equal(await page.inputValue('.mc-calc-input'), was, 'в листе «Поле» — формула поля');
  assert.match(await page.textContent('.mc-calc-for'), /Звено/);
  assert.deepEqual(await page.$$eval('.mc-calc-vars .mc-key', (bs) => bs.map((b) => b.textContent)), ['u']);
  const ck = (k) => page.click('.mc-calc .mc-key[data-k="' + k + '"]');
  await ck('C');
  // пример — на самом верху редактора: условие, части выражения (вставить / скопировать), запись для выделения
  assert.match(await page.textContent('.mc-calc-ex-k'), /^Пример \d+$/);
  assert.ok(await page.evaluate(() => document.querySelector('.mc-calc-ex').compareDocumentPosition(document.querySelector('.mc-calc-tabs')) & Node.DOCUMENT_POSITION_FOLLOWING), 'пример — над листами');
  const nParts = await page.locator('.mc-calc-part-i').count();
  assert.ok(nParts >= 2, 'части выражения: целое и внутренние');
  const inner = page.locator('.mc-calc-part-i').nth(nParts - 1);
  const innerText = (await inner.getAttribute('title')).replace(/^Вставить /, '');
  await inner.hover();
  await page.waitForFunction(() => document.querySelector('.mc-calc-ex-f .katex [style*="color"]'));
  ok('пример наверху редактора: части выражения, подсветка части в формуле');
  await inner.click();
  assert.ok((await page.inputValue('.mc-calc-input')).includes(innerText), 'часть вставлена на место курсора');
  assert.match(await page.textContent('.mc-calc-ex-note'), /^Вставлено: /);
  await page.locator('.mc-calc-part-c').first().click();
  await page.waitForFunction(() => /Скопировано|не дал/.test(document.querySelector('.mc-calc-ex-note').textContent));
  await ck('C');
  // запись: выделенный кусок показан формулой и вставляется кнопкой
  const srcVal = await page.inputValue('.mc-calc-ex-src');
  assert.ok(srcVal.includes(innerText), 'в записи есть часть');
  await page.evaluate((t) => {
    const f = document.querySelector('.mc-calc-ex-src');
    const a = f.value.indexOf(t);
    f.focus();
    f.setSelectionRange(a, a + t.length);
    f.dispatchEvent(new Event('select'));
  }, innerText);
  await page.waitForSelector('.mc-calc-ex-sel .katex');
  await page.click('.mc-calc-ex-ins');
  assert.ok((await page.inputValue('.mc-calc-input')).includes(innerText), 'выделенный в записи кусок вставлен');
  await ck('C');
  await page.click('.mc-calc-ex-fold');
  assert.equal(await page.locator('.mc-calc-ex-body').isVisible(), false, 'пример свёрнут');
  await page.click('.mc-calc-ex-fold');
  assert.equal(await page.locator('.mc-calc-ex-body').isVisible(), true);
  ok('пример наверху редактора: вставка части и выделенного куска записи, копирование, свернуть');
  // буквы: страница «abc» вместо функций, ⇧ — заглавные, пробел
  await page.click('.mc-calc-seg button[data-pad="abc"]');
  assert.equal(await page.locator('.mc-calc-pad.abc .mc-key.let').count(), 26, 'все 26 букв');
  assert.equal(await page.locator('.mc-calc-pad.fn').isVisible(), false);
  assert.equal(await page.locator('.mc-calc-pad.num').isVisible(), true, 'цифры остаются рядом');
  for (const k of ['abc-s', 'abc-i', 'abc-n', 'abc-u']) await ck(k);
  await ck('abc-shift');
  assert.equal(await page.textContent('.mc-calc .mc-key[data-k="abc-q"]'), 'Q');
  await ck('abc-q');
  await ck('abc-shift');
  await ck('Пробел');
  assert.equal(await page.inputValue('.mc-calc-input'), 'sinuQ ');
  await ck('C');
  // греческий алфавит: 24 буквы, названия в подсказке, ⇧ — заглавные; формула с θ отрисована через \theta
  await page.click('.mc-calc-seg button[data-pad="greek"]');
  assert.equal(await page.locator('.mc-calc-pad.gr .mc-key.let').count(), 24, 'все 24 греческие буквы');
  assert.equal(await page.locator('.mc-calc-pad.abc').isVisible(), false);
  assert.equal(await page.getAttribute('.mc-calc .mc-key[data-k="gr-θ"]', 'title'), 'тета');
  for (const k of ['gr-α', 'gr-θ']) await ck(k);
  await ck('gr-shift');
  assert.equal(await page.textContent('.mc-calc .mc-key[data-k="gr-ω"]'), 'Ω');
  assert.equal(await page.getAttribute('.mc-calc .mc-key[data-k="gr-ω"]', 'title'), 'омега (заглавная)');
  await ck('gr-ω');
  await ck('gr-shift');
  assert.equal(await page.inputValue('.mc-calc-input'), 'αθΩ');
  assert.match(await page.textContent('.mc-calc-msg'), /Неизвестное имя «α»/, 'не переменная поля — понятное сообщение');
  await ck('C');
  await page.click('.mc-calc-seg button[data-pad="fn"]');
  for (const k of ['sin', 'u', ')']) await ck(k);
  assert.equal(await page.inputValue('.mc-calc-input'), 'sin(u)');
  await page.waitForSelector('.mc-calc-show .katex');
  await page.click('.mc-tab-add');
  assert.equal(await page.inputValue('.mc-calc-input'), '', 'новый черновик пуст');
  for (const k of ['3', '+', '1']) await ck(k);
  assert.equal((await page.textContent('.mc-calc-res')).trim(), '= 4');
  // в черновике любые буквы — переменные: θ можно задать и посчитать
  await ck('×');
  await page.click('.mc-calc-seg button[data-pad="greek"]');
  await ck('gr-θ');
  await page.fill('.mc-calc-pt[data-var="θ"]', '2');
  assert.equal((await page.textContent('.mc-calc-res')).trim(), '= 5', 'черновик: 3 + 1·θ при θ = 2');
  await page.waitForSelector('.mc-calc-show .katex');
  await page.click('.mc-calc-undo');
  await page.click('.mc-calc-undo');
  assert.equal(await page.inputValue('.mc-calc-input'), '3+1', 'отмена видна и на странице букв');
  await page.click('.mc-calc-seg button[data-pad="fn"]');
  await page.click('.mc-tab[data-sheet="0"]');
  await ck('×');
  await page.click('.mc-chip[data-sheet="1"]');
  assert.equal(await page.inputValue('.mc-calc-input'), 'sin(u)*(3+1)', 'черновик вставлен в скобках');
  await ck('↶');
  assert.equal(await page.inputValue('.mc-calc-input'), 'sin(u)*', '↶ отменяет вставку');
  await page.click('.mc-chip[data-sheet="1"]');
  await page.fill('.mc-calc-pt[data-var="u"]', 'pi/2');
  assert.equal((await page.textContent('.mc-calc-res')).trim(), '= 4', 'значение в точке u = π/2');
  await ck('⌫');
  assert.equal(await page.inputValue('.mc-calc-input'), 'sin(u)*(3+1');
  await page.click('.mc-calc-fix');
  assert.equal(await page.inputValue('.mc-calc-input'), 'sin(u)*(3+1)', '«Дописать «)»» и в редакторе');
  assert.match(await page.textContent('.mc-calc-will'), /В поле пойдёт/);
  await page.click('.mc-calc-btns .b1');
  await page.waitForSelector('dialog.mc-calc', { state: 'detached' });
  assert.equal(await li0.inputValue(), 'sin(u)*(3+1)', '«Применить» записал формулу в поле');
  assert.equal(await page.evaluate(() => document.activeElement.classList.contains('tr-field')), true, 'фокус вернулся в поле');
  assert.deepEqual(await page.evaluate(() => { const s = MC.trainer.chainRule.store(); return s.problems.find((q) => q.id === s.cur).st.calc; }), ['3+1'], 'черновик сохранён у примера');
  // Alt+E — редактор для поля с курсором; Esc закрывает без изменений; черновик на месте
  await page.keyboard.press('Alt+KeyE');
  await page.waitForSelector('dialog.mc-calc[open]');
  assert.equal(await page.locator('.mc-tab').count(), 2, 'черновик открылся снова');
  await ck('C');
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog.mc-calc', { state: 'detached' });
  assert.equal(await li0.inputValue(), 'sin(u)*(3+1)', 'Esc ничего не меняет');
  // «Вставить на место курсора»: черновик — в формулу поля
  await li0.fill('sin(u)*');
  await li0.focus();
  await page.keyboard.press('Alt+KeyE');
  await page.waitForSelector('dialog.mc-calc[open]');
  await page.click('.mc-tab[data-sheet="1"]');
  await page.click('.mc-calc-btns button:has-text("Вставить на место курсора")');
  await page.waitForSelector('dialog.mc-calc', { state: 'detached' });
  assert.equal(await li0.inputValue(), 'sin(u)*(3+1)');
  await page.locator(chain + ' .tr-crow').nth(0).locator('.tr-field').nth(0).focus();
  await page.keyboard.press('Alt+KeyE');
  await page.waitForSelector('dialog.mc-calc[open]');
  await page.click('.mc-tab[data-sheet="1"] + .mc-tab-x');
  assert.equal(await page.locator('.mc-tab').count(), 1, 'черновик закрыт');
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog.mc-calc', { state: 'detached' });
  assert.equal(await page.evaluate(() => { const s = MC.trainer.chainRule.store(); return 'calc' in s.problems.find((q) => q.id === s.cur).st; }), false);
  await li0.fill(was);
  ok('редактор формулы: кнопка у поля, клавиатура, латинские и греческие буквы, черновик, значение в точке, «Применить», Alt+E, Esc, «Вставить на место курсора»');
  await page.waitForSelector(chain + ' .tr-asm:not([hidden]) .katex');
  await page.click(chain + ' .tr-asm button');
  const moved = await page.inputValue('.tr-input');
  assert.match(moved, /e\^\(sin\(3x\)\)/);
  ok('цепочка верна: собранное произведение переносится в ответ (' + moved + ')');
  const rowVals = () => page.evaluate(() => [...document.querySelectorAll('#tr-panel-chain .tr-crow')].map((r) => [...r.querySelectorAll('.tr-field')].map((f) => f.value)));
  const was2 = await rowVals();
  // «Правило звеньев» — у кнопок звеньев: строка видна всегда, подробности — по щелчку, цепочка — буквами примера
  const ruleBox = await page.locator(chain + ' .tr-chain-guided .tr-rule').boundingBox();
  const toolsBox = await page.locator(chain + ' .tr-chain-guided .tr-chain-tools').boundingBox();
  assert.ok(ruleBox && toolsBox && ruleBox.y < toolsBox.y && toolsBox.y - (ruleBox.y + ruleBox.height) < 40, 'правило стоит прямо над «Добавить звено»');
  assert.match(await page.textContent(chain + ' .tr-rule summary'), /Правило звеньев: нижнее звено записывается через x/);
  assert.equal(await page.isVisible(chain + ' .tr-rule-body'), false);
  await page.click(chain + ' .tr-rule summary');
  // текст с формулами KaTeX — их TeX-исходником
  const ruleText = () => page.evaluate((sel) => {
    const el = document.querySelector(sel).cloneNode(true);
    el.querySelectorAll('.katex').forEach((k) => k.replaceWith((k.querySelector('annotation') || k).textContent));
    return el.textContent;
  }, chain + ' .tr-rule-body');
  assert.match(await ruleText(), /Ваша цепочка сейчас: f через u, u через x\./);
  await page.click(chain + ' .tr-rule summary');
  await page.click(chain + ' button:has-text("Добавить звено")');
  assert.match(await ruleText(), /f через u, u через v, v через x\./, 'правило показывает цепочку после добавления звена');
  assert.equal(await page.locator(chain + ' .tr-crow').count(), 3);
  const now3 = await rowVals();
  assert.deepEqual(now3[0], was2[0], 'верхнее звено на месте');
  assert.deepEqual(now3[1], was2[1], 'прежнее нижнее звено на своём месте, с той же буквой');
  assert.deepEqual(now3[2], ['', ''], 'новое пустое звено — после последнего');
  assert.equal(await page.evaluate(() => document.activeElement === document.querySelectorAll('#tr-panel-chain .tr-crow')[2].querySelector('.tr-field')), true, 'курсор — в новом звене');
  await page.waitForTimeout(300);
  assert.match(await page.textContent(chain + ' .tr-crow >> nth=1'), /Теперь это звено не нижнее: запишите его через v/, 'прежнее нижнее звено объясняет, что теперь оно внутреннее');
  await page.click(chain + ' button:has-text("Убрать нижнее звено")');
  assert.equal(await page.locator(chain + ' .tr-crow').count(), 2);
  assert.deepEqual(await rowVals(), was2, 'убрано новое пустое звено — цепочка как была');
  assert.equal(await page.getAttribute(chain + ' .tr-compose', 'data-s'), 'ok');
  assert.equal(await page.locator('.tr-undo').count(), 0, 'пустое звено убирается без «Отменить»');
  // заполненное нижнее звено можно вернуть
  await page.click(chain + ' button:has-text("Добавить звено")');
  await linkIn(2).fill('x');
  await page.click(chain + ' button:has-text("Убрать нижнее звено")');
  assert.equal(await page.locator(chain + ' .tr-crow').count(), 2);
  await page.click('.tr-undo');
  assert.deepEqual((await rowVals())[2], ['x', ''], '«Отменить» вернуло убранное звено');
  await page.click(chain + ' button:has-text("Убрать нижнее звено")');
  assert.deepEqual(await rowVals(), was2);
  ok('звенья добавляются после последнего (введённое на месте, буквы те же) и убираются снизу, с «Отменить»');
  // «Создать все звенья для заполнения»: собранная цепочка не меняется; неполная — дополняется пустыми звеньями внизу
  assert.match(await page.textContent(chain + ' .tr-scaffold'), /Создать все звенья для заполнения/);
  const scBox = await page.locator(chain + ' .tr-scaffold').boundingBox();
  const firstRow = await page.locator(chain + ' .tr-crow').first().boundingBox();
  assert.ok(scBox.y < firstRow.y, 'кнопка стоит над звеньями');
  await page.click(chain + ' .tr-scaffold');
  assert.equal(await page.getAttribute(chain + ' .tr-scaffold-note', 'data-s'), 'complete');
  assert.deepEqual(await rowVals(), was2, 'собранная цепочка не изменилась');
  await linkIn(0).fill('');
  await derIn(0).fill('');
  assert.equal(await page.isHidden(chain + ' .tr-scaffold-note'), true, 'итог прячется, когда ученик правит цепочку');
  await page.click(chain + ' .tr-scaffold');
  assert.equal(await page.getAttribute(chain + ' .tr-scaffold-note', 'data-s'), 'done');
  assert.match(await page.textContent(chain + ' .tr-scaffold-note'), /3 звена/);
  assert.deepEqual(await rowVals(), [['', ''], was2[1], ['', '']], 'три звена: новое пустое — внизу, введённое на месте');
  assert.equal(await page.evaluate(() => document.activeElement === document.querySelector('#tr-panel-chain .tr-crow .tr-field')), true, 'курсор — в первом пустом поле');
  await page.click(chain + ' .tr-scaffold');
  assert.equal(await page.getAttribute(chain + ' .tr-scaffold-note', 'data-s'), 'same');
  await page.click(chain + ' button:has-text("Убрать нижнее звено")');
  await linkIn(0).fill(was2[0][0]);
  await derIn(0).fill(was2[0][1]);
  await page.waitForTimeout(300);
  assert.deepEqual(await rowVals(), was2);
  assert.equal(await page.getAttribute(chain + ' .tr-compose', 'data-s'), 'ok');
  ok('«Создать все звенья для заполнения»: над звеньями; полная цепочка не меняется, неполная — пустые звенья с буквами, введённое на месте');

  /* 2а′. «Шаблон»: подсказка и «заполнить» у каждого поля — готовит ИИ, проверяет тренажёр */
  const gcell = (row, col) => page.locator(chain + ' .tr-crow').nth(row).locator('.tr-ccell').nth(col);
  assert.equal(await page.locator(chain + ' .tr-chain-guided .tr-fh-b').count(), 12, 'у каждого из четырёх полей — подсказка, «заполнить» и «проверить»');
  assert.match(await page.textContent(chain + ' .tr-chain-guided .tr-ai-note'), /тренажёр проверяет/);
  const gBox = await gcell(0, 0).locator('.tr-fh-b').nth(0).boundingBox();
  const gField = await gcell(0, 0).locator('.tr-field').boundingBox();
  assert.ok(Math.abs(gBox.x - gField.x) < 3, 'кнопки поля стоят над самим полем: ' + gBox.x + ' / ' + gField.x);
  const d0was = await gcell(0, 1).locator('.tr-field').inputValue();
  await gcell(0, 0).locator('.tr-field').fill('');
  await gcell(0, 0).locator('.tr-fh-b').nth(1).click();
  await page.waitForFunction(() => document.querySelectorAll('#tr-panel-chain .tr-crow')[0].querySelector('.tr-field').value === 'e^u');
  await page.waitForSelector(chain + ' .tr-fbody .tr-fitem[data-kind="fill"]');
  assert.match(await page.textContent(chain + ' .tr-fbody .tr-fitem'), /ИИ.*выражение звена/);
  await gcell(0, 1).locator('.tr-field').fill('');
  await gcell(0, 1).locator('.tr-fh-b').nth(1).click();
  await page.waitForFunction(() => /ИИ ошибся/.test(document.querySelector('#tr-panel-chain .tr-fbody').textContent));
  assert.equal(await gcell(0, 1).locator('.tr-field').inputValue(), 'e^u', 'неверное от ИИ заменено ответом тренажёра');
  await gcell(1, 1).locator('.tr-fh-b').nth(0).click();
  await page.waitForFunction(() => document.querySelectorAll('#tr-panel-chain .tr-fbody')[1].querySelector('.tr-fitem[data-kind="hint"]'));
  const gReq = requests.filter((q) => q.json_schema && q.messages && /template mode/.test(q.messages[0].content));
  assert.equal(gReq.length, 3, 'три запроса к ИИ из «Шаблона»');
  assert.match(gReq[2].messages[1].content, /Task: give a hint for the derivative du\/dx of link 2/);
  assert.equal(await page.getAttribute(chain + ' .tr-compose', 'data-s'), 'ok', 'цепочка снова верна');
  const helped = await page.evaluate(() => { const s = MC.trainer.chainRule.store(); return JSON.stringify(s.problems.find((q) => q.id === s.cur).st.help); });
  assert.match(helped, /"a":\{"0":1\}/, 'заполнение учтено как ответ звена: ' + helped);
  // «Проверить поле»: вердикт тренажёра, объяснение ИИ; расхождение с тренажёром — доказательство тренажёра
  await gcell(0, 1).locator('.tr-fh-ck').click();
  await page.waitForSelector(chain + ' .tr-fbody .tr-fitem[data-kind="check"][data-v="ok"] .tr-src[data-src="ai"]');
  const okItem = page.locator(chain + ' .tr-fitem[data-kind="check"][data-v="ok"]');
  assert.equal(await okItem.locator('.tr-ck-steps li').count(), 2, 'шаги доказательства от ИИ');
  assert.match(await okItem.textContent(), /Проверка: производная звена.*Верно/);
  assert.ok(await okItem.locator('.tr-ck-steps .katex').count() > 0, 'формулы в шагах отрисованы');
  const ckReq = requests.filter((q) => q.json_schema && q.json_schema.properties.verdict);
  assert.match(ckReq[0].messages[1].content, /Page’s verdict: CORRECT/);
  const u1was = await gcell(1, 1).locator('.tr-field').inputValue();
  await gcell(1, 1).locator('.tr-field').fill('cos(3x)');
  await gcell(1, 1).locator('.tr-fh-ck').click();
  await page.waitForSelector(chain + ' .tr-fitem[data-kind="check"][data-v="bad"]');
  const badItem = page.locator(chain + ' .tr-fitem[data-kind="check"][data-v="bad"]');
  assert.match(await badItem.textContent(), /Неверно.*разошлось с численной проверкой.*Контрпример/s, 'ИИ сказал «верно» про неверное — показано доказательство тренажёра');
  assert.match(requests.filter((q) => q.json_schema && q.json_schema.properties.verdict)[1].messages[1].content, /Page’s verdict: WRONG[\s\S]*do NOT write it/);
  if (shots) await page.locator(chain).screenshot({ path: path.join(shots, 'trainer-guided-check-' + theme + '.png') });
  const reqBefore = requests.length;
  await gcell(1, 1).locator('.tr-field').fill('');
  await gcell(1, 1).locator('.tr-fh-ck').click();
  await page.waitForFunction(() => /Поле пустое/.test(document.querySelectorAll('#tr-panel-chain .tr-fbody')[1].textContent));
  assert.equal(requests.length, reqBefore, 'пустое поле — без запроса к ИИ');
  assert.equal(await badItem.count(), 0, 'новая проверка поля заменила прежнюю');
  await gcell(1, 1).locator('.tr-field').fill(u1was);
  ok('«Проверить поле»: вердикт тренажёра с объяснением ИИ (шаги, формулы), расхождение ИИ с тренажёром — доказательство тренажёра с контрпримером, пустое поле — без ИИ');
  if (shots) await page.locator(chain).screenshot({ path: path.join(shots, 'trainer-guided-fields-' + theme + '.png') });
  // таблица производных: под клавиатурой у поля с курсором; вставка функции и производной, выделенное — вместо переменной
  const du = gcell(1, 1).locator('.tr-field');
  const duWas = await du.inputValue();
  await du.fill('');
  await du.focus();
  await page.keyboard.press('Alt+t');
  await page.waitForSelector(chain + ' .tr-dt:not([hidden]) .tr-dt-row .katex');
  assert.equal(await page.locator(chain + ' .tr-dt-row').count(), 27, 'в таблице 27 производных');
  assert.equal(await page.locator(chain + ' .tr-dt-rule').count(), 14, 'и 14 правил');
  // «Шпаргалка» (по умолчанию): под каждой строкой и правилом — одна фраза и «Подробно», полных описаний нет
  assert.equal(await page.getAttribute(chain + ' .tr-dt-view [data-view="short"]', 'aria-checked'), 'true', 'по умолчанию — «Шпаргалка»');
  assert.equal(await page.locator(chain + ' .tr-dt-about').count(), 0, 'в шпаргалке полных описаний нет');
  assert.equal(await page.locator(chain + ' .tr-dt-brief').count(), 41, 'у каждой строки и правила — одна фраза');
  assert.equal(await page.locator(chain + ' .tr-dt-more').count(), 41, 'и кнопка «Подробно»');
  assert.equal(await page.locator(chain + ' .tr-dt-row[data-id="sin"] + .tr-dt-brief[data-for="sin"]').count(), 1, 'фраза — под своей строкой');
  await page.click(chain + ' .tr-dt-brief[data-for="sin"] .tr-dt-more');
  assert.equal(await page.getAttribute(chain + ' .tr-dt-brief[data-for="sin"] .tr-dt-more', 'aria-expanded'), 'true');
  assert.equal(await page.locator(chain + ' .tr-dt-brief[data-for="sin"] + .tr-dt-about.more').count(), 1, '«Подробно» раскрывает описание под строкой');
  assert.match(await page.textContent(chain + ' .tr-dt-about.more'), /Когда применять\..*Как\..*Примеры:/s);
  assert.match(await page.textContent(chain + ' .tr-dt-brief[data-for="sin"] .tr-dt-more'), /Свернуть/);
  assert.equal(await page.locator(chain + ' .tr-dt-about').count(), 1, 'раскрыта только эта строка');
  await page.click(chain + ' .tr-dt-brief[data-for="sin"] .tr-dt-more');
  assert.equal(await page.locator(chain + ' .tr-dt-about').count(), 0, '«Свернуть» убирает описание');
  // «Подробно»: перед каждой строкой и правилом — описание с примерами, кнопок «Подробно» нет
  await page.click(chain + ' .tr-dt-view [data-view="full"]');
  assert.equal(await page.locator(chain + ' .tr-dt-about').count(), 41, 'описание у каждой строки и правила');
  assert.equal(await page.locator(chain + ' .tr-dt-more').count(), 0, 'в подробном виде кнопок «Подробно» нет');
  assert.equal(await page.locator(chain + ' .tr-dt-about[data-for="sin"] + .tr-dt-row[data-id="sin"]').count(), 1, 'описание стоит перед строкой');
  assert.equal(await page.locator(chain + ' .tr-dt-about[data-for="chain"] .tr-dt-ex li .katex').count(), 3, 'примеры цепного правила — формулами');
  assert.equal(await page.evaluate(() => MC.trainer.chainRule.store().prefs.dtView), 'full', 'вид запомнен');
  assert.equal(await page.locator(chain + ' .tr-dt-row').count(), 27, 'строки те же');
  await page.click(chain + ' .tr-dt-view [data-view="short"]');
  assert.equal(await page.locator(chain + ' .tr-dt-about').count(), 0);
  assert.match(await page.textContent(chain + ' .tr-dt-meta'), /Вставка в поле: Его производная: du\/dx/);
  await page.click(chain + ' .tr-dt-row[data-id="sin"] .tr-dt-cell[data-side="d"]');
  assert.equal(await du.inputValue(), 'cos(x)', 'производная встала в поле с курсором');
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Его производная: du/dx', 'курсор остался в поле');
  await du.fill('3x');
  await du.selectText();
  await page.click(chain + ' .tr-dt-row[data-id="sin"] .tr-dt-cell[data-side="f"]');
  assert.equal(await du.inputValue(), 'sin(3x)', 'выделенное подставлено вместо переменной');
  await page.fill(chain + ' .tr-dt-search', 'корень');
  assert.equal(await page.locator(chain + ' .tr-dt-row').count(), 2, 'поиск по-русски: квадратный и кубический корень');
  assert.equal(await page.locator(chain + ' .tr-dt-brief').count(), 2, 'с фразами шпаргалки');
  await page.fill(chain + ' .tr-dt-search', 'произведение');
  assert.equal(await page.locator(chain + ' .tr-dt-rule').count(), 2, 'поиск по правилам');
  await page.fill(chain + ' .tr-dt-search', 'степень');
  await page.locator(chain + ' .tr-dt-row[data-id="pow"] .tr-dt-p').fill('5');
  await du.fill('');
  await du.focus();
  await page.click(chain + ' .tr-dt-row[data-id="pow"] .tr-dt-cell[data-side="d"]');
  assert.equal(await du.inputValue(), '5x^4', 'параметр n подставлен');
  await page.fill(chain + ' .tr-dt-search', '');
  await page.locator(chain + ' .tr-dt-row[data-id="ax"] .tr-dt-p').fill('1');
  await page.click(chain + ' .tr-dt-row[data-id="ax"] .tr-dt-cell[data-side="f"]');
  assert.equal(await du.inputValue(), '5x^4', 'a = 1 не вставляется');
  await page.waitForFunction(() => /Основание a/.test(document.body.textContent));
  if (shots) await page.locator(chain + ' .tr-kb').screenshot({ path: path.join(shots, 'trainer-dtable-' + theme + '.png') });
  assert.equal(await page.evaluate(() => MC.trainer.chainRule.store().prefs.dtable), true, 'открытая таблица запоминается');
  await du.focus();
  await page.keyboard.press('Alt+t');
  assert.ok(await page.locator(chain + ' .tr-dt').isHidden(), 'Alt+T закрывает');
  await du.fill(duWas);
  ok('таблица производных: у поля с курсором (Alt+T), 22 производные и 5 правил, вставка функции и производной, выделенное вместо переменной, поиск, параметр n, неверное a не вставляется');
  await gcell(0, 1).locator('.tr-field').fill(d0was);
  ok('«Шаблон»: у каждого поля подсказка и «заполнить»; от ИИ — проверенное, неверное заменено ответом тренажёра; подсказка к производной');

  /* 2а. Свободная запись цепочки: пустая цепочка, свои буквы и обозначения производных */
  await page.click(chain + ' .tr-chain-seg button[data-mode="free"]');
  assert.ok(await page.isVisible(chain + ' .tr-free-empty'), 'свободная цепочка начинается пустой');
  assert.equal(await page.locator(chain + ' .tr-crow').count(), 0);
  const fcell = (k) => page.locator(chain + ' .tr-crow').nth(k);
  await page.click(chain + ' .tr-free-add');
  assert.equal(await page.evaluate(() => document.activeElement.className), 'tr-fname', 'фокус — в поле буквы нового звена');
  // нижнее звено записываем первым: порядок любой
  await page.keyboard.type('w');
  await page.keyboard.press('Enter');
  await page.keyboard.type('sin(3x)');
  await page.keyboard.press('Enter');
  await page.keyboard.type('dw/dv');
  await page.keyboard.press('Enter');
  await page.keyboard.type('3cos(3x)');
  await page.waitForFunction(() => /записано через x.*dw\/dx/.test(document.querySelectorAll('#tr-panel-chain .tr-crow .tr-csub')[1].textContent));
  assert.equal(await fcell(0).locator('.tr-mark').nth(1).getAttribute('data-s'), 'bad');
  await fcell(0).locator('.tr-flabel').fill('dw/dx');
  await page.click(chain + ' .tr-free-add');
  await page.keyboard.type('x');
  await page.waitForFunction(() => /переменная примера/.test(document.querySelectorAll('#tr-panel-chain .tr-crow')[1].querySelector('.tr-csub').textContent));
  await fcell(1).locator('.tr-fname').fill('f');
  await fcell(1).locator('.tr-field').nth(0).fill('e^w');
  await fcell(1).locator('.tr-field').nth(0).focus();
  assert.deepEqual(await page.locator('.tr-keys-vars .tr-key').allTextContents(), ['w', 'x'], 'клавиши переменных — буквы других звеньев и x');
  await fcell(1).locator('.tr-flabel').fill("f'(w)");
  await fcell(1).locator('.tr-field').nth(1).fill('f');
  await page.waitForSelector(chain + ' .tr-chain-free .tr-asm:not([hidden]) .katex');
  assert.equal(await page.getAttribute(chain + ' .tr-compose', 'data-s'), 'ok');
  assert.match(await page.textContent(chain + ' .tr-asm'), /w/);
  ok('свободная запись: пустая цепочка, свои буквы (w, f), обозначения dw/dx и f\'(w), ошибки обозначения и буквы, сборка в любом порядке');
  await page.locator(chain + ' .tr-free-del').nth(0).click();
  assert.equal(await page.locator(chain + ' .tr-crow').count(), 1);
  await page.click('.tr-undo');
  await page.waitForFunction(() => document.querySelectorAll('#tr-panel-chain .tr-crow').length === 2);
  assert.equal(await page.getAttribute(chain + ' .tr-compose', 'data-s'), 'ok');
  const savedFree = await page.evaluate(() => { const s = MC.trainer.chainRule.store(); return { mode: s.prefs.chainMode, free: s.problems.find((q) => q.id === s.cur).st.chain.free.map((l) => l.n).join('') }; });
  assert.deepEqual(savedFree, { mode: 'free', free: 'wf' });
  ok('звено убирается с «Отменить»; цепочка и режим хранятся у тренажёра');
  // вид «Строчный»: звено и его производная — каждое на своей строке; значения и проверка сохраняются
  const freeVals = await page.locator(chain + ' .tr-field').evaluateAll((els) => els.map((e) => e.value));
  await page.click(chain + ' .tr-layout-seg [data-layout="rows"]');
  assert.equal(await page.locator(chain + ' .tr-crow.one').count(), 4, 'по строке на звено и на производную');
  assert.equal(await page.locator(chain + ' .tr-crow.der').count(), 2);
  assert.ok(await page.locator(chain + ' .tr-chain-hd').isHidden(), 'заголовки колонок скрыты');
  assert.deepEqual(await page.locator(chain + ' .tr-field').evaluateAll((els) => els.map((e) => e.value)), freeVals, 'записи на месте');
  assert.equal(await page.getAttribute(chain + ' .tr-compose', 'data-s'), 'ok');
  const dRow = await page.locator(chain + ' .tr-crow.der').nth(0).boundingBox();
  const lRow = await page.locator(chain + ' .tr-crow.one:not(.der)').nth(0).boundingBox();
  assert.ok(dRow.y > lRow.y + lRow.height - 8 && Math.abs(dRow.x - lRow.x) < 2, 'производная — под звеном');
  await page.locator(chain + ' .tr-crow.der .tr-field').nth(0).click();
  assert.ok(await page.evaluate(() => document.querySelector('.tr-kb').previousElementSibling.classList.contains('der')), 'клавиатура — под полем производной');
  assert.equal(await page.evaluate(() => MC.trainer.chainRule.store().prefs.chainLayout), 'rows');
  await page.click(chain + ' .tr-chain-seg [data-mode="guided"]');
  assert.equal(await page.locator(chain + ' .tr-crow.one').count(), 4, '«Строчный» и в «Шаблоне»');
  await page.click(chain + ' .tr-chain-seg [data-mode="free"]');
  await page.click(chain + ' .tr-layout-seg [data-layout="cols"]');
  assert.equal(await page.locator(chain + ' .tr-crow.one').count(), 0);
  assert.equal(await page.locator(chain + ' .tr-crow').count(), 2, '«Колоночный» — звено и производная в одной строке');
  ok('вид цепочки: «Колоночный» и «Строчный» (как в тетради) в обоих режимах, записи и клавиатура на месте, выбор хранится');
  // все звенья уже есть — «Следующее звено» предупреждает
  await page.click(chain + ' .tr-free-next');
  assert.ok(await page.isVisible(chain + ' .tr-free-alert'), 'предупреждение «все звенья уже есть»');
  assert.equal(await page.locator(chain + ' .tr-crow').count(), 2);
  // помощь ИИ с проверкой тренажёра: очищаем цепочку и строим её кнопками
  await page.click(chain + ' .tr-free-clear');
  const asked = requests.length;
  await page.click(chain + ' .tr-free-next');
  await page.waitForFunction(() => document.querySelector('#tr-panel-chain .tr-fname') && document.querySelector('#tr-panel-chain .tr-fname').value === 'f');
  await page.waitForSelector(chain + ' .tr-fitem[data-kind="fill"]');
  assert.match(await page.textContent(chain + ' .tr-fitem'), /ИИ ошибся/, 'неверное звено от ИИ отвергнуто, подставлен эталон');
  const req = requests[asked];
  assert.ok(req && req.json_schema.properties.n, 'запрос «заполнить» — со схемой звена');
  assert.match(req.messages.map((m) => m.content).join('\n'), /THIS LINK/);
  await page.click(chain + ' .tr-free-add');
  await page.locator(chain + ' .tr-fhelp-b').nth(2).click();
  await page.waitForSelector(chain + ' .tr-fitem .tr-src[data-src="ai"]');
  assert.match(await page.textContent(chain + ' .tr-fitem:has(.tr-src[data-src="ai"])'), /последним/);
  const idle = () => page.waitForFunction(() => !document.querySelector('#tr-panel-chain .tr-free-busy'));
  await idle();
  // поле «буква» второго звена: заполнить
  await fcell(1).locator('.tr-fh-b').nth(1).click();
  await page.waitForFunction(() => document.querySelectorAll('#tr-panel-chain .tr-fname')[1].value !== '');
  await idle();
  await page.locator(chain + ' .tr-fhelp-b').nth(3).click();
  await idle();
  assert.equal(await page.locator(chain + ' .tr-fitem:has(.tr-src[data-src="ai"])').count(), 0, 'после заполнения звена его подсказки убраны');
  await page.click(chain + ' .tr-free-next');
  await idle();
  await page.waitForFunction(() => document.querySelector('#tr-panel-chain .tr-compose').dataset.s === 'ok');
  await page.click(chain + ' .tr-free-next');
  assert.ok(await page.isVisible(chain + ' .tr-free-alert'));
  const hf = await page.evaluate(() => { const s = MC.trainer.chainRule.store(); return s.problems.find((q) => q.id === s.cur).st.helpFree; });
  assert.deepEqual(hf, { h: 1, a: 4 });
  // «Проверить» у поля «буква» верхнего звена: верно, объяснение ИИ; проверка не снимает звёзд
  assert.equal(await fcell(0).locator('.tr-fh-ck').count(), 4, 'у каждого из четырёх полей звена — «проверить»');
  await fcell(0).locator('.tr-fh-ck').nth(0).click();
  await page.waitForSelector(chain + ' .tr-chain-free .tr-fitem[data-kind="check"][data-v="ok"]');
  assert.match(requests.filter((q) => q.json_schema && q.json_schema.properties.verdict).pop().messages[1].content, /field “letter of the link” of link 1[\s\S]*CORRECT/);
  assert.deepEqual(await page.evaluate(() => { const s = MC.trainer.chainRule.store(); return s.problems.find((q) => q.id === s.cur).st.helpFree; }), { h: 1, a: 4 });
  if (shots) {
    await page.locator(chain).screenshot({ path: path.join(shots, 'trainer-free-check-' + theme + '.png') });
    const vp = page.viewportSize();
    await page.setViewportSize({ width: 390, height: 900 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 391), '390 px без горизонтальной прокрутки');
    await page.locator(chain).screenshot({ path: path.join(shots, 'trainer-free-check-390-' + theme + '.png') });
    await page.setViewportSize(vp);
  }
  ok('помощь по звеньям и полям: ИИ готовит, тренажёр проверяет (неверное звено заменено эталоном), «все звенья уже есть», учёт помощи');
  await page.click(chain + ' .tr-chain-seg button[data-mode="guided"]');
  assert.equal(await linkIn(0).inputValue(), 'e^u', 'в «Шаблоне» прежняя цепочка на месте');
  ok('«Шаблон» и «Свободно» не мешают друг другу');

  /* 3. По шагам: начало из «Цепочки», строка, где появилась ошибка, «Что изменилось», итог */
  await page.click('#tr-tab-lines');
  assert.equal(await page.textContent('#tr-tab-lines'), 'По шагам');
  assert.ok(await page.locator('#tr-panel-lines .tr-lines-help').evaluate((d) => d.open), '«Как это работает» открыт, пока шагов нет');
  const line = (k) => page.locator('#tr-panel-lines .tr-lrow').nth(k);
  const lmark = (k) => line(k).locator('.tr-cline > .tr-mark');
  await page.click('#tr-panel-lines .tr-lines-from');
  assert.equal(await page.locator('#tr-panel-lines .tr-lrow').count(), 2, 'произведение из «Цепочки» — первая строка и её копия для упрощения');
  assert.match(await line(0).locator('.tr-field').inputValue(), /e\^\(sin\(3x\)\)/);
  assert.equal(await page.evaluate(() => document.activeElement === document.querySelectorAll('#tr-panel-lines .tr-field')[1]), true, 'фокус — во второй строке');
  assert.equal(await page.isVisible('#tr-panel-lines .tr-lines-start'), false);
  assert.equal(await page.locator('#tr-panel-lines .tr-lines-help').evaluate((d) => d.open), false, 'после начала «Как это работает» свёрнут');
  await line(1).locator('.tr-field').fill('3cos(3x) e^(sin(3x))');
  await line(1).locator('.tr-field').press('Enter');
  assert.equal(await page.locator('#tr-panel-lines .tr-lrow').count(), 3);
  assert.equal(await line(2).locator('.tr-field').inputValue(), '3cos(3x) e^(sin(3x))', 'Enter копирует строку ниже');
  await page.waitForFunction(() => /Все 3 шага верны/.test(document.querySelector('#tr-panel-lines .tr-lines-sum').textContent));
  await line(2).locator('.tr-field').fill('cos(3x) e^(sin(3x))');
  await page.waitForFunction(() => document.querySelectorAll('#tr-panel-lines .tr-lrow .tr-cline > .tr-mark')[2].dataset.s === 'bad');
  assert.equal(await lmark(1).getAttribute('data-s'), 'ok');
  assert.match(await line(2).locator('.tr-csub').textContent(), /Ошибка в этом шаге: строка выше верна/);
  assert.deepEqual(await line(2).locator('.tr-ldiff mark').allTextContents(), ['3', ' '], 'что изменилось: пропал множитель 3');
  assert.match(await page.textContent('#tr-panel-lines .tr-lines-sum'), /Ошибка в шаге 3/);
  await line(2).locator('.tr-field').press('Enter');
  await line(3).locator('.tr-field').fill('cos(3x)');
  await page.waitForFunction(() => /ошибка раньше, в шаге 3/.test(document.querySelectorAll('#tr-panel-lines .tr-lrow .tr-csub')[3].textContent));
  await line(3).locator('.tr-ldel').click();
  assert.equal(await page.locator('#tr-panel-lines .tr-lrow').count(), 3, 'шаг убирается кнопкой ×');
  ok('по шагам: начало из «Цепочки», Enter копирует строку, шаг с ошибкой, «Что изменилось», итог, ×');
  await shot(page, 'trainer-work');

  /* 3а. Анимация примера: график рисуется за точкой, затем таблица; анимация решения закрыта до решения */
  await page.waitForSelector('.tr-anim .tr-anim-plot svg path.curve');
  assert.equal(await page.locator('.tr-anim .tr-tab:has-text("Решение")').isDisabled(), true, '«Решение» закрыто до верного ответа');
  assert.match(await page.textContent('.tr-anim'), /откроется после верного ответа/);
  const seekAnim = (v) => page.evaluate((v) => { const s = document.querySelector('.tr-anim-scrub'); s.value = String(v); s.dispatchEvent(new Event('input')); }, v);
  await seekAnim(300);
  assert.match(await page.textContent('.tr-anim-cap'), /Точка бежит по оси/);
  assert.equal(await page.locator('.tr-anim-table tbody tr:not(.pending)').count(), 0, 'на шаге «График» таблица ещё пуста');
  await seekAnim(1000);
  const exRows = await page.locator('.tr-anim-table tbody tr').count();
  assert.ok(exRows >= 4, 'строк в таблице значений: ' + exRows);
  assert.equal(await page.locator('.tr-anim-table tbody tr.pending').count(), 0, 'в конце видны все строки');
  assert.match(await page.textContent('.tr-anim-cap'), /Таблица значений/);
  await page.click('.tr-anim-chip:has-text("График")');
  await page.waitForTimeout(400);
  assert.ok(Number(await page.inputValue('.tr-anim-scrub')) > 0, 'шаг «График» запускает анимацию');
  await page.click('.tr-anim-play');
  ok('анимация примера: график за точкой, затем таблица значений; шаги, ползунок, пауза; «Решение» закрыто до решения');

  /* 4. Ответ */
  await page.fill('.tr-input', 'cos(3x) e^(sin(3x))');
  await page.waitForSelector('.tr-preview .katex');
  ok('ввод показывается формулой');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.tr-fb.bad');
  assert.match(await page.textContent('.tr-fb.bad'), /Забыт множитель/);
  ok('неверный ответ: узнана типичная ошибка');
  assert.equal(await page.locator('.tr-hist').count(), 1);
  await page.fill('.tr-input', '');
  await page.press('.tr-input', 'ArrowUp');
  assert.equal(await page.inputValue('.tr-input'), 'cos(3x) e^(sin(3x))');
  ok('история попыток: ↑ возвращает прошлый ответ');
  await page.click('.tr-step:has-text("Подсказка 1")');
  await page.waitForSelector('.tr-reveal');
  await page.click('.tr-step:has-text("Звенья цепочки")');
  await page.waitForSelector('table.tr-layers .katex');
  ok('подсказка и звенья цепочки открываются');
  await page.fill('.tr-input', '3 e^{sin 3x} cos 3x');
  await page.click('.tr-input-wrap .b1');
  await page.waitForSelector('.tr-fb.ok');
  assert.equal(await page.getAttribute('.tr-pill >> nth=0', 'data-status'), 'solved');
  assert.ok(await page.locator('.tr-reveal.sol').count(), 'после решения видно эталонное решение');
  assert.ok(await page.locator('.tr-pfoot button:has-text("Следующий пример")').count(), 'кнопка «Следующий пример»');
  assert.equal(await page.evaluate(() => document.activeElement.classList.contains('tr-fb-next')), true, '«Следующий пример» под «Верно!» в фокусе');
  // перед решением — само задание; «Разобрать» открывает редактор без поля: пример наверху, черновик — запись функции
  assert.ok(await page.locator('.tr-reveal.sol .tr-recap .tr-recap-f .katex, .tr-reveal.sol .tr-recap .tr-recap-f .no-math').count(), 'задание повторено перед решением');
  // короткая формула — без полосы прокрутки; «Разобрать» — только значок
  assert.deepEqual(await page.$$eval('.tr-statement > .tr-display, .tr-reveal.sol .tr-recap-f', (els) => els.map((e) => e.scrollWidth - e.clientWidth > 0)), [false, false], 'ложной прокрутки у формулы нет');
  assert.equal((await page.textContent('.tr-statement .tr-ex-calc')).trim(), '', 'у «Разобрать» только значок');
  await page.click('.tr-statement .tr-ex-calc');
  await page.waitForSelector('dialog.mc-calc[open] .mc-calc-ex');
  assert.equal(await page.locator('.mc-calc .mc-tab.field').count(), 0, 'без поля — только черновики');
  const draft0 = await page.inputValue('.mc-calc-input');
  assert.equal(draft0, await page.inputValue('.mc-calc-ex-src'), 'первый черновик — запись функции');
  assert.equal(await page.locator('.mc-calc-will').isVisible(), false);
  assert.match(await page.textContent('.mc-calc-btns .b1'), /Готово/);
  await page.click('.mc-calc-btns .b1');
  await page.waitForSelector('dialog.mc-calc', { state: 'detached' });
  await page.click('.tr-reveal.sol .tr-ex-calc');
  await page.waitForSelector('dialog.mc-calc[open] .mc-calc-ex');
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog.mc-calc', { state: 'detached' });
  ok('задание повторено перед решением; «Разобрать» — пример в редакторе без поля, черновик с записью функции');
  assert.match(await page.textContent('.tr-fb.ok .tr-fb-next'), /Следующий пример/);
  ok('верный ответ в другой записи засчитан, пример решён; «Следующий пример» — сразу под «Верно!», Enter нажимает его');
  await shot(page, 'trainer-solved');
  // анимация решения: звенья, касательная и график производной, таблица-проверка
  await page.click('.tr-anim .tr-tab:has-text("Решение")');
  await page.waitForSelector('.tr-anim-steps .katex');
  assert.equal(await page.locator('.tr-anim-plot svg').count(), 2, 'функция с касательной и производная под ней');
  await seekAnim(500);
  assert.match(await page.textContent('.tr-anim-cap'), /наклон касательной/);
  assert.match(await page.textContent('.tr-anim-read'), /наклон касательной/);
  assert.ok(await page.locator('.tr-anim-plot svg .curve.warm').count(), 'касательная нарисована');
  await seekAnim(1000);
  assert.equal(await page.locator('.tr-anim-step').count(), 3, 'три звена: f = e^u, u = sin v, v = 3x');
  const solRows = await page.locator('.tr-anim-table tbody tr').count();
  assert.ok(solRows >= 4);
  assert.equal(await page.locator('.tr-anim-ok').count(), solRows);
  assert.equal(await page.locator('.tr-anim-ok.bad').count(), 0, 'в каждой строке произведение = разностной производной');
  assert.match(await page.textContent('.tr-anim-table thead'), /Произведение.*Разностная/);
  await shot(page, 'trainer-anim-solution');
  await page.reload();
  await page.waitForSelector('.tr-anim-steps .katex');
  assert.equal(await page.getAttribute('.tr-anim .tr-tab:has-text("Решение")', 'aria-selected'), 'true', 'открытая вкладка анимации хранится');
  ok('анимация решения: звенья и производные, касательная и график производной, таблица — произведение равно разностной производной');

  /* 5. Наставник видит пример и ход решения; у каждого примера свой диалог */
  await page.click('#tr-tab-notes');
  await page.fill('#tr-panel-notes textarea', 'u = 3x, v = sin u');
  await page.click('button:has-text("Проверить ход с наставником")');
  await page.waitForSelector('.assistant:not([hidden])');
  await page.waitForFunction(() => document.querySelector('.assistant-msg.bot .assistant-answer strong'));
  const chat = requests[requests.length - 1];
  assert.equal(chat.stream, true);
  const sys = chat.messages[0].content;
  assert.match(sys, /тренажёре/);
  assert.match(sys, /Эталон — только для наставника/);
  assert.match(sys, /e\^\{\\sin 3x\}/);
  assert.match(sys, /u = 3x, v = sin u/);
  assert.match(sys, /статус — решён/);
  assert.match(sys, /Ход решения ученика/);
  assert.match(sys, /звенья собираются в исходную функцию/);
  assert.match(sys, /здесь появилась ошибка/);
  ok('наставник получил пример, эталон, цепочку, выкладки, заметки и статус');
  await shot(page, 'trainer-tutor');
  await page.click('.tr-pfoot button:has-text("Следующий пример")');
  await page.waitForTimeout(200);
  assert.equal(await page.getAttribute('.tr-pill[aria-current="true"]', 'data-status'), 'new');
  assert.equal(await page.locator('.assistant-msg').count(), 0, 'у второго примера — свой (пустой) диалог');
  assert.equal(await page.inputValue('#tr-panel-notes textarea'), '', 'у второго примера свои заметки');
  await page.click('.tr-pill >> nth=0');
  await page.waitForTimeout(200);
  assert.ok((await page.locator('.assistant-msg').count()) >= 2, 'диалог первого примера сохранился');
  ok('«Следующий пример» ведёт к нерешённому; у каждого примера свой диалог и ход решения');
  await page.keyboard.press('Escape');

  /* 6. Перезагрузка: примеры, статус и ход решения сохранились */
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('.tr-pill');
  assert.equal(await page.locator('.tr-pill').count(), 2);
  assert.equal(await page.getAttribute('.tr-pill >> nth=0', 'data-status'), 'solved');
  assert.equal(await page.inputValue('#tr-panel-notes textarea'), 'u = 3x, v = sin u');
  await page.click('#tr-tab-chain');
  assert.equal(await page.locator('#tr-panel-chain .tr-field').nth(3).inputValue(), 'cos(3x)*3');
  await page.click('.tr-work-toggle');
  assert.equal(await page.isVisible('#tr-panel-chain'), false);
  await page.click('.tr-work-toggle');
  ok('после перезагрузки всё на месте; ход решения сворачивается');
  /* 7. Свёрнутый заказ, слабые места, итог серии, похожий пример, горячие клавиши */
  assert.ok(await page.locator('.tr-card.compact').count(), 'после заказа настройки свёрнуты');
  assert.match(await page.textContent('.tr-order-sum'), /Средний · найти производную · 3 примера/);
  await page.click('.tr-order-mini button:has-text("Настроить")');
  assert.equal(await page.locator('.tr-card.compact').count(), 0);
  await page.click('.tr-fold');
  assert.ok(await page.locator('.tr-card.compact').count());
  ok('заказ свёрнут в строку: «Заказать ещё», «Настроить», «Свернуть настройки»');
  await page.click('.tr-pill >> nth=1');
  await page.fill('.tr-input', '-2x/(x^2+1)');
  await page.press('.tr-input', 'Enter');
  await page.waitForSelector('.tr-fb.bad');
  assert.match(await page.textContent('.tr-weak'), /ошибка в знаке · 1/);
  ok('вид ошибки учтён: «ошибка в знаке» среди частых ошибок');
  await page.click('.tr-cmp-btn');
  await page.waitForSelector('.tr-cmp svg path.curve.warm');
  assert.equal(await page.locator('.tr-cmp svg path.curve.accent').count(), 1);
  assert.match(await page.textContent('.tr-cmp figcaption'), /верная производная.*ваш ответ/);
  assert.equal(await page.getAttribute('.tr-cmp-btn', 'aria-expanded'), 'true');
  await page.fill('.tr-input', 'x/(x^2+1)');
  await page.press('.tr-input', 'Enter');
  await page.waitForFunction(() => document.querySelector('.tr-fb.bad') && document.querySelector('.tr-cmp svg'));
  ok('«Сравнить на графике»: верная производная и ответ на одном графике; открыт и для следующей попытки');
  await shot(page, 'trainer-compare');
  await page.fill('.tr-input', '2x/(x^2+1)');
  await page.click('.tr-input-wrap .b1');
  await page.waitForSelector('.tr-summary');
  const sumText = await page.textContent('.tr-summary');
  assert.match(sumText, /Серия пройдена/);
  assert.match(sumText, /Решено 2 из 2/);
  assert.match(sumText, /ошибка в знаке/);
  assert.match(await page.textContent('.tr-summary .b1'), /Похожие на примеры с ошибками/);
  ok('итог серии: решено, звёзды, ошибки и совет — повторить похожие');
  await shot(page, 'trainer-summary');
  const n0 = requests.length;
  await page.click('.tr-summary .b1');
  await page.waitForFunction(() => document.querySelectorAll('.tr-pill').length === 3);
  const simReq = requests[n0].messages[1].content;
  assert.match(simReq, /похожим на один из этих/);
  assert.match(simReq, /ln\(x\^2\+1\)/);
  assert.equal(await page.getAttribute('.tr-pill >> nth=2', 'aria-current'), 'true');
  ok('«Похожие на примеры с ошибками» заказывает у ИИ примеры того же устройства');
  await page.keyboard.press('Alt+Comma');
  assert.equal(await page.getAttribute('.tr-pill >> nth=1', 'aria-current'), 'true');
  await page.keyboard.press('Alt+Period');
  assert.equal(await page.getAttribute('.tr-pill >> nth=2', 'aria-current'), 'true');
  await page.keyboard.press('Alt+KeyH');
  await page.waitForSelector('.tr-reveal');
  ok('горячие клавиши: Alt+, / Alt+. — соседние примеры, Alt+H — подсказка');
  assert.match(await page.getAttribute('.tr-pill >> nth=2', 'class'), /\bgap\b/);
  assert.match(await page.textContent('.tr-review'), /Повторить трудные \(2\)/);
  await page.click('.tr-pill >> nth=1');
  await page.click('.tr-pfoot button:has-text("Решить заново")');
  await page.waitForSelector('.tr-problem[data-status="new"]');
  assert.equal(await page.locator('.tr-reveal.sol').count(), 0, 'решение скрыто');
  assert.equal(await page.locator('.tr-hist').count(), 0, 'прошлые попытки скрыты');
  assert.match(await page.textContent('.tr-phead'), /повтор/);
  assert.match(await page.textContent('.tr-review'), /\(1\)/);
  await page.click('.tr-review');
  await page.waitForFunction(() => document.querySelector('.tr-pill[aria-current="true"]').textContent === '1' && document.querySelector('.tr-pill').dataset.status === 'new');
  assert.equal(await page.locator('.tr-review').count(), 0);
  ok('«Решить заново» и «Повторить трудные»: решение и попытки скрыты, заказы в ленте разделены');
  assert.deepEqual(errors, []);
  await ctx.close();

  /* 8. Без сервера: карточка и встроенный набор; узкий экран */
  const off = await newPage('trainers/chain-rule/index.html', 'http://127.0.0.1:9', 390);
  await off.page.waitForSelector('.tr-server[data-status="offline"]');
  await off.page.click('button:has-text("Заказать примеры")');
  await off.page.waitForSelector('.tr-off');
  await off.page.click('.tr-off button:has-text("Встроенные примеры")');
  await off.page.waitForSelector('.tr-problem');
  assert.equal(await off.page.locator('.tr-pill').count(), 3);
  const overflow = await off.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(overflow <= 1, 'горизонтальная прокрутка на 390 px: +' + overflow);
  await off.page.click('.tr-step.quiet');
  await off.page.waitForSelector('.tr-reveal.sol .katex, .tr-reveal.sol .no-math');
  assert.equal(await off.page.getAttribute('.tr-pill[aria-current="true"]', 'data-status'), 'shown');
  ok('без сервера: подсказка, встроенный набор, решение по шаблону; 390 px без прокрутки');
  await shot(off.page, 'trainer-offline-390', true);

  /* 8а. Контрольная: ответы записываются без проверки, проверка — все сразу; «Отменить» после очистки */
  const P = off.page;
  await P.click('.tr-order-mini button:has-text("Настроить")');
  await P.click('.tr-seg button:has-text("Контрольная")');
  assert.match(await P.textContent('.tr-order-sum'), /контрольная/);
  await P.click('.tr-actions button:has-text("встроенного набора")');
  await P.waitForFunction(() => document.querySelectorAll('.tr-pill').length === 6);
  assert.ok(await P.locator('.tr-phead .tr-tag.exam').count(), 'метка «Контрольная»');
  assert.ok(await P.locator('.tr-timer').count(), 'время идёт');
  for (const sel of ['.tr-work', '.tr-anim', '.tr-step', '.tr-pfoot button:has-text("Спросить наставника")', '.tr-pfoot button:has-text("Похожий пример")']) assert.equal(await P.locator(sel).count(), 0, sel);
  await P.fill('.tr-input', '1');
  await P.press('.tr-input', 'Enter');
  await P.waitForSelector('.tr-fb.info');
  assert.equal(await P.getAttribute('.tr-pill[aria-current="true"]', 'data-status'), 'answered');
  assert.equal(await P.locator('.tr-fb.bad, .tr-fb.ok').count(), 0, 'верно ли — не сказано');
  await shot(P, 'trainer-exam-390', true);
  await P.click('.tr-pfoot button:has-text("Завершить контрольную")');
  await P.waitForSelector('.tr-summary');
  assert.match(await P.textContent('.tr-summary'), /Контрольная: верно 0 из 3 · время \d+:\d\d/);
  assert.match(await P.textContent('.tr-feedback'), /Ваш ответ на контрольной/);
  assert.equal(await P.getAttribute('.tr-pill >> nth=3', 'data-status'), 'shown');
  assert.ok(await P.locator('.tr-step, .tr-reveal.sol').count(), 'после контрольной открыты решение и помощь');
  ok('контрольная: без подсказок и наставника, ответ записан без оценки, проверка всех сразу со временем');
  await P.click('.tr-strip button:has-text("Очистить список")');
  await P.waitForSelector('.tr-undo');
  assert.equal(await P.locator('.tr-pill').count(), 0);
  await P.click('.tr-undo');
  await P.waitForFunction(() => document.querySelectorAll('.tr-pill').length === 6);
  ok('«Очистить список» без вопроса, с «Отменить»: примеры вернулись');

  /* 8б. Последние контрольные, «Поделиться серией», печать */
  assert.match(await P.textContent('.tr-exams'), /Последние контрольные/);
  await P.click('.tr-exams summary');
  assert.match(await P.textContent('.tr-exams li'), /Простой · верно 0 из 3 · \d+:\d\d/);
  ok('история контрольных: уровень, верно из скольких, время');
  await P.evaluate(() => {
    window.__copied = null;
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => (window.__copied = t) } });
    window.print = () => (window.__printed = document.querySelector('.tr-print').innerText);
  });
  await P.click('.tr-share');
  await P.waitForFunction(() => window.__copied);
  const link = await P.evaluate(() => window.__copied);
  assert.match(link, /\/trainers\/chain-rule\/index\.html#share=[A-Za-z0-9_-]+$/);
  assert.match(await P.textContent('.tr-msg'), /Ссылка на серию скопирована \(3 примера\)/);
  await P.click('.tr-print-btn');
  const printed = await P.evaluate(() => window.__printed);
  assert.match(printed, /Цепное правило — разбор серии/);
  assert.match(printed, /3 примера: с подробным разбором — 3, для самостоятельного решения — 0/);
  assert.match(printed, /Памятка: цепное правило/);
  for (const re of [/Шаг 1\. Раскладываем функцию на звенья/, /Шаг 2\. Производная каждого звена/, /Шаг 3\. Собираем ответ по цепному правилу/, /Почему именно так, а не иначе/, /Проверка ответа/, /Значения совпадают/])
    assert.match(printed, re);
  assert.equal(await P.locator('.tr-print .tr-pr-item.solved').count(), 3, 'все три разобраны — три урока-разбора');
  assert.equal(await P.locator('.tr-print .tr-pr-answer').count(), 3, 'у каждого разбора рамка с ответом');
  assert.doesNotMatch(printed, /undefined|NaN|\[object/);
  assert.doesNotMatch(printed, /Ответы к задачам/, 'нерешённых нет — нет и страницы ответов');
  assert.equal(await P.locator('.tr-print').count(), 1, 'лист печати на странице до afterprint');
  await P.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  assert.equal(await P.locator('.tr-print').count(), 0, 'лист печати убран после печати');
  ok('«Поделиться серией» копирует ссылку; «Распечатать серию» — разбор каждого решённого примера по шагам с проверкой');
  // ссылку открывают на английской странице: примеры из набора приходят на английском, предложено решать как контрольную
  const en = await newPage(link.replace(base, '').replace('trainers/', 'en/trainers/'), 'http://127.0.0.1:9', 390);
  await en.page.waitForSelector('.tr-share-in');
  assert.match(await en.page.textContent('.tr-share-in'), /set of 3 problems\. It was sent as a test\./);
  assert.equal(await en.page.evaluate(() => location.hash), '', 'адрес очищен');
  await en.page.click('.tr-share-in button:has-text("Solve as a test")');
  await en.page.waitForFunction(() => document.querySelectorAll('.tr-pill').length === 3);
  assert.ok(await en.page.locator('.tr-phead .tr-tag.exam').count());
  assert.doesNotMatch(await en.page.textContent('.tr-ptitle'), /[а-яё]/i);
  const ovEn = await en.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(ovEn <= 1, 'горизонтальная прокрутка на 390 px: +' + ovEn);
  assert.deepEqual(en.errors, []);
  await en.ctx.close();
  ok('ссылка на серию открывается на другом языке и добавляет те же примеры как контрольную');

  /* 8в. Список примеров с фильтром, цель на день, справка о клавишах */
  await P.click('.tr-list-btn');
  await P.waitForSelector('.tr-list .tr-li .katex');
  const all = await P.locator('.tr-pill').count();
  assert.equal(await P.locator('.tr-li').count(), all);
  await P.click('.tr-list .tr-seg button:has-text("Трудные")');
  const hard = await P.locator('.tr-li').count();
  assert.ok(hard >= 3 && hard < all, 'трудные: ' + hard + ' из ' + all);
  await P.click('.tr-list .tr-seg button:has-text("Нерешённые")');
  const openN = await P.locator('.tr-li').count();
  assert.ok(openN >= 1, 'нерешённые: ' + openN);
  await P.locator('.tr-li').last().click();
  await P.waitForFunction(() => document.querySelector('.tr-list').hidden);
  ok('«Все примеры»: список с формулами, фильтры «Нерешённые» и «Трудные», щелчок открывает пример');
  // цель на день: решить один пример → «Сегодня решено 1 из 3»
  await P.selectOption('.tr-goal-sel', '3');
  const before = await P.evaluate(() => { const s = JSON.parse(localStorage.getItem('mc:trainer:chain-rule')); const d = new Date(); const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); return (s.stats.days || {})[k] || 0; });
  await P.click('.tr-pill >> nth=0');
  await P.click('.tr-pfoot button:has-text("Решить заново")');
  await P.waitForSelector('.tr-problem[data-status="new"]');
  const ans = await P.evaluate(() => { const st = MC.trainer.chainRule.store(); return st.problems.find((p) => p.id === st.cur).answer.expr; });
  const kind = await P.evaluate(() => { const st = MC.trainer.chainRule.store(); const p = st.problems.find((q) => q.id === st.cur); return p.kind === 'value' ? String(p.value) : null; });
  await P.fill('.tr-input', kind || ans);
  await P.press('.tr-input', 'Enter');
  await P.waitForSelector('.tr-fb.ok');
  assert.match(await P.textContent('.tr-goal'), new RegExp('Сегодня решено ' + (before + 1) + ' из 3'));
  assert.match(await P.textContent('.tr-goal'), /дней подряд: 1/);
  ok('цель на день: счёт решённых за сегодня и дни подряд');
  await P.keyboard.press('Escape');
  await P.click('body', { position: { x: 5, y: 5 } });
  await P.keyboard.press('?');
  await P.waitForSelector('dialog.tr-keys-dlg[open]');
  assert.match(await P.textContent('dialog.tr-keys-dlg'), /Alt\s*\+\s*H/);
  await P.keyboard.press('Escape');
  await P.waitForFunction(() => !document.querySelector('dialog.tr-keys-dlg').open);
  await P.fill('.tr-input', '?');
  assert.equal(await P.evaluate(() => document.querySelector('dialog.tr-keys-dlg').open), false, '«?» в поле ответа — просто символ');
  ok('справка о клавишах: по «?» вне поля ввода и кнопкой «Клавиши»; Esc закрывает');

  /* 8г. Резервная копия: сохранить в файл → очистить → загрузить → отменить */
  assert.ok(!/null|undefined/.test(await P.textContent('.trainer-hero')), 'в шапке нет «null»');
  const pills = await P.locator('.tr-pill').count();
  const solvedBefore = await P.textContent('.tr-stats');
  const [dl] = await Promise.all([P.waitForEvent('download'), P.click('.tr-backup button:has-text("Сохранить в файл")')]);
  assert.match(dl.suggestedFilename(), /^chain-rule-\d{4}-\d\d-\d\d\.json$/);
  const file = path.join(os.tmpdir(), 'qa-trainer-backup.json');
  await dl.saveAs(file);
  const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(saved.problems.length, pills);
  await P.setInputFiles('.tr-backup input[type=file]', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"format":"чужой"}') });
  await P.waitForSelector('.tr-backup-st:has-text("не файл тренажёра")');
  assert.equal(await P.locator('.tr-pill').count(), pills, 'чужой файл ничего не меняет');
  await P.click('.tr-strip button:has-text("Очистить список")');
  await P.waitForFunction(() => !document.querySelector('.tr-pill'));
  await P.evaluate(() => {
    const st = MC.trainer.chainRule.store();
    st.stats.solved = { 1: 0, 2: 0, 3: 0 };
  });
  await P.setInputFiles('.tr-backup input[type=file]', file);
  await P.waitForSelector('.tr-msg:has-text("загружена из файла")');
  assert.equal(await P.locator('.tr-pill').count(), pills, 'примеры вернулись');
  assert.equal(await P.textContent('.tr-stats'), solvedBefore, 'счёт вернулся');
  assert.equal(await P.locator('.tr-backup-st').textContent(), '', 'сообщение об ошибке убрано');
  assert.equal(await P.locator('#tr-order > .tr-card').count(), 1, 'карточка заказа одна');
  await P.click('.tr-msg .tr-undo');
  await P.waitForFunction(() => !document.querySelector('.tr-pill'));
  ok('резервная копия: файл с примерами и счётом, чужой файл отклонён, загрузка и «Отменить»');
  await P.setInputFiles('.tr-backup input[type=file]', file);
  await P.waitForSelector('.tr-pill');

  /* 8д. Помощь по звеньям: «Подсказка» и «Ответ» над каждым звеном, «Подставить» */
  const ci = await P.evaluate(() => {
    const T = MC.trainer.chainRule._pure;
    return MC.trainer.chainRule.store().problems.findIndex((q) => !q.exam && T.chainPlan(q));
  });
  assert.ok(ci >= 0, 'в серии есть пример-цепочка');
  await P.click('.tr-pill >> nth=' + ci);
  if (await P.locator('.tr-pfoot button:has-text("Решить заново")').count()) await P.click('.tr-pfoot button:has-text("Решить заново")');
  await P.waitForSelector('#tr-tab-chain');
  if ((await P.getAttribute('#tr-tab-chain', 'aria-selected')) !== 'true') await P.click('#tr-tab-chain');
  await P.waitForSelector('#tr-panel-chain .tr-chelp');
  const nLinks = await P.locator('#tr-panel-chain .tr-krow').count();
  assert.equal(await P.locator('#tr-panel-chain .tr-chelp').count(), nLinks, 'над каждым звеном — строка помощи');
  await P.locator('.tr-chelp-hint').first().click();
  await P.waitForSelector('#tr-chelp-0 .tr-chelp-text .katex');
  assert.match(await P.textContent('.tr-chelp-hint >> nth=0'), /Ещё подсказка/);
  await P.locator('.tr-chelp-hint').first().click();
  assert.equal(await P.locator('#tr-chelp-0 .tr-chelp-text').count(), 2, 'вторая подсказка — как взять производную');
  assert.equal(await P.locator('.tr-chelp-hint >> nth=0').isHidden(), true, 'подсказки кончились — кнопка скрыта');
  for (let k = 0; k < nLinks; k++) {
    await P.locator('.tr-chelp-ans').nth(k).click();
    await P.waitForSelector('#tr-chelp-' + k + ' .tr-cans');
    assert.match(await P.textContent('#tr-chelp-' + k + ' .tr-cans-col.mine'), /Ваш вариант/);
    await P.click('#tr-chelp-' + k + ' .tr-cans-foot button:has-text("Подставить")');
  }
  await P.waitForSelector('#tr-panel-chain .tr-compose[data-s="ok"]');
  assert.equal(await P.locator('#tr-panel-chain .tr-cans-tag[data-s="same"]').count(), 2 * nLinks, 'ваш вариант совпадает с ответом');
  const help = await P.evaluate(() => { const s = MC.trainer.chainRule.store(); return s.problems.find((q) => q.id === s.cur).st.help; });
  assert.deepEqual(Object.keys(help.a).length, nLinks);
  assert.equal(help.h[0], 2);
  ok('помощь по звеньям: две подсказки, ответ рядом с вариантом ученика, «Подставить» — цепочка верна');

  /* 8е. «Решить весь пример»: верные звенья остаются с пометкой, неверное строится заново, в ответе — верный ответ */
  const wrongLink = await P.evaluate(() => {
    const s = MC.trainer.chainRule.store();
    const q = s.problems.find((x) => x.id === s.cur);
    return q.fn.args.join('+') + '+7';
  });
  await P.fill('#tr-panel-chain .tr-krow >> nth=1 >> .tr-field >> nth=0', wrongLink);
  await P.click('.tr-solve-all');
  await P.waitForSelector('#tr-panel-chain .tr-kept');
  await P.waitForSelector('#tr-panel-chain .tr-compose[data-s="ok"]');
  assert.equal(await P.locator('#tr-panel-chain .tr-kept').count(), nLinks, 'у каждого звена — пометка');
  assert.equal(await P.locator('#tr-panel-chain .tr-kept[data-k="both"]').count(), nLinks - 1, 'верные звенья автора оставлены');
  assert.equal(await P.locator('#tr-panel-chain .tr-kept[data-k="new"]').count(), 1, 'неверное звено построено заново');
  assert.notEqual(await P.inputValue('.tr-input'), '', 'в поле ответа — ответ');
  assert.equal(await P.getAttribute('.tr-problem', 'data-status'), 'shown');
  if (shots) await P.locator('.tr-problem').screenshot({ path: path.join(shots, 'trainer-solve-all-390.png') });
  await P.click('.tr-msg .tr-undo');
  await P.waitForFunction(() => !document.querySelector('#tr-panel-chain .tr-kept'));
  assert.notEqual(await P.getAttribute('.tr-problem', 'data-status'), 'shown', '«Отменить» вернул как было');
  ok('«Решить весь пример»: верные звенья оставлены с пометкой, неверное построено заново, ответ записан; «Отменить»');
  const overflow2 = await P.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(overflow2 <= 1, 'горизонтальная прокрутка на 390 px: +' + overflow2);
  assert.deepEqual(off.errors, []);
  await off.ctx.close();

  /* 8а. Полный дифференциал, «Единый вид»: под формой — те же звенья по переменным, общие с «По переменным» */
  {
    const share = Buffer.from(JSON.stringify({ v: 1, mode: 'train', problems: [{ bank: 'l1-total-square' }] })).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const t = await newPage('trainers/chain-rule/index.html#share=' + share, 'http://127.0.0.1:9');
    const P = t.page;
    await P.click('.tr-share-in .tr-actions button');
    await P.waitForSelector('.tr-total-view');
    await P.click('.tr-total-view button:nth-child(2)');
    await P.waitForSelector('.tr-w-chains');
    assert.equal(await P.locator('.tr-w-chain').count(), 2, 'звенья для каждой переменной');
    // анимация всего примера: все переменные сразу, три вида; решение закрыто, пока не найдены все частные
    await P.waitForSelector('.tr-anim-total .tr-anim-plot svg');
    assert.equal(await P.locator('.tr-anim-total [role="tab"]:nth-child(2)').isDisabled(), true, 'вкладка «Решение» закрыта');
    assert.equal(await P.locator('.tr-anim-total .tr-ta-slices .tr-anim-plot').count(), 2, 'график среза по каждой переменной');
    await P.click('.tr-anim-total [data-view="3d"]');
    await P.waitForSelector('.tr-anim-total svg.pl3');
    await P.click('.tr-anim-total [data-view="graph"]');
    await P.waitForSelector('.tr-anim-total svg.tr-gr');
    assert.equal(await P.locator('.tr-anim-total .tr-gr .gnode').count(), 4, 'граф: два входа, звено и функция');
    await P.click('.tr-anim-total [data-view="2d"]');
    await P.waitForSelector('.tr-anim-total .tr-ta-grid');
    const dups = await P.evaluate(() => { const ids = [...document.querySelectorAll('[id]')].map((e) => e.id); return ids.filter((x, i) => ids.indexOf(x) !== i); });
    assert.deepEqual(dups, [], 'id на странице не повторяются');
    const f0 = P.locator('.tr-w-chain[data-k="0"] .tr-panel:not([hidden]) .tr-field');
    const vals = ['u^2', '2u', '2w+3b', '2'];
    for (let j = 0; j < vals.length; j++) await f0.nth(j).fill(vals[j]);
    await P.waitForSelector('.tr-w-chain[data-k="0"] .tr-compose[data-s="ok"]');
    assert.equal(await P.locator('.tr-kb:not([hidden])').count(), 1, 'одна клавиатура формул на странице');
    await P.click('.tr-w-chain[data-k="0"] button:has-text("Перенести в ответ")');
    assert.notEqual(await P.inputValue('.tr-w-input >> nth=0'), '', 'производная перенесена в строку формы');
    await P.click('.tr-total-view button:nth-child(1)');
    await P.waitForSelector('.tr-total-tab');
    const sf = P.locator('.tr-panel:not([hidden]) .tr-field');
    assert.deepEqual(await Promise.all([0, 1, 2, 3].map((j) => sf.nth(j).inputValue())), vals, 'в «По переменным» — те же звенья');
    await P.click('.tr-total-tab:nth-child(2)');
    await P.locator('.tr-panel:not([hidden]) .tr-field').first().fill('u^2');
    await P.waitForTimeout(300);
    await P.click('.tr-total-view button:nth-child(2)');
    await P.waitForSelector('.tr-w-chains');
    assert.equal(await P.inputValue('.tr-w-chain[data-k="1"] .tr-panel:not([hidden]) .tr-field >> nth=0'), 'u^2', 'правка в «По переменным» видна в «Едином виде»');
    assert.deepEqual(t.errors, []);
    // решение показано — открывается анимация решения: шаги, ΔF ≈ dF и проверка градиента
    await P.click('.tr-whole-card .tr-step.quiet');
    await P.waitForSelector('.tr-anim-total');
    await P.click('.tr-anim-total [role="tab"]:nth-child(2)');
    await P.waitForSelector('.tr-anim-total .tr-ta-diff');
    await P.$eval('.tr-anim-total .tr-anim-scrub', (r) => { r.value = '1000'; r.dispatchEvent(new Event('input', { bubbles: true })); });
    assert.equal(await P.locator('.tr-anim-total .tr-ta-check .tr-anim-ok:not(.bad)').count(), await P.locator('.tr-anim-total .tr-ta-check tbody tr').count(), 'градиент сходится во всех точках');
    assert.deepEqual(t.errors, []);
    ok('Полный дифференциал, «Единый вид»: звенья по переменным под формой, общие с «По переменным» в обе стороны; «Перенести в ответ»; анимация всего примера (2D / 3D / Граф, решение после показа)');
    await t.ctx.close();
  }

  /* 8б. Условие под рукой: закреплено под шапкой, пока прокручивается этот пример */
  for (const width of [1440, 390]) {
    const share = Buffer.from(JSON.stringify({ v: 1, mode: 'train', problems: [{ bank: 'l1-total-square' }] })).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const t = await newPage('trainers/chain-rule/index.html#share=' + share, 'http://127.0.0.1:9', width);
    const P = t.page;
    await P.click('.tr-share-in .tr-actions button');
    await P.waitForSelector('.tr-statement .tr-pin-btn');
    await P.evaluate(() => (document.documentElement.style.scrollBehavior = 'auto'));
    const shown = () => P.evaluate(() => document.querySelector('.tr-mini').classList.contains('show'));
    const scrollTo = (js) => P.evaluate(js).then(() => P.waitForTimeout(250));
    assert.equal(await shown(), false, 'условие на экране — строки нет');
    assert.equal(await P.getAttribute('.tr-mini', 'aria-hidden'), 'true');
    await scrollTo(() => scrollTo(0, document.querySelector('.tr-anim, .tr-anim-total').getBoundingClientRect().top + scrollY));
    assert.equal(await shown(), true, 'задание ушло под шапку — условие закреплено');
    const box = await P.evaluate(() => {
      const m = document.querySelector('.tr-mini').getBoundingClientRect();
      return { top: Math.round(m.top), header: Math.round(document.querySelector('.site-header').getBoundingClientRect().bottom), pinned: document.documentElement.classList.contains('tr-pinned') };
    });
    assert.ok(Math.abs(box.top - box.header) <= 1, 'строка прилегает к шапке: ' + JSON.stringify(box));
    assert.ok(box.pinned, 'отступ прокрутки под строкой');
    assert.match(await P.textContent('.tr-mini-task'), /частные производные/);
    await P.click('.tr-mini-main');
    assert.equal(await P.getAttribute('.tr-mini-main', 'aria-expanded'), 'true');
    assert.ok(await P.isVisible('.tr-mini-full .tr-mini-ff .katex'), 'развёрнуто: формула целиком');
    assert.match(await P.textContent('.tr-mini-ft'), /полный дифференциал/);
    await P.keyboard.press('Escape');
    assert.equal(await P.getAttribute('.tr-mini-main', 'aria-expanded'), 'false', 'Esc сворачивает');
    await P.keyboard.press('Alt+KeyU');
    assert.equal(await P.getAttribute('.tr-mini-main', 'aria-expanded'), 'true', 'Alt+U разворачивает');
    await P.keyboard.press('Alt+KeyU');
    assert.equal(await P.evaluate(() => MC.trainer.chainRule.store().prefs.pinOpen), false, 'выбор запоминается');
    // в конце карточки строка уходит вместе с примером
    await scrollTo(() => { const a = document.querySelector('.tr-problem').getBoundingClientRect(); scrollTo(0, a.bottom + scrollY - 120); });
    assert.equal(await shown(), false, 'карточка кончилась — строки нет');
    await scrollTo(() => scrollTo(0, document.querySelector('.tr-anim, .tr-anim-total').getBoundingClientRect().top + scrollY));
    assert.equal(await shown(), true);
    // «Вернуться к условию»
    await P.click('.tr-mini-tools .tr-ex-calc:has(svg path[d^="M12 19V6"])');
    await P.waitForFunction(() => document.querySelector('.tr-statement').getBoundingClientRect().top > 0);
    assert.equal(await shown(), false, 'после возврата к условию строка прячется');
    // булавка: не закреплять (настройка), включить снова под условием
    await scrollTo(() => scrollTo(0, document.querySelector('.tr-anim, .tr-anim-total').getBoundingClientRect().top + scrollY));
    await P.click('.tr-mini-tools .tr-pin-btn');
    assert.equal(await shown(), false, 'булавка выключена — строки нет');
    assert.equal(await P.getAttribute('.tr-statement .tr-pin-btn', 'aria-pressed'), 'false');
    await P.click('.tr-statement .tr-pin-btn');
    assert.equal(await P.getAttribute('.tr-statement .tr-pin-btn', 'aria-pressed'), 'true');
    await shot(P, 'trainer-pin-' + width);
    const over = await P.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(over <= 1, 'горизонтальная прокрутка: +' + over);
    assert.deepEqual(t.errors, []);
    ok('условие под рукой (' + width + ' px): закреплено под шапкой, пока виден пример; целиком — щелчок, Esc, Alt+U; «Вернуться к условию»; булавка');
    await t.ctx.close();
  }

  /* 9. Переводы */
  for (const L of ['en', 'uz']) {
    const t = await newPage(L + '/trainers/chain-rule/index.html', 'http://127.0.0.1:9');
    await t.page.click('.tr-actions .b2');
    await t.page.waitForSelector('.tr-problem');
    const text = await t.page.textContent('main');
    assert.ok(!/[а-яё]/i.test(text), L + ': кириллица на странице');
    assert.equal(await t.page.getAttribute('.langs a[aria-current="true"]', 'hreflang'), L);
    assert.match(await t.page.getAttribute('.langs a[hreflang="ru"]', 'href'), /trainers\/chain-rule\/index\.html$/);
    assert.deepEqual(t.errors, []);
    ok(L + ': страница, встроенный набор, переключатель языка');
    await shot(t.page, 'trainer-' + L);
    await t.ctx.close();
  }
  console.log('\nВсё в порядке: ' + steps.length + ' шагов.');
} catch (e) {
  console.error('\n✗ ' + (e.stack || e.message));
  process.exitCode = 1;
} finally {
  await browser.close();
  mock.close();
  site.close();
}

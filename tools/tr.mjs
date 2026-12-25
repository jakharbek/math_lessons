// Перевод уроков по предложениям: русская страница → сегменты → перевод → готовая страница с той же разметкой.
// Формулы, ссылки и код в сегменте заменены метками ⟦n⟧, поэтому перевод не может их испортить.
//
//   node tools/tr.mjs extract 7.2 [--lang uz] [--from 1 --to 120]   сегменты для переводчика: «номер<TAB>текст»
//   node tools/tr.mjs build   7.2 файл.tr [ещё.tr …] [--lang uz]    собрать <lang>/lessons/…/index.html (с проверками)
//   node tools/tr.mjs review  7.2 [--quotes] [--from … --to …]      пары ru/uz подряд — для сверки по предложениям
//   node tools/tr.mjs fix     7.2 файл.tr                           исправить отдельные сегменты готовой страницы
//   node tools/tr.mjs check   [7.2 …]                               только проверки готовых переводов
//
// Файл перевода: строка «номер<TAB>перевод»; каждая метка ⟦n⟧ и каждый тег исходного сегмента — ровно один раз.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CYR = /[А-Яа-яЁё]/;
const BLOCK = 'address article aside blockquote body caption colgroup col dd details div dl dt figcaption figure footer form h1 h2 h3 h4 h5 h6 head header hr html li link main meta nav ol p pre section style summary svg table tbody td tfoot th thead title tr ul'.split(' ');
const ATTRS = ['data-label', 'data-name', 'aria-label', 'data-title', 'title', 'alt', 'content', 'placeholder'];

/* ---------- роли цитат: словарь CLAUDE.md «Адрес цитаты» на языке перевода ---------- */
const KIND = { uz: { Теорема: 'teorema', Следствие: 'natija', Предложение: 'tasdiq', Лемма: 'lemma', Свойство: 'xossa', Пример: 'misol', Замечание: 'izoh', Упражнение: 'mashq' } };
const GEN = { теоремы: 'Теорема', следствия: 'Следствие', предложения: 'Предложение', леммы: 'Лемма', свойства: 'Свойство' };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function role(r, lang) {
  const K = KIND[lang];
  const num = (k, n) => (n ? n + '-' + K[k] : cap(K[k]));
  let m;
  if ((m = /^(Теорема|Следствие|Предложение|Лемма|Свойство|Пример|Замечание)(?: ([\d.]+))?$/.exec(r))) return num(m[1], m[2]);
  if ((m = /^Упражнение (\d+)( \(.+\))?$/.exec(r))) {
    const latin = { ' (а)': ' (a)', ' (б)': ' (b)', ' (в)': ' (c)', ' (г)': ' (d)', ' (д)': ' (e)' };
    return num('Упражнение', m[1]) + (m[2] ? latin[m[2]] || m[2] : '');
  }
  if ((m = /^Доказательство (\S+)(?: ([\d.]+))?$/.exec(r)) && GEN[m[1]]) return num(GEN[m[1]], m[2]) + 'ning isboti';
  return null; // «Определение (термин)» переводит человек: сегмент роли
}

/* ---------- разбор страницы на сегменты ---------- */
/** Возвращает [{a, b, raw, kind}] — куски html[a..b], которые нужно перевести, в порядке страницы. */
function segments(html) {
  const out = [];
  const add = (a, b, kind) => {
    while (a < b && /\s/.test(html[a])) a++;
    while (b > a && /\s/.test(html[b - 1])) b--;
    if (b > a) out.push({ a, b, raw: html.slice(a, b), kind });
  };
  const tag = /<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>|<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
  let start = 0;
  let sum = '';
  let m;
  while ((m = tag.exec(html))) {
    const name = m[2] && m[2].toLowerCase();
    const isScript = m[0].startsWith('<script');
    if (name && !isScript && !BLOCK.includes(name)) {
      attrs(m);
      continue;
    }
    add(start, m.index, sum || 'text');
    start = tag.lastIndex;
    if (isScript) {
      if (/type="application\/json"/.test(m[0])) {
        const at = m.index + m[0].indexOf('>') + 1;
        const body = html.slice(at, start - 9);
        for (const s of body.matchAll(/"((?:[^"\\]|\\.)*)"/g)) {
          if (/^\s*:/.test(body.slice(s.index + s[0].length))) continue; // ключ
          add(at + s.index + 1, at + s.index + s[0].length - 1, 'json');
        }
      }
      continue;
    }
    if (name) {
      attrs(m);
      if (name === 'summary') sum = m[1] ? '' : /data-kind="quote"/.test(m[3]) ? 'quote' : 'text';
    }
  }
  add(start, html.length, 'text');
  function attrs(mm) {
    if (!mm[3]) return;
    const base = mm.index + 1 + mm[1].length + mm[2].length;
    for (const x of mm[3].matchAll(/([\w-]+)=("([^"]*)"|'([^']*)')/g)) {
      const v = x[3] ?? x[4];
      if (x[1] === 'data-role') out.push(at(x, v, 'role'));
      else if (ATTRS.includes(x[1])) out.push(at(x, v, 'attr'));
      else if (x[1] === 'data-config') out.push(at(x, v, 'config'));
    }
    function at(x, v, kind) {
      const a = base + x.index + x[1].length + 2;
      return { a, b: a + v.length, raw: v, kind };
    }
  }
  return out.sort((p, q) => p.a - q.a).filter((s, i, arr) => {
    // атрибут внутри строчного тега лежит внутри текстового сегмента — его переводят вместе с сегментом
    const p = arr.slice(Math.max(0, i - 6), i).reverse().find((t) => t.a <= s.a && t.b >= s.b && t !== s);
    return !p;
  });
}

const MASK = /\$\$[\s\S]*?\$\$|\$(?:\\.|[^$\\])*\$|\\\([\s\S]*?\\\)|<a\b[^>]*>(?:<\/a>|\s*№(?:&nbsp;|\s)[\d–, ]*<\/a>)|<code\b[^>]*>[\s\S]*?<\/code>|<br\s*\/?>/g;
function mask(raw) {
  const parts = [];
  const flat = raw.replace(MASK, (x) => (CYR.test(x.replace(/<a\b[^>]*>/, '')) ? x : '⟦' + parts.push(x) + '⟧'));
  return { parts, flat };
}
const show = (raw) => { let i = 0; return raw.replace(MASK, (x) => (CYR.test(x.replace(/<a\b[^>]*>/, '')) ? x : '⟦' + ++i + ' ' + x + '⟧')).replace(/\s*\n\s*/g, ' ⏎ '); };
const needs = (s) => CYR.test(s.kind === 'text' || s.kind === 'quote' ? mask(s.raw).flat : s.raw);

/** Сегменты, требующие перевода, без повторов: [{n, raw, kind, quote, at: [..]}]. */
function list(html, lang) {
  const map = new Map();
  let q = 0;
  for (const s of segments(html)) {
    if (s.kind === 'quote') q += 1;
    if (!needs(s)) continue;
    if (s.kind === 'role' && role(s.raw, lang)) continue;
    const key = s.kind === 'role' ? 'role:' + s.raw : (s.kind === 'json' ? 'json:' : '') + s.raw;
    if (!map.has(key)) map.set(key, { n: map.size + 1, key, raw: s.raw, kind: s.kind, quote: s.kind === 'quote' ? q : 0 });
  }
  return map;
}

/* ---------- проверки сегмента ---------- */
const tags = (t) => (t.replace(/\$(?:\\.|[^$\\])*\$/g, '').match(/<[^>]+>/g) || []).map((x) => x.replace(/\s(?:title|aria-label|data-label|data-title|data-name|alt)="[^"]*"/g, '')).sort().join('');
/** Формула без слов: содержимое \text{…}, \mbox{…}, \textit{…}, \mathrm{…} с кириллицей не сравнивается. */
const bare = (t) => t.replace(/\\(text|textit|textbf|mbox|mathrm|operatorname|textrm)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g, '\\$1{}').replace(/\s+/g, '');
/** Формула со словами: порядок частей в переводе может быть другим («x делит y» → «x soni y ni bo‘ladi»), поэтому
 *  сравниваются знаки формулы без слов, пробелов и порядка. */
const loose = (t) => bare(t).replace(/\\(text|textit|textbf|mbox|mathrm|operatorname|textrm)\{\}|\\q?quad|\\[ ,;:!]|~/g, '').split('').sort().join('');
const math = (t) => (t.match(/\$\$[\s\S]*?\$\$|\$(?:\\.|[^$\\])*\$/g) || []).map((x) => (/\\(text|mbox)/.test(x) ? loose(x) : bare(x))).sort().join('\n');
function problems(src, tr, kind) {
  const bad = [];
  const a = mask(src);
  const ids = (tr.match(/⟦\d+⟧/g) || []).sort().join();
  if (ids !== a.parts.map((_, i) => '⟦' + (i + 1) + '⟧').sort().join()) bad.push('метки: нужно ' + a.parts.length + ', есть ' + (ids || '—'));
  if (/[⟦⟧]/.test(tr.replace(/⟦\d+⟧/g, ''))) bad.push('сломана метка');
  if (CYR.test(tr)) bad.push('кириллица: ' + (tr.match(/\S*[А-Яа-яЁё]+\S*/) || [''])[0]);
  if (tags(a.flat) !== tags(tr)) bad.push('теги: ' + tags(a.flat) + ' ≠ ' + tags(tr));
  if (math(a.flat) !== math(tr)) bad.push('формула со словами изменена');
  if (/[oOgG]['`ʻʼ’]/.test(tr.replace(/\$[^$]*\$/g, ''))) bad.push('в o‘ и g‘ нужен знак ‘ (U+2018)');
  if (/[a-zA-Z]['`]\s?[a-z]/.test(tr.replace(/\$[^$]*\$|<[^>]*>/g, ''))) bad.push('прямой апостроф: нужен ’ (U+2019)');
  if (kind === 'attr' && /"/.test(tr)) bad.push('кавычка " внутри атрибута');
  if (kind === 'json') { try { JSON.parse('"' + tr.replace(/⟦\d+⟧/g, '') + '"'); } catch (e) { bad.push('строка JSON сломана'); } }
  if (kind === 'config') {
    // меняются только строковые значения с русскими словами
    try {
      const shape = (t) => JSON.stringify(Object.entries(JSON.parse(t)).map(([k, v]) => [k, typeof v === 'string' ? '' : v]));
      if (shape(src) !== shape(tr)) bad.push('data-config: изменены не только слова');
    } catch (e) { bad.push('data-config: сломан JSON'); }
  }
  return bad;
}
const unmask = (src, tr) => { const { parts } = mask(src); return tr.replace(/⟦(\d+)⟧/g, (_, i) => parts[i - 1]).replace(/ ⏎ /g, '\n'); };

/* ---------- страницы ---------- */
const file = (id, lang) => path.join(ROOT, lang === 'ru' ? '' : lang, 'lessons', 'lesson_' + id.replace(/\./g, '_'), 'index.html');
const read = (id, lang) => fs.readFileSync(file(id, lang), 'utf8');
function readTr(files) {
  const T = new Map();
  for (const f of files) {
    fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      if (!line.trim() || line.startsWith('#')) return;
      const m = /^(\d+)\t(.*)$/.exec(line);
      if (!m) throw new Error(f + ':' + (i + 1) + ': нужна строка «номер<TAB>перевод»: ' + line.slice(0, 60));
      T.set(+m[1], m[2].trim());
    });
  }
  return T;
}
function frame(html, id, lang) {
  const folder = 'lesson_' + id.replace(/\./g, '_');
  return html.replace('<html lang="ru"', '<html lang="' + lang + '"')
    .replace(/(href|src)="\.\.\/\.\.\/assets\//g, '$1="../../../assets/')
    .replace('data-root="../../"', 'data-root="../../../"')
    .replace(/data-scripts="([^"]*)"/, (_, s) => 'data-scripts="' + s.split(',').map((x) => x.trim()).map((x) => (x.startsWith('../../') ? '../' + x : x.startsWith('../') ? '../../../lessons/' + x.slice(3) : '../../../lessons/' + folder + '/' + x)).join(',') + '"');
}
function assemble(id, lang, get) {
  const html = read(id, 'ru');
  const segs = segments(html);
  let out = '';
  let pos = 0;
  for (const s of segs) {
    let tr = null;
    if (s.kind === 'role') tr = role(s.raw, lang);
    if (tr === null && needs(s)) tr = get(s);
    if (tr === null) continue;
    out += html.slice(pos, s.a) + tr;
    pos = s.b;
  }
  return frame(out + html.slice(pos), id, lang);
}

/** Пары сегментов готового перевода: структура совпадает, поэтому сегменты идут в том же порядке. */
function pairs(id, lang) {
  const a = segments(read(id, 'ru'));
  const b = segments(read(id, lang));
  if (a.length !== b.length) throw new Error(id + ': сегментов ' + a.length + ' ≠ ' + b.length);
  return a.map((s, i) => ({ ru: s, tr: b[i] }));
}

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv.splice(i, 2)[1]; };
const flag = (k) => { const i = argv.indexOf('--' + k); if (i >= 0) argv.splice(i, 1); return i >= 0; };
const lang = opt('lang', 'uz');
const from = +opt('from', 1);
const to = +opt('to', 1e9);
const quotes = flag('quotes');
const [cmd, id, ...files] = argv;
const KIND_MARK = { quote: 'Q', attr: 'A', config: 'C', role: 'R', json: 'J', text: '' };

if (cmd === 'extract') {
  const L = [...list(read(id, 'ru'), lang).values()];
  for (const s of L) if (s.n >= from && s.n <= to) console.log(s.n + '\t' + (KIND_MARK[s.kind] ? '[' + KIND_MARK[s.kind] + (s.quote || '') + '] ' : '') + show(s.raw));
  console.error(id + ': сегментов ' + L.length + ', букв ' + L.reduce((n, s) => n + (s.raw.match(/[А-Яа-яЁё]/g) || []).length, 0));
} else if (cmd === 'build') {
  const L = list(read(id, 'ru'), lang);
  const T = readTr(files);
  let bad = 0;
  for (const s of L.values()) {
    const tr = T.get(s.n);
    const p = tr === undefined ? ['нет перевода'] : problems(s.raw, tr, s.kind);
    if (p.length) { bad += 1; if (bad <= 40) console.log(s.n + ': ' + p.join('; ')); }
  }
  for (const n of T.keys()) if (n > L.size) { bad += 1; console.log(n + ': лишний номер'); }
  if (bad) { console.log('Не собрано: ошибок ' + bad); process.exit(1); }
  const html = assemble(id, lang, (s) => { const k = s.kind === 'role' ? 'role:' + s.raw : (s.kind === 'json' ? 'json:' : '') + s.raw; return unmask(s.raw, T.get(L.get(k).n)); });
  fs.mkdirSync(path.dirname(file(id, lang)), { recursive: true });
  fs.writeFileSync(file(id, lang), html);
  console.log('Собрано: ' + path.relative(ROOT, file(id, lang)));
} else if (cmd === 'review') {
  const L = list(read(id, 'ru'), lang);
  const seen = new Set();
  for (const { ru, tr } of pairs(id, lang)) {
    const k = ru.kind === 'role' ? 'role:' + ru.raw : (ru.kind === 'json' ? 'json:' : '') + ru.raw;
    const s = L.get(k);
    if (!s || seen.has(s.n) || s.n < from || s.n > to || (quotes && s.kind !== 'quote')) continue;
    seen.add(s.n);
    console.log(s.n + '\t' + (KIND_MARK[s.kind] ? '[' + KIND_MARK[s.kind] + (s.quote || '') + '] ' : '') + show(ru.raw) + '\n\t' + tr.raw.replace(/\s*\n\s*/g, ' ⏎ '));
  }
} else if (cmd === 'fix') {
  const L = list(read(id, 'ru'), lang);
  const byKey = new Map(pairs(id, lang).map(({ ru, tr }) => [ru.kind === 'role' ? 'role:' + ru.raw : (ru.kind === 'json' ? 'json:' : '') + ru.raw, tr.raw]));
  const T = readTr(files);
  let bad = 0;
  for (const s of L.values()) {
    if (!T.has(s.n)) continue;
    const p = problems(s.raw, T.get(s.n), s.kind);
    if (p.length) { bad += 1; console.log(s.n + ': ' + p.join('; ')); } else byKey.set(s.key, unmask(s.raw, T.get(s.n)));
  }
  if (bad) process.exit(1);
  fs.writeFileSync(file(id, lang), assemble(id, lang, (s) => byKey.get(s.kind === 'role' ? 'role:' + s.raw : (s.kind === 'json' ? 'json:' : '') + s.raw)));
  console.log('Исправлено сегментов: ' + T.size);
} else if (cmd === 'check') {
  const ids = argv.slice(1).length ? argv.slice(1) : fs.readdirSync(path.join(ROOT, lang, 'lessons')).filter((d) => /^lesson_7_/.test(d) && d !== 'lesson_7_13').map((d) => d.slice(7).replace('_', '.'));
  let bad = 0;
  for (const x of ids) {
    for (const { ru, tr } of pairs(x, lang)) {
      const p = [];
      if (CYR.test(tr.raw)) p.push('кириллица');
      if (math(ru.raw) !== math(tr.raw)) p.push('формулы');
      if (tags(ru.raw) !== tags(tr.raw)) p.push('теги');
      if (p.length) { bad += 1; console.log(x + ': ' + p.join(', ') + ': ' + tr.raw.slice(0, 100)); }
    }
  }
  console.log(ids.length + ' уроков, проблем ' + bad);
  process.exit(bad ? 1 : 0);
} else console.log('extract | build | review | fix | check — см. начало файла');

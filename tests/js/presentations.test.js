// Реестр презентаций с озвучкой по учебникам (assets/js/presentations.js): место в книге существует,
// страница и озвучка на месте, субтитры и подсказки слайдов согласованы. node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
for (const f of ['core.js', 'course.js', 'presentations.js']) require(path.join(ROOT, 'assets', 'js', f));
const { course, presentations } = globalThis.MC;
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('реестр: id уникальны, место в книге есть в оглавлении, у подпараграфа есть раздел урока', () => {
  const ids = presentations.list.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const p of presentations.list) {
    const book = course.books[p.book];
    assert.ok(book && book.toc, p.id + ': книга ' + p.book);
    const ch = book.toc.chapters.find((c) => c.n === p.chapter);
    assert.ok(ch, p.id + ': глава ' + p.chapter);
    if (p.paragraph == null) continue;
    const par = ch.paragraphs.find((x) => x.n === p.paragraph);
    assert.ok(par, p.id + ': параграф ' + p.paragraph);
    const lesson = course.lessons.find((l) => l.book && l.book.id === p.book && l.book.chapter === p.chapter && l.book.paragraph === p.paragraph && !l.book.sub);
    if (!p.sub) continue;
    const sub = (par.subs || []).find((s) => s.title === p.sub);
    assert.ok(sub, p.id + ': подпараграф «' + p.sub + '» есть в оглавлении');
    // значок встаёт у заголовка раздела section#anchor урока по параграфу
    if (lesson && lesson.status === 'ready' && sub.anchor) {
      assert.ok(read('lessons/' + lesson.folder + '/index.html').includes('<section id="' + sub.anchor + '">'), p.id + ': раздел #' + sub.anchor + ' в уроке ' + lesson.id);
    }
  }
});

test('реестр: at() находит презентацию ровно для её места', () => {
  for (const p of presentations.list) {
    assert.ok(presentations.at(p.book, p.chapter, p.paragraph, p.sub || null).includes(p), p.id);
    if (p.sub) assert.ok(!presentations.at(p.book, p.chapter, p.paragraph, null).includes(p), p.id + ': не на весь параграф');
  }
  assert.equal(presentations.placeLabel({ chapter: 3, paragraph: 1, sub: 'Конгруэнция' }), 'Гл. 3 › § 1 › Конгруэнция');
});

test('страница презентации: есть, субтитры и подсказки слайдов согласованы, озвучка — по числу фрагментов', () => {
  for (const p of presentations.list) {
    const html = read(p.href);
    const js = html.split('<script>').pop().split('</script>')[0];
    const SEG = new Function(js.match(/const SEG=(\[[\s\S]*?\]\]\}\]);/)[0] + 'return SEG;')();
    const SC = new Function(js.match(/const SC=\[[\s\S]*?\];/)[0] + 'return SC;')();
    const slides = html.split('<section class="slide').slice(1);
    assert.equal(SC.length, slides.length, p.id + ': сцен столько же, сколько слайдов');
    assert.equal(SC.flat().length, SEG.length, p.id + ': каждый фрагмент в одной сцене');
    if (p.scenes) assert.equal(SC.length, p.scenes, p.id + ': число сцен в реестре');
    SC.forEach((segs, sc) => {
      const steps = new Set([...slides[sc].matchAll(/rv-(\d+)/g)].map((m) => +m[1]));
      const cued = new Set();
      for (const i of segs) for (const [phrase, st] of SEG[i].c) {
        assert.ok(SEG[i].t.includes(phrase), p.id + ': подсказка «' + phrase + '» есть в тексте фрагмента ' + i);
        cued.add(st);
      }
      for (const st of steps) assert.ok(cued.has(st), p.id + ': шаг rv-' + st + ' слайда ' + sc + ' открывается подсказкой');
    });
    const dir = path.join(ROOT, path.dirname(p.href), 'audio');
    if (fs.existsSync(dir)) {
      const mp3 = fs.readdirSync(dir).filter((f) => /^a\d\d\.mp3$/.test(f));
      assert.equal(mp3.length, SEG.length, p.id + ': mp3 по одному на фрагмент');
    }
  }
});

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

test('страница презентации: есть, субтитры и подсказки слайдов согласованы, озвучка — по числу фрагментов', async () => {
  const { loadNarration, outputs } = await import(require('url').pathToFileURL(path.join(ROOT, 'tools', 'presentation_subs.mjs')).href);
  for (const p of presentations.list) {
    const html = read(p.href);
    const js = html.split('<script>').pop().split('</script>')[0];
    const dirP = path.join(ROOT, path.dirname(p.href));
    const N = loadNarration(dirP);
    assert.ok(html.includes('<script src="narration.js"></script>'), p.id + ': страница подключает narration.js');
    const SEG = N.texts.ru;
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
    // дорожки: у каждой — длительность на каждый фрагмент и, если папка есть, mp3 на каждый фрагмент
    assert.ok(N.tracks.length >= 1, p.id + ': есть хотя бы одна дорожка');
    assert.equal(new Set(N.tracks.map((t) => t.id)).size, N.tracks.length, p.id + ': id дорожек различны');
    for (const t of N.tracks) {
      assert.ok(N.texts[t.lang], p.id + ': у дорожки ' + t.id + ' есть текст на ' + t.lang);
      assert.equal(N.texts[t.lang].length, SEG.length, p.id + ': фрагментов на ' + t.lang + ' столько же, сколько на ru');
      assert.equal(t.d.length, SEG.length, p.id + ': длительности дорожки ' + t.id);
      assert.ok(t.d.every((d) => d > 0), p.id + ': длительности положительны');
      assert.ok(t.voice && t.voiceId, p.id + ': у дорожки ' + t.id + ' указан голос');
      const dir = path.join(dirP, t.dir);
      if (fs.existsSync(dir)) {
        const mp3 = fs.readdirSync(dir).filter((f) => /^a\d\d\.mp3$/.test(f)).sort();
        assert.deepEqual(mp3, Array.from(SEG, (s) => s.id + '.mp3'), p.id + ': mp3 дорожки ' + t.id + ' по одному на фрагмент');
      }
    }
    if (fs.existsSync(path.join(dirP, 'audio'))) assert.ok(!fs.readdirSync(path.join(dirP, 'audio')).some((f) => f.endsWith('.mp3')), p.id + ': mp3 лежат в папках дорожек');
    // субтитры и текст для перегенерации/перевода актуальны (node tools/presentation_subs.mjs)
    for (const [name, text] of Object.entries(outputs(dirP))) {
      const f = path.join(dirP, 'subtitles', name);
      assert.ok(fs.existsSync(f) && fs.readFileSync(f, 'utf8') === text, p.id + ': subtitles/' + name + ' актуален — запустите node tools/presentation_subs.mjs');
    }
  }
});

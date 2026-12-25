/* =====================================================================================
 * MC — «Математика по косточкам»: ядро веб-части курса.
 *
 * Все модули — обычные (не ES-модули) скрипты, которые добавляют свои части в глобальный
 * объект MC. Так страницы работают и по http://, и при открытии файла с диска (file://).
 * В Node.js тот же код подключается через require() для тестов (объект — globalThis.MC).
 *
 * Здесь: конфигурация, утилиты, построитель DOM, событийная шина, хранилище, тема,
 * формулы (KaTeX), иконки, всплывающие сообщения, прогресс прохождения.
 * ===================================================================================== */
(function (root) {
  'use strict';

  const MC = root.MC || (root.MC = {});
  MC.version = '1.0.0';
  MC.config = Object.assign({ courseTitle: 'Математика по косточкам' }, MC.config || {});

  /* ------------------------------------ языки --------------------------------------- *
   * Курс на трёх языках: ru (основной, страницы в корне), en и uz (страницы в en/ и uz/).
   * Язык страницы — из <html lang>; в Node.js (тесты) — ru.                              */
  const LANGS = ['ru', 'en', 'uz'];
  const htmlLang = root.document && root.document.documentElement ? String(root.document.documentElement.lang || '').slice(0, 2).toLowerCase() : '';
  MC.LANGS = LANGS;
  MC.lang = LANGS.includes(htmlLang) ? htmlLang : 'ru';
  MC.i18n = {
    names: { ru: 'Русский', en: 'English', uz: 'O‘zbekcha' },
    short: { ru: 'RU', en: 'EN', uz: 'UZ' },
    /** pick({ru: …, en: …, uz: …}) — значение для языка страницы; перевода нет — русское. */
    pick(dict, lang = MC.lang) {
      if (!dict) return dict;
      return dict[lang] !== undefined ? dict[lang] : dict.ru;
    },
    /**
     * Число со словом на языке страницы: count(3, {ru: ['урок', 'урока', 'уроков'], en: ['lesson', 'lessons'], uz: 'dars'})
     * → «3 урока» / «3 lessons» / «3 dars» (в узбекском после числительного — единственное число).
     */
    count(n, forms, lang = MC.lang) {
      const f = forms[lang] !== undefined ? forms[lang] : forms.ru;
      if (lang === 'ru') return MC.util.plural(n, f[0], f[1], f[2]);
      if (lang === 'en') return n + ' ' + (Math.abs(n) === 1 ? f[0] : f[1]);
      return n + ' ' + (Array.isArray(f) ? f[0] : f);
    },
    /** Префикс страниц языка относительно корня курса: '' для ru, 'en/', 'uz/'. */
    prefix: (lang = MC.lang) => (lang === 'ru' ? '' : lang + '/'),
  };

  /* Тексты интерфейса каркаса (шапка, урок, тест, главная, рисунки) — на языке страницы. */
  const STRINGS = {
    ru: {
      brand: ['Математика ', 'по косточкам'], toHome: 'на главную', mainNav: 'Основная навигация', program: 'Программа', about: 'О курсе',
      language: 'Язык', themeLight: 'Светлая тема', themeDark: 'Тёмная тема', links: 'Ссылки', boosting: 'Курс «Градиентный бустинг»', blog: 'Блог',
      levels: ['', 'начальный', 'средний', 'продвинутый', 'экспертный'], level: (s) => 'Уровень: ' + s, minutes: (m) => m + ' мин',
      part: (id) => 'Часть ' + id, lesson: (id) => 'Урок ' + id, goals: 'После урока вы сможете',
      reader: { quote: 'Цитата', retell: 'Пересказ', page: (p) => 'с. ' + p, open: 'Раскрыть всё', close: 'Свернуть всё', hint: 'Нажмите на предложение — откроется разбор',
        find: 'Найти предложение из книги', findHint: 'Вставьте фразу из своего экземпляра — откроется место урока, где она разобрана', none: 'Ничего похожего не нашлось — попробуйте другие слова',
        my: 'Текст из моей книги', myLabel: 'Из моей книги', save: 'Сохранить', cancel: 'Отмена', del: 'Удалить', edit: 'Изменить',
        myNote: 'Видно только вам: текст хранится в этом браузере и никуда не отправляется', myPh: 'Перепишите сюда это предложение из своего экземпляра книги',
        exp: 'Скачать мои тексты', imp: 'Загрузить мои тексты', impDone: (n) => 'Загружено текстов: ' + n,
        ch: (n) => 'Гл. ' + n, par: (n) => '§ ' + n, chFull: (n) => 'гл. ' + n, pageFull: (p) => 'с. ' + p, text: 'Текст',
        cite: 'Скопировать ссылку', citeDone: 'Ссылка на источник скопирована', citeTitle: 'Скопировать библиографическую ссылку на это место книги',
        show: 'Показать', shown: (n, t) => 'Показано ' + n + ' из ' + t,
        types: { all: 'Всё', def: 'Определения', thm: 'Теоремы и следствия', proof: 'Доказательства', example: 'Примеры', exercise: 'Упражнения' },
        index: 'Указатель: определения и теоремы', indexLead: 'Все определения, теоремы, следствия и предложения параграфа в порядке книги. Нажмите — откроется цитата.', indexDefs: 'Определения', indexThms: 'Теоремы, следствия, предложения' },
      bookToc: { title: 'Оглавление учебника', open: 'Оглавление учебника Куликова', lesson: (id) => 'Урок ' + id, soon: 'скоро', more: 'Подробно —', here: 'вы здесь', count: (r, n) => r ? 'разобрано § ' + r + ' из ' + n : 'скоро' },
      kbdHint: ['Выделите текст — ', ' спросит ИИ'], toc: 'Содержание', tocLesson: 'Содержание урока',
      env: { def: 'Определение', thm: 'Теорема', example: 'Пример', intuition: 'Интуиция', warn: 'Частая ошибка', note: 'Замечание', history: 'Из истории', book: 'Текст учебника' },
      numbered: (label, n) => label + ' ' + n, problem: 'Задача',
      stars: ['', 'Разминка', 'Нужно подумать', 'Со звёздочкой'], difficulty: (s) => 'сложность ' + s + ' из 3',
      lessonLink: (l, kase) => ({ prep: 'уроке', gen: 'урока' }[kase] || 'урок') + ' ' + l.id + ' «' + l.title + '»',
      soon: 'скоро', soonTitle: 'Урок готовится', presentation: 'презентация с озвучкой', presentationOf: 'Та же тема в слайдах с озвучкой.', bookPresentations: 'Куликов: презентации с озвучкой', trainer: 'тренажёр с ИИ', trainerParts: 'По одному приёму', article: 'статья', articleOf: (n) => 'Статья к уроку ' + n, articleEnd: 'Статья · конец', toastArticle: 'Статья отмечена как прочитанная', goalsArticle: 'После статьи вы сможете',
      quizBroken: 'Тест не удалось прочитать.', again: 'Пройти заново', right: 'Верно: ', of: (a, b) => a + ' из ' + b, letters: 'абвгде',
      figFail: 'Рисунок не запустился: ', figure: 'Рисунок', plot: 'График', drag: 'Перетащите точку',
      done: 'Урок пройден', markDone: 'Отметить урок пройденным',
      doneNote: 'Отметка хранится в этом браузере. Нажмите ещё раз, чтобы снять её.', todoNote: 'Отметка появится в программе курса на главной странице.',
      toastDone: (id) => 'Урок ' + id + ' отмечен как пройденный', endKicker: (id) => 'Урок ' + id + ' · конец', endTitle: 'Разобрались?',
      prev: '← Предыдущий урок', next: 'Следующий урок →', further: 'Дальше →', allProgram: 'Вся программа курса', neighbours: 'Соседние уроки',
      openLesson: 'Открыть урок →', toProgram: 'К программе →', passed: 'пройден',
      stat: (ready, total, done) => 'Готово ' + MC.i18n.count(ready, { ru: ['урок', 'урока', 'уроков'] }, 'ru') + ' из ' + total + ' · пройдено ' + done,
      continue: 'Продолжить: ', start: 'Начать: ',
    },
    en: {
      brand: ['Math', ', bone by bone'], toHome: 'home', mainNav: 'Main navigation', program: 'Curriculum', about: 'About',
      language: 'Language', themeLight: 'Light theme', themeDark: 'Dark theme', links: 'Links', boosting: 'Course “Gradient boosting”', blog: 'Blog',
      levels: ['', 'beginner', 'intermediate', 'advanced', 'expert'], level: (s) => 'Level: ' + s, minutes: (m) => m + ' min',
      part: (id) => 'Part ' + id, lesson: (id) => 'Lesson ' + id, goals: 'After this lesson you will be able to',
      reader: { quote: 'Quote', retell: 'Paraphrase', page: (p) => 'p. ' + p, open: 'Expand all', close: 'Collapse all', hint: 'Click a sentence to open its breakdown',
        find: 'Find a sentence from the book', findHint: 'Paste a phrase from your copy — the place where it is discussed opens', none: 'Nothing similar found — try other words',
        my: 'Text from my copy', myLabel: 'From my copy', save: 'Save', cancel: 'Cancel', del: 'Delete', edit: 'Edit',
        myNote: 'Visible only to you: stored in this browser and never sent anywhere', myPh: 'Copy this sentence here from your copy of the book',
        exp: 'Download my texts', imp: 'Load my texts', impDone: (n) => 'Texts loaded: ' + n,
        ch: (n) => 'Ch. ' + n, par: (n) => '§ ' + n, chFull: (n) => 'ch. ' + n, pageFull: (p) => 'p. ' + p, text: 'Text',
        cite: 'Copy reference', citeDone: 'Source reference copied', citeTitle: 'Copy a bibliographic reference to this place in the book',
        show: 'Show', shown: (n, t) => n + ' of ' + t + ' shown',
        types: { all: 'All', def: 'Definitions', thm: 'Theorems and corollaries', proof: 'Proofs', example: 'Examples', exercise: 'Exercises' },
        index: 'Index: definitions and theorems', indexLead: 'All definitions, theorems, corollaries and propositions of the section in book order. Click to open the quote.', indexDefs: 'Definitions', indexThms: 'Theorems, corollaries, propositions' },
      bookToc: { title: 'Table of contents of the textbook', open: 'Kulikov’s table of contents', lesson: (id) => 'Lesson ' + id, soon: 'soon', more: 'In detail —', here: 'you are here', count: (r, n) => r ? r + ' of ' + n + ' sections covered' : 'soon' },
      kbdHint: ['Select text — ', ' asks the AI'], toc: 'Contents', tocLesson: 'Lesson contents',
      env: { def: 'Definition', thm: 'Theorem', example: 'Example', intuition: 'Intuition', warn: 'Common mistake', note: 'Remark', history: 'From history', book: 'From the textbook' },
      numbered: (label, n) => label + ' ' + n, problem: 'Problem',
      stars: ['', 'Warm-up', 'Needs some thought', 'Challenging'], difficulty: (s) => 'difficulty ' + s + ' of 3',
      lessonLink: (l) => 'lesson ' + l.id + ' “' + l.title + '”',
      soon: 'soon', soonTitle: 'This lesson is in preparation', presentation: 'narrated presentation', presentationOf: 'The same topic as narrated slides.', bookPresentations: 'Kulikov: narrated presentations', trainer: 'AI practice', trainerParts: 'One technique at a time', article: 'article', articleOf: (n) => 'Article for lesson ' + n, articleEnd: 'Article · end', toastArticle: 'Article marked as read', goalsArticle: 'After this article you will be able to',
      quizBroken: 'Could not read the quiz.', again: 'Try again', right: 'Correct: ', of: (a, b) => a + ' of ' + b, letters: 'abcdef',
      figFail: 'The figure failed to start: ', figure: 'Figure', plot: 'Plot', drag: 'Drag the point',
      done: 'Lesson completed', markDone: 'Mark the lesson as completed',
      doneNote: 'The mark is stored in this browser. Click again to remove it.', todoNote: 'The mark will appear in the curriculum on the home page.',
      toastDone: (id) => 'Lesson ' + id + ' marked as completed', endKicker: (id) => 'Lesson ' + id + ' · end', endTitle: 'Got it?',
      prev: '← Previous lesson', next: 'Next lesson →', further: 'Next →', allProgram: 'The full curriculum', neighbours: 'Adjacent lessons',
      openLesson: 'Open the lesson →', toProgram: 'To the curriculum →', passed: 'completed',
      stat: (ready, total, done) => MC.i18n.count(ready, { en: ['lesson', 'lessons'] }, 'en') + ' of ' + total + ' ready · ' + done + ' completed',
      continue: 'Continue: ', start: 'Start: ',
    },
    uz: {
      brand: ['Matematika', ': mayda detallarigacha'], toHome: 'bosh sahifaga', mainNav: 'Asosiy navigatsiya', program: 'Dastur', about: 'Kurs haqida',
      language: 'Til', themeLight: 'Yorug‘ mavzu', themeDark: 'Qorong‘i mavzu', links: 'Havolalar', boosting: '«Gradiyentli busting» kursi', blog: 'Blog',
      levels: ['', 'boshlang‘ich', 'o‘rta', 'yuqori', 'ekspert'], level: (s) => 'Daraja: ' + s, minutes: (m) => m + ' daqiqa',
      part: (id) => id + ' qism', lesson: (id) => id + '-dars', goals: 'Darsdan keyin siz quyidagilarni qila olasiz',
      reader: { quote: 'Iqtibos (tarjima)', retell: 'Bayon', page: (p) => p + '-bet', open: 'Hammasini ochish', close: 'Hammasini yopish', hint: 'Jumlani bosing — uning tahlili ochiladi. Kitob matni — rus tilidan tarjima',
        find: 'Kitobdan jumla topish', findHint: 'O‘z nusxangizdan iborani qo‘ying — u tahlil qilingan joy ochiladi', none: 'O‘xshash narsa topilmadi — boshqa so‘zlarni sinab ko‘ring',
        my: 'Mening kitobimdan matn', myLabel: 'Mening kitobimdan', save: 'Saqlash', cancel: 'Bekor qilish', del: 'O‘chirish', edit: 'Tahrirlash',
        myNote: 'Faqat sizga ko‘rinadi: matn shu brauzerda saqlanadi va hech qayerga yuborilmaydi', myPh: 'Bu jumlani kitobingiz nusxasidan shu yerga ko‘chiring',
        exp: 'Matnlarimni yuklab olish', imp: 'Matnlarimni yuklash', impDone: (n) => 'Yuklangan matnlar: ' + n,
        ch: (n) => n + '-bob', par: (n) => n + '-§', chFull: (n) => n + '-bob', pageFull: (p) => p + '-bet', text: 'Matn',
        cite: 'Havolani nusxalash', citeDone: 'Manbaga havola nusxalandi', citeTitle: 'Kitobning shu joyiga bibliografik havolani nusxalash',
        show: 'Ko‘rsatish', shown: (n, t) => t + ' tadan ' + n + ' tasi ko‘rsatilgan',
        types: { all: 'Hammasi', def: 'Ta’riflar', thm: 'Teoremalar va natijalar', proof: 'Isbotlar', example: 'Misollar', exercise: 'Mashqlar' },
        index: 'Ko‘rsatkich: ta’riflar va teoremalar', indexLead: 'Paragrafdagi barcha ta’riflar, teoremalar, natijalar va tasdiqlar kitob tartibida. Bosing — iqtibos ochiladi.', indexDefs: 'Ta’riflar', indexThms: 'Teoremalar, natijalar, tasdiqlar' },
      bookToc: { title: 'Darslik mundarijasi', open: 'Kulikov darsligi mundarijasi', lesson: (id) => id + '-dars', soon: 'tez orada', more: 'Batafsil —', here: 'siz shu yerdasiz', count: (r, n) => r ? n + ' ta § dan ' + r + ' tasi tahlil qilingan' : 'tez orada' },
      kbdHint: ['Matnni belgilang — ', ' AI dan so‘raydi'], toc: 'Mundarija', tocLesson: 'Dars mundarijasi',
      env: { def: 'ta’rif', thm: 'teorema', example: 'misol', intuition: 'Intuitsiya', warn: 'Ko‘p uchraydigan xato', note: 'Izoh', history: 'Tarixdan', book: 'Darslikdan' },
      numbered: (label, n) => n + '-' + label, problem: 'masala',
      stars: ['', 'Isinish mashqi', 'O‘ylash kerak', 'Yulduzchali'], difficulty: (s) => 'qiyinlik: 3 dan ' + s,
      lessonLink: (l) => l.id + '-dars «' + l.title + '»',
      soon: 'tez orada', soonTitle: 'Dars tayyorlanmoqda', presentation: 'ovozli taqdimot', presentationOf: 'Shu mavzu ovozli slaydlarda.', bookPresentations: 'Kulikov: ovozli taqdimotlar', trainer: 'AI bilan mashq', trainerParts: 'Bittadan usul', article: 'maqola', articleOf: (n) => n + '-darsga maqola', articleEnd: 'Maqola · yakun', toastArticle: 'Maqola o‘qilgan deb belgilandi', goalsArticle: 'Maqoladan keyin siz quyidagilarni qila olasiz',
      quizBroken: 'Testni o‘qib bo‘lmadi.', again: 'Qaytadan o‘tish', right: 'To‘g‘ri: ', of: (a, b) => b + ' tadan ' + a, letters: 'abcdef',
      figFail: 'Rasm ishga tushmadi: ', figure: 'Rasm', plot: 'Grafik', drag: 'Nuqtani suring',
      done: 'Dars o‘tildi', markDone: 'Darsni o‘tilgan deb belgilash',
      doneNote: 'Belgi shu brauzerda saqlanadi. Olib tashlash uchun yana bosing.', todoNote: 'Belgi bosh sahifadagi kurs dasturida paydo bo‘ladi.',
      toastDone: (id) => id + '-dars o‘tilgan deb belgilandi', endKicker: (id) => id + '-dars · yakun', endTitle: 'Tushunarlimi?',
      prev: '← Oldingi dars', next: 'Keyingi dars →', further: 'Davomi →', allProgram: 'Kursning to‘liq dasturi', neighbours: 'Qo‘shni darslar',
      openLesson: 'Darsni ochish →', toProgram: 'Dasturga →', passed: 'o‘tilgan',
      stat: (ready, total, done) => total + ' tadan ' + ready + ' ta dars tayyor · ' + done + ' tasi o‘tilgan',
      continue: 'Davom ettirish: ', start: 'Boshlash: ',
    },
  };
  /** Тексты интерфейса на языке страницы: MC.T.program, MC.T.lesson('2.2')… */
  MC.T = STRINGS[MC.lang];
  MC.i18n.strings = STRINGS;

  /* ------------------------------------ утилиты ------------------------------------ */
  // Десятичная запятая — в русском и узбекском, точка — в английском; минус — всегда «−».
  const decimal = () => (MC.lang === 'en' ? '.' : ',');
  MC.util = {
    clamp: (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x),
    lerp: (a, b, t) => a + (b - a) * t,
    /** Число для интерфейса: десятичная запятая и настоящий минус, как в тексте уроков. */
    fmt(x, digits = 3) {
      if (x === null || x === undefined || Number.isNaN(x)) return '—';
      if (!Number.isFinite(x)) return x > 0 ? '∞' : '−∞';
      const ax = Math.abs(x);
      let s;
      if (ax !== 0 && (ax < 1e-4 || ax >= 1e6)) s = x.toExponential(Math.max(1, digits - 1));
      else s = String(Number(x.toFixed(digits)));
      if (s === '-0') s = '0';
      return s.replace(/-/g, '−').replace('.', decimal());
    },
    /** Фиксированное число знаков (для координат): 1.6e-8 → «0,000», без «−0». */
    fixed(x, digits = 3) {
      if (!Number.isFinite(x)) return MC.util.fmt(x);
      const s = x.toFixed(digits);
      return (/^-0[.,]?0*$/.test(s) ? s.slice(1) : s).replace('-', '−').replace('.', decimal());
    },
    /** Разделитель координат: «(1; 2)» в русском и узбекском, «(1, 2)» в английском. */
    sep: () => (MC.lang === 'en' ? ', ' : '; '),
    /** Точка (x; y) для интерфейса: числа через fmt, разделитель — по языку. */
    pt: (x, y, digits = 2) => '(' + MC.util.fmt(x, digits) + MC.util.sep() + MC.util.fmt(y, digits) + ')',
    rafThrottle(fn) {
      let queued = false;
      let lastArgs = null;
      return function (...args) {
        lastArgs = args;
        if (queued) return;
        queued = true;
        (root.requestAnimationFrame || ((cb) => setTimeout(cb, 16)))(() => {
          queued = false;
          fn.apply(this, lastArgs);
        });
      };
    },
    debounce(fn, ms = 120) {
      let t = null;
      return function (...args) {
        clearTimeout(t);
        t = setTimeout(() => fn.apply(this, args), ms);
      };
    },
    /** «3 урока», «5 шагов»: plural(n, 'шаг', 'шага', 'шагов'). */
    plural(n, one, few, many) {
      const a = n % 10;
      const b = n % 100;
      return n + ' ' + (a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 10 || b >= 20) ? few : many);
    },
    uid(prefix = 'mc') {
      MC.util._uid = (MC.util._uid || 0) + 1;
      return prefix + '-' + MC.util._uid;
    },
  };

  /* ---------------------------------------------------------------------------------
   * Построитель DOM: h('div', {class: 'x', onclick: fn}, 'текст', child).
   * Текст вставляется через textContent — безопасно для данных.
   * --------------------------------------------------------------------------------- */
  const SVG_NS = 'http://www.w3.org/2000/svg';
  function build(ns, tag, attrs, children) {
    const el = ns ? root.document.createElementNS(ns, tag) : root.document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === null || v === undefined || v === false) continue;
        if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k === 'dataset' && typeof v === 'object') Object.assign(el.dataset, v);
        else if (k === 'html') el.innerHTML = v; // только для доверенной разметки курса
        else if (k === 'text') el.textContent = v;
        else if (v === true) el.setAttribute(k, '');
        else el.setAttribute(k, String(v));
      }
    }
    for (const c of children.flat(Infinity)) {
      if (c === null || c === undefined || c === false) continue;
      el.appendChild(typeof c === 'object' ? c : root.document.createTextNode(String(c)));
    }
    return el;
  }
  MC.h = (tag, attrs, ...children) => build(null, tag, attrs, children);
  MC.svg = (tag, attrs, ...children) => build(SVG_NS, tag, attrs, children);
  MC.SVG_NS = SVG_NS;

  /* ------------------------------------ шина событий ------------------------------- */
  const listeners = {};
  MC.bus = {
    on(evt, fn) {
      (listeners[evt] || (listeners[evt] = [])).push(fn);
      return () => MC.bus.off(evt, fn);
    },
    off(evt, fn) {
      if (listeners[evt]) listeners[evt] = listeners[evt].filter((f) => f !== fn);
    },
    emit(evt, payload) {
      for (const fn of listeners[evt] || []) {
        try {
          fn(payload);
        } catch (e) {
          console.error('[MC] обработчик события', evt, e);
        }
      }
    },
  };

  /* ---------------------------------------------------------------------------------
   * Хранилище: localStorage может быть недоступен (приватный режим, file://) —
   * тогда курс просто работает без сохранения.
   * --------------------------------------------------------------------------------- */
  MC.storage = {
    get(key, fallback = null) {
      try {
        const raw = root.localStorage.getItem('mc:' + key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (e) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        root.localStorage.setItem('mc:' + key, JSON.stringify(value));
        return true;
      } catch (e) {
        return false;
      }
    },
  };

  /* Перенумерация части VII (уроки по Куликову в порядке книги, 04.12.2026): старые номера в сохранённых
   * данных (прогресс, последний урок, диалоги наставника, «Текст из моей книги») переводятся в новые один раз. */
  (function migrateKulikovNumbers() {
    const MAP = {'7.82':'7.1','7.12':'7.2','7.13':'7.3','7.14':'7.4','7.15':'7.5','7.16':'7.6','7.1':'7.7','7.2':'7.8','7.3':'7.9','7.4':'7.10','7.5':'7.11','7.6':'7.12','7.7':'7.13','7.8':'7.14','7.9':'7.15','7.10':'7.16','7.11':'7.17','7.17':'7.18','7.18':'7.19','7.19':'7.20','7.20':'7.21','7.21':'7.22','7.22':'7.23','7.23':'7.24','7.24':'7.25','7.25':'7.26','7.26':'7.27','7.27':'7.28','7.28':'7.29','7.29':'7.30','7.30':'7.31','7.31':'7.32','7.32':'7.33','7.33':'7.34','7.34':'7.35','7.35':'7.36','7.36':'7.37','7.37':'7.38','7.38':'7.39','7.39':'7.40','7.40':'7.41','7.41':'7.42','7.42':'7.43','7.43':'7.44','7.44':'7.45','7.45':'7.46','7.46':'7.47','7.47':'7.48','7.48':'7.49','7.49':'7.50','7.50':'7.51','7.51':'7.52','7.52':'7.53','7.53':'7.54','7.54':'7.55','7.55':'7.56','7.56':'7.57','7.57':'7.58','7.58':'7.59','7.59':'7.60','7.60':'7.61','7.61':'7.62','7.62':'7.63','7.63':'7.64','7.64':'7.65','7.65':'7.66','7.66':'7.67','7.67':'7.68','7.68':'7.69','7.69':'7.70','7.70':'7.71','7.71':'7.72','7.72':'7.73','7.73':'7.74','7.74':'7.75','7.75':'7.76','7.76':'7.77','7.77':'7.78','7.78':'7.79','7.79':'7.80','7.80':'7.81','7.81':'7.82'};
    try {
      const ls = root.localStorage;
      if (!ls || ls.getItem('mc:renum-kulikov') === '1') return;
      const prog = MC.storage.get('progress', null);
      if (prog && typeof prog === 'object') {
        const out = {};
        for (const k of Object.keys(prog)) out[MAP[k] || k] = prog[k];
        MC.storage.set('progress', out);
      }
      const last = MC.storage.get('last-lesson', null);
      if (typeof last === 'string' && MAP[last]) MC.storage.set('last-lesson', MAP[last]);
      const keys = [];
      for (let i = 0; i < ls.length; i++) keys.push(ls.key(i));
      const moved = {};
      for (const k of keys) {
        const m = /^(mc:(?:assistant:(?:[a-z]{2}:)?|book:))(7\.\d+)((?::.*)?)$/.exec(k);
        if (m && MAP[m[2]]) moved[k] = m[1] + MAP[m[2]] + m[3];
      }
      const vals = {};
      for (const k of Object.keys(moved)) { vals[k] = ls.getItem(k); ls.removeItem(k); }
      for (const k of Object.keys(moved)) ls.setItem(moved[k], vals[k]);
      ls.setItem('mc:renum-kulikov', '1');
    } catch (e) { /* нет хранилища — переносить нечего */ }
  })();

  /** Прогресс: {id урока: {done: true, at: метка времени}}; последний открытый урок. */
  MC.progress = {
    all: () => MC.storage.get('progress', {}) || {},
    isDone: (id) => !!(MC.progress.all()[id] || {}).done,
    setDone(id, done) {
      const all = MC.progress.all();
      if (done) all[id] = { done: true, at: Date.now() };
      else delete all[id];
      MC.storage.set('progress', all);
      MC.bus.emit('progress', { id, done });
    },
    last: () => MC.storage.get('last-lesson', null),
    visit: (id) => MC.storage.set('last-lesson', id),
  };

  /* ------------------------------------ буфер обмена ------------------------------- */
  MC.io = {
    async copy(text) {
      try {
        await root.navigator.clipboard.writeText(text);
        return true;
      } catch (e) {
        const ta = MC.h('textarea', { style: { position: 'fixed', opacity: '0' } });
        ta.value = text;
        root.document.body.appendChild(ta);
        ta.select();
        let ok = false;
        try {
          ok = root.document.execCommand('copy');
        } catch (e2) {
          ok = false;
        }
        ta.remove();
        return ok;
      }
    },
  };

  /* ------------------------------------ формулы (KaTeX) ----------------------------- */
  const mathQueue = [];
  MC.math = {
    ready: false,
    /** Отрисовать $…$, $$…$$, \(…\), \[…\] внутри элемента (или поставить в очередь до загрузки KaTeX). */
    render(el) {
      if (!el) return;
      if (this.ready && root.renderMathInElement) {
        try {
          root.renderMathInElement(el, {
            delimiters: [
              { left: '$$', right: '$$', display: true },
              { left: '\\[', right: '\\]', display: true },
              { left: '\\(', right: '\\)', display: false },
              { left: '$', right: '$', display: false },
            ],
            throwOnError: false,
            ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'option'],
            ignoredClasses: ['no-math', 'assistant'],
          });
        } catch (e) {
          console.warn('[MC] KaTeX', e);
        }
      } else mathQueue.push(el);
    },
    /** Формула как элемент (для рисунков с «живыми» числами). */
    tex(src, display = false) {
      const span = MC.h('span');
      if (root.katex) {
        try {
          root.katex.render(src, span, { throwOnError: false, displayMode: display });
          return span;
        } catch (e) {
          /* ниже — запасной вариант */
        }
      }
      span.textContent = src;
      span.className = 'no-math';
      // KaTeX ещё грузится — формула встанет на место, когда он появится
      if (!root.katex && MC.bus) MC.bus.on('mathready', () => { if (span.isConnected) span.replaceWith(MC.math.tex(src, display)); });
      return span;
    },
    /** Заменить содержимое элемента формулой; до загрузки KaTeX — текстом, потом — формулой. */
    set(el, src, display = false) {
      el.replaceChildren(MC.math.tex(src, display));
      if (!root.katex) MC.bus.on('mathready', () => el.replaceChildren(MC.math.tex(src, display)));
    },
    _flush() {
      this.ready = true;
      while (mathQueue.length) this.render(mathQueue.shift());
      MC.bus.emit('mathready');
    },
  };

  /* ------------------------------------ тема ---------------------------------------- */
  MC.theme = {
    current() {
      const t = root.document.documentElement.getAttribute('data-theme');
      if (t === 'dark' || t === 'light') return t;
      return root.matchMedia && root.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    },
    set(t) {
      root.document.documentElement.setAttribute('data-theme', t);
      MC.storage.set('theme', t);
      MC.bus.emit('themechange', t);
    },
    toggle() {
      MC.theme.set(MC.theme.current() === 'dark' ? 'light' : 'dark');
    },
  };

  /* ------------------------------------ интерфейс ----------------------------------- */
  const ICONS = {
    chat: '<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6.5L8 20.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 10h8M8 13h5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    chip: '<rect x="7" y="7" width="10" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 3.5v3M14 3.5v3M10 17.5v3M14 17.5v3M3.5 10h3M3.5 14h3M17.5 10h3M17.5 14h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    bulb: '<path d="M9 17.5h6M10 20.5h4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M12 3.5a5.5 5.5 0 0 0-3.2 10c.7.5 1.2 1.3 1.2 2.2v.3h4v-.3c0-.9.5-1.7 1.2-2.2A5.5 5.5 0 0 0 12 3.5z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
    sun: '<circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
    search: '<circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    clock: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    close: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    reset: '<path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    stop: '<rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor"/>',
    send: '<path d="M12 19V6m0 0l-5.5 5.5M12 6l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    links: '<rect x="6" y="2.5" width="12" height="4.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="6" y="9.75" width="12" height="4.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="6" y="17" width="12" height="4.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.2 1.8"/><path d="M12 7v2.75M12 14.25V17" stroke="currentColor" stroke-width="1.6"/>',
    plus: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    minus: '<path d="M5 12h14" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="15" cy="7" r="2" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="9" cy="17" r="2" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    alert: '<path d="M12 4l9 16H3z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 10v4M12 17v.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    camera: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.4-2h5.2L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.2" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="9" cy="10" r="2" fill="currentColor"/><path d="M21 16l-5-5-9 9" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    download: '<path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    upload: '<path d="M12 15V4m0 0L8 8m4-4l4 4M5 19h14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
    pause: '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/>',
    step: '<path d="M6 5.5v13l9-6.5zM16 5.5h2.5v13H16z" fill="currentColor"/>',
    prev: '<path d="M18 5.5v13l-9-6.5zM5.5 5.5H8v13H5.5z" fill="currentColor"/>',
    next: '<path d="M6 5.5v13l9-6.5zM16 5.5h2.5v13H16z" fill="currentColor"/>',
    expand: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    shrink: '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    pin: '<path d="M9 3.5h6M10.2 3.5v5.3L7 12.6v1.6h10v-1.6l-3.2-3.8V3.5M12 14.2v6.3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
    down: '<path d="M6 9.5l6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    up: '<path d="M12 19V6m0 0l-5.5 5.5M12 6l5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    level: '<path d="M5 19V13M12 19V9M19 19V5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    undo: '<path d="M9 7H4V2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.5 7.5A8 8 0 1 1 6 17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    pencil: '<path d="M4.5 19.5l1-4.2L15.6 5.2a2.1 2.1 0 0 1 3 3L8.5 18.3z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M13.8 7l3 3" stroke="currentColor" stroke-width="1.6"/>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 7h8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01M8.5 15h.01M12 15h.01M15.5 15h.01M8.5 18h.01M12 18h.01M15.5 18h.01" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M6 13.5h.01M18 13.5h.01M8.5 15h7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    enough: '<path d="M4 6h11M4 12h11M4 18h6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M13.5 17l2.5 2.5 4.5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    optional: '<rect x="5" y="3" width="14" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="5" y="15" width="14" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.4 2"/><path d="M12 9v6" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2 1.6"/>',
    forbid: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6 6l12 12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    info: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 11v5.5M12 7.6v.1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    help: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.5v.6M12 16.9v.1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.8" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  };
  function icon(name, cls) {
    const s = root.document.createElementNS(SVG_NS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('class', 'ic' + (cls ? ' ' + cls : ''));
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = ICONS[name] || '';
    return s;
  }

  let toastEl = null;
  let toastTimer = null;
  function toast(text) {
    if (!toastEl) {
      toastEl = MC.h('div', { class: 'toast', role: 'status', 'aria-live': 'polite' });
      root.document.body.appendChild(toastEl);
    }
    toastEl.textContent = text;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  /** Кнопка в стиле курса: kind — 'primary' (b1) или 'secondary' (b2). */
  function button(label, o = {}) {
    const b = MC.h('button', { type: 'button', class: (o.kind === 'primary' ? 'b1' : 'b2') + (o.small ? ' small' : ''), title: o.title || null }, o.icon ? icon(o.icon) : null, label);
    if (o.onclick) b.addEventListener('click', o.onclick);
    return b;
  }

  MC.ui = { icon, toast, button, ICONS };

  /** Загрузка внешнего скрипта (один раз). */
  const scriptPromises = {};
  MC.loadScript = function (src) {
    if (!scriptPromises[src]) {
      scriptPromises[src] = new Promise((resolve, reject) => {
        const s = root.document.createElement('script');
        s.src = src;
        s.async = true;
        s.onload = () => resolve();
        s.onerror = () => reject(new Error('Не удалось загрузить ' + src));
        root.document.head.appendChild(s);
      });
    }
    return scriptPromises[src];
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* =====================================================================================
 * Тренажёр «Обратное распространение ошибки» — интерфейс страницы (MC.app.init). Логика и числа — bp.js
 * (MC.bpTrainer._pure), встроенный набор — bank.js (MC.bpBank), рисунок — views.js (MC.bpViews). Устроен как
 * тренажёр «Градиентный спуск» (те же классы gd-*, tr-*): заказ, лента задач, шаги с полями, значки поля, итог.
 *
 *   Заказ    — уровень, форматы, число задач, пожелания; запрос можно переписать. ИИ присылает задачи по схеме SCHEMA,
 *              тренажёр пересчитывает каждую (validate), ошибочные один раз уходят модели на исправление, остальные
 *              отбрасываются. Без сервера — встроенный набор.
 *   Задача   — условие, режим «Подробно | Кратко», рисунок, шаги по очереди: поля (число, формула или выбор),
 *              «Проверить» (Enter), «Подсказка» (две по нарастающей), «Показать ответ», «Спросить наставника»;
 *              решённый шаг — с разбором (explain) и на рисунке. Итог — звёзды, идея задачи, таблица шагов,
 *              «Похожая задача», «Следующая», «Решить заново».
 *   Хранение — mc:bp-trainer[:язык] (до 40 задач): условия задач (rawOf), ход решения st, заказ, настройки, счёт.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const doc = root.document;
  const H = (...a) => MC.h(...a);
  // Другой тренажёр на том же интерфейсе (например, «Нейронная сеть») задаёт MC.trainerConf до этого скрипта:
  // core — ядро MC.bpTrainer.make(…), views — рисунок, store — ключ хранения, host — приставка id разделов страницы,
  // lessons — уроки в шапке, ui — свои строки по языкам, file — начало имени файла копии,
  // cardExtra(p, ctx) → {el, update(key), destroy()} — блок под шагами задачи, orderExtra(ctx) → элемент под заказом.
  const CONF = MC.trainerConf || {};
  const G = CONF.core || MC.bpTrainer._pure;
  const VIEWS = () => CONF.views || MC.bpViews;
  const PFX = CONF.host || 'bp';
  const LESSONS = CONF.lessons || ['8.1', '8.2', '8.3', '8.4'];
  const icon = (n) => MC.ui.icon(n);
  const lang = MC.lang || 'ru';
  const ID = G.ID;
  const MAX_PROBLEMS = 40;
  const STORE_KEY = (CONF.store || 'bp-trainer') + (lang === 'ru' ? '' : ':' + lang);
  const LEVELS = [1, 2, 3];
  const COUNTS = [1, 2, 3, 4, 5];

  const UI = {
    ru: {
      lLevel: 'Уровень', lKinds: 'Форматы', lCount: 'Сколько задач', lWishes: 'Пожелания', lPrompt: 'Текст запроса к ИИ', lSystem: 'Системная инструкция (не меняется)',
      wishesPh: 'Например: побольше развилок в графе, нейрон с tanh, сеть с softmax, ошибка коллеги на развилке…',
      wishChips: ['развилки в графе', 'сигмоида и перекрёстная энтропия', 'ReLU, который гасит градиент', 'ошибка коллеги на развилке'],
      promptHint: 'Запрос собран из настроек выше. Его можно дописать или переписать целиком — правила формата задач останутся прежними.',
      promptEdited: 'Запрос изменён вручную: настройки выше на него больше не влияют.', promptRebuild: 'Собрать заново из настроек',
      order: 'Заказать у ИИ', fromBank: 'Из встроенного набора', aiSettings: 'Настройки ИИ',
      orderMore: 'Ещё задачи', orderBank: 'Из набора', orderEdit: 'Настроить заказ', orderFold: 'Свернуть',
      orderSum: (n) => MC.util.plural(n, 'задача', 'задачи', 'задач'), customShort: 'свой запрос',
      srvChecking: 'Проверяю ИИ-сервер…', srvOnline: 'ИИ-сервер на связи', srvOffline: 'ИИ-сервер не запущен — работает встроенный набор',
      modelLine: (m) => 'модель: ' + m,
      busyGen: 'ИИ составляет задачи…', busyCheck: 'Тренажёр пересчитывает задачи…', busyFix: (n) => 'Исправляю ' + MC.util.plural(n, 'задачу', 'задачи', 'задач') + ' с ошибками…', cancel: 'Отменить',
      done: (n) => 'Готово: ' + MC.util.plural(n, 'новая задача', 'новые задачи', 'новых задач') + '.', dropped: (n) => ' Ещё ' + MC.util.plural(n, 'задачу', 'задачи', 'задач') + ' тренажёр отбросил: в них были ошибки.',
      noneValid: 'ИИ прислал задачи с ошибками, и исправить их не удалось. Попробуйте ещё раз или возьмите задачи из встроенного набора.',
      badJson: 'Ответ ИИ не похож на задачи (не JSON по схеме). Попробуйте ещё раз.', genFail: (m) => 'Не удалось получить задачи: ' + m, cancelled: 'Заказ отменён.',
      offTitle: 'ИИ-сервер не отвечает', offText: 'Задачи по заказу составляет ИИ-наставник курса — Claude через claude-server на вашем компьютере. Пока он не запущен, можно решать задачи из встроенного набора.',
      forbidden: 'Сервер запущен, но не разрешает запросы с этого сайта. Добавьте адрес сайта в CLAUDE_SERVER_ALLOWED_ORIGINS и перезапустите сервер.',
      offHow: 'Как запустить', offBank: 'Взять из набора',
      bankAdded: (n) => 'Добавлено из встроенного набора: ' + MC.util.plural(n, 'задача', 'задачи', 'задач') + '.', bankEmpty: 'Все подходящие задачи встроенного набора уже в списке. Закажите новые у ИИ или выберите другой уровень.',
      empty: 'Задач пока нет. Закажите их выше — у ИИ или из встроенного набора.',
      problem: (n) => 'Задача ' + n, level: (n) => 'уровень ' + n,
      status: { new: 'новая', tried: 'в работе', solved: 'решена', shown: 'разобрана' },
      stepSt: { locked: 'ждёт', active: 'сейчас', solved: 'решено', shown: 'показано' },
      check: 'Проверить', hint: 'Подсказка', hintN: (a, b) => 'Подсказка ' + a + ' из ' + b, noHints: 'Подсказок больше нет', show: 'Показать ответ', ask: 'Спросить наставника',
      showConfirm: 'Ответ показан — шаг засчитан как разобранный.', youTyped: 'Вы ввели:', value: '=',
      lhsEq: ' =', choose: 'Выберите ответ', wrongTries: (n) => 'Ошибок в задаче: ' + n,
      modeLabel: 'Как решать', next: 'Следующая задача', similar: 'Похожая задача', retry: 'Решить заново', remove: 'Убрать задачу', removed: 'Задача убрана.', undo: 'Отменить',
      prev: 'Предыдущая', nextP: 'Следующая',
      idea: 'Чему учит задача', table: 'Итог в числах', later: 'дальше', theory: 'Сверка с теорией',
      retried: 'Задача начата заново.', starsAria: (n) => n + ' из 3 звёзд',
      statsLine: (s, st, n) => 'Решено задач: ' + s + ' · звёзд: ' + st + ' · в списке: ' + n,
      kicker: 'Тренажёр', toLessons: 'уроки', label: (n, f) => 'Задача ' + n + ': ' + f,
      askText: (step) => 'Помоги со шагом «' + step + '»: что сделать дальше? Не называй ответ сразу.',
      askWhole: 'Объясни, как подступиться к этой задаче. Не называй ответ сразу.',
      keysHint: 'Enter — проверить шаг, Alt+H — подсказка, Alt+, и Alt+. — соседняя задача.',
      allDone: 'Все задачи в списке решены. Закажите новые.',
    },
    en: {
      lLevel: 'Level', lKinds: 'Formats', lCount: 'How many problems', lWishes: 'Wishes', lPrompt: 'Request text for the AI', lSystem: 'System instruction (fixed)',
      wishesPh: 'For example: more forks in the graph, a tanh neuron, a network with softmax, a colleague’s bug at a fork…',
      wishChips: ['forks in the graph', 'sigmoid and cross-entropy', 'a ReLU that kills the gradient', 'a colleague’s bug at a fork'],
      promptHint: 'The request is built from the settings above. You may extend it or rewrite it completely — the rules of the problem format stay the same.',
      promptEdited: 'The request was edited by hand: the settings above no longer affect it.', promptRebuild: 'Rebuild from the settings',
      order: 'Order from the AI', fromBank: 'From the built-in set', aiSettings: 'AI settings',
      orderMore: 'More problems', orderBank: 'From the set', orderEdit: 'Adjust the order', orderFold: 'Collapse',
      orderSum: (n) => n + ' problem' + (n === 1 ? '' : 's'), customShort: 'custom request',
      srvChecking: 'Checking the AI server…', srvOnline: 'The AI server is online', srvOffline: 'The AI server is not running — the built-in set works',
      modelLine: (m) => 'model: ' + m,
      busyGen: 'The AI is writing problems…', busyCheck: 'The trainer is recomputing the problems…', busyFix: (n) => 'Fixing ' + n + ' problem' + (n === 1 ? '' : 's') + ' with errors…', cancel: 'Cancel',
      done: (n) => 'Done: ' + n + ' new problem' + (n === 1 ? '' : 's') + '.', dropped: (n) => ' The trainer dropped ' + n + ' more problem' + (n === 1 ? '' : 's') + ': they had errors.',
      noneValid: 'The AI sent problems with errors and they could not be fixed. Try again or take problems from the built-in set.',
      badJson: 'The AI reply does not look like problems (not JSON per the schema). Try again.', genFail: (m) => 'Could not get problems: ' + m, cancelled: 'The order was cancelled.',
      offTitle: 'The AI server does not respond', offText: 'Problems on order are written by the course’s AI tutor — Claude through claude-server on your computer. While it is not running, you can solve problems from the built-in set.',
      forbidden: 'The server is running but does not allow requests from this site. Add the site address to CLAUDE_SERVER_ALLOWED_ORIGINS and restart the server.',
      offHow: 'How to start it', offBank: 'Take from the set',
      bankAdded: (n) => 'Added from the built-in set: ' + n + ' problem' + (n === 1 ? '' : 's') + '.', bankEmpty: 'All matching problems of the built-in set are already in the list. Order new ones from the AI or pick another level.',
      empty: 'No problems yet. Order them above — from the AI or from the built-in set.',
      problem: (n) => 'Problem ' + n, level: (n) => 'level ' + n,
      status: { new: 'new', tried: 'in progress', solved: 'solved', shown: 'worked through' },
      stepSt: { locked: 'waiting', active: 'now', solved: 'solved', shown: 'shown' },
      check: 'Check', hint: 'Hint', hintN: (a, b) => 'Hint ' + a + ' of ' + b, noHints: 'No more hints', show: 'Show the answer', ask: 'Ask the tutor',
      showConfirm: 'The answer is shown — the step counts as worked through.', youTyped: 'You entered:', value: '=',
      lhsEq: ' =', choose: 'Choose an answer', wrongTries: (n) => 'Mistakes in the problem: ' + n,
      modeLabel: 'How to solve', next: 'Next problem', similar: 'Similar problem', retry: 'Solve again', remove: 'Remove the problem', removed: 'The problem was removed.', undo: 'Undo',
      prev: 'Previous', nextP: 'Next',
      idea: 'What the problem teaches', table: 'The result in numbers', later: 'later', theory: 'Check against the theory',
      retried: 'The problem was restarted.', starsAria: (n) => n + ' of 3 stars',
      statsLine: (s, st, n) => 'Problems solved: ' + s + ' · stars: ' + st + ' · in the list: ' + n,
      kicker: 'Practice', toLessons: 'lessons', label: (n, f) => 'Problem ' + n + ': ' + f,
      askText: (step) => 'Help me with the step “' + step + '”: what should I do next? Do not give the answer right away.',
      askWhole: 'Explain how to approach this problem. Do not give the answer right away.',
      keysHint: 'Enter — check the step, Alt+H — hint, Alt+, and Alt+. — neighbouring problem.',
      allDone: 'All problems in the list are solved. Order new ones.',
    },
    uz: {
      lLevel: 'Daraja', lKinds: 'Formatlar', lCount: 'Nechta masala', lWishes: 'Istaklar', lPrompt: 'AI ga so‘rov matni', lSystem: 'Tizim ko‘rsatmasi (o‘zgarmaydi)',
      wishesPh: 'Masalan: grafda ko‘proq tarmoqlanish, tanh neyron, softmax li tarmoq, hamkasbning tarmoqlanishdagi xatosi…',
      wishChips: ['grafdagi tarmoqlanishlar', 'sigmoida va kross-entropiya', 'gradiyentni so‘ndiradigan ReLU', 'hamkasbning tarmoqlanishdagi xatosi'],
      promptHint: 'So‘rov yuqoridagi sozlamalardan yig‘ilgan. Uni to‘ldirish yoki butunlay qayta yozish mumkin — masala formati qoidalari o‘zgarmaydi.',
      promptEdited: 'So‘rov qo‘lda o‘zgartirildi: yuqoridagi sozlamalar endi unga ta’sir qilmaydi.', promptRebuild: 'Sozlamalardan qayta yig‘ish',
      order: 'AI dan buyurtma', fromBank: 'Ichki to‘plamdan', aiSettings: 'AI sozlamalari',
      orderMore: 'Yana masalalar', orderBank: 'To‘plamdan', orderEdit: 'Buyurtmani sozlash', orderFold: 'Yig‘ish',
      orderSum: (n) => n + ' ta masala', customShort: 'o‘z so‘rovi',
      srvChecking: 'AI serverini tekshiryapman…', srvOnline: 'AI server aloqada', srvOffline: 'AI server ishga tushmagan — ichki to‘plam ishlaydi',
      modelLine: (m) => 'model: ' + m,
      busyGen: 'AI masalalar tuzyapti…', busyCheck: 'Mashq masalalarni qayta hisoblayapti…', busyFix: (n) => 'Xatoli ' + n + ' ta masalani tuzatyapman…', cancel: 'Bekor qilish',
      done: (n) => 'Tayyor: ' + n + ' ta yangi masala.', dropped: (n) => ' Yana ' + n + ' ta masalani mashq tashlab yubordi: ularda xato bor edi.',
      noneValid: 'AI xatoli masalalar yubordi va ularni tuzatib bo‘lmadi. Yana urinib ko‘ring yoki ichki to‘plamdan oling.',
      badJson: 'AI javobi masalalarga o‘xshamaydi (sxema bo‘yicha JSON emas). Yana urinib ko‘ring.', genFail: (m) => 'Masalalarni olib bo‘lmadi: ' + m, cancelled: 'Buyurtma bekor qilindi.',
      offTitle: 'AI server javob bermayapti', offText: 'Buyurtma bo‘yicha masalalarni kursning AI-ustozi tuzadi — kompyuteringizdagi claude-server orqali Claude. U ishga tushmaguncha ichki to‘plamdagi masalalarni yechish mumkin.',
      forbidden: 'Server ishlayapti, lekin bu saytdan so‘rovlarga ruxsat bermaydi. Sayt manzilini CLAUDE_SERVER_ALLOWED_ORIGINS ga qo‘shing va serverni qayta ishga tushiring.',
      offHow: 'Qanday ishga tushiriladi', offBank: 'To‘plamdan olish',
      bankAdded: (n) => 'Ichki to‘plamdan qo‘shildi: ' + n + ' ta masala.', bankEmpty: 'Ichki to‘plamning mos masalalari allaqachon ro‘yxatda. AI dan yangilarini buyurtma qiling yoki boshqa darajani tanlang.',
      empty: 'Hozircha masala yo‘q. Ularni yuqorida buyurtma qiling — AI dan yoki ichki to‘plamdan.',
      problem: (n) => n + '-masala', level: (n) => n + '-daraja',
      status: { new: 'yangi', tried: 'jarayonda', solved: 'yechildi', shown: 'tahlil qilindi' },
      stepSt: { locked: 'kutmoqda', active: 'hozir', solved: 'yechildi', shown: 'ko‘rsatildi' },
      check: 'Tekshirish', hint: 'Maslahat', hintN: (a, b) => 'Maslahat ' + a + ' / ' + b, noHints: 'Boshqa maslahat yo‘q', show: 'Javobni ko‘rsatish', ask: 'Ustozdan so‘rash',
      showConfirm: 'Javob ko‘rsatildi — qadam tahlil qilingan deb hisoblanadi.', youTyped: 'Siz kiritdingiz:', value: '=',
      lhsEq: ' =', choose: 'Javobni tanlang', wrongTries: (n) => 'Masaladagi xatolar: ' + n,
      modeLabel: 'Qanday yechish', next: 'Keyingi masala', similar: 'O‘xshash masala', retry: 'Qaytadan yechish', remove: 'Masalani olib tashlash', removed: 'Masala olib tashlandi.', undo: 'Bekor qilish',
      prev: 'Oldingi', nextP: 'Keyingi',
      idea: 'Masala nimaga o‘rgatadi', table: 'Natija sonlarda', later: 'keyin', theory: 'Nazariya bilan solishtirish',
      retried: 'Masala qaytadan boshlandi.', starsAria: (n) => '3 dan ' + n + ' yulduz',
      statsLine: (s, st, n) => 'Yechilgan masalalar: ' + s + ' · yulduzlar: ' + st + ' · ro‘yxatda: ' + n,
      kicker: 'Mashq', toLessons: 'darslar', label: (n, f) => n + '-masala: ' + f,
      askText: (step) => '«' + step + '» qadamida yordam ber: keyin nima qilish kerak? Javobni darhol aytma.',
      askWhole: 'Bu masalaga qanday yondashishni tushuntir. Javobni darhol aytma.',
      keysHint: 'Enter — qadamni tekshirish, Alt+H — maslahat, Alt+, va Alt+. — qo‘shni masala.',
      allDone: 'Ro‘yxatdagi barcha masalalar yechildi. Yangilarini buyurtma qiling.',
    },
  };
  /** Тексты закреплённого условия, имён в ответе и редактора формулы. */
  const UI2 = {
    ru: {
      pinBar: (n) => 'Условие задачи ' + n, pinLabel: 'Условие', pinShow: 'Показать условие целиком (Alt+U)', pinHide: 'Свернуть условие (Alt+U)',
      pinGo: 'Вернуться к условию', pinOn: 'Закреплять условие при прокрутке', pinOff: 'Не закреплять условие при прокрутке',
      pinOffToast: 'Условие больше не закрепляется. Включить снова — значок булавки под условием.', pinOnToast: 'Условие будет закреплено вверху, пока вы прокручиваете задачу.',
      ctxTitle: 'Имена для ответа', ctxHelp: 'Пишите в поле выражение через эти имена — тренажёр подставит числа и посчитает. Щелчок вставляет имя в поле.',
      ctxNone: 'ещё нет числа', ctxIns: (n) => 'Вставить ' + n,
      calcOpen: 'Редактор формулы: калькулятор, черновики, значение (Alt+E)', exCalc: 'Разобрать функцию задачи в редакторе формулы', calcLabel: (l) => 'Поле: ' + l,
      keysHint: 'Enter — проверить шаг, Alt+E — редактор формулы, Alt+H — подсказка, Alt+U — условие, Alt+, и Alt+. — соседняя задача.',
    },
    en: {
      pinBar: (n) => 'Problem ' + n + ' statement', pinLabel: 'Statement', pinShow: 'Show the full statement (Alt+U)', pinHide: 'Collapse the statement (Alt+U)',
      pinGo: 'Back to the statement', pinOn: 'Keep the statement pinned while scrolling', pinOff: 'Stop pinning the statement while scrolling',
      pinOffToast: 'The statement is no longer pinned. To turn it back on, use the pin icon under the statement.', pinOnToast: 'The statement will stay pinned at the top while you scroll through the problem.',
      ctxTitle: 'Names for the answer', ctxHelp: 'Type an expression in these names — the trainer substitutes the numbers and computes it. A click inserts the name into the box.',
      ctxNone: 'no number yet', ctxIns: (n) => 'Insert ' + n,
      calcOpen: 'Formula editor: calculator, drafts, value (Alt+E)', exCalc: 'Take the problem’s function apart in the formula editor', calcLabel: (l) => 'Box: ' + l,
      keysHint: 'Enter — check the step, Alt+E — formula editor, Alt+H — hint, Alt+U — statement, Alt+, and Alt+. — neighbouring problem.',
    },
    uz: {
      pinBar: (n) => n + '-masala sharti', pinLabel: 'Shart', pinShow: 'Shartni to‘liq ko‘rsatish (Alt+U)', pinHide: 'Shartni yig‘ish (Alt+U)',
      pinGo: 'Shartga qaytish', pinOn: 'Aylantirganda shartni tepada mahkamlash', pinOff: 'Aylantirganda shartni mahkamlamaslik',
      pinOffToast: 'Shart endi mahkamlanmaydi. Qayta yoqish — shart ostidagi to‘g‘nog‘ich belgisi.', pinOnToast: 'Masalani aylantirayotganingizda shart tepada turadi.',
      ctxTitle: 'Javob uchun nomlar', ctxHelp: 'Maydonga shu nomlar orqali ifoda yozing — mashq sonlarni qo‘yib hisoblaydi. Bosilsa, nom maydonga qo‘yiladi.',
      ctxNone: 'hali son yo‘q', ctxIns: (n) => n + ' ni qo‘yish',
      calcOpen: 'Formula muharriri: kalkulyator, qoralamalar, qiymat (Alt+E)', exCalc: 'Masala funksiyasini formula muharririda tahlil qilish', calcLabel: (l) => 'Maydon: ' + l,
      keysHint: 'Enter — qadamni tekshirish, Alt+E — formula muharriri, Alt+H — maslahat, Alt+U — shart, Alt+, va Alt+. — qo‘shni masala.',
    },
  };
  // справка поля, ИИ и ответ поля; «Решить самому» после показанного ответа
  const UI3 = {
    ru: {
      fHelp: 'Как считать это поле: формула, порядок, пример', fAsk: 'Спросить ИИ об этом поле', fShow: 'Показать ответ только этого поля (снимает звезду)',
      fShown: 'Ответ поля показан. Разберитесь, откуда он берётся, и нажмите «Проверить».',
      fAskText: (lhs, title) => 'Помоги разобраться с полем ' + (lhs ? '$' + lhs + '$' : '«' + title + '»') + ' в шаге «' + title + '»: что это за число и как его посчитать? Сначала подскажи, не называй ответ сразу.',
      hWhat: 'Что это', hRule: 'Формула', hHow: 'Как считать', hEx: 'Пример', hExIn: 'Пусть', hHere: 'В этой задаче', hHereNote: 'Такую запись через имена можно вписать прямо в поле — тренажёр сам подставит числа.',
      hErr: 'Частая ошибка', hClose: 'Закрыть', hAsk: 'Спросить ИИ', hField: 'Поле',
      layLabel: 'Вид', lay: { cols: 'Колоночный', rows: 'Строчный' }, layHint: { cols: 'Поля шага рядом, в несколько колонок — компактно.', rows: 'Каждое поле — своей строкой, знаки «=» друг под другом, как в тетради.' },
      selfTry: 'Решить самому', selfTryTitle: 'Убрать показанный ответ и решить этот шаг самостоятельно',
      selfNote: 'Ответ шага был показан. Уберите его и получите те же числа сами — звезда за показ уже снята, но решение останется вашим.',
      selfAll: 'Решить показанные шаги самому', peeked: 'подсмотрено',
      solveAll: 'Решить все шаги', solveAllTitle: 'Вписать ответы во все шаги, которые ещё не решены. Решённые вами шаги останутся как есть.',
      solveAllNote: (n) => 'Ответы впишутся в оставшиеся шаги (' + n + '), ваши решённые шаги останутся. Показанный ответ снимает звезду.',
      solvedAll: (n) => 'Ответы вписаны в оставшиеся шаги (' + n + '). Разберите их, а решить заново сами можно кнопкой под итогом.',
      moreAdd: 'Создать следующий шаг', moreAddTitle: (n) => 'Добавить шаг обучения ' + n + ' и посчитать его самому',
      moreDel: 'Убрать последний', moreDelTitle: (n) => 'Убрать добавленный шаг обучения ' + n,
      moreNote: (T) => 'По условию — ' + T + '. Хотите идти дальше — создайте следующий шаг: он проверяется так же, а на звёзды не влияет.',
      moreState: (n, k, N) => 'Добавлено шагов обучения: ' + n + '; из ' + N + ' их этапов решено самостоятельно: ' + k + '.',
      moreMax: (n) => 'Это предел: добавлено шагов обучения — ' + n + '.',
      moreStop: 'Дальше числа слишком велики — обучение расходится. Новых шагов не будет.',
      moreTag: 'сверх условия', moreRow: 'ваш', moreRemoved: (n) => 'Шаг обучения ' + n + ' убран.',
      moreSum: (n, k, N) => 'Шагов обучения сверх условия: ' + n + '; из ' + N + ' их этапов решено самостоятельно — ' + k + '.',
    },
    en: {
      fHelp: 'How to compute this box: formula, order, example', fAsk: 'Ask the AI about this box', fShow: 'Show the answer of this box only (costs a star)',
      fShown: 'The box’s answer is shown. Work out where it comes from and press “Check”.',
      fAskText: (lhs, title) => 'Help me with the box ' + (lhs ? '$' + lhs + '$' : '“' + title + '”') + ' in the step “' + title + '”: what is this number and how do I compute it? Give a hint first, do not tell the answer straight away.',
      hWhat: 'What it is', hRule: 'Formula', hHow: 'How to compute', hEx: 'Example', hExIn: 'Let', hHere: 'In this problem', hHereNote: 'You can type this expression in the names straight into the box — the trainer substitutes the numbers itself.',
      hErr: 'Common mistake', hClose: 'Close', hAsk: 'Ask the AI', hField: 'Box',
      layLabel: 'View', lay: { cols: 'Columns', rows: 'Rows' }, layHint: { cols: 'The step’s boxes side by side, in several columns — compact.', rows: 'Each box on its own row, the “=” signs lined up, as in a notebook.' },
      selfTry: 'Solve it myself', selfTryTitle: 'Clear the shown answer and solve this step on your own',
      selfNote: 'This step’s answer was shown. Clear it and get the same numbers yourself — the star for showing is already gone, but the solution will be yours.',
      selfAll: 'Solve the shown steps myself', peeked: 'peeked',
      solveAll: 'Solve all steps', solveAllTitle: 'Fill in the answers of every step that is not solved yet. The steps you solved stay as they are.',
      solveAllNote: (n) => 'The answers go into the remaining steps (' + n + '); the steps you solved stay. A shown answer costs a star.',
      solvedAll: (n) => 'Answers filled into the remaining steps (' + n + '). Study them; to solve them yourself, use the button below the result.',
      moreAdd: 'Create the next step', moreAddTitle: (n) => 'Add training step ' + n + ' and compute it yourself',
      moreDel: 'Remove the last one', moreDelTitle: (n) => 'Remove the added training step ' + n,
      moreNote: (T) => 'The problem asks for ' + T + '. Want to go further? Create the next step: it is checked the same way and does not affect the stars.',
      moreState: (n, k, N) => 'Training steps added: ' + n + '; of their ' + N + ' stages solved on your own: ' + k + '.',
      moreMax: (n) => 'That is the limit: ' + n + ' training steps added.',
      moreStop: 'Beyond this the numbers get too large — training diverges. No more steps.',
      moreTag: 'extra', moreRow: 'yours', moreRemoved: (n) => 'Training step ' + n + ' removed.',
      moreSum: (n, k, N) => 'Extra training steps: ' + n + '; of their ' + N + ' stages solved on your own — ' + k + '.',
    },
    uz: {
      fHelp: 'Bu maydon qanday hisoblanadi: formula, tartib, misol', fAsk: 'Bu maydon haqida sun’iy intellektdan so‘rash', fShow: 'Faqat shu maydon javobini ko‘rsatish (yulduz olinadi)',
      fShown: 'Maydon javobi ko‘rsatildi. U qayerdan kelishini tushunib oling va «Tekshirish»ni bosing.',
      fAskText: (lhs, title) => '«' + title + '» qadamidagi ' + (lhs ? '$' + lhs + '$' : '«' + title + '»') + ' maydonini tushunishga yordam ber: bu qanday son va uni qanday hisoblayman? Avval maslahat ber, javobni darhol aytma.',
      hWhat: 'Bu nima', hRule: 'Formula', hHow: 'Qanday hisoblanadi', hEx: 'Misol', hExIn: 'Aytaylik', hHere: 'Bu masalada', hHereNote: 'Nomlar orqali bunday yozuvni to‘g‘ridan-to‘g‘ri maydonga yozish mumkin — mashq sonlarni o‘zi qo‘yadi.',
      hErr: 'Ko‘p uchraydigan xato', hClose: 'Yopish', hAsk: 'Sun’iy intellektdan so‘rash', hField: 'Maydon',
      layLabel: 'Ko‘rinish', lay: { cols: 'Ustunli', rows: 'Qatorli' }, layHint: { cols: 'Qadam maydonlari yonma-yon, bir necha ustunda — ixcham.', rows: 'Har bir maydon alohida qatorda, «=» belgilari bir-birining ostida, daftardagidek.' },
      selfTry: 'O‘zim yechaman', selfTryTitle: 'Ko‘rsatilgan javobni olib tashlab, bu qadamni o‘zingiz yeching',
      selfNote: 'Bu qadam javobi ko‘rsatilgan edi. Uni olib tashlang va o‘sha sonlarni o‘zingiz toping — ko‘rsatish uchun yulduz allaqachon olingan, lekin yechim sizniki bo‘ladi.',
      selfAll: 'Ko‘rsatilgan qadamlarni o‘zim yechaman', peeked: 'ko‘rib olingan',
      solveAll: 'Barcha qadamlarni yechish', solveAllTitle: 'Hali yechilmagan barcha qadamlarga javoblarni yozish. Siz yechgan qadamlar o‘zgarmaydi.',
      solveAllNote: (n) => 'Javoblar qolgan qadamlarga (' + n + ' ta) yoziladi, siz yechgan qadamlar qoladi. Ko‘rsatilgan javob uchun yulduz olinadi.',
      solvedAll: (n) => 'Javoblar qolgan qadamlarga (' + n + ' ta) yozildi. Ularni tahlil qiling, o‘zingiz qaytadan yechish uchun — natija ostidagi tugma.',
      moreAdd: 'Keyingi qadamni yaratish', moreAddTitle: (n) => n + '-o‘qitish qadamini qo‘shish va uni o‘zim hisoblash',
      moreDel: 'Oxirgisini olib tashlash', moreDelTitle: (n) => 'Qo‘shilgan ' + n + '-o‘qitish qadamini olib tashlash',
      moreNote: (T) => 'Shart bo‘yicha — ' + T + '. Davom etmoqchimisiz — keyingi qadamni yarating: u xuddi shunday tekshiriladi, yulduzlarga ta’sir qilmaydi.',
      moreState: (n, k, N) => 'Qo‘shilgan o‘qitish qadamlari: ' + n + '; ularning ' + N + ' bosqichidan o‘zingiz yechganingiz: ' + k + '.',
      moreMax: (n) => 'Bu chegara: ' + n + ' ta o‘qitish qadami qo‘shildi.',
      moreStop: 'Bundan keyin sonlar juda katta — o‘qitish uzoqlashadi. Yangi qadam bo‘lmaydi.',
      moreTag: 'shartdan tashqari', moreRow: 'sizniki', moreRemoved: (n) => n + '-o‘qitish qadami olib tashlandi.',
      moreSum: (n, k, N) => 'Shartdan tashqari o‘qitish qadamlari: ' + n + '; ularning ' + N + ' bosqichidan o‘zingiz yechganingiz — ' + k + '.',
    },
  };
  // ход тренировки, список, контрольная, поделиться, печать, резервная копия, клавиши, решение целиком
  const UI4 = {
    ru: {
      goal: 'Цель на день', goalOff: 'без цели', goalN: (n) => MC.util.plural(n, 'задача', 'задачи', 'задач'),
      today: (t, g) => (g ? 'Сегодня: ' + t + ' из ' + g : 'Сегодня решено: ' + t), days: (n) => 'дней подряд: ' + n,
      examsTitle: 'Последние контрольные', examsLine: (r, t, s, n, dur) => 'верно задач ' + r + ' из ' + t + ' · шагов ' + s + ' из ' + n + ' · ' + dur,
      backupNote: 'Прогресс хранится только в этом браузере.', backupSave: 'Сохранить в файл', backupSaveTitle: 'Скачать задачи, ход решения, счёт и настройки (JSON)',
      backupLoad: 'Загрузить из файла', backupLoadTitle: 'Восстановить тренировку из сохранённого файла', backupBad: 'Это не файл тренажёра обратного распространения.',
      restored: (n, k) => 'Загружено из файла: ' + MC.util.plural(n, 'задача', 'задачи', 'задач') + '.' + (k ? ' Не удалось прочитать: ' + k + '.' : ''), restoredLang: ' Файл сохранён на другом языке — задачи показаны на языке этой страницы.',
      weakTitle: 'Частые ошибки', weakHint: 'щелчок добавит пожелание к заказу — потренировать именно это',
      lMode: 'Режим', modes: { train: 'Тренировка', exam: 'Контрольная' }, modesHint: { train: 'Каждый шаг проверяется сразу; есть подсказки, справка, рисунок и наставник.', exam: 'Без подсказок, рисунка и наставника: ответы записываются, проверка — в конце, сразу за всю серию.' }, examShort: 'контрольная',
      list: (n) => 'Все задачи (' + n + ')', listHide: 'Скрыть список', listTitle: 'Список задач с фильтром', listLabel: 'Фильтр списка',
      fAll: 'Все', fOpen: 'Нерешённые', fReview: 'Трудные', listEmpty: 'Здесь пусто.',
      review: (n) => 'Повторить трудные (' + n + ')', reviewTitle: 'Решить заново задачи с подсказками, ошибками и показанными ответами', reviewed: (n) => 'Начаты заново: ' + MC.util.plural(n, 'задача', 'задачи', 'задач') + '.',
      clear: 'Очистить список', cleared: (n) => 'Список очищен (' + MC.util.plural(n, 'задача', 'задачи', 'задач') + ').',
      share: 'Поделиться', shareTitle: 'Скопировать ссылку на эту серию задач (без вашего решения)', shareCopied: (n) => 'Ссылка на серию скопирована: ' + MC.util.plural(n, 'задача', 'задачи', 'задач') + '. Открыв её, другой ученик решит те же задачи.',
      shareManual: 'Скопируйте ссылку вручную:', shareLink: 'Ссылка на серию', shareBad: 'Ссылку на серию не удалось прочитать.',
      shareIn: (n) => 'По ссылке — серия: ' + MC.util.plural(n, 'задача', 'задачи', 'задач') + '.', shareInExam: ' Её прислали как контрольную.', shareSkipped: (n) => ' Не прошли проверку и пропущены: ' + n + '.',
      shareAdd: 'Решать', shareAddExam: 'Решать как контрольную', shareNo: 'Не добавлять',
      print: 'Распечатать', printTitle: 'Распечатать серию как урок: решённые — с разбором, остальные — с местом для решения',
      keys: 'Клавиши', keysTitle: 'Горячие клавиши', keysClose: 'Закрыть',
      keysList: [['Enter', 'проверить шаг (в контрольной — к следующему полю)'], ['Alt + H', 'подсказка к текущему шагу'], ['Alt + E', 'редактор формулы для поля'], ['Alt + U', 'условие целиком, когда оно закреплено'], ['Alt + ,', 'предыдущая задача'], ['Alt + .', 'следующая задача'], ['?', 'эта справка (вне полей ввода)']],
      examTag: 'контрольная', examTime: 'Время контрольной', examHelp: 'Контрольная: запишите ответы всех шагов. Подсказок, рисунка, справки и наставника нет; всё проверится сразу, когда вы завершите контрольную.',
      examBar: (k, n, q) => 'Записано шагов: ' + k + ' из ' + n + ' · задач в серии: ' + q, examFinish: 'Завершить контрольную',
      examConfirm: (n) => 'Не записано шагов: ' + n + '. Они будут засчитаны как неверные. Завершить контрольную?',
      examRec: 'записано', examEmpty: 'не записано', examGiven: 'Ваш ответ:', examNone: 'пусто',
      examResult: (r, t, s, n, dur) => 'Контрольная: верно задач ' + r + ' из ' + t + ', шагов ' + s + ' из ' + n + ' · время ' + dur + '.',
      sumTitle: 'Итог серии', sumLine: (s, t, st, max) => 'Решено задач: ' + s + ' из ' + t + ' · звёзд: ' + st + ' из ' + max + '.',
      sumExtra: (h, sh) => [h ? 'С подсказками: ' + h + '.' : '', sh ? 'С показанными ответами: ' + sh + '.' : ''].filter(Boolean).join(' '),
      sumWeak: 'Где были ошибки:',
      suggest: { repeat: 'Не все задачи решены на три звезды: решите их ещё раз, пока всё свежо.', harder: 'Всё решено уверенно — пора на уровень выше.', same: 'Хороший темп: закрепите ещё одной серией.' },
      nextRepeat: (n) => 'Повторить трудные (' + n + ')', nextHarder: (lv) => 'Сложнее: ' + lv, nextSame: (lv) => 'Ещё серия: ' + lv, nextFocus: (c) => 'Потренировать: ' + c,
      full: 'Решение целиком в формулах', fullHint: 'Каждый шаг одной строкой: величина = формула = числа задачи = значение.',
      pr: {
        docTitle: 'Тренажёр «Обратное распространение ошибки»', summary: (n, k) => MC.util.plural(n, 'задача', 'задачи', 'задач') + ', из них с разбором: ' + k,
        name: 'Имя', date: 'Дата', tagSolved: 'разбор', tagTask: 'задача', answer: 'Ответ',
        memoTitle: 'Памятка', memo: [
          'Прямой проход: считаем значения узлов от входов к выходу и запоминаем их.',
          'Обратный проход: сопряжённое выхода $\\bar L = 1$; сопряжённое узла — сумма по всем узлам, которые его используют: $\\bar u = \\sum \\bar v \\cdot \\partial v/\\partial u$.',
          'Местная производная берётся в числах прямого прохода; на развилке вклады путей складываются.',
          'Градиент по входу или параметру — его сопряжённое. Шаг обучения: $w_1 = w_0 + (-\\eta\\, g)$.'],
        space: ['Прямой проход', 'Обратный проход', 'Ответ'], key: 'Ответы к задачам без разбора', keyNote: 'Значения шагов по порядку.',
        mine: (s, n) => 'Ваш итог: ' + s + (n ? ', звёзд: ' + n : '') + '.', course: 'Математика по косточкам · math.javharbek.uz', step: (n, t) => 'Шаг ' + n + '. ' + t,
      },
    },
    en: {
      goal: 'Daily goal', goalOff: 'no goal', goalN: (n) => n + ' problem' + (n === 1 ? '' : 's'),
      today: (t, g) => (g ? 'Today: ' + t + ' of ' + g : 'Solved today: ' + t), days: (n) => 'days in a row: ' + n,
      examsTitle: 'Recent tests', examsLine: (r, t, s, n, dur) => 'problems right ' + r + ' of ' + t + ' · steps ' + s + ' of ' + n + ' · ' + dur,
      backupNote: 'Progress is stored in this browser only.', backupSave: 'Save to a file', backupSaveTitle: 'Download the problems, your work, the score and the settings (JSON)',
      backupLoad: 'Load from a file', backupLoadTitle: 'Restore the practice from a saved file', backupBad: 'This is not a backpropagation practice file.',
      restored: (n, k) => 'Loaded from the file: ' + n + ' problem' + (n === 1 ? '' : 's') + '.' + (k ? ' Could not read: ' + k + '.' : ''), restoredLang: ' The file was saved in another language — the problems are shown in the language of this page.',
      weakTitle: 'Frequent mistakes', weakHint: 'a click adds a wish to the order — to practise exactly this',
      lMode: 'Mode', modes: { train: 'Practice', exam: 'Test' }, modesHint: { train: 'Each step is checked at once; hints, help, the figure and the tutor are available.', exam: 'No hints, figure or tutor: answers are recorded and checked at the end, for the whole set at once.' }, examShort: 'test',
      list: (n) => 'All problems (' + n + ')', listHide: 'Hide the list', listTitle: 'List of problems with a filter', listLabel: 'List filter',
      fAll: 'All', fOpen: 'Unsolved', fReview: 'Difficult', listEmpty: 'Nothing here.',
      review: (n) => 'Repeat the difficult ones (' + n + ')', reviewTitle: 'Solve again the problems with hints, mistakes and shown answers', reviewed: (n) => 'Restarted: ' + n + ' problem' + (n === 1 ? '' : 's') + '.',
      clear: 'Clear the list', cleared: (n) => 'The list was cleared (' + n + ' problem' + (n === 1 ? '' : 's') + ').',
      share: 'Share', shareTitle: 'Copy a link to this set of problems (without your work)', shareCopied: (n) => 'The link to the set is copied: ' + n + ' problem' + (n === 1 ? '' : 's') + '. Whoever opens it solves the same problems.',
      shareManual: 'Copy the link by hand:', shareLink: 'Link to the set', shareBad: 'The link to the set could not be read.',
      shareIn: (n) => 'The link holds a set: ' + n + ' problem' + (n === 1 ? '' : 's') + '.', shareInExam: ' It was sent as a test.', shareSkipped: (n) => ' Failed the check and skipped: ' + n + '.',
      shareAdd: 'Solve', shareAddExam: 'Solve as a test', shareNo: 'Do not add',
      print: 'Print', printTitle: 'Print the set as a lesson: solved problems with the full solution, the others with space to solve',
      keys: 'Keys', keysTitle: 'Keyboard shortcuts', keysClose: 'Close',
      keysList: [['Enter', 'check the step (in a test — go to the next box)'], ['Alt + H', 'hint for the current step'], ['Alt + E', 'formula editor for the box'], ['Alt + U', 'the full statement when it is pinned'], ['Alt + ,', 'previous problem'], ['Alt + .', 'next problem'], ['?', 'this help (outside input boxes)']],
      examTag: 'test', examTime: 'Test time', examHelp: 'Test: record the answers of all steps. There are no hints, figure, help or tutor; everything is checked at once when you finish the test.',
      examBar: (k, n, q) => 'Steps recorded: ' + k + ' of ' + n + ' · problems in the set: ' + q, examFinish: 'Finish the test',
      examConfirm: (n) => 'Steps not recorded: ' + n + '. They will count as wrong. Finish the test?',
      examRec: 'recorded', examEmpty: 'not recorded', examGiven: 'Your answer:', examNone: 'empty',
      examResult: (r, t, s, n, dur) => 'Test: problems right ' + r + ' of ' + t + ', steps ' + s + ' of ' + n + ' · time ' + dur + '.',
      sumTitle: 'The set in total', sumLine: (s, t, st, max) => 'Problems solved: ' + s + ' of ' + t + ' · stars: ' + st + ' of ' + max + '.',
      sumExtra: (h, sh) => [h ? 'With hints: ' + h + '.' : '', sh ? 'With shown answers: ' + sh + '.' : ''].filter(Boolean).join(' '),
      sumWeak: 'Where the mistakes were:',
      suggest: { repeat: 'Not every problem got three stars: solve those once more while it is fresh.', harder: 'Everything solved confidently — time for a higher level.', same: 'Good pace: consolidate with one more set.' },
      nextRepeat: (n) => 'Repeat the difficult ones (' + n + ')', nextHarder: (lv) => 'Harder: ' + lv, nextSame: (lv) => 'Another set: ' + lv, nextFocus: (c) => 'Practise: ' + c,
      full: 'The whole solution in formulas', fullHint: 'Each step in one line: quantity = formula = the problem’s numbers = value.',
      pr: {
        docTitle: 'Practice “Backpropagation”', summary: (n, k) => n + ' problem' + (n === 1 ? '' : 's') + ', with a full solution: ' + k,
        name: 'Name', date: 'Date', tagSolved: 'solution', tagTask: 'problem', answer: 'Answer',
        memoTitle: 'Reminder', memo: [
          'Forward pass: compute the node values from the inputs to the output and remember them.',
          'Backward pass: the adjoint of the output is $\\bar L = 1$; the adjoint of a node is the sum over all the nodes that use it: $\\bar u = \\sum \\bar v \\cdot \\partial v/\\partial u$.',
          'A local derivative is taken at the numbers of the forward pass; at a fork the contributions of the paths add up.',
          'The gradient with respect to an input or a parameter is its adjoint. A learning step: $w_1 = w_0 + (-\\eta\\, g)$.'],
        space: ['Forward pass', 'Backward pass', 'Answer'], key: 'Answers to the problems without a solution', keyNote: 'The values of the steps in order.',
        mine: (s, n) => 'Your result: ' + s + (n ? ', stars: ' + n : '') + '.', course: 'Math, bone by bone · math.javharbek.uz', step: (n, t) => 'Step ' + n + '. ' + t,
      },
    },
    uz: {
      goal: 'Kunlik maqsad', goalOff: 'maqsadsiz', goalN: (n) => n + ' ta masala',
      today: (t, g) => (g ? 'Bugun: ' + g + ' dan ' + t : 'Bugun yechildi: ' + t), days: (n) => 'ketma-ket kunlar: ' + n,
      examsTitle: 'Oxirgi nazorat ishlari', examsLine: (r, t, s, n, dur) => 'to‘g‘ri masalalar ' + t + ' dan ' + r + ' · qadamlar ' + n + ' dan ' + s + ' · ' + dur,
      backupNote: 'Natijalar faqat shu brauzerda saqlanadi.', backupSave: 'Faylga saqlash', backupSaveTitle: 'Masalalar, yechim jarayoni, hisob va sozlamalarni yuklab olish (JSON)',
      backupLoad: 'Fayldan yuklash', backupLoadTitle: 'Saqlangan fayldan mashqni tiklash', backupBad: 'Bu teskari tarqalish mashqining fayli emas.',
      restored: (n, k) => 'Fayldan yuklandi: ' + n + ' ta masala.' + (k ? ' O‘qib bo‘lmadi: ' + k + '.' : ''), restoredLang: ' Fayl boshqa tilda saqlangan — masalalar shu sahifa tilida ko‘rsatildi.',
      weakTitle: 'Ko‘p uchraydigan xatolar', weakHint: 'bosilsa, buyurtmaga istak qo‘shiladi — aynan shuni mashq qilish uchun',
      lMode: 'Rejim', modes: { train: 'Mashq', exam: 'Nazorat ishi' }, modesHint: { train: 'Har bir qadam darhol tekshiriladi; maslahatlar, ma’lumotnoma, rasm va ustoz bor.', exam: 'Maslahat, rasm va ustozsiz: javoblar yozib qo‘yiladi, tekshiruv oxirida — butun seriya uchun birdaniga.' }, examShort: 'nazorat ishi',
      list: (n) => 'Barcha masalalar (' + n + ')', listHide: 'Ro‘yxatni yashirish', listTitle: 'Filtrli masalalar ro‘yxati', listLabel: 'Ro‘yxat filtri',
      fAll: 'Barchasi', fOpen: 'Yechilmagan', fReview: 'Qiyin', listEmpty: 'Bu yer bo‘sh.',
      review: (n) => 'Qiyinlarini takrorlash (' + n + ')', reviewTitle: 'Maslahat, xato va ko‘rsatilgan javobli masalalarni qaytadan yechish', reviewed: (n) => 'Qaytadan boshlandi: ' + n + ' ta masala.',
      clear: 'Ro‘yxatni tozalash', cleared: (n) => 'Ro‘yxat tozalandi (' + n + ' ta masala).',
      share: 'Ulashish', shareTitle: 'Shu masalalar seriyasiga havolani nusxalash (yechimingizsiz)', shareCopied: (n) => 'Seriyaga havola nusxalandi: ' + n + ' ta masala. Uni ochgan o‘quvchi xuddi shu masalalarni yechadi.',
      shareManual: 'Havolani qo‘lda nusxalang:', shareLink: 'Seriyaga havola', shareBad: 'Seriya havolasini o‘qib bo‘lmadi.',
      shareIn: (n) => 'Havolada seriya bor: ' + n + ' ta masala.', shareInExam: ' U nazorat ishi sifatida yuborilgan.', shareSkipped: (n) => ' Tekshiruvdan o‘tmay, tashlab ketildi: ' + n + '.',
      shareAdd: 'Yechish', shareAddExam: 'Nazorat ishi sifatida yechish', shareNo: 'Qo‘shmaslik',
      print: 'Chop etish', printTitle: 'Seriyani dars kabi chop etish: yechilganlari tahlil bilan, qolganlari yechim uchun joy bilan',
      keys: 'Tugmalar', keysTitle: 'Tezkor tugmalar', keysClose: 'Yopish',
      keysList: [['Enter', 'qadamni tekshirish (nazorat ishida — keyingi maydonga)'], ['Alt + H', 'joriy qadamga maslahat'], ['Alt + E', 'maydon uchun formula muharriri'], ['Alt + U', 'mahkamlangan shartni to‘liq ko‘rsatish'], ['Alt + ,', 'oldingi masala'], ['Alt + .', 'keyingi masala'], ['?', 'shu ma’lumotnoma (kiritish maydonlaridan tashqarida)']],
      examTag: 'nazorat ishi', examTime: 'Nazorat ishi vaqti', examHelp: 'Nazorat ishi: barcha qadamlar javobini yozing. Maslahat, rasm, ma’lumotnoma va ustoz yo‘q; nazorat ishini tugatganingizda hammasi birdaniga tekshiriladi.',
      examBar: (k, n, q) => 'Yozilgan qadamlar: ' + n + ' dan ' + k + ' · seriyadagi masalalar: ' + q, examFinish: 'Nazorat ishini tugatish',
      examConfirm: (n) => 'Yozilmagan qadamlar: ' + n + '. Ular noto‘g‘ri deb hisoblanadi. Nazorat ishini tugatasizmi?',
      examRec: 'yozildi', examEmpty: 'yozilmagan', examGiven: 'Sizning javobingiz:', examNone: 'bo‘sh',
      examResult: (r, t, s, n, dur) => 'Nazorat ishi: to‘g‘ri masalalar ' + t + ' dan ' + r + ', qadamlar ' + n + ' dan ' + s + ' · vaqt ' + dur + '.',
      sumTitle: 'Seriya yakuni', sumLine: (s, t, st, max) => 'Yechilgan masalalar: ' + t + ' dan ' + s + ' · yulduzlar: ' + max + ' dan ' + st + '.',
      sumExtra: (h, sh) => [h ? 'Maslahat bilan: ' + h + '.' : '', sh ? 'Javobi ko‘rsatilgan: ' + sh + '.' : ''].filter(Boolean).join(' '),
      sumWeak: 'Xatolar qayerda bo‘ldi:',
      suggest: { repeat: 'Hamma masala ham uch yulduzga yechilmadi: esdan chiqmasdan ularni yana bir bor yeching.', harder: 'Hammasi ishonchli yechildi — yuqoriroq darajaga o‘tish vaqti.', same: 'Yaxshi sur’at: yana bir seriya bilan mustahkamlang.' },
      nextRepeat: (n) => 'Qiyinlarini takrorlash (' + n + ')', nextHarder: (lv) => 'Qiyinroq: ' + lv, nextSame: (lv) => 'Yana seriya: ' + lv, nextFocus: (c) => 'Mashq qilish: ' + c,
      full: 'Butun yechim formulalarda', fullHint: 'Har bir qadam bir qatorda: kattalik = formula = masala sonlari = qiymat.',
      pr: {
        docTitle: '«Xatoni teskari tarqatish» mashqi', summary: (n, k) => n + ' ta masala, tahlil bilan: ' + k,
        name: 'Ism', date: 'Sana', tagSolved: 'tahlil', tagTask: 'masala', answer: 'Javob',
        memoTitle: 'Eslatma', memo: [
          'To‘g‘ri o‘tish: tugunlar qiymatini kirishlardan chiqishga qarab hisoblaymiz va eslab qolamiz.',
          'Teskari o‘tish: chiqishning qo‘shmasi $\\bar L = 1$; tugunning qo‘shmasi — undan foydalanadigan barcha tugunlar bo‘yicha yig‘indi: $\\bar u = \\sum \\bar v \\cdot \\partial v/\\partial u$.',
          'Mahalliy hosila to‘g‘ri o‘tish sonlarida olinadi; tarmoqlanishda yo‘llar hissalari qo‘shiladi.',
          'Kirish yoki parametr bo‘yicha gradiyent — uning qo‘shmasi. O‘qitish qadami: $w_1 = w_0 + (-\\eta\\, g)$.'],
        space: ['To‘g‘ri o‘tish', 'Teskari o‘tish', 'Javob'], key: 'Tahlilsiz masalalar javoblari', keyNote: 'Qadamlar qiymatlari tartib bilan.',
        mine: (s, n) => 'Sizning natijangiz: ' + s + (n ? ', yulduzlar: ' + n : '') + '.', course: 'Matematika: mayda detallarigacha · math.javharbek.uz', step: (n, t) => n + '-qadam. ' + t,
      },
    },
  };
  const T = Object.assign({}, UI[lang] || UI.ru, UI2[lang] || UI2.ru, UI3[lang] || UI3.ru, UI4[lang] || UI4.ru);
  if (CONF.ui) {
    const own = CONF.ui[lang] || CONF.ui.ru || {};
    for (const k of Object.keys(own)) T[k] = k === 'pr' ? Object.assign({}, T.pr, own.pr) : own[k];
  }
  const L = G.STR[lang] || G.STR.ru;
  const DEC = lang === 'en' ? '.' : ',';

  /* ================================ хранение ================================ */
  const blankStats = () => ({ solved: 0, stars: 0, shown: 0, days: {}, exams: [], mistakes: {} });
  const GOALS = [0, 1, 3, 5, 10];
  const int = (v, max = 1e6) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
  /** Счёт из хранилища или файла — недоверенные данные: числа, дни (последние 60), контрольные (20), ошибки по группам. */
  const cleanStats = (raw) => {
    const r = raw && typeof raw === 'object' ? raw : {};
    const out = blankStats();
    for (const k of ['solved', 'stars', 'shown']) out[k] = int(r[k]);
    const days = Object.entries(r.days && typeof r.days === 'object' ? r.days : {}).filter(([k]) => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-60);
    for (const [k, v] of days) if (int(v)) out.days[k] = int(v, 999);
    out.exams = (Array.isArray(r.exams) ? r.exams : []).filter((e) => e && typeof e === 'object').slice(-20)
      .map((e) => ({ at: int(e.at, 1e15), right: int(e.right, 99), total: int(e.total, 99), stepsOk: int(e.stepsOk, 999), steps: int(e.steps, 999), ms: int(e.ms, 1e9) }));
    for (const [k, v] of Object.entries(r.mistakes && typeof r.mistakes === 'object' ? r.mistakes : {})) if (G.CATS.includes(k) && int(v)) out.mistakes[k] = int(v);
    return out;
  };
  const cleanPrefs = (pr) => {
    const p = pr && typeof pr === 'object' ? pr : {};
    return {
      mode: G.MODES.includes(p.mode) ? p.mode : 'guided', layout: p.layout === 'rows' ? 'rows' : 'cols', orderOpen: !!p.orderOpen, pin: p.pin !== false, pinOpen: !!p.pinOpen,
      goal: GOALS.includes(p.goal) ? p.goal : 0, listOpen: !!p.listOpen, listFilter: ['all', 'open', 'review'].includes(p.listFilter) ? p.listFilter : 'all',
    };
  };
  const cleanOrder = (o) => {
    const d = G.DEFAULT_ORDER;
    o = o && typeof o === 'object' ? o : {};
    const kinds = Array.isArray(o.kinds) ? o.kinds.filter((k) => G.KINDS.includes(k)) : [];
    return {
      level: LEVELS.includes(o.level) ? o.level : d.level,
      kinds: kinds.length ? kinds : d.kinds.slice(),
      count: COUNTS.includes(o.count) ? o.count : d.count,
      wishes: typeof o.wishes === 'string' ? o.wishes.slice(0, 1500) : '',
      custom: typeof o.custom === 'string' ? o.custom.slice(0, 6000) : null,
      mode: o.mode === 'exam' ? 'exam' : 'train',
    };
  };
  /** Ход решения из хранилища — недоверенные данные: только ожидаемые поля и типы. */
  const cleanSt = (st) => {
    const s = st && typeof st === 'object' ? st : {};
    const out = { in: {}, ok: {}, h: {}, w: Math.max(0, Math.min(999, Math.floor(Number(s.w) || 0))), counted: !!s.counted };
    // шаги сверх условия («Создать следующий шаг») и ошибки в них — отдельно от звёзд
    const more = Math.max(0, Math.min(10, Math.floor(Number(s.more) || 0)));
    if (more) out.more = more;
    const wx = Math.max(0, Math.min(999, Math.floor(Number(s.wx) || 0)));
    if (wx) out.wx = wx;
    for (const [k, v] of Object.entries(s.in || {})) if (/^[\w-]{1,24}$/.test(k) && typeof v === 'string') out.in[k] = v.slice(0, 200);
    for (const [k, v] of Object.entries(s.ok || {})) if (/^[\w-]{1,24}$/.test(k) && (v === 1 || v === 2)) out.ok[k] = v;
    for (const [k, v] of Object.entries(s.h || {})) if (/^[\w-]{1,24}$/.test(k)) out.h[k] = Math.max(0, Math.min(2, Math.floor(Number(v) || 0)));
    // подсмотренное: шаги, решённые заново после показанного ответа (seen), и поля с показанным ответом (fs)
    for (const nm of ['seen', 'fs']) {
      const m = {};
      for (const [k, v] of Object.entries(s[nm] || {})) if (/^[\w-]{1,24}$/.test(k) && v) m[k] = 1;
      if (Object.keys(m).length) out[nm] = m;
    }
    // ошибки задачи по группам («Частые ошибки», итог серии)
    const cats = {};
    for (const [k, v] of Object.entries(s.cats || {})) if (G.CATS.includes(k) && int(v, 999)) cats[k] = int(v, 999);
    if (Object.keys(cats).length) out.cats = cats;
    // контрольная: ответы ученика до проверки (поля после проверки — эталон) и отметки шагов
    if (s.exam && typeof s.exam === 'object') {
      const given = {};
      const marks = {};
      for (const [k, v] of Object.entries(s.exam.given || {})) if (/^[\w-]{1,24}$/.test(k) && typeof v === 'string') given[k] = v.slice(0, 200);
      for (const [k, v] of Object.entries(s.exam.marks || {})) if (/^[\w-]{1,24}$/.test(k)) marks[k] = v ? 1 : 0;
      out.exam = { given, marks, ok: !!s.exam.ok };
    }
    // черновики редактора формулы (MC.calc) у задачи
    if (Array.isArray(s.calc)) {
      const d = s.calc.filter((x) => typeof x === 'string').slice(0, 6).map((x) => x.slice(0, 400));
      if (d.length) out.calc = d;
    }
    return out;
  };
  const bank = () => G.bankProblems(lang);
  function load() {
    const raw = MC.storage.get(STORE_KEY, null) || {};
    const problems = [];
    const bankByKey = {};
    bank().forEach((p) => (bankByKey[p.key] = p));
    for (const it of Array.isArray(raw.problems) ? raw.problems.slice(-MAX_PROBLEMS) : []) {
      if (!it || typeof it !== 'object' || typeof it.id !== 'string') continue;
      let p = null;
      if (it.source === 'bank' && bankByKey[it.key]) p = Object.assign({}, bankByKey[it.key]);
      else if (it.raw) {
        const r = G.validate(it.raw, lang, { id: it.id, source: 'ai' });
        if (r.ok) p = r.problem;
      }
      if (!p) continue;
      p.id = it.id;
      p.st = cleanSt(it.st);
      p.batch = typeof it.batch === 'string' ? it.batch : '';
      p.at = Number(it.at) || 0;
      examFields(p, it);
      problems.push(p);
    }
    return {
      problems,
      cur: problems.some((p) => p.id === raw.cur) ? raw.cur : problems.length ? problems[problems.length - 1].id : null,
      order: cleanOrder(raw.order),
      prefs: cleanPrefs(raw.prefs),
      stats: cleanStats(raw.stats),
    };
  }
  /** Пометки контрольной у задачи: exam (задача контрольной), examStart, examDone — время начала и проверки. */
  function examFields(p, it) {
    if (it.exam === true) p.exam = true;
    else delete p.exam;
    for (const k of ['examStart', 'examDone']) {
      if (Number.isFinite(it[k]) && it[k] > 0) p[k] = it[k];
      else delete p[k];
    }
    if (it.shared) p.shared = true;
  }
  const store = load();
  let saveTimer = 0;
  function save(now) {
    clearTimeout(saveTimer);
    const run = () => MC.storage.set(STORE_KEY, {
      v: 1,
      problems: store.problems.map((p) => ({ id: p.id, key: p.key, source: p.source, raw: p.source === 'bank' ? null : G.rawOf(p), st: p.st, batch: p.batch, at: p.at, exam: p.exam || undefined, examStart: p.examStart || undefined, examDone: p.examDone || undefined, shared: p.shared || undefined })),
      cur: store.cur, order: store.order, prefs: store.prefs, stats: store.stats,
    });
    if (now) run();
    else saveTimer = setTimeout(run, 250);
  }
  root.addEventListener('pagehide', () => save(true));

  const ui = {};
  const state = { busy: false, abort: null, online: null, forbidden: false, undo: null, solveUndo: null };
  const cur = () => store.problems.find((p) => p.id === store.cur) || null;
  const curIndex = () => store.problems.findIndex((p) => p.id === store.cur);
  const mode = () => store.prefs.mode;
  const modeOf = (p) => (G.hasModes(p) ? mode() : 'guided');
  /** Задача идущей контрольной: ответы записываются без проверки. */
  const examOn = (p) => !!(p && p.exam && !p.examDone);
  /** Серия — задачи одного заказа. */
  const batchOf = (p) => store.problems.filter((q) => (p.batch ? q.batch === p.batch : !q.batch));
  /**
   * Пройденная задача — в счёт (один раз): решена или со звёздами — в «решено», в дни подряд и в цель на день;
   * все шаги показаны — в «разобрано».
   */
  function countDone(p) {
    const m = modeOf(p);
    const st = G.stOf(p);
    const pr = G.progress(p, m);
    if (!pr.done || st.counted) return false;
    st.counted = true;
    const stars = G.starsFor(p, m);
    if (pr.solved || stars > 0) {
      store.stats.solved += 1;
      store.stats.stars += stars;
      const d = G.dayKey();
      store.stats.days[d] = (store.stats.days[d] || 0) + 1;
    } else store.stats.shown += 1;
    return true;
  }

  function mathText(tag, attrs, text) {
    const el = H(tag, attrs, text);
    MC.math.render(el);
    return el;
  }
  const texNode = (tex, display) => {
    const el = H(display ? 'div' : 'span', { class: display ? 'tr-display' : null });
    MC.math.set(el, tex, display);
    return el;
  };
  const mdNode = (text, cls) => {
    const el = MC.md ? MC.md.toElement(text) : H('div', null, text);
    el.classList.add('gd-md');
    if (cls) el.classList.add(cls);
    MC.math.render(el);
    return el;
  };

  /* ================================ шапка и счёт ================================ */
  function heroBlock() {
    const r = MC.page.rootPath();
    const hero = doc.querySelector('.trainer-hero');
    const link = (id) => H('a', { href: MC.course.href(id, r) }, id);
    const kicker = H('span', { class: 'kicker rise' }, H('span', null, T.kicker), H('i', null, '·'), H('span', null, T.toLessons + ' ', ...LESSONS.flatMap((id, k) => (k ? [', ', link(id)] : [link(id)]))));
    hero.prepend(kicker);
    ui.stats = H('div', { class: 'tr-stats rise', 'aria-live': 'polite' });
    ui.goal = H('div', { class: 'tr-goal rise' });
    ui.exams = H('details', { class: 'tr-exams rise' });
    hero.append(ui.stats, ui.goal, ui.exams, backupRow());
    renderStats();
  }
  /** Счёт, цель на день и дни подряд, последние контрольные. */
  function renderStats() {
    const s = store.stats;
    ui.stats.replaceChildren(H('span', { class: 'tr-stat' }, T.statsLine(s.solved, s.stars, store.problems.length)));
    const g = store.prefs.goal || 0;
    const today = s.days[G.dayKey()] || 0;
    const streak = G.dayStreak(s.days);
    const sel = H('select', { class: 'tr-goal-sel', 'aria-label': T.goal }, GOALS.map((n) => H('option', { value: String(n), selected: n === g ? true : null }, n ? T.goalN(n) : T.goalOff)));
    sel.addEventListener('change', () => {
      store.prefs.goal = Number(sel.value);
      save();
      renderStats();
    });
    const bar = g ? H('span', { class: 'tr-goal-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(g), 'aria-valuenow': String(Math.min(today, g)), 'aria-label': T.today(today, g) },
      H('i', { style: 'width:' + Math.min(100, Math.round((100 * today) / g)) + '%' })) : null;
    ui.goal.dataset.done = String(!!g && today >= g);
    // replaceChildren превращает null в текст «null» — пустые места отбрасываем
    ui.goal.replaceChildren(...[H('span', { class: 'tr-goal-t' }, T.today(today, g)), bar,
      streak ? H('span', { class: 'tr-goal-days' }, T.days(streak)) : null,
      H('label', { class: 'tr-goal-l' }, H('span', null, T.goal + ':'), sel)].filter(Boolean));
    const ex = (s.exams || []).slice(-5).reverse();
    ui.exams.hidden = !ex.length;
    const locale = lang === 'uz' ? 'uz-Latn' : lang;
    ui.exams.replaceChildren(...(ex.length ? [H('summary', null, T.examsTitle), H('ul', null, ex.map((e) => H('li', null,
      H('span', { class: 'muted' }, new Date(e.at).toLocaleDateString(locale, { day: 'numeric', month: 'short' })),
      H('span', null, T.examsLine(e.right, e.total, e.stepsOk, e.steps, G.fmtDur(e.ms))))))] : []));
  }

  /* ================================ резервная копия ================================ */
  /** Строка «Прогресс хранится только в этом браузере · Сохранить в файл · Загрузить из файла». */
  function backupRow() {
    const status = H('span', { class: 'tr-backup-st', role: 'status' });
    const saveBtn = H('button', { type: 'button', class: 'tr-link', title: T.backupSaveTitle }, icon('download'), T.backupSave);
    const file = H('input', { type: 'file', accept: '.json,application/json', hidden: true });
    const loadBtn = H('button', { type: 'button', class: 'tr-link', title: T.backupLoadTitle }, icon('upload'), T.backupLoad);
    saveBtn.addEventListener('click', () => {
      status.textContent = '';
      save(true);
      const blob = new Blob([JSON.stringify(G.backupData(store, lang))], { type: 'application/json' });
      const a = H('a', { href: URL.createObjectURL(blob), download: (CONF.file || 'backprop-') + G.dayKey() + '.json' });
      doc.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    });
    loadBtn.addEventListener('click', () => file.click());
    file.addEventListener('change', async () => {
      const f = file.files && file.files[0];
      file.value = '';
      if (!f) return;
      const r = G.restoreData(f.size > 3e6 ? '' : await f.text(), lang);
      status.textContent = r ? '' : T.backupBad;
      if (r) restoreStore(r);
    });
    return H('div', { class: 'tr-backup rise' }, H('span', null, T.backupNote), saveBtn, loadBtn, file, status);
  }
  /** Подменить тренировку загруженной из файла (файл — недоверенные данные, всё чистится); прежняя — «Отменить». */
  function restoreStore(r) {
    const problems = r.problems.map((p) => Object.assign(p, { st: cleanSt(p.st) }));
    const next = {
      problems, cur: r.cur, order: cleanOrder(r.order), stats: cleanStats(r.stats), prefs: cleanPrefs(r.prefs),
    };
    const keys = ['problems', 'cur', 'order', 'stats', 'prefs'];
    const snap = Object.fromEntries(keys.map((k) => [k, store[k]]));
    const apply = (data) => {
      Object.assign(store, data);
      save(true);
      renderStats();
      ui.orderCard.remove();
      orderBlock();
      checkServer();
      renderStrip();
      renderSolve();
    };
    apply(next);
    offerUndo(T.restored(problems.length, r.skipped) + (r.lang && r.lang !== lang ? T.restoredLang : ''), () => apply(snap));
    ui.msg.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  /* ================================ заказ ================================ */
  function chip(label, pressed, onclick, attrs = {}) {
    const b = H('button', Object.assign({ type: 'button', class: 'tr-chip', 'aria-pressed': String(!!pressed) }, attrs), label);
    b.addEventListener('click', onclick);
    return b;
  }
  function orderBlock() {
    const host = doc.getElementById(PFX + '-order');
    const o = store.order;
    const row = (label, ...controls) => H('div', { class: 'tr-row' }, H('span', { class: 'tr-label' }, label), H('div', { class: 'tr-ctl' }, ...controls));
    const levels = H('div', { class: 'tr-levels', role: 'radiogroup', 'aria-label': T.lLevel });
    const levelBtns = L.levels.map((lv, i) => {
      const b = H('button', { type: 'button', class: 'tr-level', role: 'radio', 'aria-checked': String(o.level === i + 1) },
        H('span', { class: 'tr-level-top' }, H('b', null, lv.name), H('span', { class: 'lvl', 'aria-hidden': 'true' }, [1, 2, 3].map((k) => H('i', { class: k <= i + 1 ? 'on' : null })))),
        mathText('span', { class: 'tr-level-desc' }, lv.desc));
      b.addEventListener('click', () => {
        o.level = i + 1;
        levelBtns.forEach((x, k) => x.setAttribute('aria-checked', String(k === i)));
        onOrderChange();
      });
      b.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const k = (i + (e.key === 'ArrowRight' ? 1 : 2)) % 3;
        levelBtns[k].click();
        levelBtns[k].focus();
      });
      return b;
    });
    levels.append(...levelBtns);
    const kinds = H('div', { class: 'gd-kinds' }, G.KINDS.map((k) => {
      const b = H('button', { type: 'button', class: 'tr-level gd-kind', 'aria-pressed': String(o.kinds.includes(k)) },
        H('span', { class: 'tr-level-top' }, H('b', null, L.kinds[k])), mathText('span', { class: 'tr-level-desc' }, L.kindsDesc[k]));
      b.addEventListener('click', () => {
        const on = !o.kinds.includes(k);
        if (!on && o.kinds.length === 1) return;
        o.kinds = on ? o.kinds.concat(k) : o.kinds.filter((x) => x !== k);
        o.kinds = G.KINDS.filter((x) => o.kinds.includes(x));
        b.setAttribute('aria-pressed', String(on));
        onOrderChange();
      });
      return b;
    }));
    const counts = H('div', { class: 'tr-seg', role: 'radiogroup', 'aria-label': T.lCount }, COUNTS.map((n) => {
      const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(o.count === n) }, String(n));
      b.addEventListener('click', () => {
        o.count = n;
        counts.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
        onOrderChange();
      });
      return b;
    }));
    // режим: тренировка (проверка шага сразу) или контрольная (ответы записываются, проверка — в конце)
    const modeNote = H('small', { class: 'tr-note-small' }, T.modesHint[o.mode]);
    const modes = H('div', { class: 'tr-seg', role: 'radiogroup', 'aria-label': T.lMode }, ['train', 'exam'].map((k) => {
      const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(o.mode === k), 'data-mode': k }, T.modes[k]);
      b.addEventListener('click', () => {
        o.mode = k;
        modes.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
        modeNote.textContent = T.modesHint[k];
        onOrderChange();
      });
      return b;
    }));
    ui.weak = H('div', { class: 'tr-row tr-weak' });
    ui.wishes = H('textarea', { class: 'tr-text', rows: '2', placeholder: T.wishesPh, 'aria-label': T.lWishes, maxlength: '1500' });
    ui.wishes.value = o.wishes || '';
    ui.wishes.addEventListener('input', () => {
      o.wishes = ui.wishes.value;
      onOrderChange();
    });
    const wishChips = H('div', { class: 'tr-wish-chips' }, T.wishChips.map((w) => chip('+ ' + w, false, () => {
      const v = ui.wishes.value.trim();
      if (v.includes(w)) return;
      ui.wishes.value = v ? v.replace(/[.;,]?$/, '; ') + w : w;
      o.wishes = ui.wishes.value;
      onOrderChange();
    }, { class: 'tr-chip ghosty' })));
    ui.prompt = H('textarea', { class: 'tr-text mono', rows: '7', spellcheck: 'false', 'aria-label': T.lPrompt, maxlength: '6000' });
    ui.promptNote = H('p', { class: 'tr-note-small' }, T.promptHint);
    ui.rebuild = H('button', { type: 'button', class: 'tr-link' }, icon('reset'), T.promptRebuild);
    ui.rebuild.addEventListener('click', () => {
      o.custom = null;
      syncPrompt();
      save();
    });
    ui.prompt.addEventListener('input', () => {
      o.custom = ui.prompt.value;
      syncPrompt(true);
      renderOrderSummary();
      save();
    });
    const sys = H('details', { class: 'tr-sys' }, H('summary', null, T.lSystem), H('pre', { class: 'tr-sys-text' }, G.SYSTEM[lang] || G.SYSTEM.ru));
    const promptBox = H('details', { class: 'tr-prompt', open: o.custom ? true : null },
      H('summary', null, icon('settings'), T.lPrompt),
      H('div', { class: 'tr-prompt-body' }, ui.promptNote, ui.prompt, H('div', { class: 'tr-prompt-foot' }, ui.rebuild), sys));
    ui.orderBtn = MC.ui.button(T.order, { kind: 'primary', icon: 'plus' });
    ui.orderBtn.addEventListener('click', () => orderAI());
    ui.bankBtn = MC.ui.button(T.fromBank, {});
    ui.bankBtn.addEventListener('click', () => fromBank());
    ui.server = H('span', { class: 'tr-server', 'data-status': 'checking' }, H('i', { class: 'dot', 'aria-hidden': 'true' }), H('span', { class: 'txt' }, T.srvChecking));
    const settings = H('button', { type: 'button', class: 'tr-link' }, icon('settings'), T.aiSettings);
    settings.addEventListener('click', () => MC.assistant.openSettings());
    ui.model = H('span', { class: 'tr-model' });
    ui.orderMini = H('div', { class: 'tr-order-mini' });
    ui.miniOrder = MC.ui.button(T.orderMore, { kind: 'primary', icon: 'plus', small: true });
    ui.miniOrder.addEventListener('click', () => orderAI());
    ui.miniBank = MC.ui.button(T.orderBank, { small: true });
    ui.miniBank.addEventListener('click', () => fromBank());
    const edit = H('button', { type: 'button', class: 'tr-link' }, icon('settings'), T.orderEdit);
    edit.addEventListener('click', () => setOrderOpen(true, true));
    ui.orderSummary = H('span', { class: 'tr-order-sum' });
    ui.orderMini.append(ui.orderSummary, H('span', { class: 'tr-order-mini-btns' }, ui.miniOrder, ui.miniBank, edit));
    ui.fold = H('button', { type: 'button', class: 'tr-link tr-fold' }, icon('close'), T.orderFold);
    ui.fold.addEventListener('click', () => setOrderOpen(false));
    ui.orderCard = H('div', { class: 'tr-card gd-order' },
      ui.orderMini,
      row(T.lLevel, levels),
      G.KINDS.length > 1 ? row(T.lKinds, kinds) : null, // тренажёру одного формата выбирать не из чего
      row(T.lCount, counts),
      row(T.lMode, modes, modeNote),
      ui.weak,
      row(T.lWishes, ui.wishes, wishChips),
      promptBox,
      H('div', { class: 'tr-actions' }, ui.orderBtn, ui.bankBtn, ui.fold),
      H('div', { class: 'tr-meta' }, ui.server, ui.model, settings));
    host.append(ui.orderCard);
    if (CONF.orderExtra) {
      const ex = CONF.orderExtra({ lang, G, T, newId, mode: () => store.order.mode, add: (list) => addProblems(list.map((q) => Object.assign({}, q, { id: newId(), st: null })), { mode: store.order.mode }), message: showMessage });
      if (ex) host.append(ex);
    }
    renderWeak();
    MC.math.render(ui.orderCard);
    syncPrompt();
    setOrderOpen(store.prefs.orderOpen || !store.problems.length);
  }
  function setOrderOpen(open, focus) {
    store.prefs.orderOpen = !!open;
    ui.orderCard.classList.toggle('compact', !open);
    ui.fold.hidden = !store.problems.length;
    renderOrderSummary();
    save();
    if (open && focus) {
      const first = ui.orderCard.querySelector('.tr-level[aria-checked="true"]');
      if (first) first.focus();
    }
  }
  function renderOrderSummary() {
    const o = store.order;
    const parts = [L.levels[o.level - 1].name, o.kinds.map((k) => L.kinds[k].replace(/^\p{Lu}(?!\p{Lu})/u, (c) => c.toLowerCase())).join(', '), T.orderSum(o.count)];
    if (o.mode === 'exam') parts.push(T.examShort);
    if (o.custom != null) parts.push(T.customShort);
    ui.orderSummary.textContent = parts.join(' · ');
  }
  /** «Частые ошибки»: группы ошибок по счёту; щелчок добавляет пожелание к заказу — потренировать именно это. */
  function renderWeak() {
    if (!ui.weak) return;
    const C = G.CAT_TEXT[lang] || G.CAT_TEXT.ru;
    const top = Object.entries(store.stats.mistakes || {}).filter(([c, n]) => n > 0 && C[c]).sort((a, b) => b[1] - a[1]).slice(0, 5);
    ui.weak.hidden = !top.length;
    if (!top.length) return ui.weak.replaceChildren();
    ui.weak.replaceChildren(H('span', { class: 'tr-label' }, T.weakTitle), H('div', { class: 'tr-ctl' },
      H('div', { class: 'tr-chips' }, top.map(([c, n]) => chip(C[c][0] + ' · ' + n, false, () => addWish(C[c][1]), { class: 'tr-chip ghosty', title: T.weakHint })))));
  }
  function addWish(w) {
    const v = ui.wishes.value.trim();
    if (v.includes(w)) return;
    ui.wishes.value = v ? v.replace(/[.;,]?$/, '; ') + w : w;
    store.order.wishes = ui.wishes.value;
    onOrderChange();
  }
  function syncPrompt(fromUser) {
    const o = store.order;
    if (!fromUser) ui.prompt.value = o.custom != null ? o.custom : G.buildRequest(o, lang);
    const edited = o.custom != null;
    ui.promptNote.textContent = edited ? T.promptEdited : T.promptHint;
    ui.promptNote.classList.toggle('warn', edited);
    ui.rebuild.hidden = !edited;
  }
  function onOrderChange() {
    syncPrompt();
    renderOrderSummary();
    save();
  }
  async function checkServer() {
    ui.server.dataset.status = 'checking';
    ui.server.querySelector('.txt').textContent = T.srvChecking;
    const s = MC.assistant.settings ? MC.assistant.settings() : {};
    ui.model.textContent = T.modelLine(s.model || 'sonnet');
    let r = { online: false };
    try {
      r = await MC.assistant.ping();
    } catch (e) {
      /* нет связи */
    }
    state.online = r.online;
    state.forbidden = r.forbidden;
    ui.server.dataset.status = r.online ? 'online' : 'offline';
    ui.server.querySelector('.txt').textContent = r.online ? T.srvOnline : T.srvOffline;
    return r;
  }
  function setBusy(on) {
    state.busy = on;
    [ui.orderBtn, ui.bankBtn, ui.miniOrder, ui.miniBank].forEach((b) => (b.disabled = on));
    doc.querySelectorAll('.gd-sum-btns button').forEach((b) => (b.disabled = on));
  }
  function busyCard() {
    const label = H('span', { class: 'tr-busy-label' }, T.busyGen);
    const time = H('span', { class: 'tr-busy-time' }, '0 ' + (lang === 'ru' ? 'с' : 's'));
    const cancel = MC.ui.button(T.cancel, { small: true, icon: 'stop' });
    cancel.addEventListener('click', () => state.abort && state.abort.abort());
    const card = H('div', { class: 'tr-busy', role: 'status' }, H('span', { class: 'dots', 'aria-hidden': 'true' }, H('i'), H('i'), H('i')), label, time, cancel);
    const t0 = Date.now();
    const tick = setInterval(() => (time.textContent = Math.round((Date.now() - t0) / 1000) + (lang === 'ru' ? ' с' : ' s')), 1000);
    return { card, step: (t) => (label.textContent = t), stop: () => clearInterval(tick) };
  }
  function showMessage(kind, ...children) {
    ui.msg.replaceChildren(H('div', { class: 'tr-msg ' + kind, role: kind === 'bad' ? 'alert' : 'status' }, ...children));
    ui.msg.hidden = false;
  }
  const newId = () => 'g' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);

  async function orderAI(override) {
    if (state.busy) return;
    const o = Object.assign({}, store.order, override || {});
    const request = override ? G.buildRequest(o, lang, { similar: o.similar }) : ui.prompt.value.trim() || G.buildRequest(o, lang);
    ui.msg.hidden = true;
    const r = await checkServer();
    if (!r.online) return offlineCard(o);
    setBusy(true);
    const busy = busyCard();
    ui.msg.replaceChildren(busy.card);
    ui.msg.hidden = false;
    ui.msg.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    state.abort = new AbortController();
    const opts = { jsonSchema: G.SCHEMA, signal: state.abort.signal };
    try {
      const text = await MC.assistant.complete(G.messagesFor(request, lang), opts);
      busy.step(T.busyCheck);
      const parsed = G.parseJson(text);
      if (!parsed || !Array.isArray(parsed.problems) || !parsed.problems.length) throw new Error('no problems');
      const results = parsed.problems.slice(0, 8).map((p) => G.validate(p, lang, { id: newId() }));
      const bad = results.map((x, i) => ({ x, i })).filter((y) => !y.x.ok);
      if (bad.length) {
        busy.step(T.busyFix(bad.length));
        const list = bad.map((y) => T.problem(y.i + 1) + ': ' + y.x.errors.join('; ')).join('\n');
        try {
          const fixedText = await MC.assistant.complete(G.messagesFor(request, lang, { previous: typeof text === 'string' ? text : JSON.stringify(text), list }), opts);
          const fp = G.parseJson(fixedText);
          const fixed = fp && Array.isArray(fp.problems) ? fp.problems : [];
          bad.forEach((y) => {
            const r2 = fixed[y.i] ? G.validate(fixed[y.i], lang, { id: newId() }) : null;
            if (r2 && r2.ok) results[y.i] = r2;
          });
        } catch (e) {
          if (e.name === 'AbortError') throw e;
        }
      }
      const good = results.filter((x) => x.ok).map((x) => x.problem);
      const dropped = results.length - good.length;
      busy.stop();
      if (!good.length) return showMessage('bad', icon('alert'), H('span', null, T.noneValid));
      addProblems(good, { mode: o.mode });
      showMessage('ok', icon('check'), H('span', null, T.done(good.length) + (dropped ? T.dropped(dropped) : '')));
    } catch (e) {
      busy.stop();
      if (e.name === 'AbortError') showMessage('muted', H('span', null, T.cancelled));
      else if (e.kind === 'offline') offlineCard(o);
      else if (e instanceof SyntaxError || e.message === 'no problems') showMessage('bad', icon('alert'), H('span', null, T.badJson));
      else showMessage('bad', icon('alert'), H('span', null, T.genFail(e.message || '')));
    } finally {
      state.abort = null;
      setBusy(false);
      syncPrompt();
    }
  }
  function offlineCard(o) {
    const how = MC.ui.button(T.offHow, { small: true, icon: 'settings' });
    how.addEventListener('click', () => MC.assistant.open(null));
    const b = MC.ui.button(T.offBank, { small: true, kind: 'primary' });
    b.addEventListener('click', () => fromBank(o));
    showMessage('off', H('div', { class: 'tr-off' }, H('strong', null, T.offTitle), H('p', null, state.forbidden ? T.forbidden : T.offText), H('div', { class: 'tr-actions' }, b, how)));
  }
  /** Из встроенного набора: сначала нужный уровень и форматы, затем — остальные форматы того же уровня. */
  function fromBank(override) {
    const o = Object.assign({}, store.order, override || {});
    const have = new Set(store.problems.map((p) => p.key).filter(Boolean));
    const all = bank().filter((p) => !have.has(p.key));
    const lv = all.filter((p) => p.level === o.level);
    let pool = lv.filter((p) => o.kinds.includes(p.kind));
    const shuffle = (a) => {
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    pool = shuffle(pool);
    if (pool.length < o.count) pool = pool.concat(shuffle(all.filter((p) => o.kinds.includes(p.kind) && !pool.includes(p))));
    if (pool.length < o.count && !override) pool = pool.concat(shuffle(lv.filter((p) => !pool.includes(p))));
    if (!pool.length) return showMessage('muted', H('span', null, T.bankEmpty));
    const picked = pool.slice(0, o.count).map((p) => Object.assign({}, p, { id: newId(), st: null }));
    addProblems(picked, { mode: o.mode });
    showMessage('ok', icon('check'), H('span', null, T.bankAdded(picked.length)));
  }
  function addProblems(list, opts = {}) {
    const batch = Date.now().toString(36);
    const now = Date.now();
    const exam = opts.mode === 'exam';
    list.forEach((p) => {
      p.batch = batch;
      p.at = now;
      delete p.examDone;
      if (exam) {
        p.exam = true;
        p.examStart = now;
      } else {
        delete p.exam;
        delete p.examStart;
      }
      G.stOf(p);
    });
    store.problems = store.problems.concat(list);
    while (store.problems.length > MAX_PROBLEMS) {
      const old = store.problems.shift();
      if (MC.assistant.forgetTopic) MC.assistant.forgetTopic(old.id);
    }
    store.cur = list[0].id;
    setOrderOpen(false);
    save();
    renderStats();
    renderStrip();
    renderSolve();
    if (ui.card) ui.card.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  /* ================================ лента задач ================================ */
  function solveBlock() {
    const host = doc.getElementById(PFX + '-solve');
    ui.msg = H('div', { class: 'tr-msgbox', hidden: true });
    ui.strip = H('nav', { class: 'tr-strip', 'aria-label': T.problem('') });
    ui.list = H('div', { class: 'tr-list', hidden: true });
    ui.cardBox = H('div', { class: 'gd-cardbox' });
    host.append(ui.msg, ui.strip, ui.list, ui.cardBox);
    renderStrip();
    renderSolve();
  }
  /** Статус задачи для ленты и списка; в идущей контрольной — «записано», когда заполнены все шаги. */
  function pillStatus(p) {
    if (examOn(p)) {
      const steps = G.plan(p, modeOf(p), lang).filter((s) => !s.extra);
      const k = steps.filter((s) => G.examFilled(p, s)).length;
      return k === steps.length ? 'answered' : k ? 'tried' : 'new';
    }
    return G.statusOf(p, modeOf(p));
  }
  const statusText = (st) => T.status[st] || T.examRec;
  function renderStrip() {
    const list = store.problems;
    ui.strip.hidden = !list.length;
    if (!list.length) {
      ui.list.hidden = true;
      return ui.strip.replaceChildren();
    }
    const pills = list.map((p, i) => {
      const st = pillStatus(p);
      const b = H('button', {
        type: 'button', class: 'tr-pill' + (i > 0 && p.batch !== list[i - 1].batch ? ' gap' : ''), 'data-status': st, 'aria-current': p.id === store.cur ? 'true' : null,
        title: T.problem(i + 1) + ' · ' + L.kinds[p.kind] + ' · ' + statusText(st) + (p.exam ? ' · ' + T.examTag : ''),
      }, String(i + 1));
      b.addEventListener('click', () => select(p.id));
      return b;
    });
    const link = (ic, label, title, fn, cls) => {
      const b = H('button', { type: 'button', class: 'tr-link' + (cls ? ' ' + cls : ''), title }, icon(ic), label);
      b.addEventListener('click', fn);
      return b;
    };
    const listBtn = link('level', store.prefs.listOpen ? T.listHide : T.list(list.length), T.listTitle, () => {
      store.prefs.listOpen = !store.prefs.listOpen;
      save();
      renderStrip();
    }, 'tr-list-btn');
    listBtn.setAttribute('aria-expanded', String(!!store.prefs.listOpen));
    // повторение: пройденные не на три звезды — заново, начиная с первой
    const due = list.filter((p) => !examOn(p) && G.needsReview(p, modeOf(p)));
    const review = due.length ? link('reset', T.review(due.length), T.reviewTitle, () => reviewHard(due), 'tr-review') : null;
    const clear = link('close', T.clear, T.clear, () => clearList(), 'tr-clear');
    ui.strip.replaceChildren(H('div', { class: 'tr-pills' }, pills), H('div', { class: 'tr-strip-r' }, [listBtn,
      link('copy', T.share, T.shareTitle, () => shareSet(), 'tr-share'),
      link('book', T.print, T.printTitle, () => printSet(), 'tr-print-btn'),
      review, clear].filter(Boolean)));
    const on = ui.strip.querySelector('[aria-current="true"]');
    // текущая задача видна в ленте: прокручиваем только саму ленту по горизонтали — страница остаётся на месте
    // (scrollIntoView прокрутил бы и страницу к ленте, уводя от шага, который ученик только что проверил)
    const box = on && on.closest('.tr-pills');
    if (box && box.scrollWidth > box.clientWidth) {
      const l = on.getBoundingClientRect().left - box.getBoundingClientRect().left + box.scrollLeft;
      if (l < box.scrollLeft) box.scrollLeft = l;
      else if (l + on.offsetWidth > box.scrollLeft + box.clientWidth) box.scrollLeft = l + on.offsetWidth - box.clientWidth;
    }
    renderList();
  }
  /** Список всех задач: формат, уровень, статус, звёзды; фильтр — все, нерешённые, трудные. */
  function renderList() {
    const open = !!store.prefs.listOpen && store.problems.length > 0;
    ui.list.hidden = !open;
    if (!open) return ui.list.replaceChildren();
    const f = store.prefs.listFilter || 'all';
    const seg = H('div', { class: 'tr-seg', role: 'radiogroup', 'aria-label': T.listLabel }, [['all', T.fAll], ['open', T.fOpen], ['review', T.fReview]].map(([k, label]) => {
      const n = G.filterList(store.problems, k, modeOf).length;
      const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(f === k) }, label + ' · ' + n);
      b.addEventListener('click', () => {
        store.prefs.listFilter = k;
        save();
        renderList();
      });
      return b;
    }));
    const shown = G.filterList(store.problems, f, modeOf);
    const rows = shown.map((p) => {
      const k = store.problems.indexOf(p);
      const prev = store.problems[k - 1];
      const st = pillStatus(p);
      const n = st === 'solved' ? G.starsFor(p, modeOf(p)) : 0;
      const r = H('button', { type: 'button', class: 'tr-li' + (k > 0 && prev && prev.batch !== p.batch ? ' gap' : ''), 'aria-current': p.id === store.cur ? 'true' : null, 'data-status': st },
        H('span', { class: 'tr-lnum' }, String(k + 1)),
        mathText('span', { class: 'tr-lf' }, p.title),
        H('span', { class: 'tr-lmeta' }, H('span', { class: 'tr-tag' }, L.kinds[p.kind]), H('span', { class: 'tr-tag lv' + p.level }, T.level(p.level)), p.exam ? H('span', { class: 'tr-tag exam' }, T.examTag) : null),
        H('span', { class: 'tr-status', 'data-status': st }, st === 'solved' && n ? '★'.repeat(n) : statusText(st)));
      r.addEventListener('click', () => {
        store.prefs.listOpen = false;
        save();
        select(p.id, true);
      });
      return r;
    });
    ui.list.replaceChildren(seg, rows.length ? H('div', { class: 'tr-lrows' }, rows) : H('p', { class: 'tr-note-small' }, T.listEmpty));
  }
  /** «Повторить трудные»: задачи с подсказками, ошибками и показанными ответами — заново; «Отменить» вернёт всё. */
  function reviewHard(due) {
    const snap = { cur: store.cur, st: due.map((p) => JSON.parse(JSON.stringify(p.st))) };
    due.forEach((p) => resetSt(p));
    store.cur = due[0].id;
    save();
    renderStrip();
    renderSolve();
    offerUndo(T.reviewed(due.length), () => {
      due.forEach((p, i) => (p.st = snap.st[i]));
      store.cur = snap.cur;
      save();
      renderStrip();
      renderSolve();
    });
  }
  /** Ход решения заново; задача уже в счёте (counted), добавленные шаги остаются, отметки контрольной уходят. */
  function resetSt(p) {
    const before = p.st || {};
    p.st = { in: {}, ok: {}, h: {}, w: 0, counted: !!before.counted };
    if (before.more) p.st.more = before.more;
    if (before.calc) p.st.calc = before.calc;
  }
  /** «Очистить список» — без вопроса: 15 секунд можно отменить, диалоги с наставником удаляются потом. */
  function clearList() {
    const snap = { problems: store.problems, cur: store.cur };
    store.problems = [];
    store.cur = null;
    save();
    renderStats();
    renderStrip();
    renderSolve();
    offerUndo(T.cleared(snap.problems.length), () => {
      store.problems = snap.problems.concat(store.problems);
      store.cur = snap.cur;
      save();
      renderStats();
      renderStrip();
      renderSolve();
    }, () => snap.problems.forEach((p) => MC.assistant.forgetTopic && MC.assistant.forgetTopic(p.id)));
  }
  function select(id, force) {
    if (store.cur === id && !force) return;
    store.cur = id;
    MC.assistant.setTopic(id);
    save();
    renderStrip();
    renderSolve();
    if (ui.card) ui.card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /* ================================ карточка задачи ================================ */
  let views = null;
  let extra = null;
  /** Решён или показан шаг: рисунок и блок тренажёра (cardExtra) показывают его числа. */
  function vizUpdate(key) {
    if (views) views.update(key);
    if (extra && extra.update) extra.update(key);
  }
  /** Блок тренажёра раскрыл ответы шагов (например, лист расшифровки): такие шаги — подсмотренные (минус звезда). */
  function revealSteps(p, keys) {
    const st = G.stOf(p);
    st.seen = st.seen || {};
    let n = 0;
    for (const k of keys) if (!st.ok[k] && !st.seen[k]) { st.seen[k] = 1; n++; }
    if (!n) return;
    save();
    renderStrip();
    renderSteps();
  }
  function renderSolve() {
    if (views) views.destroy();
    views = null;
    if (extra && extra.destroy) extra.destroy();
    extra = null;
    const p = cur();
    if (!p) {
      ui.card = null;
      ui.cardBox.replaceChildren(H('p', { class: 'tr-empty' }, T.empty));
      return;
    }
    G.stOf(p);
    const i = curIndex();
    const m = modeOf(p);
    const s = G.statement(p, lang);
    const exam = examOn(p);
    const status = pillStatus(p);
    ui.status = H('span', { class: 'tr-status', 'data-status': status }, statusText(status));
    ui.stars = H('span', { class: 'tr-stars' });
    if (ui.timer) clearInterval(ui.timer);
    const head = H('header', { class: 'tr-phead' }, [
      H('span', { class: 'tr-pnum' }, T.problem(i + 1)),
      H('span', { class: 'tr-tag' }, L.kinds[p.kind]),
      H('span', { class: 'tr-tag lv' + p.level }, T.level(p.level)),
      p.exam ? H('span', { class: 'tr-tag exam' }, T.examTag) : null,
      exam ? examTimer(p) : null,
      ui.stars, ui.status].filter(Boolean));
    const title = mathText('h3', { class: 'gd-title' }, p.title);
    const story = p.story ? mathText('p', { class: 'gd-story' }, p.story) : null;
    const taskEl = mathText('p', { class: 'gd-task' }, s.task);
    const pin = pinParts(p, i, s);
    const stmt = H('div', { class: 'tr-statement gd-statement' },
      texNode(s.formula, true),
      taskEl,
      s.extra.length ? H('ul', { class: 'gd-extra' }, s.extra.map((x) => mathText('li', null, x))) : null,
      H('div', { class: 'tr-st-tools' }, MC.calc ? exCalcBtn(p, i, s) : null, pin.button()));
    let modeBar = null;
    if (G.hasModes(p) && !exam) {
      const seg = H('div', { class: 'tr-seg', role: 'radiogroup', 'aria-label': T.modeLabel }, G.MODES.map((k) => {
        const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(m === k), title: L.modesHint[k].replace(/\\varphi/g, 'φ').replace(/\$/g, '') }, L.modes[k]);
        b.addEventListener('click', () => {
          if (store.prefs.mode === k) return;
          store.prefs.mode = k;
          save();
          renderStrip();
          renderSolve();
        });
        return b;
      }));
      modeBar = H('div', { class: 'gd-modebar' }, H('span', { class: 'tr-label' }, T.modeLabel), seg, mathText('small', { class: 'tr-note-small' }, L.modesHint[m]));
    }
    // вид полей шага: колоночный (рядом) или строчный (каждое поле своей строкой)
    const lay = store.prefs.layout || 'cols';
    const laySeg = H('div', { class: 'tr-seg gd-lay', role: 'radiogroup', 'aria-label': T.layLabel }, ['cols', 'rows'].map((k) => {
      const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(lay === k), 'data-lay': k, title: T.layHint[k] }, T.lay[k]);
      b.addEventListener('click', () => {
        if (store.prefs.layout === k) return;
        store.prefs.layout = k;
        save();
        laySeg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
        layNote.textContent = T.layHint[k];
        ui.steps.classList.toggle('rows', k === 'rows');
      });
      return b;
    }));
    const layNote = H('small', { class: 'tr-note-small' }, T.layHint[lay]);
    const layBar = H('div', { class: 'gd-modebar gd-laybar' }, H('span', { class: 'tr-label' }, T.layLabel), laySeg, layNote);
    const viz = H('div', { class: 'gd-viz' });
    ui.steps = H('ol', { class: 'gd-steps' + (lay === 'rows' ? ' rows' : '') });
    ui.summary = H('div', { class: 'gd-summary' });
    ui.more = H('div', { class: 'gd-more', hidden: true });
    ui.viz = viz;
    // контрольная: без памятки, рисунка и наставника; под шагами — сколько записано и «Завершить контрольную»
    ui.examBar = exam ? H('div', { class: 'bp-exam-bar' }) : null;
    // «Решить все шаги»: ответы во все нерешённые шаги разом (не в контрольной)
    ui.solveBar = exam ? null : H('div', { class: 'gd-solve-bar', hidden: true });
    const work = H('div', { class: 'gd-work' }, exam ? H('p', { class: 'tr-note-small tr-exam-help' }, T.examHelp) : howtoBox(p), ui.solveBar, ui.steps, ui.more, ui.examBar, ui.summary);
    const body = H('div', { class: 'gd-body' + (exam ? ' exam' : '') }, exam ? null : viz, work);
    const askAll = exam ? null : MC.ui.button(T.ask, { small: true, icon: 'chat' });
    if (askAll) askAll.addEventListener('click', () => askTutor(T.askWhole));
    const keysB = H('button', { type: 'button', class: 'tr-link gd-keys-btn', title: T.keysTitle }, icon('keyboard'), T.keys);
    keysB.addEventListener('click', () => showKeys());
    const prev = MC.ui.button(T.prev, { small: true, icon: 'back' });
    prev.disabled = i <= 0;
    prev.addEventListener('click', () => store.problems[i - 1] && select(store.problems[i - 1].id));
    const next = MC.ui.button(T.nextP, { small: true, icon: 'arrow' });
    next.disabled = i >= store.problems.length - 1;
    next.addEventListener('click', () => store.problems[i + 1] && select(store.problems[i + 1].id));
    const rm = H('button', { type: 'button', class: 'tr-link' }, icon('close'), T.remove);
    rm.addEventListener('click', () => removeProblem(p));
    const foot = H('footer', { class: 'gd-foot' }, [prev, next, askAll, H('span', { class: 'gd-keys' }, T.keysHint), keysB, rm].filter(Boolean));
    if (CONF.cardExtra) {
      try {
        extra = CONF.cardExtra(p, { lang, mode: m, exam, G, reveal: (keys) => revealSteps(p, keys), ask: (text) => askTutor(text) });
      } catch (e) {
        extra = null;
        if (root.console) root.console.error(e);
      }
    }
    ui.card = H('article', { class: 'tr-problem gd-problem', 'data-kind': p.kind }, H('div', { class: 'tr-mini-wrap' }, pin.mini), head, title, story, stmt, modeBar, layBar, body, extra && extra.el ? extra.el : null, foot);
    ui.cardBox.replaceChildren(ui.card);
    pin.wire(ui.card, stmt, taskEl);
    MC.assistant.setTopic(p.id);
    if (VIEWS() && !exam) {
      try {
        views = VIEWS().mount(viz, p, { lang, mode: m, reveal: (keys) => revealSteps(p, keys), ask: (text) => askTutor(text) });
      } catch (e) {
        views = null;
        if (root.console) root.console.error(e);
      }
    }
    renderSteps();
  }

  /* ---- условие под рукой: пока прокручивается задача, условие закреплено под шапкой сайта ----
     Строка: номер, формула, задание (щелчок или Alt+U — условие целиком), «Разобрать», «Вернуться к условию», булавка.
     Видна, когда задание ушло под шапку, а карточка ещё на экране. Разметка и стили — как в тренажёре цепного правила. */
  function pinParts(p, i, s) {
    const pinId = 'gd-pin-full-' + String(p.id).replace(/[^a-zA-Z0-9_-]/g, '');
    const main = H('button', { type: 'button', class: 'tr-mini-main', 'aria-controls': pinId },
      H('span', { class: 'tr-mini-n' }, String(i + 1)),
      H('span', { class: 'tr-mini-lbl' }, T.pinLabel),
      H('span', { class: 'tr-mini-f' }, texNode(s.formula)),
      mathText('span', { class: 'tr-mini-task' }, s.task),
      H('span', { class: 'tr-mini-chev', 'aria-hidden': 'true' }, icon('down')));
    const full = H('div', { class: 'tr-mini-full', id: pinId, role: 'group', 'aria-label': T.pinBar(i + 1) },
      H('div', { class: 'tr-mini-ff' }, texNode(s.formula, true)),
      mathText('p', { class: 'tr-mini-ft' }, s.task),
      s.extra.length ? H('ul', { class: 'gd-extra tr-mini-fn' }, s.extra.map((x) => mathText('li', null, x))) : null);
    const go = H('button', { type: 'button', class: 'tr-ex-calc small', title: T.pinGo, 'aria-label': T.pinGo }, icon('up'));
    const btns = [];
    const pinBtn = (cls) => {
      const b = H('button', { type: 'button', class: 'tr-ex-calc tr-pin-btn' + (cls ? ' ' + cls : '') }, icon('pin'));
      b.addEventListener('click', () => {
        store.prefs.pin = store.prefs.pin === false;
        save();
        marks();
        sync();
        MC.ui.toast(store.prefs.pin ? T.pinOnToast : T.pinOffToast);
      });
      btns.push(b);
      return b;
    };
    const mini = H('div', { class: 'tr-mini gd-mini', role: 'region', 'aria-label': T.pinBar(i + 1), inert: '', 'aria-hidden': 'true' },
      H('div', { class: 'tr-mini-row' }, main, H('span', { class: 'tr-mini-tools' }, MC.calc ? exCalcBtn(p, i, s, 'small') : null, go, pinBtn('small'))),
      full);
    function marks() {
      const on = store.prefs.pin !== false;
      btns.forEach((b) => {
        b.setAttribute('aria-pressed', String(on));
        b.title = on ? T.pinOff : T.pinOn;
        b.setAttribute('aria-label', b.title);
      });
    }
    function expand(on, keep = true) {
      const open = !!on;
      mini.classList.toggle('open', open);
      main.setAttribute('aria-expanded', String(open));
      main.title = open ? T.pinHide : T.pinShow;
      full.hidden = !open;
      if (keep && store.prefs.pinOpen !== open) {
        store.prefs.pinOpen = open;
        save();
      }
      sync();
    }
    let shown = false;
    let art = null;
    let stmtEl = null;
    let taskEl = null;
    function sync() {
      if (!art) return;
      if (!art.isConnected) return ui.pinOff && ui.pinOff();
      const header = doc.querySelector('.site-header');
      const hh = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
      const show = store.prefs.pin !== false && taskEl.getBoundingClientRect().bottom < hh + 2 && art.getBoundingClientRect().bottom > hh + mini.offsetHeight + 48;
      if (show !== shown) {
        shown = show;
        mini.classList.toggle('show', show);
        mini.toggleAttribute('inert', !show);
        mini.setAttribute('aria-hidden', String(!show));
        if (!show && mini.contains(doc.activeElement)) {
          const b = stmtEl.querySelector('.tr-pin-btn');
          if (b) b.focus({ preventScroll: true });
        }
      }
      // Tab и переход к полю не прячут его под строкой; закреплённый рисунок встаёт ниже строки
      const html = doc.documentElement;
      html.classList.toggle('tr-pinned', show);
      if (show) html.style.setProperty('--tr-pin-h', Math.round(mini.offsetHeight) + 'px');
    }
    main.addEventListener('click', () => expand(!mini.classList.contains('open')));
    go.addEventListener('click', () => {
      expand(false, false);
      const reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
      stmtEl.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    });
    mini.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mini.classList.contains('open')) {
        e.stopPropagation();
        expand(false);
        main.focus({ preventScroll: true });
      }
    });
    return {
      mini,
      button: () => pinBtn(),
      wire(card, st, task) {
        if (ui.pinOff) ui.pinOff();
        art = card;
        stmtEl = st;
        taskEl = task;
        let raf = 0;
        const tick = () => {
          if (!raf) raf = root.requestAnimationFrame(() => {
            raf = 0;
            sync();
          });
        };
        // фокус в поле сворачивает развёрнутое условие (на телефоне оно закрыло бы поле)
        const onFocus = (e) => {
          if (shown && mini.classList.contains('open') && !mini.contains(e.target) && e.target.matches && e.target.matches('input, textarea')) expand(false, false);
        };
        root.addEventListener('scroll', tick, { passive: true });
        root.addEventListener('resize', tick);
        card.addEventListener('focusin', onFocus);
        ui.pinOff = () => {
          root.removeEventListener('scroll', tick);
          root.removeEventListener('resize', tick);
          card.removeEventListener('focusin', onFocus);
          if (raf) root.cancelAnimationFrame(raf);
          doc.documentElement.classList.remove('tr-pinned');
          ui.pinOff = null;
          ui.pinToggle = null;
        };
        ui.pinToggle = () => {
          if (!shown) return false;
          expand(!mini.classList.contains('open'));
          main.focus({ preventScroll: true });
          return true;
        };
        expand(!!store.prefs.pinOpen, false);
        marks();
        root.requestAnimationFrame(sync);
      },
    };
  }

  /* ---- редактор формулы (MC.calc) ---- */
  /** Пример для верхнего блока редактора: функция задачи, её части и запись. */
  function calcExample(p, i, s) {
    const c = G.calcInfo(p);
    return c ? { label: T.problem(i + 1), title: p.title, task: s.task, lhs: c.lhs, expr: c.expr, vars: c.vars } : null;
  }
  const calcDrafts = (p) => ({
    drafts: p.st.calc,
    onDrafts: (d) => {
      if (d.length) p.st.calc = d;
      else delete p.st.calc;
      save();
    },
  });
  /** Значок «Разобрать» под условием: редактор без поля — черновики задачи, первый — запись функции. */
  function exCalcBtn(p, i, s, cls) {
    const c = G.calcInfo(p);
    if (!c) return null;
    const b = H('button', { type: 'button', class: 'tr-ex-calc' + (cls ? ' ' + cls : ''), title: T.exCalc, 'aria-label': T.exCalc }, icon('calc'));
    b.addEventListener('click', () => MC.calc.open(Object.assign({
      standalone: true, firstDraft: c.expr, vars: c.vars, lang, decimal: DEC,
      label: T.problem(i + 1), example: calcExample(p, i, s),
      fmt: (v) => G.num(v, lang, 6),
      onCancel: () => b.isConnected && b.focus({ preventScroll: true }),
    }, calcDrafts(p))));
    return b;
  }

  /** Памятка «Как решать» формата задачи со ссылкой на раздел урока; открыта, пока задача не начата. */
  function howtoBox(p) {
    const h = G.howto(p, lang);
    const st = G.stOf(p);
    const started = Object.keys(st.ok || {}).length > 0;
    const href = MC.course.href(h.lesson, MC.page.rootPath()) + '#' + h.anchor;
    const box = H('details', { class: 'gd-howto', open: started ? null : true },
      H('summary', null, h.title),
      H('ol', { class: 'gd-howto-l' }, h.items.map((x) => mathText('li', null, x))),
      H('a', { class: 'gd-howto-a', href }, h.link));
    return box;
  }

  /** Шаги задачи: решённые и показанные — с разбором, текущий — с полями, следующие — только заголовком. */
  function renderSteps(focusKey) {
    const p = cur();
    if (!p) return;
    const m = modeOf(p);
    const st = G.stOf(p);
    const exam = examOn(p);
    // в контрольной все шаги условия открыты сразу; шагов сверх условия нет
    const steps = G.plan(p, m, lang).filter((s) => !exam || !s.extra);
    const pr = G.progress(p, m);
    const cache = ui.steps._done || new Map();
    const kept = new Map();
    const items = steps.map((step, k) => {
      const okv = st.ok[step.key];
      const status = exam ? 'exam' : okv === 1 ? 'solved' : okv === 2 ? 'shown' : step.key === pr.next ? 'active' : 'locked';
      if (status !== 'solved' && status !== 'shown' && status !== 'locked') return stepItem(p, step, k, status, m);
      // пройденный или закрытый шаг не меняется, пока те же ответы и отметки: берём готовый — иначе проверка у длинной
      // задачи заново рисует сотни формул
      const sig = JSON.stringify([p.id, m, k, status, step.title, step.fields.map((f) => st.in[f.key]), !!(st.seen && st.seen[step.key]), !!st.exam, G.moreOf(p)]);
      const was = cache.get(step.key);
      const el = was && was.sig === sig ? was.el : stepItem(p, step, k, status, m);
      kept.set(step.key, { sig, el });
      return el;
    });
    ui.steps._done = kept;
    // меняем только изменившиеся шаги: тронуть все — значит заново разложить всю страницу
    const old = Array.from(ui.steps.children);
    if (old.length !== items.length) ui.steps.replaceChildren(...items);
    else items.forEach((el, k) => el !== old[k] && old[k].replaceWith(el));
    syncHead();
    if (exam) {
      ui.more.hidden = true;
      ui.summary.hidden = true;
      ui.summary.replaceChildren();
      renderExamBar(p);
    } else {
      renderSolveBar(p);
      renderMore();
      renderSummary();
    }
    const target = focusKey ? ui.steps.querySelector('[data-step="' + focusKey + '"]') : null;
    if (target) {
      const inp = target.querySelector('input, .gd-choice');
      if (inp) inp.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }
  function syncHead() {
    const p = cur();
    const m = modeOf(p);
    const status = pillStatus(p);
    ui.status.dataset.status = status;
    ui.status.textContent = statusText(status);
    const n = G.starsFor(p, m);
    const pr = G.progress(p, m);
    ui.stars.replaceChildren(...(pr.done ? [1, 2, 3].map((k) => H('i', { class: k <= n ? 'on' : null }, '★')) : []));
    ui.stars.setAttribute('aria-label', pr.done ? T.starsAria(n) : '');
  }

  function stepItem(p, step, k, status, m) {
    const st = p.st;
    const li = H('li', { class: 'gd-step' + (step.extra ? ' extra' : ''), 'data-step': step.key, 'data-status': status });
    const exam = status === 'exam';
    const stEl = H('span', { class: 'gd-step-st' }, exam ? (G.examFilled(p, step) ? T.examRec : T.examEmpty) : T.stepSt[status]);
    if (exam) stEl.dataset.rec = String(G.examFilled(p, step));
    const head = H('div', { class: 'gd-step-h' }, H('span', { class: 'gd-step-n' }, String(k + 1)), mathText('span', { class: 'gd-step-t' }, step.title), step.extra ? H('span', { class: 'gd-step-tag' }, T.moreTag) : null, stEl);
    li.append(head);
    if (status === 'locked') return li;
    const intro = G.stepIntro(p, step, lang);
    if (intro && (status === 'active' || exam)) li.append(mathText('p', { class: 'gd-intro' }, intro));
    const done = status === 'solved' || status === 'shown';
    // контрольная: запись шага обновляет отметку шага, статус задачи и строку «Записано шагов»
    const examSync = () => {
      if (!exam) return;
      const f = G.examFilled(p, step);
      stEl.textContent = f ? T.examRec : T.examEmpty;
      stEl.dataset.rec = String(f);
      syncHead();
      renderExamBar(p);
      renderStrip();
    };
    const fb = {};
    const inputs = {};
    const refresh = [];
    // имена для ответа: числа условия, прошлых шагов и полей этого шага выше
    const ctxBar = !done && !exam && step.fields.some((f) => f.type === 'num') ? contextBar(p, step, m, inputs) : null;
    if (ctxBar) refresh.push(() => ctxBar.sync());
    // длинное обозначение (частота пары, логарифм вероятности) — поля в одну колонку, иначе числу не хватает места
    const longLhs = (f) => f.lhs && f.type !== 'text' && f.lhs.replace(/\\(mathrm|mathtt|text|operatorname|mathbf|bar|tilde|hat|\\,|[,;!])/g, '').replace(/\\[a-z]+/g, 'x').replace(/[{}_^\s]/g, '').length + (typeof f.value === 'number' && String(f.value).length > 6 ? 6 : 0) > 13;
    const grid = H('div', { class: 'gd-fields' + (step.fields.some((f) => f.type === 'choice') ? ' choices' : '') + (step.fields.some(longLhs) ? ' longs' : '') });
    for (const f of step.fields) {
      const msg = H('small', { class: 'gd-fb', 'aria-live': 'polite' });
      fb[f.key] = msg;
      if (f.type === 'choice') {
        const opts = f.options.map((v) => {
          const label = (f.labels && f.labels[v]) || v;
          const b = H('button', { type: 'button', role: 'radio', class: 'gd-choice', 'data-v': v, 'aria-checked': String(st.in[f.key] === v), disabled: done ? true : null }, label);
          b.addEventListener('click', () => {
            st.in[f.key] = v;
            group.querySelectorAll('.gd-choice').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
            save();
            examSync();
          });
          return b;
        });
        const group = H('div', { class: 'gd-choices', role: 'radiogroup', 'aria-label': f.lhs ? f.lhs : T.choose }, opts);
        const tools = exam ? null : fieldTools(p, step, f, status, m, msg);
        if (f.lhs) grid.append(H('div', { class: 'gd-f choice' }, H('span', { class: 'gd-lhs' }, tools, texNode(f.lhs)), group, msg));
        else grid.append(H('div', { class: 'gd-f choice wide' }, tools, group, msg));
        continue;
      }
      const inp = H('input', {
        type: 'text', class: 'tr-input gd-in', id: 'gd-in-' + f.key, 'data-f': f.key, autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off',
        inputmode: 'text', placeholder: f.type === 'text' && !done ? f.ph || null : null, 'aria-label': step.title + ': ' + (f.lhs || '').replace(/\\[a-z]+|[{}_^]/g, ' '), readonly: done ? true : null,
      });
      inp.value = st.in[f.key] || '';
      const prevw = H('small', { class: 'gd-prev', 'aria-live': 'polite' });
      const showPrev = () => {
        const v = inp.value.trim();
        prevw.replaceChildren();
        prevw.dataset.s = '';
        if (v && f.type === 'text') {
          // запись токенов: показываем, как её прочитал тренажёр (границы видны сразу)
          const t = f.preview ? f.preview(v) : null;
          if (t) {
            prevw.dataset.s = 'ok';
            prevw.replaceChildren(H('span', { class: 'gd-pv' }, texNode(t)));
          }
          return;
        }
        // в контрольной подстановка имён показала бы числа эталона — не показываем
        if (!v || exam) return;
        if (/^[-−+]?\d+([.,]\d+)?$/.test(v)) return;
        const r = G.evalField(p, step.key, f.key, v, st.in, m);
        if (r.ok) {
          // запись с именами → числа подставлены → значение: x₀ − η g₀ = 0 − 0,25·(−6) = 1,5
          // куски переносятся только целиком — по знакам равенства, а не посреди произведения
          const e = G.evalTex(r, lang);
          const parts = [H('span', { class: 'gd-pv' }, texNode(e.expr))];
          if (e.subst && e.subst !== e.expr && e.subst !== e.value) parts.push(H('span', { class: 'gd-pv' }, texNode(e.substRel + ' ' + e.subst)));
          if (e.value !== e.expr) parts.push(H('span', { class: 'gd-pv res' }, texNode(e.rel + ' ' + e.value)));
          prevw.dataset.s = 'ok';
          prevw.replaceChildren(...parts);
        } else if (r.error && ['unknown', 'pending', 'undef'].includes(r.error.code)) {
          prevw.dataset.s = 'bad';
          prevw.replaceChildren(MC.fig.rich(G.evalMessage(r, lang)));
        }
      };
      refresh.push(showPrev);
      showPrev();
      inp.addEventListener('input', () => {
        st.in[f.key] = inp.value;
        inp.classList.remove('ok', 'bad', 'approx');
        msg.textContent = '';
        // поля ниже могут ссылаться на это: пересчитать их значения и имена
        refresh.forEach((fn) => fn());
        save();
        if (exam) {
          const was = stEl.dataset.rec;
          if (String(G.examFilled(p, step)) !== was) examSync();
          else renderExamBar(p);
        }
      });
      inp.addEventListener('focus', () => {
        ui.lastField = inp;
        if (ctxBar) ctxBar.sync(f.key);
      });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && exam) {
          // контрольная: к следующему полю
          e.preventDefault();
          const all = Array.from(ui.steps.querySelectorAll('.gd-in:not([readonly])'));
          const nx = all[all.indexOf(inp) + 1];
          if (nx) nx.focus();
        } else if (e.key === 'Enter' && !done) {
          e.preventDefault();
          doCheck(p, step, fb, inputs);
        }
      });
      inp._gd = { p, step, f, mode: m };
      inputs[f.key] = inp;
      const open = done || !MC.calc || (f.type === 'text' && !f.vars) ? null : H('button', { type: 'button', class: 'tr-calc-open', title: T.calcOpen, 'aria-label': T.calcOpen, tabindex: '-1' }, icon('calc'));
      if (open) {
        open.addEventListener('mousedown', (e) => e.preventDefault());
        open.addEventListener('click', () => openCalc(inp));
      }
      // готовые ответы, которых нет на клавиатуре: ∞, −∞, «нет»
      const chips = done || !f.chips ? null : H('span', { class: 'gd-chips' }, f.chips.map(([lab, text]) => {
        const b = H('button', { type: 'button', class: 'gd-chip' }, lab);
        b.addEventListener('mousedown', (e) => e.preventDefault());
        b.addEventListener('click', () => {
          inp.value = text;
          inp.dispatchEvent(new root.Event('input', { bubbles: true }));
          inp.focus({ preventScroll: true });
        });
        return b;
      }));
      if (!done && st.fs && st.fs[f.key]) inp.classList.add('peek');
      const tools = exam ? null : fieldTools(p, step, f, status, m, msg, inp);
      grid.append(H('div', { class: 'gd-f' + (f.type === 'expr' || f.type === 'text' ? ' expr' : '') + (f.type === 'text' ? ' text' : '') }, H('span', { class: 'gd-lhs' }, tools, H('label', { class: 'gd-lhs-t', for: 'gd-in-' + f.key }, texNode(f.lhs), H('span', { class: 'gd-eq' }, f.rel || '='))), H('span', { class: 'gd-inw' }, H('span', { class: 'tr-fwrap' }, inp, open), chips, prevw), msg));
    }
    if (ctxBar) li.append(ctxBar.el);
    li.append(grid);
    if (exam) {
      // контрольная: ни проверки, ни подсказок — только запись
    } else if (!done) {
      const checkB = MC.ui.button(T.check, { kind: 'primary', small: true, icon: 'check' });
      checkB.addEventListener('click', () => doCheck(p, step, fb, inputs));
      const hs = G.hints(p, step.key, lang, m);
      const used = st.h[step.key] || 0;
      const hintB = MC.ui.button(used >= hs.length ? T.noHints : T.hintN(used + 1, hs.length), { small: true, icon: 'bulb' });
      hintB.disabled = used >= hs.length;
      hintB.classList.add('gd-hint-btn');
      hintB.addEventListener('click', () => {
        st.h[step.key] = Math.min(hs.length, (st.h[step.key] || 0) + 1);
        save();
        renderSteps(step.key);
      });
      const showB = MC.ui.button(T.show, { small: true, icon: 'eye' });
      showB.addEventListener('click', () => showAnswer(p, step));
      const askB = MC.ui.button(T.ask, { small: true, icon: 'chat' });
      askB.addEventListener('click', () => askTutor(T.askText(step.title)));
      li.append(H('div', { class: 'gd-acts' }, checkB, hintB, showB, askB));
      if (used) li.append(H('div', { class: 'gd-hints' }, hs.slice(0, used).map((h, j) => H('div', { class: 'gd-hint' }, H('b', null, T.hint + ' ' + (j + 1) + '. '), mdNode(h)))));
      const tries = step.extra ? st.wx || 0 : st.w;
      if (tries) li.append(H('p', { class: 'gd-tries' }, T.wrongTries(tries)));
    } else {
      // после контрольной: неверный шаг — ответ ученика рядом с эталоном
      const ge = st.exam && !step.extra && st.exam.marks && st.exam.marks[step.key] === 0 ? st.exam : null;
      if (ge) {
        const mine = step.fields.map((f) => {
          const v = String(ge.given[f.key] || '').trim();
          const shownV = f.type === 'choice' && v ? (f.labels && f.labels[v]) || v : v;
          return H('span', { class: 'bp-given-f' }, f.lhs ? texNode(f.lhs + ' =') : null, ' ', shownV ? H('code', null, shownV) : H('i', null, T.examNone));
        });
        li.append(H('p', { class: 'bp-given' }, H('b', null, T.examGiven + ' '), ...mine));
      }
      const ex = G.explain(p, step.key, lang);
      if (ex) li.append(mdNode(ex, 'gd-expl'));
      // поля решённого шага — зелёные
      Object.values(inputs).forEach((inp) => inp.classList.add(status === 'solved' ? 'ok' : 'shown'));
      // показанный ответ можно убрать и решить шаг самому
      if (status === 'shown') {
        const again = MC.ui.button(T.selfTry, { kind: 'primary', small: true, icon: 'pencil' });
        again.classList.add('gd-retry');
        again.title = T.selfTryTitle;
        again.addEventListener('click', () => retryStep(p, step));
        li.append(H('div', { class: 'gd-acts gd-retry-row' }, again, H('small', { class: 'gd-retry-note' }, T.selfNote)));
      }
    }
    if (status === 'solved' && st.seen && st.seen[step.key]) head.querySelector('.gd-step-st').append(' · ' + T.peeked);
    return li;
  }

  /**
   * Значки у поля: справка (как считать — окно), спросить ИИ об этом поле, показать ответ только этого поля.
   * У решённого шага — только справка и ИИ.
   */
  function fieldTools(p, step, f, status, m, msg, inp) {
    const done = status === 'solved' || status === 'shown';
    const st = G.stOf(p);
    const btn = (ic, title, cls, fn) => {
      const b = H('button', { type: 'button', class: 'gd-ft ' + cls, title, 'aria-label': title + (f.lhs ? ': ' + f.lhs.replace(/\\[a-z]+|[{}_^]/g, ' ') : '') }, icon(ic));
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        fn(b);
      });
      return b;
    };
    const out = [
      btn('help', T.fHelp, 'gd-ft-help', () => openFieldHelp(p, step, f, m)),
      btn('chat', T.fAsk, 'gd-ft-ask', () => askTutor(T.fAskText(f.lhs, step.title))),
    ];
    if (!done) {
      const sb = btn('eye', T.fShow, 'gd-ft-show', () => showField(p, step, f, inp, msg, sb));
      if (st.fs && st.fs[f.key]) sb.setAttribute('aria-pressed', 'true');
      out.push(sb);
    }
    return H('span', { class: 'gd-ftools' }, out);
  }

  /** Ответ одного поля: вписать эталон, отметить (звезда снимается, как за показ ответа), проверку оставить ученику. */
  function showField(p, step, f, inp, msg, b) {
    const st = G.stOf(p);
    const v = G.answerText(p, f, lang);
    st.in[f.key] = v;
    st.fs = st.fs || {};
    st.fs[f.key] = 1;
    save();
    syncHead();
    if (b) b.setAttribute('aria-pressed', 'true');
    if (f.type === 'choice') {
      const li = ui.steps.querySelector('[data-step="' + step.key + '"]');
      if (li) li.querySelectorAll('.gd-choice').forEach((x) => x.dataset.v && x.closest('.gd-f') === b.closest('.gd-f') && x.setAttribute('aria-checked', String(x.dataset.v === v)));
    } else if (inp) {
      inp.value = v;
      inp.classList.remove('ok', 'bad', 'approx');
      inp.classList.add('peek');
      inp.dispatchEvent(new Event('input'));
      inp.focus({ preventScroll: true });
    }
    msg.className = 'gd-fb muted';
    msg.replaceChildren(MC.fig.rich(T.fShown));
  }

  /** «Решить самому»: убрать показанный ответ шага и вернуть шаг в работу (звезда за показ уже снята — seen). */
  function retryStep(p, step) {
    const st = G.stOf(p);
    for (const f of step.fields) delete st.in[f.key];
    delete st.ok[step.key];
    st.seen = st.seen || {};
    st.seen[step.key] = 1;
    save();
    renderStrip();
    renderSteps(step.key);
    vizUpdate(step.key);
  }
  /** Решить самому все показанные шаги задачи. */
  function retryShown(p) {
    const st = G.stOf(p);
    const m = modeOf(p);
    const steps = G.plan(p, m, lang).filter((s) => st.ok[s.key] === 2);
    if (!steps.length) return;
    st.seen = st.seen || {};
    for (const s of steps) {
      for (const f of s.fields) delete st.in[f.key];
      delete st.ok[s.key];
      st.seen[s.key] = 1;
    }
    save();
    renderStrip();
    renderSteps(steps[0].key);
    vizUpdate(steps[0].key);
  }

  /** Цепочка равенств «a = b = c» — столбиком (aligned): длинная строка не уходит за край окна. */
  const chainTex = (tex) => {
    const parts = String(tex).split(' = ');
    if (parts.length < 3) return tex;
    return '\\begin{aligned} ' + parts[0] + ' &= ' + parts.slice(1).join(' \\\\ &= ') + ' \\end{aligned}';
  };
  /** Окно справки поля: что это, формула, как считать, разобранный пример, запись через имена этой задачи, частая ошибка. */
  function openFieldHelp(p, step, f, m) {
    const h = G.fieldHelp(p, step.key, f.key, lang, m, p.st);
    if (!h) return;
    const sec = (title, ...body) => H('section', { class: 'gd-help-s' }, H('h4', null, title), ...body);
    const close = MC.ui.button(T.hClose, { small: true, icon: 'close' });
    const ask = MC.ui.button(T.hAsk, { small: true, icon: 'chat' });
    const head = H('div', { class: 'gd-help-h' }, H('h3', null, h.t), f.lhs ? H('span', { class: 'gd-help-lhs' }, H('small', null, T.hField + ' '), texNode(f.lhs)) : null);
    const parts = [
      head,
      sec(T.hWhat, mathText('p', null, h.what)),
      sec(T.hRule, texNode(h.rule, true)),
      sec(T.hHow, H('ol', null, h.how.map((x) => mathText('li', null, x)))),
      sec(T.hEx, mathText('p', { class: 'gd-help-in' }, T.hExIn + ' ' + h.exIn + '.'), H('div', { class: 'gd-help-ex' }, h.ex.map((x) => texNode(chainTex(x), true)))),
    ];
    if (h.here) parts.push(sec(T.hHere, texNode(chainTex(h.here.lhs + ' = ' + h.here.tex + (h.here.open ? ' = ' + h.here.open : '')), true), H('p', { class: 'gd-help-note' }, T.hHereNote)));
    if (h.err) parts.push(H('div', { class: 'gd-help-err' }, icon('alert'), (() => { const e = H('p', null, H('b', null, T.hErr + '. '), h.err); MC.math.render(e); return e; })()));
    parts.push(H('div', { class: 'gd-help-acts' }, ask, close));
    const dlg = H('dialog', { class: 'tr-keys-dlg gd-help-dlg', 'aria-label': h.t }, parts.filter(Boolean));
    const done = () => {
      dlg.close();
      dlg.remove();
    };
    close.addEventListener('click', done);
    ask.addEventListener('click', () => {
      done();
      askTutor(T.fAskText(f.lhs, step.title));
    });
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) done();
    });
    dlg.addEventListener('close', () => dlg.remove());
    doc.body.append(dlg);
    if (dlg.showModal) dlg.showModal();
    else dlg.setAttribute('open', '');
    close.focus();
  }

  /**
   * Строка «Имена для ответа» над полями шага: каждое имя — значок «имя · TeX = число». Имена полей этого шага, которые
   * стоят на месте поля с курсором или ниже, не показаны (выражение не может ссылаться на себя и на то, что ниже).
   */
  function contextBar(p, step, m, inputs) {
    const numF = step.fields.filter((f) => f.type === 'num');
    const order = step.fields.map((f) => f.key);
    let focusKey = null;
    const list = H('div', { class: 'gd-ctx-l', role: 'list' });
    const el = H('div', { class: 'gd-ctx' },
      H('div', { class: 'gd-ctx-h' }, H('span', { class: 'gd-ctx-t' }, T.ctxTitle), H('small', { class: 'gd-ctx-help' }, T.ctxHelp)),
      list);
    function sync(key) {
      if (key !== undefined) focusKey = key;
      const st = p.st;
      const all = G.context(p, step.key, null, st.in, m);
      const fk = focusKey || numF[numF.length - 1].key;
      const pos = order.indexOf(fk);
      // поля этого шага на месте курсора и ниже не показываем: выражение ссылается только на то, что выше
      const chips = all.filter((e) => (e.rel || e.from === 'field') && !(e.from === 'field' && order.indexOf(e.key) >= pos)).map((e) => {
        const val = e.value === null ? null : G.ntex(e.value, lang, 4);
        const rel = e.value !== null && Math.abs(e.value - Number(G.num(e.value, 'en', 4))) > 1e-12 ? '\\approx' : '=';
        const b = H('button', {
          type: 'button', role: 'listitem', class: 'gd-cx' + (e.value === null ? ' none' : ''), 'data-name': e.name, 'data-from': e.from,
          title: T.ctxIns(e.name) + (e.alias ? ' (' + e.alias + ')' : ''), 'aria-label': T.ctxIns(e.name),
        }, H('code', null, e.name), texNode(e.lhs + (val === null ? '' : ' ' + rel + ' ' + val)), val === null ? H('small', null, T.ctxNone) : null);
        b.addEventListener('mousedown', (ev) => ev.preventDefault());
        b.addEventListener('click', () => insertName(inputs, e.name));
        return b;
      });
      list.replaceChildren(...chips);
    }
    sync();
    return { el, sync };
  }
  /** Вставить имя в поле с курсором (или в первое пустое поле шага); между именем и числом — «*». */
  function insertName(inputs, name) {
    const own = Object.values(inputs).filter((x) => !x.readOnly);
    const inp = own.includes(ui.lastField) ? ui.lastField : own.find((x) => !x.value.trim()) || own[0];
    if (!inp) return;
    const v = inp.value;
    const a = inp.selectionStart != null && doc.activeElement === inp ? inp.selectionStart : v.length;
    const z = inp.selectionEnd != null && doc.activeElement === inp ? inp.selectionEnd : a;
    const before = v.slice(0, a);
    const glue = /[\w)\]]\s*$/.test(before) ? '*' : '';
    inp.value = before + glue + name + v.slice(z);
    const c = a + glue.length + name.length;
    inp.focus({ preventScroll: true });
    inp.setSelectionRange(c, c);
    inp.dispatchEvent(new root.Event('input', { bubbles: true }));
  }
  /** Редактор формулы для поля шага: имена контекста — переменные с числами (значение видно сразу), черновики — у задачи. */
  function openCalc(inp) {
    if (!MC.calc || !inp || !inp._gd || inp.readOnly) return;
    const { p, step, f, mode: m } = inp._gd;
    if (f.type === 'text' && !f.vars) return; // токены — не формула
    const i = store.problems.indexOf(p);
    const s = G.statement(p, lang);
    const point = {};
    const names = {};
    let vars;
    let ctx = [];
    if (f.type !== 'text') ctx = G.context(p, step.key, f.key, p.st.in, m);
    else vars = f.vars.slice(); // формула ученика: её буквы, без чисел
    vars = vars || [];
    ctx.forEach((e) => {
      vars.push(e.name);
      names[e.name] = e.tex;
      if (e.value !== null) point[e.name] = G.num(e.value, lang, 10);
    });
    // греческие буквы вместо имён (η → eta): в редакторе клавиши имён — латиницей
    const alias = {};
    ctx.forEach((e) => e.alias && (alias[e.alias] = e.name));
    const value = inp.value.replace(/[ηβμκρ]/g, (ch) => alias[ch] || ch);
    MC.calc.open(Object.assign({
      value,
      selStart: value === inp.value ? inp.selectionStart : value.length,
      selEnd: value === inp.value ? inp.selectionEnd : value.length,
      vars,
      names,
      point,
      lhs: f.lhs + ' ' + (f.rel || '='),
      label: T.calcLabel(step.title),
      lang,
      decimal: DEC,
      example: calcExample(p, i, s),
      fmt: (v) => G.num(v, lang, 6),
      message: (err) => G.evalMessage({ error: err, ctx }, lang),
      onApply: (text, caret) => {
        inp.value = text;
        inp.dispatchEvent(new root.Event('input', { bubbles: true }));
        inp.focus({ preventScroll: true });
        const c = caret != null ? caret : text.length;
        inp.setSelectionRange(c, c);
      },
      onCancel: () => inp.isConnected && inp.focus({ preventScroll: true }),
    }, calcDrafts(p)));
  }

  function doCheck(p, step, fb, inputs) {
    const st = G.stOf(p);
    const m = modeOf(p);
    const vals = {};
    step.fields.forEach((f) => (vals[f.key] = st.in[f.key] || ''));
    const res = G.check(p, step.key, vals, lang, m, st);
    let wrong = false;
    for (const f of step.fields) {
      const r = res.fields[f.key];
      if (!r) continue;
      const inp = inputs[f.key];
      if (inp) {
        inp.classList.remove('ok', 'bad', 'approx');
        inp.classList.add(r.status === 'correct' ? 'ok' : r.status === 'approx' ? 'approx' : r.status === 'empty' ? 'x' : 'bad');
        inp.setAttribute('aria-invalid', String(['wrong', 'parse', 'rough'].includes(r.status)));
      } else {
        const btn = ui.steps.querySelector('[data-step="' + step.key + '"] .gd-choice[aria-checked="true"]');
        if (btn) btn.dataset.res = r.status === 'correct' ? 'ok' : 'bad';
      }
      fb[f.key].className = 'gd-fb ' + (r.status === 'correct' ? 'ok' : r.status === 'approx' ? 'approx' : r.status === 'empty' ? 'muted' : 'bad');
      fb[f.key].replaceChildren(MC.fig.rich(r.status === 'correct' ? '' : r.msg || ''));
      if (r.status === 'wrong') wrong = true;
    }
    if (wrong) {
      // ошибки в шагах сверх условия звёзд не снимают — считаются отдельно
      if (step.extra) st.wx = (st.wx || 0) + 1;
      else st.w += 1;
      // вид ошибки → группа: у задачи (итог серии) и в общем счёте («Частые ошибки» в заказе)
      for (const f of step.fields) {
        const r = res.fields[f.key];
        const c = r && r.status === 'wrong' ? G.catOf(r.code) : null;
        if (!c) continue;
        st.cats = st.cats || {};
        st.cats[c] = (st.cats[c] || 0) + 1;
        store.stats.mistakes[c] = (store.stats.mistakes[c] || 0) + 1;
      }
      renderWeak();
      save();
    }
    if (!res.ok) {
      const first = step.fields.find((f) => res.fields[f.key] && !['correct', 'approx'].includes(res.fields[f.key].status));
      if (first && inputs[first.key]) inputs[first.key].focus();
      return;
    }
    st.ok[step.key] = 1;
    afterStep(p, step.key);
  }

  function showAnswer(p, step) {
    const st = G.stOf(p);
    for (const f of step.fields) st.in[f.key] = G.answerText(p, f, lang);
    st.ok[step.key] = 2;
    afterStep(p, step.key);
  }

  /* ============================ «Решить все шаги» ============================ */
  /** Шаги, которые ещё не решены и не показаны (вместе с добавленными шагами сверх условия). */
  const openSteps = (p) => {
    const st = G.stOf(p);
    return G.plan(p, modeOf(p), lang).filter((s) => st.ok[s.key] !== 1 && st.ok[s.key] !== 2);
  };
  /**
   * Полоса над шагами: кнопка «Решить все шаги» и что она сделает; сразу после нажатия — итог и «Отменить» (15 секунд)
   * на том же месте, где была кнопка, — чтобы отмена была под рукой и на телефоне.
   */
  function renderSolveBar(p) {
    const bar = ui.solveBar;
    if (!bar) return;
    const pend = state.solveUndo && state.solveUndo.id === p.id ? state.solveUndo : null;
    if (pend) {
      const undo = H('button', { type: 'button', class: 'tr-link tr-undo' }, icon('reset'), T.undo);
      undo.addEventListener('click', () => pend.undo());
      bar.hidden = false;
      bar.replaceChildren(H('div', { class: 'tr-msg muted', role: 'status' }, icon('check'), mathText('span', null, T.solvedAll(pend.n)), undo));
      return;
    }
    const left = openSteps(p).length;
    bar.hidden = !left;
    if (!left) return bar.replaceChildren();
    const b = MC.ui.button(T.solveAll, { small: true, icon: 'book', title: T.solveAllTitle });
    b.classList.add('gd-solve-all');
    b.addEventListener('click', () => solveAllSteps(p));
    bar.replaceChildren(b, H('small', { class: 'gd-solve-note' }, T.solveAllNote(left)));
  }
  /**
   * Вписать эталон во все нерешённые шаги (как «Показать ответ» у каждого): шаги — «показаны» (ok = 2), звёзды и счёт —
   * как при показе ответа (G.starsFor, countDone). Решённые учеником шаги не трогаются. «Отменить» возвращает и ход
   * задачи, и счёт; «Решить показанные шаги самому» под итогом убирает показанные ответы.
   */
  function solveAllSteps(p) {
    const steps = openSteps(p);
    if (!steps.length || examOn(p)) return;
    if (state.undo) state.undo();
    const st = G.stOf(p);
    const before = JSON.parse(JSON.stringify(p.st));
    const stats = JSON.parse(JSON.stringify(store.stats));
    for (const s of steps) {
      for (const f of s.fields) st.in[f.key] = G.answerText(p, f, lang);
      st.ok[s.key] = 2;
    }
    if (countDone(p)) renderStats();
    let over = false;
    const end = (undo) => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      if (state.undo === fin) state.undo = null;
      state.solveUndo = null;
      if (undo) {
        p.st = before;
        store.stats = cleanStats(stats);
        save();
        renderStats();
        renderStrip();
        if (cur() === p) renderSolve();
      } else if (cur() === p && ui.solveBar) renderSolveBar(p);
    };
    const fin = () => end(false);
    const timer = setTimeout(fin, 15000);
    state.undo = fin;
    state.solveUndo = { id: p.id, n: steps.length, undo: () => end(true) };
    save();
    renderStrip();
    renderSteps();
    steps.forEach((s) => vizUpdate(s.key));
    const btn = ui.solveBar && ui.solveBar.querySelector('.tr-undo');
    if (btn) btn.focus({ preventScroll: true });
  }

  function afterStep(p, key) {
    const m = modeOf(p);
    const st = G.stOf(p);
    const pr = G.progress(p, m);
    if (countDone(p)) renderStats();
    save();
    renderStrip();
    renderSteps(pr.next);
    vizUpdate(key);
  }

  /* ============================ шаги сверх условия ============================ */
  /**
   * «Создать следующий шаг»: у задач с шагами спуска ученик может идти дальше условия — шаг T+1, T+2, …
   * (st.more, до G.moreMax(p)). Новый шаг проверяется так же, как шаги задачи, но на «решено» и звёзды не влияет.
   * Пока задача не решена, добавленный шаг ждёт своей очереди после шагов условия.
   */
  function renderMore() {
    const p = cur();
    if (!ui.more) return;
    if (!p || !G.hasMore(p)) {
      ui.more.hidden = true;
      return ui.more.replaceChildren();
    }
    const pr = G.progress(p, modeOf(p));
    const more = G.moreOf(p);
    const total = G.updatesOf(p);
    const can = G.canMore(p);
    const add = MC.ui.button(T.moreAdd, { small: true, icon: 'plus', title: T.moreAddTitle(total + 1) });
    add.classList.add('gd-more-add');
    add.disabled = !can;
    add.addEventListener('click', () => addStep(p));
    const btns = [add];
    if (more) {
      const del = MC.ui.button(T.moreDel, { small: true, icon: 'close', title: T.moreDelTitle(total) });
      del.classList.add('gd-more-del');
      del.addEventListener('click', () => removeStep(p));
      btns.push(del);
    }
    const notes = [G.moreNote(p, lang)];
    if (more) notes.push(T.moreState(more, pr.more.solved, pr.more.steps));
    if (!can) notes.push(more >= G.moreMax(p) ? T.moreMax(more) : T.moreStop);
    ui.more.hidden = false;
    ui.more.replaceChildren(H('div', { class: 'gd-more-btns' }, btns), mathText('small', { class: 'gd-more-note', 'aria-live': 'polite' }, notes.join(' ')));
  }
  /** Рисунок заново: путь стал длиннее или короче (масштаб берёт все точки задачи). */
  function remountViews(p, key) {
    if (extra && extra.update) extra.update(key);
    if (!ui.viz || !VIEWS()) return;
    if (views) views.destroy();
    views = null;
    try {
      views = VIEWS().mount(ui.viz, p, { lang, mode: modeOf(p), reveal: (keys) => revealSteps(p, keys), ask: (text) => askTutor(text) });
    } catch (e) {
      views = null;
      if (root.console) root.console.error(e);
    }
    if (views && key) views.update(key);
  }
  function addStep(p) {
    if (!G.canMore(p)) return;
    const st = G.stOf(p);
    st.more = G.moreOf(p) + 1;
    const key = G.lastMoreKeys(p)[0];
    save();
    renderStrip();
    remountViews(p);
    const pr = G.progress(p, modeOf(p));
    // задача ещё не решена — новый шаг ждёт в конце, фокус остаётся на текущем
    renderSteps(pr.next === key ? key : null);
    if (pr.next !== key) {
      const li = ui.steps.querySelector('[data-step="' + key + '"]');
      if (li) li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }
  function removeStep(p) {
    const more = G.moreOf(p);
    if (!more) return;
    const st = G.stOf(p);
    const before = JSON.parse(JSON.stringify(st));
    const t = G.updatesOf(p);
    const keys = G.lastMoreKeys(p);
    const steps = G.plan(p, 'guided', lang).filter((s) => keys.includes(s.key));
    const touched = keys.some((k) => !!st.ok[k]) || steps.some((s) => s.fields.some((f) => String(st.in[f.key] || '').trim()));
    for (const s of steps) {
      for (const f of s.fields) {
        delete st.in[f.key];
        if (st.fs) delete st.fs[f.key];
      }
    }
    for (const key of keys) {
      delete st.ok[key];
      delete st.h[key];
      if (st.seen) delete st.seen[key];
    }
    st.more = more - 1;
    if (!st.more) delete st.more;
    save();
    renderStrip();
    remountViews(p);
    renderSteps();
    // заполненный шаг можно вернуть
    if (touched) {
      offerUndo(T.moreRemoved(t), () => {
        p.st = before;
        save();
        renderStrip();
        remountViews(p);
        renderSteps();
      });
    }
  }

  /* ================================ итог задачи ================================ */
  function renderSummary() {
    const p = cur();
    const m = modeOf(p);
    const pr = G.progress(p, m);
    ui.summary.hidden = !pr.done;
    if (!pr.done) return ui.summary.replaceChildren();
    const n = G.starsFor(p, m);
    const out = [H('div', { class: 'tr-msg ' + (pr.shown ? 'muted' : 'ok'), role: 'status' }, icon('check'), H('span', null, pr.shown ? L.doneShown : L.done), H('span', { class: 'tr-stars', 'aria-label': T.starsAria(n) }, [1, 2, 3].map((k) => H('i', { class: k <= n ? 'on' : null }, '★'))))];
    if (pr.more.n) out.push(H('p', { class: 'gd-more-sum' }, T.moreSum(pr.more.n, pr.more.solved, pr.more.steps)));
    if (p.idea) out.push(H('div', { class: 'gd-idea' }, H('b', null, T.idea + '. '), mathText('span', null, p.idea)));
    const sm = G.summary(p, lang);
    if (sm && sm.rows.length) {
      const head = H('tr', null, sm.head.map((t) => mathText('th', null, t)));
      const body = sm.rows.map((r) => H('tr', null, r.map((c) => mathText('td', null, c))));
      out.push(H('details', { class: 'gd-table', open: true }, H('summary', null, T.table), H('div', { class: 'table-wrap' }, H('table', { class: 'data' }, H('thead', null, head), H('tbody', null, body)))));
    }
    const full = fullSolution(p);
    if (full) out.push(full);
    const sim = MC.ui.button(T.similar, { kind: 'primary', small: true, icon: 'plus' });
    sim.addEventListener('click', () => similar(p));
    const nxt = MC.ui.button(T.next, { small: true, icon: 'arrow' });
    nxt.addEventListener('click', () => nextOpen());
    const again = MC.ui.button(T.retry, { small: true, icon: 'reset' });
    again.addEventListener('click', () => retry(p));
    const btns = [sim, nxt, again];
    if (pr.shown) {
      const self = MC.ui.button(T.selfAll, { small: true, icon: 'pencil' });
      self.classList.add('gd-self-all');
      self.addEventListener('click', () => retryShown(p));
      btns.push(self);
    }
    out.push(H('div', { class: 'tr-actions gd-sum-btns' }, btns));
    const series = seriesBlock(p);
    if (series) out.push(series);
    ui.summary.replaceChildren(...out);
    MC.math.render(ui.summary);
  }
  function nextOpen() {
    const i = curIndex();
    const list = store.problems;
    for (let k = 1; k <= list.length; k++) {
      const q = list[(i + k) % list.length];
      if (!G.progress(q, modeOf(q)).done) return select(q.id);
    }
    showMessage('muted', H('span', null, T.allDone));
    setOrderOpen(true);
    ui.orderCard.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  function similar(p) {
    const o = { level: p.level, kinds: [p.kind], count: 1, wishes: '', similar: JSON.stringify(G.rawOf(p)) };
    if (state.online === false) return fromBank({ level: p.level, kinds: [p.kind], count: 1 });
    orderAI(o);
  }
  function retry(p) {
    const before = JSON.parse(JSON.stringify(p.st));
    // добавленные шаги остаются: задача по-прежнему длиннее условия, решать её снова — целиком
    resetSt(p);
    save();
    renderStrip();
    renderSolve();
    offerUndo(T.retried, () => {
      p.st = before;
      save();
      renderStrip();
      renderSolve();
    });
  }
  function removeProblem(p) {
    const at = store.problems.indexOf(p);
    if (at < 0) return;
    const before = store.cur;
    store.problems.splice(at, 1);
    const nb = store.problems[Math.min(at, store.problems.length - 1)];
    store.cur = nb ? nb.id : null;
    save();
    renderStats();
    renderStrip();
    renderSolve();
    offerUndo(T.removed, () => {
      store.problems.splice(at, 0, p);
      store.cur = before;
      save();
      renderStats();
      renderStrip();
      renderSolve();
    }, () => MC.assistant.forgetTopic && MC.assistant.forgetTopic(p.id));
  }
  function offerUndo(text, restore, commit) {
    if (state.undo) state.undo();
    let over = false;
    const end = (undo) => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      root.removeEventListener('pagehide', fin);
      if (state.undo === fin) state.undo = null;
      if (undo) restore();
      else if (commit) commit();
    };
    const fin = () => end(false);
    const btn = H('button', { type: 'button', class: 'tr-link tr-undo' }, icon('reset'), T.undo);
    btn.addEventListener('click', () => {
      end(true);
      ui.msg.hidden = true;
    });
    const timer = setTimeout(() => {
      fin();
      if (ui.msg.contains(btn)) ui.msg.hidden = true;
    }, 15000);
    root.addEventListener('pagehide', fin);
    state.undo = fin;
    showMessage('muted', icon('check'), H('span', null, text), btn);
  }

  /* ================================ контрольная ================================ */
  /** Время контрольной в шапке задачи — идёт, пока карточка на экране. */
  function examTimer(p) {
    const el = H('span', { class: 'tr-timer', title: T.examTime }, icon('clock'), H('span', null, G.fmtDur(Date.now() - (p.examStart || Date.now()))));
    ui.timer = setInterval(() => {
      if (!el.isConnected) return clearInterval(ui.timer);
      el.lastChild.textContent = G.fmtDur(Date.now() - (p.examStart || Date.now()));
    }, 1000);
    return el;
  }
  /** Сколько шагов серии записано и сколько всего (шаги условия, без добавленных). */
  function examCount(p) {
    let k = 0;
    let n = 0;
    for (const q of batchOf(p).filter(examOn)) {
      for (const s of G.plan(q, modeOf(q), lang).filter((x) => !x.extra)) {
        n++;
        if (G.examFilled(q, s)) k++;
      }
    }
    return { k, n };
  }
  function renderExamBar(p) {
    if (!ui.examBar || !examOn(p)) return;
    const c = examCount(p);
    const q = batchOf(p).filter(examOn).length;
    const fin = MC.ui.button(T.examFinish, { kind: 'primary', small: true, icon: 'check' });
    fin.addEventListener('click', () => finishExam(p, c.n - c.k));
    ui.examBar.replaceChildren(H('span', { class: 'bp-exam-n', 'aria-live': 'polite' }, T.examBar(c.k, c.n, q)), fin);
  }
  /** Завершить контрольную: проверить все записанные ответы серии сразу (G.gradeExam), счёт, ошибки, история. */
  function finishExam(p, left) {
    if (left && !root.confirm(T.examConfirm(left))) return;
    const set = batchOf(p).filter(examOn);
    if (!set.length) return;
    const r = G.gradeExam(set, lang, modeOf);
    const s = store.stats;
    set.forEach((q) => countDone(q));
    for (const [c, n] of Object.entries(r.cats)) s.mistakes[c] = (s.mistakes[c] || 0) + n;
    s.exams = (s.exams || []).concat([{ at: Date.now(), right: r.right, total: r.total, stepsOk: r.stepsOk, steps: r.steps, ms: r.ms }]).slice(-20);
    if (ui.timer) clearInterval(ui.timer);
    save(true);
    renderStats();
    renderWeak();
    renderStrip();
    renderSolve();
    const sum = ui.summary && ui.summary.querySelector('.tr-summary');
    if (sum) sum.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  /* ================================ итог серии ================================ */
  /** Итог серии (задачи одного заказа), когда все пройдены: что получилось и что дальше. */
  function seriesBlock(p) {
    const batch = batchOf(p);
    if (batch.length < 2 && !p.exam) return null;
    if (batch.some((q) => examOn(q) || !G.progress(q, modeOf(q)).done)) return null;
    const sum = G.seriesSummary(batch, modeOf);
    const C = G.CAT_TEXT[lang] || G.CAT_TEXT.ru;
    const lvName = (l) => L.levels[l - 1].name.toLowerCase();
    const order = (o) => (state.online === false ? fromBank(o) : orderAI(o));
    const kinds = Array.from(new Set(batch.map((q) => q.kind)));
    const base = { kinds, count: Math.min(5, batch.length), wishes: '' };
    const acts = [];
    const add = (key, label, fn) => {
      const b = MC.ui.button(label, { small: true, kind: key === sum.suggestion ? 'primary' : null });
      b.addEventListener('click', fn);
      acts.push({ key, b });
    };
    if (sum.weak.length) add('repeat', T.nextRepeat(sum.weak.length), () => reviewHard(sum.weak));
    if (sum.top.length && C[sum.top[0][0]]) add('focus', T.nextFocus(C[sum.top[0][0]][0]), () => order(Object.assign({}, base, { level: p.level, wishes: C[sum.top[0][0]][1] })));
    if (p.level < 3) add('harder', T.nextHarder(lvName(p.level + 1)), () => order(Object.assign({}, base, { level: p.level + 1 })));
    add('same', T.nextSame(lvName(p.level)), () => order(Object.assign({}, base, { level: p.level })));
    acts.sort((a, b) => (b.key === sum.suggestion) - (a.key === sum.suggestion));
    const btns = acts.map((a) => a.b);
    btns.forEach((b) => (b.disabled = state.busy));
    const weak = sum.top.length ? H('p', { class: 'tr-sum-weak' }, H('span', { class: 'muted' }, T.sumWeak + ' '), sum.top.map(([c, n]) => ((C[c] || [c])[0]) + (n > 1 ? ' ×' + n : '')).join(', ')) : null;
    let ex = null;
    if (p.exam && p.examDone) {
      const marks = batch.map((q) => (q.st && q.st.exam) || { marks: {} });
      const steps = marks.reduce((a, e) => a + Object.keys(e.marks || {}).length, 0);
      const ok = marks.reduce((a, e) => a + Object.values(e.marks || {}).filter(Boolean).length, 0);
      ex = H('p', { class: 'tr-sum-line' }, H('strong', null, T.examResult(marks.filter((e) => e.ok).length, batch.length, ok, steps, G.fmtDur(p.examDone - (p.examStart || p.examDone)))));
    }
    const extra = T.sumExtra(sum.hints, sum.shown);
    return H('section', { class: 'tr-summary', 'aria-label': T.sumTitle }, [
      H('span', { class: 'tr-reveal-h' }, T.sumTitle),
      ex,
      H('p', { class: 'tr-sum-line' }, T.sumLine(sum.solved, sum.total, sum.stars, sum.max) + (extra ? ' ' + extra : '')),
      weak,
      H('p', { class: 'tr-note-small' }, T.suggest[sum.suggestion]),
      H('div', { class: 'tr-actions gd-sum-btns' }, btns)].filter(Boolean));
  }
  /** «Решение целиком в формулах»: каждый шаг одной строкой — величина = формула = числа = значение. */
  function fullSolution(p) {
    const list = G.solutionSteps(p, lang, modeOf(p)).filter((s) => !s.extra || s.done);
    if (!list.length) return null;
    const body = list.map((s) => H('section', { class: 'bp-full-s' + (s.extra ? ' extra' : '') },
      H('h4', null, T.pr.step(s.n, s.title)),
      H('div', { class: 'bp-full-l' }, s.lines.map((l) => (l.choice ? H('p', { class: 'bp-full-c' }, l.lhs ? texNode(l.lhs) : null, l.lhs ? ': ' : '', mathText('span', null, String(l.text || ''))) : texNode(G.lineTex(l), true))))));
    return H('details', { class: 'gd-table bp-full' }, H('summary', null, T.full), H('p', { class: 'tr-note-small' }, T.fullHint), ...body);
  }

  /* ================================ поделиться и печать ================================ */
  /** Серия текущей задачи. */
  const curSet = () => {
    const p = cur();
    return p ? batchOf(p) : [];
  };
  /** Скопировать ссылку на серию (условия задач без решения ученика). */
  async function shareSet() {
    const set = curSet();
    if (!set.length) return;
    const url = root.location.href.split('#')[0] + '#share=' + G.encodeShare(set, set[0].exam ? 'exam' : 'train');
    try {
      await root.navigator.clipboard.writeText(url);
      showMessage('ok', icon('check'), H('span', null, T.shareCopied(set.length)));
    } catch (e) {
      const box = H('input', { class: 'tr-input tr-share-url', readonly: true, value: url, 'aria-label': T.shareLink });
      showMessage('muted', H('div', { class: 'tr-share-manual' }, H('span', null, T.shareManual), box));
      box.focus();
      box.select();
    }
  }
  /** Ссылка с серией (#share=…): показать, что в ней, и добавить по согласию ученика — решать или как контрольную. */
  function importShared() {
    const m = /^#share=([A-Za-z0-9_-]+)$/.exec(root.location.hash || '');
    if (!m) return false;
    if (root.history && root.history.replaceState) root.history.replaceState(null, '', root.location.pathname + root.location.search);
    const d = G.decodeShare(m[1], lang);
    if (!d || !d.problems.length) {
      showMessage('bad', icon('alert'), H('span', null, T.shareBad));
      return true;
    }
    const add = (mode) => {
      ui.msg.hidden = true;
      addProblems(d.problems, { mode });
    };
    const b1 = MC.ui.button(T.shareAdd, { small: true, kind: d.mode === 'exam' ? null : 'primary', icon: 'arrow' });
    b1.addEventListener('click', () => add('train'));
    const b2 = MC.ui.button(T.shareAddExam, { small: true, kind: d.mode === 'exam' ? 'primary' : null, icon: 'clock' });
    b2.addEventListener('click', () => add('exam'));
    const no = H('button', { type: 'button', class: 'tr-link' }, icon('close'), T.shareNo);
    no.addEventListener('click', () => (ui.msg.hidden = true));
    showMessage('muted', icon('copy'), H('div', { class: 'tr-share-in' },
      H('span', null, T.shareIn(d.problems.length) + (d.mode === 'exam' ? T.shareInExam : '') + (d.skipped ? T.shareSkipped(d.skipped) : '')),
      H('div', { class: 'tr-actions' }, d.mode === 'exam' ? [b2, b1] : [b1, b2], no)));
    setTimeout(() => ui.msg.scrollIntoView({ block: 'center' }), 80);
    return true;
  }
  /**
   * Печать серии как урок: шапка, памятка по обратному распространению; пройденная задача — решение целиком в формулах
   * (шаг за шагом: величина = формула = числа = значение), идея задачи и итог ученика; непройденная — условие и место для
   * решения; ответы к ним — на отдельной странице. Идущая контрольная печатается без ответов.
   */
  function printSet() {
    const set = curSet();
    if (!set.length) return;
    const old = doc.querySelector('.tr-print');
    if (old) old.remove();
    const P = T.pr;
    const tex = (t, display) => texNode(t, display);
    const para = (text, cls) => mathText('p', cls ? { class: cls } : null, text);
    const isDone = (p) => !examOn(p) && G.progress(p, modeOf(p)).done;
    const head = (p, k, solved) => H('div', { class: 'tr-pr-top' },
      H('span', { class: 'tr-pr-num' }, T.problem(k + 1)),
      H('span', { class: 'tr-pr-tag' + (solved ? ' solved' : '') }, solved ? P.tagSolved : P.tagTask),
      H('span', { class: 'tr-pr-lvl' }, L.levels[p.level - 1].name + ' · ' + L.kinds[p.kind]),
      p.title ? mathText('span', { class: 'tr-pr-title' }, p.title) : null);
    const given = (p) => {
      const s = G.statement(p, lang);
      return [p.story ? para(p.story, 'tr-pr-note') : null, eqEl(s.formula), para(s.task, 'tr-pr-task'),
        s.extra.length ? H('ul', null, s.extra.map((x) => mathText('li', null, x))) : null].filter(Boolean);
    };
    // выкладка — строчной формулой в полный размер: длинная переносится после «=» и «+», а не обрезается краем листа
    const eqEl = (t) => H('div', { class: 'tr-pr-eq' }, tex('\\displaystyle ' + openRoots(t), false));
    const lineEl = (l) => (l.choice ? para((l.lhs ? '$' + l.lhs + '$: ' : '') + (l.text || '')) : eqEl(G.lineTex(l)));
    const lesson = (p, k) => {
      const m = modeOf(p);
      const parts = [head(p, k, true), ...given(p)];
      for (const s of G.solutionSteps(p, lang, m).filter((x) => !x.extra || x.done)) parts.push(mathText('h3', null, P.step(s.n, s.title)), ...s.lines.map(lineEl));
      if (p.idea) parts.push(H('h3', null, T.idea), para(p.idea, 'tr-pr-note'));
      const st = pillStatus(p);
      parts.push(H('p', { class: 'tr-pr-mine' }, P.mine(statusText(st), G.starsFor(p, m))));
      return H('section', { class: 'tr-pr-item solved' }, ...parts);
    };
    const task = (p, k) => H('section', { class: 'tr-pr-item task' }, head(p, k, false), ...given(p),
      H('div', { class: 'tr-pr-space' }, P.space.map((t, i) => H('div', { class: 'tr-pr-sp' + (i === P.space.length - 1 ? ' last' : '') }, H('span', null, t + ':')))));
    const key = (p, k) => H('li', { value: String(k + 1) }, G.solutionSteps(p, lang, modeOf(p)).filter((s) => !s.extra).map((s) =>
      H('div', null, s.lines.map((l, j) => [j ? '; ' : '', l.choice ? mathText('span', null, (l.lhs ? '$' + l.lhs + '$: ' : '') + (l.text || '')) : tex(l.lhs + ' = ' + l.value)]))));
    const open = set.map((p, k) => [p, k]).filter(([p]) => !isDone(p));
    const exam = set.some(examOn);
    const sheet = H('div', { class: 'tr-print', 'aria-hidden': 'true' }, [
      H('header', { class: 'tr-print-head' },
        H('div', { class: 'tr-pr-doc' }, H('strong', null, P.docTitle), H('span', null, P.summary(set.length, set.length - open.length))),
        H('div', { class: 'tr-pr-who' }, H('span', null, P.name + ': ____________________'), H('span', null, P.date + ': ____________'))),
      H('section', { class: 'tr-pr-memo' }, H('h2', null, P.memoTitle), H('ol', null, P.memo.map((t) => mathText('li', null, t)))),
      ...set.map((p, k) => (isDone(p) ? lesson(p, k) : task(p, k))),
      open.length && !exam ? H('section', { class: 'tr-print-key' }, H('h2', null, P.key), H('p', { class: 'tr-pr-note' }, P.keyNote), H('ol', null, open.map(([p, k]) => key(p, k)))) : null,
      H('footer', { class: 'tr-pr-foot' }, P.course)].filter(Boolean));
    doc.body.appendChild(sheet);
    fitPrint(sheet);
    doc.documentElement.classList.add('tr-printing');
    const done = () => {
      doc.documentElement.classList.remove('tr-printing');
      sheet.remove();
      root.removeEventListener('afterprint', done);
    };
    root.addEventListener('afterprint', done);
    root.print();
  }
  /** Длинный корень (норма градиента по всем параметрам) для печати — как степень 1/2: под знаком корня строка не переносится. */
  function openRoots(t) {
    const at = t.indexOf('\\sqrt{', 0);
    if (at < 0) return t;
    let depth = 1;
    let j = at + 6;
    for (; j < t.length && depth; j++) if (t[j - 1] !== '\\') depth += t[j] === '{' ? 1 : t[j] === '}' ? -1 : 0;
    const body = t.slice(at + 6, j - 1);
    const rest = openRoots(t.slice(j));
    return t.slice(0, at) + (body.length > 160 ? '\\bigl(' + body + '\\bigr)^{1/2}' : t.slice(at, j)) + rest;
  }
  /** Части формул, которые KaTeX не переносит (длинный корень, матрица), шире листа — уменьшить, чтобы не обрезались. */
  function fitPrint(sheet) {
    sheet.classList.add('fit');
    const all = [...sheet.querySelectorAll('.tr-pr-eq')].map((el) => [el, el.clientWidth, Math.max(0, ...[...el.querySelectorAll('.katex-html > .base')].map((b) => b.getBoundingClientRect().width))]);
    sheet.classList.remove('fit');
    for (const [el, w, need] of all) if (w > 0 && need > w) el.style.fontSize = Math.max(45, Math.floor((97 * w) / need)) + '%';
  }
  /** Справка о горячих клавишах (кнопка «Клавиши» и «?» вне полей ввода). */
  function showKeys() {
    let dlg = doc.querySelector('dialog.tr-keys-dlg.bp-keys');
    if (!dlg) {
      const close = MC.ui.button(T.keysClose, { small: true });
      dlg = H('dialog', { class: 'tr-keys-dlg bp-keys', 'aria-label': T.keysTitle },
        H('h3', null, T.keysTitle),
        H('dl', null, T.keysList.map(([k, d]) => [H('dt', null, k.split(/\s+/).filter(Boolean).map((x) => (x === '+' ? ' + ' : H('kbd', null, x)))), H('dd', null, d)])),
        H('div', { class: 'tr-actions' }, close));
      close.addEventListener('click', () => dlg.close());
      dlg.addEventListener('click', (e) => e.target === dlg && dlg.close());
      doc.body.appendChild(dlg);
    }
    if (dlg.showModal) dlg.showModal();
    else dlg.setAttribute('open', '');
  }

  /* ================================ наставник ================================ */
  function quoteFor(p) {
    const s = G.statement(p, lang);
    return { text: '$' + s.formula + '$. ' + s.task, section: T.problem(curIndex() + 1), context: '', kind: 'exercise' };
  }
  function askTutor(text) {
    const p = cur();
    if (!p) return MC.assistant.open(null);
    if (examOn(p)) return;
    MC.assistant.ask(text, quoteFor(p));
  }

  /* ================================ запуск ================================ */
  function init() {
    MC.storage.set('lang', MC.lang);
    const main = doc.querySelector('main.trainer');
    const head = MC.page.header(null, { langHref: (Lg, r) => MC.course.trainerHref(ID, r, Lg) });
    doc.body.prepend(head);
    MC.page.wireHeader(head);
    heroBlock();
    orderBlock();
    solveBlock();
    doc.body.appendChild(MC.page.footer());
    MC.math.render(doc.body);
    const info = MC.course.trainer(ID);
    MC.bus.emit('pageready', {
      lesson: null,
      main,
      page: {
        id: 'trainer-' + ID,
        title: (info && info.title) || L.title,
        summary: L.summary,
        context: () => {
          const p = cur();
          if (!p) return '';
          // идёт контрольная — наставнику только условие, без эталона и без ответов ученика
          if (examOn(p)) {
            const s = G.statement(p, lang);
            return '$' + s.formula + '$. ' + s.task;
          }
          return G.contextText(p, lang, modeOf(p));
        },
        topic: () => store.cur || '',
        label: () => {
          const p = cur();
          return p ? T.label(curIndex() + 1, G.labelOf(p)) : '';
        },
      },
    });
    MC.assistant.setTopic(store.cur || '');
    checkServer();
    importShared();
    // ссылка #share=… может прийти и без перезагрузки (кнопка «Решать эту сеть в тренажёре» разбора нейросети)
    root.addEventListener('hashchange', () => importShared());
    // «?» вне полей ввода — справка о клавишах
    doc.addEventListener('keydown', (e) => {
      if (e.key !== '?' || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (MC.calc && MC.calc.isOpen && MC.calc.isOpen()) return;
      if (doc.querySelector('dialog[open]')) return;
      e.preventDefault();
      showKeys();
    });
    doc.addEventListener('keydown', (e) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || !cur() || (MC.calc && MC.calc.isOpen && MC.calc.isOpen())) return;
      const i = curIndex();
      const go = (j) => store.problems[j] && select(store.problems[j].id);
      if (e.code === 'Comma') go(i - 1);
      else if (e.code === 'Period') go(i + 1);
      else if (e.code === 'KeyH') {
        const b = ui.steps && ui.steps.querySelector('.gd-step[data-status="active"] .gd-hint-btn');
        if (!b || b.disabled) return;
        b.click();
      } else if (e.code === 'KeyE') {
        // редактор формулы — для поля с курсором, иначе для последнего поля или первого поля текущего шага
        const a = doc.activeElement;
        const live = (x) => x && x.isConnected && x._gd && !x.readOnly;
        const t = live(a) ? a : live(ui.lastField) ? ui.lastField : ui.steps && ui.steps.querySelector('.gd-step[data-status="active"] .gd-in');
        if (!live(t)) return;
        openCalc(t);
      } else if (e.code === 'KeyU') {
        if (!ui.pinToggle || !ui.pinToggle()) return;
      } else return;
      e.preventDefault();
    });
  }

  MC.app = { init };
  MC.bpTrainer.app = { store, cleanSt, cleanOrder, cleanStats, cleanPrefs };
})(typeof window !== 'undefined' ? window : globalThis);

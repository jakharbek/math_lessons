/* =====================================================================================
 * Тренажёр «Градиентный спуск» — интерфейс страницы (MC.app.init). Логика и числа — gd.js (MC.gdTrainer._pure),
 * встроенный набор — bank.js (MC.gdBank), рисунок — views.js (MC.gdViews).
 *
 *   Заказ    — уровень, форматы, число задач, пожелания; запрос можно переписать. ИИ присылает задачи по схеме SCHEMA,
 *              тренажёр пересчитывает каждую (validate), ошибочные один раз уходят модели на исправление, остальные
 *              отбрасываются. Без сервера — встроенный набор.
 *   Задача   — условие, режим «Подробно | Кратко», рисунок, шаги по очереди: поля (число, формула или выбор),
 *              «Проверить» (Enter), «Подсказка» (две по нарастающей), «Показать ответ», «Спросить наставника»;
 *              решённый шаг — с разбором (explain) и на рисунке. Итог — звёзды, идея задачи, таблица шагов,
 *              «Похожая задача», «Следующая», «Решить заново».
 *   Хранение — mc:gd-trainer[:язык] (до 40 задач): условия задач (rawOf), ход решения st, заказ, настройки, счёт.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const doc = root.document;
  const H = (...a) => MC.h(...a);
  const G = MC.gdTrainer._pure;
  const icon = (n) => MC.ui.icon(n);
  const lang = MC.lang || 'ru';
  const ID = G.ID;
  const MAX_PROBLEMS = 40;
  const STORE_KEY = 'gd-trainer' + (lang === 'ru' ? '' : ':' + lang);
  const LEVELS = [1, 2, 3];
  const COUNTS = [1, 2, 3, 4, 5];

  const UI = {
    ru: {
      lLevel: 'Уровень', lKinds: 'Форматы', lCount: 'Сколько задач', lWishes: 'Пожелания', lPrompt: 'Текст запроса к ИИ', lSystem: 'Системная инструкция (не меняется)',
      wishesPh: 'Например: только функции потерь, шаг 0,1, побольше задач на расхождение…',
      wishChips: ['функции потерь модели', 'задачи на расхождение', 'дробные шаги вроде 1/6', 'с точкой минимума не в нуле'],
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
      idea: 'Чему учит задача', table: 'Шаги и что было бы дальше', tT: '$t$', tP: 'точка', tF: 'значение', tG: '$\\|\\nabla f\\|$', later: 'дальше', theory: 'Сверка с теорией',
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
      wishesPh: 'For example: only loss functions, step 0.1, more problems on divergence…',
      wishChips: ['model loss functions', 'problems on divergence', 'fractional steps like 1/6', 'with the minimum away from zero'],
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
      idea: 'What the problem teaches', table: 'The steps and what would come next', tT: '$t$', tP: 'point', tF: 'value', tG: '$\\|\\nabla f\\|$', later: 'later', theory: 'Check against the theory',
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
      wishesPh: 'Masalan: faqat yo‘qotish funksiyalari, qadam 0,1, uzoqlashishga ko‘proq masalalar…',
      wishChips: ['model yo‘qotish funksiyalari', 'uzoqlashishga masalalar', '1/6 kabi kasr qadamlar', 'minimumi noldan boshqa nuqtada'],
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
      idea: 'Masala nimaga o‘rgatadi', table: 'Qadamlar va keyin nima bo‘lardi', tT: '$t$', tP: 'nuqta', tF: 'qiymat', tG: '$\\|\\nabla f\\|$', later: 'keyin', theory: 'Nazariya bilan solishtirish',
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
      moreAdd: 'Создать следующий шаг', moreAddTitle: (n) => 'Добавить шаг ' + n + ' и посчитать его самому',
      moreDel: 'Убрать последний', moreDelTitle: (n) => 'Убрать добавленный шаг ' + n,
      moreNote: (T) => 'По условию — ' + T + '. Хотите идти дальше — создайте следующий шаг: он проверяется так же, а на звёзды не влияет.',
      moreState: (n, k) => 'Добавлено шагов: ' + n + ', решено самостоятельно: ' + k + '.',
      moreMax: (n) => 'Это предел: добавлено ' + n + ' шагов.',
      moreStop: 'Дальше числа слишком велики — спуск уходит в бесконечность. Новых шагов не будет.',
      moreTag: 'сверх условия', moreRow: 'ваш', moreRemoved: (n) => 'Шаг ' + n + ' убран.',
      moreSum: (n, k) => 'Шаги сверх условия: ' + n + ', из них решено самостоятельно — ' + k + '.',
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
      moreAdd: 'Create the next step', moreAddTitle: (n) => 'Add step ' + n + ' and compute it yourself',
      moreDel: 'Remove the last one', moreDelTitle: (n) => 'Remove the added step ' + n,
      moreNote: (T) => 'The problem asks for ' + T + '. Want to go further? Create the next step: it is checked the same way and does not affect the stars.',
      moreState: (n, k) => 'Steps added: ' + n + ', solved on your own: ' + k + '.',
      moreMax: (n) => 'That is the limit: ' + n + ' steps added.',
      moreStop: 'Beyond this the numbers get too large — the descent runs off to infinity. No more steps.',
      moreTag: 'extra', moreRow: 'yours', moreRemoved: (n) => 'Step ' + n + ' removed.',
      moreSum: (n, k) => 'Extra steps: ' + n + ', solved on your own — ' + k + '.',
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
      moreAdd: 'Keyingi qadamni yaratish', moreAddTitle: (n) => n + '-qadamni qo‘shish va uni o‘zim hisoblash',
      moreDel: 'Oxirgisini olib tashlash', moreDelTitle: (n) => 'Qo‘shilgan ' + n + '-qadamni olib tashlash',
      moreNote: (T) => 'Shart bo‘yicha — ' + T + '. Davom etmoqchimisiz — keyingi qadamni yarating: u xuddi shunday tekshiriladi, yulduzlarga ta’sir qilmaydi.',
      moreState: (n, k) => 'Qo‘shilgan qadamlar: ' + n + ', o‘zingiz yechganingiz: ' + k + '.',
      moreMax: (n) => 'Bu chegara: ' + n + ' ta qadam qo‘shildi.',
      moreStop: 'Bundan keyin sonlar juda katta — tushish cheksizlikka ketadi. Yangi qadam bo‘lmaydi.',
      moreTag: 'shartdan tashqari', moreRow: 'sizniki', moreRemoved: (n) => n + '-qadam olib tashlandi.',
      moreSum: (n, k) => 'Shartdan tashqari qadamlar: ' + n + ', shundan o‘zingiz yechganingiz — ' + k + '.',
    },
  };
  const T = Object.assign({}, UI[lang] || UI.ru, UI2[lang] || UI2.ru, UI3[lang] || UI3.ru);
  const L = G.STR[lang] || G.STR.ru;
  const DEC = lang === 'en' ? '.' : ',';

  /* ================================ хранение ================================ */
  const blankStats = () => ({ solved: 0, stars: 0, shown: 0 });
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
    };
  };
  /** Ход решения из хранилища — недоверенные данные: только ожидаемые поля и типы. */
  const cleanSt = (st) => {
    const s = st && typeof st === 'object' ? st : {};
    const out = { in: {}, ok: {}, h: {}, w: Math.max(0, Math.min(999, Math.floor(Number(s.w) || 0))), counted: !!s.counted };
    // шаги сверх условия («Создать следующий шаг») и ошибки в них — отдельно от звёзд
    const more = Math.max(0, Math.min(G.MORE_MAX, Math.floor(Number(s.more) || 0)));
    if (more) out.more = more;
    const wx = Math.max(0, Math.min(999, Math.floor(Number(s.wx) || 0)));
    if (wx) out.wx = wx;
    for (const [k, v] of Object.entries(s.in || {})) if (/^[\w]{1,16}$/.test(k) && typeof v === 'string') out.in[k] = v.slice(0, 200);
    for (const [k, v] of Object.entries(s.ok || {})) if (/^[\w]{1,16}$/.test(k) && (v === 1 || v === 2)) out.ok[k] = v;
    for (const [k, v] of Object.entries(s.h || {})) if (/^[\w]{1,16}$/.test(k)) out.h[k] = Math.max(0, Math.min(2, Math.floor(Number(v) || 0)));
    // подсмотренное: шаги, решённые заново после показанного ответа (seen), и поля с показанным ответом (fs)
    for (const nm of ['seen', 'fs']) {
      const m = {};
      for (const [k, v] of Object.entries(s[nm] || {})) if (/^[\w]{1,16}$/.test(k) && v) m[k] = 1;
      if (Object.keys(m).length) out[nm] = m;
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
      problems.push(p);
    }
    const prefs = raw.prefs && typeof raw.prefs === 'object' ? raw.prefs : {};
    const stats = Object.assign(blankStats(), raw.stats && typeof raw.stats === 'object' ? raw.stats : {});
    for (const k of Object.keys(blankStats())) stats[k] = Math.max(0, Math.floor(Number(stats[k]) || 0));
    return {
      problems,
      cur: problems.some((p) => p.id === raw.cur) ? raw.cur : problems.length ? problems[problems.length - 1].id : null,
      order: cleanOrder(raw.order),
      prefs: { mode: G.MODES.includes(prefs.mode) ? prefs.mode : 'guided', layout: prefs.layout === 'rows' ? 'rows' : 'cols', orderOpen: !!prefs.orderOpen, pin: prefs.pin !== false, pinOpen: !!prefs.pinOpen },
      stats,
    };
  }
  const store = load();
  let saveTimer = 0;
  function save(now) {
    clearTimeout(saveTimer);
    const run = () => MC.storage.set(STORE_KEY, {
      v: 1,
      problems: store.problems.map((p) => ({ id: p.id, key: p.key, source: p.source, raw: p.source === 'bank' ? null : G.rawOf(p), st: p.st, batch: p.batch, at: p.at })),
      cur: store.cur, order: store.order, prefs: store.prefs, stats: store.stats,
    });
    if (now) run();
    else saveTimer = setTimeout(run, 250);
  }
  root.addEventListener('pagehide', () => save(true));

  const ui = {};
  const state = { busy: false, abort: null, online: null, forbidden: false, undo: null };
  const cur = () => store.problems.find((p) => p.id === store.cur) || null;
  const curIndex = () => store.problems.findIndex((p) => p.id === store.cur);
  const mode = () => store.prefs.mode;
  const modeOf = (p) => (G.hasModes(p) ? mode() : 'guided');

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
    const kicker = H('span', { class: 'kicker rise' }, H('span', null, T.kicker), H('i', null, '·'), H('span', null, T.toLessons + ' ', link('6.1'), ', ', link('6.3')));
    hero.prepend(kicker);
    ui.stats = H('div', { class: 'tr-stats rise', 'aria-live': 'polite' });
    hero.append(ui.stats);
    renderStats();
  }
  function renderStats() {
    const s = store.stats;
    ui.stats.replaceChildren(H('span', { class: 'tr-stat' }, T.statsLine(s.solved, s.stars, store.problems.length)));
  }

  /* ================================ заказ ================================ */
  function chip(label, pressed, onclick, attrs = {}) {
    const b = H('button', Object.assign({ type: 'button', class: 'tr-chip', 'aria-pressed': String(!!pressed) }, attrs), label);
    b.addEventListener('click', onclick);
    return b;
  }
  function orderBlock() {
    const host = doc.getElementById('gd-order');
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
      row(T.lKinds, kinds),
      row(T.lCount, counts),
      row(T.lWishes, ui.wishes, wishChips),
      promptBox,
      H('div', { class: 'tr-actions' }, ui.orderBtn, ui.bankBtn, ui.fold),
      H('div', { class: 'tr-meta' }, ui.server, ui.model, settings));
    host.append(ui.orderCard);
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
    const parts = [L.levels[o.level - 1].name, o.kinds.map((k) => L.kinds[k].toLowerCase()).join(', '), T.orderSum(o.count)];
    if (o.custom != null) parts.push(T.customShort);
    ui.orderSummary.textContent = parts.join(' · ');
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
      addProblems(good);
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
    addProblems(picked);
    showMessage('ok', icon('check'), H('span', null, T.bankAdded(picked.length)));
  }
  function addProblems(list) {
    const batch = Date.now().toString(36);
    list.forEach((p) => {
      p.batch = batch;
      p.at = Date.now();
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
    const host = doc.getElementById('gd-solve');
    ui.msg = H('div', { class: 'tr-msgbox', hidden: true });
    ui.strip = H('nav', { class: 'tr-strip', 'aria-label': T.problem('') });
    ui.cardBox = H('div', { class: 'gd-cardbox' });
    host.append(ui.msg, ui.strip, ui.cardBox);
    renderStrip();
    renderSolve();
  }
  function renderStrip() {
    if (!store.problems.length) {
      ui.strip.hidden = true;
      return;
    }
    ui.strip.hidden = false;
    const pills = store.problems.map((p, i) => {
      const st = G.statusOf(p, modeOf(p));
      const b = H('button', { type: 'button', class: 'tr-pill', 'data-status': st, 'aria-current': p.id === store.cur ? 'true' : null, title: T.problem(i + 1) + ' · ' + L.kinds[p.kind] + ' · ' + T.status[st] },
        String(i + 1));
      b.addEventListener('click', () => select(p.id));
      return b;
    });
    ui.strip.replaceChildren(H('div', { class: 'tr-pills' }, pills));
  }
  function select(id) {
    if (store.cur === id) return;
    store.cur = id;
    MC.assistant.setTopic(id);
    save();
    renderStrip();
    renderSolve();
    if (ui.card) ui.card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /* ================================ карточка задачи ================================ */
  let views = null;
  function renderSolve() {
    if (views) views.destroy();
    views = null;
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
    const status = G.statusOf(p, m);
    ui.status = H('span', { class: 'tr-status', 'data-status': status }, T.status[status]);
    ui.stars = H('span', { class: 'tr-stars' });
    const head = H('header', { class: 'tr-phead' },
      H('span', { class: 'tr-pnum' }, T.problem(i + 1)),
      H('span', { class: 'tr-tag' }, L.kinds[p.kind]),
      H('span', { class: 'tr-tag lv' + p.level }, T.level(p.level)),
      ui.stars, ui.status);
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
    if (G.hasModes(p)) {
      const seg = H('div', { class: 'tr-seg', role: 'radiogroup', 'aria-label': T.modeLabel }, G.MODES.map((k) => {
        const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(m === k), title: L.modesHint[k] }, L.modes[k]);
        b.addEventListener('click', () => {
          if (store.prefs.mode === k) return;
          store.prefs.mode = k;
          save();
          renderStrip();
          renderSolve();
        });
        return b;
      }));
      modeBar = H('div', { class: 'gd-modebar' }, H('span', { class: 'tr-label' }, T.modeLabel), seg, H('small', { class: 'tr-note-small' }, L.modesHint[m]));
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
    const work = H('div', { class: 'gd-work' }, howtoBox(p), ui.steps, ui.more, ui.summary);
    const body = H('div', { class: 'gd-body' }, viz, work);
    const askAll = MC.ui.button(T.ask, { small: true, icon: 'chat' });
    askAll.addEventListener('click', () => askTutor(T.askWhole));
    const prev = MC.ui.button(T.prev, { small: true, icon: 'back' });
    prev.disabled = i <= 0;
    prev.addEventListener('click', () => store.problems[i - 1] && select(store.problems[i - 1].id));
    const next = MC.ui.button(T.nextP, { small: true, icon: 'arrow' });
    next.disabled = i >= store.problems.length - 1;
    next.addEventListener('click', () => store.problems[i + 1] && select(store.problems[i + 1].id));
    const rm = H('button', { type: 'button', class: 'tr-link' }, icon('close'), T.remove);
    rm.addEventListener('click', () => removeProblem(p));
    const foot = H('footer', { class: 'gd-foot' }, prev, next, askAll, H('span', { class: 'gd-keys' }, T.keysHint), rm);
    ui.card = H('article', { class: 'tr-problem gd-problem', 'data-kind': p.kind }, H('div', { class: 'tr-mini-wrap' }, pin.mini), head, title, story, stmt, modeBar, layBar, body, foot);
    ui.cardBox.replaceChildren(ui.card);
    pin.wire(ui.card, stmt, taskEl);
    MC.assistant.setTopic(p.id);
    if (MC.gdViews) {
      try {
        views = MC.gdViews.mount(viz, p, { lang, mode: m });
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
    const N = G.names(p);
    return { label: T.problem(i + 1), title: p.title, task: s.task, lhs: N.F + '(' + N.a.join(', ') + ')', expr: p.fn.expr, vars: p.fn.args };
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
    const b = H('button', { type: 'button', class: 'tr-ex-calc' + (cls ? ' ' + cls : ''), title: T.exCalc, 'aria-label': T.exCalc }, icon('calc'));
    b.addEventListener('click', () => MC.calc.open(Object.assign({
      standalone: true, firstDraft: p.fn.expr, vars: p.fn.args, lang, decimal: DEC,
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
    const steps = G.plan(p, m, lang);
    const pr = G.progress(p, m);
    const items = steps.map((step, k) => {
      const okv = st.ok[step.key];
      const status = okv === 1 ? 'solved' : okv === 2 ? 'shown' : step.key === pr.next ? 'active' : 'locked';
      return stepItem(p, step, k, status, m);
    });
    ui.steps.replaceChildren(...items);
    syncHead();
    renderMore();
    renderSummary();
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
    const status = G.statusOf(p, m);
    ui.status.dataset.status = status;
    ui.status.textContent = T.status[status];
    const n = G.starsFor(p, m);
    const pr = G.progress(p, m);
    ui.stars.replaceChildren(...(pr.done ? [1, 2, 3].map((k) => H('i', { class: k <= n ? 'on' : null }, '★')) : []));
    ui.stars.setAttribute('aria-label', pr.done ? T.starsAria(n) : '');
  }

  function stepItem(p, step, k, status, m) {
    const st = p.st;
    const li = H('li', { class: 'gd-step' + (step.extra ? ' extra' : ''), 'data-step': step.key, 'data-status': status });
    const head = H('div', { class: 'gd-step-h' }, H('span', { class: 'gd-step-n' }, String(k + 1)), H('span', { class: 'gd-step-t' }, step.title), step.extra ? H('span', { class: 'gd-step-tag' }, T.moreTag) : null, H('span', { class: 'gd-step-st' }, T.stepSt[status]));
    li.append(head);
    if (status === 'locked') return li;
    const intro = G.stepIntro(p, step, lang);
    if (intro && status === 'active') li.append(mathText('p', { class: 'gd-intro' }, intro));
    const done = status === 'solved' || status === 'shown';
    const fb = {};
    const inputs = {};
    const refresh = [];
    // имена для ответа: числа условия, прошлых шагов и полей этого шага выше
    const ctxBar = !done && step.fields.some((f) => f.type === 'num') ? contextBar(p, step, m, inputs) : null;
    if (ctxBar) refresh.push(() => ctxBar.sync());
    const grid = H('div', { class: 'gd-fields' + (step.fields.some((f) => f.type === 'choice') ? ' choices' : '') });
    for (const f of step.fields) {
      const msg = H('small', { class: 'gd-fb', 'aria-live': 'polite' });
      fb[f.key] = msg;
      if (f.type === 'choice') {
        const opts = f.options.map((v) => {
          const label = f.role === 'verdict' ? L.verdicts[v] : v === 'yes' ? L.yes : L.no;
          const b = H('button', { type: 'button', role: 'radio', class: 'gd-choice', 'data-v': v, 'aria-checked': String(st.in[f.key] === v), disabled: done ? true : null }, label);
          b.addEventListener('click', () => {
            st.in[f.key] = v;
            group.querySelectorAll('.gd-choice').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
            save();
          });
          return b;
        });
        const group = H('div', { class: 'gd-choices', role: 'radiogroup', 'aria-label': f.lhs ? f.lhs : T.choose }, opts);
        const tools = fieldTools(p, step, f, status, m, msg);
        if (f.lhs) grid.append(H('div', { class: 'gd-f choice' }, H('span', { class: 'gd-lhs' }, tools, texNode(f.lhs)), group, msg));
        else grid.append(H('div', { class: 'gd-f choice wide' }, tools, group, msg));
        continue;
      }
      const inp = H('input', {
        type: 'text', class: 'tr-input gd-in', id: 'gd-in-' + f.key, 'data-f': f.key, autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off',
        inputmode: 'text', 'aria-label': step.title + ': ' + (f.lhs || '').replace(/\\[a-z]+|[{}_^]/g, ' '), readonly: done ? true : null,
      });
      inp.value = st.in[f.key] || '';
      const prevw = H('small', { class: 'gd-prev', 'aria-live': 'polite' });
      const showPrev = () => {
        const v = inp.value.trim();
        prevw.replaceChildren();
        prevw.dataset.s = '';
        if (!v) return;
        if (f.type === 'expr') {
          const c = MC.expr.compile(v, p.fn.args);
          if (c.ok) prevw.replaceChildren(H('span', null, T.youTyped + ' '), texNode(c.tex(DEC)));
          return;
        }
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
      });
      inp.addEventListener('focus', () => {
        ui.lastField = inp;
        if (ctxBar) ctxBar.sync(f.key);
      });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !done) {
          e.preventDefault();
          doCheck(p, step, fb, inputs);
        }
      });
      inp._gd = { p, step, f, mode: m };
      inputs[f.key] = inp;
      const open = done || !MC.calc ? null : H('button', { type: 'button', class: 'tr-calc-open', title: T.calcOpen, 'aria-label': T.calcOpen, tabindex: '-1' }, icon('calc'));
      if (open) {
        open.addEventListener('mousedown', (e) => e.preventDefault());
        open.addEventListener('click', () => openCalc(inp));
      }
      if (!done && st.fs && st.fs[f.key]) inp.classList.add('peek');
      const tools = fieldTools(p, step, f, status, m, msg, inp);
      grid.append(H('div', { class: 'gd-f' + (f.type === 'expr' ? ' expr' : '') }, H('span', { class: 'gd-lhs' }, tools, H('label', { class: 'gd-lhs-t', for: 'gd-in-' + f.key }, texNode(f.lhs), H('span', { class: 'gd-eq' }, '='))), H('span', { class: 'gd-inw' }, H('span', { class: 'tr-fwrap' }, inp, open), prevw), msg));
    }
    if (ctxBar) li.append(ctxBar.el);
    li.append(grid);
    if (!done) {
      const checkB = MC.ui.button(T.check, { kind: 'primary', small: true, icon: 'check' });
      checkB.addEventListener('click', () => doCheck(p, step, fb, inputs));
      const hs = G.hints(p, step.key, lang);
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
    const D = G.data(p);
    const v = f.type === 'choice' ? f.value : f.type === 'expr' ? D.F.gtext(f.i).replace(/\*/g, '·') : G.num(f.value, lang, 6).replace('·10^', '*10^');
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
    if (views) views.update(step.key);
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
    if (views) views.update(steps[0].key);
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
      const chips = all.filter((e) => !(e.from === 'field' && order.indexOf(e.key) >= pos)).map((e) => {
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
    const i = store.problems.indexOf(p);
    const s = G.statement(p, lang);
    const point = {};
    const names = {};
    let vars;
    let ctx = [];
    if (f.type === 'expr') {
      vars = p.fn.args.slice();
      p.fn.args.forEach((a, j) => (point[a] = G.num(p.x0[j], lang, 8)));
    } else {
      ctx = G.context(p, step.key, f.key, p.st.in, m);
      vars = [];
      ctx.forEach((e) => {
        vars.push(e.name);
        names[e.name] = e.tex;
        if (e.value !== null) point[e.name] = G.num(e.value, lang, 10);
      });
    }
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
      lhs: f.lhs + ' =',
      label: T.calcLabel(step.title),
      lang,
      decimal: DEC,
      example: calcExample(p, i, s),
      fmt: (v) => G.num(v, lang, 6),
      message: (err) => (f.type === 'expr' ? L.needExpr : G.evalMessage({ error: err, ctx }, lang)),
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
        inp.setAttribute('aria-invalid', String(r.status === 'wrong' || r.status === 'parse'));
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
    const D = G.data(p);
    for (const f of step.fields) {
      if (f.type === 'choice') st.in[f.key] = f.value;
      else if (f.type === 'expr') st.in[f.key] = D.F.gtext(f.i).replace(/\*/g, '·');
      else st.in[f.key] = G.num(f.value, lang, 6).replace('·10^', '*10^');
    }
    st.ok[step.key] = 2;
    afterStep(p, step.key);
  }

  function afterStep(p, key) {
    const m = modeOf(p);
    const st = G.stOf(p);
    const pr = G.progress(p, m);
    if (pr.done && !st.counted) {
      st.counted = true;
      const stars = G.starsFor(p, m);
      if (pr.solved || stars > 0) {
        store.stats.solved += 1;
        store.stats.stars += stars;
      } else store.stats.shown += 1;
      renderStats();
    }
    save();
    renderStrip();
    renderSteps(pr.next);
    if (views) views.update(key);
  }

  /* ============================ шаги сверх условия ============================ */
  /**
   * «Создать следующий шаг»: у задач с шагами спуска ученик может идти дальше условия — шаг T+1, T+2, …
   * (st.more, до G.MORE_MAX). Новый шаг проверяется так же, как шаги задачи, но на «решено» и звёзды не влияет.
   * Пока задача не решена, добавленный шаг ждёт своей очереди после шагов условия.
   */
  function renderMore() {
    const p = cur();
    if (!ui.more) return;
    if (!p || !(p.kind === 'steps' || p.kind === 'momentum')) {
      ui.more.hidden = true;
      return ui.more.replaceChildren();
    }
    const pr = G.progress(p, modeOf(p));
    const more = G.moreOf(p);
    const total = G.totalSteps(p);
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
    const tx = G.TX[lang] || G.TX.ru;
    const notes = [T.moreNote(tx.steps(p.T))];
    if (more) notes.push(T.moreState(more, pr.more.solved));
    if (!can) notes.push(more >= G.MORE_MAX ? T.moreMax(more) : T.moreStop);
    ui.more.hidden = false;
    ui.more.replaceChildren(H('div', { class: 'gd-more-btns' }, btns), H('small', { class: 'gd-more-note', 'aria-live': 'polite' }, notes.join(' ')));
  }
  /** Рисунок заново: путь стал длиннее или короче (масштаб берёт все точки задачи). */
  function remountViews(p, key) {
    if (!ui.viz || !MC.gdViews) return;
    if (views) views.destroy();
    views = null;
    try {
      views = MC.gdViews.mount(ui.viz, p, { lang, mode: modeOf(p) });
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
    const key = 'it' + (G.totalSteps(p) - 1);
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
    const t = G.totalSteps(p) - 1;
    const key = 'it' + t;
    const step = G.plan(p, 'guided', lang).find((s) => s.key === key);
    const touched = !!st.ok[key] || (step ? step.fields.some((f) => String(st.in[f.key] || '').trim()) : false);
    if (step) {
      for (const f of step.fields) {
        delete st.in[f.key];
        if (st.fs) delete st.fs[f.key];
      }
    }
    delete st.ok[key];
    delete st.h[key];
    if (st.seen) delete st.seen[key];
    st.more = more - 1;
    if (!st.more) delete st.more;
    save();
    renderStrip();
    remountViews(p);
    renderSteps();
    // заполненный шаг можно вернуть
    if (touched) {
      offerUndo(T.moreRemoved(t + 1), () => {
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
    if (pr.more.n) out.push(H('p', { class: 'gd-more-sum' }, T.moreSum(pr.more.n, pr.more.solved)));
    if (p.idea) out.push(H('div', { class: 'gd-idea' }, H('b', null, T.idea + '. '), mathText('span', null, p.idea)));
    if (p.kind === 'steps' || p.kind === 'momentum') {
      const rows = G.summaryRows(p, 5);
      if (rows.length) {
        const head = H('tr', null, [T.tT, T.tP, T.tF, T.tG].map((t) => mathText('th', null, t)));
        const body = rows.map((r) => H('tr', { class: r.mine ? null : 'gd-later' },
          H('td', null, String(r.t) + (r.extra ? ' · ' + T.moreRow : r.mine ? '' : ' · ' + T.later)), H('td', null, G.ptxt(r.P, lang, 4)), H('td', null, G.num(r.f, lang, 5)), H('td', null, G.num(r.g, lang, 4))));
        out.push(H('details', { class: 'gd-table', open: true }, H('summary', null, T.table), H('div', { class: 'table-wrap' }, H('table', { class: 'data' }, H('thead', null, head), H('tbody', null, body)))));
      }
    }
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
    p.st = { in: {}, ok: {}, h: {}, w: 0, counted: before.counted };
    // добавленные шаги остаются: задача по-прежнему длиннее условия, решать её снова — целиком
    if (before.more) p.st.more = before.more;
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

  /* ================================ наставник ================================ */
  function quoteFor(p) {
    const s = G.statement(p, lang);
    return { text: '$' + s.formula + '$. ' + s.task, section: T.problem(curIndex() + 1), context: '', kind: 'exercise' };
  }
  function askTutor(text) {
    const p = cur();
    if (!p) return MC.assistant.open(null);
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
          return p ? G.contextText(p, lang, modeOf(p)) : '';
        },
        topic: () => store.cur || '',
        label: () => {
          const p = cur();
          return p ? T.label(curIndex() + 1, (p.fn.name || 'f') + '(' + p.fn.args.join(', ') + ') = ' + p.fn.expr) : '';
        },
      },
    });
    MC.assistant.setTopic(store.cur || '');
    checkServer();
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
  MC.gdTrainer.app = { store, cleanSt, cleanOrder };
})(typeof window !== 'undefined' ? window : globalThis);

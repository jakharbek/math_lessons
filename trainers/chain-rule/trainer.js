/* =====================================================================================
 * Тренажёр «Цепное правило» (trainers/chain-rule) — страница-приложение курса.
 *
 * Ученик заказывает примеры у ИИ (тот же claude-server, что у наставника): выбирает уровень,
 * формат и темы, может дописать или переписать текст запроса. Ответ модели — JSON по схеме SCHEMA;
 * каждый пример проверяется численно (MC.expr): производная из ответа сверяется с разностной
 * производной функции в случайных точках. Ошибочные примеры один раз уходят модели на исправление,
 * не исправленные — отбрасываются. Без сервера — встроенный набор (bank.js).
 *
 * Решение: ответ вводится формулой (6x cos(3x^2)) и проверяется численно — подходит любая
 * равносильная запись; типичные ошибки (забыта внутренняя производная и т. п.) узнаются и объясняются.
 * Лестница подсказок: подсказки → звенья цепочки → решение. ИИ-наставник (MC.assistant) видит
 * текущий пример, эталон, черновик и попытки; у каждого примера — свой диалог.
 *
 * Чистая логика (без DOM) — MC.trainer.chainRule._pure; её проверяет tests/js/trainer.test.js.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const ID = 'chain-rule';
  const LANG = () => (MC.lang === 'en' || MC.lang === 'uz' ? MC.lang : 'ru');
  const pickL = (d, lang = LANG()) => (d && typeof d === 'object' && !Array.isArray(d) ? (d[lang] !== undefined ? d[lang] : d.ru) : d);

  /* =================================================================================
   * Тексты: интерфейс, запрос к модели, контекст наставника — на трёх языках
   * ================================================================================= */
  const STR = {
    ru: {
      title: 'Цепное правило', summary: 'Тренажёр: производная сложной функции на примерах трёх уровней; примеры составляет ИИ, ответы проверяются численно.',
      kicker: 'Тренажёр', toLesson: 'к уроку 2.4 «Цепное правило»',
      levels: [
        { name: 'Простой', desc: 'Одна композиция $f(g(x))$: внутренняя функция линейная или $x^2$. Например, $(3x+1)^5$, $\\sin 4x$, $e^{-2x}$.', prompt: 'одна композиция f(g(x)), внутренняя функция линейная или x², внешняя — степень, корень, sin, cos, eˣ или ln; без правил произведения и частного' },
        { name: 'Средний', desc: 'Нелинейная внутренняя функция, цепочка из трёх звеньев или вместе с правилом произведения: $\\sin^2 3x$, $\\ln\\cos x$, $x e^{-x^2}$.', prompt: 'нелинейная внутренняя функция или цепочка из трёх звеньев; можно в сочетании с правилом произведения; производная — не длиннее двух-трёх множителей' },
        { name: 'Сложный', desc: 'Три-четыре звена, произведения и частные, функции из машинного обучения и частные производные: $\\sqrt{\\sin e^{2x}}$, $\\sigma(wx+b)$.', prompt: 'три-четыре звена, сочетание с правилами произведения и частного, функции из машинного обучения (сигмоида, softplus, функции потерь) и частные производные функций двух переменных' },
      ],
      kinds: { derivative: 'Найти производную', value: 'Значение в точке', partial: 'Частная производная' },
      kindsPrompt: { derivative: 'найти производную', value: 'найти значение производной в точке (point — простые числа, ответ — «красивое» число)', partial: 'найти частную производную функции двух переменных (как в машинном обучении: вес w, сдвиг b)' },
      topics: { power: 'Степени и корни', trig: 'Тригонометрия', explog: 'Экспонента и логарифм', inverse: 'Обратные тригонометрические', ml: 'Из машинного обучения' },
      topicsPrompt: { power: 'степени и корни', trig: 'тригонометрические функции', explog: 'экспонента и логарифм', inverse: 'обратные тригонометрические функции', ml: 'функции из машинного обучения: сигмоида, softplus, логистическая и квадратичная потери' },
      wishChips: ['только целые коэффициенты', 'с параметром a', 'как в нейросетях', 'без тригонометрии', 'короткие ответы'],
      lLevel: 'Уровень', lKinds: 'Формат', lTopics: 'Темы', topicsAny: 'если ничего не выбрано — любые', lCount: 'Сколько', lWishes: 'Пожелания',
      wishesPh: 'Например: побольше логарифмов; функция потерь как в линейной регрессии; без дробей…',
      lPrompt: 'Текст запроса к ИИ', promptHint: 'Собирается из настроек выше. Можно дописать или переписать: модели уйдёт именно этот текст.',
      promptEdited: 'Запрос изменён вручную — настройки выше в него не попадут, пока вы не соберёте его заново.', promptRebuild: 'Собрать заново',
      lSystem: 'Что ещё получает модель: формат ответа и правила', order: 'Заказать примеры', fromBank: 'Взять из встроенного набора',
      modelLine: (m) => 'Модель: ' + m, aiSettings: 'Настройки ИИ', srvChecking: 'проверяю ИИ-сервер…', srvOnline: 'ИИ-сервер на связи', srvOffline: 'ИИ-сервер не запущен',
      busyGen: 'ИИ составляет примеры', busyCheck: 'Проверяю ответы численно…', busyFix: (n) => 'Нашлись ошибки в примерах (' + n + ') — отправляю ИИ на исправление', cancel: 'Отменить', cancelled: 'Заказ отменён.',
      done: (n) => 'Готово: ' + MC.util.plural(n, 'пример', 'примера', 'примеров') + ', ответы проверены численно.',
      dropped: (n) => ' Отброшено ' + n + ': не прошли проверку и после исправления.',
      noneValid: 'ИИ не смог составить примеры, которые проходят проверку. Попробуйте ещё раз или измените запрос.',
      offTitle: 'ИИ-сервер не запущен',
      offText: 'Примеры составляет Claude через claude-server на вашем компьютере — так же работает ИИ-наставник. Запустите сервер (инструкция — в панели наставника) или решайте примеры из встроенного набора.',
      offHow: 'Как запустить сервер', offBank: 'Встроенные примеры', forbidden: 'Сервер запущен, но не разрешает запросы с этой страницы — подробности в панели наставника.',
      badJson: 'ИИ ответил не в том формате. Попробуйте ещё раз.', genFail: (m) => 'Не получилось заказать примеры: ' + m,
      bankEmpty: 'Во встроенном наборе для этого уровня всё уже решено — закажите новые у ИИ.',
      bankAdded: (n) => 'Добавлено из встроенного набора: ' + MC.util.plural(n, 'пример', 'примера', 'примеров') + '.',
      emptyTitle: 'Примеров пока нет', emptyText: 'Выберите уровень и закажите примеры у ИИ — или начните со встроенного набора.',
      problem: (n) => 'Пример ' + n, srcAi: 'от ИИ', srcBank: 'из набора', listLabel: 'Ваши примеры',
      status: { new: 'не решён', tried: 'есть попытки', solved: 'решён', shown: 'разобран' },
      taskDeriv: (f, v) => 'Найдите производную $' + f + "'(" + v + ')$.',
      taskPartial: (f, v) => 'Найдите частную производную $\\dfrac{\\partial ' + f + '}{\\partial ' + v + '}$.',
      taskValue1: (f, v, pt) => 'Найдите значение производной $' + f + "'(" + v + ')$ в точке $' + pt + '$.',
      taskValueN: (f, v, pt) => 'Найдите значение $\\dfrac{\\partial ' + f + '}{\\partial ' + v + '}$ в точке $' + pt + '$.',
      inputPh: 'например, 15(3x+1)^4', inputPhValue: 'число: 3/4, 2sqrt(2), 0,75', check: 'Проверить', preview: 'Вы ввели:', inputLabel: 'Ваш ответ',
      keysLabel: 'Вставить в ответ', syntaxLink: 'Как вводить',
      perr: {
        empty: 'Введите ответ.', char: (c) => 'Непонятный символ «' + c + '».', number: 'Ошибка в записи числа.',
        unknown: (w, vars) => 'Неизвестное имя «' + w + '». Переменные здесь: ' + vars + '; функции — sin, cos, tan, ln, exp, sqrt и другие (см. «Как вводить»).',
        paren: 'Не хватает закрывающей скобки.', extraParen: 'Лишняя закрывающая скобка.', abs: 'Модуль не закрыт: нужна вторая «|».',
        arg: 'После имени функции нужен аргумент: sin(x).', operator: (o) => 'Знак «' + o + '» не на месте: два знака подряд или знак без числа.',
        unexpected: (t) => 'Здесь не ожидалось «' + t + '».', end: 'Выражение обрывается: в конце чего-то не хватает.',
      },
      at: (p) => ' Символ ' + (p + 1) + '.',
      needNumber: (pt) => 'Здесь нужно число: подставьте ' + pt + ' в производную и упростите.',
      correct: 'Верно!', correctNote: (n) => 'Ответ совпал с эталоном в ' + n + ' случайных точках, поэтому годится любая равносильная запись.',
      correctValue: 'Значение совпадает с верным.', approx: (v) => 'Верно с точностью до округления; точное значение — ' + v + '.',
      wrong: 'Пока неверно.', wrongAt: (pt, a, b) => 'Например, при ' + pt + ' ваш ответ даёт ' + a + ', а верный — ' + b + '.',
      wrongValue: 'Значение не совпадает с верным.',
      fbConst: 'Ответ отличается от верного постоянным множителем — проверьте коэффициенты и производные внутренних звеньев.',
      fbSign: 'Ответ отличается от верного только знаком.', fbSelf: 'Это сама функция, а не её производная.',
      fbUndefined: 'Выражение почти нигде не определено в области примера — проверьте скобки и знаки.',
      askWhy: 'Где ошибка? — спросить наставника', askWhyText: (a) => 'Мой ответ: `' + a + '`. Тренажёр говорит, что неверно. Где у меня ошибка? Готовый ответ не давайте — покажите место ошибки.',
      attempts: (n) => MC.util.plural(n, 'попытка', 'попытки', 'попыток'),
      hintBtn: (i, n) => 'Подсказка ' + i + ' из ' + n, layersBtn: 'Звенья цепочки', solutionBtn: 'Показать решение',
      solutionConfirm: 'Показать решение? Пример будет засчитан как разобранный, а не решённый.',
      hintTitle: (i) => 'Подсказка ' + i, layersTitle: 'Звенья (снаружи внутрь) и их производные', solutionTitle: 'Решение',
      tplHint1: 'Если вычислять функцию по шагам, какая операция выполняется последней? Это внешнее звено; всё, что стоит у неё внутри, — внутреннее.',
      tplHint2: 'Цепное правило: производная — произведение производных звеньев. Каждое звено дифференцируйте по его собственному аргументу, а потом подставьте звенья обратно.',
      tplLayers: 'Звенья:', tplDerivs: 'Производные звеньев:', tplChain: 'Перемножаем производные звеньев и подставляем звенья обратно:', tplValue: 'Подставляем точку:',
      askTutor: 'Спросить наставника', askTutorTitle: 'Открыть ИИ-наставника: он видит этот пример, ваш черновик и попытки',
      checkDraft: 'Проверить черновик с ИИ', checkDraftText: 'Проверьте мой черновик по шагам и укажите первую ошибку, если она есть. Ответ не подсказывайте.',
      draftEmpty: 'Черновик пуст: запишите в нём свои шаги.',
      draft: 'Черновик', draftHint: 'Пишите шаги как удобно, формулы — в $…$. Наставник видит черновик, когда вы его спрашиваете.', draftPh: 'u = 3x + 1, y = u^5, …',
      prev: 'Предыдущий', next: 'Следующий', more: 'Ещё пример этого уровня', clear: 'Очистить список',
      clearConfirm: 'Удалить все примеры и диалоги с наставником по ним? Статистика останется.',
      sSolved: 'решено', sStreak: 'серия', sBest: 'лучшая серия', sShown: 'разобрано', starsTitle: (s) => 'Оценка: ' + s + ' из 3',
      // запрос к модели
      req: (o) => [
        'Составьте ' + MC.util.plural(o.count, 'пример', 'примера', 'примеров') + ' на цепное правило (производную сложной функции).',
        'Уровень: ' + o.levelName + ' — ' + o.levelPrompt + '.',
        'Формат: ' + o.kinds + (o.kindsN > 1 ? ' (чередуйте форматы)' : '') + '.',
        'Темы: ' + (o.topics || 'любые элементарные функции') + '.',
        'Примеры должны различаться устройством: разные внешние функции и разное число звеньев.',
      ].concat(o.recent ? ['Не повторяйте функции, которые у меня уже были: ' + o.recent + '.'] : [], o.wishes ? ['Мои пожелания: ' + o.wishes] : []).join('\n'),
      repair: (list) => 'Проверка нашла ошибки в примерах:\n' + list + '\n\nИсправьте только эти примеры и верните их в том же порядке и в том же формате JSON.',
      rp: {
        parse: (field, src, msg) => field + ': не разбирается «' + src + '» (' + msg + ')',
        deriv: (pt, num, given) => 'answer.expr не равен производной fn.expr: при ' + pt + ' численная производная ≈ ' + num + ', а answer.expr даёт ' + given,
        domain: 'на отрезках vars функция или ответ почти нигде не определены — возьмите отрезки внутри области определения',
        vars: 'vars должен перечислять все переменные из fn.args, у каждой min < max', wrt: 'wrt должна быть одной из переменных fn.args',
        point: 'для kind = value point должен задавать числа для всех переменных fn.args', pointVal: 'в точке point производная не определена или бесконечна',
        empty: 'пустое поле', name: 'имена переменных — одна латинская буква (можно с цифрой), не e',
      },
      // контекст наставника
      ctxNone: 'Примеров пока нет: ученик выбирает уровень и заказывает примеры.',
      ctxHead: (n, total, level, kind, src) => 'Открыт пример ' + n + ' из ' + total + ' (уровень: ' + level + '; формат: ' + kind + '; ' + src + ').',
      ctxStatement: 'Условие:', ctxRef: 'Эталон — только для наставника, ученику не раскрывать без прямой просьбы:', ctxAnswer: 'Ответ:', ctxValue: 'Значение:',
      ctxLayers: 'Звенья и их производные:', ctxSolution: 'Решение:', ctxMistakes: 'Типичные ошибки (неверные ответы):',
      ctxStudent: 'Ученик:', ctxStatus: (st, a, h) => 'статус — ' + st + '; ' + 'попыток: ' + a + '; открыто подсказок: ' + h,
      ctxLast: (inp, res) => 'последний ответ: ' + inp + ' — ' + res, ctxDraft: 'Черновик ученика:', ctxShownSol: 'Ученик уже открыл решение.',
      resOk: 'верно', resBad: 'неверно', label: (n, f) => 'пример ' + n + ': ' + f,
    },
    en: {
      title: 'The chain rule', summary: 'Practice: derivatives of composite functions at three levels; the AI writes the problems, answers are checked numerically.',
      kicker: 'Practice', toLesson: 'for lesson 2.4 “The chain rule”',
      levels: [
        { name: 'Easy', desc: 'One composition $f(g(x))$ with a linear or $x^2$ inner function. For example, $(3x+1)^5$, $\\sin 4x$, $e^{-2x}$.', prompt: 'one composition f(g(x)), the inner function is linear or x², the outer one is a power, a root, sin, cos, eˣ or ln; no product or quotient rules' },
        { name: 'Medium', desc: 'A nonlinear inner function, a chain of three links or together with the product rule: $\\sin^2 3x$, $\\ln\\cos x$, $x e^{-x^2}$.', prompt: 'a nonlinear inner function or a chain of three links; may be combined with the product rule; the derivative has at most two or three factors' },
        { name: 'Hard', desc: 'Three or four links, products and quotients, functions from machine learning and partial derivatives: $\\sqrt{\\sin e^{2x}}$, $\\sigma(wx+b)$.', prompt: 'three or four links, combined with the product and quotient rules, functions from machine learning (sigmoid, softplus, loss functions) and partial derivatives of functions of two variables' },
      ],
      kinds: { derivative: 'Find the derivative', value: 'Value at a point', partial: 'Partial derivative' },
      kindsPrompt: { derivative: 'find the derivative', value: 'find the value of the derivative at a point (point holds simple numbers, the answer is a “nice” number)', partial: 'find a partial derivative of a function of two variables (as in machine learning: weight w, bias b)' },
      topics: { power: 'Powers and roots', trig: 'Trigonometry', explog: 'Exponential and logarithm', inverse: 'Inverse trigonometric', ml: 'From machine learning' },
      topicsPrompt: { power: 'powers and roots', trig: 'trigonometric functions', explog: 'the exponential and the logarithm', inverse: 'inverse trigonometric functions', ml: 'functions from machine learning: sigmoid, softplus, logistic and squared losses' },
      wishChips: ['integer coefficients only', 'with a parameter a', 'like in neural networks', 'no trigonometry', 'short answers'],
      lLevel: 'Level', lKinds: 'Format', lTopics: 'Topics', topicsAny: 'if none is selected, any', lCount: 'How many', lWishes: 'Wishes',
      wishesPh: 'For example: more logarithms; a loss function as in linear regression; no fractions…',
      lPrompt: 'Request text for the AI', promptHint: 'Built from the settings above. You can add to it or rewrite it: exactly this text goes to the model.',
      promptEdited: 'The request was edited by hand: the settings above are not applied until you rebuild it.', promptRebuild: 'Rebuild',
      lSystem: 'What else the model gets: the answer format and rules', order: 'Order problems', fromBank: 'Take from the built-in set',
      modelLine: (m) => 'Model: ' + m, aiSettings: 'AI settings', srvChecking: 'checking the AI server…', srvOnline: 'The AI server is up', srvOffline: 'The AI server is not running',
      busyGen: 'The AI is writing problems', busyCheck: 'Checking the answers numerically…', busyFix: (n) => 'Found mistakes in ' + n + ' problem(s); sending them back to the AI to fix', cancel: 'Cancel', cancelled: 'The order was cancelled.',
      done: (n) => 'Done: ' + n + (n === 1 ? ' problem' : ' problems') + ', answers checked numerically.',
      dropped: (n) => ' Dropped ' + n + ': failed the check even after fixing.',
      noneValid: 'The AI could not write problems that pass the check. Try again or change the request.',
      offTitle: 'The AI server is not running',
      offText: 'Problems are written by Claude through claude-server on your computer, the same way the AI tutor works. Start the server (instructions are in the tutor panel) or solve problems from the built-in set.',
      offHow: 'How to start the server', offBank: 'Built-in problems', forbidden: 'The server is running but does not allow requests from this page; see the tutor panel for details.',
      badJson: 'The AI answered in a wrong format. Try again.', genFail: (m) => 'Could not order problems: ' + m,
      bankEmpty: 'Everything at this level in the built-in set is solved; order new problems from the AI.',
      bankAdded: (n) => 'Added from the built-in set: ' + n + (n === 1 ? ' problem.' : ' problems.'),
      emptyTitle: 'No problems yet', emptyText: 'Choose a level and order problems from the AI, or start with the built-in set.',
      problem: (n) => 'Problem ' + n, srcAi: 'by AI', srcBank: 'built-in', listLabel: 'Your problems',
      status: { new: 'not solved', tried: 'attempted', solved: 'solved', shown: 'solution viewed' },
      taskDeriv: (f, v) => 'Find the derivative $' + f + "'(" + v + ')$.',
      taskPartial: (f, v) => 'Find the partial derivative $\\dfrac{\\partial ' + f + '}{\\partial ' + v + '}$.',
      taskValue1: (f, v, pt) => 'Find the value of the derivative $' + f + "'(" + v + ')$ at $' + pt + '$.',
      taskValueN: (f, v, pt) => 'Find the value of $\\dfrac{\\partial ' + f + '}{\\partial ' + v + '}$ at the point $' + pt + '$.',
      inputPh: 'e.g. 15(3x+1)^4', inputPhValue: 'a number: 3/4, 2sqrt(2), 0.75', check: 'Check', preview: 'You entered:', inputLabel: 'Your answer',
      keysLabel: 'Insert into the answer', syntaxLink: 'How to type',
      perr: {
        empty: 'Enter an answer.', char: (c) => 'Unknown character “' + c + '”.', number: 'A number is written incorrectly.',
        unknown: (w, vars) => 'Unknown name “' + w + '”. Variables here: ' + vars + '; functions: sin, cos, tan, ln, exp, sqrt and others (see “How to type”).',
        paren: 'A closing parenthesis is missing.', extraParen: 'An extra closing parenthesis.', abs: 'The absolute value is not closed: a second “|” is needed.',
        arg: 'A function name needs an argument: sin(x).', operator: (o) => 'The sign “' + o + '” is out of place: two signs in a row or a sign without a number.',
        unexpected: (t) => '“' + t + '” was not expected here.', end: 'The expression breaks off: something is missing at the end.',
      },
      at: (p) => ' Character ' + (p + 1) + '.',
      needNumber: (pt) => 'A number is needed here: substitute ' + pt + ' into the derivative and simplify.',
      correct: 'Correct!', correctNote: (n) => 'Your answer matched the reference at ' + n + ' random points, so any equivalent form is fine.',
      correctValue: 'The value matches.', approx: (v) => 'Correct up to rounding; the exact value is ' + v + '.',
      wrong: 'Not yet correct.', wrongAt: (pt, a, b) => 'For example, at ' + pt + ' your answer gives ' + a + ', while the correct one gives ' + b + '.',
      wrongValue: 'The value does not match.',
      fbConst: 'Your answer differs from the correct one by a constant factor: check the coefficients and the derivatives of the inner links.',
      fbSign: 'Your answer differs from the correct one only in sign.', fbSelf: 'This is the function itself, not its derivative.',
      fbUndefined: 'The expression is undefined almost everywhere in the problem’s domain: check the parentheses and signs.',
      askWhy: 'Where is the mistake? Ask the tutor', askWhyText: (a) => 'My answer: `' + a + '`. The practice page says it is wrong. Where is my mistake? Do not give me the answer; point to the mistake.',
      attempts: (n) => n + (n === 1 ? ' attempt' : ' attempts'),
      hintBtn: (i, n) => 'Hint ' + i + ' of ' + n, layersBtn: 'Links of the chain', solutionBtn: 'Show the solution',
      solutionConfirm: 'Show the solution? The problem will count as viewed, not solved.',
      hintTitle: (i) => 'Hint ' + i, layersTitle: 'Links (outside in) and their derivatives', solutionTitle: 'Solution',
      tplHint1: 'If you computed the function step by step, which operation would come last? That is the outer link; everything inside it is the inner part.',
      tplHint2: 'The chain rule: the derivative is the product of the links’ derivatives. Differentiate each link with respect to its own argument, then substitute the links back.',
      tplLayers: 'Links:', tplDerivs: 'Derivatives of the links:', tplChain: 'Multiply the links’ derivatives and substitute the links back:', tplValue: 'Substitute the point:',
      askTutor: 'Ask the tutor', askTutorTitle: 'Open the AI tutor: it sees this problem, your scratch work and attempts',
      checkDraft: 'Check my scratch work with AI', checkDraftText: 'Check my scratch work step by step and point out the first mistake, if there is one. Do not give away the answer.',
      draftEmpty: 'The scratch pad is empty: write your steps there.',
      draft: 'Scratch pad', draftHint: 'Write your steps any way you like, formulas in $…$. The tutor sees them when you ask.', draftPh: 'u = 3x + 1, y = u^5, …',
      prev: 'Previous', next: 'Next', more: 'One more at this level', clear: 'Clear the list',
      clearConfirm: 'Delete all problems and the tutor chats about them? Your statistics stay.',
      sSolved: 'solved', sStreak: 'streak', sBest: 'best streak', sShown: 'viewed', starsTitle: (s) => 'Score: ' + s + ' of 3',
      req: (o) => [
        'Write ' + o.count + (o.count === 1 ? ' problem' : ' problems') + ' on the chain rule (the derivative of a composite function).',
        'Level: ' + o.levelName + ': ' + o.levelPrompt + '.',
        'Format: ' + o.kinds + (o.kindsN > 1 ? ' (alternate the formats)' : '') + '.',
        'Topics: ' + (o.topics || 'any elementary functions') + '.',
        'The problems should differ in structure: different outer functions and different numbers of links.',
      ].concat(o.recent ? ['Do not repeat functions I already had: ' + o.recent + '.'] : [], o.wishes ? ['My wishes: ' + o.wishes] : []).join('\n'),
      repair: (list) => 'The check found mistakes in these problems:\n' + list + '\n\nFix only these problems and return them in the same order and the same JSON format.',
      rp: {
        parse: (field, src, msg) => field + ': cannot parse “' + src + '” (' + msg + ')',
        deriv: (pt, num, given) => 'answer.expr is not the derivative of fn.expr: at ' + pt + ' the numeric derivative is ≈ ' + num + ', while answer.expr gives ' + given,
        domain: 'on the vars intervals the function or the answer is undefined almost everywhere; choose intervals inside the domain',
        vars: 'vars must list every variable of fn.args, each with min < max', wrt: 'wrt must be one of the variables in fn.args',
        point: 'for kind = value, point must give numbers for all variables of fn.args', pointVal: 'the derivative is undefined or infinite at point',
        empty: 'empty field', name: 'variable names are one Latin letter (optionally with a digit), not e',
      },
      ctxNone: 'No problems yet: the student is choosing a level and ordering problems.',
      ctxHead: (n, total, level, kind, src) => 'Problem ' + n + ' of ' + total + ' is open (level: ' + level + '; format: ' + kind + '; ' + src + ').',
      ctxStatement: 'Problem:', ctxRef: 'Reference, for the tutor only; do not reveal it unless the student asks directly:', ctxAnswer: 'Answer:', ctxValue: 'Value:',
      ctxLayers: 'Links and their derivatives:', ctxSolution: 'Solution:', ctxMistakes: 'Typical mistakes (wrong answers):',
      ctxStudent: 'Student:', ctxStatus: (st, a, h) => 'status: ' + st + '; attempts: ' + a + '; hints opened: ' + h,
      ctxLast: (inp, res) => 'last answer: ' + inp + ', ' + res, ctxDraft: 'Student’s scratch work:', ctxShownSol: 'The student has already opened the solution.',
      resOk: 'correct', resBad: 'wrong', label: (n, f) => 'problem ' + n + ': ' + f,
    },
    uz: {
      title: 'Zanjir qoidasi', summary: 'Mashq: uch darajadagi misollarda murakkab funksiya hosilasi; misollarni AI tuzadi, javoblar sonli tekshiriladi.',
      kicker: 'Mashq', toLesson: '2.4-dars «Zanjir qoidasi» uchun',
      levels: [
        { name: 'Oddiy', desc: 'Bitta kompozitsiya $f(g(x))$: ichki funksiya chiziqli yoki $x^2$. Masalan, $(3x+1)^5$, $\\sin 4x$, $e^{-2x}$.', prompt: 'bitta kompozitsiya f(g(x)), ichki funksiya chiziqli yoki x², tashqi funksiya — daraja, ildiz, sin, cos, eˣ yoki ln; ko‘paytma va bo‘linma qoidalarisiz' },
        { name: 'O‘rta', desc: 'Chiziqli bo‘lmagan ichki funksiya, uch bo‘g‘inli zanjir yoki ko‘paytma qoidasi bilan birga: $\\sin^2 3x$, $\\ln\\cos x$, $x e^{-x^2}$.', prompt: 'chiziqli bo‘lmagan ichki funksiya yoki uch bo‘g‘inli zanjir; ko‘paytma qoidasi bilan birga bo‘lishi mumkin; hosila ikki-uch ko‘paytuvchidan uzun emas' },
        { name: 'Murakkab', desc: 'Uch-to‘rt bo‘g‘in, ko‘paytma va bo‘linmalar, mashinaviy o‘qitish funksiyalari va xususiy hosilalar: $\\sqrt{\\sin e^{2x}}$, $\\sigma(wx+b)$.', prompt: 'uch-to‘rt bo‘g‘in, ko‘paytma va bo‘linma qoidalari bilan birga, mashinaviy o‘qitish funksiyalari (sigmoida, softplus, yo‘qotish funksiyalari) va ikki o‘zgaruvchili funksiyalarning xususiy hosilalari' },
      ],
      kinds: { derivative: 'Hosilani topish', value: 'Nuqtadagi qiymat', partial: 'Xususiy hosila' },
      kindsPrompt: { derivative: 'hosilani topish', value: 'nuqtadagi hosila qiymatini topish (point — oddiy sonlar, javob — «chiroyli» son)', partial: 'ikki o‘zgaruvchili funksiyaning xususiy hosilasini topish (mashinaviy o‘qitishdagidek: vazn w, siljish b)' },
      topics: { power: 'Darajalar va ildizlar', trig: 'Trigonometriya', explog: 'Eksponenta va logarifm', inverse: 'Teskari trigonometrik', ml: 'Mashinaviy o‘qitishdan' },
      topicsPrompt: { power: 'darajalar va ildizlar', trig: 'trigonometrik funksiyalar', explog: 'eksponenta va logarifm', inverse: 'teskari trigonometrik funksiyalar', ml: 'mashinaviy o‘qitish funksiyalari: sigmoida, softplus, logistik va kvadratik yo‘qotishlar' },
      wishChips: ['faqat butun koeffitsiyentlar', 'a parametri bilan', 'neyron tarmoqlardagidek', 'trigonometriyasiz', 'qisqa javoblar'],
      lLevel: 'Daraja', lKinds: 'Format', lTopics: 'Mavzular', topicsAny: 'hech narsa tanlanmasa — istalgan', lCount: 'Nechta', lWishes: 'Istaklar',
      wishesPh: 'Masalan: ko‘proq logarifmlar; chiziqli regressiyadagidek yo‘qotish funksiyasi; kasrlarsiz…',
      lPrompt: 'AI ga so‘rov matni', promptHint: 'Yuqoridagi sozlamalardan yig‘iladi. Uni to‘ldirish yoki qayta yozish mumkin: modelga aynan shu matn yuboriladi.',
      promptEdited: 'So‘rov qo‘lda o‘zgartirilgan — uni qayta yig‘maguningizcha yuqoridagi sozlamalar unga tushmaydi.', promptRebuild: 'Qayta yig‘ish',
      lSystem: 'Model yana nimani oladi: javob formati va qoidalar', order: 'Misollar buyurtma qilish', fromBank: 'Ichki to‘plamdan olish',
      modelLine: (m) => 'Model: ' + m, aiSettings: 'AI sozlamalari', srvChecking: 'AI-server tekshirilmoqda…', srvOnline: 'AI-server aloqada', srvOffline: 'AI-server ishga tushirilmagan',
      busyGen: 'AI misollar tuzmoqda', busyCheck: 'Javoblar sonli tekshirilmoqda…', busyFix: (n) => 'Misollarda xatolar topildi (' + n + ') — tuzatish uchun AI ga yuborilmoqda', cancel: 'Bekor qilish', cancelled: 'Buyurtma bekor qilindi.',
      done: (n) => 'Tayyor: ' + n + ' ta misol, javoblar sonli tekshirildi.',
      dropped: (n) => ' ' + n + ' tasi tashlab yuborildi: tuzatishdan keyin ham tekshiruvdan o‘tmadi.',
      noneValid: 'AI tekshiruvdan o‘tadigan misollar tuza olmadi. Yana urinib ko‘ring yoki so‘rovni o‘zgartiring.',
      offTitle: 'AI-server ishga tushirilmagan',
      offText: 'Misollarni kompyuteringizdagi claude-server orqali Claude tuzadi — AI-ustoz ham shunday ishlaydi. Serverni ishga tushiring (yo‘riqnoma — ustoz panelida) yoki ichki to‘plamdagi misollarni yeching.',
      offHow: 'Serverni qanday ishga tushirish', offBank: 'Ichki misollar', forbidden: 'Server ishlayapti, lekin bu sahifadan so‘rovlarga ruxsat bermaydi — batafsil ustoz panelida.',
      badJson: 'AI noto‘g‘ri formatda javob berdi. Yana urinib ko‘ring.', genFail: (m) => 'Misollarni buyurtma qilib bo‘lmadi: ' + m,
      bankEmpty: 'Ichki to‘plamda bu daraja bo‘yicha hammasi yechilgan — AI dan yangilarini buyurtma qiling.',
      bankAdded: (n) => 'Ichki to‘plamdan qo‘shildi: ' + n + ' ta misol.',
      emptyTitle: 'Hozircha misollar yo‘q', emptyText: 'Darajani tanlang va AI dan misollar buyurtma qiling — yoki ichki to‘plamdan boshlang.',
      problem: (n) => n + '-misol', srcAi: 'AI dan', srcBank: 'to‘plamdan', listLabel: 'Misollaringiz',
      status: { new: 'yechilmagan', tried: 'urinishlar bor', solved: 'yechilgan', shown: 'yechim ko‘rilgan' },
      taskDeriv: (f, v) => '$' + f + "'(" + v + ')$ hosilani toping.',
      taskPartial: (f, v) => '$\\dfrac{\\partial ' + f + '}{\\partial ' + v + '}$ xususiy hosilani toping.',
      taskValue1: (f, v, pt) => '$' + pt + '$ nuqtada $' + f + "'(" + v + ')$ hosila qiymatini toping.',
      taskValueN: (f, v, pt) => '$' + pt + '$ nuqtada $\\dfrac{\\partial ' + f + '}{\\partial ' + v + '}$ qiymatini toping.',
      inputPh: 'masalan, 15(3x+1)^4', inputPhValue: 'son: 3/4, 2sqrt(2), 0,75', check: 'Tekshirish', preview: 'Siz kiritdingiz:', inputLabel: 'Javobingiz',
      keysLabel: 'Javobga qo‘yish', syntaxLink: 'Qanday kiritish',
      perr: {
        empty: 'Javobni kiriting.', char: (c) => 'Tushunarsiz belgi «' + c + '».', number: 'Son yozuvida xato.',
        unknown: (w, vars) => 'Noma’lum nom «' + w + '». Bu yerdagi o‘zgaruvchilar: ' + vars + '; funksiyalar — sin, cos, tan, ln, exp, sqrt va boshqalar («Qanday kiritish»ga qarang).',
        paren: 'Yopuvchi qavs yetishmaydi.', extraParen: 'Ortiqcha yopuvchi qavs.', abs: 'Modul yopilmagan: ikkinchi «|» kerak.',
        arg: 'Funksiya nomidan keyin argument kerak: sin(x).', operator: (o) => '«' + o + '» belgisi o‘z joyida emas: ketma-ket ikki belgi yoki sonsiz belgi.',
        unexpected: (t) => 'Bu yerda «' + t + '» kutilmagan edi.', end: 'Ifoda uzilib qolgan: oxirida nimadir yetishmaydi.',
      },
      at: (p) => ' ' + (p + 1) + '-belgi.',
      needNumber: (pt) => 'Bu yerda son kerak: hosilaga ' + pt + ' ni qo‘ying va soddalashtiring.',
      correct: 'To‘g‘ri!', correctNote: (n) => 'Javob namuna bilan ' + n + ' ta tasodifiy nuqtada mos keldi, shuning uchun istalgan teng kuchli yozuv to‘g‘ri.',
      correctValue: 'Qiymat to‘g‘ri.', approx: (v) => 'Yaxlitlash aniqligida to‘g‘ri; aniq qiymat — ' + v + '.',
      wrong: 'Hozircha noto‘g‘ri.', wrongAt: (pt, a, b) => 'Masalan, ' + pt + ' da javobingiz ' + a + ' beradi, to‘g‘risi esa — ' + b + '.',
      wrongValue: 'Qiymat to‘g‘ri qiymatga mos kelmaydi.',
      fbConst: 'Javob to‘g‘risidan o‘zgarmas ko‘paytuvchiga farq qiladi — koeffitsiyentlarni va ichki bo‘g‘inlar hosilalarini tekshiring.',
      fbSign: 'Javob to‘g‘risidan faqat ishorasi bilan farq qiladi.', fbSelf: 'Bu funksiyaning o‘zi, uning hosilasi emas.',
      fbUndefined: 'Ifoda misol sohasida deyarli hech qayerda aniqlanmagan — qavslar va ishoralarni tekshiring.',
      askWhy: 'Xato qayerda? — ustozdan so‘rash', askWhyText: (a) => 'Mening javobim: `' + a + '`. Mashq noto‘g‘ri deyapti. Xatom qayerda? Tayyor javobni bermang — xato joyini ko‘rsating.',
      attempts: (n) => n + ' ta urinish',
      hintBtn: (i, n) => 'Maslahat ' + i + '/' + n, layersBtn: 'Zanjir bo‘g‘inlari', solutionBtn: 'Yechimni ko‘rsatish',
      solutionConfirm: 'Yechim ko‘rsatilsinmi? Misol yechilgan emas, ko‘rib chiqilgan deb hisoblanadi.',
      hintTitle: (i) => 'Maslahat ' + i, layersTitle: 'Bo‘g‘inlar (tashqaridan ichkariga) va ularning hosilalari', solutionTitle: 'Yechim',
      tplHint1: 'Funksiyani qadamma-qadam hisoblasangiz, qaysi amal oxirida bajariladi? Bu tashqi bo‘g‘in; uning ichidagi hamma narsa — ichki qism.',
      tplHint2: 'Zanjir qoidasi: hosila — bo‘g‘inlar hosilalarining ko‘paytmasi. Har bir bo‘g‘inni o‘z argumenti bo‘yicha differensiallang, so‘ng bo‘g‘inlarni qaytadan qo‘ying.',
      tplLayers: 'Bo‘g‘inlar:', tplDerivs: 'Bo‘g‘inlar hosilalari:', tplChain: 'Bo‘g‘inlar hosilalarini ko‘paytiramiz va bo‘g‘inlarni qaytadan qo‘yamiz:', tplValue: 'Nuqtani qo‘yamiz:',
      askTutor: 'Ustozdan so‘rash', askTutorTitle: 'AI-ustozni ochish: u bu misolni, qoralamangizni va urinishlaringizni ko‘radi',
      checkDraft: 'Qoralamani AI bilan tekshirish', checkDraftText: 'Qoralamamni qadamma-qadam tekshiring va birinchi xatoni ko‘rsating, agar bo‘lsa. Javobni aytmang.',
      draftEmpty: 'Qoralama bo‘sh: qadamlaringizni unga yozing.',
      draft: 'Qoralama', draftHint: 'Qadamlarni o‘zingizga qulay yozing, formulalar — $…$ ichida. Ustoz qoralamani siz so‘raganingizda ko‘radi.', draftPh: 'u = 3x + 1, y = u^5, …',
      prev: 'Oldingi', next: 'Keyingi', more: 'Shu darajadan yana bitta', clear: 'Ro‘yxatni tozalash',
      clearConfirm: 'Barcha misollar va ular bo‘yicha ustoz bilan suhbatlar o‘chirilsinmi? Statistika saqlanadi.',
      sSolved: 'yechildi', sStreak: 'ketma-ket', sBest: 'eng yaxshi seriya', sShown: 'ko‘rib chiqildi', starsTitle: (s) => 'Baho: 3 dan ' + s,
      req: (o) => [
        'Zanjir qoidasiga (murakkab funksiya hosilasiga) ' + o.count + ' ta misol tuzing.',
        'Daraja: ' + o.levelName + ' — ' + o.levelPrompt + '.',
        'Format: ' + o.kinds + (o.kindsN > 1 ? ' (formatlarni almashtirib turing)' : '') + '.',
        'Mavzular: ' + (o.topics || 'istalgan elementar funksiyalar') + '.',
        'Misollar tuzilishi bilan farq qilsin: turli tashqi funksiyalar va turli sondagi bo‘g‘inlar.',
      ].concat(o.recent ? ['Menda bo‘lgan funksiyalarni takrorlamang: ' + o.recent + '.'] : [], o.wishes ? ['Mening istaklarim: ' + o.wishes] : []).join('\n'),
      repair: (list) => 'Tekshiruv misollarda xatolar topdi:\n' + list + '\n\nFaqat shu misollarni tuzating va ularni o‘sha tartibda, o‘sha JSON formatida qaytaring.',
      rp: {
        parse: (field, src, msg) => field + ': «' + src + '» tahlil qilinmaydi (' + msg + ')',
        deriv: (pt, num, given) => 'answer.expr fn.expr ning hosilasiga teng emas: ' + pt + ' da sonli hosila ≈ ' + num + ', answer.expr esa ' + given + ' beradi',
        domain: 'vars kesmalarida funksiya yoki javob deyarli hech qayerda aniqlanmagan — kesmalarni aniqlanish sohasi ichidan oling',
        vars: 'vars fn.args dagi barcha o‘zgaruvchilarni sanashi kerak, har birida min < max', wrt: 'wrt fn.args dagi o‘zgaruvchilardan biri bo‘lishi kerak',
        point: 'kind = value uchun point fn.args dagi barcha o‘zgaruvchilarga son berishi kerak', pointVal: 'point nuqtada hosila aniqlanmagan yoki cheksiz',
        empty: 'bo‘sh maydon', name: 'o‘zgaruvchi nomlari — bitta lotin harfi (raqam bilan bo‘lishi mumkin), e emas',
      },
      ctxNone: 'Hozircha misollar yo‘q: o‘quvchi darajani tanlayapti va misollar buyurtma qilyapti.',
      ctxHead: (n, total, level, kind, src) => total + ' tadan ' + n + '-misol ochiq (daraja: ' + level + '; format: ' + kind + '; ' + src + ').',
      ctxStatement: 'Shart:', ctxRef: 'Namuna — faqat ustoz uchun, o‘quvchi to‘g‘ridan-to‘g‘ri so‘ramaguncha oshkor qilinmasin:', ctxAnswer: 'Javob:', ctxValue: 'Qiymat:',
      ctxLayers: 'Bo‘g‘inlar va ularning hosilalari:', ctxSolution: 'Yechim:', ctxMistakes: 'Odatiy xatolar (noto‘g‘ri javoblar):',
      ctxStudent: 'O‘quvchi:', ctxStatus: (st, a, h) => 'holat — ' + st + '; urinishlar: ' + a + '; ochilgan maslahatlar: ' + h,
      ctxLast: (inp, res) => 'oxirgi javob: ' + inp + ' — ' + res, ctxDraft: 'O‘quvchining qoralamasi:', ctxShownSol: 'O‘quvchi yechimni allaqachon ochgan.',
      resOk: 'to‘g‘ri', resBad: 'noto‘g‘ri', label: (n, f) => n + '-misol: ' + f,
    },
  };

  /** Тексты типичных ошибок встроенного набора (code → текст). */
  const MISTAKES = {
    ru: {
      inner: 'Забыта производная внутреннего звена: после производной внешней функции нужно умножить на производную того, что у неё внутри.',
      stop: 'Продифференцировано только внешнее звено — цепочка оборвана на первом шаге.',
      sign: 'Ошибка в знаке: проверьте производную косинуса и минусы во внутренних звеньях.',
      power: 'Степень после дифференцирования должна уменьшиться на единицу: $(u^n)\' = n\\,u^{n-1}\\,u\'$.',
      expPower: 'К показательной функции степенное правило не применяется: $(e^u)\' = e^u \\cdot u\'$.',
      product: 'Здесь произведение: сначала правило произведения $(uv)\' = u\'v + uv\'$, а цепное правило — внутри множителя.',
      argument: 'Производную внешней функции нужно взять от внутреннего звена: подставьте $u$, а не $x$.',
      wrongVar: 'Это производная по другой переменной: в частной производной остальные переменные — постоянные.',
    },
    en: {
      inner: 'The derivative of the inner link is missing: after the outer derivative, multiply by the derivative of what is inside it.',
      stop: 'Only the outer link was differentiated: the chain stops at the first step.',
      sign: 'A sign mistake: check the derivative of cosine and the minus signs in the inner links.',
      power: 'After differentiation the power must drop by one: $(u^n)\' = n\\,u^{n-1}\\,u\'$.',
      expPower: 'The power rule does not apply to an exponential: $(e^u)\' = e^u \\cdot u\'$.',
      product: 'This is a product: first the product rule $(uv)\' = u\'v + uv\'$, and the chain rule inside a factor.',
      argument: 'Evaluate the outer derivative at the inner link: substitute $u$, not $x$.',
      wrongVar: 'This is the derivative with respect to the other variable: in a partial derivative the other variables are constants.',
    },
    uz: {
      inner: 'Ichki bo‘g‘in hosilasi unutilgan: tashqi funksiya hosilasidan keyin uning ichidagi ifoda hosilasiga ko‘paytirish kerak.',
      stop: 'Faqat tashqi bo‘g‘in differensiallangan — zanjir birinchi qadamda uzilgan.',
      sign: 'Ishorada xato: kosinus hosilasini va ichki bo‘g‘inlardagi minuslarni tekshiring.',
      power: 'Differensiallashdan keyin daraja bittaga kamayishi kerak: $(u^n)\' = n\\,u^{n-1}\\,u\'$.',
      expPower: 'Ko‘rsatkichli funksiyaga daraja qoidasi qo‘llanmaydi: $(e^u)\' = e^u \\cdot u\'$.',
      product: 'Bu yerda ko‘paytma: avval ko‘paytma qoidasi $(uv)\' = u\'v + uv\'$, zanjir qoidasi esa ko‘paytuvchi ichida.',
      argument: 'Tashqi funksiya hosilasini ichki bo‘g‘indan olish kerak: $x$ ni emas, $u$ ni qo‘ying.',
      wrongVar: 'Bu boshqa o‘zgaruvchi bo‘yicha hosila: xususiy hosilada qolgan o‘zgaruvchilar o‘zgarmas.',
    },
  };

  /* =================================================================================
   * Запрос к модели: правила (system) и JSON-схема ответа
   * ================================================================================= */
  const SYSTEM = {
    ru: [
      'Вы составляете упражнения для тренажёра «Цепное правило» курса «Математика по косточкам» (математика для машинного обучения). Ответ — строго JSON по схеме, без текста вокруг.',
      '',
      'Поля каждого примера:',
      '- level — 1, 2 или 3 (простой, средний, сложный); kind — derivative (найти производную), value (значение производной в точке) или partial (частная производная функции двух переменных).',
      '- title — короткое название приёма, 3–6 слов, без ответа.',
      '- fn: name — имя функции (f, g, h, L…); args — её переменные по порядку (одна латинская буква, можно с цифрой; не e); tex — правая часть в LaTeX без «f(x) =»; expr — та же правая часть в синтаксисе тренажёра.',
      '- wrt — переменная, по которой дифференцируем; для derivative — единственная переменная из args.',
      '- vars — для КАЖДОЙ переменной из args: name, min, max — отрезок внутри области определения, где функция и производная конечны и не огромны (ответ проверяется в случайных точках этих отрезков). Для ln, корней и дробей отступите от особых точек.',
      '- point — только для value: значения всех переменных из args (value — число, tex — запись числа в LaTeX, например \\dfrac{\\pi}{4}); в остальных примерах — пустой список.',
      '- answer: tex — производная по wrt (для value — формула производной до подстановки), expr — она же в синтаксисе тренажёра. Упростите разумно, но верность важнее краткости.',
      '- layers — звенья цепочки снаружи внутрь: tex — звено («y = u^5», «u = 3x+1»), dtex — его производная («\\dfrac{dy}{du} = 5u^4»). При правиле произведения или частного — звенья множителя-композиции.',
      '- hints — 2–3 подсказки по нарастающей, каждая — один шаг, без готового ответа; Markdown, формулы в $…$.',
      '- solution — полное решение по шагам; Markdown, формулы в $…$ и $$…$$; в конце — ответ (для value — и значение).',
      '- mistakes — 1–3 типичные ошибки: expr — НЕВЕРНЫЙ ответ, к которому ведёт ошибка (в синтаксисе тренажёра), text — одно предложение, в чём ошибка, на «вы».',
      '- note — пустая строка или короткое пояснение к условию (например, что $\\sigma(z) = \\dfrac{1}{1+e^{-z}}$).',
      '',
      'Синтаксис тренажёра (expr): числа, переменные, + - * / ^ и круглые скобки; умножение — явно *; аргумент функции — всегда в скобках; функции sin cos tan cot arcsin arccos arctan sinh cosh tanh exp ln sqrt abs sigma (логистическая) softplus; константы pi и e; степень функции — (sin(x))^2. Пример: 6*x*cos(3*x^2).',
      '',
      'Требования: производная обязана быть верной — тренажёр проверит её численно, ошибочный пример вернётся на исправление. Числа в условиях — небольшие целые, иногда простые дроби. Примеры одного заказа различаются устройством. Все тексты — на русском языке, обращение на «вы», десятичная запятая.',
    ].join('\n'),
    en: [
      'You write exercises for the “Chain rule” practice page of the course “Math, bone by bone” (mathematics for machine learning). Answer strictly with JSON that follows the schema, with no text around it.',
      '',
      'Fields of each problem:',
      '- level is 1, 2 or 3 (easy, medium, hard); kind is derivative (find the derivative), value (the derivative’s value at a point) or partial (a partial derivative of a function of two variables).',
      '- title: a short name of the technique, 3–6 words, without the answer.',
      '- fn: name is the function’s name (f, g, h, L…); args are its variables in order (one Latin letter, optionally with a digit; not e); tex is the right-hand side in LaTeX without “f(x) =”; expr is the same right-hand side in the practice syntax.',
      '- wrt is the variable of differentiation; for derivative it is the only variable in args.',
      '- vars: for EVERY variable in args give name, min, max, an interval inside the domain where the function and its derivative are finite and not huge (the answer is checked at random points of these intervals). For ln, roots and fractions keep away from singular points.',
      '- point: only for value, the values of all variables in args (value is a number, tex is the number in LaTeX, e.g. \\dfrac{\\pi}{4}); an empty list for other problems.',
      '- answer: tex is the derivative with respect to wrt (for value, the derivative’s formula before substitution); expr is the same in the practice syntax. Simplify sensibly, but correctness matters more than brevity.',
      '- layers: the links of the chain from outside in: tex is the link (“y = u^5”, “u = 3x+1”), dtex is its derivative (“\\dfrac{dy}{du} = 5u^4”). With the product or quotient rule, give the links of the composite factor.',
      '- hints: 2–3 progressive hints, one step each, without the final answer; Markdown, formulas in $…$.',
      '- solution: a full step-by-step solution; Markdown, formulas in $…$ and $$…$$; end with the answer (and the value for value problems).',
      '- mistakes: 1–3 typical mistakes: expr is the WRONG answer the mistake leads to (in the practice syntax), text is one sentence explaining the mistake, addressed to the student.',
      '- note: an empty string or a short remark on the problem (for example, that $\\sigma(z) = \\dfrac{1}{1+e^{-z}}$).',
      '',
      'Practice syntax (expr): numbers, variables, + - * / ^ and parentheses; multiplication is written explicitly with *; a function argument is always in parentheses; functions sin cos tan cot arcsin arccos arctan sinh cosh tanh exp ln sqrt abs sigma (logistic) softplus; constants pi and e; a power of a function is (sin(x))^2. Example: 6*x*cos(3*x^2).',
      '',
      'Requirements: the derivative must be correct; the page checks it numerically and a wrong problem is sent back for fixing. Numbers in the problems are small integers, sometimes simple fractions. Problems of one order differ in structure. All texts are in English, with a decimal point.',
    ].join('\n'),
    uz: [
      'Siz «Matematika: mayda detallarigacha» kursining (mashinaviy o‘qitish uchun matematika) «Zanjir qoidasi» mashqi uchun topshiriqlar tuzasiz. Javob — qat’iy sxema bo‘yicha JSON, atrofida matnsiz.',
      '',
      'Har bir misol maydonlari:',
      '- level — 1, 2 yoki 3 (oddiy, o‘rta, murakkab); kind — derivative (hosilani topish), value (nuqtadagi hosila qiymati) yoki partial (ikki o‘zgaruvchili funksiyaning xususiy hosilasi).',
      '- title — usulning qisqa nomi, 3–6 so‘z, javobsiz.',
      '- fn: name — funksiya nomi (f, g, h, L…); args — uning o‘zgaruvchilari tartib bilan (bitta lotin harfi, raqam bilan bo‘lishi mumkin; e emas); tex — o‘ng tomoni LaTeX da, «f(x) =»siz; expr — o‘sha o‘ng tomon mashq sintaksisida.',
      '- wrt — differensiallanadigan o‘zgaruvchi; derivative uchun — args dagi yagona o‘zgaruvchi.',
      '- vars — args dagi HAR BIR o‘zgaruvchi uchun: name, min, max — aniqlanish sohasi ichidagi kesma, unda funksiya va hosila chekli va juda katta emas (javob shu kesmalarning tasodifiy nuqtalarida tekshiriladi). ln, ildiz va kasrlarda maxsus nuqtalardan uzoqlashing.',
      '- point — faqat value uchun: args dagi barcha o‘zgaruvchilar qiymatlari (value — son, tex — sonning LaTeX yozuvi, masalan \\dfrac{\\pi}{4}); boshqa misollarda — bo‘sh ro‘yxat.',
      '- answer: tex — wrt bo‘yicha hosila (value uchun — qo‘yishdan oldingi hosila formulasi), expr — uning o‘zi mashq sintaksisida. Oqilona soddalashtiring, lekin to‘g‘rilik qisqalikdan muhimroq.',
      '- layers — zanjir bo‘g‘inlari tashqaridan ichkariga: tex — bo‘g‘in («y = u^5», «u = 3x+1»), dtex — uning hosilasi («\\dfrac{dy}{du} = 5u^4»). Ko‘paytma yoki bo‘linma qoidasida — kompozitsiya-ko‘paytuvchining bo‘g‘inlari.',
      '- hints — 2–3 ta ortib boruvchi maslahat, har biri bitta qadam, tayyor javobsiz; Markdown, formulalar $…$ ichida.',
      '- solution — qadamma-qadam to‘liq yechim; Markdown, formulalar $…$ va $$…$$ ichida; oxirida — javob (value uchun — qiymat ham).',
      '- mistakes — 1–3 ta odatiy xato: expr — xato olib keladigan NOTO‘G‘RI javob (mashq sintaksisida), text — xato nimada ekanini tushuntiruvchi bitta gap, «siz» deb.',
      '- note — bo‘sh satr yoki shartga qisqa izoh (masalan, $\\sigma(z) = \\dfrac{1}{1+e^{-z}}$ ekani).',
      '',
      'Mashq sintaksisi (expr): sonlar, o‘zgaruvchilar, + - * / ^ va qavslar; ko‘paytirish — aniq * bilan; funksiya argumenti — har doim qavs ichida; funksiyalar sin cos tan cot arcsin arccos arctan sinh cosh tanh exp ln sqrt abs sigma (logistik) softplus; konstantalar pi va e; funksiya darajasi — (sin(x))^2. Misol: 6*x*cos(3*x^2).',
      '',
      'Talablar: hosila albatta to‘g‘ri bo‘lishi kerak — mashq uni sonli tekshiradi, xato misol tuzatishga qaytariladi. Shartlardagi sonlar — kichik butun sonlar, ba’zan oddiy kasrlar. Bitta buyurtmadagi misollar tuzilishi bilan farq qiladi. Barcha matnlar — o‘zbek tilida (lotin yozuvida), «siz» deb murojaat, o‘nli vergul.',
    ].join('\n'),
  };

  const str = { type: 'string' };
  const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
  /** JSON-схема ответа модели (claude-server → claude -p --json-schema). */
  const SCHEMA = obj({
    problems: {
      type: 'array',
      items: obj({
        level: { type: 'integer', enum: [1, 2, 3] },
        kind: { type: 'string', enum: ['derivative', 'value', 'partial'] },
        title: str,
        note: str,
        fn: obj({ name: str, args: { type: 'array', items: str }, tex: str, expr: str }),
        wrt: str,
        vars: { type: 'array', items: obj({ name: str, min: { type: 'number' }, max: { type: 'number' } }) },
        point: { type: 'array', items: obj({ name: str, value: { type: 'number' }, tex: str }) },
        answer: obj({ tex: str, expr: str }),
        layers: { type: 'array', items: obj({ tex: str, dtex: str }) },
        hints: { type: 'array', items: str },
        solution: str,
        mistakes: { type: 'array', items: obj({ expr: str, text: str }) },
      }),
    },
  });

  /* =================================================================================
   * Чистая логика
   * ================================================================================= */
  const E = () => MC.expr;
  const KINDS = ['derivative', 'value', 'partial'];
  const TOPICS = ['power', 'trig', 'explog', 'inverse', 'ml'];
  const COUNTS = [1, 3, 5];
  const DEFAULT_ORDER = { level: 1, kinds: ['derivative'], topics: [], count: 3, wishes: '', custom: null };
  const S = (lang) => STR[lang] || STR.ru;

  const fmtNum = (x, lang, digits = 4) => {
    const prev = MC.lang;
    if (lang) MC.lang = lang;
    try {
      return MC.util && MC.util.fmt ? MC.util.fmt(x, digits) : String(Number(x.toFixed(digits)));
    } finally {
      MC.lang = prev;
    }
  };
  /** «x = 0,73» или «(x; y) = (0,73; 1,2)» — для сообщений. */
  function pointText(p, names, lang) {
    if (names.length === 1) return names[0] + ' = ' + fmtNum(p[names[0]], lang, 3);
    const sep = lang === 'en' ? ', ' : '; ';
    return '(' + names.join(sep) + ') = (' + names.map((n) => fmtNum(p[n], lang, 3)).join(sep) + ')';
  }

  /** Разобрать ответ модели: JSON (возможно, в блоке ```json) → {problems: [...]}. */
  function parseJson(text) {
    let s = String(text || '').trim();
    const fence = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(s);
    if (fence) s = fence[1];
    if (!s.startsWith('{') && !s.startsWith('[')) {
      const a = s.indexOf('{');
      const b = s.lastIndexOf('}');
      if (a >= 0 && b > a) s = s.slice(a, b + 1);
    }
    const j = JSON.parse(s);
    if (Array.isArray(j)) return { problems: j };
    if (!j || !Array.isArray(j.problems)) throw new Error('no problems');
    return j;
  }

  const clean = (s, max = 4000) => String(s == null ? '' : s).replace(/\u0000/g, '').trim().slice(0, max);
  const cleanTex = (s) => clean(s, 600).replace(/\$/g, '');
  const VAR_RE = /^[a-zA-Z][0-9]?$/;

  /** Сообщение об ошибке разбора выражения — для модели (repair) и для ученика. */
  function parseMessage(err, lang, vars) {
    const P = S(lang).perr;
    const f = P[err.code];
    const text = typeof f === 'function' ? f(err.extra, (vars || []).join(', ')) : f || err.code;
    return text + (err.pos > 0 && err.code !== 'empty' ? S(lang).at(err.pos) : '');
  }

  /**
   * Проверить и привести пример к рабочему виду. raw — пример от ИИ или из набора.
   * Ответ: {ok, problem, errors: [строки для модели]}. Пример годен, если выражения разбираются,
   * производная answer.expr численно совпадает с производной fn.expr, область задана разумно.
   */
  function validate(raw, lang = 'ru', opts = {}) {
    const R = S(lang).rp;
    const errors = [];
    const p = raw || {};
    const fn = p.fn || {};
    const args = Array.isArray(fn.args) ? fn.args.map((a) => clean(a, 8)).filter(Boolean) : [];
    const kind = KINDS.includes(p.kind) ? p.kind : args.length > 1 ? 'partial' : 'derivative';
    const level = [1, 2, 3].includes(Number(p.level)) ? Number(p.level) : 2;
    const wrt = clean(p.wrt, 8) || args[0];
    if (!args.length || args.some((a) => !VAR_RE.test(a) || a === 'e')) errors.push('fn.args: ' + R.name);
    if (!args.includes(wrt)) errors.push('wrt: ' + R.wrt);
    // отрезки
    const ranges = {};
    const vars = Array.isArray(p.vars) ? p.vars : [];
    for (const a of args) {
      const v = vars.find((x) => x && x.name === a);
      const lo = v ? Number(v.min) : NaN;
      const hi = v ? Number(v.max) : NaN;
      if (!Number.isFinite(lo) || !Number.isFinite(hi) || !(lo < hi)) {
        errors.push('vars: ' + R.vars);
        break;
      }
      ranges[a] = [lo, hi];
    }
    // выражения
    const cf = fn.expr ? E().compile(fn.expr, args) : null;
    const ca = p.answer && p.answer.expr ? E().compile(p.answer.expr, args) : null;
    if (!cf) errors.push('fn.expr: ' + R.empty);
    else if (!cf.ok) errors.push(R.parse('fn.expr', clean(fn.expr, 200), parseMessage(cf.error, lang, args)));
    if (!ca) errors.push('answer.expr: ' + R.empty);
    else if (!ca.ok) errors.push(R.parse('answer.expr', clean(p.answer.expr, 200), parseMessage(ca.error, lang, args)));
    if (!fn.tex) errors.push('fn.tex: ' + R.empty);
    if (!p.answer || !p.answer.tex) errors.push('answer.tex: ' + R.empty);

    let value = null;
    let point = [];
    if (!errors.length) {
      const chk = E().checkDerivative(cf.eval, ca.eval, wrt, ranges, { seed: E().seedOf(fn.expr + '|' + p.answer.expr) });
      if (chk.undefinedDomain) errors.push(R.domain);
      else if (!chk.ok) errors.push(R.deriv(pointText(chk.at.point, args, lang), fmtNum(chk.at.numeric, lang, 5), fmtNum(chk.at.given, lang, 5)));
      if (kind === 'value') {
        const pts = Array.isArray(p.point) ? p.point : [];
        const scope = {};
        for (const a of args) {
          const it = pts.find((x) => x && x.name === a);
          let v = it ? it.value : NaN;
          if (typeof v === 'string') {
            const c = E().compile(v, []);
            v = c.ok ? c.eval({}) : NaN;
          }
          v = Number(v);
          if (!Number.isFinite(v)) {
            errors.push('point: ' + R.point);
            break;
          }
          scope[a] = v;
          point.push({ name: a, value: v, tex: cleanTex(it.tex) || fmtNum(v, lang, 4) });
        }
        if (point.length === args.length) {
          value = ca.eval(scope);
          const num = E().derivative(cf.eval, scope, wrt);
          if (!E().finite(value) || (E().finite(num) && !E().close(num, value, 1e-4))) errors.push('point: ' + R.pointVal);
        }
      }
    }
    if (errors.length) return { ok: false, errors };

    // типичные ошибки: только разбираемые и действительно неверные
    const mistakes = (Array.isArray(p.mistakes) ? p.mistakes : [])
      .map((m) => ({ expr: clean(m && m.expr, 300), text: clean(m && m.text, 400), code: m && m.code }))
      .filter((m) => {
        if (!m.expr) return false;
        const c = E().compile(m.expr, args);
        if (!c.ok) return false;
        const same = E().equivalent(c.eval, ca.eval, ranges, { n: 8, minValid: 3 });
        return !same.ok && !same.undefinedDomain;
      })
      .slice(0, 4);

    const problem = {
      id: opts.id || 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36),
      source: opts.source || 'ai',
      key: p.key || undefined,
      level,
      kind,
      title: clean(pickL(p.title, lang), 120),
      note: clean(pickL(p.note, lang), 600),
      fn: { name: clean(fn.name, 4) || 'f', args, tex: cleanTex(fn.tex), expr: clean(fn.expr, 400) },
      wrt,
      vars: args.map((a) => ({ name: a, min: ranges[a][0], max: ranges[a][1] })),
      point,
      value,
      answer: { tex: cleanTex(p.answer.tex), expr: clean(p.answer.expr, 400) },
      layers: (Array.isArray(p.layers) ? p.layers : []).filter((l) => l && l.tex).slice(0, 6).map((l) => ({ tex: cleanTex(l.tex), dtex: cleanTex(l.dtex) })),
      hints: (Array.isArray(p.hints) ? p.hints : []).map((h) => clean(pickL(h, lang), 1200)).filter(Boolean).slice(0, 4),
      solution: clean(pickL(p.solution, lang), 6000),
      mistakes: mistakes.map((m) => ({ expr: m.expr, text: m.text || (m.code && (MISTAKES[lang] || MISTAKES.ru)[m.code]) || '' })),
      at: opts.at || Date.now(),
    };
    return { ok: true, problem, errors: [] };
  }

  /** Текст запроса (то, что ученик может править) из настроек заказа. */
  function buildRequest(order, lang = 'ru', recent = []) {
    const L = S(lang);
    const o = Object.assign({}, DEFAULT_ORDER, order || {});
    const lv = L.levels[(o.level || 1) - 1] || L.levels[0];
    const kinds = (o.kinds && o.kinds.length ? o.kinds : ['derivative']).filter((k) => KINDS.includes(k));
    const topics = (o.topics || []).filter((t) => TOPICS.includes(t));
    return L.req({
      count: o.count || 3,
      levelName: lv.name.toLowerCase(),
      levelPrompt: lv.prompt,
      kinds: kinds.map((k) => L.kindsPrompt[k]).join('; '),
      kindsN: kinds.length,
      topics: topics.map((t) => L.topicsPrompt[t]).join(', '),
      recent: recent.slice(0, 12).join('; '),
      wishes: clean(o.wishes, 1500),
    });
  }

  /** Сообщения для модели: правила + текст запроса (+ при исправлении — прошлый ответ и список ошибок). */
  function messagesFor(request, lang = 'ru', repair) {
    const msgs = [
      { role: 'system', content: SYSTEM[lang] || SYSTEM.ru },
      { role: 'user', content: request },
    ];
    if (repair) {
      msgs.push({ role: 'assistant', content: repair.previous });
      msgs.push({ role: 'user', content: S(lang).repair(repair.list) });
    }
    return msgs;
  }

  /**
   * Проверить ответ ученика. Ответ:
   * {status: 'parse' | 'needNumber' | 'correct' | 'approx' | 'wrong', message?, tex?, tested?, at?, mistake?, hint?}
   *   hint: 'const' (постоянный множитель), 'sign', 'self' (сама функция), 'undefined'.
   */
  function checkAnswer(problem, input, lang = 'ru') {
    const L = S(lang);
    const args = problem.fn.args;
    const ranges = {};
    problem.vars.forEach((v) => (ranges[v.name] = [v.min, v.max]));
    const src = String(input || '').trim();
    if (!src) return { status: 'parse', message: L.perr.empty };
    const c = E().compile(src, args);
    if (!c.ok) return { status: 'parse', message: parseMessage(c.error, lang, args), error: c.error };
    const decimal = lang === 'en' ? '.' : ',';
    const tex = c.tex(decimal);
    const answer = E().compile(problem.answer.expr, args);

    if (problem.kind === 'value') {
      if (c.vars.length) return { status: 'needNumber', tex, message: L.needNumber(problem.point.map((q) => q.name + ' = ' + fmtNum(q.value, lang, 4)).join(', ')) };
      const v = c.eval({});
      const exact = problem.value;
      if (E().close(v, exact, 1e-6)) return { status: 'correct', tex };
      // приближённая десятичная запись: 1,06 вместо 3√2/4
      if (/^-?\d*[.,]\d+$/.test(src.replace(/\s/g, '').replace('−', '-')) && Math.abs(v - exact) <= 0.006 * Math.max(1, Math.abs(exact))) return { status: 'approx', tex, exact };
      const mistake = problem.mistakes.find((m) => {
        const mc = E().compile(m.expr, args);
        if (!mc.ok) return false;
        const scope = {};
        problem.point.forEach((q) => (scope[q.name] = q.value));
        return E().close(mc.eval(scope), v, 1e-6);
      });
      return { status: 'wrong', tex, mistake, valueWrong: true };
    }

    const eq = E().equivalent(c.eval, answer.eval, ranges, { n: 10, seed: 101 });
    if (eq.ok) return { status: 'correct', tex, tested: eq.tested };
    if (eq.undefinedDomain) {
      return { status: 'wrong', tex, hint: 'undefined' };
    }
    const res = { status: 'wrong', tex, at: eq.at };
    for (const m of problem.mistakes) {
      const mc = E().compile(m.expr, args);
      if (mc.ok && E().equivalent(c.eval, mc.eval, ranges, { n: 8, seed: 5 }).ok) {
        res.mistake = m;
        return res;
      }
    }
    const fself = E().compile(problem.fn.expr, args);
    if (E().equivalent(c.eval, fself.eval, ranges, { n: 6, seed: 3 }).ok) res.hint = 'self';
    else if (E().equivalent((p) => -c.eval(p), answer.eval, ranges, { n: 6, seed: 3 }).ok) res.hint = 'sign';
    else {
      // постоянный множитель: отношение одно и то же во всех точках
      const pts = E().samplePoints(ranges, 16, 9);
      let k = null;
      let same = 0;
      for (const p of pts) {
        const a = c.eval(p);
        const b = answer.eval(p);
        if (!E().finite(a) || !E().finite(b) || Math.abs(b) < 1e-9) continue;
        const r = a / b;
        if (k === null) k = r;
        else if (E().close(r, k, 1e-6)) same++;
        else {
          same = -1;
          break;
        }
      }
      if (same >= 3 && k !== null && !E().close(k, 1, 1e-6)) res.hint = 'const';
    }
    return res;
  }

  /** Оценка за пример: 3 — с первой попытки без подсказок; решение показано — 0. */
  function starsFor(st) {
    if (!st || st.status !== 'solved') return 0;
    return Math.max(1, 3 - (st.hints || 0) - (st.layers ? 1 : 0) - (st.wrong > 0 ? 1 : 0));
  }

  /** TeX левой части ответа: f'(x) =, ∂L/∂w =, f'(2) =. */
  function answerLhs(p, lang) {
    const n = p.fn.name;
    const multi = p.fn.args.length > 1;
    const d = multi || p.kind === 'partial' ? '\\dfrac{\\partial ' + n + '}{\\partial ' + p.wrt + '}' : n + "'";
    if (p.kind === 'value') {
      const sep = lang === 'en' ? ',\\,' : ';\\,';
      const at = p.point.map((q) => q.tex).join(sep);
      return (multi ? d + '\\left(' + at + '\\right)' : n + "'\\left(" + at + '\\right)') + ' =';
    }
    return (multi || p.kind === 'partial' ? d : d + '(' + p.wrt + ')') + ' =';
  }

  /** Условие: «f(x) = …» и формулировка задания (с $…$). */
  function statement(p, lang) {
    const L = S(lang);
    const n = p.fn.name;
    const lhs = n + '(' + p.fn.args.join(', ') + ')';
    let task;
    const sep = lang === 'en' ? ', ' : '; ';
    if (p.kind === 'value') {
      const pt = p.point.length === 1 ? p.point[0].name + ' = ' + p.point[0].tex : '(' + p.point.map((q) => q.name).join(sep) + ') = (' + p.point.map((q) => q.tex).join(sep) + ')';
      task = p.fn.args.length > 1 ? L.taskValueN(n, p.wrt, pt) : L.taskValue1(n, p.wrt, pt);
    } else if (p.kind === 'partial' || p.fn.args.length > 1) task = L.taskPartial(n, p.wrt);
    else task = L.taskDeriv(n, p.wrt);
    return { formula: lhs + ' = ' + p.fn.tex, task };
  }

  /** Решение по шаблону (встроенный набор и примеры без solution): звенья → производные → ответ. */
  function templateSolution(p, lang) {
    const L = S(lang);
    const lines = [];
    if (p.layers.length) {
      lines.push('**' + L.tplLayers + '** ' + p.layers.map((l) => '$' + l.tex + '$').join(', ') + '.');
      lines.push('**' + L.tplDerivs + '** ' + p.layers.map((l) => '$' + l.dtex + '$').join(', ') + '.');
    }
    lines.push(L.tplChain);
    lines.push('$$' + answerLhs(Object.assign({}, p, { kind: p.kind === 'value' ? 'derivative' : p.kind }), lang) + ' ' + p.answer.tex + '$$');
    if (p.kind === 'value') lines.push(L.tplValue + ' $' + answerLhs(p, lang) + ' ' + fmtNum(p.value, lang, 4).replace(',', '{,}').replace('−', '-') + '$.');
    return lines.join('\n\n');
  }

  const hintsOf = (p, lang) => (p.hints && p.hints.length ? p.hints : [S(lang).tplHint1, S(lang).tplHint2]);

  /** Контекст для ИИ-наставника: пример, эталон, состояние ученика. */
  function contextText(list, cur, lang = 'ru') {
    const L = S(lang);
    const i = list.findIndex((p) => p.id === cur);
    if (i < 0) return L.ctxNone;
    const p = list[i];
    const st = p.st || {};
    const s = statement(p, lang);
    const lines = [
      L.ctxHead(i + 1, list.length, L.levels[p.level - 1].name, L.kinds[p.kind], p.source === 'bank' ? L.srcBank : L.srcAi) + (p.title ? ' «' + p.title + '»' : ''),
      L.ctxStatement + ' $' + s.formula + '$. ' + s.task + (p.note ? ' ' + p.note : ''),
      '',
      L.ctxRef,
      L.ctxAnswer + ' $' + answerLhs(Object.assign({}, p, { kind: p.kind === 'value' ? 'derivative' : p.kind }), lang) + ' ' + p.answer.tex + '$' + (p.kind === 'value' ? '; ' + L.ctxValue + ' ' + fmtNum(p.value, lang, 6) : ''),
    ];
    if (p.layers.length) lines.push(L.ctxLayers + ' ' + p.layers.map((l) => '$' + l.tex + '$ → $' + l.dtex + '$').join('; '));
    if (p.solution) lines.push(L.ctxSolution + '\n' + p.solution.slice(0, 1800));
    if (p.mistakes.length) lines.push(L.ctxMistakes + ' ' + p.mistakes.map((m) => '`' + m.expr + '`' + (m.text ? ' — ' + m.text : '')).join('; '));
    lines.push('', L.ctxStudent + ' ' + L.ctxStatus(L.status[st.status || 'new'], st.attempts || 0, (st.hints || 0) + (st.layers ? 1 : 0)));
    if (st.last) lines.push(L.ctxLast('`' + st.last.input + '`', st.last.ok ? L.resOk : L.resBad));
    if (st.solution) lines.push(L.ctxShownSol);
    if (st.draft && st.draft.trim()) lines.push(L.ctxDraft + '\n"""\n' + st.draft.trim().slice(0, 1500) + '\n"""');
    return lines.join('\n');
  }

  /** Встроенный набор на языке страницы: проверенные примеры. */
  function bankProblems(lang = 'ru') {
    const raw = (MC.trainerBank && MC.trainerBank[ID]) || [];
    return raw.map((b) => validate(b, lang, { source: 'bank', id: 'b-' + b.key })).filter((r) => r.ok).map((r) => r.problem);
  }

  const pure = { STR, MISTAKES, SYSTEM, SCHEMA, KINDS, TOPICS, DEFAULT_ORDER, parseJson, validate, buildRequest, messagesFor, checkAnswer, starsFor, answerLhs, statement, templateSolution, hintsOf, contextText, bankProblems, parseMessage };
  MC.trainer = MC.trainer || {};
  MC.trainer.chainRule = { _pure: pure };
  if (!root.document) return; // Node.js (тесты): только чистая логика

  /* =================================================================================
   * Браузер
   * ================================================================================= */
  const doc = root.document;
  const H = MC.h;
  const icon = (n, c) => MC.ui.icon(n, c);
  const lang = LANG();
  const T = S(lang);
  const STORE = 'trainer:' + ID + (lang === 'ru' ? '' : ':' + lang);
  const MAX_PROBLEMS = 40;

  const store = Object.assign({ problems: [], cur: null, order: Object.assign({}, DEFAULT_ORDER), stats: { solved: { 1: 0, 2: 0, 3: 0 }, shown: 0, streak: 0, best: 0 } }, MC.storage.get(STORE, {}) || {});
  store.order = Object.assign({}, DEFAULT_ORDER, store.order || {});
  store.problems = (store.problems || []).filter((p) => p && p.fn && p.answer && p.id);
  const save = () => MC.storage.set(STORE, store);

  const ui = {}; // узлы интерфейса
  const state = { busy: false, abort: null, online: null };
  const cur = () => store.problems.find((p) => p.id === store.cur) || null;
  const curIndex = () => store.problems.findIndex((p) => p.id === store.cur);
  const stOf = (p) => p.st || (p.st = { status: 'new', attempts: 0, wrong: 0, hints: 0, layers: false, solution: false, draft: '', input: '' });

  /** Узел с текстом, где $…$ станут формулами (текст — через textNode: безопасно для данных ИИ). */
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

  /* --------------------------------- шапка и герой -------------------------------- */
  function heroBlock() {
    const r = MC.page.rootPath();
    const lesson = MC.course.byId('2.4');
    const toLesson = lesson && lesson.presentation && lang === 'ru' ? H('a', { href: r + lesson.presentation }, T.toLesson) : H('a', { href: MC.course.home(r) + '#part-II' }, T.toLesson);
    const hero = doc.querySelector('.trainer-hero');
    const kicker = H('span', { class: 'kicker rise' }, H('span', null, T.kicker), H('i', null, '·'), toLesson);
    hero.prepend(kicker);
    ui.stats = H('div', { class: 'tr-stats rise', 'aria-live': 'polite' });
    hero.appendChild(ui.stats);
    renderStats();
  }

  function renderStats() {
    const s = store.stats;
    const total = (s.solved[1] || 0) + (s.solved[2] || 0) + (s.solved[3] || 0);
    const cell = (n, label, cls) => H('div', { class: 'tr-stat' + (cls ? ' ' + cls : '') }, H('b', null, String(n)), H('span', null, label));
    ui.stats.replaceChildren(
      cell(total, T.sSolved),
      ...[1, 2, 3].map((l) => cell(s.solved[l] || 0, T.levels[l - 1].name.toLowerCase(), 'lv')),
      cell(s.streak || 0, T.sStreak),
      cell(s.best || 0, T.sBest)
    );
  }

  /* --------------------------------- заказ примеров ------------------------------- */
  function chip(label, pressed, onclick, attrs = {}) {
    const b = H('button', Object.assign({ type: 'button', class: 'tr-chip', 'aria-pressed': String(!!pressed) }, attrs), label);
    b.addEventListener('click', onclick);
    return b;
  }

  function orderBlock() {
    const host = doc.getElementById('tr-order');
    const o = store.order;
    const row = (label, ...controls) => H('div', { class: 'tr-row' }, H('span', { class: 'tr-label' }, label), H('div', { class: 'tr-ctl' }, ...controls));

    // уровень — три карточки (как радиокнопки)
    const levels = H('div', { class: 'tr-levels', role: 'radiogroup', 'aria-label': T.lLevel });
    const levelBtns = T.levels.map((lv, i) => {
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

    const kinds = KINDS.map((k) => chip(T.kinds[k], o.kinds.includes(k), (e) => {
      const on = !o.kinds.includes(k);
      if (!on && o.kinds.length === 1) return; // хотя бы один формат
      o.kinds = on ? o.kinds.concat(k) : o.kinds.filter((x) => x !== k);
      e.currentTarget.setAttribute('aria-pressed', String(on));
      onOrderChange();
    }));
    const topics = TOPICS.map((t) => chip(T.topics[t], o.topics.includes(t), (e) => {
      const on = !o.topics.includes(t);
      o.topics = on ? o.topics.concat(t) : o.topics.filter((x) => x !== t);
      e.currentTarget.setAttribute('aria-pressed', String(on));
      onOrderChange();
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
      ui.wishes.value = v ? v.replace(/[.;,]?$/, '; ') + w : w;
      o.wishes = ui.wishes.value;
      onOrderChange();
    }, { class: 'tr-chip ghosty' })));

    // полный текст запроса — можно править
    ui.prompt = H('textarea', { class: 'tr-text mono', rows: '7', spellcheck: 'false', 'aria-label': T.lPrompt, maxlength: '6000' });
    ui.promptNote = H('p', { class: 'tr-note-small' }, T.promptHint);
    const rebuild = H('button', { type: 'button', class: 'tr-link' }, icon('reset'), T.promptRebuild);
    rebuild.addEventListener('click', () => {
      o.custom = null;
      syncPrompt();
      save();
    });
    ui.rebuild = rebuild;
    ui.prompt.addEventListener('input', () => {
      o.custom = ui.prompt.value;
      syncPrompt(true);
      save();
    });
    const sys = H('details', { class: 'tr-sys' }, H('summary', null, T.lSystem), H('pre', { class: 'tr-sys-text' }, SYSTEM[lang]));
    const promptBox = H('details', { class: 'tr-prompt', open: o.custom ? true : null },
      H('summary', null, icon('settings'), T.lPrompt),
      H('div', { class: 'tr-prompt-body' }, ui.promptNote, ui.prompt, H('div', { class: 'tr-prompt-foot' }, rebuild), sys));

    ui.orderBtn = MC.ui.button(T.order, { kind: 'primary', icon: 'spark' });
    ui.orderBtn.addEventListener('click', () => orderAI());
    ui.bankBtn = MC.ui.button(T.fromBank, {});
    ui.bankBtn.addEventListener('click', () => fromBank());
    ui.server = H('span', { class: 'tr-server', 'data-status': 'checking' }, H('i', { class: 'dot', 'aria-hidden': 'true' }), H('span', { class: 'txt' }, T.srvChecking));
    const settings = H('button', { type: 'button', class: 'tr-link' }, icon('settings'), T.aiSettings);
    settings.addEventListener('click', () => MC.assistant.openSettings());
    ui.model = H('span', { class: 'tr-model' });

    host.append(
      H('div', { class: 'tr-card' },
        row(T.lLevel, levels),
        row(T.lKinds, H('div', { class: 'tr-chips' }, kinds)),
        row(T.lTopics, H('div', { class: 'tr-chips' }, topics), H('small', { class: 'tr-note-small' }, T.topicsAny)),
        row(T.lCount, counts),
        row(T.lWishes, ui.wishes, wishChips),
        promptBox,
        H('div', { class: 'tr-actions' }, ui.orderBtn, ui.bankBtn),
        H('div', { class: 'tr-meta' }, ui.server, ui.model, settings)
      )
    );
    syncPrompt();
  }

  /** Список уже бывших функций — чтобы ИИ не повторялся. */
  const recentFns = () => store.problems.slice(-12).map((p) => p.fn.expr);

  function syncPrompt(fromUser) {
    const o = store.order;
    if (!fromUser) ui.prompt.value = o.custom != null ? o.custom : buildRequest(o, lang, recentFns());
    const edited = o.custom != null;
    ui.promptNote.textContent = edited ? T.promptEdited : T.promptHint;
    ui.promptNote.classList.toggle('warn', edited);
    ui.rebuild.hidden = !edited;
  }

  function onOrderChange() {
    syncPrompt();
    save();
  }

  function updateModelLine() {
    const s = MC.assistant.settings ? MC.assistant.settings() : {};
    ui.model.textContent = T.modelLine(s.model || 'sonnet');
  }

  async function checkServer() {
    ui.server.dataset.status = 'checking';
    ui.server.querySelector('.txt').textContent = T.srvChecking;
    updateModelLine();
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

  /* --------------------------------- заказ: ИИ ------------------------------------ */
  function setBusy(on) {
    state.busy = on;
    ui.orderBtn.disabled = on;
    ui.bankBtn.disabled = on;
    if (ui.moreBtn) ui.moreBtn.disabled = on;
  }

  /** Карточка «ИИ работает»: шаг, секундомер, «Отменить». */
  function busyCard() {
    const label = H('span', { class: 'tr-busy-label' }, T.busyGen);
    const time = H('span', { class: 'tr-busy-time' }, '0 s');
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

  async function orderAI(override) {
    if (state.busy) return;
    const o = Object.assign({}, store.order, override || {});
    const request = override ? buildRequest(o, lang, recentFns()) : ui.prompt.value.trim() || buildRequest(o, lang, recentFns());
    ui.msg.hidden = true;
    const r = await checkServer();
    if (!r.online) return offlineCard(o);
    setBusy(true);
    const busy = busyCard();
    ui.msg.replaceChildren(busy.card);
    ui.msg.hidden = false;
    ui.msg.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    state.abort = new AbortController();
    const opts = { jsonSchema: SCHEMA, signal: state.abort.signal };
    try {
      let text = await MC.assistant.complete(messagesFor(request, lang), opts);
      busy.step(T.busyCheck);
      let raw = parseJson(text).problems;
      let results = raw.map((p) => validate(p, lang));
      const bad = results.map((r, i) => ({ r, i })).filter((x) => !x.r.ok);
      let dropped = 0;
      if (bad.length) {
        busy.step(T.busyFix(bad.length));
        const list = bad.map((x) => T.problem(x.i + 1) + ': ' + x.r.errors.join('; ')).join('\n');
        try {
          const fixedText = await MC.assistant.complete(messagesFor(request, lang, { previous: text, list }), opts);
          const fixed = parseJson(fixedText).problems.map((p) => validate(p, lang));
          bad.forEach((x, k) => {
            if (fixed[k] && fixed[k].ok) results[x.i] = fixed[k];
          });
        } catch (e) {
          if (e.name === 'AbortError') throw e;
        }
        dropped = results.filter((r) => !r.ok).length;
      }
      const good = results.filter((r) => r.ok).map((r) => r.problem);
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
    const how = MC.ui.button(T.offHow, { small: true, icon: 'spark' });
    how.addEventListener('click', () => MC.assistant.open(null));
    const bank = MC.ui.button(T.offBank, { small: true, kind: 'primary' });
    bank.addEventListener('click', () => fromBank(o));
    showMessage('off', H('div', { class: 'tr-off' }, H('strong', null, T.offTitle), H('p', null, state.forbidden ? T.forbidden : T.offText), H('div', { class: 'tr-actions' }, bank, how)));
  }

  /* --------------------------------- заказ: встроенный набор ---------------------- */
  function fromBank(override) {
    const o = Object.assign({}, store.order, override || {});
    const have = new Set(store.problems.map((p) => p.key).filter(Boolean));
    const all = bankProblems(lang).filter((p) => p.level === o.level);
    let pool = all.filter((p) => !have.has(p.key) && o.kinds.includes(p.kind));
    if (pool.length < o.count) pool = pool.concat(all.filter((p) => !have.has(p.key) && !pool.includes(p)));
    if (!pool.length) return showMessage('muted', H('span', null, T.bankEmpty));
    // перемешать (порядок встроенных примеров — не важен)
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const picked = pool.slice(0, o.count).map((p) => Object.assign({}, p, { id: 'b' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), at: Date.now() }));
    addProblems(picked);
    showMessage('ok', icon('check'), H('span', null, T.bankAdded(picked.length)));
  }

  function addProblems(list) {
    store.problems = store.problems.concat(list);
    while (store.problems.length > MAX_PROBLEMS) {
      const old = store.problems.shift();
      MC.assistant.forgetTopic(old.id);
    }
    store.cur = list[0].id;
    save();
    renderSolve(true);
  }

  /* --------------------------------- решение -------------------------------------- */
  function solveBlock() {
    const host = doc.getElementById('tr-solve');
    ui.msg = H('div', { class: 'tr-msg-host', hidden: true });
    ui.strip = H('nav', { class: 'tr-strip', 'aria-label': T.listLabel });
    ui.problem = H('div', { class: 'tr-problem-host' });
    host.append(ui.msg, ui.strip, ui.problem);
    renderSolve();
  }

  function renderStrip() {
    const list = store.problems;
    ui.strip.hidden = !list.length;
    ui.strip.replaceChildren(
      H('div', { class: 'tr-pills' }, list.map((p, i) => {
        const st = stOf(p);
        const b = H('button', {
          type: 'button', class: 'tr-pill', 'data-status': st.status, 'data-level': String(p.level), 'aria-current': p.id === store.cur ? 'true' : null,
          title: T.problem(i + 1) + ' · ' + T.levels[p.level - 1].name + ' · ' + T.status[st.status],
        }, String(i + 1));
        b.addEventListener('click', () => select(p.id));
        return b;
      })),
      (() => {
        const c = H('button', { type: 'button', class: 'tr-link' }, icon('close'), T.clear);
        c.addEventListener('click', () => {
          if (!root.confirm(T.clearConfirm)) return;
          store.problems.forEach((p) => MC.assistant.forgetTopic(p.id));
          store.problems = [];
          store.cur = null;
          save();
          renderSolve();
        });
        return c;
      })()
    );
    const on = ui.strip.querySelector('[aria-current="true"]');
    if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function select(id) {
    store.cur = id;
    save();
    renderSolve(true);
  }

  function renderSolve(focus) {
    if (!cur() && store.problems.length) store.cur = store.problems[store.problems.length - 1].id;
    renderStrip();
    const p = cur();
    MC.assistant.setTopic(p ? p.id : '');
    if (!p) {
      const bank = MC.ui.button(T.offBank, { small: true });
      bank.addEventListener('click', () => fromBank());
      ui.problem.replaceChildren(H('div', { class: 'tr-empty' }, H('span', { class: 'glyph', 'aria-hidden': 'true' }, '∂'), H('strong', null, T.emptyTitle), H('p', null, T.emptyText), bank));
      return;
    }
    ui.problem.replaceChildren(problemCard(p));
    if (focus) {
      const input = ui.problem.querySelector('.tr-input');
      ui.problem.scrollIntoView({ block: 'start', behavior: 'smooth' });
      if (input && !(stOf(p).status === 'solved' || stOf(p).solution)) setTimeout(() => input.focus({ preventScroll: true }), 350);
    }
  }

  function problemCard(p) {
    const st = stOf(p);
    const i = curIndex();
    const s = statement(p, lang);
    const done = st.status === 'solved' || st.solution;

    // заголовок
    const stars = st.status === 'solved' ? H('span', { class: 'tr-stars', title: T.starsTitle(starsFor(st)), 'aria-label': T.starsTitle(starsFor(st)) }, [1, 2, 3].map((k) => H('i', { class: k <= starsFor(st) ? 'on' : null }, '★'))) : null;
    const head = H('div', { class: 'tr-phead' },
      H('span', { class: 'tr-pnum' }, T.problem(i + 1)),
      H('span', { class: 'tr-tag lv' + p.level }, T.levels[p.level - 1].name),
      H('span', { class: 'tr-tag' }, T.kinds[p.kind]),
      H('span', { class: 'tr-tag soft' }, p.source === 'bank' ? T.srcBank : T.srcAi),
      stars,
      H('span', { class: 'tr-status', 'data-status': st.status }, T.status[st.status]));
    const title = p.title ? H('p', { class: 'tr-ptitle' }, p.title) : null;

    const formula = texNode(s.formula, true);
    const task = mathText('p', { class: 'tr-task' }, s.task);
    const note = p.note ? mathText('p', { class: 'tr-pnote' }, p.note) : null;

    // ответ
    const lhs = H('span', { class: 'tr-lhs' });
    MC.math.set(lhs, answerLhs(p, lang));
    const input = H('input', { class: 'tr-input', type: 'text', inputmode: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: p.kind === 'value' ? T.inputPhValue : T.inputPh, 'aria-label': T.inputLabel, maxlength: '400' });
    input.value = st.input || '';
    const checkBtn = MC.ui.button(T.check, { kind: 'primary', icon: 'check' });
    const preview = H('div', { class: 'tr-preview', 'aria-live': 'polite' });
    const feedback = H('div', { class: 'tr-feedback', 'aria-live': 'polite' });
    const updatePreview = () => {
      const v = input.value.trim();
      st.input = input.value;
      if (!v) return preview.replaceChildren();
      const c = MC.expr.compile(v, p.fn.args);
      if (c.ok) {
        const t = H('span');
        MC.math.set(t, c.tex(lang === 'en' ? '.' : ','));
        preview.replaceChildren(H('span', { class: 'muted' }, T.preview + ' '), t);
        preview.classList.remove('bad');
      } else {
        preview.replaceChildren(H('span', null, parseMessage(c.error, lang, p.fn.args)));
        preview.classList.add('bad');
      }
    };
    const savePreview = MC.util.debounce(() => save(), 400);
    input.addEventListener('input', () => {
      updatePreview();
      savePreview();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        doCheck();
      }
    });
    checkBtn.addEventListener('click', doCheck);
    const keys = H('div', { class: 'tr-keys', role: 'group', 'aria-label': T.keysLabel },
      [['(', '('], [')', ')'], ['^', '^'], ['/', '/'], ['·', '*'], ['√', 'sqrt('], ['sin', 'sin('], ['cos', 'cos('], ['eˣ', 'e^('], ['ln', 'ln(']]
        .concat(p.fn.expr.includes('sigma') ? [['σ', 'sigma(']] : [], p.fn.expr.includes('tanh') ? [['tanh', 'tanh(']] : [], [['π', 'pi']])
        .map(([label, ins]) => {
          const b = H('button', { type: 'button', class: 'tr-key', tabindex: '-1' }, label);
          b.addEventListener('mousedown', (e) => e.preventDefault());
          b.addEventListener('click', () => {
            const a = input.selectionStart != null ? input.selectionStart : input.value.length;
            const z = input.selectionEnd != null ? input.selectionEnd : a;
            input.value = input.value.slice(0, a) + ins + input.value.slice(z);
            input.setSelectionRange(a + ins.length, a + ins.length);
            input.focus();
            updatePreview();
          });
          return b;
        }),
      H('a', { class: 'tr-link small', href: '#syntax' }, T.syntaxLink));

    function doCheck() {
      const res = checkAnswer(p, input.value, lang);
      if (res.status === 'parse' || res.status === 'needNumber') {
        feedback.replaceChildren(H('div', { class: 'tr-fb warn' }, icon('alert'), H('span', null, res.message)));
        return;
      }
      st.attempts = (st.attempts || 0) + 1;
      const ok = res.status === 'correct' || res.status === 'approx';
      st.last = { input: input.value.trim(), ok };
      if (ok) {
        const first = st.status !== 'solved' && !st.solution;
        if (first) {
          st.status = 'solved';
          store.stats.solved[p.level] = (store.stats.solved[p.level] || 0) + 1;
          store.stats.streak = (store.stats.streak || 0) + 1;
          store.stats.best = Math.max(store.stats.best || 0, store.stats.streak);
        }
      } else {
        st.wrong = (st.wrong || 0) + 1;
        if (st.status === 'new') st.status = 'tried';
      }
      save();
      renderStats();
      renderStrip();
      if (ok) {
        // карточку перерисовываем: появятся звёзды, решение и «Ещё пример»
        ui.problem.replaceChildren(problemCard(p));
        const fb = ui.problem.querySelector('.tr-feedback');
        fb.replaceChildren(feedbackNode(res));
        fb.querySelector('.tr-fb').focus({ preventScroll: true });
      } else feedback.replaceChildren(feedbackNode(res));
    }

    function feedbackNode(res) {
      if (res.status === 'correct' || res.status === 'approx') {
        const exactTex = res.status === 'approx' ? fmtNum(res.exact, lang, 6) : '';
        return H('div', { class: 'tr-fb ok', tabindex: '-1' }, icon('check'), H('div', null, H('strong', null, T.correct + ' '),
          H('span', null, res.status === 'approx' ? T.approx(exactTex) : p.kind === 'value' ? T.correctValue : T.correctNote(res.tested))));
      }
      const parts = [H('strong', null, T.wrong + ' ')];
      if (res.mistake && res.mistake.text) parts.push(mathText('span', null, res.mistake.text));
      else if (res.hint === 'self') parts.push(H('span', null, T.fbSelf));
      else if (res.hint === 'sign') parts.push(H('span', null, T.fbSign));
      else if (res.hint === 'const') parts.push(H('span', null, T.fbConst));
      else if (res.hint === 'undefined') parts.push(H('span', null, T.fbUndefined));
      else if (res.valueWrong) parts.push(H('span', null, T.wrongValue));
      else if (res.at) parts.push(H('span', null, T.wrongAt(pointText(res.at.point, p.fn.args, lang), fmtNum(res.at.a, lang, 4), fmtNum(res.at.b, lang, 4))));
      const why = H('button', { type: 'button', class: 'tr-link' }, icon('spark'), T.askWhy);
      why.addEventListener('click', () => askTutor(T.askWhyText(st.last ? st.last.input : input.value.trim())));
      return H('div', { class: 'tr-fb bad' }, icon('alert'), H('div', null, ...parts, H('div', { class: 'tr-fb-actions' }, H('span', { class: 'muted' }, T.attempts(st.attempts || 0)), why)));
    }

    const answerRow = H('div', { class: 'tr-answer' }, lhs, H('div', { class: 'tr-input-wrap' }, input, checkBtn));
    updatePreview();

    // лестница подсказок
    const hints = hintsOf(p, lang);
    const reveal = H('div', { class: 'tr-reveals' });
    const ladder = H('div', { class: 'tr-ladder' });
    function renderLadder() {
      reveal.replaceChildren();
      for (let k = 0; k < Math.min(st.hints || 0, hints.length); k++) {
        reveal.appendChild(H('div', { class: 'tr-reveal' }, H('span', { class: 'tr-reveal-h' }, T.hintTitle(k + 1)), MC.md.toElement(hints[k])));
      }
      if (st.layers && p.layers.length) {
        const rows = p.layers.map((l) => H('tr', null, H('td', null, texNode(l.tex)), H('td', null, l.dtex ? texNode(l.dtex) : '')));
        reveal.appendChild(H('div', { class: 'tr-reveal' }, H('span', { class: 'tr-reveal-h' }, T.layersTitle), H('div', { class: 'table-wrap' }, H('table', { class: 'data tr-layers' }, H('tbody', null, rows)))));
      }
      if (st.solution || st.status === 'solved') {
        const sol = H('div', { class: 'tr-reveal sol' }, H('span', { class: 'tr-reveal-h' }, T.solutionTitle), MC.md.toElement(p.solution || templateSolution(p, lang)));
        reveal.appendChild(sol);
      }
      ladder.replaceChildren();
      if (!done && (st.hints || 0) < hints.length) {
        const b = H('button', { type: 'button', class: 'tr-step' }, icon('spark'), T.hintBtn((st.hints || 0) + 1, hints.length));
        b.addEventListener('click', () => {
          st.hints = (st.hints || 0) + 1;
          save();
          renderLadder();
        });
        ladder.appendChild(b);
      }
      if (!done && !st.layers && p.layers.length) {
        const b = H('button', { type: 'button', class: 'tr-step' }, icon('level'), T.layersBtn);
        b.addEventListener('click', () => {
          st.layers = true;
          save();
          renderLadder();
        });
        ladder.appendChild(b);
      }
      if (!done) {
        const b = H('button', { type: 'button', class: 'tr-step quiet' }, icon('book'), T.solutionBtn);
        b.addEventListener('click', () => {
          if (!root.confirm(T.solutionConfirm)) return;
          st.solution = true;
          if (st.status !== 'solved') {
            st.status = 'shown';
            store.stats.shown = (store.stats.shown || 0) + 1;
            store.stats.streak = 0;
          }
          save();
          renderStats();
          renderStrip();
          ui.problem.replaceChildren(problemCard(p));
        });
        ladder.appendChild(b);
      }
      ladder.hidden = !ladder.childNodes.length;
    }
    renderLadder();

    // черновик
    const draft = H('textarea', { class: 'tr-text', rows: '4', placeholder: T.draftPh, 'aria-label': T.draft, maxlength: '3000' });
    draft.value = st.draft || '';
    const saveDraft = MC.util.debounce(() => save(), 400);
    draft.addEventListener('input', () => {
      st.draft = draft.value;
      saveDraft();
    });
    const checkDraft = H('button', { type: 'button', class: 'tr-link' }, icon('spark'), T.checkDraft);
    checkDraft.addEventListener('click', () => {
      if (!draft.value.trim()) {
        MC.ui.toast(T.draftEmpty);
        draft.focus();
        return;
      }
      askTutor(T.checkDraftText);
    });
    const draftBox = H('details', { class: 'tr-draft', open: st.draft ? true : null },
      H('summary', null, T.draft), H('div', { class: 'tr-draft-body' }, H('p', { class: 'tr-note-small' }, T.draftHint), draft, H('div', null, checkDraft)));

    // наставник и навигация
    const tutor = MC.ui.button(T.askTutor, { icon: 'spark', small: true, title: T.askTutorTitle });
    tutor.addEventListener('click', () => MC.assistant.open(quoteFor(p)));
    const prev = H('button', { type: 'button', class: 'icon-btn', title: T.prev, 'aria-label': T.prev, disabled: i <= 0 ? true : null }, icon('back'));
    prev.addEventListener('click', () => i > 0 && select(store.problems[i - 1].id));
    const next = H('button', { type: 'button', class: 'icon-btn', title: T.next, 'aria-label': T.next, disabled: i >= store.problems.length - 1 ? true : null }, icon('arrow'));
    next.addEventListener('click', () => i < store.problems.length - 1 && select(store.problems[i + 1].id));
    ui.moreBtn = done ? MC.ui.button(T.more, { small: true, kind: 'primary', icon: 'plus' }) : null;
    if (ui.moreBtn) {
      ui.moreBtn.disabled = state.busy;
      ui.moreBtn.addEventListener('click', async () => {
        const o = { level: p.level, kinds: [p.kind], count: 1, custom: null };
        if (state.online === false) return fromBank(o);
        orderAI(o);
      });
    }
    const foot = H('div', { class: 'tr-pfoot' }, H('div', { class: 'tr-pfoot-l' }, tutor, ui.moreBtn), H('div', { class: 'tr-pfoot-r' }, prev, next));

    return H('article', { class: 'tr-problem', 'data-status': st.status, 'aria-label': T.problem(i + 1) },
      head, title,
      H('div', { class: 'tr-statement' }, formula, task, note),
      answerRow, keys, preview, feedback,
      ladder, reveal, draftBox, foot);
  }

  /** Фрагмент для панели наставника: условие примера. */
  function quoteFor(p) {
    const s = statement(p, lang);
    return { text: '$' + s.formula + '$. ' + s.task, section: T.problem(curIndex() + 1), context: '', kind: 'exercise' };
  }

  function askTutor(text) {
    const p = cur();
    if (!p) return MC.assistant.open(null);
    MC.assistant.ask(text, quoteFor(p));
  }

  /* --------------------------------- запуск ---------------------------------------- */
  function init() {
    MC.storage.set('lang', MC.lang);
    const main = doc.querySelector('main.trainer');
    const head = MC.page.header(null, { langHref: (L, r) => MC.course.trainerHref(ID, r, L) });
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
        title: (info && info.title) || T.title,
        summary: T.summary,
        context: () => contextText(store.problems, store.cur, lang),
        topic: () => store.cur || '',
        label: () => {
          const p = cur();
          return p ? T.label(curIndex() + 1, p.fn.name + '(' + p.fn.args.join(', ') + ') = ' + p.fn.expr) : '';
        },
      },
    });
    MC.assistant.setTopic(store.cur || '');
    checkServer();
    if (root.location.hash) {
      const t = doc.getElementById(decodeURIComponent(root.location.hash.slice(1)));
      if (t) setTimeout(() => t.scrollIntoView(), 60);
    }
  }

  MC.app = { init };
  Object.assign(MC.trainer.chainRule, { init, store: () => store });
})(typeof window !== 'undefined' ? window : globalThis);

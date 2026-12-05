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
      keysLabel: 'Вставить в ответ', syntaxLink: 'Как вводить', fixParens: (t) => 'Дописать «' + t + '»', fixParensTitle: 'Закрыть скобки в конце ответа',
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
      help: {
        fnNames: { sin: 'синус', cos: 'косинус', tan: 'тангенс', cot: 'котангенс', sec: 'секанс', csc: 'косеканс', arcsin: 'арксинус', arccos: 'арккосинус', arctan: 'арктангенс', arccot: 'арккотангенс', sinh: 'гиперболический синус', cosh: 'гиперболический косинус', tanh: 'гиперболический тангенс', exp: 'экспонента', ln: 'натуральный логарифм', lg: 'десятичный логарифм', log2: 'логарифм по основанию 2', sqrt: 'квадратный корень', cbrt: 'кубический корень', abs: 'модуль', sigma: 'сигмоида', softplus: 'softplus' },
        outerFn: (o, f, v) => 'Какое действие при вычислении $' + o + '$ выполняется последним? Здесь это ' + f + '. Всё, что стоит под ним, обозначьте через $' + v + '$ и запишите $' + o + '$ через $' + v + '$.',
        outerPow: (o, n, v) => 'Какое действие при вычислении $' + o + '$ выполняется последним? Здесь это возведение в степень $' + n + '$. Основание степени обозначьте через $' + v + '$ и запишите $' + o + '$ через $' + v + '$.',
        outerExp: (o, a, v) => 'Какое действие при вычислении $' + o + '$ выполняется последним? Здесь это показательная функция — $' + a + '$ в степени. Показатель обозначьте через $' + v + '$ и запишите $' + o + '$ через $' + v + '$.',
        outerDivPow: (o, k, v) => 'Какое действие при вычислении $' + o + '$ выполняется последним? Здесь это деление на степень с показателем $' + k + '$. Основание степени обозначьте через $' + v + '$ и запишите $' + o + '$ через $' + v + '$.',
        ruleDivPow: (v, k) => "Деление на степень: $\\left(\\dfrac{c}{" + v + "^k}\\right)' = -\\dfrac{k\\,c}{" + v + '^{k+1}}$, здесь $k = ' + k + '$.',
        outerDiv: (o, v) => 'Какое действие при вычислении $' + o + '$ выполняется последним? Здесь это деление на выражение. Знаменатель обозначьте через $' + v + '$ и запишите $' + o + '$ через $' + v + '$.',
        innerToo: 'Внутри звена ещё есть вложенное действие — по цепному правилу умножьте и на его производную.',
        wrapKeep: 'Знак, постоянный множитель и слагаемое-число оставьте в этом звене.',
        last: (o, v) => 'Это последнее звено: запишите через $' + v + '$ то, что в звене выше вы обозначили $' + o + '$.',
        lastDeeper: (b) => 'Внутри есть ещё одно вложенное действие: его можно разобрать отдельным звеном («' + b + '»), а можно оставить внутри.',
        ruleTable: (t) => 'Производная из таблицы: $' + t + '$.',
        rulePow: (v, n) => 'Производная степени: $\\left(' + v + "^n\\right)' = n\\," + v + '^{n-1}$, здесь $n = ' + n + '$.',
        ruleExpE: (v) => "Экспонента равна своей производной: $\\left(e^{" + v + "}\\right)' = e^{" + v + '}$.',
        ruleExpA: (v, a) => "Производная показательной функции: $\\left(a^{" + v + "}\\right)' = a^{" + v + '}\\ln a$, здесь $a = ' + a + '$.',
        ruleDiv: (v) => "Деление на выражение: $\\left(\\dfrac{c}{" + v + "}\\right)' = -\\dfrac{c}{" + v + '^2}$; если в знаменателе степень, удобнее записать $\\dfrac{c}{' + v + '^k} = c\\,' + v + '^{-k}$.',
        ruleLinear: (v) => 'Производная линейной функции $k' + v + ' + b$ равна $k$.',
        ruleMixed: 'Здесь сумма или произведение частей с переменной: берите производную по правилам суммы и произведения.',
        wrapRule: "Постоянный множитель переходит в производную: $(c\\,g)' = c\\,g'$, а слагаемое-число даёт $0$.",
        constVars: (l) => 'Остальные переменные (' + l + ') — постоянные.',
      },
      work: {
        helpHint: 'Подсказка', helpMore: 'Ещё подсказка', helpAnswer: 'Ответ', helpHideAnswer: 'Скрыть ответ',
        helpHintTitle: 'Подсказка по шагам: что это за звено, затем как взять его производную. Снимает звезду, как «Звенья цепочки».',
        helpAnswerTitle: 'Верное звено и его производная рядом с вашим вариантом. Снимает звезду.',
        helpMine: 'Ваш вариант', helpRight: 'Ответ', helpEmpty: 'пока пусто', helpSame: 'совпадает', helpDiff: 'иначе, чем в ответе', helpParse: 'не разобрать',
        helpInsert: 'Подставить', helpInsertTitle: 'Записать ответ в поля этого звена', helpInsertAll: 'Подставить всю цепочку',
        helpAbove: 'Ответ дан для разложения из полного ответа, а звенья выше у вас записаны иначе. Подставьте всю цепочку или сверьтесь с ней.',
        helpTooMany: (d) => 'В полном ответе звеньев ' + d + ' — ваша цепочка длиннее. Уберите нижнее звено или подставьте всю цепочку.',
        helpInserted: 'Ответ подставлен в звено.', helpInsertedAll: 'Вся цепочка подставлена.',
        helpNone: 'Подсказок по звеньям для этого примера нет: функция — сумма или произведение частей с переменной, а не одна цепочка.',
        helpSingle: 'Подсказок по звеньям для этого примера нет: функция элементарная, без вложенности, и цепное правило здесь не нужно.',
        helpDeep: (n) => 'Подсказок по звеньям для этого примера нет: вложенных действий в нём больше, чем ' + n + '.',
        helpLink: (k) => 'Звено ' + k,
        ctxHelpHints: (l) => 'Ученик открыл подсказки к звеньям: ' + l + '.', ctxHelpAnswers: (l) => 'Ученик открыл ответы звеньев: ' + l + '.',
        title: 'Ход решения', toggle: 'Свернуть или развернуть ход решения',
        tabs: { chain: 'Цепочка', lines: 'Выкладки', notes: 'Заметки' },
        chainIntro: (first, last) => 'Разложите функцию на звенья: верхнее запишите через $' + first + '$, каждое следующее — через свою переменную, последнее — через $' + last + '$. Производную звена берите по его собственной переменной. Всё проверяется сразу, по мере ввода.',
        linkPh: (v) => 'выражение через ' + v, derPh: (v) => 'производная по ' + v,
        linkCol: 'Звено', derCol: 'Его производная',
        addLink: 'Добавить звено', removeLink: 'Убрать нижнее звено',
        composeOk: 'Звенья собираются обратно в исходную функцию — разложение верное.',
        composeBad: (pt, a, b) => 'Звенья не собираются в исходную функцию: при ' + pt + ' цепочка даёт ' + a + ', а функция — ' + b + '.',
        composeDomain: 'Не удаётся сравнить цепочку с функцией: в точках примера она не определена.',
        composeWait: 'Заполните все звенья — тренажёр проверит, что они собираются обратно в исходную функцию.',
        noVar: (v) => 'В звене нет ' + v + ' — цепочка рвётся.',
        wrongVar: (x, v) => 'Здесь не должно быть ' + x + ': запишите звено через ' + v + '.',
        derVar: (v) => 'Запишите производную звена через ' + v + ': звенья подставим при сборке.',
        derWait: 'Сначала запишите само звено.', derWaitInner: 'Сначала запишите все звенья ниже.',
        derBad: (v, val, num, given) => 'При ' + v + ' = ' + val + ' производная звена равна ' + num + ', а ваша формула даёт ' + given + '.',
        derDomain: 'Не удаётся проверить: в точках цепочки формула не определена.',
        modeLabel: 'Как записывать цепочку', modeGuided: 'Шаблон', modeFree: 'Свободно',
        modeGuidedTitle: 'Буквы звеньев и обозначения производных уже расставлены; есть подсказки и ответы по звеньям',
        modeFreeTitle: 'Пустая цепочка: сами добавляете звенья, выбираете им буквы и пишете обозначения производных',
        freeIntro: (f, x) => 'Свободная запись: цепочку вы строите сами. У каждого звена — своя буква и выражение, у его производной — обозначение: dh/du, ∂h/∂u или h\'(u). Верхнее звено — сама функция $' + f + '$, нижнее записано через $' + x + '$. Порядок звеньев любой — тренажёр соберёт цепочку по буквам. Подсказки и ответы по звеньям — в режиме «Шаблон».',
        freeEmpty: 'Цепочка пуста. Нажмите «Добавить звено», впишите букву и выражение — например, h = √u.',
        freeLink: (k) => 'Звено ' + k, freeRemove: 'Убрать', freeRemoveTitle: (k) => 'Убрать звено ' + k,
        freeClear: 'Очистить цепочку', freeCleared: 'Цепочка очищена.',
        namePh: 'буква', nameAria: (k) => 'Буква звена ' + k, exprPh: 'выражение звена', exprAria: (k) => 'Звено ' + k,
        labelAria: (k) => 'Обозначение производной звена ' + k, derPhFree: 'производная звена', derAria: (k) => 'Производная звена ' + k,
        nameBad: 'Буква звена — одна латинская или греческая буква, можно с цифрой: u, v, θ, u1.',
        nameReserved: (n) => n + ' уже занята: ' + (n === 'e' ? 'это число e' : n === 'σ' ? 'это функция σ' : 'это число π') + '. Выберите другую букву.',
        nameArg: (n) => n + ' — переменная примера. Звену нужна своя буква, например u.',
        nameDup: (n) => 'Буква ' + n + ' уже есть у другого звена: у каждого звена своя буква.',
        nameNeed: 'Впишите букву звена слева от знака «=».',
        selfRef: (n) => 'Звено ' + n + ' не может быть записано через само себя.',
        unknownName: (u, x) => 'Буквы ' + u + ' нет ни у одного звена: добавьте звено ' + u + ' = … или запишите через ' + x + '.',
        noChainVar: (x) => 'В звене нет ни буквы другого звена, ни ' + x + ' — цепочка рвётся.',
        twoVars: (a, b) => 'Звено зависит сразу от ' + a + ' и ' + b + ': в цепочке каждое звено — функция одной переменной.',
        labelEmpty: (ex) => 'Впишите обозначение производной слева, например ' + ex + '.',
        labelBad: (ex) => 'Обозначение не разобрано. Пишите так: ' + ex + '.',
        labelTop: (n, ex) => 'Это производная звена ' + n + ': сверху должна стоять ' + n + ' — ' + ex + '.',
        labelIn: (n, v, ex) => 'Звено ' + n + ' записано через ' + v + ', значит, производная — по ' + v + ': ' + ex + '.',
        composeCycle: (x) => 'Звенья ссылаются друг на друга по кругу: цепочка должна идти сверху вниз и закончиться на ' + x + '.',
        composeRoots: (l) => 'Сверху сразу несколько звеньев (' + l + '): от них ничего не зависит. Верхнее звено должно быть одно — сама функция, остальные входят в цепочку.',
        ctxFree: 'Цепочка звеньев (свободная запись, буквы выбирал ученик) —',
        assembled: 'Перемножаем производные звеньев и подставляем звенья обратно:',
        toAnswer: 'Перенести в ответ', transferred: 'Перенесено в поле ответа: упростите, если хотите, и нажмите «Проверить».',
        assembledValue: (pt) => 'Осталось подставить ' + pt + ' и посчитать число.',
        linesIntro: 'Пишите производную строками: каждая следующая — преобразование предыдущей. Enter копирует строку ниже, Backspace в пустой строке удаляет её, Ctrl+Enter отправляет последнюю строку как ответ. Каждая строка проверяется — видно, где появилась ошибка.',
        linePh: 'например, 5(3x+1)^4 · 3', lineNextPh: 'преобразуйте предыдущую строку',
        lineOk: 'верно', lineOkValue: 'верное значение', lineApprox: 'верно с точностью до округления', lineBad: 'неверно',
        lineBroke: 'Ошибка появилась в этой строке: предыдущая верна.',
        lineFirstBad: 'Уже первая строка неверна — проверьте звенья и их производные во вкладке «Цепочка».',
        addLine: 'Строка', lastToAnswer: 'Последнюю строку — в ответ', noLines: 'Выкладки пусты: напишите хотя бы одну строку.',
        notesIntro: 'Свободные заметки — словами и формулами в $…$. Наставник видит их, когда вы его спрашиваете.',
        askWork: 'Проверить ход с наставником',
        askWorkText: 'Посмотрите мой ход решения: цепочку, выкладки и заметки. Всё ли верно? Если есть ошибка — укажите первое неверное место и почему, но готовый ответ не давайте.',
        ctxHead: 'Ход решения ученика (отметки — проверка тренажёра):', ctxChain: 'Цепочка звеньев —',
        ctxCompose: { ok: 'звенья собираются в исходную функцию', bad: 'звенья НЕ собираются в исходную функцию', wait: 'записаны не все звенья' },
        ctxS: { ok: 'верно', approx: 'верно с округлением', bad: 'неверно', parse: 'не разобрано', wait: 'не проверено', empty: 'пусто' },
        ctxLines: 'Выкладки (каждая строка должна равняться производной):', ctxFirstBad: 'здесь появилась ошибка',
        history: 'Попытки:', historyTitle: 'Вернуть в поле ответа', nextUnsolved: 'Следующий пример',
        keysFor: 'Вставить в поле с курсором', calcOpen: 'Редактор формулы: калькулятор, черновики, значение в точке (Alt+E)', calcLabel: (l) => 'Поле: ' + l,
      },
      flow: {
        orderSummary: (n) => MC.util.plural(n, 'пример', 'примера', 'примеров'), topicsShort: (t) => 'темы: ' + t, customShort: 'свой текст запроса',
        orderMore: 'Заказать ещё', orderBank: 'Из набора', orderEdit: 'Настроить', orderFold: 'Свернуть настройки',
        similar: 'Похожий пример', similarTitle: 'Пример того же устройства, но с другими числами и функциями',
        reqSimilar: (list) => 'Сделайте каждый пример похожим на один из этих — то же устройство цепочки (столько же звеньев, те же виды внешних функций, тот же формат), но с другими числами и функциями внутри: ' + list + '.',
        reqFocus: (label) => 'Подберите примеры, в которых легко допустить ошибку «' + label + '», — я хочу её потренировать.',
        cats: { inner: 'забыта внутренняя производная', stop: 'цепочка оборвана', sign: 'ошибка в знаке', power: 'степень не понижена', expPower: 'степенное правило для экспоненты', product: 'пропущено правило произведения', argument: 'внешняя производная не от внутреннего звена', wrongVar: 'не та переменная', const: 'неверный множитель', self: 'функция вместо производной' },
        weakTitle: 'Частые ошибки', weakHint: 'щелчок добавит пожелание потренировать эту ошибку', wishFocus: (label) => 'потренировать ошибку «' + label + '»',
        sumTitle: 'Серия пройдена',
        sumLine: (solved, total, stars, max) => 'Решено ' + solved + ' из ' + total + ' · звёзд ' + stars + ' из ' + max + '.',
        sumExtra: (hints, shown) => (hints ? 'Подсказок: ' + hints + '. ' : '') + (shown ? 'Разобрано по решению: ' + shown + '.' : ''),
        sumWeak: 'Ошибки в этой серии:',
        suggest: { harder: 'Всё решено уверенно — пора на уровень сложнее.', same: 'Хороший темп — закрепите ещё одной серией.', repeat: 'Были ошибки — решите похожие примеры, пока свежо в памяти.' },
        nextSame: (lv) => 'Ещё серию: ' + lv, nextHarder: (lv) => 'Посложнее: ' + lv, nextRepeat: (n) => 'Похожие на примеры с ошибками (' + n + ')', nextFocus: (label) => 'Потренировать: ' + label,
        keys: 'Alt+, и Alt+. — предыдущий и следующий пример, Alt+H — подсказка',
        cmp: 'Сравнить на графике', cmpHide: 'Скрыть график', cmpTitle: 'Ваш ответ и верная производная на одном графике — видно, где они расходятся',
        cmpTruth: 'верная производная', cmpYours: 'ваш ответ', cmpAt: 'первая точка расхождения',
        cmpNote: 'Где линии расходятся, там ваша формула неверна. Саму верную формулу график не выдаёт, и звёзды за него не снимаются.',
        cmpFixed: (t) => 'Срез при ' + t + '.', cmpSame: 'На этом отрезке линии совпадают — ошибка в другой области определения.',
        cmpLabel: 'График: ваш ответ и верная производная',
        retry: 'Решить заново', retryTitle: 'Скрыть решение и ход решения и решить этот пример ещё раз', retryTag: (n) => 'повтор' + (n > 1 ? ' ' + n : ''),
        list: (n) => 'Все примеры (' + n + ')', listTitle: 'Список всех примеров с формулами и статусом — найти и открыть нужный', listHide: 'Скрыть список',
        fAll: 'Все', fOpen: 'Нерешённые', fReview: 'Трудные', listEmpty: 'Таких примеров нет.', listLabel: 'Фильтр списка',
        goal: 'Цель на день', goalOff: 'без цели', goalN: (n) => MC.util.plural(n, 'пример', 'примера', 'примеров'),
        today: (n, g) => (g ? 'Сегодня решено ' + n + ' из ' + g : 'Сегодня решено: ' + n), days: (n) => 'дней подряд: ' + n,
        goalDone: (g) => 'Цель на сегодня выполнена: решено ' + MC.util.plural(g, 'пример', 'примера', 'примеров') + '. Так держать!',
        keysHelp: 'Клавиши', keysTitle: 'Горячие клавиши', keysClose: 'Закрыть',
        keysList: [['Enter', 'проверить ответ (в контрольной — записать)'], ['↑ ↓', 'прошлые попытки в поле ответа'], ['Alt + ,   Alt + .', 'предыдущий и следующий пример'], ['Alt + H', 'следующая подсказка'], ['Alt + E', 'редактор формулы для поля с курсором'], ['Alt + I', 'спросить наставника о выделенном тексте'], ['?', 'эта справка'], ['Esc', 'закрыть справку или панель']],
        share: 'Поделиться серией', shareTitle: 'Скопировать ссылку: кто её откроет, получит эти же примеры — для тренировки или как контрольную',
        shareCopied: (n) => 'Ссылка на серию скопирована (' + MC.util.plural(n, 'пример', 'примера', 'примеров') + '). Кто её откроет, получит эти же примеры; ход решения и ответы в ссылку не входят.',
        shareManual: 'Скопируйте ссылку на серию:', shareLink: 'Ссылка на серию',
        shareIn: (n) => 'По ссылке — серия из ' + MC.util.plural(n, 'примера', 'примеров', 'примеров') + '.', shareInExam: ' Её прислали как контрольную.',
        shareSkipped: (k) => ' Не прошли проверку и пропущены: ' + k + '.', shareAdd: 'Решать', shareAddExam: 'Решать как контрольную', shareNo: 'Не добавлять',
        shareBad: 'Ссылку на серию не удалось прочитать: возможно, она обрезана при копировании.', srcShared: 'по ссылке',
        print: 'Распечатать серию', printTitle: 'Лист с примерами серии и ответами на отдельной странице — для решения на бумаге',
        printHead: (n) => 'Цепное правило · ' + MC.util.plural(n, 'пример', 'примера', 'примеров'), printName: 'Имя', printDate: 'Дата', printKey: 'Ответы',
        backupNote: 'Прогресс хранится только в этом браузере.', backupSave: 'Сохранить в файл', backupLoad: 'Загрузить из файла',
        backupSaveTitle: 'Файл со всеми примерами, ходом решения и счётом — чтобы продолжить на другом устройстве или в другом браузере',
        backupLoadTitle: 'Заменить тренировку в этом браузере сохранённой в файле; 15 секунд можно отменить',
        backupBad: 'Это не файл тренажёра цепного правила — ничего не изменилось.',
        restored: (n, k) => 'Тренировка загружена из файла: ' + MC.util.plural(n, 'пример', 'примера', 'примеров') + (k ? '; отброшено неверных: ' + k : '') + '.',
        restoredLang: ' Файл сохранён на другом языке: примеры от ИИ остались на нём.',
        examsTitle: 'Последние контрольные', sExams: 'контрольных',
        examsLine: (lv, r, n, t) => lv + ' · верно ' + r + ' из ' + n + ' · ' + t,
        undo: 'Отменить', cleared: (n) => 'Список очищен: ' + MC.util.plural(n, 'пример', 'примера', 'примеров') + '.', reviewed: (n) => 'На повторение: ' + MC.util.plural(n, 'пример', 'примера', 'примеров') + ' — решения и попытки скрыты.', retried: 'Решение и попытки скрыты — решите пример ещё раз.',
        mode: 'Режим', modeTrain: 'Тренировка', modeExam: 'Контрольная',
        modeNote: 'Контрольная — без подсказок, графика, хода решения и наставника; ответы проверяются все сразу, когда вы её завершите.',
        examShort: 'контрольная', answered: 'ответ записан', examSave: 'Записать ответ',
        examSaved: 'Ответ записан. До конца контрольной его можно изменить.',
        examHelp: 'Подсказки, график, ход решения и наставник откроются после завершения контрольной.',
        examNext: 'К примеру без ответа', examFinish: 'Завершить контрольную',
        examConfirm: (n) => 'Без ответа ещё ' + MC.util.plural(n, 'пример', 'примера', 'примеров') + '. Завершить контрольную?',
        examTime: 'Время', examYour: 'Ваш ответ на контрольной:', examNone: 'ответа не было', examRight: 'верно', examWrong: 'неверно',
        examResult: (r, n, t) => 'Контрольная: верно ' + r + ' из ' + n + ' · время ' + t + '.',
        ctxExam: 'Идёт контрольная. Эталон не передан: не решай пример, не проверяй ответ и не давай подсказок — предложи вернуться к вопросу после завершения контрольной (кнопка «Завершить контрольную»). Объяснить запись ответа или общее правило без этого примера можно.',
        review: (n) => 'Повторить трудные (' + n + ')', reviewTitle: 'Решить заново примеры, решённые не на три звезды или разобранные по решению',
      },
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
      keysLabel: 'Insert into the answer', syntaxLink: 'How to type', fixParens: (t) => 'Add “' + t + '”', fixParensTitle: 'Close the brackets at the end of the answer',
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
      help: {
        fnNames: { sin: 'sine', cos: 'cosine', tan: 'tangent', cot: 'cotangent', sec: 'secant', csc: 'cosecant', arcsin: 'arcsine', arccos: 'arccosine', arctan: 'arctangent', arccot: 'arccotangent', sinh: 'hyperbolic sine', cosh: 'hyperbolic cosine', tanh: 'hyperbolic tangent', exp: 'exponential', ln: 'natural logarithm', lg: 'common logarithm', log2: 'base-2 logarithm', sqrt: 'square root', cbrt: 'cube root', abs: 'absolute value', sigma: 'sigmoid', softplus: 'softplus' },
        outerFn: (o, f, v) => 'Which operation is done last when you compute $' + o + '$? Here it is the ' + f + '. Call everything under it $' + v + '$ and write $' + o + '$ in terms of $' + v + '$.',
        outerPow: (o, n, v) => 'Which operation is done last when you compute $' + o + '$? Here it is raising to the power $' + n + '$. Call the base $' + v + '$ and write $' + o + '$ in terms of $' + v + '$.',
        outerExp: (o, a, v) => 'Which operation is done last when you compute $' + o + '$? Here it is an exponential function: $' + a + '$ raised to a power. Call the exponent $' + v + '$ and write $' + o + '$ in terms of $' + v + '$.',
        outerDivPow: (o, k, v) => 'Which operation is done last when you compute $' + o + '$? Here it is division by a power with exponent $' + k + '$. Call the base $' + v + '$ and write $' + o + '$ in terms of $' + v + '$.',
        ruleDivPow: (v, k) => "Division by a power: $\\left(\\dfrac{c}{" + v + "^k}\\right)' = -\\dfrac{k\\,c}{" + v + '^{k+1}}$, here $k = ' + k + '$.',
        outerDiv: (o, v) => 'Which operation is done last when you compute $' + o + '$? Here it is division by an expression. Call the denominator $' + v + '$ and write $' + o + '$ in terms of $' + v + '$.',
        innerToo: 'There is a nested operation inside the link: by the chain rule, multiply by its derivative as well.',
        wrapKeep: 'Keep the sign, a constant factor and a constant term in this link.',
        last: (o, v) => 'This is the last link: write in terms of $' + v + '$ what you called $' + o + '$ in the link above.',
        lastDeeper: (b) => 'There is one more nested operation inside: you can take it apart as a separate link (“' + b + '”) or leave it inside.',
        ruleTable: (t) => 'The derivative from the table: $' + t + '$.',
        rulePow: (v, n) => 'The power rule: $\\left(' + v + "^n\\right)' = n\\," + v + '^{n-1}$, here $n = ' + n + '$.',
        ruleExpE: (v) => "The exponential is its own derivative: $\\left(e^{" + v + "}\\right)' = e^{" + v + '}$.',
        ruleExpA: (v, a) => "The derivative of an exponential function: $\\left(a^{" + v + "}\\right)' = a^{" + v + '}\\ln a$, here $a = ' + a + '$.',
        ruleDiv: (v) => "Division by an expression: $\\left(\\dfrac{c}{" + v + "}\\right)' = -\\dfrac{c}{" + v + '^2}$; if the denominator is a power, it is easier to write $\\dfrac{c}{' + v + '^k} = c\\,' + v + '^{-k}$.',
        ruleLinear: (v) => 'The derivative of a linear function $k' + v + ' + b$ is $k$.',
        ruleMixed: 'Here a sum or a product of parts with the variable: use the sum and product rules.',
        wrapRule: "A constant factor carries over to the derivative: $(c\\,g)' = c\\,g'$, and a constant term gives $0$.",
        constVars: (l) => 'The other variables (' + l + ') are constants.',
      },
      work: {
        helpHint: 'Hint', helpMore: 'One more hint', helpAnswer: 'Answer', helpHideAnswer: 'Hide the answer',
        helpHintTitle: 'A step-by-step hint: what this link is, then how to differentiate it. Costs a star, like “Chain links”.',
        helpAnswerTitle: 'The correct link and its derivative next to your version. Costs a star.',
        helpMine: 'Your version', helpRight: 'Answer', helpEmpty: 'empty so far', helpSame: 'matches', helpDiff: 'differs from the answer', helpParse: 'cannot be read',
        helpInsert: 'Insert', helpInsertTitle: 'Put the answer into the fields of this link', helpInsertAll: 'Insert the whole chain',
        helpAbove: 'The answer follows the decomposition of the full answer, and your links above are written differently. Insert the whole chain or compare with it.',
        helpTooMany: (d) => 'The full answer has ' + d + ' links; your chain is longer. Remove the bottom link or insert the whole chain.',
        helpInserted: 'The answer is in the link.', helpInsertedAll: 'The whole chain is inserted.',
        helpNone: 'No link hints for this problem: the function is a sum or a product of parts with the variable, not a single chain.',
        helpSingle: 'No link hints for this problem: the function is elementary, with nothing nested, so the chain rule is not needed.',
        helpDeep: (n) => 'No link hints for this problem: it has more than ' + n + ' nested operations.',
        helpLink: (k) => 'Link ' + k,
        ctxHelpHints: (l) => 'The student opened hints for links: ' + l + '.', ctxHelpAnswers: (l) => 'The student opened answers for links: ' + l + '.',
        title: 'Working', toggle: 'Collapse or expand the working',
        tabs: { chain: 'Chain', lines: 'Steps', notes: 'Notes' },
        chainIntro: (first, last) => 'Split the function into links: write the top one in terms of $' + first + '$, each next one in terms of its own variable, and the last one in terms of $' + last + '$. Differentiate each link with respect to its own variable. Everything is checked as you type.',
        linkPh: (v) => 'expression in ' + v, derPh: (v) => 'derivative with respect to ' + v,
        linkCol: 'Link', derCol: 'Its derivative',
        addLink: 'Add a link', removeLink: 'Remove the bottom link',
        composeOk: 'The links compose back into the original function: the decomposition is right.',
        composeBad: (pt, a, b) => 'The links do not compose into the original function: at ' + pt + ' the chain gives ' + a + ' and the function gives ' + b + '.',
        composeDomain: 'Cannot compare the chain with the function: it is undefined at the points of the problem.',
        composeWait: 'Fill in all the links, and the page will check that they compose back into the original function.',
        noVar: (v) => 'The link has no ' + v + ', so the chain is broken.',
        wrongVar: (x, v) => 'There should be no ' + x + ' here: write the link in terms of ' + v + '.',
        derVar: (v) => 'Write the derivative of the link in terms of ' + v + ': the links are substituted when the chain is assembled.',
        derWait: 'Write the link itself first.', derWaitInner: 'Write all the links below first.',
        derBad: (v, val, num, given) => 'At ' + v + ' = ' + val + ' the derivative of the link is ' + num + ', but your formula gives ' + given + '.',
        derDomain: 'Cannot check: the formula is undefined at the points of the chain.',
        modeLabel: 'How to write the chain', modeGuided: 'Template', modeFree: 'Free',
        modeGuidedTitle: 'Link letters and derivative notation are filled in; hints and answers for each link are available',
        modeFreeTitle: 'An empty chain: you add the links, pick their letters and write the derivative notation yourself',
        freeIntro: (f, x) => 'Free writing: you build the chain yourself. Each link has its own letter and expression, and its derivative has a notation: dh/du, ∂h/∂u or h\'(u). The top link is the function $' + f + '$ itself, and the bottom one is written in terms of $' + x + '$. The links can go in any order: the page puts the chain together by the letters. Hints and answers for each link are in the “Template” mode.',
        freeEmpty: 'The chain is empty. Click “Add a link” and type a letter and an expression, for example h = √u.',
        freeLink: (k) => 'Link ' + k, freeRemove: 'Remove', freeRemoveTitle: (k) => 'Remove link ' + k,
        freeClear: 'Clear the chain', freeCleared: 'The chain is cleared.',
        namePh: 'letter', nameAria: (k) => 'Letter of link ' + k, exprPh: 'link expression', exprAria: (k) => 'Link ' + k,
        labelAria: (k) => 'Derivative notation of link ' + k, derPhFree: 'derivative of the link', derAria: (k) => 'Derivative of link ' + k,
        nameBad: 'A link letter is one Latin or Greek letter, optionally with a digit: u, v, θ, u1.',
        nameReserved: (n) => n + ' is taken: ' + (n === 'e' ? 'it is the number e' : n === 'σ' ? 'it is the function σ' : 'it is the number π') + '. Pick another letter.',
        nameArg: (n) => n + ' is a variable of the problem. The link needs its own letter, for example u.',
        nameDup: (n) => 'Another link already has the letter ' + n + ': each link has its own letter.',
        nameNeed: 'Type the link letter to the left of “=”.',
        selfRef: (n) => 'The link ' + n + ' cannot be written in terms of itself.',
        unknownName: (u, x) => 'No link has the letter ' + u + ': add a link ' + u + ' = … or write it in terms of ' + x + '.',
        noChainVar: (x) => 'The link has neither the letter of another link nor ' + x + ', so the chain is broken.',
        twoVars: (a, b) => 'The link depends on both ' + a + ' and ' + b + ': in a chain each link is a function of one variable.',
        labelEmpty: (ex) => 'Type the derivative notation on the left, for example ' + ex + '.',
        labelBad: (ex) => 'The notation was not understood. Write it like this: ' + ex + '.',
        labelTop: (n, ex) => 'This is the derivative of the link ' + n + ': ' + n + ' goes on top, ' + ex + '.',
        labelIn: (n, v, ex) => 'The link ' + n + ' is written in terms of ' + v + ', so the derivative is with respect to ' + v + ': ' + ex + '.',
        composeCycle: (x) => 'The links refer to each other in a circle: the chain must go from top to bottom and end at ' + x + '.',
        composeRoots: (l) => 'Several links are at the top (' + l + '): nothing depends on them. There must be one top link, the function itself, and the others belong to the chain.',
        ctxFree: 'Chain of links (free writing, the student chose the letters):',
        assembled: 'Multiply the derivatives of the links and substitute the links back:',
        toAnswer: 'Move to the answer', transferred: 'Moved to the answer box: simplify it if you like and press “Check”.',
        assembledValue: (pt) => 'Now substitute ' + pt + ' and compute the number.',
        linesIntro: 'Write the derivative line by line: each line transforms the previous one. Enter copies the line below, Backspace in an empty line deletes it, Ctrl+Enter sends the last line as your answer. Every line is checked, so you see where the mistake appeared.',
        linePh: 'for example, 5(3x+1)^4 · 3', lineNextPh: 'transform the previous line',
        lineOk: 'correct', lineOkValue: 'correct value', lineApprox: 'correct up to rounding', lineBad: 'wrong',
        lineBroke: 'The mistake appeared in this line: the previous one is correct.',
        lineFirstBad: 'The first line is already wrong: check the links and their derivatives on the “Chain” tab.',
        addLine: 'Line', lastToAnswer: 'Last line to the answer', noLines: 'No steps yet: write at least one line.',
        notesIntro: 'Free notes, in words and with formulas in $…$. The tutor sees them when you ask.',
        askWork: 'Check my working with the tutor',
        askWorkText: 'Please look at my working: the chain, the steps and the notes. Is everything right? If there is a mistake, point to the first wrong place and explain why, but do not give me the final answer.',
        ctxHead: 'The student’s working (marks are the page’s checks):', ctxChain: 'Chain of links:',
        ctxCompose: { ok: 'the links compose into the original function', bad: 'the links do NOT compose into the original function', wait: 'not all links are written' },
        ctxS: { ok: 'correct', approx: 'correct up to rounding', bad: 'wrong', parse: 'not parsed', wait: 'not checked', empty: 'empty' },
        ctxLines: 'Steps (each line must equal the derivative):', ctxFirstBad: 'the mistake appeared here',
        history: 'Attempts:', historyTitle: 'Put back into the answer box', nextUnsolved: 'Next problem',
        keysFor: 'Insert into the box with the cursor', calcOpen: 'Formula editor: calculator, drafts, value at a point (Alt+E)', calcLabel: (l) => 'Box: ' + l,
      },
      flow: {
        orderSummary: (n) => n + (n === 1 ? ' problem' : ' problems'), topicsShort: (t) => 'topics: ' + t, customShort: 'custom request',
        orderMore: 'Order more', orderBank: 'From the set', orderEdit: 'Settings', orderFold: 'Hide the settings',
        similar: 'Similar problem', similarTitle: 'A problem with the same structure but other numbers and functions',
        reqSimilar: (list) => 'Make each problem similar to one of these: the same structure of the chain (as many links, the same kinds of outer functions, the same format), but other numbers and inner functions: ' + list + '.',
        reqFocus: (label) => 'Choose problems where it is easy to make the mistake “' + label + '”: I want to practise it.',
        cats: { inner: 'inner derivative forgotten', stop: 'chain stopped early', sign: 'sign mistake', power: 'power not reduced', expPower: 'power rule on an exponential', product: 'product rule missed', argument: 'outer derivative not at the inner link', wrongVar: 'wrong variable', const: 'wrong factor', self: 'function instead of derivative' },
        weakTitle: 'Frequent mistakes', weakHint: 'a click adds a wish to practise this mistake', wishFocus: (label) => 'practise the mistake “' + label + '”',
        sumTitle: 'Set complete',
        sumLine: (solved, total, stars, max) => 'Solved ' + solved + ' of ' + total + ' · stars ' + stars + ' of ' + max + '.',
        sumExtra: (hints, shown) => (hints ? 'Hints: ' + hints + '. ' : '') + (shown ? 'Studied from the solution: ' + shown + '.' : ''),
        sumWeak: 'Mistakes in this set:',
        suggest: { harder: 'Everything solved confidently: time for a harder level.', same: 'Good pace: consolidate with one more set.', repeat: 'There were mistakes: solve similar problems while it is fresh.' },
        nextSame: (lv) => 'Another set: ' + lv, nextHarder: (lv) => 'Harder: ' + lv, nextRepeat: (n) => 'Similar to the problems with mistakes (' + n + ')', nextFocus: (label) => 'Practise: ' + label,
        keys: 'Alt+, and Alt+. for the previous and next problem, Alt+H for a hint',
        cmp: 'Compare on a graph', cmpHide: 'Hide the graph', cmpTitle: 'Your answer and the correct derivative on one graph: see where they differ',
        cmpTruth: 'correct derivative', cmpYours: 'your answer', cmpAt: 'first point where they differ',
        cmpNote: 'Where the lines part, your formula is wrong. The graph does not give away the correct formula, and it costs no stars.',
        cmpFixed: (t) => 'Section at ' + t + '.', cmpSame: 'On this interval the lines coincide: the mistake is elsewhere in the domain.',
        cmpLabel: 'Graph: your answer and the correct derivative',
        retry: 'Solve again', retryTitle: 'Hide the solution and your working and solve this problem once more', retryTag: (n) => 'retry' + (n > 1 ? ' ' + n : ''),
        list: (n) => 'All problems (' + n + ')', listTitle: 'A list of all problems with formulas and status: find and open the one you need', listHide: 'Hide the list',
        fAll: 'All', fOpen: 'Unsolved', fReview: 'Hard ones', listEmpty: 'No such problems.', listLabel: 'List filter',
        goal: 'Daily goal', goalOff: 'no goal', goalN: (n) => n + (n === 1 ? ' problem' : ' problems'),
        today: (n, g) => (g ? 'Solved today: ' + n + ' of ' + g : 'Solved today: ' + n), days: (n) => 'days in a row: ' + n,
        goalDone: (g) => 'Today’s goal is reached: ' + g + (g === 1 ? ' problem' : ' problems') + ' solved. Keep it up!',
        keysHelp: 'Keys', keysTitle: 'Keyboard shortcuts', keysClose: 'Close',
        keysList: [['Enter', 'check the answer (in a test, save it)'], ['↑ ↓', 'earlier attempts in the answer box'], ['Alt + ,   Alt + .', 'previous and next problem'], ['Alt + H', 'next hint'], ['Alt + E', 'formula editor for the box with the cursor'], ['Alt + I', 'ask the tutor about the selected text'], ['?', 'this help'], ['Esc', 'close the help or a panel']],
        share: 'Share the set', shareTitle: 'Copy a link: whoever opens it gets these same problems, for practice or as a test',
        shareCopied: (n) => 'Link to the set copied (' + n + (n === 1 ? ' problem' : ' problems') + '). Whoever opens it gets these same problems; your working and answers are not in the link.',
        shareManual: 'Copy the link to the set:', shareLink: 'Link to the set',
        shareIn: (n) => 'This link holds a set of ' + n + (n === 1 ? ' problem.' : ' problems.'), shareInExam: ' It was sent as a test.',
        shareSkipped: (k) => ' Skipped as they failed the check: ' + k + '.', shareAdd: 'Solve', shareAddExam: 'Solve as a test', shareNo: 'Do not add',
        shareBad: 'The link to the set could not be read: it may have been cut when copied.', srcShared: 'via link',
        print: 'Print the set', printTitle: 'A sheet with the problems of the set and the answers on a separate page, for solving on paper',
        printHead: (n) => 'Chain rule · ' + n + (n === 1 ? ' problem' : ' problems'), printName: 'Name', printDate: 'Date', printKey: 'Answers',
        backupNote: 'Progress is stored only in this browser.', backupSave: 'Save to a file', backupLoad: 'Load from a file',
        backupSaveTitle: 'A file with all problems, your work and your score — to continue on another device or in another browser',
        backupLoadTitle: 'Replace the practice in this browser with the one saved in the file; you can undo it for 15 seconds',
        backupBad: 'This is not a chain-rule trainer file; nothing has changed.',
        restored: (n, k) => 'Practice loaded from the file: ' + n + (n === 1 ? ' problem' : ' problems') + (k ? '; invalid ones dropped: ' + k : '') + '.',
        restoredLang: ' The file was saved in another language: problems by AI stay in it.',
        examsTitle: 'Recent tests', sExams: 'tests',
        examsLine: (lv, r, n, t) => lv + ' · ' + r + ' of ' + n + ' correct · ' + t,
        undo: 'Undo', cleared: (n) => 'List cleared: ' + n + (n === 1 ? ' problem.' : ' problems.'), reviewed: (n) => 'To review: ' + n + (n === 1 ? ' problem' : ' problems') + '; solutions and attempts are hidden.', retried: 'Solution and attempts are hidden: solve the problem once more.',
        mode: 'Mode', modeTrain: 'Practice', modeExam: 'Test',
        modeNote: 'A test has no hints, graph, working or tutor; all answers are checked at once when you finish it.',
        examShort: 'test', answered: 'answer saved', examSave: 'Save answer',
        examSaved: 'Answer saved. You can change it until the test is finished.',
        examHelp: 'Hints, the graph, your working and the tutor open after the test is finished.',
        examNext: 'Next unanswered problem', examFinish: 'Finish the test',
        examConfirm: (n) => n + (n === 1 ? ' problem has' : ' problems have') + ' no answer yet. Finish the test?',
        examTime: 'Time', examYour: 'Your answer in the test:', examNone: 'no answer', examRight: 'correct', examWrong: 'wrong',
        examResult: (r, n, t) => 'Test: ' + r + ' of ' + n + ' correct · time ' + t + '.',
        ctxExam: 'A test is in progress. The reference is withheld: do not solve the problem, do not check the answer and give no hints; suggest coming back to the question after the test is finished (the “Finish the test” button). You may explain how to type an answer or a general rule without this problem.',
        review: (n) => 'Review hard ones (' + n + ')', reviewTitle: 'Solve again the problems solved with fewer than three stars or opened via the solution',
      },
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
      keysLabel: 'Javobga qo‘yish', syntaxLink: 'Qanday kiritish', fixParens: (t) => '«' + t + '» qo‘shish', fixParensTitle: 'Javob oxiridagi qavslarni yopish',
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
      help: {
        fnNames: { sin: 'sinus', cos: 'kosinus', tan: 'tangens', cot: 'kotangens', sec: 'sekans', csc: 'kosekans', arcsin: 'arksinus', arccos: 'arkkosinus', arctan: 'arktangens', arccot: 'arkkotangens', sinh: 'giperbolik sinus', cosh: 'giperbolik kosinus', tanh: 'giperbolik tangens', exp: 'eksponenta', ln: 'natural logarifm', lg: 'o‘nli logarifm', log2: '2 asosli logarifm', sqrt: 'kvadrat ildiz', cbrt: 'kub ildiz', abs: 'modul', sigma: 'sigmoida', softplus: 'softplus' },
        outerFn: (o, f, v) => '$' + o + '$ ni hisoblashda qaysi amal oxirgi bajariladi? Bu yerda — ' + f + '. Uning ostidagi hamma narsani $' + v + '$ bilan belgilang va $' + o + '$ ni $' + v + '$ orqali yozing.',
        outerPow: (o, n, v) => '$' + o + '$ ni hisoblashda qaysi amal oxirgi bajariladi? Bu yerda — $' + n + '$-darajaga ko‘tarish. Daraja asosini $' + v + '$ bilan belgilang va $' + o + '$ ni $' + v + '$ orqali yozing.',
        outerExp: (o, a, v) => '$' + o + '$ ni hisoblashda qaysi amal oxirgi bajariladi? Bu yerda — ko‘rsatkichli funksiya: $' + a + '$ ning darajasi. Daraja ko‘rsatkichini $' + v + '$ bilan belgilang va $' + o + '$ ni $' + v + '$ orqali yozing.',
        outerDivPow: (o, k, v) => '$' + o + '$ ni hisoblashda qaysi amal oxirgi bajariladi? Bu yerda — ko‘rsatkichi $' + k + '$ bo‘lgan darajaga bo‘lish. Daraja asosini $' + v + '$ bilan belgilang va $' + o + '$ ni $' + v + '$ orqali yozing.',
        ruleDivPow: (v, k) => "Darajaga bo‘lish: $\\left(\\dfrac{c}{" + v + "^k}\\right)' = -\\dfrac{k\\,c}{" + v + '^{k+1}}$, bu yerda $k = ' + k + '$.',
        outerDiv: (o, v) => '$' + o + '$ ni hisoblashda qaysi amal oxirgi bajariladi? Bu yerda — ifodaga bo‘lish. Maxrajni $' + v + '$ bilan belgilang va $' + o + '$ ni $' + v + '$ orqali yozing.',
        innerToo: 'Bo‘g‘in ichida yana ichma-ich amal bor — zanjir qoidasi bo‘yicha uning hosilasiga ham ko‘paytiring.',
        wrapKeep: 'Ishora, o‘zgarmas ko‘paytuvchi va son-qo‘shiluvchini shu bo‘g‘inda qoldiring.',
        last: (o, v) => 'Bu oxirgi bo‘g‘in: yuqoridagi bo‘g‘inda $' + o + '$ deb belgilaganingizni $' + v + '$ orqali yozing.',
        lastDeeper: (b) => 'Ichida yana bitta ichma-ich amal bor: uni alohida bo‘g‘in bilan ajratish («' + b + '») yoki ichida qoldirish mumkin.',
        ruleTable: (t) => 'Jadvaldan hosila: $' + t + '$.',
        rulePow: (v, n) => 'Daraja hosilasi: $\\left(' + v + "^n\\right)' = n\\," + v + '^{n-1}$, bu yerda $n = ' + n + '$.',
        ruleExpE: (v) => "Eksponenta o‘z hosilasiga teng: $\\left(e^{" + v + "}\\right)' = e^{" + v + '}$.',
        ruleExpA: (v, a) => "Ko‘rsatkichli funksiya hosilasi: $\\left(a^{" + v + "}\\right)' = a^{" + v + '}\\ln a$, bu yerda $a = ' + a + '$.',
        ruleDiv: (v) => "Ifodaga bo‘lish: $\\left(\\dfrac{c}{" + v + "}\\right)' = -\\dfrac{c}{" + v + '^2}$; maxraj daraja bo‘lsa, $\\dfrac{c}{' + v + '^k} = c\\,' + v + '^{-k}$ deb yozish qulayroq.',
        ruleLinear: (v) => '$k' + v + ' + b$ chiziqli funksiyaning hosilasi $k$ ga teng.',
        ruleMixed: 'Bu yerda o‘zgaruvchili qismlarning yig‘indisi yoki ko‘paytmasi: hosilani yig‘indi va ko‘paytma qoidalari bo‘yicha oling.',
        wrapRule: "O‘zgarmas ko‘paytuvchi hosilaga o‘tadi: $(c\\,g)' = c\\,g'$, son-qo‘shiluvchi esa $0$ beradi.",
        constVars: (l) => 'Qolgan o‘zgaruvchilar (' + l + ') — o‘zgarmas.',
      },
      work: {
        helpHint: 'Maslahat', helpMore: 'Yana maslahat', helpAnswer: 'Javob', helpHideAnswer: 'Javobni yashirish',
        helpHintTitle: 'Bosqichma-bosqich maslahat: bu qanday bo‘g‘in, keyin uning hosilasini qanday olish. «Zanjir bo‘g‘inlari» kabi bitta yulduzni oladi.',
        helpAnswerTitle: 'To‘g‘ri bo‘g‘in va uning hosilasi sizning variantingiz yonida. Bitta yulduzni oladi.',
        helpMine: 'Sizning variantingiz', helpRight: 'Javob', helpEmpty: 'hali bo‘sh', helpSame: 'mos keladi', helpDiff: 'javobdagidan boshqacha', helpParse: 'o‘qib bo‘lmadi',
        helpInsert: 'Qo‘yish', helpInsertTitle: 'Javobni shu bo‘g‘in maydonlariga yozish', helpInsertAll: 'Butun zanjirni qo‘yish',
        helpAbove: 'Javob to‘liq javobdagi yoyilma bo‘yicha berilgan, yuqoridagi bo‘g‘inlaringiz esa boshqacha yozilgan. Butun zanjirni qo‘ying yoki u bilan solishtiring.',
        helpTooMany: (d) => 'To‘liq javobda ' + d + ' ta bo‘g‘in — zanjiringiz uzunroq. Pastki bo‘g‘inni olib tashlang yoki butun zanjirni qo‘ying.',
        helpInserted: 'Javob bo‘g‘inga qo‘yildi.', helpInsertedAll: 'Butun zanjir qo‘yildi.',
        helpNone: 'Bu misol uchun bo‘g‘inlar bo‘yicha maslahat yo‘q: funksiya bitta zanjir emas, o‘zgaruvchili qismlarning yig‘indisi yoki ko‘paytmasi.',
        helpSingle: 'Bu misol uchun bo‘g‘inlar bo‘yicha maslahat yo‘q: funksiya elementar, ichma-ich emas, zanjir qoidasi bu yerda kerak emas.',
        helpDeep: (n) => 'Bu misol uchun bo‘g‘inlar bo‘yicha maslahat yo‘q: unda ' + n + ' tadan ortiq ichma-ich amal bor.',
        helpLink: (k) => k + '-bo‘g‘in',
        ctxHelpHints: (l) => 'O‘quvchi bo‘g‘inlar maslahatlarini ochdi: ' + l + '.', ctxHelpAnswers: (l) => 'O‘quvchi bo‘g‘inlar javoblarini ochdi: ' + l + '.',
        title: 'Yechish jarayoni', toggle: 'Yechish jarayonini yig‘ish yoki ochish',
        tabs: { chain: 'Zanjir', lines: 'Hisoblashlar', notes: 'Qaydlar' },
        chainIntro: (first, last) => 'Funksiyani bo‘g‘inlarga ajrating: yuqorisini $' + first + '$ orqali, har bir keyingisini o‘z o‘zgaruvchisi orqali, oxirgisini $' + last + '$ orqali yozing. Har bir bo‘g‘in hosilasini uning o‘z o‘zgaruvchisi bo‘yicha oling. Hammasi yozish davomida darhol tekshiriladi.',
        linkPh: (v) => v + ' orqali ifoda', derPh: (v) => v + ' bo‘yicha hosila',
        linkCol: 'Bo‘g‘in', derCol: 'Uning hosilasi',
        addLink: 'Bo‘g‘in qo‘shish', removeLink: 'Pastki bo‘g‘inni olib tashlash',
        composeOk: 'Bo‘g‘inlar qaytadan dastlabki funksiyaga yig‘iladi — ajratish to‘g‘ri.',
        composeBad: (pt, a, b) => 'Bo‘g‘inlar dastlabki funksiyaga yig‘ilmaydi: ' + pt + ' bo‘lganda zanjir ' + a + ' beradi, funksiya esa — ' + b + '.',
        composeDomain: 'Zanjirni funksiya bilan solishtirib bo‘lmaydi: misol nuqtalarida u aniqlanmagan.',
        composeWait: 'Barcha bo‘g‘inlarni to‘ldiring — mashq ular qaytadan dastlabki funksiyaga yig‘ilishini tekshiradi.',
        noVar: (v) => 'Bo‘g‘inda ' + v + ' yo‘q — zanjir uziladi.',
        wrongVar: (x, v) => 'Bu yerda ' + x + ' bo‘lmasligi kerak: bo‘g‘inni ' + v + ' orqali yozing.',
        derVar: (v) => 'Bo‘g‘in hosilasini ' + v + ' orqali yozing: bo‘g‘inlar yig‘ishda qo‘yiladi.',
        derWait: 'Avval bo‘g‘inning o‘zini yozing.', derWaitInner: 'Avval pastdagi barcha bo‘g‘inlarni yozing.',
        derBad: (v, val, num, given) => v + ' = ' + val + ' bo‘lganda bo‘g‘in hosilasi ' + num + ' ga teng, formulangiz esa ' + given + ' beradi.',
        derDomain: 'Tekshirib bo‘lmaydi: zanjir nuqtalarida formula aniqlanmagan.',
        modeLabel: 'Zanjirni qanday yozish', modeGuided: 'Andoza', modeFree: 'Erkin',
        modeGuidedTitle: 'Bo‘g‘in harflari va hosila belgilari qo‘yilgan; bo‘g‘inlar bo‘yicha maslahat va javoblar bor',
        modeFreeTitle: 'Bo‘sh zanjir: bo‘g‘inlarni o‘zingiz qo‘shasiz, ularga harf tanlaysiz va hosila belgilarini yozasiz',
        freeIntro: (f, x) => 'Erkin yozuv: zanjirni o‘zingiz tuzasiz. Har bir bo‘g‘inning o‘z harfi va ifodasi, uning hosilasining esa belgisi bor: dh/du, ∂h/∂u yoki h\'(u). Yuqori bo‘g‘in — $' + f + '$ funksiyaning o‘zi, pastkisi $' + x + '$ orqali yoziladi. Bo‘g‘inlar tartibi ixtiyoriy — mashq zanjirni harflar bo‘yicha yig‘adi. Bo‘g‘inlar bo‘yicha maslahat va javoblar — «Andoza» rejimida.',
        freeEmpty: 'Zanjir bo‘sh. «Bo‘g‘in qo‘shish» tugmasini bosing, harf va ifodani yozing — masalan, h = √u.',
        freeLink: (k) => k + '-bo‘g‘in', freeRemove: 'Olib tashlash', freeRemoveTitle: (k) => k + '-bo‘g‘inni olib tashlash',
        freeClear: 'Zanjirni tozalash', freeCleared: 'Zanjir tozalandi.',
        namePh: 'harf', nameAria: (k) => k + '-bo‘g‘in harfi', exprPh: 'bo‘g‘in ifodasi', exprAria: (k) => k + '-bo‘g‘in',
        labelAria: (k) => k + '-bo‘g‘in hosilasining belgisi', derPhFree: 'bo‘g‘in hosilasi', derAria: (k) => k + '-bo‘g‘in hosilasi',
        nameBad: 'Bo‘g‘in harfi — bitta lotin yoki yunon harfi, raqam bilan ham bo‘ladi: u, v, θ, u1.',
        nameReserved: (n) => n + ' band: ' + (n === 'e' ? 'bu e soni' : n === 'σ' ? 'bu σ funksiyasi' : 'bu π soni') + '. Boshqa harf tanlang.',
        nameArg: (n) => n + ' — misolning o‘zgaruvchisi. Bo‘g‘inga o‘z harfi kerak, masalan u.',
        nameDup: (n) => n + ' harfi boshqa bo‘g‘inda bor: har bir bo‘g‘inning o‘z harfi bo‘ladi.',
        nameNeed: 'Bo‘g‘in harfini «=» belgisidan chapga yozing.',
        selfRef: (n) => n + ' bo‘g‘ini o‘zi orqali yozilishi mumkin emas.',
        unknownName: (u, x) => u + ' harfi hech bir bo‘g‘inda yo‘q: ' + u + ' = … bo‘g‘inini qo‘shing yoki ' + x + ' orqali yozing.',
        noChainVar: (x) => 'Bo‘g‘inda na boshqa bo‘g‘in harfi, na ' + x + ' bor — zanjir uziladi.',
        twoVars: (a, b) => 'Bo‘g‘in bir vaqtda ' + a + ' va ' + b + ' ga bog‘liq: zanjirda har bir bo‘g‘in bitta o‘zgaruvchining funksiyasi.',
        labelEmpty: (ex) => 'Chapga hosila belgisini yozing, masalan ' + ex + '.',
        labelBad: (ex) => 'Belgi tushunilmadi. Bunday yozing: ' + ex + '.',
        labelTop: (n, ex) => 'Bu ' + n + ' bo‘g‘inining hosilasi: tepada ' + n + ' turishi kerak — ' + ex + '.',
        labelIn: (n, v, ex) => n + ' bo‘g‘ini ' + v + ' orqali yozilgan, demak hosila ' + v + ' bo‘yicha: ' + ex + '.',
        composeCycle: (x) => 'Bo‘g‘inlar bir-biriga aylana bo‘ylab tayanadi: zanjir yuqoridan pastga borib, ' + x + ' da tugashi kerak.',
        composeRoots: (l) => 'Tepada bir nechta bo‘g‘in bor (' + l + '): ulardan hech narsa bog‘liq emas. Yuqori bo‘g‘in bitta — funksiyaning o‘zi bo‘lishi, qolganlari zanjirga kirishi kerak.',
        ctxFree: 'Bo‘g‘inlar zanjiri (erkin yozuv, harflarni o‘quvchi tanlagan) —',
        assembled: 'Bo‘g‘inlar hosilalarini ko‘paytiramiz va bo‘g‘inlarni qaytadan qo‘yamiz:',
        toAnswer: 'Javobga o‘tkazish', transferred: 'Javob maydoniga o‘tkazildi: xohlasangiz soddalashtiring va «Tekshirish»ni bosing.',
        assembledValue: (pt) => 'Endi ' + pt + ' ni qo‘yib, sonni hisoblash qoldi.',
        linesIntro: 'Hosilani qatorma-qator yozing: har bir keyingi qator oldingisini o‘zgartiradi. Enter qatordan pastga nusxa oladi, bo‘sh qatordagi Backspace uni o‘chiradi, Ctrl+Enter oxirgi qatorni javob sifatida yuboradi. Har bir qator tekshiriladi — xato qayerda paydo bo‘lgani ko‘rinadi.',
        linePh: 'masalan, 5(3x+1)^4 · 3', lineNextPh: 'oldingi qatorni o‘zgartiring',
        lineOk: 'to‘g‘ri', lineOkValue: 'qiymat to‘g‘ri', lineApprox: 'yaxlitlash aniqligida to‘g‘ri', lineBad: 'noto‘g‘ri',
        lineBroke: 'Xato shu qatorda paydo bo‘ldi: oldingisi to‘g‘ri.',
        lineFirstBad: 'Birinchi qatorning o‘zi noto‘g‘ri — «Zanjir» varag‘ida bo‘g‘inlar va ularning hosilalarini tekshiring.',
        addLine: 'Qator', lastToAnswer: 'Oxirgi qatorni javobga', noLines: 'Hisoblashlar bo‘sh: kamida bitta qator yozing.',
        notesIntro: 'Erkin qaydlar — so‘zlar va $…$ ichidagi formulalar bilan. Ustoz ularni siz so‘raganingizda ko‘radi.',
        askWork: 'Yechish jarayonini ustoz bilan tekshirish',
        askWorkText: 'Yechish jarayonimni ko‘rib chiqing: zanjir, hisoblashlar va qaydlar. Hammasi to‘g‘rimi? Xato bo‘lsa, birinchi noto‘g‘ri joyni va nima uchunligini ko‘rsating, lekin tayyor javobni bermang.',
        ctxHead: 'O‘quvchining yechish jarayoni (belgilar — mashq tekshiruvi):', ctxChain: 'Bo‘g‘inlar zanjiri —',
        ctxCompose: { ok: 'bo‘g‘inlar dastlabki funksiyaga yig‘iladi', bad: 'bo‘g‘inlar dastlabki funksiyaga YIG‘ILMAYDI', wait: 'hamma bo‘g‘inlar yozilmagan' },
        ctxS: { ok: 'to‘g‘ri', approx: 'yaxlitlash bilan to‘g‘ri', bad: 'noto‘g‘ri', parse: 'tushunilmadi', wait: 'tekshirilmagan', empty: 'bo‘sh' },
        ctxLines: 'Hisoblashlar (har bir qator hosilaga teng bo‘lishi kerak):', ctxFirstBad: 'xato shu yerda paydo bo‘ldi',
        history: 'Urinishlar:', historyTitle: 'Javob maydoniga qaytarish', nextUnsolved: 'Keyingi misol',
        keysFor: 'Kursor turgan maydonga qo‘yish', calcOpen: 'Formula muharriri: kalkulyator, qoralamalar, nuqtadagi qiymat (Alt+E)', calcLabel: (l) => 'Maydon: ' + l,
      },
      flow: {
        orderSummary: (n) => n + ' ta misol', topicsShort: (t) => 'mavzular: ' + t, customShort: 'o‘z so‘rov matni',
        orderMore: 'Yana buyurtma', orderBank: 'To‘plamdan', orderEdit: 'Sozlash', orderFold: 'Sozlamalarni yig‘ish',
        similar: 'O‘xshash misol', similarTitle: 'Tuzilishi xuddi shunday, lekin boshqa sonlar va funksiyalar bilan misol',
        reqSimilar: (list) => 'Har bir misolni quyidagilardan biriga o‘xshash qiling — zanjir tuzilishi bir xil (bo‘g‘inlar soni, tashqi funksiyalar turi, format bir xil), lekin ichida boshqa sonlar va funksiyalar: ' + list + '.',
        reqFocus: (label) => '«' + label + '» xatosiga yo‘l qo‘yish oson bo‘lgan misollarni tanlang — men uni mashq qilmoqchiman.',
        cats: { inner: 'ichki hosila unutilgan', stop: 'zanjir uzilgan', sign: 'ishorada xato', power: 'daraja kamaytirilmagan', expPower: 'eksponentaga daraja qoidasi', product: 'ko‘paytma qoidasi tushib qolgan', argument: 'tashqi hosila ichki bo‘g‘indan olinmagan', wrongVar: 'boshqa o‘zgaruvchi', const: 'noto‘g‘ri ko‘paytuvchi', self: 'hosila o‘rniga funksiya' },
        weakTitle: 'Ko‘p uchraydigan xatolar', weakHint: 'bosilsa, shu xatoni mashq qilish istagi qo‘shiladi', wishFocus: (label) => '«' + label + '» xatosini mashq qilish',
        sumTitle: 'Seriya tugadi',
        sumLine: (solved, total, stars, max) => total + ' tadan ' + solved + ' tasi yechildi · yulduzlar: ' + max + ' tadan ' + stars + '.',
        sumExtra: (hints, shown) => (hints ? 'Maslahatlar: ' + hints + '. ' : '') + (shown ? 'Yechim bo‘yicha ko‘rib chiqildi: ' + shown + '.' : ''),
        sumWeak: 'Bu seriyadagi xatolar:',
        suggest: { harder: 'Hammasi ishonchli yechildi — murakkabroq darajaga o‘tish vaqti.', same: 'Yaxshi sur’at — yana bir seriya bilan mustahkamlang.', repeat: 'Xatolar bo‘ldi — esingizda turganda o‘xshash misollarni yeching.' },
        nextSame: (lv) => 'Yana seriya: ' + lv, nextHarder: (lv) => 'Murakkabroq: ' + lv, nextRepeat: (n) => 'Xatoli misollarga o‘xshash (' + n + ')', nextFocus: (label) => 'Mashq qilish: ' + label,
        keys: 'Alt+, va Alt+. — oldingi va keyingi misol, Alt+H — maslahat',
        cmp: 'Grafikda solishtirish', cmpHide: 'Grafikni yashirish', cmpTitle: 'Javobingiz va to‘g‘ri hosila bitta grafikda — qayerda farq qilishi ko‘rinadi',
        cmpTruth: 'to‘g‘ri hosila', cmpYours: 'sizning javobingiz', cmpAt: 'farq qilgan birinchi nuqta',
        cmpNote: 'Chiziqlar ajralgan joyda formulangiz noto‘g‘ri. Grafik to‘g‘ri formulani ochmaydi va u uchun yulduz olinmaydi.',
        cmpFixed: (t) => 'Kesim: ' + t + '.', cmpSame: 'Bu oraliqda chiziqlar ustma-ust tushadi — xato aniqlanish sohasining boshqa qismida.',
        cmpLabel: 'Grafik: javobingiz va to‘g‘ri hosila',
        retry: 'Qaytadan yechish', retryTitle: 'Yechim va yechish jarayonini yashirib, bu misolni yana bir bor yechish', retryTag: (n) => 'takror' + (n > 1 ? ' ' + n : ''),
        list: (n) => 'Barcha misollar (' + n + ')', listTitle: 'Formulalari va holati bilan barcha misollar ro‘yxati — keraklisini topib ochish', listHide: 'Ro‘yxatni yashirish',
        fAll: 'Barchasi', fOpen: 'Yechilmaganlar', fReview: 'Qiyinlari', listEmpty: 'Bunday misollar yo‘q.', listLabel: 'Ro‘yxat filtri',
        goal: 'Kunlik maqsad', goalOff: 'maqsadsiz', goalN: (n) => n + ' ta misol',
        today: (n, g) => (g ? 'Bugun ' + g + ' tadan ' + n + ' tasi yechildi' : 'Bugun yechildi: ' + n), days: (n) => 'ketma-ket kunlar: ' + n,
        goalDone: (g) => 'Bugungi maqsad bajarildi: ' + g + ' ta misol yechildi. Shunday davom eting!',
        keysHelp: 'Tugmalar', keysTitle: 'Tezkor tugmalar', keysClose: 'Yopish',
        keysList: [['Enter', 'javobni tekshirish (nazorat ishida — yozish)'], ['↑ ↓', 'javob maydonida oldingi urinishlar'], ['Alt + ,   Alt + .', 'oldingi va keyingi misol'], ['Alt + H', 'keyingi maslahat'], ['Alt + E', 'kursor turgan maydon uchun formula muharriri'], ['Alt + I', 'belgilangan matn haqida ustozdan so‘rash'], ['?', 'shu ma’lumotnoma'], ['Esc', 'ma’lumotnoma yoki panelni yopish']],
        share: 'Seriyani ulashish', shareTitle: 'Havolani nusxalash: uni ochgan kishi xuddi shu misollarni oladi — mashq uchun yoki nazorat ishi sifatida',
        shareCopied: (n) => 'Seriya havolasi nusxalandi (' + n + ' ta misol). Uni ochgan kishi xuddi shu misollarni oladi; yechish jarayoni va javoblar havolaga kirmaydi.',
        shareManual: 'Seriya havolasini nusxalang:', shareLink: 'Seriya havolasi',
        shareIn: (n) => 'Havolada ' + n + ' ta misoldan iborat seriya.', shareInExam: ' U nazorat ishi sifatida yuborilgan.',
        shareSkipped: (k) => ' Tekshiruvdan o‘tmagani uchun tashlab ketildi: ' + k + '.', shareAdd: 'Yechish', shareAddExam: 'Nazorat ishi sifatida yechish', shareNo: 'Qo‘shmaslik',
        shareBad: 'Seriya havolasini o‘qib bo‘lmadi: ehtimol, nusxalashda kesilib qolgan.', srcShared: 'havola orqali',
        print: 'Seriyani chop etish', printTitle: 'Seriya misollari va alohida sahifada javoblar — qog‘ozda yechish uchun',
        printHead: (n) => 'Zanjir qoidasi · ' + n + ' ta misol', printName: 'Ism', printDate: 'Sana', printKey: 'Javoblar',
        backupNote: 'Natijalar faqat shu brauzerda saqlanadi.', backupSave: 'Faylga saqlash', backupLoad: 'Fayldan yuklash',
        backupSaveTitle: 'Barcha misollar, yechish jarayoni va hisob bilan fayl — boshqa qurilma yoki brauzerda davom ettirish uchun',
        backupLoadTitle: 'Shu brauzerdagi mashg‘ulotni fayldagisi bilan almashtirish; 15 soniya ichida bekor qilish mumkin',
        backupBad: 'Bu zanjir qoidasi trenajyori fayli emas — hech narsa o‘zgarmadi.',
        restored: (n, k) => 'Mashg‘ulot fayldan yuklandi: ' + n + ' ta misol' + (k ? '; noto‘g‘rilari tashlab yuborildi: ' + k : '') + '.',
        restoredLang: ' Fayl boshqa tilda saqlangan: AI dan olingan misollar o‘sha tilda qoldi.',
        examsTitle: 'Oxirgi nazorat ishlari', sExams: 'nazorat ishi',
        examsLine: (lv, r, n, t) => lv + ' · ' + n + ' tadan ' + r + ' tasi to‘g‘ri · ' + t,
        undo: 'Bekor qilish', cleared: (n) => 'Ro‘yxat tozalandi: ' + n + ' ta misol.', reviewed: (n) => 'Takrorlash uchun: ' + n + ' ta misol — yechimlar va urinishlar yashirildi.', retried: 'Yechim va urinishlar yashirildi — misolni yana bir bor yeching.',
        mode: 'Rejim', modeTrain: 'Mashq', modeExam: 'Nazorat ishi',
        modeNote: 'Nazorat ishida maslahat, grafik, yechish jarayoni va ustoz yo‘q; barcha javoblar uni tugatganingizda birdaniga tekshiriladi.',
        examShort: 'nazorat ishi', answered: 'javob yozildi', examSave: 'Javobni yozish',
        examSaved: 'Javob yozildi. Nazorat ishi tugaguncha uni o‘zgartirish mumkin.',
        examHelp: 'Maslahatlar, grafik, yechish jarayoni va ustoz nazorat ishi tugagach ochiladi.',
        examNext: 'Javobsiz misolga', examFinish: 'Nazorat ishini tugatish',
        examConfirm: (n) => 'Yana ' + n + ' ta misolda javob yo‘q. Nazorat ishini tugatasizmi?',
        examTime: 'Vaqt', examYour: 'Nazorat ishidagi javobingiz:', examNone: 'javob yo‘q edi', examRight: 'to‘g‘ri', examWrong: 'noto‘g‘ri',
        examResult: (r, n, t) => 'Nazorat ishi: ' + n + ' tadan ' + r + ' tasi to‘g‘ri · vaqt ' + t + '.',
        ctxExam: 'Nazorat ishi ketmoqda. Namuna berilmagan: misolni yechma, javobni tekshirma va maslahat berma — savolga nazorat ishi tugagach («Nazorat ishini tugatish» tugmasi) qaytishni taklif qil. Javobni qanday yozishni yoki bu misolsiz umumiy qoidani tushuntirish mumkin.',
        review: (n) => 'Qiyinlarini takrorlash (' + n + ')', reviewTitle: 'Uch yulduzdan kam bilan yechilgan yoki yechim orqali ochilgan misollarni qaytadan yechish',
      },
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
  const MISTAKE_CODES = ['inner', 'stop', 'sign', 'power', 'expPower', 'product', 'argument', 'wrongVar', 'other'];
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
      '- mistakes — 1–3 типичные ошибки: expr — НЕВЕРНЫЙ ответ, к которому ведёт ошибка (в синтаксисе тренажёра), code — вид ошибки (inner, stop, sign, power, expPower, product, argument, wrongVar, other), text — одно предложение, в чём ошибка, на «вы».',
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
      '- mistakes: 1–3 typical mistakes: expr is the WRONG answer the mistake leads to (in the practice syntax), code is the kind of mistake (inner, stop, sign, power, expPower, product, argument, wrongVar, other), text is one sentence explaining the mistake, addressed to the student.',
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
      '- mistakes — 1–3 ta odatiy xato: expr — xato olib keladigan NOTO‘G‘RI javob (mashq sintaksisida), code — xato turi (inner, stop, sign, power, expPower, product, argument, wrongVar, other), text — xato nimada ekanini tushuntiruvchi bitta gap, «siz» deb.',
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
        mistakes: { type: 'array', items: obj({ expr: str, code: { type: 'string', enum: MISTAKE_CODES }, text: str }) },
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
  const DEFAULT_ORDER = { level: 1, kinds: ['derivative'], topics: [], count: 3, mode: 'train', wishes: '', custom: null };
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
  /**
   * Вставка с клавиатуры формул в поле: value — текст, [a, z) — выделение, ins — вставка.
   * Функция или «(» при выделенном фрагменте оборачивает его: выделил 4x, нажал sin — sin(4x).
   * Ответ: {value, caret}.
   */
  function keyInsert(value, a, z, ins) {
    const lo = Math.max(0, Math.min(a, z, value.length)), hi = Math.min(value.length, Math.max(a, z));
    const sel = value.slice(lo, hi);
    const text = sel && /\($/.test(ins) ? ins + sel + ')' : ins;
    return { value: value.slice(0, lo) + text + value.slice(hi), caret: lo + text.length };
  }

  /** Если формуле не хватает только закрывающих скобок в конце — она же с ними, иначе null. */
  function closeParens(src, vars) {
    let open = 0;
    for (const ch of String(src)) {
      if ('([{'.includes(ch)) open++;
      else if (')]}'.includes(ch)) open--;
      if (open < 0) return null;
    }
    if (open < 1 || open > 9) return null;
    const fixed = String(src).replace(/\s+$/, '') + ')'.repeat(open);
    return MC.expr.compile(fixed, vars).ok ? fixed : null;
  }

  /**
   * Значение формулы без переменных для строки «Вы ввели»: {sign: '=' | '≈', text} или null
   * (не число, одно число как есть, не определено). Для 2sqrt(2) — «≈ 2,8284», для 3/4 — «= 0,75».
   */
  function previewValue(c, lang) {
    if (!c || !c.ok || c.vars.length) return null;
    const a = c.ast.t === 'neg' ? c.ast.a : c.ast;
    if (a.t === 'num') return null;
    let v;
    try {
      v = c.eval({});
    } catch (e) {
      return null;
    }
    if (!Number.isFinite(v) || Math.abs(v) > 1e9) return null;
    const exact = Math.abs(v - Number(v.toFixed(4))) < 1e-9;
    return { sign: exact ? '=' : '≈', text: fmtNum(v, lang, 4) };
  }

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
      mistakes: mistakes.map((m) => ({ expr: m.expr, code: MISTAKE_CODES.includes(m.code) && m.code !== 'other' ? m.code : undefined, text: m.text || (m.code && (MISTAKES[lang] || MISTAKES.ru)[m.code]) || '' })),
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
    }) + (o.similar && o.similar.length ? '\n' + L.flow.reqSimilar(o.similar.slice(0, 5).join('; ')) : '')
      + (o.focus && L.flow.cats[o.focus] ? '\n' + L.flow.reqFocus(L.flow.cats[o.focus]) : '');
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
    // подсказка к звену цепочки — та же помощь, что «Звенья цепочки»; открытый ответ звена — ещё звезда
    const help = st.help || {};
    const hinted = st.layers || Object.keys(help.h || {}).length > 0;
    const shown = Object.keys(help.a || {}).length > 0;
    return Math.max(1, 3 - (st.hints || 0) - (hinted ? 1 : 0) - (shown ? 1 : 0) - (st.wrong > 0 ? 1 : 0));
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
    if (p.exam && !p.examDone) {
      return [
        L.ctxHead(i + 1, list.length, L.levels[p.level - 1].name, L.kinds[p.kind], p.source === 'bank' ? L.srcBank : L.srcAi),
        L.ctxStatement + ' $' + s.formula + '$. ' + s.task,
        '',
        L.flow.ctxExam,
      ].join('\n');
    }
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
    const work = workText(p, lang);
    if (work) lines.push(work);
    if (st.draft && st.draft.trim()) lines.push(L.ctxDraft + '\n"""\n' + st.draft.trim().slice(0, 1500) + '\n"""');
    return lines.join('\n');
  }

  /* =================================================================================
   * Ход решения: цепочка звеньев и выкладки — проверка по мере ввода (чистая логика)
   * ================================================================================= */
  const LINK_NAMES = ['u', 'v', 'z', 't', 's', 'q', 'r', 'k'];
  const MIN_LINKS = 2;
  const MAX_LINKS = 5;

  /** Имена промежуточных переменных цепочки из n звеньев: u, v, … (не совпадают с переменными примера). */
  function chainNames(p, n) {
    const used = new Set(p.fn.args.concat(['e', p.fn.name]));
    return LINK_NAMES.filter((v) => !used.has(v)).slice(0, Math.max(0, n - 1));
  }

  /** Устройство цепочки: для каждого звена — что оно задаёт (out), через что (in) и какие переменные в нём допустимы. */
  function chainRows(p, n) {
    const V = chainNames(p, n);
    const others = p.fn.args.filter((a) => a !== p.wrt);
    const rows = [];
    for (let i = 0; i < n; i++) {
      const inner = i < n - 1;
      const vars = inner ? [V[i]].concat(others) : p.fn.args.slice();
      const out = i === 0 ? p.fn.name : V[i - 1];
      const inn = inner ? V[i] : p.wrt;
      const partial = vars.length > 1;
      const d = partial ? '\\partial ' : 'd';
      rows.push({ out, in: inn, vars, partial, dtex: '\\dfrac{' + d + out + '}{' + d + inn + '}' });
    }
    return rows;
  }

  const rangesOf = (p) => {
    const r = {};
    p.vars.forEach((v) => (r[v.name] = [v.min, v.max]));
    return r;
  };

  /**
   * Проверка цепочки ученика: links — [{e: звено, d: его производная}], сверху вниз (внешнее звено первое).
   * Ответ: {rows: [{…row, link: {status, msg, tex}, der: {status, msg, tex}}], compose: {status, msg}, assembled}.
   * status: empty | parse | ok | bad | wait. Звено само по себе не «верно» и не «неверно» — верна ли вся цепочка,
   * решает compose (звенья собираются обратно в функцию); производная звена сверяется с численной производной
   * его же формулы в точках, через которые проходит цепочка ученика.
   */
  function checkChain(p, links, lang = 'ru') {
    const W = S(lang).work;
    const n = links.length;
    const rows = chainRows(p, n);
    const decimal = lang === 'en' ? '.' : ',';
    const fnc = E().compile(p.fn.expr, p.fn.args);
    const res = rows.map((row, i) => {
      const lk = links[i] || {};
      const out = Object.assign({}, row, { link: { status: 'empty' }, der: { status: 'empty' } });
      const e = String(lk.e || '').trim();
      if (e) {
        const c = E().compile(e, row.vars);
        if (!c.ok) {
          const x = c.error.extra;
          const msg = c.error.code === 'unknown' && i < n - 1 && p.fn.args.includes(x) ? W.wrongVar(x, row.in) : parseMessage(c.error, lang, row.vars);
          out.link = { status: 'parse', msg };
        } else if (!c.vars.includes(row.in)) out.link = { status: 'bad', msg: W.noVar(row.in), tex: c.tex(decimal), c };
        else out.link = { status: 'ok', tex: c.tex(decimal), c };
      }
      const d = String(lk.d || '').trim();
      if (d) {
        const c = E().compile(d, row.vars);
        if (!c.ok) {
          const x = c.error.extra;
          const msg = c.error.code === 'unknown' && x !== row.in && (p.fn.args.includes(x) || chainNames(p, MAX_LINKS).includes(x)) ? W.derVar(row.in) : parseMessage(c.error, lang, row.vars);
          out.der = { status: 'parse', msg };
        } else out.der = { status: 'wait', tex: c.tex(decimal), c };
      }
      return out;
    });

    // точки, через которые проходит цепочка: значения всех промежуточных переменных снизу вверх
    const ranges = rangesOf(p);
    const pts = E().samplePoints(ranges, 300, 17); // с запасом для узкой области; цикл ниже останавливается на 10 точках
    const scopeAt = (pt, upto) => {
      // заполнить переменные звеньев от нижнего до звена upto (не включая его самого)
      const s = Object.assign({}, pt);
      for (let i = n - 1; i > upto; i--) {
        const c = res[i].link.c;
        if (!c) return null;
        s[rows[i].out] = c.eval(s);
      }
      return s;
    };

    // производные звеньев
    res.forEach((r, i) => {
      if (r.der.status !== 'wait') return;
      if (!r.link.c) {
        r.der.msg = W.derWait;
        return;
      }
      let tested = 0;
      let blocked = false;
      for (const pt of pts) {
        const s = scopeAt(pt, i);
        if (!s) {
          blocked = true;
          break;
        }
        const num = E().derivative(r.link.c.eval, s, r.in);
        const g = r.der.c.eval(s);
        if (!E().finite(num) || !E().finite(g)) continue;
        tested++;
        if (!E().close(num, g, 2e-5)) {
          r.der.status = 'bad';
          r.der.msg = W.derBad(r.in, fmtNum(s[r.in], lang, 3), fmtNum(num, lang, 4), fmtNum(g, lang, 4));
          return;
        }
        if (tested >= 10) break;
      }
      if (blocked) r.der.msg = W.derWaitInner;
      else if (tested < 4) {
        r.der.status = 'bad';
        r.der.msg = W.derDomain;
      } else r.der.status = 'ok';
    });

    // собирается ли цепочка в функцию
    let compose = { status: 'wait', msg: W.composeWait };
    const parsed = res.every((r) => r.link.c);
    if (parsed && fnc.ok) {
      const eq = E().equivalent((pt) => {
        const s = scopeAt(pt, 0);
        return s ? res[0].link.c.eval(s) : NaN;
      }, fnc.eval, ranges, { n: 10, seed: 13 });
      if (eq.ok) compose = { status: 'ok', msg: W.composeOk };
      else if (eq.undefinedDomain) compose = { status: 'bad', msg: W.composeDomain };
      else compose = { status: 'bad', msg: W.composeBad(pointText(eq.at.point, p.fn.args, lang), fmtNum(eq.at.a, lang, 4), fmtNum(eq.at.b, lang, 4)) };
      // отдельное звено с ошибкой — тоже «неверно», чтобы было видно, что чинить
      if (compose.status === 'ok') res.forEach((r) => r.link.status === 'bad' || (r.link.status = 'ok'));
    }

    // сборка по цепному правилу
    let assembled = null;
    if (compose.status === 'ok' && res.every((r) => r.der.status === 'ok')) {
      const map = {};
      for (let i = n - 1; i >= 1; i--) map[rows[i].out] = E().substitute(res[i].link.c.ast, map);
      const factors = res.map((r) => E().substitute(r.der.c.ast, map));
      const prod = factors.reduce((a, b) => ({ t: 'mul', a, b }));
      const text = E().toText(prod);
      const check = E().compile(text, p.fn.args);
      assembled = {
        text,
        tex: E().toTeX(prod, decimal),
        chainTex: rows.map((r) => r.dtex).join('\\cdot '),
        ok: check.ok,
      };
    }
    return { rows: res.map((r) => ({ out: r.out, in: r.in, vars: r.vars, partial: r.partial, dtex: r.dtex, link: strip(r.link), der: strip(r.der) })), compose, assembled };
  }
  const strip = (x) => ({ status: x.status, msg: x.msg, tex: x.tex });

  /* ---------- свободная запись цепочки: ученик сам выбирает буквы звеньев и пишет обозначения производных ---------- */
  const FREE_MAX = 6;
  const NAME_RE = /^[a-zA-Zα-ωΑ-Ω][0-9]?$/;
  const NAME_SRC = '([a-zA-Zα-ωΑ-Ω][0-9]?)';
  const RESERVED = { e: 'e', 'π': 'pi', 'σ': 'sigma' };
  const nameTex = (n) => {
    const c = E().compile(n, [n]);
    return c.ok ? c.tex('.') : n;
  };

  /**
   * Обозначение производной, как его пишет ученик: dh/du, ∂h/∂u, d h / d u, h'(u), h'_u, h'.
   * Ответ: {top, by, partial, prime} (by — null у «h'») или null — не разобрано.
   */
  function parseDerLabel(src) {
    const s = String(src || '').replace(/\s+/g, '').replace(/[’′`]/g, "'").replace(/\\partial|δ/g, '∂');
    if (!s) return null;
    let m = new RegExp('^(d|∂)' + NAME_SRC + '/(d|∂)' + NAME_SRC + '$').exec(s);
    if (m) return { top: m[2], by: m[4], partial: m[1] === '∂' || m[3] === '∂', prime: false };
    m = new RegExp('^\\\\?d?frac\\{(d|∂)' + NAME_SRC + '\\}\\{(d|∂)' + NAME_SRC + '\\}$').exec(s.replace(/^\\dfrac|^\\frac/, 'frac'));
    if (m) return { top: m[2], by: m[4], partial: m[1] === '∂' || m[3] === '∂', prime: false };
    m = new RegExp('^' + NAME_SRC + "'(?:\\(" + NAME_SRC + '\\)|_\\{?' + NAME_SRC + '\\}?)?$').exec(s);
    if (m) return { top: m[1], by: m[2] || m[3] || null, partial: false, prime: true };
    return null;
  }
  function derLabelTex(lb, by) {
    const v = lb.by || by;
    if (lb.prime) return nameTex(lb.top) + "'" + (v ? '(' + nameTex(v) + ')' : '');
    const d = lb.partial ? '\\partial ' : 'd';
    return '\\dfrac{' + d + nameTex(lb.top) + '}{' + d + nameTex(v) + '}';
  }
  /** Как правильно записать обозначение производной звена name по in — в том виде, что выбрал ученик. */
  function labelExample(name, inn, lb) {
    if (lb && lb.prime) return name + "'(" + inn + ')';
    const d = lb && lb.partial ? '∂' : 'd';
    return d + name + '/' + d + inn;
  }

  /**
   * Проверка свободной цепочки: links — [{n: буква, e: звено, l: обозначение производной, d: производная}] в любом
   * порядке. Цепочка собирается по буквам: верхнее звено — то, от которого ничего не зависит, дальше — по букве,
   * через которую оно записано, до переменной дифференцирования.
   * Ответ: {rows: [{name, link, label, der: {status, msg, tex}, in}], order: [индексы сверху вниз], compose, assembled}.
   */
  function checkFree(p, links, lang = 'ru') {
    const W = S(lang).work;
    const decimal = lang === 'en' ? '.' : ',';
    const args = p.fn.args;
    const x = p.wrt;
    const fnc = E().compile(p.fn.expr, args);
    const res = links.map(() => ({ name: { status: 'empty' }, link: { status: 'empty' }, label: { status: 'empty' }, der: { status: 'empty' }, in: null }));
    // буквы
    const raw = links.map((l) => String((l && l.n) || '').trim());
    const names = [];
    raw.forEach((n, i) => {
      const r = res[i].name;
      if (!n) return;
      if (!NAME_RE.test(n)) Object.assign(r, { status: 'parse', msg: W.nameBad });
      else if (RESERVED[n] || n === 'pi') Object.assign(r, { status: 'bad', msg: W.nameReserved(n) });
      else if (args.includes(n)) Object.assign(r, { status: 'bad', msg: W.nameArg(n) });
      else if (raw.indexOf(n) !== i) Object.assign(r, { status: 'bad', msg: W.nameDup(n) });
      else {
        Object.assign(r, { status: 'ok', tex: nameTex(n) });
        names.push(n);
      }
    });
    const nameOf = (i) => (res[i].name.status === 'ok' ? raw[i] : null);
    // звенья
    links.forEach((l, i) => {
      const src = String((l && l.e) || '').trim();
      if (!src) return;
      const self = nameOf(i);
      const vars = names.filter((n) => n !== self).concat(args);
      const c = E().compile(src, vars);
      const out = res[i];
      if (!c.ok) {
        const u = c.error.extra;
        let msg = parseMessage(c.error, lang, vars);
        if (c.error.code === 'unknown' && u === self) msg = W.selfRef(self);
        else if (c.error.code === 'unknown' && typeof u === 'string' && NAME_RE.test(u) && !RESERVED[u]) msg = W.unknownName(u, x);
        out.link = { status: 'parse', msg };
        return;
      }
      const tex = c.tex(decimal);
      const cv = c.vars.filter((v) => v === x || names.includes(v));
      if (!cv.length) out.link = { status: 'bad', msg: W.noChainVar(x), tex, c };
      else if (cv.length > 1) out.link = { status: 'bad', msg: W.twoVars(cv[0], cv[1]), tex, c };
      else {
        out.link = { status: 'ok', tex, c };
        out.in = cv[0];
      }
    });
    // значения звеньев в точке: снизу вверх, пока что-то вычисляется
    const usable = links.map((_, i) => !!(nameOf(i) && res[i].link.status === 'ok'));
    const resolve = (pt) => {
      const s = Object.assign({}, pt);
      let moved = true;
      while (moved) {
        moved = false;
        links.forEach((_, i) => {
          const n = nameOf(i);
          if (!usable[i] || n in s || !(res[i].in in s)) return;
          s[n] = res[i].link.c.eval(s);
          moved = true;
        });
      }
      return s;
    };

    // порядок цепочки: верхнее звено — то, через которое не записано ни одно другое
    let compose = { status: 'wait', msg: W.composeWait };
    let order = null;
    const filled = links.filter((l) => String(l.n || '').trim() || String(l.e || '').trim());
    if (!filled.length) compose = { status: 'empty', msg: '' };
    else if (links.every((_, i) => usable[i])) {
      const used = new Set(links.map((_, i) => res[i].in));
      const roots = links.map((_, i) => i).filter((i) => !used.has(nameOf(i)));
      if (!roots.length) compose = { status: 'bad', msg: W.composeCycle(x) };
      else if (roots.length > 1) compose = { status: 'bad', msg: W.composeRoots(roots.map(nameOf).join(', ')) };
      else {
        order = [];
        const seen = new Set();
        let i = roots[0];
        while (i >= 0 && !seen.has(i)) {
          seen.add(i);
          order.push(i);
          const v = res[i].in;
          i = v === x ? -1 : links.findIndex((_, j) => nameOf(j) === v);
        }
        if (i >= 0 || order.length < links.length) {
          compose = { status: 'bad', msg: W.composeCycle(x) };
          order = null;
        } else if (fnc.ok) {
          const top = nameOf(order[0]);
          const eq = E().equivalent((pt) => resolve(pt)[top], fnc.eval, rangesOf(p), { n: 10, seed: 13 });
          if (eq.ok) compose = { status: 'ok', msg: W.composeOk };
          else if (eq.undefinedDomain) compose = { status: 'bad', msg: W.composeDomain };
          else compose = { status: 'bad', msg: W.composeBad(pointText(eq.at.point, args, lang), fmtNum(eq.at.a, lang, 4), fmtNum(eq.at.b, lang, 4)) };
        }
      }
    }

    // обозначения производных
    links.forEach((l, i) => {
      const src = String((l && l.l) || '').trim();
      const out = res[i];
      const n = nameOf(i);
      if (!src) {
        if (String((l && l.d) || '').trim()) out.label = { status: 'parse', msg: W.labelEmpty(labelExample(n || p.fn.name, out.in || x)) };
        return;
      }
      const lb = parseDerLabel(src);
      if (!lb) {
        out.label = { status: 'parse', msg: W.labelBad(labelExample(n || p.fn.name, out.in || x)) };
        return;
      }
      out.label = { status: 'wait', tex: derLabelTex(lb, out.in), lb };
      if (n && lb.top !== n) out.label = { status: 'bad', msg: W.labelTop(n, labelExample(n, out.in || x, lb)), tex: out.label.tex, lb };
      else if (out.in && lb.by && lb.by !== out.in) out.label = { status: 'bad', msg: W.labelIn(n, out.in, labelExample(n, out.in, lb)), tex: out.label.tex, lb };
      else if (n && out.in) out.label.status = 'ok';
    });

    // производные звеньев: в точках, через которые проходит цепочка ученика
    const pts = E().samplePoints(rangesOf(p), 300, 17);
    const allVars = names.concat(args);
    links.forEach((l, i) => {
      const src = String((l && l.d) || '').trim();
      if (!src) return;
      const out = res[i];
      const c = E().compile(src, allVars);
      if (!c.ok) {
        const u = c.error.extra;
        let msg = parseMessage(c.error, lang, allVars);
        if (c.error.code === 'unknown' && typeof u === 'string' && NAME_RE.test(u) && !RESERVED[u]) msg = W.unknownName(u, x);
        out.der = { status: 'parse', msg };
        return;
      }
      out.der = { status: 'wait', tex: c.tex(decimal), c };
      if (!usable[i]) {
        out.der.msg = W.derWait;
        return;
      }
      let tested = 0;
      let blocked = false;
      for (const pt of pts) {
        const s = resolve(pt);
        if (!(out.in in s) || c.vars.some((v) => !(v in s))) {
          blocked = true;
          break;
        }
        const num = E().derivative(out.link.c.eval, s, out.in);
        const g = c.eval(s);
        if (!E().finite(num) || !E().finite(g)) continue;
        tested++;
        if (!E().close(num, g, 2e-5)) {
          out.der.status = 'bad';
          out.der.msg = W.derBad(out.in, fmtNum(s[out.in], lang, 3), fmtNum(num, lang, 4), fmtNum(g, lang, 4));
          return;
        }
        if (tested >= 10) break;
      }
      if (blocked) out.der.msg = W.derWaitInner;
      else if (tested < 4) {
        out.der.status = 'bad';
        out.der.msg = W.derDomain;
      } else out.der.status = 'ok';
    });

    // сборка по цепному правилу — в порядке цепочки, как бы ни были записаны звенья
    let assembled = null;
    if (compose.status === 'ok' && order.every((i) => res[i].der.status === 'ok' && res[i].label.status === 'ok')) {
      const map = {};
      for (let k = order.length - 1; k >= 0; k--) map[nameOf(order[k])] = E().substitute(res[order[k]].link.c.ast, map);
      const factors = order.map((i) => E().substitute(res[i].der.c.ast, map));
      const prod = factors.reduce((a, b) => ({ t: 'mul', a, b }));
      const text = E().toText(prod);
      assembled = {
        text,
        tex: E().toTeX(prod, decimal),
        chainTex: order.map((i) => res[i].label.tex).join('\\cdot '),
        ok: E().compile(text, args).ok,
      };
    }
    return {
      rows: res.map((r) => ({ in: r.in, name: strip(r.name), link: strip(r.link), label: strip(r.label), der: strip(r.der) })),
      order,
      compose,
      assembled,
    };
  }

  /**
   * Проверка выкладок: каждая строка — выражение, равное искомой производной (или число — её значению в точке).
   * Ответ: [{status: empty|parse|ok|approx|bad, msg, tex, first?}] — first у первой неверной строки.
   */
  function checkLines(p, lines, lang = 'ru') {
    const W = S(lang).work;
    const decimal = lang === 'en' ? '.' : ',';
    const answer = E().compile(p.answer.expr, p.fn.args);
    const ranges = rangesOf(p);
    let prevOk = null;
    let firstBad = false;
    return lines.map((raw) => {
      const src = String(raw || '').trim();
      if (!src) return { status: 'empty' };
      const c = E().compile(src, p.fn.args);
      if (!c.ok) return { status: 'parse', msg: parseMessage(c.error, lang, p.fn.args) };
      const tex = c.tex(decimal);
      let status;
      if (!c.vars.length && p.kind === 'value') {
        const v = c.eval({});
        if (E().close(v, p.value, 1e-6)) status = 'ok';
        else if (/^-?\d*[.,]\d+$/.test(src.replace(/\s/g, '').replace('−', '-')) && Math.abs(v - p.value) <= 0.006 * Math.max(1, Math.abs(p.value))) status = 'approx';
        else status = 'bad';
      } else {
        const eq = E().equivalent(c.eval, answer.eval, ranges, { n: 10, seed: 101 });
        status = eq.ok ? 'ok' : 'bad';
      }
      const out = { status, tex, msg: status === 'ok' ? (p.kind === 'value' && !c.vars.length ? W.lineOkValue : W.lineOk) : status === 'approx' ? W.lineApprox : W.lineBad };
      if (status === 'bad' && !firstBad) {
        firstBad = true;
        out.first = true;
        out.msg = prevOk ? W.lineBroke : W.lineFirstBad;
      }
      prevOk = status !== 'bad';
      return out;
    });
  }

  /** Ход решения ученика для наставника: цепочка, производные звеньев, выкладки — с отметками проверки. */
  function workText(p, lang = 'ru') {
    const W = S(lang).work;
    const st = p.st || {};
    const out = [];
    const links = (st.chain && st.chain.links) || [];
    if (links.some((l) => (l.e || '').trim() || (l.d || '').trim())) {
      const ch = checkChain(p, links, lang);
      out.push(W.ctxChain + ' ' + W.ctxCompose[ch.compose.status === 'ok' ? 'ok' : ch.compose.status === 'bad' ? 'bad' : 'wait']);
      ch.rows.forEach((r, i) => {
        const l = links[i] || {};
        out.push('- ' + r.out + ' = `' + ((l.e || '').trim() || '…') + '` (' + W.ctxS[r.link.status] + '); d' + r.out + '/d' + r.in + ' = `' + ((l.d || '').trim() || '…') + '` (' + W.ctxS[r.der.status] + ')');
      });
      const help = st.help || {};
      const used = (o) => Object.keys(o || {}).map((k) => Number(k) + 1).sort((a, b) => a - b).join(', ');
      if (Object.keys(help.h || {}).length) out.push(W.ctxHelpHints(used(help.h)));
      if (Object.keys(help.a || {}).length) out.push(W.ctxHelpAnswers(used(help.a)));
    }
    const free = (st.chain && st.chain.free) || [];
    if (free.some((l) => ['n', 'e', 'l', 'd'].some((k) => String(l[k] || '').trim()))) {
      const ch = checkFree(p, free, lang);
      out.push(W.ctxFree + ' ' + W.ctxCompose[ch.compose.status === 'ok' ? 'ok' : ch.compose.status === 'bad' ? 'bad' : 'wait']);
      const at = (v) => String(v || '').trim() || '…';
      (ch.order || free.map((_, i) => i)).forEach((i) => {
        const l = free[i];
        const r = ch.rows[i];
        const nameBad = r.name.status === 'bad' || r.name.status === 'parse';
        out.push('- ' + at(l.n) + ' = `' + at(l.e) + '` (' + W.ctxS[nameBad ? r.name.status : r.link.status] + '); ' + at(l.l) + ' = `' + at(l.d) + '` (' + W.ctxS[r.label.status === 'bad' || r.label.status === 'parse' ? r.label.status : r.der.status] + ')');
      });
      if (ch.compose.status === 'bad') out.push(ch.compose.msg);
    }
    const lines = (st.lines || []).filter((l) => String(l || '').trim());
    if (lines.length) {
      const res = checkLines(p, lines, lang);
      out.push(W.ctxLines);
      lines.forEach((l, i) => out.push((i + 1) + ') `' + l.trim() + '` — ' + W.ctxS[res[i].status] + (res[i].first ? ' (' + W.ctxFirstBad + ')' : '')));
    }
    return out.length ? W.ctxHead + '\n' + out.join('\n') : '';
  }

  /* =================================================================================
   * Помощь по звеньям цепочки: подсказка и ответ для каждого звена
   * ================================================================================= */
  const PH = (i) => '#' + i; // временное имя переменной звена при разложении
  const unparen = (x) => (x.t === 'paren' ? unparen(x.a) : x);

  /**
   * Каноническое разложение функции на звенья. С функции снимается внешнее нелинейное действие — функция из
   * таблицы, степень, показательная функция, деление на выражение, — пока под ним не останется сама переменная.
   * Линейная «обёртка» (знак, постоянный множитель и слагаемое) остаётся в своём звене: −3sin²(2x) → −3u², u = sin v,
   * v = 2x. Ответ — AST звеньев сверху вниз (в звене i вместо внутреннего — переменная PH(i), в последнем — p.wrt)
   * или null, если функция не цепочка: произведение или сумма двух частей, зависящих от переменной.
   */
  function chainPlan(p) {
    const plan = peelAll(p);
    return plan && plan.length >= MIN_LINKS && plan.length <= MAX_LINKS ? plan : null;
  }

  /** Разложение без ограничений на число звеньев (null — функцию не разобрать). */
  function peelAll(p) {
    const c = E().compile(p.fn.expr, p.fn.args);
    if (!c.ok) return null;
    const wrt = p.wrt;
    const dep = (x) => E().varsOf(x).has(wrt);
    function peel(x, ph) {
      const into = (k) => {
        const r = peel(x[k], ph);
        return r && { outer: Object.assign({}, x, { [k]: r.outer }), inner: r.inner };
      };
      const at = (k) => {
        const A = unparen(x[k]);
        if (A.t === 'var' && A.n === wrt) return null; // под действием — сама переменная: звено последнее
        return { outer: Object.assign({}, x, { [k]: { t: 'var', n: ph } }), inner: A };
      };
      switch (x.t) {
        case 'paren': case 'neg': return into('a');
        case 'add': case 'sub': case 'mul':
          if (dep(x.a) && dep(x.b)) return null;
          return into(dep(x.a) ? 'a' : 'b');
        case 'div': {
          if (!dep(x.b)) return into('a');
          if (dep(x.a)) return null;
          // c/(…)ᵏ — одно действие «деление на степень»: звено c/uᵏ, а не c/u и u = vᵏ
          const B = unparen(x.b);
          if (B.t === 'pow' && !dep(B.b)) {
            const A = unparen(B.a);
            if (A.t === 'var' && A.n === wrt) return null;
            return { outer: Object.assign({}, x, { b: Object.assign({}, B, { a: { t: 'var', n: ph } }) }), inner: A };
          }
          return at('b');
        }
        case 'pow':
          if (dep(x.a) && dep(x.b)) return null;
          return at(dep(x.a) ? 'a' : 'b');
        case 'fn': return at('a');
        default: return null;
      }
    }
    const plan = [];
    let cur = c.ast;
    for (let i = 0; i <= MAX_LINKS; i++) {
      const r = peel(cur, PH(i));
      if (!r) {
        plan.push(cur);
        break;
      }
      plan.push(r.outer);
      cur = r.inner;
    }
    return plan;
  }

  /** Почему у примера нет помощи по звеньям: mixed — сумма или произведение частей с переменной, single — вложенности
   * нет, deep — вложенных действий больше MAX_LINKS; null — помощь есть. */
  function chainWhyNot(p) {
    const plan = peelAll(p);
    if (!plan) return 'mixed';
    if (plan.length > MAX_LINKS) return 'deep';
    if (plan.length >= MIN_LINKS) return null;
    return coreOf(plan[0], p.wrt).kind === 'mixed' ? 'mixed' : 'single';
  }

  /**
   * Внешнее действие звена (для подсказки): {kind: fn|pow|exp|div|linear|mixed, f?, node?, wrapped}. wrapped — есть
   * линейная обёртка (знак, множитель, слагаемое) вокруг действия.
   */
  function coreOf(ast, v) {
    const dep = (x) => E().varsOf(x).has(v);
    let wrapped = false;
    let x = ast;
    for (;;) {
      switch (x.t) {
        case 'paren': x = x.a; continue;
        case 'neg': wrapped = true; x = x.a; continue;
        case 'add': case 'sub': case 'mul':
          if (dep(x.a) && dep(x.b)) return { kind: 'mixed', wrapped };
          wrapped = true;
          x = dep(x.a) ? x.a : x.b;
          continue;
        case 'div':
          if (dep(x.b)) {
            if (dep(x.a)) return { kind: 'mixed', wrapped };
            const B = unparen(x.b);
            return B.t === 'pow' && !dep(B.b) ? { kind: 'divpow', node: B, wrapped } : { kind: 'div', node: x, wrapped };
          }
          wrapped = true;
          x = x.a;
          continue;
        case 'pow':
          if (dep(x.a) && dep(x.b)) return { kind: 'mixed', wrapped };
          return { kind: dep(x.a) ? 'pow' : 'exp', node: x, wrapped };
        case 'fn': return { kind: 'fn', f: x.f, node: x, wrapped };
        default: return { kind: 'linear', wrapped };
      }
    }
  }

  /** Две подсказки к звену: что это за звено и как взять его производную (TeX — в $…$). */
  function linkHints(ast, row, i, n, depth, lang) {
    const H = S(lang).help;
    const decimal = lang === 'en' ? '.' : ',';
    const v = row.in;
    const core = coreOf(ast, v);
    const name = (f) => H.fnNames[f] || f;
    const tex = (a) => E().toTeX(a, decimal);
    const V = { t: 'var', n: v };
    // 1. что за звено
    let first;
    if (i < n - 1) {
      if (core.kind === 'fn') first = H.outerFn(row.out, name(core.f), v);
      else if (core.kind === 'pow') first = H.outerPow(row.out, tex(unparen(core.node.b)), v);
      else if (core.kind === 'exp') first = H.outerExp(row.out, tex(unparen(core.node.a)), v);
      else if (core.kind === 'divpow') first = H.outerDivPow(row.out, tex(unparen(core.node.b)), v);
      else first = H.outerDiv(row.out, v);
      if (core.wrapped) first += ' ' + H.wrapKeep;
    } else {
      first = H.last(row.out, v);
      if (depth > n) first += ' ' + H.lastDeeper(S(lang).work.addLink);
    }
    // 2. как взять производную
    let second;
    if (core.kind === 'fn') {
      const f = { t: 'fn', f: core.f, a: V };
      const d = E().diff(f, v);
      const bare = (t) => t.replace(/\\left\(([a-zA-Z])\\right\)/g, '{$1}');
      second = d ? H.ruleTable(bare('\\left(' + tex(f) + "\\right)' = " + tex(d))) : H.ruleMixed;
    } else if (core.kind === 'pow') second = H.rulePow(v, tex(unparen(core.node.b)));
    else if (core.kind === 'exp') {
      const base = unparen(core.node.a);
      second = base.t === 'const' && base.n === 'e' ? H.ruleExpE(v) : H.ruleExpA(v, tex(base));
    } else if (core.kind === 'div') second = H.ruleDiv(v);
    else if (core.kind === 'divpow') second = H.ruleDivPow(v, tex(unparen(core.node.b)));
    else if (core.kind === 'linear') second = H.ruleLinear(v);
    else second = H.ruleMixed;
    if (core.wrapped && core.kind !== 'linear') second += ' ' + H.wrapRule;
    if (i === n - 1 && depth > n) second += ' ' + H.innerToo;
    if (row.vars.length > 1) second += ' ' + H.constVars('$' + row.vars.filter((x) => x !== v).join(',\\ ') + '$');
    return [first, second];
  }

  /**
   * Ответ по звеньям для цепочки из n звеньев: {depth, k, chain, links: [{e, d, etex, dtex, hints}], full: [{e, d}]}.
   * chain — проверенная цепочка из k = min(n, depth) звеньев;
   * depth — сколько звеньев в разложении; при n > depth ответ есть только для звеньев выше depth − 1, а full —
   * вся цепочка из depth звеньев. Каждый ответ проверен той же проверкой, что и цепочка ученика (checkChain): звенья
   * собираются в функцию, производные сходятся с численными. null — пример не раскладывается или проверка не прошла.
   */
  function chainAnswer(p, n, lang = 'ru') {
    const plan = chainPlan(p);
    if (!plan) return null;
    const D = plan.length;
    const make = (k) => {
      const rows = chainRows(p, k);
      let tail = plan[D - 1];
      for (let j = D - 2; j >= k - 1; j--) tail = E().substitute(plan[j], { [PH(j)]: tail });
      const asts = rows.map((r, i) => (i === k - 1 ? tail : E().substitute(plan[i], { [PH(i)]: { t: 'var', n: r.in } })));
      const links = asts.map((a, i) => {
        const d = E().diff(a, rows[i].in);
        return { e: E().toText(a), d: d ? E().toText(d) : '' };
      });
      const chk = checkChain(p, links, lang);
      if (chk.compose.status !== 'ok' || chk.rows.some((r) => r.der.status !== 'ok' || r.link.status !== 'ok')) return null;
      return links.map((l, i) => Object.assign({}, l, { etex: chk.rows[i].link.tex, dtex: chk.rows[i].der.tex, hints: linkHints(asts[i], rows[i], i, k, D, lang) }));
    };
    const full = make(D);
    if (!full) return null;
    const k = Math.min(n, D);
    const mine = k === D ? full : make(k);
    if (!mine) return null;
    // при n > D последнее звено разложения у ученика ещё не последнее — ответа для него и ниже нет
    const links = n > D ? mine.slice(0, D - 1) : mine;
    return { depth: D, k, chain: mine, links, full: full.map((l) => ({ e: l.e, d: l.d })) };
  }

  /**
   * Сравнить вариант ученика в звене k с ответом: {e, d} — same | diff | empty | parse. Значения сверяются в точках,
   * через которые проходит цепочка ответа (ниже звена k — звенья ответа).
   */
  function compareLink(p, ans, k, mine) {
    if (k >= ans.links.length) return { e: 'empty', d: 'empty' };
    const rows = chainRows(p, ans.k);
    const r = rows[k];
    const compiled = ans.chain.map((l, i) => E().compile(l.e, rows[i].vars));
    const pts = E().samplePoints(rangesOf(p), 300, 23);
    const scope = (pt) => {
      const s = Object.assign({}, pt);
      for (let i = ans.k - 1; i > k; i--) s[rows[i].out] = compiled[i].eval(s);
      return s;
    };
    const cmp = (src, ref) => {
      const t = String(src || '').trim();
      if (!t) return 'empty';
      const c = E().compile(t, r.vars);
      if (!c.ok) return 'parse';
      const g = E().compile(ref, r.vars);
      let tested = 0;
      for (const pt of pts) {
        const sc = scope(pt);
        const x = c.eval(sc);
        const y = g.eval(sc);
        if (!E().finite(x) || !E().finite(y)) continue;
        if (!E().close(x, y, 1e-7)) return 'diff';
        if (++tested >= 8) break;
      }
      return tested ? 'same' : 'diff';
    };
    return { e: cmp(mine && mine.e, ans.links[k].e), d: cmp(mine && mine.d, ans.links[k].d) };
  }

  /* =================================================================================
   * Работа над ошибками: вид ошибки, итог серии и совет, что делать дальше
   * ================================================================================= */
  /** Вид ошибки по результату checkAnswer: код типичной ошибки примера или эвристика (знак, множитель, сама функция). */
  function mistakeCat(res) {
    if (!res || res.status !== 'wrong') return null;
    if (res.mistake && res.mistake.code) return res.mistake.code;
    return ['sign', 'const', 'self'].includes(res.hint) ? res.hint : null;
  }

  /** Итог серии: решено, звёзды, подсказки, разборы, ошибки по видам и совет (harder | same | repeat). */
  function seriesSummary(list) {
    const sum = { total: list.length, solved: 0, shown: 0, stars: 0, hints: 0, cats: {}, withMistakes: [] };
    for (const p of list) {
      const st = p.st || {};
      if (st.status === 'solved') sum.solved++;
      if (st.status === 'shown' || st.solution) sum.shown += st.status === 'solved' ? 0 : 1;
      sum.stars += starsFor(st);
      sum.hints += (st.hints || 0) + (st.layers ? 1 : 0);
      for (const [c, n] of Object.entries(st.cats || {})) sum.cats[c] = (sum.cats[c] || 0) + n;
      if ((st.wrong || 0) > 0 || st.status === 'shown') sum.withMistakes.push(p);
    }
    sum.max = 3 * sum.total;
    sum.top = Object.entries(sum.cats).sort((a, b) => b[1] - a[1]);
    sum.suggestion = sum.withMistakes.length ? 'repeat' : sum.stars >= 2.5 * sum.total ? 'harder' : 'same';
    return sum;
  }

  /**
   * Данные графика «ваш ответ и верная производная» по переменной дифференцирования (остальные переменные
   * закреплены — в точке, где ответ разошёлся, иначе в середине отрезка). null — если график не построить
   * (пример «значение в точке», формула не разбирается, ни одной вычислимой точки).
   */
  function compareData(problem, input, at, n = 240) {
    if (!problem || problem.kind === 'value') return null;
    const args = problem.fn.args;
    const cy = E().compile(input || '', args);
    const ca = E().compile(problem.answer.expr, args);
    if (!cy.ok || !ca.ok) return null;
    const v = problem.wrt;
    const r = problem.vars.find((q) => q.name === v);
    if (!r) return null;
    const fixed = {};
    for (const q of problem.vars) {
      if (q.name === v) continue;
      const t = at && at.point && Number.isFinite(at.point[q.name]) ? at.point[q.name] : (q.min + q.max) / 2;
      fixed[q.name] = Math.round(t * 100) / 100;
    }
    const truth = [];
    const yours = [];
    const vals = [];
    let differ = false;
    for (let k = 0; k <= n; k++) {
      const x = r.min + ((r.max - r.min) * k) / n;
      const scope = Object.assign({}, fixed, { [v]: x });
      const a = ca.eval(scope);
      const b = cy.eval(scope);
      truth.push(E().finite(a) ? [x, a] : null);
      yours.push(E().finite(b) ? [x, b] : null);
      if (E().finite(a)) vals.push(a);
      if (E().finite(b)) vals.push(b);
      if (E().finite(a) && E().finite(b) && !E().close(a, b, 1e-6)) differ = true;
    }
    if (!vals.length) return null;
    vals.sort((p, q) => p - q);
    let lo = vals[Math.floor(vals.length * 0.03)];
    let hi = vals[Math.min(vals.length - 1, Math.ceil(vals.length * 0.97))];
    if (!(hi - lo > 1e-9)) {
      lo -= 1;
      hi += 1;
    }
    const pad = (hi - lo) * 0.12;
    lo -= pad;
    hi += pad;
    // точки далеко за краем — разрыв линии (асимптоты tg, 1/x)
    const span = hi - lo;
    const cut = (pts) => pts.map((p) => (p && p[1] > lo - 2 * span && p[1] < hi + 2 * span ? p : null));
    let mark = null;
    if (at && at.point && Number.isFinite(at.point[v]) && Number.isFinite(at.a) && Number.isFinite(at.b)) mark = { x: at.point[v], yours: at.a, truth: at.b };
    return { v, fixed, x: [r.min, r.max], y: [lo, hi], truth: cut(truth), yours: cut(yours), mark, differ };
  }

  /** Состояние примера для повторного решения: всё, что выдаёт ответ (попытки, ход решения, подсказки), убрано. */
  function retryState(st) {
    return { status: 'new', attempts: 0, wrong: 0, hints: 0, layers: false, solution: false, draft: '', input: '', retry: ((st && st.retry) || 0) + 1 };
  }

  /** Примеры на повторение: решённые не на три звезды и разобранные по решению. */
  const needsReview = (p) => !!p.st && (p.st.status === 'shown' || (p.st.status === 'solved' && starsFor(p.st) < 3));

  /** Длительность «м:сс» (или «ч:мм:сс»). */
  function fmtDur(ms) {
    const t = Math.max(0, Math.round((ms || 0) / 1000));
    const h = Math.floor(t / 3600);
    const m = Math.floor((t % 3600) / 60);
    const sec = String(t % 60).padStart(2, '0');
    return h ? h + ':' + String(m).padStart(2, '0') + ':' + sec : m + ':' + sec;
  }

  /**
   * Проверка контрольной: каждый записанный ответ сверяется с эталоном; верный — «решён», неверный или пустой —
   * «разобран» (открыто решение). Меняет p.st и p.examDone; возвращает {right, total, ms, cats}.
   */
  function gradeExam(list, lang = 'ru', now = Date.now()) {
    let right = 0;
    const cats = {};
    for (const p of list) {
      const st = p.st || (p.st = { status: 'new', attempts: 0, wrong: 0, hints: 0 });
      const input = String(st.examInput || '').trim();
      const res = input ? checkAnswer(p, input, lang) : null;
      const ok = !!res && (res.status === 'correct' || res.status === 'approx');
      st.exam = { input, ok };
      st.attempts = input ? 1 : 0;
      if (input) {
        st.last = { input, ok };
        st.history = [{ input, ok }];
      }
      if (ok) {
        st.status = 'solved';
        right++;
      } else {
        st.status = 'shown';
        st.solution = true;
        st.wrong = input ? 1 : 0;
        const c = mistakeCat(res);
        if (c) {
          st.cats = { [c]: 1 };
          cats[c] = (cats[c] || 0) + 1;
        }
      }
      p.examDone = now;
    }
    const start = Math.min(...list.map((p) => p.examStart || now));
    return { right, total: list.length, ms: now - start, cats };
  }

  /* ------------------------- список, дни, цель на день -------------------------------- */
  /** Примеры списка по фильтру: all — все, open — ещё не решённые и не разобранные, review — трудные. */
  function filterList(list, f) {
    if (f === 'open') return list.filter((p) => !p.st || !['solved', 'shown'].includes(p.st.status));
    if (f === 'review') return list.filter(needsReview);
    return list.slice();
  }

  /** Ключ дня по местному времени: 2026-12-04. */
  const dayKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

  /** Дней подряд, в которые решён хотя бы один пример; сегодня ещё не занимались — серия не прерывается до полуночи. */
  function dayStreak(days, today = new Date()) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (!((days || {})[dayKey(d)] > 0)) d.setDate(d.getDate() - 1);
    let n = 0;
    while ((days || {})[dayKey(d)] > 0) {
      n++;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }

  /* ---------------------- поделиться серией: ссылка с примерами ---------------------- */
  const SHARE_MAX = 60000;

  /** Пример для ссылки: из набора — только ключ (у получателя — на его языке), от ИИ — условие и эталон без хода решения. */
  function shareRaw(p) {
    if (p.source === 'bank' && p.key) return { bank: p.key };
    const raw = {};
    for (const k of ['level', 'kind', 'title', 'note', 'fn', 'wrt', 'vars', 'point', 'answer', 'layers', 'hints', 'solution', 'mistakes']) if (p[k] != null && p[k] !== '') raw[k] = p[k];
    return raw;
  }
  const toB64 = (str) => {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  const fromB64 = (b64) => {
    const bin = atob(b64.replace(/-/g, '+').replace(/_/g, '/'));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  };

  /** Серия → строка для адреса (#share=…); mode — 'exam', если делились контрольной. */
  function encodeShare(list, mode) {
    return toB64(JSON.stringify({ v: 1, mode: mode === 'exam' ? 'exam' : 'train', problems: list.map(shareRaw) }));
  }

  /**
   * Строка из адреса → {mode, problems, skipped}. Содержимое ссылки — недоверенные данные: каждый пример заново
   * проходит ту же численную проверку, что и ответ ИИ; неверные отбрасываются. null — если ссылку не прочитать.
   */
  function decodeShare(str, lang = 'ru') {
    if (!str || str.length > SHARE_MAX) return null;
    let data;
    try {
      data = JSON.parse(fromB64(str));
    } catch (e) {
      return null;
    }
    if (!data || !Array.isArray(data.problems)) return null;
    const bank = bankProblems(lang);
    const out = [];
    let skipped = 0;
    data.problems.slice(0, 10).forEach((raw, k) => {
      const id = 's' + Date.now().toString(36) + k + Math.floor(Math.random() * 1e6).toString(36);
      if (raw && typeof raw.bank === 'string') {
        const b = bank.find((q) => q.key === raw.bank);
        if (b) out.push(Object.assign({}, b, { id, at: Date.now() }));
        else skipped++;
        return;
      }
      const r = validate(raw, lang, { source: 'ai', id });
      if (r.ok) out.push(Object.assign(r.problem, { shared: true }));
      else skipped++;
    });
    skipped += Math.max(0, data.problems.length - 10);
    return { mode: data.mode === 'exam' ? 'exam' : 'train', problems: out, skipped };
  }

  /* ------------------ резервная копия: прогресс в файле JSON (перенос на другое устройство) ------------------ */
  const BACKUP_FORMAT = 'mc-trainer-backup';
  const BACKUP_MAX = 40;
  const BACKUP_BYTES = 3e6;
  const STATUSES = ['new', 'tried', 'solved', 'shown', 'answered'];
  const PREF_DEFAULTS = { work: true, tab: 'chain', chainMode: 'guided', orderOpen: false, goal: 5, listOpen: false, listFilter: 'all' };

  /** Вся тренировка → объект для файла: примеры (из набора — ключом, от ИИ — условием и эталоном) с ходом решения, счёт, настройки. */
  function backupData(st, lang = 'ru', now = Date.now()) {
    const list = (st.problems || []).slice(-BACKUP_MAX);
    const meta = (p) => {
      const m = {};
      for (const k of ['batch', 'exam', 'examStart', 'examDone', 'shared', 'at']) if (p[k] != null) m[k] = p[k];
      if (p.st) m.st = p.st;
      return m;
    };
    return {
      format: BACKUP_FORMAT, trainer: ID, v: 1, lang, at: now,
      cur: Math.max(-1, list.findIndex((p) => p.id === st.cur)),
      problems: list.map((p) => Object.assign(shareRaw(p), meta(p))),
      order: st.order, stats: st.stats, prefs: st.prefs,
    };
  }

  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const count = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.min(1e6, Math.floor(Number(v))) : 0);
  const clip = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
  const tried = (v) => (isObj(v) && typeof v.input === 'string' ? { input: v.input.slice(0, 400), ok: !!v.ok } : undefined);
  const counts = (v, keys) => {
    const out = {};
    if (isObj(v)) for (const [k, n] of Object.entries(v)) if ((!keys || keys.includes(k)) && count(n)) out[k] = count(n);
    return out;
  };

  /** Ход решения из файла: только известные поля нужного вида — страница не упадёт на чужом или испорченном файле. */
  function cleanSt(s) {
    if (!isObj(s)) return undefined;
    const out = { status: STATUSES.includes(s.status) ? s.status : 'new' };
    for (const k of ['attempts', 'wrong', 'hints']) out[k] = count(s[k]);
    if (count(s.retry)) out.retry = count(s.retry);
    for (const k of ['layers', 'solution']) out[k] = !!s[k];
    for (const k of ['draft', 'input']) out[k] = clip(s[k], 4000);
    if (typeof s.examInput === 'string') out.examInput = clip(s.examInput, 4000);
    for (const k of ['last', 'exam']) if (tried(s[k])) out[k] = tried(s[k]);
    if (Array.isArray(s.history)) out.history = s.history.map(tried).filter(Boolean).slice(-12);
    if (Array.isArray(s.lines)) out.lines = s.lines.slice(0, 40).map((l) => clip(l, 400));
    if (isObj(s.chain) && (Array.isArray(s.chain.links) || Array.isArray(s.chain.free))) {
      out.chain = {};
      if (Array.isArray(s.chain.links)) out.chain.links = s.chain.links.slice(0, MAX_LINKS).map((l) => ({ e: clip(l && l.e, 400), d: clip(l && l.d, 400) }));
      if (Array.isArray(s.chain.free)) out.chain.free = s.chain.free.slice(0, FREE_MAX).map((l) => ({ n: clip(l && l.n, 3), e: clip(l && l.e, 400), l: clip(l && l.l, 24), d: clip(l && l.d, 400) }));
    }
    if (isObj(s.cats)) out.cats = counts(s.cats, MISTAKE_CODES);
    if (isObj(s.help)) {
      const idx = ['0', '1', '2', '3', '4'];
      const h = counts(s.help.h, idx);
      const a = counts(s.help.a, idx);
      if (Object.keys(h).length || Object.keys(a).length) out.help = { h, a };
    }
    return out;
  }

  function cleanStats(s) {
    s = isObj(s) ? s : {};
    const solved = isObj(s.solved) ? s.solved : {};
    return {
      solved: { 1: count(solved[1]), 2: count(solved[2]), 3: count(solved[3]) },
      shown: count(s.shown), streak: count(s.streak), best: count(s.best),
      mistakes: counts(s.mistakes, MISTAKE_CODES),
      days: Object.fromEntries(Object.entries(counts(s.days)).filter(([k]) => /^\d{4}-\d\d-\d\d$/.test(k)).slice(-400)),
      exams: (Array.isArray(s.exams) ? s.exams : []).filter(isObj).slice(-50)
        .map((e) => ({ at: count(e.at), level: [1, 2, 3].includes(e.level) ? e.level : 1, right: count(e.right), total: count(e.total), ms: count(e.ms) })),
    };
  }

  /** Поля объекта, совпадающие по виду с образцом (настройки заказа и вида). */
  const sameShape = (v, base) => Object.assign({}, base, Object.fromEntries(Object.entries(isObj(v) ? v : {})
    .filter(([k, x]) => k in base && (Array.isArray(base[k]) ? Array.isArray(x) && x.every((y) => typeof y === 'string') : typeof x === typeof base[k]))));

  function cleanOrder(v) {
    const o = sameShape(v, DEFAULT_ORDER);
    if (![1, 2, 3].includes(o.level)) o.level = DEFAULT_ORDER.level;
    if (!COUNTS.includes(o.count)) o.count = DEFAULT_ORDER.count;
    if (o.mode !== 'exam') o.mode = 'train';
    o.kinds = o.kinds.filter((k) => KINDS.includes(k));
    if (!o.kinds.length) o.kinds = DEFAULT_ORDER.kinds.slice();
    o.topics = o.topics.filter((t) => TOPICS.includes(t));
    o.custom = isObj(v) && typeof v.custom === 'string' ? v.custom.slice(0, 8000) : null;
    return o;
  }

  /**
   * Текст файла → {store, skipped, lang} или null, если это не копия тренажёра. Файл — недоверенные данные:
   * каждый пример от ИИ заново проходит численную проверку, примеры из набора берутся из набора по ключу.
   */
  function restoreData(text, lang = 'ru') {
    if (typeof text !== 'string' || text.length > BACKUP_BYTES) return null;
    let d;
    try {
      d = JSON.parse(text);
    } catch (e) {
      return null;
    }
    if (!isObj(d) || d.format !== BACKUP_FORMAT || d.trainer !== ID || !Array.isArray(d.problems)) return null;
    const bank = bankProblems(lang);
    const problems = [];
    let skipped = Math.max(0, d.problems.length - BACKUP_MAX);
    let cur = null;
    d.problems.slice(0, BACKUP_MAX).forEach((raw, k) => {
      const id = 'r' + Date.now().toString(36) + k + Math.floor(Math.random() * 1e6).toString(36);
      let p = null;
      if (isObj(raw) && typeof raw.bank === 'string') {
        const b = bank.find((q) => q.key === raw.bank);
        if (b) p = Object.assign({}, b, { id });
      } else if (isObj(raw)) {
        const r = validate(raw, lang, { source: 'ai', id });
        if (r.ok) p = r.problem;
      }
      if (!p) return void skipped++;
      if (Number.isFinite(raw.batch)) p.batch = raw.batch;
      if (count(raw.at)) p.at = count(raw.at);
      if (count(raw.examStart)) p.examStart = count(raw.examStart);
      for (const f of ['exam', 'examDone', 'shared']) if (raw[f] === true) p[f] = true;
      const st = cleanSt(raw.st);
      if (st) p.st = st;
      if (k === d.cur) cur = id;
      problems.push(p);
    });
    return {
      lang: typeof d.lang === 'string' ? d.lang : null,
      skipped,
      store: {
        problems, cur: cur || (problems.length ? problems[problems.length - 1].id : null),
        order: cleanOrder(d.order), stats: cleanStats(d.stats), prefs: sameShape(d.prefs, PREF_DEFAULTS),
      },
    };
  }

  /** Встроенный набор на языке страницы: проверенные примеры. */
  function bankProblems(lang = 'ru') {
    const raw = (MC.trainerBank && MC.trainerBank[ID]) || [];
    return raw.map((b) => validate(b, lang, { source: 'bank', id: 'b-' + b.key })).filter((r) => r.ok).map((r) => r.problem);
  }

  const pure = { STR, MISTAKES, SYSTEM, SCHEMA, KINDS, TOPICS, DEFAULT_ORDER, parseJson, validate, buildRequest, messagesFor, checkAnswer, starsFor, answerLhs, statement, templateSolution, hintsOf, contextText, bankProblems, parseMessage, chainNames, chainRows, checkChain, checkFree, parseDerLabel, FREE_MAX, checkLines, workText, MIN_LINKS, MAX_LINKS, MISTAKE_CODES, mistakeCat, seriesSummary, compareData, retryState, needsReview, fmtDur, gradeExam, shareRaw, encodeShare, decodeShare, filterList, dayKey, dayStreak, backupData, restoreData, PREF_DEFAULTS, chainPlan, chainWhyNot, chainAnswer, compareLink, keyInsert, closeParens, previewValue };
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
  const F = T.flow;
  const STORE = 'trainer:' + ID + (lang === 'ru' ? '' : ':' + lang);
  const MAX_PROBLEMS = 40;

  const store = Object.assign({ problems: [], cur: null, order: Object.assign({}, DEFAULT_ORDER), stats: { solved: { 1: 0, 2: 0, 3: 0 }, shown: 0, streak: 0, best: 0 } }, MC.storage.get(STORE, {}) || {});
  store.prefs = Object.assign({}, PREF_DEFAULTS, { orderOpen: !store.problems.length }, store.prefs || {});
  store.stats.mistakes = store.stats.mistakes || {};
  store.stats.days = store.stats.days || {};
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
    ui.exams = H('details', { class: 'tr-exams rise' });
    ui.goal = H('div', { class: 'tr-goal rise' });
    hero.append(ui.stats, ui.goal, ui.exams, backupRow());
    renderStats();
  }

  /** Строка «Прогресс хранится только в этом браузере · Сохранить в файл · Загрузить из файла». */
  function backupRow() {
    const status = H('span', { class: 'tr-backup-st', role: 'status' });
    const saveBtn = H('button', { type: 'button', class: 'tr-link', title: F.backupSaveTitle }, icon('download'), F.backupSave);
    const file = H('input', { type: 'file', accept: '.json,application/json', hidden: true });
    const loadBtn = H('button', { type: 'button', class: 'tr-link', title: F.backupLoadTitle }, icon('upload'), F.backupLoad);
    saveBtn.addEventListener('click', () => {
      status.textContent = '';
      const blob = new Blob([JSON.stringify(backupData(store, lang))], { type: 'application/json' });
      const a = H('a', { href: URL.createObjectURL(blob), download: 'chain-rule-' + dayKey() + '.json' });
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
      const r = restoreData(f.size > 3e6 ? '' : await f.text(), lang);
      status.textContent = r ? '' : F.backupBad;
      if (r) restoreStore(r);
    });
    return H('div', { class: 'tr-backup rise' }, H('span', null, F.backupNote), saveBtn, loadBtn, file, status);
  }

  /** Подменить тренировку загруженной из файла; прежняя возвращается кнопкой «Отменить». */
  function restoreStore(r) {
    const keys = ['problems', 'cur', 'order', 'stats', 'prefs'];
    const snap = JSON.parse(JSON.stringify(Object.fromEntries(keys.map((k) => [k, store[k]]))));
    const apply = (data) => {
      Object.assign(store, data);
      save();
      renderStats();
      ui.orderCard.remove();
      orderBlock();
      MC.math.render(ui.orderCard);
      checkServer();
      renderSolve();
    };
    apply(r.store);
    offerUndo(F.restored(r.store.problems.length, r.skipped) + (r.lang && r.lang !== lang ? F.restoredLang : ''), () => apply(snap));
    ui.msg.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  function renderStats() {
    const s = store.stats;
    const total = (s.solved[1] || 0) + (s.solved[2] || 0) + (s.solved[3] || 0);
    const cell = (n, label, cls) => H('div', { class: 'tr-stat' + (cls ? ' ' + cls : '') }, H('b', null, String(n)), H('span', null, label));
    ui.stats.replaceChildren(
      cell(total, T.sSolved),
      ...[1, 2, 3].map((l) => cell(s.solved[l] || 0, T.levels[l - 1].name.toLowerCase(), 'lv')),
      cell(s.streak || 0, T.sStreak),
      cell(s.best || 0, T.sBest),
      (s.exams || []).length ? cell(s.exams.length, F.sExams) : null
    );
    // цель на день и дни подряд
    const g = store.prefs.goal || 0;
    const today = s.days[dayKey()] || 0;
    const streakDays = dayStreak(s.days);
    const sel = H('select', { class: 'tr-goal-sel', 'aria-label': F.goal }, [0, 3, 5, 10, 20].map((n) => H('option', { value: String(n), selected: n === g ? true : null }, n ? F.goalN(n) : F.goalOff)));
    sel.addEventListener('change', () => {
      store.prefs.goal = Number(sel.value);
      save();
      renderStats();
    });
    const bar = g ? H('span', { class: 'tr-goal-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(g), 'aria-valuenow': String(Math.min(today, g)), 'aria-label': F.today(today, g) },
      H('i', { style: 'width:' + Math.min(100, Math.round((100 * today) / g)) + '%' })) : null;
    ui.goal.dataset.done = String(!!g && today >= g);
    // replaceChildren превращает null в текст «null» — пустые места отбрасываем
    ui.goal.replaceChildren(...[H('span', { class: 'tr-goal-t' }, F.today(today, g)), bar,
      streakDays ? H('span', { class: 'tr-goal-days' }, F.days(streakDays)) : null,
      H('label', { class: 'tr-goal-l' }, H('span', null, F.goal + ':'), sel)].filter(Boolean));
    // последние контрольные: уровень, верно из скольких, время, дата
    const ex = (s.exams || []).slice(-5).reverse();
    ui.exams.hidden = !ex.length;
    ui.exams.replaceChildren(...(ex.length ? [H('summary', null, F.examsTitle), H('ul', null, ex.map((e) => H('li', null,
      H('span', { class: 'muted' }, new Date(e.at).toLocaleDateString(lang === 'uz' ? 'uz-Latn' : lang, { day: 'numeric', month: 'short' })),
      H('span', null, F.examsLine(T.levels[(e.level || 1) - 1].name, e.right, e.total, fmtDur(e.ms))))))] : []));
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

    const modeSeg = H('div', { class: 'tr-seg', role: 'radiogroup', 'aria-label': F.mode }, ['train', 'exam'].map((m) => {
      const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String((o.mode || 'train') === m) }, m === 'exam' ? F.modeExam : F.modeTrain);
      b.addEventListener('click', () => {
        o.mode = m;
        modeSeg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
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

    // частые ошибки ученика — щелчок добавляет пожелание потренировать ошибку
    ui.weak = H('div', { class: 'tr-row tr-weak' });
    renderWeak();

    // свёрнутый вид: строка с настройками заказа и кнопками — когда примеры уже есть
    ui.orderMini = H('div', { class: 'tr-order-mini' });
    ui.miniOrder = MC.ui.button(F.orderMore, { kind: 'primary', icon: 'spark', small: true });
    ui.miniOrder.addEventListener('click', () => orderAI());
    ui.miniBank = MC.ui.button(F.orderBank, { small: true });
    ui.miniBank.addEventListener('click', () => fromBank());
    const edit = H('button', { type: 'button', class: 'tr-link' }, icon('settings'), F.orderEdit);
    edit.addEventListener('click', () => setOrderOpen(true, true));
    ui.orderSummary = H('span', { class: 'tr-order-sum' });
    ui.orderMini.append(ui.orderSummary, H('span', { class: 'tr-order-mini-btns' }, ui.miniOrder, ui.miniBank, edit));
    const fold = H('button', { type: 'button', class: 'tr-link tr-fold' }, icon('close'), F.orderFold);
    fold.addEventListener('click', () => setOrderOpen(false));
    ui.fold = fold;

    ui.orderCard = H('div', { class: 'tr-card' },
        ui.orderMini,
        row(T.lLevel, levels),
        row(T.lKinds, H('div', { class: 'tr-chips' }, kinds)),
        row(T.lTopics, H('div', { class: 'tr-chips' }, topics), H('small', { class: 'tr-note-small' }, T.topicsAny)),
        row(T.lCount, counts),
        row(F.mode, modeSeg, H('small', { class: 'tr-note-small' }, F.modeNote)),
        row(T.lWishes, ui.wishes, wishChips),
        ui.weak,
        promptBox,
        H('div', { class: 'tr-actions' }, ui.orderBtn, ui.bankBtn, fold),
        H('div', { class: 'tr-meta' }, ui.server, ui.model, settings)
      );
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
    const parts = [T.levels[o.level - 1].name, o.kinds.map((k) => T.kinds[k].toLowerCase()).join(', '), F.orderSummary(o.count)];
    if (o.topics.length) parts.push(F.topicsShort(o.topics.map((t) => T.topics[t].toLowerCase()).join(', ')));
    if (o.mode === 'exam') parts.push(F.examShort);
    if (o.custom != null) parts.push(F.customShort);
    ui.orderSummary.textContent = parts.join(' · ');
  }

  function renderWeak() {
    const top = Object.entries(store.stats.mistakes || {}).filter(([c, n]) => n > 0 && F.cats[c]).sort((a, b) => b[1] - a[1]).slice(0, 5);
    ui.weak.hidden = !top.length;
    if (!top.length) return ui.weak.replaceChildren();
    ui.weak.replaceChildren(H('span', { class: 'tr-label' }, F.weakTitle), H('div', { class: 'tr-ctl' },
      H('div', { class: 'tr-chips' }, top.map(([c, n]) => chip(F.cats[c] + ' · ' + n, false, () => {
        const w = F.wishFocus(F.cats[c]);
        const v = ui.wishes.value.trim();
        if (v.includes(w)) return;
        ui.wishes.value = v ? v.replace(/[.;,]?$/, '; ') + w : w;
        store.order.wishes = ui.wishes.value;
        onOrderChange();
      }, { class: 'tr-chip ghosty', title: F.weakHint }))),
    ));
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
    renderOrderSummary();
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
    ui.miniOrder.disabled = on;
    ui.miniBank.disabled = on;
    if (ui.summaryBtns) ui.summaryBtns.forEach((b) => (b.disabled = on));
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

  /** Решённые сегодня: счёт дня (последние 90 дней) и поздравление, когда цель на день достигнута. */
  function countSolved(n = 1) {
    if (n <= 0) return;
    const days = store.stats.days;
    const k = dayKey();
    const before = days[k] || 0;
    days[k] = before + n;
    const keys = Object.keys(days).sort();
    while (keys.length > 90) delete days[keys.shift()];
    const g = store.prefs.goal;
    if (g && before < g && days[k] >= g) showMessage('ok', icon('check'), H('span', null, F.goalDone(g)));
  }

  function showMessage(kind, ...children) {
    ui.msg.replaceChildren(H('div', { class: 'tr-msg ' + kind, role: kind === 'bad' ? 'alert' : 'status' }, ...children));
    ui.msg.hidden = false;
  }

  /**
   * Сообщение с кнопкой «Отменить» (15 секунд). restore — вернуть как было; commit — довести дело до конца
   * (например, удалить диалоги), когда отменить уже нельзя: по таймеру, при следующей отмене или уходе со страницы.
   */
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
    const btn = H('button', { type: 'button', class: 'tr-link tr-undo' }, icon('reset'), F.undo);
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
      addProblems(good, o);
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
    if (o.similar && o.similar.length) pool = pool.slice(0, Math.max(1, Math.min(pool.length, o.count)));
    if (pool.length < o.count) pool = pool.concat(all.filter((p) => !have.has(p.key) && !pool.includes(p)));
    if (!pool.length) return showMessage('muted', H('span', null, T.bankEmpty));
    // перемешать (порядок встроенных примеров — не важен)
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const picked = pool.slice(0, o.count).map((p) => Object.assign({}, p, { id: 'b' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), at: Date.now() }));
    addProblems(picked, o);
    showMessage('ok', icon('check'), H('span', null, T.bankAdded(picked.length)));
  }

  function addProblems(list, o) {
    const batch = Date.now().toString(36);
    // контрольная — только для обычного заказа (не «похожих» после ошибки)
    const exam = !!o && o.mode === 'exam' && !(o.similar && o.similar.length);
    const now = Date.now();
    list.forEach((p) => {
      p.batch = batch;
      if (exam) {
        p.exam = true;
        p.examStart = now;
      }
    });
    store.problems = store.problems.concat(list);
    while (store.problems.length > MAX_PROBLEMS) {
      const old = store.problems.shift();
      MC.assistant.forgetTopic(old.id);
    }
    store.cur = list[0].id;
    save();
    if (store.prefs.orderOpen) setOrderOpen(false);
    else ui.fold.hidden = false;
    renderSolve(true);
  }

  /* --------------------------------- решение -------------------------------------- */
  function solveBlock() {
    const host = doc.getElementById('tr-solve');
    ui.msg = H('div', { class: 'tr-msg-host', hidden: true });
    ui.strip = H('nav', { class: 'tr-strip', 'aria-label': T.listLabel });
    ui.list = H('div', { class: 'tr-list', hidden: true });
    ui.problem = H('div', { class: 'tr-problem-host' });
    host.append(ui.msg, ui.strip, ui.list, ui.problem);
    renderSolve();
  }

  function renderStrip() {
    const list = store.problems;
    ui.strip.hidden = !list.length;
    ui.strip.replaceChildren(
      H('div', { class: 'tr-pills' }, list.map((p, i) => {
        const st = stOf(p);
        const b = H('button', {
          type: 'button', class: 'tr-pill' + (i > 0 && p.batch !== list[i - 1].batch ? ' gap' : ''), 'data-status': st.status, 'data-level': String(p.level), 'aria-current': p.id === store.cur ? 'true' : null,
          title: T.problem(i + 1) + ' · ' + T.levels[p.level - 1].name + ' · ' + (T.status[st.status] || F.answered),
        }, String(i + 1));
        b.addEventListener('click', () => select(p.id));
        return b;
      })),
      H('div', { class: 'tr-strip-r' }, (() => {
        const b = H('button', { type: 'button', class: 'tr-link tr-list-btn', title: F.listTitle, 'aria-expanded': String(!!store.prefs.listOpen) }, icon('level'), store.prefs.listOpen ? F.listHide : F.list(list.length));
        b.addEventListener('click', () => {
          store.prefs.listOpen = !store.prefs.listOpen;
          save();
          renderStrip();
        });
        return b;
      })(), (() => {
        const b = H('button', { type: 'button', class: 'tr-link tr-share', title: F.shareTitle }, icon('copy'), F.share);
        b.addEventListener('click', () => shareSet());
        return b;
      })(), (() => {
        const b = H('button', { type: 'button', class: 'tr-link tr-print-btn', title: F.printTitle }, icon('book'), F.print);
        b.addEventListener('click', () => printSet());
        return b;
      })(), (() => {
        // повторение: решённые не на три звезды и разобранные — заново, начиная с первого
        const due = list.filter(needsReview);
        if (!due.length) return null;
        const r = H('button', { type: 'button', class: 'tr-link tr-review', title: F.reviewTitle }, icon('reset'), F.review(due.length));
        r.addEventListener('click', () => {
          const snap = { sts: due.map((p) => [p, p.st]), cur: store.cur };
          due.forEach((p) => (p.st = retryState(p.st)));
          store.cur = due[0].id;
          save();
          renderStats();
          renderSolve(true);
          offerUndo(F.reviewed(due.length), () => {
            snap.sts.forEach(([p, st]) => (p.st = st));
            store.cur = snap.cur;
            save();
            renderSolve();
          });
        });
        return r;
      })(),
      (() => {
        const c = H('button', { type: 'button', class: 'tr-link' }, icon('close'), T.clear);
        c.addEventListener('click', () => {
          // без вопроса «вы уверены?»: 15 секунд можно отменить, диалоги с наставником удаляются потом
          const snap = { problems: store.problems, cur: store.cur };
          store.problems = [];
          store.cur = null;
          save();
          renderSolve();
          offerUndo(F.cleared(snap.problems.length), () => {
            store.problems = snap.problems.concat(store.problems);
            store.cur = snap.cur;
            save();
            renderSolve(true);
          }, () => snap.problems.forEach((p) => MC.assistant.forgetTopic(p.id)));
        });
        return c;
      })())
    );
    const on = ui.strip.querySelector('[aria-current="true"]');
    if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    renderList();
  }

  /** Список всех примеров: формула, уровень, статус, звёзды; фильтр — все, нерешённые, трудные. */
  function renderList() {
    const open = !!store.prefs.listOpen && store.problems.length > 0;
    ui.list.hidden = !open;
    if (!open) return ui.list.replaceChildren();
    const f = store.prefs.listFilter || 'all';
    const seg = H('div', { class: 'tr-seg', role: 'radiogroup', 'aria-label': F.listLabel }, [['all', F.fAll], ['open', F.fOpen], ['review', F.fReview]].map(([k, label]) => {
      const n = filterList(store.problems, k).length;
      const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(f === k) }, label + ' · ' + n);
      b.addEventListener('click', () => {
        store.prefs.listFilter = k;
        save();
        renderList();
      });
      return b;
    }));
    const shown = filterList(store.problems, f);
    const rows = shown.map((p) => {
      const k = store.problems.indexOf(p);
      const st = stOf(p);
      const prev = store.problems[k - 1];
      const r = H('button', { type: 'button', class: 'tr-li' + (k > 0 && prev && prev.batch !== p.batch ? ' gap' : ''), 'aria-current': p.id === store.cur ? 'true' : null, 'data-status': st.status },
        H('span', { class: 'tr-lnum' }, String(k + 1)),
        H('span', { class: 'tr-lf' }, texNode(statement(p, lang).formula)),
        H('span', { class: 'tr-lmeta' }, H('span', { class: 'tr-tag lv' + p.level }, T.levels[p.level - 1].name), p.exam ? H('span', { class: 'tr-tag exam' }, F.modeExam) : null),
        H('span', { class: 'tr-status', 'data-status': st.status }, st.status === 'solved' ? '★'.repeat(starsFor(st)) || T.status.solved : T.status[st.status] || F.answered));
      r.addEventListener('click', () => {
        store.prefs.listOpen = false;
        select(p.id);
      });
      return r;
    });
    ui.list.replaceChildren(seg, rows.length ? H('div', { class: 'tr-lrows' }, rows) : H('p', { class: 'tr-note-small' }, F.listEmpty));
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
      const input = ui.problem.querySelector('.tr-panel:not([hidden]) .tr-field') || ui.problem.querySelector('.tr-input');
      ui.problem.scrollIntoView({ block: 'start', behavior: 'smooth' });
      if (input && !(stOf(p).status === 'solved' || stOf(p).solution)) setTimeout(() => input.focus({ preventScroll: true }), 350);
    }
  }

  function problemCard(p) {
    const st = stOf(p);
    const i = curIndex();
    const s = statement(p, lang);
    const done = st.status === 'solved' || st.solution;
    // контрольная идёт: без подсказок, графика, хода решения и наставника; ответ только записывается
    const exam = !!p.exam && !p.examDone;
    if (ui.timer) clearInterval(ui.timer);
    const W = T.work;
    const decimal = lang === 'en' ? '.' : ',';
    const lhsDeriv = answerLhs(Object.assign({}, p, { kind: p.kind === 'value' ? 'derivative' : p.kind }), lang);
    const saveSoon = MC.util.debounce(() => save(), 400);

    // заголовок
    const stars = st.status === 'solved' ? H('span', { class: 'tr-stars', title: T.starsTitle(starsFor(st)), 'aria-label': T.starsTitle(starsFor(st)) }, [1, 2, 3].map((k) => H('i', { class: k <= starsFor(st) ? 'on' : null }, '★'))) : null;
    const head = H('div', { class: 'tr-phead' },
      H('span', { class: 'tr-pnum' }, T.problem(i + 1)),
      H('span', { class: 'tr-tag lv' + p.level }, T.levels[p.level - 1].name),
      H('span', { class: 'tr-tag' }, T.kinds[p.kind]),
      H('span', { class: 'tr-tag soft' }, p.shared ? F.srcShared : p.source === 'bank' ? T.srcBank : T.srcAi),
      st.retry ? H('span', { class: 'tr-tag soft' }, F.retryTag(st.retry)) : null,
      p.exam ? H('span', { class: 'tr-tag exam' }, F.modeExam) : null,
      exam ? examTimer(p) : null,
      stars,
      H('span', { class: 'tr-status', 'data-status': st.status }, T.status[st.status] || F.answered));
    const title = p.title ? H('p', { class: 'tr-ptitle' }, p.title) : null;
    const statementEl = H('div', { class: 'tr-statement' }, texNode(s.formula, true), mathText('p', { class: 'tr-task' }, s.task), p.note ? mathText('p', { class: 'tr-pnote' }, p.note) : null);

    // условие остаётся перед глазами: строка под шапкой сайта, когда само условие ушло вверх
    const mini = H('div', { class: 'tr-mini', 'aria-hidden': 'true' }, H('span', { class: 'tr-mini-n' }, String(i + 1)), H('span', { class: 'tr-mini-f' }, texNode(s.formula)), mathText('span', { class: 'tr-mini-task' }, s.task));
    if (ui.io) ui.io.disconnect();
    if (root.IntersectionObserver) {
      const hh = parseFloat(root.getComputedStyle(doc.documentElement).getPropertyValue('--header-h')) || 60;
      ui.io = new root.IntersectionObserver(([e]) => mini.classList.toggle('show', !e.isIntersecting && e.boundingClientRect.top < hh), { rootMargin: '-' + hh + 'px 0px 0px 0px' });
      ui.io.observe(statementEl);
    }

    /* ---- поля формул и клавиатура: вставляет в поле, где курсор, и встаёт под его строкой ---- */
    let active = null;
    function field(o) {
      const inp = H('input', { class: 'tr-field' + (o.cls ? ' ' + o.cls : ''), type: 'text', inputmode: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: o.ph || '', 'aria-label': o.label, maxlength: '400' });
      inp.value = o.value || '';
      inp._vars = o.vars || [];
      inp._lhs = o.lhs || null;
      // кнопка редактора формулы — справа в поле, видна, пока поле в фокусе
      const open = H('button', { type: 'button', class: 'tr-calc-open', title: W.calcOpen, 'aria-label': W.calcOpen }, icon('calc'));
      open.addEventListener('mousedown', (e) => e.preventDefault());
      open.addEventListener('click', () => openCalc(inp));
      inp._wrap = H('span', { class: 'tr-fwrap' }, inp, open);
      inp.addEventListener('focus', () => {
        active = inp;
        const row = inp.closest('.tr-krow');
        if (row && keys.previousElementSibling !== row) row.after(keys);
        varKeys(inp._vars);
      });
      return inp;
    }
    /** Редактор формулы для поля: черновики хранятся у примера (st.calc), «Применить» пишет формулу в поле. */
    function openCalc(inp) {
      if (!MC.calc) return;
      const vars = inp._vars || [];
      const pt = {};
      if (p.kind === 'value' && Array.isArray(p.point)) p.point.forEach((q) => (pt[q.name] = q.value));
      MC.calc.open({
        value: inp.value,
        selStart: inp.selectionStart,
        selEnd: inp.selectionEnd,
        vars,
        lhs: inp._lhs,
        label: W.calcLabel(inp.getAttribute('aria-label') || ''),
        lang,
        decimal,
        drafts: st.calc,
        onDrafts: (d) => {
          if (d.length) st.calc = d;
          else delete st.calc;
          save();
        },
        point: pt,
        message: (err) => parseMessage(err, lang, vars),
        fmt: (v) => fmtNum(v, lang, 6),
        fixParens: (src) => closeParens(src, vars),
        onApply: (text, caret) => {
          inp.value = text;
          inp.dispatchEvent(new root.Event('input', { bubbles: true }));
          inp.focus({ preventScroll: true });
          const c = caret != null ? caret : text.length;
          inp.setSelectionRange(c, c);
        },
        onCancel: () => inp.focus({ preventScroll: true }),
      });
    }
    ui.openCalc = () => {
      const a = doc.activeElement;
      const f = a && a.classList && a.classList.contains('tr-field') ? a : active || input;
      if (f && f.isConnected) openCalc(f);
    };
    function press(ins) {
      const f = active || input;
      const a = f.selectionStart != null ? f.selectionStart : f.value.length;
      const z = f.selectionEnd != null ? f.selectionEnd : a;
      const r = keyInsert(f.value, a, z, ins);
      f.value = r.value;
      f.setSelectionRange(r.caret, r.caret);
      f.focus();
      f.dispatchEvent(new root.Event('input', { bubbles: true }));
    }
    function keyBtn(label, ins, cls) {
      const b = H('button', { type: 'button', class: 'tr-key' + (cls ? ' ' + cls : ''), tabindex: '-1' }, label);
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', () => press(ins));
      return b;
    }
    // клавиши переменных: те, что допустимы в поле с курсором (x; в цепочке — u, v…), — на телефоне без смены раскладки
    const varSlot = H('span', { class: 'tr-keys-vars' });
    function varKeys(vars) {
      const now = (vars || []).join(',');
      if (varSlot.dataset.v === now) return;
      varSlot.dataset.v = now;
      varSlot.replaceChildren(...(vars || []).map((v) => keyBtn(v, v, 'var')));
    }
    const keys = H('div', { class: 'tr-keys', role: 'group', 'aria-label': W.keysFor }, varSlot,
      [['(', '('], [')', ')'], ['^', '^'], ['/', '/'], ['·', '*'], ['√', 'sqrt('], ['sin', 'sin('], ['cos', 'cos('], ['eˣ', 'e^('], ['ln', 'ln(']]
        .concat(/sigma/.test(p.fn.expr + p.answer.expr) ? [['σ', 'sigma(']] : [], /tanh/.test(p.fn.expr) ? [['tanh', 'tanh(']] : [], /arctan/.test(p.fn.expr) ? [['arctg', 'arctan(']] : [], /tan\(/.test(p.fn.expr) ? [['tg', 'tan(']] : [], [['π', 'pi']])
        .map(([label, ins]) => keyBtn(label, ins)),
      H('span', { class: 'tr-keys-links' }, (() => {
        const b = H('button', { type: 'button', class: 'tr-link small tr-keys-help' }, F.keysHelp);
        b.addEventListener('click', () => showKeys());
        return b;
      })(), H('a', { class: 'tr-link small', href: '#syntax' }, T.syntaxLink)));

    /** Отметка проверки у поля и строка под ним: формула, как её понял тренажёр, и сообщение. */
    function mark() {
      return H('span', { class: 'tr-mark', 'data-s': 'empty' });
    }
    function setMark(m, sub, r, visual) {
      const v = visual || r.status;
      m.dataset.s = v;
      m.replaceChildren(v === 'ok' || v === 'approx' ? icon('check') : v === 'bad' ? icon('close') : v === 'parse' ? '?' : '');
      m.title = W.ctxS[r.status] || '';
      const parts = [];
      if (r.tex && r.status !== 'parse') parts.push(texNode(r.tex));
      if (r.msg) parts.push(H('span', { class: 'tr-csub-msg' }, r.msg));
      sub.replaceChildren(...parts);
      sub.dataset.s = v;
    }

    /* ---------------------------------- ход решения ---------------------------------- */
    const prefs = store.prefs;
    const work = H('section', { class: 'tr-work' + (prefs.work ? '' : ' closed'), 'aria-label': W.title });
    const tablist = H('div', { class: 'tr-tabs', role: 'tablist', 'aria-label': W.title });
    const panels = { chain: chainPanel(), lines: linesPanel(), notes: notesPanel() };
    const tabBtn = {};
    const TABS = Object.keys(panels);
    TABS.forEach((k, n) => {
      const b = H('button', { type: 'button', role: 'tab', class: 'tr-tab', id: 'tr-tab-' + k, 'aria-controls': 'tr-panel-' + k }, W.tabs[k]);
      b.addEventListener('click', () => setTab(k));
      b.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        const to = TABS[(n + d + TABS.length) % TABS.length];
        setTab(to);
        tabBtn[to].focus();
      });
      tabBtn[k] = b;
      tablist.appendChild(b);
    });
    const toggle = H('button', { type: 'button', class: 'icon-btn tr-work-toggle', title: W.toggle, 'aria-label': W.toggle }, icon('arrow'));
    toggle.addEventListener('click', () => {
      prefs.work = !prefs.work;
      applyTab();
      save();
    });
    function setTab(k) {
      prefs.tab = k;
      prefs.work = true;
      applyTab();
      save();
    }
    function applyTab() {
      if (!panels[prefs.tab]) prefs.tab = 'chain';
      work.classList.toggle('closed', !prefs.work);
      toggle.setAttribute('aria-expanded', String(!!prefs.work));
      TABS.forEach((k) => {
        const on = prefs.work && k === prefs.tab;
        tabBtn[k].setAttribute('aria-selected', String(k === prefs.tab && !!prefs.work));
        tabBtn[k].tabIndex = k === prefs.tab ? 0 : -1;
        panels[k].hidden = !on;
      });
    }
    const askWork = H('button', { type: 'button', class: 'tr-link' }, icon('spark'), W.askWork);
    askWork.addEventListener('click', () => askTutor(W.askWorkText));
    work.append(H('div', { class: 'tr-work-head' }, H('strong', { class: 'tr-work-title' }, W.title), tablist, toggle),
      panels.chain, panels.lines, panels.notes, H('div', { class: 'tr-work-foot' }, askWork));
    applyTab();

    /** Итог цепочки под звеньями: собирается ли она в функцию и сборка по цепному правилу с кнопкой «Перенести в ответ». */
    function showChainResult(compose, asm, r, any) {
      compose.hidden = !any || r.compose.status === 'empty';
      compose.dataset.s = r.compose.status;
      compose.replaceChildren(r.compose.status === 'ok' ? icon('check') : r.compose.status === 'bad' ? icon('alert') : '', H('span', null, r.compose.msg));
      asm.replaceChildren();
      asm.hidden = !r.assembled;
      if (!r.assembled) return;
      const a = r.assembled;
      asm.append(H('span', { class: 'tr-reveal-h' }, W.assembled), H('div', { class: 'tr-display' }, texNode(lhsDeriv + ' ' + a.chainTex + ' = ' + a.tex, true)));
      if (p.kind === 'value') asm.append(mathText('p', { class: 'tr-note-small' }, W.assembledValue('$' + p.point.map((q) => q.name + ' = ' + q.tex).join(',\\ ') + '$')));
      else if (a.ok) {
        const b = MC.ui.button(W.toAnswer, { small: true, icon: 'arrow' });
        b.addEventListener('click', () => {
          setAnswer(a.text);
          MC.ui.toast(W.transferred);
        });
        asm.append(H('div', null, b));
      }
    }

    /** Вкладка «Цепочка»: два режима — «Шаблон» (буквы и обозначения расставлены) и «Свободно» (пустая цепочка). */
    function chainPanel() {
      if (!isObj(st.chain)) st.chain = {};
      if (!Array.isArray(st.chain.links)) st.chain.links = [{ e: '', d: '' }, { e: '', d: '' }];
      if (!Array.isArray(st.chain.free)) st.chain.free = [];
      const el = H('div', { class: 'tr-panel', role: 'tabpanel', id: 'tr-panel-chain', 'aria-labelledby': 'tr-tab-chain' });
      const body = H('div', { class: 'tr-chain-body' });
      const modes = [['guided', W.modeGuided, W.modeGuidedTitle], ['free', W.modeFree, W.modeFreeTitle]];
      const seg = H('div', { class: 'tr-seg tr-chain-seg', role: 'radiogroup', 'aria-label': W.modeLabel }, modes.map(([m, label, title]) => {
        const b = H('button', { type: 'button', role: 'radio', 'data-mode': m, title, 'aria-checked': String(chainMode() === m) }, label);
        b.addEventListener('click', () => {
          if (chainMode() === m) return;
          prefs.chainMode = m;
          save();
          show();
        });
        return b;
      }));
      seg.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        const k = (modes.findIndex(([m]) => m === chainMode()) + d + modes.length) % modes.length;
        seg.children[k].click();
        seg.children[k].focus();
      });
      function chainMode() {
        return prefs.chainMode === 'free' ? 'free' : 'guided';
      }
      function show() {
        [...seg.children].forEach((b) => {
          const on = b.dataset.mode === chainMode();
          b.setAttribute('aria-checked', String(on));
          b.tabIndex = on ? 0 : -1;
        });
        body.replaceChildren(chainMode() === 'free' ? freeChain() : guidedChain());
      }
      el.append(H('div', { class: 'tr-chain-mode' }, H('span', { class: 'tr-chain-mode-l' }, W.modeLabel), seg), body);
      show();
      return el;
    }

    function guidedChain() {
      const links = st.chain.links;
      const el = H('div', { class: 'tr-chain-guided' });
      const intro = H('div', { class: 'tr-note-small' });
      const grid = H('div', { class: 'tr-chain' });
      const compose = H('div', { class: 'tr-compose', 'aria-live': 'polite' });
      const asm = H('div', { class: 'tr-asm', 'aria-live': 'polite' });
      const add = H('button', { type: 'button', class: 'tr-link' }, icon('plus'), W.addLink);
      const rem = H('button', { type: 'button', class: 'tr-link' }, icon('close'), W.removeLink);
      let cells = [];
      const refreshSoon = MC.util.debounce(refresh, 120);
      add.addEventListener('click', () => {
        if (links.length >= MAX_LINKS) return;
        links.push({ e: '', d: '' });
        save();
        build();
        cells[cells.length - 1].li.focus();
      });
      rem.addEventListener('click', () => {
        if (links.length <= MIN_LINKS) return;
        links.pop();
        save();
        build();
      });
      // помощь по звеньям: ответ считается один раз на длину цепочки (он не зависит от того, что ввёл ученик)
      let ans = null;
      const view = { h: Object.assign({}, (st.help || {}).h), a: new Set(Object.keys((st.help || {}).a || {}).map(Number)) };
      // после решения подсказки уже не снимают звёзд: смотреть можно, в счёт не идёт
      const record = (kind, k, val) => {
        if (['solved', 'shown'].includes(st.status)) return;
        st.help = st.help || { h: {}, a: {} };
        st.help[kind][k] = val;
        save();
      };
      const local = (t) => (lang === 'en' ? t : t.replace(/(\d)\.(\d)/g, '$1,$2'));
      function insertAll() {
        links.splice(0, links.length, ...ans.full.map((l) => ({ e: local(l.e), d: local(l.d) })));
        save();
        build();
        MC.ui.toast(W.helpInsertedAll);
      }
      function build() {
        const rows = chainRows(p, links.length);
        ans = chainAnswer(p, links.length, lang);
        intro.replaceChildren(mathText('span', null, W.chainIntro(rows[0].in, p.wrt)));
        const why = ans ? null : chainWhyNot(p);
        if (why) intro.append(' ', mathText('span', { class: 'tr-chelp-none' }, why === 'mixed' ? W.helpNone : why === 'deep' ? W.helpDeep(MAX_LINKS) : W.helpSingle));
        grid.replaceChildren(H('div', { class: 'tr-chain-hd', 'aria-hidden': 'true' }, H('span', null, W.linkCol), H('span', null, W.derCol)));
        cells = rows.map((r, k) => {
          const le = H('span', { class: 'tr-clabel' });
          MC.math.set(le, r.out + ' =');
          const de = H('span', { class: 'tr-clabel' });
          MC.math.set(de, r.dtex + ' =');
          const li = field({ vars: r.vars, lhs: r.out + ' =', value: links[k].e, ph: W.linkPh(r.vars.join(', ')), label: W.linkCol + ' ' + r.out });
          const di = field({ vars: r.vars, lhs: r.dtex + ' =', value: links[k].d, ph: W.derPh(r.in), label: W.derCol + ': d' + r.out + '/d' + r.in });
          const c = { li, di, lm: mark(), dm: mark(), ls: H('div', { class: 'tr-csub' }), ds: H('div', { class: 'tr-csub' }) };
          li.addEventListener('input', () => {
            links[k].e = li.value;
            saveSoon();
            refreshSoon();
          });
          di.addEventListener('input', () => {
            links[k].d = di.value;
            saveSoon();
            refreshSoon();
          });
          li.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              di.focus();
            }
          });
          di.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (cells[k + 1]) cells[k + 1].li.focus();
              else refresh();
            }
          });
          const krow = H('div', { class: 'tr-crow tr-krow' },
            H('div', { class: 'tr-ccell' }, H('div', { class: 'tr-cline' }, le, li._wrap, c.lm), c.ls),
            H('div', { class: 'tr-ccell' }, H('div', { class: 'tr-cline' }, de, di._wrap, c.dm), c.ds));
          grid.append(...helpFor(k, r, c), krow);
          return c;
        });
        add.disabled = links.length >= MAX_LINKS;
        rem.disabled = links.length <= MIN_LINKS;
        refresh();
      }
      /** Строка над звеном: «Подсказка» и «Ответ»; под ней — подсказки и карточка «Ваш вариант | Ответ». */
      function helpFor(k, r, c) {
        if (!ans) return [];
        const label = H('span', { class: 'tr-chelp-l' }, W.helpLink(k + 1));
        if (k >= ans.links.length) {
          // цепочка ученика длиннее разложения: ответа для этого звена нет
          const all = H('button', { type: 'button', class: 'tr-link' }, icon('arrow'), W.helpInsertAll);
          all.addEventListener('click', insertAll);
          return [H('div', { class: 'tr-chelp' }, label, H('span', { class: 'tr-chelp-note' }, W.helpTooMany(ans.depth)), all)];
        }
        const a = ans.links[k];
        const body = H('div', { class: 'tr-chelp-body', id: 'tr-chelp-' + k, 'aria-live': 'polite' });
        const hb = H('button', { type: 'button', class: 'tr-link tr-chelp-hint', title: W.helpHintTitle, 'aria-controls': body.id }, icon('spark'), H('span'));
        const ab = H('button', { type: 'button', class: 'tr-link tr-chelp-ans', title: W.helpAnswerTitle, 'aria-controls': body.id }, icon('book'), H('span'));
        // карточка ответа: слева вариант ученика (обновляет refresh), справа ответ
        const row = (lhs, tex) => {
          const el = H('div', { class: 'tr-cans-f' });
          MC.math.set(el, lhs + ' = ' + tex);
          return el;
        };
        c.mine = H('div', { class: 'tr-cans-col mine' });
        c.above = H('p', { class: 'tr-cans-above', hidden: true }, W.helpAbove);
        const put = MC.ui.button(W.helpInsert, { small: true, icon: 'arrow' });
        put.title = W.helpInsertTitle;
        put.addEventListener('click', () => {
          links[k] = { e: local(a.e), d: local(a.d) };
          c.li.value = links[k].e;
          c.di.value = links[k].d;
          save();
          refresh();
          MC.ui.toast(W.helpInserted);
        });
        const all = H('button', { type: 'button', class: 'tr-link', hidden: true }, icon('arrow'), W.helpInsertAll);
        all.addEventListener('click', insertAll);
        c.all = all;
        const card = H('div', { class: 'tr-cans' },
          c.mine,
          H('div', { class: 'tr-cans-col right' }, H('span', { class: 'tr-cans-h' }, W.helpRight), row(r.out, a.etex), row(r.dtex, a.dtex)),
          H('div', { class: 'tr-cans-foot' }, put, all, c.above));
        function render() {
          const level = Math.min(2, view.h[k] || 0);
          hb.lastChild.textContent = level ? W.helpMore : W.helpHint;
          hb.hidden = level >= 2;
          hb.setAttribute('aria-expanded', String(level > 0));
          const open = view.a.has(k);
          ab.lastChild.textContent = open ? W.helpHideAnswer : W.helpAnswer;
          ab.setAttribute('aria-expanded', String(open));
          const parts = a.hints.slice(0, level).map((t) => mathText('p', { class: 'tr-chelp-text' }, t));
          if (open) parts.push(card);
          body.replaceChildren(...parts);
          body.hidden = !parts.length;
          c.open = open;
        }
        hb.addEventListener('click', () => {
          view.h[k] = Math.min(2, (view.h[k] || 0) + 1);
          record('h', k, view.h[k]);
          render();
          // подсказки кончились — кнопка скрыта; фокус клавиатуры — на «Ответ», а не в никуда
          if (hb.hidden) ab.focus();
        });
        ab.addEventListener('click', () => {
          if (view.a.has(k)) view.a.delete(k);
          else {
            view.a.add(k);
            record('a', k, 1);
          }
          render();
          if (view.a.has(k)) refresh();
        });
        render();
        return [H('div', { class: 'tr-chelp' }, label, hb, ab), body];
      }

      /** «Ваш вариант» в открытых карточках ответа: формулы ученика и отметка, совпадают ли они с ответом. */
      function refreshMine(r) {
        if (!ans || !cells.some((c) => c.open)) return;
        const cmp = ans.links.map((_, k) => compareLink(p, ans, k, links[k]));
        cells.forEach((c, k) => {
          if (!c.open || !c.mine) return;
          const row = r.rows[k];
          const item = (lhs, res, raw, s) => {
            const el = H('div', { class: 'tr-cans-f' });
            const v = String(raw || '').trim();
            if (!v) el.append(H('span', { class: 'tr-cans-empty' }, W.helpEmpty));
            else if (res.status === 'parse' || !res.tex) el.append(H('code', null, v));
            else MC.math.set(el, lhs + ' = ' + res.tex);
            const tag = s === 'same' ? W.helpSame : s === 'diff' ? W.helpDiff : s === 'parse' ? W.helpParse : '';
            return tag ? H('div', { class: 'tr-cans-row' }, el, H('span', { class: 'tr-cans-tag', 'data-s': s }, s === 'same' ? icon('check') : null, tag)) : el;
          };
          c.mine.replaceChildren(H('span', { class: 'tr-cans-h' }, W.helpMine),
            item(row.out, row.link, links[k].e, cmp[k].e), item(row.dtex, row.der, links[k].d, cmp[k].d));
          // звенья выше записаны иначе — ответ этого звена дан для другого разложения
          const differs = cmp.slice(0, k).some((x) => x.e === 'diff' || x.e === 'parse');
          c.above.hidden = !differs;
          c.all.hidden = !differs && links.length === ans.depth;
        });
      }

      function refresh() {
        const r = checkChain(p, links, lang);
        refreshMine(r);
        const okChain = r.compose.status === 'ok';
        r.rows.forEach((row, k) => {
          setMark(cells[k].lm, cells[k].ls, row.link, row.link.status === 'ok' && !okChain ? 'neutral' : null);
          setMark(cells[k].dm, cells[k].ds, row.der);
        });
        showChainResult(compose, asm, r, links.some((l) => (l.e || '').trim()));
      }
      el.append(intro, grid, H('div', { class: 'tr-chain-tools' }, add, rem), compose, asm);
      build();
      return el;
    }

    /**
     * Свободная запись: цепочка пуста, ученик сам добавляет звенья, выбирает им буквы и пишет обозначения производных
     * (dh/du, ∂h/∂u, h'(u)). Порядок звеньев любой — checkFree собирает цепочку по буквам.
     */
    function freeChain() {
      const links = st.chain.free;
      const el = H('div', { class: 'tr-chain-free' });
      const intro = H('div', { class: 'tr-note-small' }, mathText('span', null, W.freeIntro(p.fn.name, p.wrt)));
      const empty = H('p', { class: 'tr-free-empty' }, W.freeEmpty);
      const list = H('div', { class: 'tr-chain' });
      const compose = H('div', { class: 'tr-compose', 'aria-live': 'polite' });
      const asm = H('div', { class: 'tr-asm', 'aria-live': 'polite' });
      const add = H('button', { type: 'button', class: 'tr-link tr-free-add' }, icon('plus'), W.addLink);
      const clear = H('button', { type: 'button', class: 'tr-link tr-free-clear' }, icon('close'), W.freeClear);
      const refreshSoon = MC.util.debounce(refresh, 120);
      const blank = () => ({ n: '', e: '', l: '', d: '' });
      const filled = (l) => ['n', 'e', 'l', 'd'].some((k) => String(l[k] || '').trim());
      let cells = [];
      add.addEventListener('click', () => {
        if (links.length >= FREE_MAX) return;
        links.push(blank());
        save();
        build();
        cells[cells.length - 1].nm.focus();
      });
      clear.addEventListener('click', () => {
        const old = links.splice(0, links.length);
        save();
        build();
        if (old.some(filled)) {
          offerUndo(W.freeCleared, () => {
            links.splice(0, links.length, ...old);
            save();
            if (el.isConnected) build();
          });
        }
      });
      function remove(k) {
        const old = links.splice(k, 1)[0];
        save();
        build();
        if (cells.length) cells[Math.min(k, cells.length - 1)].nm.focus();
        else add.focus();
        if (filled(old)) {
          offerUndo(W.freeRemoveTitle(k + 1), () => {
            links.splice(k, 0, old);
            save();
            if (el.isConnected) build();
          });
        }
      }
      /** Буква-подсказка в пустом поле: верхнему звену — имя функции, остальным — свободные u, v, z… */
      function suggest(k) {
        if (k === 0) return p.fn.name;
        const typed = new Set(links.map((l) => String(l.n || '').trim()));
        const pool = chainNames(p, FREE_MAX + 1).filter((v) => !typed.has(v));
        return pool[Math.min(k - 1, pool.length - 1)] || 'u';
      }
      const plain = (o) => H('input', Object.assign({ type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }, o));
      function build() {
        empty.hidden = links.length > 0;
        list.hidden = !links.length;
        list.replaceChildren(H('div', { class: 'tr-chain-hd', 'aria-hidden': 'true' }, H('span', null, W.linkCol), H('span', null, W.derCol)));
        cells = links.map((l, k) => {
          const nm = plain({ class: 'tr-fname', maxlength: '3', placeholder: W.namePh, 'aria-label': W.nameAria(k + 1) });
          nm.value = l.n || '';
          const li = field({ vars: p.fn.args, value: l.e, ph: W.exprPh, label: W.exprAria(k + 1) });
          const lb = plain({ class: 'tr-flabel', maxlength: '24', 'aria-label': W.labelAria(k + 1) });
          lb.value = l.l || '';
          const di = field({ vars: p.fn.args, value: l.d, ph: W.derPhFree, label: W.derAria(k + 1) });
          const c = { nm, li, lb, di, lm: mark(), dm: mark(), ls: H('div', { class: 'tr-csub' }), ds: H('div', { class: 'tr-csub' }) };
          [[nm, 'n'], [li, 'e'], [lb, 'l'], [di, 'd']].forEach(([inp, key], j, all) => {
            inp.addEventListener('input', () => {
              l[key] = inp.value;
              saveSoon();
              refreshSoon();
            });
            // Enter — к следующему полю: буква → звено → обозначение → производная → следующее звено
            inp.addEventListener('keydown', (e) => {
              if (e.key !== 'Enter' || e.ctrlKey || e.metaKey) return;
              e.preventDefault();
              if (j < all.length - 1) all[j + 1][0].focus();
              else if (cells[k + 1]) cells[k + 1].nm.focus();
              else refresh();
            });
          });
          const del = H('button', { type: 'button', class: 'tr-link tr-free-del', title: W.freeRemoveTitle(k + 1) }, icon('close'), W.freeRemove);
          del.addEventListener('click', () => remove(k));
          const eq = () => H('span', { class: 'tr-feq', 'aria-hidden': 'true' }, '=');
          const krow = H('div', { class: 'tr-crow tr-krow' },
            H('div', { class: 'tr-ccell' }, H('div', { class: 'tr-cline' }, nm, eq(), li._wrap, c.lm), c.ls),
            H('div', { class: 'tr-ccell' }, H('div', { class: 'tr-cline' }, lb, eq(), di._wrap, c.dm), c.ds));
          list.append(H('div', { class: 'tr-chelp' }, H('span', { class: 'tr-chelp-l' }, W.freeLink(k + 1)), del), krow);
          return c;
        });
        add.disabled = links.length >= FREE_MAX;
        clear.hidden = !links.length;
        refresh();
      }
      function refresh() {
        const r = checkFree(p, links, lang);
        const names = links.map((l, i) => (r.rows[i].name.status === 'ok' ? String(l.n).trim() : null));
        const ok = names.filter(Boolean);
        const okChain = r.compose.status === 'ok';
        cells.forEach((c, k) => {
          const row = r.rows[k];
          const own = names[k];
          // переменные полей: буквы других звеньев и переменные примера — для клавиш, редактора и сообщений
          c.li._vars = ok.filter((v) => v !== own).concat(p.fn.args);
          c.di._vars = ok.concat(p.fn.args);
          c.li._lhs = own ? row.name.tex + ' =' : null;
          c.di._lhs = row.label.tex && row.label.status !== 'bad' ? row.label.tex + ' =' : null;
          if (active === c.li || active === c.di) varKeys(active._vars);
          const name = own || suggest(k);
          const by = row.in || (k === links.length - 1 ? p.wrt : suggest(k + 1));
          c.nm.placeholder = suggest(k);
          c.lb.placeholder = 'd' + name + '/d' + by;
          // звено: сначала — ошибка буквы, затем — само выражение
          const hasE = String(links[k].e || '').trim();
          if (row.name.status === 'parse' || row.name.status === 'bad') setMark(c.lm, c.ls, { status: row.name.status, msg: row.name.msg });
          else if (hasE && !own) setMark(c.lm, c.ls, { status: 'parse', msg: W.nameNeed });
          else {
            const lk = Object.assign({}, row.link, { tex: own && row.link.tex ? row.name.tex + ' = ' + row.link.tex : row.link.tex });
            setMark(c.lm, c.ls, lk, row.link.status === 'ok' && !okChain ? 'neutral' : null);
          }
          // производная: ошибка обозначения важнее; разобранное обозначение показываем формулой
          const lbl = row.label;
          if (lbl.status === 'parse' || lbl.status === 'bad') {
            setMark(c.dm, c.ds, { status: lbl.status, msg: lbl.msg, tex: lbl.tex && row.der.tex ? lbl.tex + ' = ' + row.der.tex : lbl.tex });
          } else {
            const tex = lbl.tex ? lbl.tex + (row.der.tex ? ' = ' + row.der.tex : '') : row.der.tex;
            setMark(c.dm, c.ds, Object.assign({}, row.der, { tex }));
          }
        });
        showChainResult(compose, asm, r, links.some(filled));
      }
      el.append(intro, empty, list, H('div', { class: 'tr-chain-tools' }, add, clear), compose, asm);
      build();
      return el;
    }

    function linesPanel() {
      if (!Array.isArray(st.lines) || !st.lines.length) st.lines = [''];
      const el = H('div', { class: 'tr-panel', role: 'tabpanel', id: 'tr-panel-lines', 'aria-labelledby': 'tr-tab-lines' });
      const list = H('ol', { class: 'tr-lines' });
      let rows = [];
      const refreshSoon = MC.util.debounce(refresh, 120);
      function build(focusAt) {
        list.replaceChildren();
        rows = st.lines.map((v, k) => {
          const lhs = H('span', { class: 'tr-clabel' });
          MC.math.set(lhs, k === 0 ? lhsDeriv : '=');
          const inp = field({ vars: p.kind === 'value' ? [] : p.fn.args, lhs: k === 0 ? answerLhs(p, lang) : '=', value: v, ph: k === 0 ? W.linePh : W.lineNextPh, label: W.tabs.lines + ', ' + (k + 1) });
          const r = { inp, m: mark(), sub: H('div', { class: 'tr-csub' }) };
          inp.addEventListener('input', () => {
            st.lines[k] = inp.value;
            saveSoon();
            refreshSoon();
          });
          inp.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              lastToAnswer();
            } else if (e.key === 'Enter') {
              e.preventDefault();
              st.lines.splice(k + 1, 0, inp.value);
              save();
              build(k + 1);
            } else if (e.key === 'Backspace' && !inp.value && st.lines.length > 1) {
              e.preventDefault();
              st.lines.splice(k, 1);
              save();
              build(Math.max(0, k - 1));
            } else if (e.key === 'ArrowUp' && k > 0) {
              e.preventDefault();
              rows[k - 1].inp.focus();
            } else if (e.key === 'ArrowDown' && k < rows.length - 1) {
              e.preventDefault();
              rows[k + 1].inp.focus();
            }
          });
          list.appendChild(H('li', { class: 'tr-lrow tr-krow' }, H('div', { class: 'tr-cline' }, lhs, inp._wrap, r.m), r.sub));
          return r;
        });
        refresh();
        if (focusAt != null && rows[focusAt]) {
          const f = rows[focusAt].inp;
          f.focus();
          f.setSelectionRange(f.value.length, f.value.length);
        }
      }
      function refresh() {
        checkLines(p, st.lines, lang).forEach((r, k) => setMark(rows[k].m, rows[k].sub, r));
      }
      function lastToAnswer() {
        const last = st.lines.map((l) => String(l || '').trim()).filter(Boolean).pop();
        if (!last) return MC.ui.toast(W.noLines);
        setAnswer(last, true);
      }
      const add = H('button', { type: 'button', class: 'tr-link' }, icon('plus'), W.addLine);
      add.addEventListener('click', () => {
        st.lines.push(st.lines[st.lines.length - 1] || '');
        save();
        build(st.lines.length - 1);
      });
      const send = H('button', { type: 'button', class: 'tr-link' }, icon('arrow'), W.lastToAnswer);
      send.addEventListener('click', lastToAnswer);
      el.append(mathText('p', { class: 'tr-note-small' }, W.linesIntro), list, H('div', { class: 'tr-chain-tools' }, add, send));
      build();
      return el;
    }

    function notesPanel() {
      const el = H('div', { class: 'tr-panel', role: 'tabpanel', id: 'tr-panel-notes', 'aria-labelledby': 'tr-tab-notes' });
      const draft = H('textarea', { class: 'tr-text', rows: '4', placeholder: T.draftPh, 'aria-label': W.tabs.notes, maxlength: '3000' });
      draft.value = st.draft || '';
      draft.addEventListener('input', () => {
        st.draft = draft.value;
        saveSoon();
      });
      el.append(mathText('p', { class: 'tr-note-small' }, W.notesIntro), draft);
      return el;
    }

    /* -------------------------------------- ответ ------------------------------------- */
    const lhs = H('span', { class: 'tr-lhs' });
    MC.math.set(lhs, answerLhs(p, lang));
    const input = field({ vars: p.kind === 'value' ? [] : p.fn.args, lhs: answerLhs(p, lang), cls: 'tr-input', value: st.input, ph: p.kind === 'value' ? T.inputPhValue : T.inputPh, label: T.inputLabel });
    active = null;
    varKeys(input._vars);
    const checkBtn = MC.ui.button(exam ? F.examSave : T.check, { kind: 'primary', icon: 'check' });
    const preview = H('div', { class: 'tr-preview', 'aria-live': 'polite' });
    const feedback = H('div', { class: 'tr-feedback', 'aria-live': 'polite' });
    const history = H('div', { class: 'tr-history' });
    const updatePreview = () => {
      const v = input.value.trim();
      st.input = input.value;
      if (!v) return preview.replaceChildren();
      const c = MC.expr.compile(v, p.fn.args);
      if (c.ok) {
        const t = H('span');
        MC.math.set(t, c.tex(decimal));
        // число, записанное выражением, — сразу и его значение: 2sqrt(2) ≈ 2,8284
        const pv = previewValue(c, lang);
        preview.replaceChildren(...[H('span', { class: 'muted' }, T.preview + ' '), t, pv && H('span', { class: 'tr-pval' }, ' ' + pv.sign + ' ' + pv.text)].filter(Boolean));
        preview.classList.remove('bad');
      } else {
        // не хватает только скобок в конце — одна кнопка дописывает их
        const fixed = c.error.code === 'paren' ? closeParens(v, p.fn.args) : null;
        let fix = null;
        if (fixed) {
          const tail = fixed.slice(v.length);
          fix = H('button', { type: 'button', class: 'tr-link small tr-fixparens', title: T.fixParensTitle }, T.fixParens(tail));
          fix.addEventListener('mousedown', (e) => e.preventDefault());
          fix.addEventListener('click', () => setAnswer(fixed));
        }
        preview.replaceChildren(...[H('span', null, parseMessage(c.error, lang, p.fn.args)), fix && ' ', fix].filter(Boolean));
        preview.classList.add('bad');
      }
    };
    function setAnswer(text, check) {
      input.value = text;
      updatePreview();
      save();
      input.focus({ preventScroll: false });
      input.setSelectionRange(text.length, text.length);
      if (check) doCheck();
    }
    let histAt = -1;
    input.addEventListener('input', () => {
      histAt = -1;
      updatePreview();
      saveSoon();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        doCheck();
      } else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && st.history && st.history.length) {
        // как в терминале: ↑ — предыдущие попытки
        e.preventDefault();
        const h = st.history;
        histAt = e.key === 'ArrowUp' ? Math.min(h.length - 1, histAt + 1) : histAt - 1;
        input.value = histAt < 0 ? '' : h[h.length - 1 - histAt].input;
        updatePreview();
      }
    });
    checkBtn.addEventListener('click', doCheck);

    function renderHistory() {
      const h = (st.history || []).slice(-8);
      history.hidden = exam || !h.length;
      history.replaceChildren(H('span', { class: 'tr-history-l' }, W.history), ...h.map((a) => {
        const c = MC.expr.compile(a.input, p.fn.args);
        const b = H('button', { type: 'button', class: 'tr-hist', 'data-ok': String(!!a.ok), title: W.historyTitle + ': ' + a.input }, a.ok ? icon('check') : icon('close'), c.ok ? texNode(c.tex(decimal)) : a.input);
        b.addEventListener('click', () => setAnswer(a.input));
        return b;
      }));
    }

    function doCheck() {
      const res = checkAnswer(p, input.value, lang);
      if (res.status === 'parse' || res.status === 'needNumber') {
        feedback.replaceChildren(H('div', { class: 'tr-fb warn' }, icon('alert'), H('span', null, res.message)));
        return;
      }
      if (exam) {
        // контрольная: верно ли — не говорим до конца
        st.examInput = input.value.trim();
        if (st.status === 'new') st.status = 'answered';
        save();
        renderStrip();
        ui.problem.replaceChildren(problemCard(p));
        const fb = ui.problem.querySelector('.tr-feedback');
        fb.replaceChildren(H('div', { class: 'tr-fb info', tabindex: '-1' }, icon('check'), H('span', null, F.examSaved)));
        fb.querySelector('.tr-fb').focus({ preventScroll: true });
        return;
      }
      st.attempts = (st.attempts || 0) + 1;
      const ok = res.status === 'correct' || res.status === 'approx';
      const text = input.value.trim();
      st.last = { input: text, ok };
      st.history = (st.history || []).filter((a) => a.input !== text).concat([{ input: text, ok }]).slice(-12);
      if (ok) {
        if (st.status !== 'solved' && !st.solution) {
          st.status = 'solved';
          // повторное решение не считается вторым решённым примером
          if (!st.retry) store.stats.solved[p.level] = (store.stats.solved[p.level] || 0) + 1;
          store.stats.streak = (store.stats.streak || 0) + 1;
          store.stats.best = Math.max(store.stats.best || 0, store.stats.streak);
          countSolved(1);
        }
      } else {
        st.wrong = (st.wrong || 0) + 1;
        if (st.status === 'new') st.status = 'tried';
        const cat = mistakeCat(res);
        if (cat) {
          st.cats = st.cats || {};
          st.cats[cat] = (st.cats[cat] || 0) + 1;
          store.stats.mistakes[cat] = (store.stats.mistakes[cat] || 0) + 1;
          renderWeak();
        }
      }
      save();
      renderStats();
      renderStrip();
      if (ok) {
        // карточку перерисовываем: появятся звёзды, решение и «Следующий пример»
        ui.problem.replaceChildren(problemCard(p));
        const fb = ui.problem.querySelector('.tr-feedback');
        fb.replaceChildren(feedbackNode(res));
        (fb.querySelector('.tr-fb-next') || fb.querySelector('.tr-fb')).focus({ preventScroll: true });
        fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } else {
        feedback.replaceChildren(feedbackNode(res));
        showCompare(text, res.at);
        renderHistory();
      }
    }

    /** Следующий нерешённый пример после этого (по кругу) или null. */
    function nextOpen() {
      const list = store.problems;
      const k = list.indexOf(p);
      return list.slice(k + 1).concat(list.slice(0, Math.max(0, k))).find((q) => !['solved', 'shown'].includes(stOf(q).status)) || null;
    }

    function feedbackNode(res) {
      if (res.status === 'correct' || res.status === 'approx') {
        const exactTex = res.status === 'approx' ? fmtNum(res.exact, lang, 6) : '';
        // «Следующий пример» — прямо под «Верно!», а не под решением; Enter нажимает его
        const nx = nextOpen();
        let go = null;
        if (nx) {
          go = MC.ui.button(W.nextUnsolved, { small: true, kind: 'primary', icon: 'arrow', title: W.nextUnsolved + ' (Alt+.)' });
          go.classList.add('tr-fb-next');
          go.addEventListener('click', () => select(nx.id));
        }
        return H('div', { class: 'tr-fb ok', tabindex: '-1' }, icon('check'), H('div', null, H('strong', null, T.correct + ' '),
          H('span', null, res.status === 'approx' ? T.approx(exactTex) : p.kind === 'value' ? T.correctValue : T.correctNote(res.tested)),
          go ? H('div', { class: 'tr-fb-actions' }, go) : null));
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
      // график: ваш ответ и верная производная (не для «значения в точке»)
      const said = st.last ? st.last.input : input.value.trim();
      let cmpBtn = null;
      if (compareData(p, said, res.at, 8)) {
        cmpBtn = H('button', { type: 'button', class: 'tr-link tr-cmp-btn', title: F.cmpTitle, 'aria-expanded': String(cmpOpen) }, icon('level'), cmpOpen ? F.cmpHide : F.cmp);
        cmpBtn.addEventListener('click', () => {
          cmpOpen = !cmpOpen;
          cmpBtn.setAttribute('aria-expanded', String(cmpOpen));
          cmpBtn.lastChild.textContent = cmpOpen ? F.cmpHide : F.cmp;
          showCompare(said, res.at);
        });
      }
      return H('div', { class: 'tr-fb bad' }, icon('alert'), H('div', null, ...parts, H('div', { class: 'tr-fb-actions' }, H('span', { class: 'muted' }, T.attempts(st.attempts || 0)), why, cmpBtn)));
    }

    let cmpOpen = false;
    /** Рисунок сравнения под отзывом о неверном ответе. */
    function showCompare(said, at) {
      const old = feedback.querySelector('.tr-cmp');
      if (old) old.remove();
      if (!cmpOpen) return;
      const d = compareData(p, said, at);
      if (!d) return;
      const plotHost = H('div', { class: 'tr-cmp-plot' });
      const sw = (cls, text) => H('span', { class: 'tr-cmp-key' }, H('i', { class: 'tr-sw ' + cls, 'aria-hidden': 'true' }), text);
      const fixedText = Object.entries(d.fixed).map(([k, v]) => k + ' = ' + fmtNum(v, lang, 2)).join(', ');
      const fig = H('figure', { class: 'tr-cmp' }, plotHost,
        H('figcaption', null,
          H('span', { class: 'tr-cmp-keys' }, sw('accent', F.cmpTruth), sw('warm', F.cmpYours), d.mark ? sw('dot', F.cmpAt) : null),
          H('span', null, (d.differ ? F.cmpNote : F.cmpSame) + (fixedText ? ' ' + F.cmpFixed(fixedText) : ''))));
      feedback.appendChild(fig);
      const w = Math.max(300, Math.min(720, plotHost.clientWidth || 600));
      const pl = new MC.Plot(plotHost, { width: w, height: w < 480 ? 230 : 280, x: d.x, y: d.y, label: F.cmpLabel });
      pl.axes({ xLabel: d.v });
      pl.path(d.truth, 'curve accent');
      pl.path(d.yours, 'curve warm dash');
      if (d.mark && d.mark.x >= d.x[0] && d.mark.x <= d.x[1]) {
        pl.seg(d.mark.x, d.mark.truth, d.mark.x, d.mark.yours, 'guide');
        pl.dot(d.mark.x, d.mark.truth, 'accent');
        pl.dot(d.mark.x, d.mark.yours, 'warm');
      }
    }

    // итог контрольной по этому примеру: что было записано и верно ли
    if (st.exam && !exam) {
      const c = st.exam.input ? MC.expr.compile(st.exam.input, p.fn.args) : null;
      feedback.append(H('div', { class: 'tr-fb ' + (st.exam.ok ? 'ok' : 'bad') }, icon(st.exam.ok ? 'check' : 'alert'),
        H('div', null, H('span', null, F.examYour + ' '), c && c.ok ? texNode(c.tex(decimal)) : H('span', { class: 'muted' }, st.exam.input || F.examNone),
          H('strong', null, ' — ' + (st.exam.ok ? F.examRight : F.examWrong)))));
    }

    const answerRow = H('div', { class: 'tr-answer tr-krow' }, lhs, H('div', { class: 'tr-input-wrap' }, input._wrap, checkBtn));
    updatePreview();
    renderHistory();

    // лестница подсказок
    const hints = hintsOf(p, lang);
    const reveal = H('div', { class: 'tr-reveals' });
    const ladder = H('div', { class: 'tr-ladder' });
    function renderLadder() {
      reveal.replaceChildren();
      if (exam) {
        ladder.hidden = true;
        return;
      }
      for (let k = 0; k < Math.min(st.hints || 0, hints.length); k++) {
        reveal.appendChild(H('div', { class: 'tr-reveal' }, H('span', { class: 'tr-reveal-h' }, T.hintTitle(k + 1)), MC.md.toElement(hints[k])));
      }
      if (st.layers && p.layers.length) {
        const rows = p.layers.map((l) => H('tr', null, H('td', null, texNode(l.tex)), H('td', null, l.dtex ? texNode(l.dtex) : '')));
        reveal.appendChild(H('div', { class: 'tr-reveal' }, H('span', { class: 'tr-reveal-h' }, T.layersTitle), H('div', { class: 'table-wrap' }, H('table', { class: 'data tr-layers' }, H('tbody', null, rows)))));
      }
      if (st.solution || st.status === 'solved') {
        reveal.appendChild(H('div', { class: 'tr-reveal sol' }, H('span', { class: 'tr-reveal-h' }, T.solutionTitle), MC.md.toElement(p.solution || templateSolution(p, lang))));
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

    // наставник и навигация
    const tutor = MC.ui.button(T.askTutor, { icon: 'spark', small: true, title: T.askTutorTitle });
    tutor.addEventListener('click', () => MC.assistant.open(quoteFor(p)));
    const prev = H('button', { type: 'button', class: 'icon-btn', title: T.prev, 'aria-label': T.prev, disabled: i <= 0 ? true : null }, icon('back'));
    prev.addEventListener('click', () => i > 0 && select(store.problems[i - 1].id));
    const next = H('button', { type: 'button', class: 'icon-btn', title: T.next, 'aria-label': T.next, disabled: i >= store.problems.length - 1 ? true : null }, icon('arrow'));
    next.addEventListener('click', () => i < store.problems.length - 1 && select(store.problems[i + 1].id));
    // после решения — сразу к следующему нерешённому (по кругу)
    const list = store.problems;
    const open = done ? nextOpen() : null;
    const goNext = open ? MC.ui.button(W.nextUnsolved, { small: true, kind: 'primary', icon: 'arrow', title: W.nextUnsolved + ' (Alt+.)' }) : null;
    if (goNext) goNext.addEventListener('click', () => select(open.id));
    // похожий пример: то же устройство, другие числа — особенно после ошибки или разбора
    ui.moreBtn = MC.ui.button(F.similar, { small: true, icon: 'plus', title: F.similarTitle });
    ui.moreBtn.disabled = state.busy;
    ui.moreBtn.addEventListener('click', () => orderSimilar([p]));
    let retryBtn = null;
    if (done) {
      retryBtn = MC.ui.button(F.retry, { small: true, icon: 'reset', title: F.retryTitle });
      retryBtn.addEventListener('click', () => {
        p.st = retryState(st);
        save();
        renderStats();
        renderSolve(true);
        offerUndo(F.retried, () => {
          p.st = st;
          save();
          renderSolve();
        });
      });
    }
    const summary = done ? seriesBlock(p) : null;
    let footL = [goNext, ui.moreBtn, retryBtn, tutor];
    if (exam) {
      const mates = list.filter((q) => q.batch === p.batch);
      const left = mates.filter((q) => !stOf(q).examInput);
      const k = mates.indexOf(p);
      const nextOpen = mates.slice(k + 1).concat(mates.slice(0, k)).find((q) => !stOf(q).examInput);
      const toOpen = nextOpen ? MC.ui.button(F.examNext, { small: true, icon: 'arrow', kind: left.length && st.examInput ? 'primary' : null }) : null;
      if (toOpen) toOpen.addEventListener('click', () => select(nextOpen.id));
      const finish = MC.ui.button(F.examFinish, { small: true, icon: 'check', kind: left.length ? null : 'primary' });
      finish.addEventListener('click', () => finishExam(p, left.length));
      footL = [toOpen, finish];
    }
    const foot = H('div', { class: 'tr-pfoot' }, H('div', { class: 'tr-pfoot-l' }, ...footL), H('div', { class: 'tr-pfoot-r' }, prev, next));
    prev.title = T.prev + ' (Alt+,)';
    next.title = T.next + ' (Alt+.)';

    return H('article', { class: 'tr-problem', 'data-status': st.status, 'aria-label': T.problem(i + 1) },
      H('div', { class: 'tr-mini-wrap' }, mini),
      head, title, statementEl,
      exam ? H('p', { class: 'tr-note-small tr-exam-help' }, F.examHelp) : work,
      answerRow, keys, preview, feedback, history,
      ladder, reveal, summary, foot);
  }

  /** Серия текущего примера (тот же заказ). */
  function curSet() {
    const p = cur();
    if (!p) return [];
    return store.problems.filter((q) => (p.batch ? q.batch === p.batch : !q.batch));
  }

  /** Скопировать ссылку на серию. */
  async function shareSet() {
    const set = curSet();
    if (!set.length) return;
    const url = root.location.href.split('#')[0] + '#share=' + encodeShare(set, set[0].exam ? 'exam' : 'train');
    try {
      await root.navigator.clipboard.writeText(url);
      showMessage('ok', icon('check'), H('span', null, F.shareCopied(set.length)));
    } catch (e) {
      const box = H('input', { class: 'tr-field tr-share-url', readonly: true, value: url, 'aria-label': F.shareLink });
      showMessage('muted', H('div', { class: 'tr-share-manual' }, H('span', null, F.shareManual), box));
      box.focus();
      box.select();
    }
  }

  /** Ссылка с серией (#share=…): показать, что в ней, и добавить по согласию ученика. */
  function importShared() {
    const m = /^#share=([A-Za-z0-9_-]+)$/.exec(root.location.hash || '');
    if (!m) return false;
    if (root.history && root.history.replaceState) root.history.replaceState(null, '', root.location.pathname + root.location.search);
    const d = decodeShare(m[1], lang);
    if (!d || !d.problems.length) {
      showMessage('bad', icon('alert'), H('span', null, F.shareBad));
      return true;
    }
    const add = (mode) => {
      ui.msg.hidden = true;
      addProblems(d.problems, { mode });
    };
    const b1 = MC.ui.button(F.shareAdd, { small: true, kind: d.mode === 'exam' ? null : 'primary', icon: 'arrow' });
    b1.addEventListener('click', () => add('train'));
    const b2 = MC.ui.button(F.shareAddExam, { small: true, kind: d.mode === 'exam' ? 'primary' : null, icon: 'clock' });
    b2.addEventListener('click', () => add('exam'));
    const no = H('button', { type: 'button', class: 'tr-link' }, icon('close'), F.shareNo);
    no.addEventListener('click', () => (ui.msg.hidden = true));
    showMessage('muted', icon('copy'), H('div', { class: 'tr-share-in' },
      H('span', null, F.shareIn(d.problems.length) + (d.mode === 'exam' ? F.shareInExam : '') + (d.skipped ? F.shareSkipped(d.skipped) : '')),
      H('div', { class: 'tr-actions' }, d.mode === 'exam' ? [b2, b1] : [b1, b2], no)));
    setTimeout(() => ui.msg.scrollIntoView({ block: 'center' }), 80);
    return true;
  }

  /** Лист для печати: условия серии с местом для ответа, ответы — на отдельной странице. */
  function printSet() {
    const set = curSet();
    if (!set.length) return;
    const old = doc.querySelector('.tr-print');
    if (old) old.remove();
    const item = (p, k) => {
      const s = statement(p, lang);
      return H('section', { class: 'tr-print-item' }, H('p', { class: 'tr-print-n' }, T.problem(k + 1)), H('div', { class: 'tr-print-f' }, texNode(s.formula, true)), mathText('p', null, s.task), H('div', { class: 'tr-print-space' }));
    };
    const key = (p, k) => {
      const lhs = answerLhs(Object.assign({}, p, { kind: p.kind === 'value' ? 'derivative' : p.kind }), lang);
      return H('li', null, texNode(lhs + ' ' + p.answer.tex + (p.kind === 'value' ? ';\\quad ' + answerLhs(p, lang) + ' ' + fmtNum(p.value, lang, 4) : '')));
    };
    const sheet = H('div', { class: 'tr-print', 'aria-hidden': 'true' },
      H('header', { class: 'tr-print-head' }, H('strong', null, F.printHead(set.length)), H('span', null, F.printName + ': ____________________'), H('span', null, F.printDate + ': ____________')),
      set.map(item),
      H('section', { class: 'tr-print-key' }, H('h2', null, F.printKey), H('ol', null, set.map(key))));
    doc.body.appendChild(sheet);
    doc.documentElement.classList.add('tr-printing');
    const done = () => {
      doc.documentElement.classList.remove('tr-printing');
      sheet.remove();
      root.removeEventListener('afterprint', done);
    };
    root.addEventListener('afterprint', done);
    root.print();
  }

  /** Справка о горячих клавишах (тоже по «?»). */
  function showKeys() {
    let dlg = doc.querySelector('dialog.tr-keys-dlg');
    if (!dlg) {
      const close = MC.ui.button(F.keysClose, { small: true });
      dlg = H('dialog', { class: 'tr-keys-dlg', 'aria-label': F.keysTitle },
        H('h3', null, F.keysTitle),
        H('dl', null, F.keysList.map(([k, d]) => [H('dt', null, k.split(/\s+/).filter(Boolean).map((x) => (x === '+' ? ' + ' : H('kbd', null, x)))), H('dd', null, d)])),
        H('div', { class: 'tr-actions' }, close));
      close.addEventListener('click', () => dlg.close());
      dlg.addEventListener('click', (e) => e.target === dlg && dlg.close());
      doc.body.appendChild(dlg);
    }
    if (dlg.showModal) dlg.showModal();
    else dlg.setAttribute('open', '');
  }

  /** Время контрольной в шапке примера — идёт, пока карточка на экране. */
  function examTimer(p) {
    const el = H('span', { class: 'tr-timer', title: F.examTime }, icon('clock'), H('span', null, fmtDur(Date.now() - (p.examStart || Date.now()))));
    ui.timer = setInterval(() => {
      if (!el.isConnected) return clearInterval(ui.timer);
      el.lastChild.textContent = fmtDur(Date.now() - (p.examStart || Date.now()));
    }, 1000);
    return el;
  }

  /** Завершить контрольную: проверить все записанные ответы серии сразу. */
  function finishExam(p, left) {
    if (left && !root.confirm(F.examConfirm(left))) return;
    const batch = store.problems.filter((q) => q.batch === p.batch && q.exam && !q.examDone);
    const r = gradeExam(batch, lang);
    const s = store.stats;
    for (const q of batch) {
      if (q.st.status === 'solved') {
        if (!q.st.retry) s.solved[q.level] = (s.solved[q.level] || 0) + 1;
        s.streak = (s.streak || 0) + 1;
        s.best = Math.max(s.best || 0, s.streak);
      } else {
        s.shown = (s.shown || 0) + 1;
        s.streak = 0;
      }
    }
    countSolved(r.right);
    s.mistakes = s.mistakes || {};
    for (const [c, n] of Object.entries(r.cats)) s.mistakes[c] = (s.mistakes[c] || 0) + n;
    s.exams = (s.exams || []).concat([{ at: Date.now(), level: p.level, right: r.right, total: r.total, ms: r.ms }]).slice(-20);
    if (ui.timer) clearInterval(ui.timer);
    save();
    renderStats();
    renderWeak();
    renderSolve();
    const sum = ui.problem.querySelector('.tr-summary');
    if (sum) sum.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  /** Заказать примеры, похожие на данные (у ИИ; без сервера — того же уровня и формата из набора). */
  function orderSimilar(list) {
    const o = { level: list[0].level, kinds: Array.from(new Set(list.map((q) => q.kind))), topics: [], count: list.length, similar: list.map((q) => q.fn.expr) };
    if (state.online === false) return fromBank(o);
    orderAI(o);
  }

  /** Итог серии (примеры одного заказа), когда в ней не осталось нерешённых: что получилось и что дальше. */
  function seriesBlock(p) {
    const batch = store.problems.filter((q) => (p.batch ? q.batch === p.batch : !q.batch));
    if (!batch.length || batch.some((q) => !['solved', 'shown'].includes(stOf(q).status))) return null;
    const sum = seriesSummary(batch);
    const lvName = (l) => T.levels[l - 1].name.toLowerCase();
    const order = (o) => (state.online === false ? fromBank(o) : orderAI(o));
    const base = { kinds: store.order.kinds, topics: store.order.topics, count: store.order.count };
    const acts = [];
    const add = (key, label, fn) => {
      const b = MC.ui.button(label, { small: true, kind: key === sum.suggestion ? 'primary' : null });
      b.addEventListener('click', fn);
      acts.push({ key, b });
    };
    if (sum.withMistakes.length) add('repeat', F.nextRepeat(Math.min(5, sum.withMistakes.length)), () => orderSimilar(sum.withMistakes.slice(0, 5)));
    if (sum.top.length) add('focus', F.nextFocus(F.cats[sum.top[0][0]] || sum.top[0][0]), () => order(Object.assign({}, base, { level: p.level, focus: sum.top[0][0] })));
    if (p.level < 3) add('harder', F.nextHarder(lvName(p.level + 1)), () => order(Object.assign({}, base, { level: p.level + 1 })));
    add('same', F.nextSame(lvName(p.level)), () => order(Object.assign({}, base, { level: p.level })));
    // рекомендованное — первым
    acts.sort((a, b) => (b.key === sum.suggestion) - (a.key === sum.suggestion));
    ui.summaryBtns = acts.map((a) => a.b);
    ui.summaryBtns.forEach((b) => (b.disabled = state.busy));
    const weak = sum.top.length ? H('p', { class: 'tr-sum-weak' }, H('span', { class: 'muted' }, F.sumWeak + ' '), sum.top.map(([c, n]) => (F.cats[c] || c) + (n > 1 ? ' ×' + n : '')).join(', ')) : null;
    const extra = F.sumExtra(sum.hints, sum.shown);
    const ex = batch[0].exam && batch[0].examDone ? H('p', { class: 'tr-sum-line' }, H('strong', null,
      F.examResult(batch.filter((q) => q.st && q.st.exam && q.st.exam.ok).length, batch.length, fmtDur(batch[0].examDone - (batch[0].examStart || batch[0].examDone))))) : null;
    return H('section', { class: 'tr-summary', 'aria-label': F.sumTitle },
      H('span', { class: 'tr-reveal-h' }, F.sumTitle),
      ex,
      H('p', { class: 'tr-sum-line' }, F.sumLine(sum.solved, sum.total, sum.stars, sum.max) + (extra ? ' ' + extra : '')),
      weak,
      H('p', { class: 'tr-note-small' }, F.suggest[sum.suggestion]),
      H('div', { class: 'tr-actions' }, ui.summaryBtns));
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
    // горячие клавиши: Alt+, / Alt+. — соседние примеры, Alt+H — следующая подсказка (по коду клавиши — любая раскладка)
    doc.addEventListener('keydown', (e) => {
      const typing = e.target && (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable);
      if (e.key === '?' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        return showKeys();
      }
      if (MC.calc && MC.calc.isOpen()) return;
      if (!e.altKey || e.ctrlKey || e.metaKey || !cur()) return;
      const i = curIndex();
      const go = (j) => store.problems[j] && select(store.problems[j].id);
      if (e.code === 'Comma') go(i - 1);
      else if (e.code === 'Period') go(i + 1);
      else if (e.code === 'KeyE') {
        if (ui.openCalc) ui.openCalc();
      } else if (e.code === 'KeyH') {
        const b = ui.problem.querySelector('.tr-ladder .tr-step:not(.quiet)');
        if (b) b.click();
      } else return;
      e.preventDefault();
    });
    if (importShared()) {
      /* ссылка с серией разобрана */
    } else if (root.location.hash) {
      const t = doc.getElementById(decodeURIComponent(root.location.hash.slice(1)));
      if (t) setTimeout(() => t.scrollIntoView(), 60);
    }
  }

  MC.app = { init };
  Object.assign(MC.trainer.chainRule, { init, store: () => store });
})(typeof window !== 'undefined' ? window : globalThis);

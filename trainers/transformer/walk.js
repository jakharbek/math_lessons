/* =====================================================================================
 * Тренажёр «Трансформер» — «Разбор по шагам — как в тетради» (MC.transformerWalk).
 *
 * walkOf(p, lang, n, K) раскладывает шаг обучения n задачи на страницы тетради: условие → вход → по каждой голове запросы,
 * ключи, значения и по странице на каждую позицию («на кого она смотрит») → смесь голов, остаточная связь, нормализация, FFN →
 * ответ → потери → обратный проход теми же страницами → обновление → проверка. Число страниц задаёт сам блок.
 * Числа и формулы — из графа движка (writer в sheet.js), поэтому разбор и лист «Полная расшифровка» разойтись не могут.
 * Интерфейс (виды, печать, закрытые шаги) — общий: trainers/neural-net/walkp.js, адаптер ADAPT.transformer.
 * Раздел страницы #walk (<div id="tf-walk">) — тот же разбор задачи KEY набора, открытый целиком.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const A = MC.nnArch.transformer;
  const WP = MC.nnWalkP;
  const R = String.raw;
  const { HN, tr3, L3 } = A;
  const KEY = 'tf-first';
  const ruSteps = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'шага' : 'шагов');
  const T0 = tr3({
    about: [(n, arch) => 'Ваша задача целиком: блок ' + arch + ', один шаг обучения — ' + n + ' ' + ruSteps(n) + '. Каждой голове и каждой смотрящей позиции — своя страница. Шаги, которые вы ещё не решили, закрыты.',
      (n, arch) => 'Your whole problem: the block ' + arch + ', one training step — ' + n + ' steps. Every head and every looking position has its own page. Steps you have not solved yet are closed.',
      (n, arch) => 'Masalangiz to‘liq: ' + arch + ' blok, bitta o‘qitish qadami — ' + n + ' qadam. Har bir bosh va har bir qarayotgan pozitsiyaga o‘z sahifasi bor. Siz hali yechmagan qadamlar yopiq.'],
    aboutSolo: [(n, arch) => 'Блок ' + arch + ', один шаг обучения — ' + n + ' ' + ruSteps(n) + '. Возьмите тетрадь и пройдите их по порядку: каждое следующее число получается из уже записанных.',
      (n, arch) => 'The block ' + arch + ', one training step — ' + n + ' steps. Take a notebook and go through them in order: every next number comes from those already written.',
      (n, arch) => arch + ' blok, bitta o‘qitish qadami — ' + n + ' qadam. Daftar oling va ularni tartib bilan o‘ting: har bir keyingi son yozib bo‘lingan sonlardan chiqadi.'],
    printSub: [(n) => 'Разбор из ' + n + ' ' + ruSteps(n) + ' · Математика по косточкам · тренажёр «Трансформер»', (n) => 'Walkthrough in ' + n + ' steps · Math, bone by bone · the “Transformer” trainer', (n) => n + ' qadamli tahlil · Matematika: mayda detallarigacha · «Transformer» mashqi'],
    askText: [(k, n, t) => 'Объясни шаг ' + k + ' из ' + n + ' («' + t + '») разбора трансформера: откуда каждое число и почему так.', (k, n, t) => 'Explain step ' + k + ' of ' + n + ' (“' + t + '”) of the walkthrough of a transformer: where every number comes from and why.', (k, n, t) => 'Transformer tahlilidagi ' + n + ' tadan ' + k + '-qadamni («' + t + '») tushuntir: har bir son qayerdan va nega shunday.'],
    solve: ['Решить эту задачу в тренажёре', 'Solve this problem in the trainer', 'Bu masalani trenajyorda yechish'],
    hd: [(a) => 'Голова ' + a + ': ', (a) => 'Head ' + a + ': ', (a) => a + ' bosh: '],
    tGiven: ['Условие и обозначения', 'Given and notation', 'Shart va belgilashlar'], tX: ['Вход: эмбеддинг плюс позиция', 'The input: embedding plus position', 'Kirish: embedding plyus pozitsiya'], tNx: ['Нормализация входа', 'Normalization of the input', 'Kirishni normallash'],
    tQkv: ['запросы, ключи, значения', 'queries, keys, values', 'so‘rovlar, kalitlar, qiymatlar'], tAtt: [(i) => 'на кого смотрит позиция ' + i, (i) => 'whom position ' + i + ' looks at', (i) => i + '-pozitsiya kimga qaraydi'],
    tM: ['Смешиваем головы: матрица Wᴼ', 'Mixing the heads: the matrix Wᴼ', 'Boshlarni aralashtiramiz: Wᴼ matritsa'], tR: ['Остаточная связь: вход плюс внимание', 'The residual connection: input plus attention', 'Qoldiq bog‘lanish: kirish plyus diqqat'], tRn: ['Нормализация после внимания', 'Normalization after attention', 'Diqqatdan keyingi normallash'], tRnP: ['Нормализация перед FFN', 'Normalization before the FFN', 'FFN oldidagi normallash'],
    tU: ['FFN: первый слой и активация', 'FFN: the first layer and the activation', 'FFN: birinchi qatlam va aktivatsiya'], tF: ['FFN: второй слой', 'FFN: the second layer', 'FFN: ikkinchi qatlam'], tRr: ['Вторая остаточная связь', 'The second residual connection', 'Ikkinchi qoldiq bog‘lanish'], tRrn: ['Нормализация выхода блока', 'Normalization of the block output', 'Blok chiqishini normallash'],
    tO: ['Ответ сети', 'The network’s answer', 'Tarmoq javobi'], tL: ['Считаем ошибку', 'Computing the loss', 'Xatoni hisoblaymiz'], tDo: ['Ошибка выхода δ°', 'The output error δ°', 'Chiqish xatosi δ°'], tGu: ['Градиенты выходного слоя', 'Gradients of the output layer', 'Chiqish qatlami gradiyentlari'],
    tBy: ['Назад к среднему по позициям', 'Back to the mean over positions', 'Pozitsiyalar o‘rtachasiga qaytish'], tBz: ['Назад через нормализацию выхода', 'Back through the output normalization', 'Chiqish normallashi orqali orqaga'], tBr: ['Назад к выходу блока и FFN', 'Back to the block output and the FFN', 'Blok chiqishi va FFN ga qaytish'], tBu: ['Назад через FFN', 'Back through the FFN', 'FFN orqali orqaga'], tGf: ['Градиенты весов FFN', 'Gradients of the FFN weights', 'FFN vaznlari gradiyentlari'],
    tBn: ['Назад через нормализацию', 'Back through the normalization', 'Normallash orqali orqaga'], tBm: ['Назад к выходу внимания', 'Back to the attention output', 'Diqqat chiqishiga qaytish'], tGo: ['Градиент матрицы Wᴼ', 'The gradient of the matrix Wᴼ', 'Wᴼ matritsa gradiyenti'], tBh: ['Назад к головам', 'Back to the heads', 'Boshlarga qaytish'],
    tBs: [(i) => 'назад через softmax позиции ' + i, (i) => 'back through the softmax of position ' + i, (i) => i + '-pozitsiya softmaxi orqali orqaga'], tBq: ['назад к запросам, ключам, значениям', 'back to queries, keys, values', 'so‘rov, kalit, qiymatlarga qaytish'], tGp: ['градиенты матриц запросов, ключей и значений', 'gradients of the query, key and value matrices', 'so‘rov, kalit va qiymat matritsalari gradiyentlari'],
    tUu: ['Обновление: выходной слой', 'Update: the output layer', 'Yangilash: chiqish qatlami'], tUf: ['Обновление: FFN', 'Update: the FFN', 'Yangilash: FFN'], tUo: ['Обновление: матрица Wᴼ', 'Update: the matrix Wᴼ', 'Yangilash: Wᴼ matritsa'], tUp: ['обновление матриц внимания', 'update of the attention matrices', 'diqqat matritsalarini yangilash'], tCheck: ['Проверка: те же токены, новые параметры', 'Check: the same tokens, the new parameters', 'Tekshiruv: o‘sha tokenlar, yangi parametrlar'],

    pGiven: ['Строка матрицы $X$ — токен, столбец — номер числа. Матрицы параметров одни на все позиции: сколько бы токенов ни было, их число не меняется.', 'A row of the matrix $X$ is a token, a column is the number of the entry. The parameter matrices are the same for all positions: however many tokens there are, their number does not change.', '$X$ matritsaning satri — token, ustuni — son raqami. Parametr matritsalari barcha pozitsiyalarga bitta: tokenlar nechta bo‘lmasin, ularning soni o‘zgarmaydi.'],
    pCross: ['Запросы строятся из $X$, а ключи и значения — из памяти $C$: декодер смотрит на выход кодировщика.', 'The queries are made from $X$, the keys and values — from the memory $C$: the decoder looks at the output of the encoder.', 'So‘rovlar $X$ dan, kalit va qiymatlar esa $C$ xotiradan quriladi: dekoder kodlovchi chiqishiga qaraydi.'],
    pX: ['Внимание не знает порядка токенов, поэтому место записывают прямо в числа входа.', 'Attention does not know the order of the tokens, so the place is written right into the numbers of the input.', 'Diqqat tokenlar tartibini bilmaydi, shuning uchun o‘rin to‘g‘ridan-to‘g‘ri kirish sonlariga yoziladi.'],
    pNorm: ['Нормализация работает внутри одной строки: другие позиции не участвуют.', 'Normalization works inside one row: other positions do not take part.', 'Normallash bitta satr ichida ishlaydi: boshqa pozitsiyalar qatnashmaydi.'],
    pQkv: ['Одно и то же число входа играет три роли: чего ищет позиция (запрос), по чему её найти (ключ) и что она отдаёт (значение).', 'The same input plays three roles: what the position looks for (query), how to find it (key) and what it gives (value).', 'Bitta kirish uch rol o‘ynaydi: pozitsiya nimani izlaydi (so‘rov), uni qanday topish mumkin (kalit) va u nima beradi (qiymat).'],
    pLast: [(t) => 'Ответ читают с позиции ' + t + ', поэтому запрос нужен только ей; ключи и значения — всем, на кого она смотрит.', (t) => 'The answer is read from position ' + t + ', so only it needs a query; keys and values are needed for everyone it looks at.', (t) => 'Javob ' + t + '-pozitsiyadan o‘qiladi, shuning uchun so‘rov faqat unga kerak; kalit va qiymatlar — u qaraydigan hammaga.'],
    pAtt: ['Сначала сходство запроса с каждым ключом, затем доли внимания, затем среднее значений с этими долями.', 'First the similarity of the query with every key, then the shares of attention, then the mean of the values with these shares.', 'Avval so‘rovning har bir kalit bilan o‘xshashligi, keyin diqqat ulushlari, keyin qiymatlarning shu ulushlar bilan o‘rtachasi.'],
    pMask: [(i) => 'Маска закрывает позиции после ' + i + ': их нет ни в суммах, ни в softmax.', (i) => 'The mask closes the positions after ' + i + ': they are neither in the sums nor in the softmax.', (i) => 'Niqob ' + i + '-dan keyingi pozitsiyalarni yopadi: ular na yig‘indilarda, na softmaxda bor.'],
    pOne: ['Виден один ключ — вес равен $1$, выход головы равен его значению.', 'One key is visible — the weight is $1$, the head output equals its value.', 'Bitta kalit ko‘rinadi — vazn $1$ ga teng, bosh chiqishi uning qiymatiga teng.'],
    pM: ['Выходы голов ставим рядом и умножаем на $W^{O}$: так находки голов соединяются и возвращаются к ширине блока.', 'We put the outputs of the heads side by side and multiply by $W^{O}$: this joins the findings of the heads and returns to the width of the block.', 'Boshlar chiqishlarini yonma-yon qo‘yib, $W^{O}$ ga ko‘paytiramiz: boshlar topganlari birlashadi va blok kengligiga qaytadi.'],
    pR: ['Подслой не заменяет вход, а добавляет к нему поправку. Поэтому и градиент потом пройдёт по прямой дороге без потерь.', 'The sublayer does not replace the input but adds a correction to it. That is why the gradient will later pass along the direct road without loss.', 'Qatlamcha kirishni almashtirmaydi, unga tuzatish qo‘shadi. Shuning uchun gradiyent ham keyin to‘g‘ri yo‘ldan yo‘qotishsiz o‘tadi.'],
    pU: ['FFN обрабатывает каждую позицию отдельно и одинаково: всё общение позиций уже закончилось во внимании.', 'The FFN processes every position separately and in the same way: all the communication between positions is over in attention.', 'FFN har bir pozitsiyani alohida va bir xil qayta ishlaydi: pozitsiyalar muloqoti diqqatda tugagan.'],
    pF: ['Второй слой собирает включённые нейроны обратно в вектор ширины блока.', 'The second layer gathers the active neurons back into a vector of the width of the block.', 'Ikkinchi qatlam yoqiq neyronlarni yana blok kengligidagi vektorga yig‘adi.'],
    pO: ['Выходной слой — обычный линейный, при необходимости с сигмоидой или softmax.', 'The output layer is an ordinary linear one, with a sigmoid or softmax if needed.', 'Chiqish qatlami — oddiy chiziqli, kerak bo‘lsa sigmoida yoki softmax bilan.'],
    pMean: ['Сначала усредняем строки блока по позициям, затем считаем ответ.', 'First we average the rows of the block over the positions, then compute the answer.', 'Avval blok satrlarini pozitsiyalar bo‘yicha o‘rtachalaymiz, keyin javobni hisoblaymiz.'],
    pL: ['Прямой проход закончен: сравниваем ответ с правильным.', 'The forward pass is done: we compare the answer with the correct one.', 'To‘g‘ri o‘tish tugadi: javobni to‘g‘risi bilan solishtiramiz.'], pLall: ['Ответ есть у каждой позиции, их потери складываются.', 'Every position has an answer, their losses add up.', 'Har bir pozitsiyaning javobi bor, yo‘qotishlari qo‘shiladi.'],
    pDo: [R`$\delta^{\circ} = \partial L/\partial o$ — с этого числа начинается обратный путь.`, R`$\delta^{\circ} = \partial L/\partial o$ — the way back starts from this number.`, R`$\delta^{\circ} = \partial L/\partial o$ — orqaga yo‘l shu sondan boshlanadi.`],
    pW: ['Градиент веса — ошибка его выхода на его вход. Вес работал в каждой позиции, поэтому вклады позиций складываются.', 'The gradient of a weight is the error of its output times its input. The weight worked in every position, so the contributions of the positions add up.', 'Vazn gradiyenti — chiqishi xatosi ko‘paytirilgan kirishi. Vazn har bir pozitsiyada ishlagan, shuning uchun pozitsiyalar hissalari qo‘shiladi.'],
    pBy: [(T) => 'Каждая позиция вошла в среднее с долей $1/' + T + '$ — столько же ошибки к ней и возвращается.', (T) => 'Every position entered the mean with the share $1/' + T + '$ — this is how much of the error returns to it.', (T) => 'Har bir pozitsiya o‘rtachaga $1/' + T + '$ ulush bilan kirgan — xatoning shuncha qismi unga qaytadi.'],
    pBn: [R`Число влияет на строку прямо и через масштаб $\sigma$ (у LayerNorm ещё через $\mu$). Поэтому сначала считаем градиенты по $\sigma$ и $\mu$, а потом складываем пути.`, R`A number affects the row directly and through the scale $\sigma$ (in LayerNorm also through $\mu$). So we first find the gradients with respect to $\sigma$ and $\mu$, then add up the paths.`, R`Son satrga to‘g‘ridan-to‘g‘ri va $\sigma$ masshtab orqali (LayerNormda $\mu$ orqali ham) ta’sir qiladi. Shuning uchun avval $\sigma$ va $\mu$ bo‘yicha gradiyentlarni topamiz, keyin yo‘llarni qo‘shamiz.`],
    pBr: ['Сумма раздаёт градиент обоим слагаемым без изменений.', 'A sum hands the gradient to both terms unchanged.', 'Yig‘indi gradiyentni ikkala qo‘shiluvchiga o‘zgarishsiz uzatadi.'],
    pBu: [R`Ошибка идёт через $W^{2}$, затем умножается на $\varphi'(z)$. Выключенный нейрон ошибку не пропускает.`, R`The error goes through $W^{2}$, then is multiplied by $\varphi'(z)$. A neuron that is off does not pass the error.`, R`Xato $W^{2}$ orqali o‘tadi, keyin $\varphi'(z)$ ga ko‘paytiriladi. O‘chiq neyron xatoni o‘tkazmaydi.`],
    pBm: ['Если сюда ведут две дороги — остаточная и через FFN, — их вклады складываются.', 'If two roads lead here — the residual one and the one through the FFN — their contributions add up.', 'Bu yerga ikki yo‘l — qoldiq yo‘l va FFN orqali yo‘l — olib kelsa, hissalari qo‘shiladi.'],
    pBh: ['Каждое число головы разошлось по всем столбцам $W^{O}$, поэтому собираем ошибку по всем столбцам.', 'Every number of a head went into all columns of $W^{O}$, so we gather the error over all columns.', 'Boshning har bir soni $W^{O}$ ning barcha ustunlariga tarqalgan, shuning uchun xatoni barcha ustunlar bo‘yicha yig‘amiz.'],
    pBs: [R`Сначала ошибка по весам внимания, затем её среднее $\overline g$ с весами $\alpha$. Оценка получает $\alpha\,(g - \overline g)$: важно не само $g$, а насколько оно отличается от среднего.`, R`First the error with respect to the attention weights, then its mean $\overline g$ with the weights $\alpha$. A score gets $\alpha\,(g - \overline g)$: what matters is not $g$ itself but how much it differs from the mean.`, R`Avval diqqat vaznlari bo‘yicha xato, keyin uning $\alpha$ vaznli $\overline g$ o‘rtachasi. Baho $\alpha\,(g - \overline g)$ oladi: muhimi $g$ ning o‘zi emas, uning o‘rtachadan farqi.`],
    pBq: ['Запрос и ключ стоят в произведении: ошибка одного — ошибка оценок на другой. Значение получает ошибку выхода головы с весом внимания.', 'The query and the key are multiplied: the error of one is the error of the scores times the other. The value gets the error of the head output with the attention weight.', 'So‘rov va kalit ko‘paytmada turadi: birining xatosi — baholar xatosi ko‘paytirilgan ikkinchisi. Qiymat bosh chiqishi xatosini diqqat vazni bilan oladi.'],
    pUp: [R`Каждый параметр сдвигаем против градиента: $\theta + (-\eta\,\partial L/\partial\theta)$.`, R`Every parameter moves against its gradient: $\theta + (-\eta\,\partial L/\partial\theta)$.`, R`Har bir parametrni gradiyentga qarshi siljitamiz: $\theta + (-\eta\,\partial L/\partial\theta)$.`],
    pCheck: [(down, pred, far) => 'Прогоняем те же токены ещё раз. Потери ' + (down ? 'уменьшились' : 'не уменьшились — шаг η слишком велик для этой точки') + R`. Прогноз по градиенту: $\Delta L \approx ` + pred + '$.' + (far ? ' Он считает, что наклон по дороге не меняется; здесь шаг большой, поэтому прогноз грубый.' : ''),
      (down, pred, far) => 'We run the same tokens once more. The loss ' + (down ? 'went down' : 'did not go down — the step η is too big at this point') + R`. The gradient forecast: $\Delta L \approx ` + pred + '$.' + (far ? ' It assumes that the slope stays the same along the way; the step here is large, so the forecast is rough.' : ''),
      (down, pred, far) => 'O‘sha tokenlarni yana bir marta o‘tkazamiz. Yo‘qotish ' + (down ? 'kamaydi' : 'kamaymadi — bu nuqtada η qadam juda katta') + R`. Gradiyent bo‘yicha bashorat: $\Delta L \approx ` + pred + '$.' + (far ? ' U yo‘l davomida qiyalik o‘zgarmaydi deb hisoblaydi; bu yerda qadam katta, shuning uchun bashorat qo‘pol.' : '')],
    rnotes: [(l) => 'Если считать по уже округлённым числам этого разбора, последние знаки разойдутся: ' + l + '. Слева — счёт по округлённым, справа — точное значение, его мы и пишем; в тетради верны оба.', (l) => 'If you compute from the already rounded numbers of this walkthrough, the last digits differ: ' + l + '. On the left is the result from rounded numbers, on the right the exact value, which we write; both are correct in a notebook.', (l) => 'Bu tahlilning yaxlitlangan sonlari bilan hisoblansa, oxirgi raqamlar farq qiladi: ' + l + '. Chapda — yaxlitlangan sonlar bo‘yicha hisob, o‘ngda — aniq qiymat, biz shuni yozamiz; daftarda ikkalasi ham to‘g‘ri.'],
  });
  const Q0 = tr3({
    shared: ['Почему матрицы одни на все позиции?', 'Why are the matrices the same for all positions?', 'Nega matritsalar barcha pozitsiyalarga bitta?'],
    sharedA: ['Блок не знает заранее, сколько будет токенов. Одно и то же правило применяют к каждому, поэтому число параметров от длины текста не зависит.', 'The block does not know in advance how many tokens there will be. The same rule is applied to every token, so the number of parameters does not depend on the length of the text.', 'Blok tokenlar nechta bo‘lishini oldindan bilmaydi. Har biriga bitta qoida qo‘llanadi, shuning uchun parametrlar soni matn uzunligiga bog‘liq emas.'],
    three: ['Почему три матрицы, а не одна?', 'Why three matrices and not one?', 'Nega bitta emas, uchta matritsa?'],
    threeA: ['С одной матрицей сходство было бы симметричным: $i$ смотрел бы на $j$ так же, как $j$ на $i$. А искать и отвечать — разные роли: местоимение ищет существительное, но не наоборот.', 'With a single matrix the similarity would be symmetric: $i$ would look at $j$ exactly as $j$ at $i$. But looking and answering are different roles: a pronoun looks for a noun, not the other way round.', 'Bitta matritsa bilan o‘xshashlik simmetrik bo‘lardi: $i$ ning $j$ ga qarashi $j$ ning $i$ ga qarashidek bo‘lardi. Izlash va javob berish esa — turli rollar: olmosh otni izlaydi, aksincha emas.'],
    scale: [R`Зачем делить на $\sqrt{d_k}$?`, R`Why divide by $\sqrt{d_k}$?`, R`Nega $\sqrt{d_k}$ ga bo‘linadi?`],
    scaleA: [R`Скалярное произведение векторов длины $d_k$ растёт как $\sqrt{d_k}$. Без деления softmax при больших $d_k$ отдал бы почти всё одной позиции, а градиент почти исчез бы.`, R`The dot product of vectors of length $d_k$ grows like $\sqrt{d_k}$. Without the division the softmax at large $d_k$ would give almost everything to one position, and the gradient would almost vanish.`, R`$d_k$ uzunlikdagi vektorlar skalyar ko‘paytmasi $\sqrt{d_k}$ kabi o‘sadi. Bo‘linmasa, $d_k$ katta bo‘lganda softmax deyarli hammasini bitta pozitsiyaga berar, gradiyent esa deyarli yo‘qolardi.`],
    mask: [R`Почему $-\infty$, а не умножение на ноль после softmax?`, R`Why $-\infty$ and not multiplication by zero after the softmax?`, R`Nega softmaxdan keyin nolga ko‘paytirish emas, $-\infty$?`],
    maskA: [R`Если обнулить веса после softmax, оставшиеся в сумме дадут меньше $1$. С $-\infty$ закрытые позиции не участвуют в знаменателе, и сумма видимых весов остаётся равной $1$.`, R`If the weights are zeroed after the softmax, the remaining ones add up to less than $1$. With $-\infty$ the closed positions do not enter the denominator, and the visible weights still add up to $1$.`, R`Vaznlar softmaxdan keyin nollansa, qolganlari yig‘indisi $1$ dan kichik bo‘ladi. $-\infty$ bilan yopiq pozitsiyalar maxrajga kirmaydi va ko‘rinadigan vaznlar yig‘indisi $1$ bo‘lib qoladi.`],
    res: ['Зачем прибавлять вход?', 'Why add the input?', 'Nega kirish qo‘shiladi?'],
    resA: ['Чтобы токен не забыл, кто он такой, и чтобы у градиента была дорога с производной $1$ через любое число блоков.', 'So that the token does not forget who it is, and the gradient has a road with derivative $1$ through any number of blocks.', 'Token o‘zi kimligini unutmasligi va gradiyentda istalgan sondagi bloklar orqali hosilasi $1$ bo‘lgan yo‘l bo‘lishi uchun.'],
    norm: ['Почему нормируют строку, а не столбец?', 'Why is a row normalized and not a column?', 'Nega ustun emas, satr normallanadi?'],
    normA: ['Строка — один токен. Нормируя её отдельно, блок работает одинаково при любой длине текста и любом размере пакета.', 'A row is one token. Normalizing it separately, the block works the same way for any text length and any batch size.', 'Satr — bitta token. Uni alohida normallash bilan blok istalgan matn uzunligi va paket o‘lchamida bir xil ishlaydi.'],
    zero: ['Почему градиенты оценок строки в сумме дают ноль?', 'Why do the gradients of the scores of a row add up to zero?', 'Nega satr baholari gradiyentlari yig‘indisi nol?'],
    zeroA: ['Если прибавить ко всем оценкам строки одно и то же число, softmax не изменится, а значит, и потери. Производная вдоль такого сдвига — сумма градиентов — равна нулю.', 'If the same number is added to all scores of the row, the softmax does not change, and neither does the loss. The derivative along such a shift — the sum of the gradients — is zero.', 'Satrning barcha baholariga bitta son qo‘shilsa, softmax, demak yo‘qotish ham o‘zgarmaydi. Bunday siljish bo‘yicha hosila — gradiyentlar yig‘indisi — nolga teng.'],
    old: ['Почему всё считаем со старыми матрицами?', 'Why is everything computed with the old matrices?', 'Nega hammasi eski matritsalar bilan hisoblanadi?'],
    oldA: ['Все производные берутся в одной точке — при параметрах прямого прохода. Новые матрицы появятся только на обновлении.', 'All derivatives are taken at one point — at the parameters of the forward pass. The new matrices appear only at the update.', 'Barcha hosilalar bitta nuqtada — to‘g‘ri o‘tish parametrlarida olinadi. Yangi matritsalar faqat yangilashda paydo bo‘ladi.'],
    keys: ['Почему ключи и значения получают градиент из чужих строк?', 'Why do keys and values get a gradient from other rows?', 'Nega kalit va qiymatlar boshqa satrlardan gradiyent oladi?'],
    keysA: ['На ключ позиции $j$ смотрели все, кому она видна. Каждый такой взгляд повлиял на потери, поэтому вклады смотрящих складываются.', 'Everyone who can see position $j$ looked at its key. Each such look affected the loss, so the contributions of those who looked add up.', '$j$ pozitsiya kalitiga uni ko‘ra oladigan hamma qaragan. Har bir nigoh yo‘qotishga ta’sir qilgan, shuning uchun qaraganlar hissalari qo‘shiladi.'],
  });
  const TX = Object.fromEntries(Object.keys(T0).map((L) => [L, Object.assign({}, T0[L], { q: Object.fromEntries(Object.keys(Q0[L]).filter((k) => !/A$/.test(k)).map((k) => [k, [Q0[L][k], Q0[L][k + 'A']]])) })]));

  function walkOf(p, lang, n, K) {
    const s = p.transformer;
    const lg = L3(lang);
    const X = TX[lg];
    const Q = Object.assign({}, WP.TX[lg].q, X.q);
    const it = A.runOf(p, n + 1);
    const M = it[n];
    const M2 = it[n + 1];
    const { N, dm: d, BY, g, bar } = M;
    const W = A.writer(M, lang, K);
    const W2 = A.writer(M2, lang, K);
    const { nt, pn } = W;
    const J = (k) => Array.from({ length: k }, (_, i) => i + 1);
    const gv = (x) => K.ntex(x, lang, 8);
    const dg = (x) => (x && Math.abs(x) < 0.01 ? Math.max(4, Math.min(10, 3 - Math.floor(Math.log10(Math.abs(x))))) : 4);
    const rv = (x) => (!Number.isFinite(x) || Math.abs(x) >= 1e6 ? x : Number(x.toFixed(dg(x))));
    const rg = Object.fromEntries(Object.entries(g).map(([k, v]) => [k, rv(v)]));
    const steps = [];
    let rounds = [];
    const qa = (...ks) => ks.map((k) => ({ q: Q[k][0], a: [Q[k][1]] }));
    /** Счёт по записанным (округлённым) числам дал другую запись — в заметку. */
    const chk = (tex, exact, shown) => {
      if (Number.isFinite(shown) && nt(exact) !== nt(shown)) rounds.push('$' + tex + '$: $' + nt(shown) + '$ → $' + nt(exact) + '$');
    };
    const add = (o) => {
      steps.push(Object.assign({ text: [], qa: [], hl: null, gphase: 'fw', round: rounds.length ? [X.rnotes(rounds.join('; '))] : [] }, o));
      rounds = [];
    };
    const st = (k) => k + '_' + n;
    const hd = (h, t) => (d.nH > 1 ? X.hd(HN[h]) + t : t.charAt(0).toUpperCase() + t.slice(1));
    const of = (role, h, t) => M.nodes.filter((x) => x.role === role && (h == null || x.h === h) && (t == null || x.t === t));
    /** Величина в две строки: формула буквами и числами. */
    const line = (x) => {
      chk(x.tex, g[x.id], x.f(rg));
      const v = nt(g[x.id]);
      const a = W.num(x.id);
      return [x.tex + ' = ' + x.ftex, '= ' + a + (a === v ? '' : ' = ' + v)];
    };
    const lines = (l) => l.flatMap(line);
    const has = (role) => M.nodes.some((x) => x.role === role);
    const norm = (id, title, key, mu, sd, y, stage) => {
      if (!has(y)) return;
      const ts = [...new Set(of(y).map((x) => x.t))];
      add({ id, phase: 'fw', title, tex: ts.flatMap((t) => lines([].concat(BY[mu + '.' + t] || [], BY[sd + '.' + t], of(y, null, t)))), text: [X.pNorm], qa: id === 'nx' || !has('xn') ? (steps.some((q) => q.qa.some((z) => z.q === Q.norm[0])) ? [] : qa('norm')) : [], keys: [key], hl: { stage } });
    };

    // ---- условие
    const m = (b) => W.mat(W.vals(b.ids), n ? 4 : 8);
    const B = (r) => A.block(M, r, null);
    const inp = s.pos ? ['e', 'p'] : ['x'];
    const matsTex = Object.keys(M.net).filter((k) => M.net[k]).map((k) => N.W(k, n) + ' = ' + W.mat(W.vals(A.parBlock(M, k)), n ? 4 : 8));
    add({
      id: 'given', phase: 'given', title: X.tGiven,
      tex: [
        inp.map((r) => B(r).tex(0) + ' = ' + m(B(r))).join(',\\qquad ') + (d.cross ? ',\\qquad ' + B('c').tex(0) + ' = ' + m(B('c')) : ''),
        ...matsTex,
        d.outs.map((t) => J(d.nO).map((i) => BY['y.' + t + '.' + i].tex + ' = ' + gv(g['y.' + t + '.' + i])).join(',\\ ')).join(',\\ ') + ',\\qquad \\eta = ' + gv(s.eta),
      ],
      text: [X.pGiven].concat(d.cross ? [X.pCross] : []), qa: qa('shared', 'digits'), keys: [], hl: { stage: 'x' },
    });
    // ---- вперёд
    if (s.pos) add({ id: 'px', phase: 'fw', title: X.tX, tex: lines(of('x')), text: [X.pX], keys: ['px_0'], hl: { stage: 'x' } });
    if (has('xn')) norm('nx', X.tNx, 'nx_0', 'mux', 'sdx', 'xn', 'x');
    const lastOnly = d.rows.length === 1 && d.T > 1;
    d.heads.forEach((A1, h) => {
      const k = h + 1;
      add({ id: 'qkv' + A1, phase: 'fw', title: hd(h, X.tQkv), tex: lines(of('q', h).concat(of('k', h), of('v', h))), text: [X.pQkv].concat(lastOnly ? [X.pLast(d.T)] : []), qa: h ? [] : qa('three'), keys: [st('p' + k)], hl: { stage: 'qkv', h } });
      d.rows.forEach((i, r) => {
        const S = d.sees(i).map((j) => BY['s' + A1 + '.' + i + '.' + j]);
        const Al = d.sees(i).map((j) => BY['a' + A1 + '.' + i + '.' + j]);
        const tex = lines(S);
        const E = S.map((x) => Math.exp(g[x.id]));
        const sum = E.reduce((a, b) => a + b, 0);
        if (S.length > 1) {
          tex.push('\\sum_j e^{s_{' + i + ',j}} = ' + E.map((v) => nt(v)).join(' + ') + ' = ' + nt(sum));
          chk('\\sum_j e^{s_{' + i + ',j}}', sum, S.reduce((a, x) => a + rv(Math.exp(rg[x.id])), 0));
          Al.forEach((x, q) => {
            tex.push(x.tex + ' = \\frac{' + nt(E[q]) + '}{' + nt(sum) + '} = ' + nt(g[x.id]));
            chk(x.tex, g[x.id], rv(E[q]) / rv(sum));
          });
        } else tex.push(Al[0].tex + ' = 1');
        tex.push(...lines(of('h', h, i)));
        const hid = s.mask === 'causal' && !d.cross && i < d.T;
        add({ id: 'att' + A1 + i, phase: 'fw', title: hd(h, X.tAtt(i)), tex, text: [S.length > 1 ? X.pAtt : X.pOne].concat(hid ? [X.pMask(i)] : []), qa: h ? [] : [].concat(r === 0 && d.dk > 1 ? qa('scale') : [], r === 0 && hid ? qa('mask') : []), keys: [st('s' + k), st('a' + k), st('h' + k)], hl: { stage: 'a', h, t: i } });
      });
    });
    const fwd = (id, title, role, key, stage, text, q) => has(role) && add({ id, phase: 'fw', title, tex: lines(of(role)), text: [text], qa: q || [], keys: [st(key)], hl: { stage } });
    if (s.O) fwd('mix', X.tM, 'm', 'mo', 'm', X.pM);
    fwd('res', X.tR, 'r', 'ra', 'r', X.pR, qa('res'));
    norm('rn', s.place === 'pre' ? X.tRnP : X.tRn, st('na'), 'mua', 'sda', 'rn', 'rn');
    if (s.ffn) {
      add({ id: 'ffn1', phase: 'fw', title: X.tU, tex: lines(of('z').concat(of('u'))), text: [X.pU], qa: s.ffn.act === 'relu' ? qa('relu') : [], keys: [st('fa')], hl: { stage: 'u' } });
      fwd('ffn2', X.tF, 'f', 'fb', 'f', X.pF);
      fwd('res2', X.tRr, 'rr', 'rb', 'rr', X.pR);
      norm('rrn', X.tRrn, st('nb'), 'mub', 'sdb', 'rrn', 'rrn');
    }
    add({ id: 'out', phase: 'fw', title: X.tO, tex: lines([].concat(of('mp'), M.lin ? [] : of('o'), of('yh'))), text: [X.pO].concat(d.mean ? [X.pMean] : []), keys: [st('fo')], hl: { stage: 'o' } });
    add({ id: 'loss', phase: 'fw', title: X.tL, tex: lines([].concat(of('Lt'), BY.L)), text: [X.pL].concat(d.all ? [X.pLall] : []), qa: s.loss === 'mse' ? qa('half') : [], keys: [st('loss')], hl: { stage: 'L' } });

    // ---- назад
    const own = (x) => x.al === x.id && M.uses[x.id].length;
    const gline = (x) => {
      const ar = W.arrows(x.id).filter((q) => q.src);
      chk(W.dN(x.id), bar[x.id], ar.reduce((a, q) => a + rv(bar[q.c]) * rv(q.d), 0));
      const v = nt(bar[x.id]);
      const a = W.grad(x.id);
      return a === v ? [W.dN(x.id) + ' = ' + W.gradF(x.id) + ' = ' + v] : [W.dN(x.id) + ' = ' + W.gradF(x.id), '= ' + a + ' = ' + v];
    };
    const glines = (l) => l.filter(own).flatMap(gline);
    const back = (id, title, key, l, stage, text, o) => {
      const tex = glines(l);
      if (tex.length) add(Object.assign({ id, phase: 'bw', title, tex, text: [text], keys: [st(key)], hl: { stage }, gphase: 'bw' }, o));
    };
    const pars = (...keys) => keys.flatMap((k) => (M.net[k] ? [].concat(...A.parBlock(M, k)).map((id) => BY[id]) : []));
    add({
      id: 'dout', phase: 'bw', title: X.tDo, keys: [st('do')], hl: { stage: 'o' }, gphase: 'bw', text: [X.pDo], qa: qa('old'),
      tex: d.outs.flatMap((t) => J(d.nO).map((i) => {
        const [a, y] = ['yh.' + t + '.' + i, 'y.' + t + '.' + i];
        const v = bar[M.oid(t, i)];
        chk(N.dO(t, i, n)[1], v, rg[a] - g[y]);
        return N.dO(t, i, n)[1] + ' = ' + BY[a].tex + ' - ' + BY[y].tex + ' = ' + nt(g[a]) + ' - ' + pn(g[y]) + ' = ' + nt(v);
      })),
    });
    back('gu', X.tGu, 'gu', pars('U', 'bU'), 'par', X.pW, { hl: { stage: 'par', h: -1 } });
    if (d.mean) back('by', X.tBy, 'by', of('mp'), 'o', X.pBy(d.T));
    const nrm = (id, title, key, y, sd, mu, stage) => has(y) && back(id, title, key, [...new Set(of(y).map((x) => x.t))].flatMap((t) => [].concat(of(y, null, t), BY[sd + '.' + t], BY[mu + '.' + t] || [])), stage, X.pBn);
    if (s.ffn) {
      nrm('bz', X.tBz, 'bz', 'rrn', 'sdb', 'mub', 'rrn');
      back('br', X.tBr, 'br', of('rr').concat(of('f')), 'rr', X.pBr);
      back('bu', X.tBu, 'bu', of('u').concat(of('z')), 'u', X.pBu);
      back('gf', X.tGf, 'gf', pars('W2', 'b2', 'W1', 'b1'), 'par', X.pW, { hl: { stage: 'par', h: -1 } });
    }
    nrm('bn', X.tBn, 'bn', 'rn', 'sda', 'mua', 'rn');
    back('bm', X.tBm, 'bm', of('r').concat(s.O ? of('m') : of('h')), 'r', X.pBm);
    if (s.O) {
      back('go', X.tGo, 'go', pars('O'), 'par', X.pW, { hl: { stage: 'par', h: -1 } });
      back('bh', X.tBh, 'bh', of('h'), 'h', X.pBh);
    }
    d.heads.forEach((A1, h) => {
      const k = h + 1;
      d.rows.forEach((i, r) => {
        const js = d.sees(i);
        const as = js.map((j) => 'a' + A1 + '.' + i + '.' + j);
        const ss = js.map((j) => 's' + A1 + '.' + i + '.' + j);
        const tex = glines(as.map((id) => BY[id]));
        if (js.length > 1) {
          const mv = as.reduce((a, id) => a + g[id] * bar[id], 0);
          const mT = R`\overline{g}` + N.sup(N.hn(h), n) + N.sub(String(i));
          tex.push(mT + ' = ' + as.map((id) => BY[id].tex + R`\,` + W.dN(id)).join(' + '), '= ' + as.map((id) => pn(g[id]) + '\\cdot ' + pn(bar[id])).join(' + ') + ' = ' + nt(mv));
          chk(mT, mv, as.reduce((a, id) => a + rg[id] * rv(bar[id]), 0));
          ss.forEach((id, c) => {
            tex.push(W.dN(id) + ' = ' + pn(g[as[c]]) + '\\cdot \\bigl(' + nt(bar[as[c]]) + ' - ' + pn(mv) + '\\bigr) = ' + nt(bar[id]));
            chk(W.dN(id), bar[id], rg[as[c]] * (rv(bar[as[c]]) - rv(mv)));
          });
        } else tex.push(W.dN(ss[0]) + ' = 0');
        add({ id: 'bs' + A1 + i, phase: 'bw', title: hd(h, X.tBs(i)), tex, text: [js.length > 1 ? X.pBs : X.pOne], qa: h || r ? [] : qa('zero'), keys: [st('bs' + k)], hl: { stage: 's', h, t: i }, gphase: 'bw' });
      });
      back('bq' + A1, hd(h, X.tBq), 'bq' + k, [].concat(of('q', h), of('k', h), of('v', h)), 'qkv', X.pBq, { hl: { stage: 'qkv', h }, qa: h ? [] : qa('keys') });
      back('gp' + A1, hd(h, X.tGp), 'gp' + k, pars('Q' + A1, 'K' + A1, 'V' + A1), 'par', X.pW, { hl: { stage: 'par', h } });
    });

    // ---- обновление
    const table = [];
    const upd = (id, title, keys, step, h) => {
      const tex = pars(...keys).map((x) => {
        const w = g[x.id];
        const w1 = M2.g[x.id];
        table.push({ tex: x.tex, was: w, g: bar[x.id], now: w1, key: st(step) });
        chk(M2.BY[x.id].tex, w1, (n ? rv(w) : w) + rv(-s.eta * rv(bar[x.id])));
        return M2.BY[x.id].tex + ' = ' + (n ? nt(w) : gv(w)) + ' + (-' + gv(s.eta) + '\\cdot ' + pn(bar[x.id]) + ') = ' + nt(w1);
      });
      add({ id, phase: 'up', title, tex, text: [X.pUp], qa: steps.some((q) => q.phase === 'up') ? [] : qa('minus'), keys: [st(step), st('g' + step.slice(1))], hl: { stage: 'par', h }, gphase: 'up' });
    };
    upd('uu', X.tUu, ['U', 'bU'], 'uu', -1);
    if (s.ffn) upd('uf', X.tUf, ['W1', 'b1', 'W2', 'b2'], 'uf', -1);
    if (s.O) upd('uo', X.tUo, ['O'], 'uo', -1);
    d.heads.forEach((A1, h) => upd('up' + A1, hd(h, X.tUp), ['Q' + A1, 'K' + A1, 'V' + A1], 'up' + (h + 1), h));
    // ---- проверка
    const dL = M2.g.L - g.L;
    const S2 = table.reduce((a, r) => a + r.g * r.g, 0);
    const pred = -s.eta * S2;
    const show = (role, h) => { const b = A.block(M2, role, h); return b.tex(n + 1) + ' = ' + W2.mat(W2.vals(b.ids)); };
    add({
      id: 'check', phase: 'check', title: X.tCheck,
      tex: [...d.heads.map((_, h) => show('a', h)), show('yh'),
        M2.BY.L.tex + ' = ' + nt(M2.g.L) + ',\\qquad \\Delta L = ' + nt(M2.g.L) + ' - ' + pn(g.L) + ' = ' + nt(dL),
        '-\\eta\\,\\|\\nabla L\\|^2 = -' + gv(s.eta) + '\\cdot ' + nt(S2) + ' = ' + nt(pred)],
      text: [X.pCheck(dL < 0, nt(pred), !(dL / pred > 0.67 && dL / pred < 1.5))], qa: qa('pred'),
      keys: d.heads.map((_, h) => 'a' + (h + 1) + '_' + (n + 1)).concat(['fo_' + (n + 1), 'loss_' + (n + 1)], [...new Set(table.map((r) => 'g' + r.key.slice(1)))]), hl: { stage: 'L' }, gphase: 're',
    });
    const cnt = steps.length;
    steps.forEach((x, i) => { x.n = i + 1; x.of = cnt; });
    return { t: n, count: cnt, steps, table, L0: g.L, L1: M2.g.L, arch: A.archShort(s), nt, gv };
  }

  WP.ADAPT.transformer = { walkOf, views: () => MC.transformerViews, TX, core: () => MC.transformerTrainer._pure };

  /** Раздел страницы: разбор задачи KEY целиком и кнопка «Решить в тренажёре» (ссылка #share=). */
  function mountPage() {
    const host = root.document && root.document.getElementById('tf-walk');
    if (!host || host.childNodes.length) return;
    const G = MC.transformerTrainer._pure;
    const lang = MC.lang || 'ru';
    const p = G.bankProblems(lang).find((q) => q.key === KEY);
    const w = WP.mount(p, { lang, G, solo: true, mode: 'guided', ask: MC.assistant && MC.assistant.ask ? (t) => MC.assistant.ask(t) : null });
    const b = MC.ui.button(TX[L3(lang)].solve, { small: true, icon: 'arrow' });
    b.addEventListener('click', () => { root.location.hash = 'share=' + G.encodeShare([p], 'train'); });
    host.append(w.el, MC.h('p', { class: 'nn-wk-solve' }, b));
  }
  MC.transformerWalk = { TX, walkOf, KEY, mountPage };
  if (root.document && MC.bus) MC.bus.on('pageready', mountPage);
})(typeof window !== 'undefined' ? window : globalThis);

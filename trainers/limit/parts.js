/* =====================================================================================
 * «Предел» по составляющим: какой приём у страницы (MC.limitPart) и список всех двенадцати (MC.limitParts).
 *
 * Общий тренажёр «Предел» (trainers/limit/) учит всем форматам сразу. У каждого формата есть и свой тренажёр:
 * trainers/limit/<slug>/ — навыки по одному, рисунок, задачи только этого формата, разбор, лаборатория. Скрипты общие;
 * страница называет себя атрибутом <html data-part="look">. Запись тренажёра — в course.js (parent: 'limit', part — формат).
 *   MC.limitPart  — {id, kind, slug, tabs} страницы или null (общий тренажёр); в тестах Node — globalThis.MC_LIMIT_PART;
 *   MC.limitParts — то же для всех; tabs — вкладки лаборатории, первая открыта сразу;
 *   kinds(all)    — форматы страницы: один или все.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const TABS = {
    look: ['calc', 'comp'], algebra: ['calc', 'comp'], sides: ['calc', 'eps'], infty: ['race', 'calc'], trig: ['comp', 'calc'], expo: ['calc', 'seq'],
    lhop: ['race', 'calc'], eps: ['eps', 'calc'], seq: ['seq', 'calc'], dq: ['calc', 'comp'], path: ['path'], squeeze: ['eps', 'calc'],
  };
  const list = (MC.course.trainers || []).filter((t) => t.parent === 'limit').map((t) => ({ id: t.id, kind: t.part, slug: t.folder.split('/').pop(), mark: t.mark, tabs: TABS[t.part] }));
  const now = root.document ? root.document.documentElement.getAttribute('data-part') : root.MC_LIMIT_PART;
  MC.limitParts = list;
  MC.limitPart = list.find((p) => p.kind === now) || null;
  MC.limitKinds = (all) => (MC.limitPart ? [MC.limitPart.kind] : all);
})(typeof window !== 'undefined' ? window : globalThis);

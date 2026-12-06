// Уроки 2.5 «Градиент» и 2.6 «Полный дифференциал»: градиенты функций рисунков сверяются с разностными
// производными, числа главной таблицы урока 2.6 и примеров — с вычислением. node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
require(path.join(ROOT, 'assets', 'js', 'core.js'));
require(path.join(ROOT, 'lessons', 'lesson_2_5', 'lesson.js'));
require(path.join(ROOT, 'lessons', 'lesson_2_6', 'lesson.js'));
const { gradLesson, diffLesson } = globalThis.MC;

const numGrad = (f, x, y, h = 1e-6) => [(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)];
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol * (1 + Math.abs(b)), msg + ': ' + a + ' ≠ ' + b);

test('2.5: градиенты функций рисунков совпадают с разностными производными', () => {
  for (const [k, fn] of Object.entries(gradLesson.FN)) {
    for (let i = 0; i <= 6; i++) {
      for (let j = 0; j <= 6; j++) {
        const x = fn.x[0] + ((fn.x[1] - fn.x[0]) * i) / 6;
        const y = fn.y[0] + ((fn.y[1] - fn.y[0]) * j) / 6;
        const g = fn.g(x, y);
        const n = numGrad(fn.f, x, y);
        close(g[0], n[0], 1e-5, k + ' ∂/∂x в (' + x + ', ' + y + ')');
        close(g[1], n[1], 1e-5, k + ' ∂/∂y в (' + x + ', ' + y + ')');
      }
    }
    assert.ok(fn.p[0] >= fn.x[0] && fn.p[0] <= fn.x[1] && fn.p[1] >= fn.y[0] && fn.p[1] <= fn.y[1], k + ': стартовая точка в области');
  }
});

test('2.5: числа урока — ∇L(1; 1) = (12; 4), два объекта — (14; 6), минимум (0,5; 0,5)', () => {
  const { loss1, loss2 } = gradLesson.FN;
  assert.deepEqual(loss1.g(1, 1), [12, 4]);
  assert.equal(loss1.f(1, 1), 4);
  assert.deepEqual(loss2.g(1, 1), [14, 6]);
  assert.deepEqual(loss2.g(0.5, 0.5), [0, 0]);
  close(Math.hypot(12, 4), 12.649, 1e-4, '|∇L|');
  // производная по направлению (0,6; 0,8)
  close(12 * 0.6 + 4 * 0.8, 10.4, 1e-12, 'D_u L');
});

test('2.6: главная таблица — ΔL, dL и ΔL − dL; ΔL − dL = (3dw + db)²', () => {
  const { LOSS, P0, BASE, ROWS, delta } = diffLesson;
  const table = [
    [-0.72, 0.51, -3.8775, -6.6, 2.7225],
    [-0.36, 0.255, -2.61938, -3.3, 0.68062],
    [-0.18, 0.1275, -1.47984, -1.65, 0.17016],
    [-0.072, 0.051, -0.63278, -0.66, 0.02722],
    [-0.024, 0.017, -0.21698, -0.22, 0.00302],
  ];
  table.forEach(([dw, db, DL, dL, gap], i) => {
    close(BASE[0] * ROWS[i], dw, 1e-12, 'dw строки ' + (i + 1));
    close(BASE[1] * ROWS[i], db, 1e-12, 'db строки ' + (i + 1));
    const e = delta(LOSS.one, P0, dw, db);
    close(e.DL, DL, 6e-6, 'ΔL строки ' + (i + 1));
    close(e.dL, dL, 1e-12, 'dL строки ' + (i + 1));
    close(e.gap, gap, 6e-6, 'ΔL − dL строки ' + (i + 1));
    close(e.gap, (3 * dw + db) ** 2, 1e-9, 'остаток строки ' + (i + 1));
  });
});

test('2.6: шаг спуска из (1; 1) — dL = −160η, ΔL = −160η + 1600η²', () => {
  const { LOSS, P0, delta } = diffLesson;
  for (const eta of [0.01, 0.05, 0.1, 0.11]) {
    const e = delta(LOSS.one, P0, -12 * eta, -4 * eta);
    close(e.dL, -160 * eta, 1e-12, 'dL при η = ' + eta);
    close(e.DL, -160 * eta + 1600 * eta * eta, 1e-9, 'ΔL при η = ' + eta);
  }
  const two = delta(LOSS.two, P0, 0, 0);
  assert.deepEqual([two.gw, two.gb], [14, 6]);
  // задачи урока
  const f = (x, y) => x * x * y + y ** 3;
  close(f(1.1, 1.95) - f(1, 2), -0.225625, 1e-9, 'задача 1: Δf');
  close(Math.sqrt(3.02 ** 2 + 3.97 ** 2), 4.98812, 1e-5, 'задача 2');
});

test('уроки 2.5 и 2.6 подключают общие рисунки урока 6.1 с номерами', () => {
  const html = fs.readFileSync(path.join(ROOT, 'lessons', 'lesson_2_5', 'index.html'), 'utf8');
  assert.ok(html.includes('data-widget="partial-slice" data-config=\'{"n":2}\''));
  assert.ok(html.includes('data-widget="directional" data-config=\'{"n":4}\''));
});

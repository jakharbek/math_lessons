/* =====================================================================================
 * MC.cam3d — камера трёхмерных схем сети (SVG): перспектива и вписывание в кадр. Общая для «Свёрточной сети»
 * (trainers/cnn/net3d.js) и «Рекуррентной сети» (trainers/rnn/net3d.js); работает и в Node (тесты).
 *
 * Камера — {tx, ty, tz, yaw, pitch, dist, fov?}: цель, рыскание, тангаж, расстояние, угол обзора (по умолчанию FOV;
 * меньше — слабее перспектива). Ось x — вправо, y — вверх, z — к зрителю.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const FOV = 0.82;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
  function eyeOf(c) {
    const cp = Math.cos(c.pitch);
    return [c.tx + c.dist * cp * Math.sin(c.yaw), c.ty + c.dist * Math.sin(c.pitch), c.tz + c.dist * cp * Math.cos(c.yaw)];
  }
  /** Базис камеры: f — взгляд, r — вправо по экрану, u — вверх. */
  function basis(c) {
    const e = eyeOf(c);
    const f = norm(minus([c.tx, c.ty, c.tz], e));
    const r = norm(cross(f, [0, 1, 0]));
    const u = cross(r, f);
    return { e, f, r, u };
  }
  /** Перспектива: точка → {x, y, z (глубина), s (пикселей на единицу)}. */
  function projector(c, W, Hh) {
    const { e, f, r, u } = basis(c);
    const foc = (Hh / 2) / Math.tan((c.fov || FOV) / 2);
    return (pt) => {
      const v = minus(pt, e);
      const z = dot(v, f);
      const zz = Math.max(z, 0.05);
      return { x: W / 2 + (foc * dot(v, r)) / zz, y: Hh / 2 - (foc * dot(v, u)) / zz, z, s: foc / zz };
    };
  }
  /** Расстояние, с которого прямоугольник w × h (в плоскости экрана) помещается в кадр W × H. */
  function fitDist(w, h, W, Hh, margin) {
    const m = margin || 1.12;
    const tv = Math.tan(FOV / 2);
    const th = tv * (W / Hh);
    return Math.max((h / 2) / tv, (w / 2) / th) * m;
  }
  const PADS = { l: 12, r: 54, t: 40, b: 40 };
  /** Камера с заданным углом, которая вписывает точки pts в кадр (середина кадра — середина их проекции). */
  function fitCam(pts, yaw, pitch, W, Hh, fov) {
    const c0 = [0, 1, 2].map((k) => (Math.min(...pts.map((q) => q[k])) + Math.max(...pts.map((q) => q[k]))) / 2);
    const cam = { tx: c0[0], ty: c0[1], tz: c0[2], yaw, pitch, dist: 1 };
    if (fov) cam.fov = fov;
    const aw = W - PADS.l - PADS.r;
    const ah = Hh - PADS.t - PADS.b;
    for (let it = 0; it < 4; it++) {
      // расстояние: двоичный поиск наименьшего, при котором всё в рамке
      let lo = 0.5;
      let hi = 4000;
      for (let k = 0; k < 40; k++) {
        cam.dist = Math.sqrt(lo * hi);
        const P = projector(cam, W, Hh);
        let ok = true;
        for (const q0 of pts) {
          const q = P(q0);
          if (q.z < 0.6 || q.x < PADS.l || q.x > W - PADS.r || q.y < PADS.t || q.y > Hh - PADS.b) {
            ok = false;
            break;
          }
        }
        if (ok) hi = cam.dist;
        else lo = cam.dist;
      }
      cam.dist = hi;
      // центрируем проекцию в доступной рамке
      const P = projector(cam, W, Hh);
      const qs = pts.map(P);
      const mx = (Math.min(...qs.map((q) => q.x)) + Math.max(...qs.map((q) => q.x))) / 2 - (PADS.l + aw / 2);
      const my = (Math.min(...qs.map((q) => q.y)) + Math.max(...qs.map((q) => q.y))) / 2 - (PADS.t + ah / 2);
      if (Math.abs(mx) < 1 && Math.abs(my) < 1) break;
      const { r, u } = basis(cam);
      const k = cam.dist / ((Hh / 2) / Math.tan((fov || FOV) / 2));
      cam.tx += (mx * r[0] - my * u[0]) * k;
      cam.ty += (mx * r[1] - my * u[1]) * k;
      cam.tz += (mx * r[2] - my * u[2]) * k;
    }
    return cam;
  }
  MC.cam3d = { FOV, eyeOf, basis, projector, fitDist, fitCam };
})(typeof window !== 'undefined' ? window : globalThis);

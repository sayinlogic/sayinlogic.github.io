/* OvO 3D Parkur — 3B obby seviye ureteci (45 parkur odasi, 5 tema) */
(function () {
  'use strict';
  var TOTAL = 45;
  var WORLDS = [
    { name: 'Gökyüzü Odaları', bg: 0x6fa8e8, wall: 0xdfe9fa, wallDark: 0xb9cbe8, ceil: 0x9fb8d8, plat: [0xff5d73, 0xffc233, 0x3ecf6e, 0x3d8bff, 0xff8a3d, 0x9b5dff], accent: 0x4ad6ff, lava: 0x3d8bff, lavaHi: 0xa8d6ff, lamp: 0xfff3d1, gate: 0xffc233 },
    { name: 'Zümrüt Mahzen', bg: 0x0d2419, wall: 0x35684e, wallDark: 0x234636, ceil: 0x1c3a2c, plat: [0x2ee6a6, 0x7ddf64, 0xffd23f, 0x4ad6ff, 0xff7a5c, 0xb388ff], accent: 0x6dffb0, lava: 0x39d353, lavaHi: 0xb6ff7a, lamp: 0xd8ffe6, gate: 0xffd23f },
    { name: 'Gün Batımı Kalesi', bg: 0x4a2036, wall: 0xd0926f, wallDark: 0xa56b52, ceil: 0x75433c, plat: [0xff6b6b, 0xffb347, 0xffd93d, 0xc77dff, 0x4ecdc4, 0xf15bb5], accent: 0xffd166, lava: 0xff7a1a, lavaHi: 0xffd06a, lamp: 0xffe2b8, gate: 0xffd93d },
    { name: 'Neon Fabrika', bg: 0x0a0a1c, wall: 0x343a63, wallDark: 0x23284a, ceil: 0x171b36, plat: [0x00e5ff, 0xff2bd6, 0xffe14a, 0x7c4dff, 0x00ffa3, 0xff6b3d], accent: 0x00e5ff, lava: 0xff2bd6, lavaHi: 0xff9df0, lamp: 0xcfe9ff, gate: 0x00e5ff },
    { name: 'Uzay İstasyonu', bg: 0x04050d, wall: 0x2b3857, wallDark: 0x1c2740, ceil: 0x121a2e, plat: [0x8fd3ff, 0xffffff, 0xb388ff, 0x4ad6ff, 0xffe066, 0xff7ab8], accent: 0x8fd3ff, lava: 0x00e5ff, lavaHi: 0xaef6ff, lamp: 0xd7ecff, gate: 0xb388ff }
  ];
  var NAMES = [
    'İlk Adım', 'Küçük Atlayış', 'Zıplayan Taşlar', 'Dönen Bubi', 'Yükselen Basamaklar', 'Zıplama Yastığı', 'Sallanan Köprü', 'Dar Kiriş', 'Gökyüzü Kapısı',
    'Yeşil Koridor', 'Mantar Basamakları', 'Kırılan Taşlar', 'Kayıp Anahtar', 'Dar Köprü', 'Zıplayan Kule', 'Mahzen Bekçisi', 'Yosun Labirenti', 'Zümrüt Kapı',
    'Kale Surları', 'Asma Köprü', 'Ateş Hendeği', 'Kule Merdiveni', 'Sallanan Kiriş', 'Okçular Kulesi', 'Kızıl Avlu', 'Taç Yolu', 'Gün Batımı Kapısı',
    'Fabrika Girişi', 'Konveyör', 'Neon Testere', 'Yük Asansörü', 'Elektrik Hattı', 'Robot Holü', 'Mor Işıklar', 'Çekirdek Odası', 'Neon Kapı',
    'İstasyon Kapısı', 'Yerçekimi Yok', 'Yıldız Köprüsü', 'Asteroid Halkası', 'Komet Yolu', 'Uydu Odası', 'Işınlanma', 'Sonsuz Boşluk', 'Dünyanın Sonu'
  ];
  var CEIL = 64, HZ = 28;

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function buildLevel(n) {
    var wi = Math.min(4, Math.floor((n - 1) / 9)), li = (n - 1) % 9, d = (n - 1) / 44;
    var world = WORLDS[wi], rnd = mulberry32(n * 7919 + 4241);
    var L = { n: n, world: wi, name: NAMES[n - 1], boxes: [], movers: [], vanish: [], pads: [], spinners: [], saws: [], lavas: [], keys: [], checkpoints: [], rooms: [], partitions: [], spawn: null, goal: null, bounds: null };
    function pick(a) { return a[(rnd() * a.length) | 0]; }
    function rint(a, b) { return Math.round(a + rnd() * (b - a)); }
    function pcol() { return pick(world.plat); }
    function B(arr, x, yTop, z, w, h, dpt, col, kind) {
      var b = { x: x, y: yTop - h / 2, z: z, w: w, h: h, d: dpt, col: col, kind: kind || 'solid' };
      arr.push(b); return b;
    }
    var gapBase = 6.2 + d * 5.4, sizeMin = Math.max(6, 11 - d * 4.2), sizeMax = Math.max(sizeMin + 2, 15.2 - d * 5.2);
    var cur = null, k, i, p;
    function place(sx, dy, sz, col, kind, gapMul, dzOver) {
      var gmax = gapBase * (gapMul === undefined ? 1 : gapMul), gmin = 3.2 + gapBase * 0.25;
      if (gmax < gmin) gmax = gmin;
      var g = gmin + rnd() * (gmax - gmin);
      if (dy > 2.5) g *= 0.76;
      var dz = dzOver !== undefined ? dzOver : rint(-6, 6);
      var nx = cur.x + cur.w / 2 + g + sx / 2;
      var ny = cur.y + dy; if (ny < 8) ny = 8; if (ny > 48) ny = 48;
      var lim = 15 - sz / 2; if (lim < 0) lim = 0;
      var nz = cur.z + dz; if (nz > lim) nz = lim; if (nz < -lim) nz = -lim;
      B(L.boxes, nx, ny, nz, sx, 2.2, sz, col, kind || 'solid');
      cur = { x: nx, y: ny, z: nz, w: sx, d: sz };
      return cur;
    }

    // baslangic platformu
    cur = { x: 24, y: 14, z: 0, w: 20, d: 20 };
    B(L.boxes, 24, 14, 0, 20, 2.4, 20, world.plat[3], 'start');

    var pool = ['jump', 'jump', 'jump', 'jumpUp', 'jumpDown', 'zig', 'beam'];
    if (n >= 2) pool.push('steps', 'steps');
    if (n >= 3) pool.push('spinner');
    if (n >= 4) pool.push('saw', 'lavaJump');
    if (n >= 5) pool.push('moverZ');
    if (n >= 6) pool.push('vanish');
    if (n >= 7) pool.push('moverY', 'moverX');
    if (n >= 8) pool.push('bounce');
    var segCount = n === 1 ? 8 : 11 + Math.round(d * 13);
    var prev = '', prev2 = '';
    for (var si = 0; si < segCount; si++) {
      var pat = pick(pool), guard = 0;
      while (pat === prev && guard++ < 8) pat = pick(pool);
      prev2 = prev; prev = pat;
      var sx, sz, dy, c = pcol(), ms, amp, mx, my, bx, lo, hi, vs, vx, vy, vz, ax, pa, lw, lx, pbw, pbx, pbz, gs, gx, gy, gz;
      switch (pat) {
        case 'jump':
          sx = rint(sizeMin, sizeMax); sz = rint(sizeMin + 1, sizeMax + 1);
          dy = rnd() < 0.3 ? -rint(2, 4) : (rnd() < 0.25 ? rint(1, 2) : 0);
          place(sx, dy, sz, c, 'solid', 1, rint(-7, 7)); break;
        case 'jumpUp':
          if (cur.y > 40) { sx = rint(sizeMin, sizeMax); place(sx, -rint(3, 5), sx, c, 'solid', 1.05, rint(-6, 6)); break; }
          sx = rint(sizeMin - 0.5, sizeMin + 3); sz = sx + rint(0, 2);
          place(sx, rint(3, 5.2), sz, c, 'solid', 0.85, rint(-6, 6)); break;
        case 'jumpDown':
          if (cur.y < 14) { sx = rint(sizeMin, sizeMax); place(sx, 0, sx, c, 'solid', 1, rint(-6, 6)); break; }
          sx = rint(sizeMin, sizeMax); place(sx, -rint(3, 6), sx, c, 'solid', 1.08, rint(-7, 7)); break;
        case 'zig':
          sx = rint(sizeMin, sizeMax - 1);
          place(sx, rnd() < 0.5 ? rint(0, 2) : 0, sx, c, 'solid', 0.9, (cur.z > 0 ? -1 : 1) * rint(11, 16)); break;
        case 'beam':
          place(rint(12, 17), rint(0, 1), rint(4, 5), pick(world.plat), 'solid', 1, rint(-4, 4));
          place(rint(sizeMin, sizeMin + 2.5), rint(-1, 1), rint(sizeMin, sizeMin + 2.5), pcol(), 'solid', 0.8, rint(-5, 5)); break;
        case 'steps':
          for (k = 0; k < 2; k++) place(rint(7, 9), 4.3, rint(7, 9), pcol(), 'solid', 0.42, rint(-4, 4));
          break;
        case 'moverZ':
          ms = rint(8, 10); amp = rint(8, 11);
          mx = cur.x + cur.w / 2 + rint(6, 8) + ms / 2;
          my = Math.max(8, Math.min(45, cur.y + rint(-1, 2)));
          var bz = Math.max(-14, Math.min(14, cur.z));
          L.movers.push({ x: mx, y: my - 1.1, z: bz, w: ms, h: 2.2, d: ms, col: world.accent, kind: 'move', axis: 'z', base: bz, amp: amp, speed: 0.55 + rnd() * 0.3 + d * 0.35, phase: rnd() * 6.28 });
          cur = { x: mx, y: my, z: bz, w: ms, d: ms };
          place(rint(sizeMin, sizeMin + 3), rint(-1, 2), rint(sizeMin, sizeMin + 3), pcol(), 'solid', 0.8, 0);
          break;
        case 'moverY':
          ms = rint(8, 9);
          mx = cur.x + cur.w / 2 + rint(4, 6) + ms / 2;
          lo = Math.max(7.5, cur.y - 1); hi = Math.min(46, lo + rint(8, 11));
          L.movers.push({ x: mx, y: lo - 1.1, z: cur.z, w: ms, h: 2.2, d: ms, col: world.accent, kind: 'move', axis: 'y', base: lo, amp: (hi - lo) / 2, speed: 0.85 + rnd() * 0.25 + d * 0.35, phase: rnd() * 6.28 });
          cur = { x: mx, y: hi, z: cur.z, w: ms, d: ms };
          place(rint(sizeMin, sizeMin + 2.5), rint(0, 1.5), rint(sizeMin, sizeMin + 2.5), pcol(), 'solid', 0.7, rint(-3, 3));
          break;
        case 'moverX':
          ms = rint(8, 9); amp = rint(4, 6);
          bx = cur.x + cur.w / 2 + 4 + amp + ms / 2;
          my = Math.max(8, Math.min(45, cur.y + rint(-1, 1)));
          L.movers.push({ x: bx, y: my - 1.1, z: cur.z, w: ms, h: 2.2, d: ms, col: world.accent, kind: 'move', axis: 'x', base: bx, amp: amp, speed: 0.9 + rnd() * 0.25 + d * 0.4, phase: rnd() * 6.28 });
          cur = { x: bx + amp, y: my, z: cur.z, w: ms, d: ms };
          place(rint(sizeMin, sizeMin + 3), rint(-1, 2), rint(sizeMin, sizeMin + 3), pcol(), 'solid', 0.8, 0);
          break;
        case 'vanish':
          for (k = 0; k < 3; k++) {
            vs = 6.6;
            vx = cur.x + cur.w / 2 + 4.2 + vs / 2;
            vz = Math.max(-12, Math.min(12, cur.z + (k === 1 ? rint(-3, 3) : 0)));
            vy = cur.y + (k === 1 ? rint(0, 1.5) : 0);
            L.vanish.push({ x: vx, y: vy - 0.7, z: vz, w: vs, h: 1.4, d: vs, col: 0xffe066, kind: 'vanish' });
            cur = { x: vx, y: vy, z: vz, w: vs, d: vs };
          }
          place(rint(sizeMin, sizeMin + 3), rint(-1, 1), rint(sizeMin, sizeMin + 3), pcol(), 'solid', 0.85, rint(-4, 4));
          break;
        case 'spinner':
          sx = rint(18, 22); sz = rint(17, 20);
          p = place(sx, rint(-1, 1), sz, c, 'spin', 0.95, rint(-4, 4));
          L.spinners.push({ x: p.x, y: p.y + 2.2, z: p.z, len: Math.min(sx, sz) * 0.5 - 0.5, speed: (1.35 + rnd() * 0.5 + d * 1.5) * (rnd() < 0.5 ? 1 : -1), phase: rnd() * 6.28 });
          break;
        case 'saw':
          sx = rint(15, 18); sz = rint(15, 18);
          p = place(sx, rint(-1, 1), sz, c, 'saw', 0.95, rint(-4, 4));
          ax = rnd() < 0.5 ? 'z' : 'x';
          L.saws.push({ x: p.x, y: p.y + 5.2, z: p.z, r: 4.5, axis: ax, base: ax === 'z' ? p.z : p.x, amp: (ax === 'z' ? sz : sx) / 2 - 2.4, speed: 1.2 + rnd() * 0.5 + d * 1.3, phase: rnd() * 6.28 });
          break;
        case 'lavaJump':
          pa = place(rint(8, 10), rint(-1, 1), rint(10, 12), c, 'solid', 0.95, rint(-3, 3));
          lw = rint(6.5, 8.5);
          lx = pa.x + pa.w / 2 + lw / 2 + 0.4;
          L.lavas.push({ x: lx, y: pa.y - 0.5, z: pa.z, w: lw, h: 1.5, d: pa.d + 3, col: world.lava, kind: 'lava' });
          pbw = 9; pbz = Math.max(-14 + 5.5, Math.min(14 - 5.5, pa.z + rint(-3, 3)));
          pbx = lx + lw / 2 + 0.5 + pbw / 2;
          B(L.boxes, pbx, pa.y, pbz, pbw, 2.2, 11, pcol(), 'solid');
          cur = { x: pbx, y: pa.y, z: pbz, w: pbw, d: 11 };
          break;
        case 'bounce':
          p = place(rint(11, 13), rint(-1, 0), rint(11, 13), c, 'bounce', 0.9, rint(-3, 3));
          L.pads.push({ x: p.x, y: p.y, z: p.z, r: 4.3, anim: 0 });
          place(rint(9, 11), rint(13, 15.5), rint(9, 11), pcol(), 'solid', 0.9, rint(-4, 4));
          break;
      }
    }

    // bitis platformu + portal
    gs = 18;
    gx = cur.x + cur.w / 2 + rint(7, 9) + gs / 2;
    gy = Math.max(9, Math.min(38, cur.y + rint(-1, 1)));
    gz = Math.max(-7, Math.min(7, cur.z));
    B(L.boxes, gx, gy, gz, gs, 2.6, gs, world.gate, 'goal');
    L.goal = { x: gx, y: gy, z: gz };
    cur = { x: gx, y: gy, z: gz, w: gs, d: gs };
    L.spawn = { x: 24, y: 14, z: 0 };

    // anahtarlar (parkur uzerindeki platformlarin uzerinde suzulur)
    var kc = n === 1 ? 0 : 1 + (li % 3), elig = [];
    for (i = 0; i < L.boxes.length; i++) {
      var bb = L.boxes[i];
      if ((bb.kind === 'solid' || bb.kind === 'bounce' || bb.kind === 'spin' || bb.kind === 'saw') && bb.w >= 7 && bb.d >= 6.5) elig.push(bb);
    }
    for (k = 0; k < kc && elig.length; k++) {
      var idx = Math.min(elig.length - 1, Math.floor((k + 1) * elig.length / (kc + 1)));
      var kb = elig[idx];
      L.keys.push({ x: kb.x, y: kb.y + kb.h / 2 + 4.4, z: kb.z, got: false, phase: k * 2.1 });
    }

    // odalar ve bolme duvarlari (kapi acikliklariyla)
    var xEnd = gx + gs / 2, xStart = -12, span = xEnd - xStart;
    var nRooms = Math.min(5, 2 + Math.round(d * 3));
    if (span / nRooms < 66) nRooms = Math.max(1, Math.floor(span / 66));
    var stat = L.boxes.slice().sort(function (a, b) { return a.x - b.x; });
    var lastB = xStart + 34, rooms = [{ x0: xStart, x1: xEnd + 5 }], parts = [], lastCpX = -100, ri;
    for (ri = 1; ri < nRooms; ri++) {
      var target = xStart + span * ri / nRooms, best = null, bestDist = 1e9, A = null, Bb = null;
      for (i = 0; i < stat.length - 1; i++) {
        var a = stat[i], b = stat[i + 1];
        var gL = a.x + a.w / 2, gR = b.x - b.w / 2;
        if (gR - gL < 3) continue;
        var mid = (gL + gR) / 2;
        if (mid < lastB + 30) continue;
        var dd = Math.abs(mid - target);
        if (dd < bestDist) { bestDist = dd; best = mid; A = a; Bb = b; }
      }
      if (best === null) continue;
      lastB = best;
      var zLo = Math.min(A.z - A.d / 2, Bb.z - Bb.d / 2) - 6, zHi = Math.max(A.z + A.d / 2, Bb.z + Bb.d / 2) + 6;
      if (zHi - zLo < 20) { var mz = (zLo + zHi) / 2; zLo = mz - 10; zHi = mz + 10; }
      zLo = Math.max(-25, zLo); zHi = Math.min(25, zHi);
      var yLo = Math.min(A.y, Bb.y) - 9, yHi = Math.max(A.y, Bb.y) + 16;
      if (yHi - yLo < 26) yHi = yLo + 26;
      yLo = Math.max(2.5, yLo); yHi = Math.min(CEIL - 5, yHi);
      parts.push({ x: best, zLo: zLo, zHi: zHi, yLo: yLo, yHi: yHi });
      rooms[rooms.length - 1].x1 = best - 1.4;
      rooms.push({ x0: best + 1.4, x1: xEnd + 5 });
    }
    for (ri = 0; ri < parts.length; ri++) {
      var px = parts[ri].x;
      for (i = 0; i < stat.length; i++) {
        var sb = stat[i];
        if (sb.x > px + 3 && sb.kind === 'solid' && sb.x > lastCpX + 10) { L.checkpoints.push({ x: sb.x, y: sb.y + sb.h / 2, z: sb.z }); lastCpX = sb.x; break; }
      }
    }
    L.rooms = rooms; L.partitions = parts;
    L.bounds = { minX: xStart, maxX: xEnd + 5, floorY: 0, ceilY: CEIL, halfZ: HZ };
    return L;
  }

  window.OVO_OBBIES = { total: TOTAL, worlds: WORLDS, names: NAMES, build: buildLevel };
})();

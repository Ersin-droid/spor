/* Hareket animasyonları: eklem açılarından canvas üzerine çizilen figür. */
(function () {
  const W = 200, H = 156;
  const C = { body: '#d5dbdf', far: '#75818a', prop: '#4b565e', pad: '#38434b', iron: '#97a4ad', ironDark: '#5d6a73', muscle: '#ff5a48', trail: '#ffc933' };
  const L = { torso: 44, ua: 26, fa: 24, th: 34, sh: 34, foot: 11, hand: 6 };
  const rad = d => d * Math.PI / 180;
  const go = (p, a, l) => [p[0] + Math.cos(rad(a)) * l, p[1] + Math.sin(rad(a)) * l];
  const ang = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI;
  const mix = (a, b, t) => a + (b - a) * t;

  function pose(f, t) {
    if (f.rev) t = 1 - t; // itişle başlayan hareketlerde önce iniş gösterilir
    const o = {};
    const a = f.a, b = { ...f.a, ...f.b };
    for (const k in b) {
      const x = a[k] === undefined ? b[k] : a[k], y = b[k];
      o[k] = Array.isArray(y) ? y.map((v, i) => mix(x[i], v, t)) : mix(x, y, t);
    }
    return o;
  }

  /* İki kemikli ters kinematik: omuz/kalça ile el/ayak arasındaki dirsek/dizi bulur. */
  function ik(s, e, l1, l2, dir) {
    const dx = e[0] - s[0], dy = e[1] - s[1];
    let d = Math.hypot(dx, dy) || 0.01;
    const c = Math.min(Math.max(d, Math.abs(l1 - l2) + 0.5), l1 + l2 - 0.2);
    const base = Math.atan2(dy, dx);
    const k = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + c * c - l2 * l2) / (2 * l1 * c))));
    const j = [s[0] + Math.cos(base + dir * k) * l1, s[1] + Math.sin(base + dir * k) * l1];
    const end = [s[0] + dx / d * c, s[1] + dy / d * c];
    return [j, end];
  }

  function line(g, pts, w, col) {
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
  }
  function dot(g, p, r, col) { g.fillStyle = col; g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill(); }
  function belly(g, p, q, side, w, len) { // iki eklem arasında kas karnı
    const a = rad(ang(p, q)), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const n = [Math.sin(a) * side, -Math.cos(a) * side];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    g.save(); g.translate(m[0] + n[0] * 2.2, m[1] + n[1] * 2.2); g.rotate(a);
    g.fillStyle = C.muscle; g.beginPath(); g.ellipse(0, 0, d * (len || 0.4), w, 0, 0, 7); g.fill(); g.restore();
  }
  function dbEnd(g, p) { dot(g, p, 8, C.ironDark); dot(g, p, 6.2, C.iron); dot(g, p, 2, C.ironDark); }
  function dbBar(g, p, a) {
    const s = go(p, a, 9), e = go(p, a + 180, 9);
    line(g, [s, e], 3, C.ironDark);
    [s, e].forEach(q => line(g, [go(q, a + 90, 4.5), go(q, a - 90, 4.5)], 6, C.iron));
  }
  function props(g, list) {
    for (const [k, x1, y1, x2, y2, w] of list || []) {
      if (k === 'post') line(g, [[x1, y1], [x2, y2]], 3.5, C.prop);
      else line(g, [[x1, y1], [x2, y2]], w || 8, C.pad);
    }
  }

  function solveSide(f, p) {
    const j = { hip: p.h, sh: go(p.h, p.t, L.torso) };
    j.head = go(j.sh, p.t, 17);
    const arm = (A, H, eb) => {
      if (H) { const r = ik(j.sh, H, L.ua, L.fa, eb || 1); return { el: r[0], wr: r[1] }; }
      const el = go(j.sh, A[0], L.ua); return { el, wr: go(el, A[1], L.fa) };
    };
    const leg = (B, F) => {
      if (F) { const r = ik(j.hip, F, L.th, L.sh, -1); return { kn: r[0], an: r[1] }; }
      const kn = go(j.hip, B[0], L.th); return { kn, an: go(kn, B[1], L.sh) };
    };
    j.arm = arm(p.A, p.H, p.eb); j.leg = leg(p.L, p.F);
    j.arm2 = p.H2 ? arm(null, p.H2, p.eb2) : null;
    j.leg2 = p.F2 ? leg(null, p.F2) : p.L2 ? leg(p.L2) : null;
    j.hn = p.hn === undefined ? ang(j.arm.el, j.arm.wr) : p.hn;
    j.grip = go(j.arm.wr, j.hn, f.big ? 10 : L.hand);
    j.ft = p.ft;
    return j;
  }

  function drawSide(g, f, j) {
    const off = p => [p[0] + 4, p[1] - 2];
    const foot = (a, k) => go(a, j.ft === undefined ? ang(k, a) - 90 : j.ft, L.foot);
    const legs = (l, col, w) => { line(g, [j.hip, l.kn, l.an], w, col); line(g, [l.an, foot(l.an, l.kn)], w - 3, col); };
    // uzak taraf
    if (j.leg2) legs(j.leg2, C.far, 9);
    else { g.save(); g.translate(4, -2); legs(j.leg, C.far, 9); g.restore(); }
    if (j.arm2) line(g, [j.sh, j.arm2.el, j.arm2.wr], 7, C.far);
    else if (!f.solo) line(g, [off(j.sh), off(j.arm.el), off(j.arm.wr), off(j.grip)], 7, C.far);
    // makinenin hareketli parçaları
    const A = j.arm;
    for (const d of f.dyn) {
      if (d[0] === 'cable') { line(g, [[d[1], d[2]], j.grip], 1.6, C.iron); dot(g, [d[1], d[2]], 5, C.ironDark); dot(g, [d[1], d[2]], 2, C.iron); }
      if (d[0] === 'lever') { line(g, [[d[1], d[2]], j.grip], 4, C.ironDark); dot(g, [d[1], d[2]], 5, C.ironDark); }
      if (d[0] === 'sled') {
        const n = -132, a = go(j.leg.an, n + 90, 5);
        line(g, [go(a, n, 24), go(a, n + 180, 14)], 6, C.iron);
        const q = go(a, -42, 16); line(g, [a, q], 5, C.ironDark); line(g, [go(q, n, 18), go(q, n + 180, 18)], 9, C.ironDark);
      }
      if (d[0] === 'roller') {
        const a = ang(j.leg.kn, j.leg.an);
        const c = go(go(j.leg.kn, a, 29), a - 90 * d[1], 9);
        line(g, [j.leg.kn, c], 3.5, C.ironDark); dot(g, c, 5.5, C.iron);
      }
      if (d[0] === 'pivot') { line(g, [A.el, j.grip], 13, C.pad); dot(g, A.el, 9, C.ironDark); }
    }
    // gövde
    line(g, [j.hip, j.sh], 15, C.body); dot(g, j.head, 9.5, C.body);
    const m = f.m;
    if (m.includes('chest')) belly(g, go(j.sh, ang(j.sh, j.hip), 3), go(j.sh, ang(j.sh, j.hip), 24), 1, 5.5, 0.5);
    if (m.includes('back')) belly(g, go(j.sh, ang(j.sh, j.hip), 4), go(j.sh, ang(j.sh, j.hip), 34), -1, 5.5, 0.5);
    legs(j.leg, C.body, 10);
    if (m.includes('quad')) belly(g, j.hip, j.leg.kn, 1, 4.6);
    if (m.includes('ham')) belly(g, j.hip, j.leg.kn, -1, 4.6);
    // yakın kol: gövdeden ayrılsın diye koyu kenarlık
    line(g, [j.sh, A.el, A.wr, j.grip], 11, '#1b2126');
    line(g, [j.sh, A.el, A.wr], 8, C.body); line(g, [A.wr, j.grip], 6.5, C.body);
    if (m.includes('bi')) belly(g, j.sh, A.el, 1, 4.2);
    if (m.includes('tri')) belly(g, j.sh, A.el, -1, 4.2);
    if (m.includes('fa')) belly(g, A.el, A.wr, 1, 3.8);
    if (m.includes('faf')) belly(g, A.el, A.wr, 1, 3.8);
    if (m.includes('fae')) belly(g, A.el, A.wr, 1, 3.8);
    if (m.includes('fab')) belly(g, A.el, A.wr, -1, 3.8);
    for (const d of f.dyn) {
      if (d[0] === 'db') dbEnd(g, j.grip);
      if (d[0] === 'dbn') dbBar(g, j.grip, j.hn - 90);
      if (d[0] === 'dbh') dbBar(g, j.grip, 0);
      if (d[0] === 'grip') { dot(g, j.grip, 4.5, C.ironDark); dot(g, j.grip, 2.6, C.iron); }
    }
  }

  function solveFront(f, p) {
    const hip = p.h, shY = f.lie ? hip[1] - 2 : hip[1] - 43, sw = 16;
    const j = { hip, shY, arms: [] };
    for (const s of [1, -1]) {
      const sh = [hip[0] + s * sw, shY];
      let el, wr;
      if (f.one && s < 0) { el = [sh[0] - 13, shY + 22]; wr = [hip[0] - 10, hip[1] - 4]; }
      else if (p.P) { el = [sh[0] + s * p.P[0], shY + p.P[1]]; wr = [sh[0] + s * p.P[2], shY + p.P[3]]; }
      else {
        const m = q => s > 0 ? q : 180 - q;
        el = go(sh, m(p.A[0]), L.ua); wr = go(el, m(p.A[1]), L.fa);
      }
      j.arms.push({ s, sh, el, wr, grip: go(wr, ang(el, wr), 5) });
    }
    j.grip = j.arms[0].grip;
    return j;
  }

  function drawFront(g, f, j) {
    const [x, y] = j.hip;
    for (const d of f.dyn) {
      if (d[0] === 'cable2') j.arms.forEach(a => { const q = [a.s > 0 ? 200 - d[1] : d[1], d[2]]; line(g, [q, a.grip], 1.6, C.iron); dot(g, q, 5, C.ironDark); });
      if (d[0] === 'cable') { line(g, [[d[1], d[2]], j.grip], 1.6, C.iron); dot(g, [d[1], d[2]], 5, C.ironDark); }
      if (d[0] === 'arm') j.arms.forEach(a => { line(g, [[x + a.s * d[1], d[2]], [a.wr[0], a.wr[1] - 16], [a.wr[0], a.wr[1] + 6]], 4, C.ironDark); });
      if (d[0] === 'rail') j.arms.forEach(a => line(g, [[x + a.s * d[1], a.wr[1]], a.wr], 5, C.iron));
      if (d[0] === 'pullbar') {
        const [a, b] = j.arms; const c = [d[1], a.grip[1] - 3];
        line(g, [[d[1], d[2]], c], 1.6, C.iron); dot(g, [d[1], d[2]], 5, C.ironDark);
        line(g, [[b.grip[0] - 9, a.grip[1] + 4], [b.grip[0], a.grip[1]], c, a.grip, [a.grip[0] + 9, a.grip[1] + 4]], 4, C.iron);
      }
    }
    if (f.lie) {
      g.fillStyle = C.body; g.beginPath(); g.ellipse(x, y - 1, 22, 10, 0, 0, 7); g.fill();
      if (f.m.includes('chest')) [-1, 1].forEach(s => { g.fillStyle = C.muscle; g.beginPath(); g.ellipse(x + s * 9, y - 7, 8, 4.5, s * 0.25, 0, 7); g.fill(); });
      dot(g, [x, y + 1], 9.5, C.far); dot(g, [x, y + 1], 8, C.body);
    } else {
      [1, -1].forEach(s => {
        const kn = f.seat ? [x + s * 17, y + 6] : [x + s * 10, y + 33], an = f.seat ? [x + s * 17, y + 36] : [x + s * 12, y + 66];
        line(g, [[x + s * 6, y], kn, an], 10, C.body); line(g, [an, [an[0] + s * 4, an[1] + 2]], 7, C.body);
      });
      g.fillStyle = C.body; g.strokeStyle = C.body; g.lineWidth = 7; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(x - 14, j.shY); g.lineTo(x + 14, j.shY); g.lineTo(x + 8, y); g.lineTo(x - 8, y); g.closePath(); g.fill(); g.stroke();
      line(g, [[x, j.shY], [x, j.shY - 8]], 7, C.body); dot(g, [x, j.shY - 17], 9.5, C.body);
      [-1, 1].forEach(s => {
        g.fillStyle = C.muscle; g.beginPath();
        if (f.m.includes('chest')) g.ellipse(x + s * 8, j.shY + 9, 7.6, 6, s * -0.2, 0, 7);
        if (f.m.includes('lats')) g.ellipse(x + s * 10, j.shY + 18, 4.8, 13, s * 0.22, 0, 7);
        g.fill();
      });
    }
    j.arms.forEach(a => {
      line(g, [a.sh, a.el, a.wr, a.grip], 11, '#1b2126');
      line(g, [a.sh, a.el, a.wr, a.grip], 8, C.body);
      if (f.m.includes('delt') && !(f.one && a.s < 0)) belly(g, a.sh, go(a.sh, ang(a.sh, a.el), 13), 0, 4.6, 0.55);
    });
    j.arms.forEach(a => {
      if (f.one && a.s < 0) return;
      for (const d of f.dyn) {
        if (d[0] === 'db') dbBar(g, a.grip, 0);
        if (d[0] === 'dbc') dbEnd(g, a.grip);
        if (d[0] === 'arm' || d[0] === 'cable2' || d[0] === 'cable') dot(g, a.grip, 3.6, C.iron);
      }
    });
  }

  function solve(f, t) { const p = pose(f, t); return f.v === 'f' ? solveFront(f, p) : solveSide(f, p); }

  function draw(cv, t, big) {
    const f = window.GYM.EX[cv.dataset.fig]; if (!f) return;
    const fig = f.fig, r = cv.getBoundingClientRect(); if (!r.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const w = Math.round(r.width * dpr), h = Math.round(r.width * H / W * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const g = cv.getContext('2d');
    g.setTransform(w / W, 0, 0, w / W, 0, 0); g.clearRect(0, 0, W, H);
    if (fig.zoom) { const [x, y, z] = fig.zoom; g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-x, -y); }
    props(g, fig.props);
    const j = solve(fig, t);
    if (fig.v === 'f') drawFront(g, fig, j); else drawSide(g, fig, j);
    if (big && fig.tr !== '-') { // hareket yolu
      const at = q => { const s = solve(fig, q); return fig.tr === 'f' ? s.leg.an : fig.tr === 'h' ? (f.id === 'pushup' ? s.sh : s.hip) : s.grip; };
      for (let i = 0; i <= 12; i++) dot(g, at(i / 12), i === 12 ? 2.6 : 1.2, C.trail);
    }
  }

  /* 1 sn kaldır, 0.4 bekle, 1.8 sn indir, 0.4 bekle */
  function phase(ms) {
    const T = 3600, x = ms % T, s = u => u * u * (3 - 2 * u);
    if (x < 1000) return s(x / 1000);
    if (x < 1400) return 1;
    if (x < 3200) return 1 - s((x - 1400) / 1800);
    return 0;
  }

  const seen = new Set();
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let last = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    if (now - last < 32) return;
    last = now;
    for (const cv of seen) {
      if (!cv.isConnected) { seen.delete(cv); io.unobserve(cv); continue; }
      const big = cv.hasAttribute('data-big');
      const paused = cv.dataset.paused === '1' || (calm.matches && !big);
      if (paused && cv.dataset.done === '1') continue;
      draw(cv, paused ? 1 : phase(now), big);
      cv.dataset.done = paused ? '1' : '';
    }
  }
  requestAnimationFrame(tick);

  for (const id in window.GYM.EX) window.GYM.EX[id].id = id;
  window.Fig = {
    scan(root) { root.querySelectorAll('canvas[data-fig]').forEach(c => { draw(c, 0, c.hasAttribute('data-big')); io.observe(c); }); },
    draw
  };
})();

/* Yorumcu testi. Uygulama açıkken tarayıcı konsolunda çalıştırılır: rastgele programlar üretir,
   önerileri tek tek uygular; öneriler bitmeli, program hep geçerli kalmalı. */
window.coachTest = function (count, seed) {
  const { EX, PROGRAM } = window.GYM, ids = Object.keys(EX);
  let s = seed || 1; const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, int = n => Math.floor(rnd() * n);
  const defaults = id => { const e = EX[id]; return e.lo ? { sets: 3, lo: e.lo, hi: e.hi } : e.g === 'bilek' ? { sets: 2, lo: 12, hi: 20 } : e.big ? { sets: 3, lo: 8, hi: 12 } : { sets: 3, lo: 10, hi: 15 }; };
  const envOf = (bl, perWeek) => {
    const blocked = id => bl.has(id);
    const resolve = l => { const used = new Set(l.filter(x => !blocked(x.id)).map(x => x.id)); return l.map(x => { if (!blocked(x.id)) return x.id; const n = ids.find(i => EX[i].g === EX[x.id].g && !blocked(i) && !used.has(i)); if (n) used.add(n); return n || null; }); };
    const minutes = l => { let t = 300; resolve(l).forEach((id, i) => { if (id) { const r = EX[id].big ? 120 : 90; t += 60 + l[i].sets * ((EX[id].uni ? 70 : 40) + (l[i].pair ? r / 2 : r)); } }); return Math.max(5, Math.round(t / 300) * 5); };
    return { perWeek, blocked, resolve, minutes, defaults };
  };
  const fixPairs = l => { l.forEach((x, i) => { if (x.pair && ![l[i - 1], l[i + 1]].some(y => y && y.k === x.pair && y.pair === x.k)) x.pair = null; }); return l; };
  const out = { runs: 0, steps: 0, maxSteps: 0, stuck: [], bad: [], left: {}, crash: [], pickFixes: 0 };
  const valid = (days, bl) => {
    const ks = days.flat().map(x => x.k);
    if (new Set(ks).size !== ks.length) return 'k tekrarı';
    for (const l of days) { if (l.length > 15) return '15 üstü'; if (new Set(l.map(x => x.id)).size !== l.length) return 'aynı hareket'; for (const x of l) if (!EX[x.id] || !(x.sets >= 1 && x.sets <= 8) || !(x.lo >= 1 && x.hi >= x.lo)) return 'sayı'; }
    return '';
  };
  for (let r = 0; r < count; r++) {
    let k = 1; const bl = new Set(ids.filter(() => rnd() < [0, 0, 0.2, 0.5][r % 4]));
    let days = Array.from({ length: 1 + int(4) }, () => { const l = [], n = int(13); const p = ids.map(i => [rnd(), i]).sort((a, b) => a[0] - b[0]).map(a => a[1]); for (let i = 0; i < n; i++) { const d = defaults(p[i]), x = { k: 'u' + k++, id: p[i], ...d, pair: null }; if (rnd() < 0.5) x.sets = 1 + int(8); if (rnd() < 0.2) { x.lo = 1 + int(30); x.hi = x.lo + int(8); } l.push(x); if (i && rnd() < 0.25 && !l[i - 1].pair) { x.pair = l[i - 1].k; l[i - 1].pair = x.k; } } return l; });
    if (!days.flat().length) continue;
    const env = envOf(bl, [3.5, 3, 7 / 3][r % 3]), start = JSON.stringify(days), trail = []; let n = 0, rev;
    try {
      for (; n < 150; n++) {
        rev = window.Coach.review(days, env); const f = rev.items.filter(x => x.fix); if (!f.length) break;
        const it = r % 2 ? f[int(f.length)] : f[0]; trail.push(it.t + ' > ' + it.fix.label);
        for (const l of it.fix.days.flat()) if (!days.flat().some(x => x.id === l.id) && bl.has(l.id)) out.bad.push('elenen hareket önerildi: ' + l.id);
        days = it.fix.days.map(fixPairs); const v = valid(days, bl); if (v) { out.bad.push(v + ' | ' + trail.at(-1)); break; }
      }
    } catch (e) { out.crash.push(String(e.stack).slice(0, 300)); continue; }
    out.runs++; out.steps += n; out.maxSteps = Math.max(out.maxSteps, n);
    if (n >= 150) out.stuck.push({ r, tail: trail.slice(-6) });
    else if (!bl.size) rev.items.forEach(x => { const t = x.t.replace(/^[A-D] günü /, ''); out.left[t] = (out.left[t] || 0) + 1; });
  }
  out.stuckCount = out.stuck.length; out.stuck = out.stuck.slice(0, 5); out.badCount = out.bad.length; out.bad = [...new Set(out.bad)].slice(0, 8); out.crash = out.crash.slice(0, 3);
  const A = ['A', 'B'].map(d => { const nm = {}; PROGRAM[d].forEach((x, i) => { nm[x.k] = 'u' + (i + 1 + (d === 'B' ? 20 : 0)); }); return PROGRAM[d].map(x => { const e = EX[x.pool[0]]; return { k: nm[x.k], id: x.pool[0], sets: x.sets, lo: e.lo || x.lo, hi: e.hi || x.hi, pair: nm[x.pair] || null }; }); });
  const rv = window.Coach.review(A, envOf(new Set(), 3.5)); out.ready = { verdict: rv.verdict, items: rv.items.map(x => x.t + ' | ' + x.why + ' | ' + (x.fix && x.fix.label)), good: rv.good, bars: rv.bars.map(b => b.g + ' ' + b.n.toFixed(1) + ' ' + b.state) };
  out.unknown = ids.filter(i => !window.Coach.known(i));
  return out;
};

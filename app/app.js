(function () {
  'use strict';
  const { EX, GROUPS, PROGRAM } = window.GYM;
  const KEY = 'fullbody.v1', DAY = 86400000, RAMP_DAYS = 21, BASE = Date.UTC(2026, 11, 25);
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = n => String(Math.round(n * 100) / 100).replace('.', ',');

  /* ---------- Hafıza ---------- */
  const fresh = () => ({
    v: 1, blocked: [], next: 'A', programStart: null, sessions: [], active: null, rest: null, hideInstall: false,
    settings: { restBig: 120, restSmall: 90, ramp: true, sound: true, rem: null }
  });
  const num = (x, lo, hi, d) => { const n = Number(x); return x !== null && x !== '' && Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
  const slotOf = k => [...PROGRAM.A, ...PROGRAM.B].find(s => s.k === k);

  /* Yedekten ya da eski kayıttan gelen veriyi güvenli hale getirir. */
  function clean(raw) {
    const s = fresh();
    if (!raw || typeof raw !== 'object') return s;
    const arr = x => Array.isArray(x) ? x : [];
    const day = d => d === 'B' ? 'B' : 'A';
    s.blocked = [...new Set(arr(raw.blocked).filter(id => EX[id]))];
    s.next = day(raw.next);
    s.programStart = num(raw.programStart, 0, 9e15, null);
    s.hideInstall = !!raw.hideInstall;
    s.sessions = arr(raw.sessions).filter(x => x && Number.isFinite(x.start)).map(x => ({
      day: day(x.day), start: x.start, end: num(x.end, x.start, 9e15, x.start),
      ex: arr(x.ex).filter(e => e && EX[e.id]).map(e => ({
        id: e.id, sets: arr(e.sets).filter(Boolean).map(t => ({ w: num(t.w, 0, 2000, null), r: num(t.r, 0, 999, 0) }))
      }))
    })).sort((a, b) => a.start - b.start);
    const g = raw.settings || {};
    s.settings.restBig = num(g.restBig, 30, 300, 120);
    s.settings.restSmall = num(g.restSmall, 30, 300, 90);
    s.settings.ramp = g.ramp !== false;
    s.settings.sound = g.sound !== false;
    if (g.rem && /^\d\d:(00|30)$/.test(g.rem.time) && ['g2', 'g3', 'pcc', 'scp'].includes(g.rem.freq) && /^\d{4}-\d\d-\d\d$/.test(g.rem.start)) s.settings.rem = { time: g.rem.time, freq: g.rem.freq, start: g.rem.start };
    const a = raw.active;
    if (a && Number.isFinite(a.start) && Array.isArray(a.slots)) {
      s.active = {
        day: day(a.day), start: a.start, extra: arr(a.extra).filter(e => e && EX[e.id]),
        slots: a.slots.filter(x => x && EX[x.ex] && slotOf(x.k)).map(x => ({
          k: x.k, ex: x.ex, skip: !!x.skip,
          sets: arr(x.sets).filter(Boolean).map(t => ({ w: num(t.w, 0, 2000, null), r: num(t.r, 0, 999, 0), d: !!t.d }))
        }))
      };
    }
    if (raw.rest && Number.isFinite(raw.rest.end)) s.rest = { end: raw.rest.end, total: num(raw.rest.total, 1, 999, 90) };
    return s;
  }
  let S;
  try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { S = fresh(); }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { toast('Kayıt yapılamadı. Telefonda yer açıp tekrar dene.'); }
  }

  /* ---------- Program mantığı ---------- */
  const blocked = id => S.blocked.includes(id);
  const rampOn = () => S.settings.ramp && (!S.programStart || Date.now() - S.programStart < RAMP_DAYS * DAY);
  const setCount = sl => Math.max(1, sl.sets - (sl.ramp && rampOn() ? 1 : 0));
  const range = (sl, id) => { const e = EX[id]; return e.lo ? [e.lo, e.hi] : [sl.lo, sl.hi]; };
  const unit = id => EX[id].sec ? 'sn' : 'tekrar';

  /* Her bölüm için elenmemiş ilk hareket; aynı gün içinde tekrar etmez. */
  function plan(day) {
    const used = new Set(), out = [];
    for (const sl of PROGRAM[day]) {
      const id = sl.pool.find(x => !blocked(x) && !used.has(x));
      if (id) used.add(id);
      out.push({ sl, id: id || null });
    }
    return out;
  }
  function nextCandidate(sl, cur) {
    const used = new Set(S.active ? S.active.slots.map(x => x.ex) : []);
    const i = sl.pool.indexOf(cur), order = [...sl.pool.slice(i + 1), ...sl.pool.slice(0, Math.max(i, 0))];
    return order.find(x => x !== cur && !blocked(x) && !used.has(x)) || null;
  }
  function lastFor(id) {
    for (let i = S.sessions.length - 1; i >= 0; i--) {
      const e = S.sessions[i].ex.find(x => x.id === id && x.sets.length);
      if (e) return e.sets;
    }
    return null;
  }
  function suggest(sl, id) {
    const e = EX[id], [lo, hi] = range(sl, id), last = lastFor(id);
    if (!last) return { w: null, r: lo, up: false, text: e.bw ? 'İlk sefer. Formun bozulmadan yapabildiğin kadar yap.' : 'İlk sefer. Son 2 tekrarın zorladığı ama formun bozulmadığı bir ağırlık seç.' };
    const ws = last.map(x => x.w).filter(x => x !== null), w = ws.length ? Math.max(...ws) : null;
    const full = last.length >= setCount(sl) && last.every(x => x.r >= hi && x.w === w);
    const low = last.every(x => x.r < lo);
    const min = Math.min(...last.map(x => x.r));
    if (full && w !== null) return { w: w + e.inc, r: lo, up: true, text: `Geçen sefer hepsini tamamladın. Bugün ${nf(w + e.inc)} kg dene.` };
    if (low && w !== null && w > e.inc) return { w: w - e.inc, r: lo, up: false, text: `Geçen sefer ağır kaldı. ${nf(w - e.inc)} kg ile temiz yap.` };
    return { w, r: Math.min(hi, min + 1), up: false, text: w === null ? `Hedef: ${Math.min(hi, min + 1)} ${unit(id)}.` : `Aynı ağırlıkta ${Math.min(hi, min + 1)} ${unit(id)} hedefle.` };
  }
  function makeSets(sl, id) {
    const g = suggest(sl, id);
    return Array.from({ length: setCount(sl) }, () => ({ w: g.w, r: g.r, d: false }));
  }
  const setText = (id, t) => (t.w === null || EX[id].bw ? '' : nf(t.w) + ' kg × ') + t.r + (EX[id].sec ? ' sn' : '');
  const doneN = x => x.sets.filter(t => t.d).length;
  const finished = x => x.skip || doneN(x) >= x.sets.length;
  const partner = x => { const p = slotOf(x.k).pair; return S.active.slots.find(y => y.k === p && !y.skip) || null; };

  function current() {
    const list = S.active.slots, x = list.find(y => !finished(y));
    if (!x) return null;
    const p = partner(x);
    return p && !finished(p) && doneN(p) < doneN(x) ? p : x;
  }

  /* ---------- Ses, dinlenme, ekran ---------- */
  let ac = null, lock = null;
  function unlockAudio() {
    if (!S.settings.sound) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch (e) { ac = null; }
  }
  function beep() {
    if (!S.settings.sound || !ac || ac.state !== 'running') return;
    [0, 0.22, 0.44].forEach((d, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + d;
      o.frequency.value = i === 2 ? 1175 : 880; g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.2);
    });
  }
  async function keepAwake() {
    if (!('wakeLock' in navigator)) return;
    try {
      if (S.active && document.visibilityState === 'visible') { if (!lock || lock.released) lock = await navigator.wakeLock.request('screen'); }
      else if (lock && !S.active) { await lock.release(); lock = null; }
    } catch (e) { /* düşük pil modunda reddedilebilir */ }
  }
  document.addEventListener('visibilitychange', () => { keepAwake(); tick(); });

  function startRest(id) {
    const s = EX[id].big ? S.settings.restBig : S.settings.restSmall;
    S.rest = { end: Date.now() + s * 1000, total: s };
  }
  const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  function tick() {
    const bar = $('#rest');
    if (S.rest) {
      const left = Math.ceil((S.rest.end - Date.now()) / 1000);
      if (left <= 0) {
        if (left > -4) beep();
        S.rest = null; save(); bar.hidden = true;
        toast('Dinlenme bitti, sıradaki sete geç.');
      } else {
        bar.hidden = false;
        $('#restTime').textContent = clock(left);
        $('#restFill').style.transform = `scaleX(${Math.min(1, left / S.rest.total)})`;
      }
    } else bar.hidden = true;
    document.body.classList.toggle('resting', !!S.rest);
    const el = $('#elapsed');
    if (el && S.active) el.textContent = Math.floor((Date.now() - S.active.start) / 60000) + ' dk';
  }
  setInterval(tick, 250);

  /* ---------- Bildirim şeridi ---------- */
  let toastT, undoFn = null;
  function toast(msg, undo) {
    undoFn = undo || null;
    $('#toastMsg').textContent = msg; $('#toastUndo').hidden = !undo; $('#toast').hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { $('#toast').hidden = true; undoFn = null; }, undo ? 7000 : 3500);
  }

  /* ---------- Görünümler ---------- */
  let tab = 'today', dayView = null, openK = null, sheetCtx = null;
  const thumb = id => `<canvas data-fig="${id}" aria-hidden="true"></canvas>`;
  const dayStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const daysAgo = t => Math.round((dayStart(Date.now()) - dayStart(t)) / DAY);
  const agoText = n => n === 0 ? 'bugün' : n === 1 ? 'dün' : n + ' gün önce';
  const isApp = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const fmtDate = t => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });

  function viewToday() {
    if (S.active) return viewActive();
    const day = dayView || S.next, list = plan(day), last = S.sessions[S.sessions.length - 1];
    let status = 'İlk antrenmanın hazır.';
    if (last) {
      const n = daysAgo(last.start);
      status = `Son antrenman ${agoText(n)}. ` + (n < 2 ? 'Kasların için bir gün daha dinlenmek iyi olur.' : 'Bugün antrenman günü.');
    }
    const sets = list.filter(x => x.id).reduce((a, x) => a + setCount(x.sl), 0);
    return `
      ${!isApp() && !S.hideInstall ? `<section class="note"><p><b>Tam ekran kullan.</b> Uygulamayı iPhone'unun ana ekranına ekle.</p><div class="row"><button class="btn small" data-act="install">Nasıl eklenir?</button><button class="btn small ghost" data-act="hideInstall">Gizle</button></div></section>` : ''}
      <header class="top"><h1>${day} günü</h1><p>${status}</p></header>
      <div class="seg" role="group" aria-label="Antrenman günü">
        ${['A', 'B'].map(d => `<button data-act="day" data-v="${d}" aria-pressed="${d === day}">${d} günü${d === S.next ? ' <small>sırada</small>' : ''}</button>`).join('')}
      </div>
      <button class="btn main" data-act="start" data-v="${day}">Antrenmanı başlat</button>
      <p class="meta">${list.filter(x => x.id).length} hareket, ${sets} set, yaklaşık 60 dakika${rampOn() ? '. İlk 3 hafta alışma dönemi: ikinci biseps ve bilek hareketleri 1 set az.' : ''}</p>
      <ul class="list">${list.map(({ sl, id }) => id ? `
        <li><button class="card" data-act="form" data-id="${id}" data-k="${sl.k}">
          ${thumb(id)}<span class="txt"><span class="tag ${sl.t === 'Biseps' || sl.t === 'Bilek' ? 'hot' : ''}">${sl.t}</span><b>${esc(EX[id].n)}</b><span>${setCount(sl)} set, ${range(sl, id).join('-')} ${unit(id)}</span></span>
        </button></li>` : `
        <li class="gone"><span class="tag">${sl.t}</span> Bu bölümde yapabileceğin hareket kalmadı. <button class="link" data-act="tab" data-v="moves">Hareketlerim</button></li>`).join('')}
      </ul>
      ${S.settings.rem ? '' : `<section class="note"><p><b>Antrenman gününü unutma.</b> Saatini seç, iPhone Takvim hatırlatsın.</p><button class="btn small" data-act="tab" data-v="settings">Hatırlatıcı kur</button></section>`}`;
  }

  function viewActive() {
    const a = S.active, cur = current();
    if (!openK || !a.slots.some(x => x.k === openK)) openK = cur ? cur.k : null;
    const total = a.slots.filter(x => !x.skip).reduce((n, x) => n + x.sets.length, 0), done = a.slots.filter(x => !x.skip).reduce((n, x) => n + doneN(x), 0);
    return `
      <header class="top live"><div><h1>${a.day} günü</h1><p><span id="elapsed"></span>, ${done}/${total} set</p></div>
        <button class="btn small ${cur ? 'ghost' : 'ok'}" data-act="finish">Bitir</button></header>
      <div class="prog"><i style="transform:scaleX(${total ? done / total : 0})"></i></div>
      ${done === 0 ? '<p class="note">Önce 5 dakika hafif tempo ısın. Her büyük hareketten önce yarı ağırlıkla 1 ısınma seti yap. Keskin ağrı olursa hareketi bırak.</p>' : ''}
      <ul class="list">${a.slots.map(x => activeCard(x, cur)).join('')}</ul>
      <button class="btn ${cur ? 'ghost' : 'main'}" data-act="finish">Antrenmanı bitir</button>
      <button class="link danger" data-act="cancel">Kaydetmeden iptal et</button>`;
  }

  function activeCard(x, cur) {
    const sl = slotOf(x.k), e = EX[x.ex], [lo, hi] = range(sl, x.ex), p = partner(x), isOpen = openK === x.k && !x.skip;
    const i = x.sets.findIndex(t => !t.d), last = lastFor(x.ex);
    const state = x.skip ? 'Bugün atlandı' : `${doneN(x)}/${x.sets.length} set, ${lo}-${hi} ${unit(x.ex)}`;
    const head = `<div class="card ${finished(x) ? 'done' : ''}">
        <button class="pic" data-act="form" data-id="${x.ex}" data-k="${x.k}" aria-label="${esc(e.n)} formunu göster">${thumb(x.ex)}<span>Form</span></button>
        <button class="txt" data-act="open" data-k="${x.k}" aria-expanded="${isOpen}"><span class="tag ${sl.t === 'Biseps' || sl.t === 'Bilek' ? 'hot' : ''}">${sl.t}</span><b>${esc(e.n)}</b><span>${state}</span></button>
        ${finished(x) && !x.skip ? '<span class="tick" aria-hidden="true">✓</span>' : ''}</div>`;
    if (x.skip) return `<li class="ex skip">${head}<button class="link" data-act="unskip" data-k="${x.k}">Geri al</button></li>`;
    if (!isOpen) return `<li class="ex">${head}</li>`;
    const t = x.sets[i];
    return `<li class="ex open">${head}
      ${p ? `<p class="pair">${esc(EX[p.ex].n)} ile dönüşümlü yap.${x.k === 'B6' || x.k === 'B7' ? ' Tek kablo varsa önce birini bitir.' : ''}</p>` : ''}
      <p class="hint">${last ? 'Geçen sefer: ' + last.map(s => setText(x.ex, s)).join(', ') + '. ' : ''}${esc(suggest(sl, x.ex).text)}${e.uni ? ' Tekrar sayısı tek taraf içindir.' : ''}${!e.bw && /Dumbbell/.test(e.eq) ? ' Tek dumbbell ağırlığını yaz.' : ''}</p>
      <div class="chips">${x.sets.map((s, n) => `<button class="chip ${s.d ? 'on' : n === i ? 'now' : ''}" data-act="chip" data-k="${x.k}" data-i="${n}" ${s.d ? `aria-label="${n + 1}. seti düzelt"` : 'disabled'}>${s.d ? esc(setText(x.ex, s)) : n + 1 + '. set'}</button>`).join('')}<button class="chip add" data-act="addset" data-k="${x.k}" aria-label="Set ekle">+</button></div>
      ${t ? `<div class="entry">
        ${e.bw ? '' : step(x.k, i, 'w', t.w, 'kg', e.inc)}
        ${step(x.k, i, 'r', t.r, unit(x.ex), e.sec ? 5 : 1)}
        <button class="btn main" data-act="done" data-k="${x.k}" data-i="${i}">${i + 1}. seti tamamla</button></div>` : '<p class="hint okay">Bu hareket tamam.</p>'}
    </li>`;
  }
  const step = (k, i, f, v, u, inc) => `<div class="step"><button data-act="step" data-k="${k}" data-i="${i}" data-f="${f}" data-v="${-inc}" aria-label="${u} azalt">−</button>
    <label><input inputmode="decimal" autocomplete="off" data-in="${f}" data-k="${k}" data-i="${i}" value="${v === null ? '' : nf(v)}" placeholder="0" aria-label="${u}"><span>${u}</span></label>
    <button data-act="step" data-k="${k}" data-i="${i}" data-f="${f}" data-v="${inc}" aria-label="${u} artır">+</button></div>`;

  function viewMoves() {
    const row = id => `<li class="move ${blocked(id) ? 'off' : ''}"><button class="card" data-act="form" data-id="${id}">${thumb(id)}<span class="txt"><b>${esc(EX[id].n)}</b><span>${EX[id].eq}</span></span></button>
      <button class="btn small ${blocked(id) ? '' : 'ghost'}" data-act="${blocked(id) ? 'unblock' : 'block'}" data-id="${id}">${blocked(id) ? 'Geri getir' : 'Bizde yok'}</button></li>`;
    return `<header class="top"><h1>Hareketlerim</h1><p>Salonunda yapamadıklarını ele. Programa bir daha gelmezler, yerlerine uygun olanı geçer.</p></header>
      ${S.blocked.length ? `<h2>Elenenler <small>${S.blocked.length}</small></h2><ul class="list">${S.blocked.map(row).join('')}</ul>` : ''}
      ${Object.keys(GROUPS).map(g => { const ids = Object.keys(EX).filter(i => EX[i].g === g && !blocked(i)); return ids.length ? `<h2>${GROUPS[g]}</h2><ul class="list">${ids.map(row).join('')}</ul>` : ''; }).join('')}`;
  }

  function viewHistory() {
    const since = Date.now() - 7 * DAY, week = S.sessions.filter(s => s.start >= since);
    const cnt = g => week.reduce((n, s) => n + s.ex.reduce((m, e) => m + (EX[e.id].g === g ? e.sets.length : 0), 0), 0);
    if (!S.sessions.length) return `<header class="top"><h1>Geçmiş</h1><p>Henüz antrenman yok. İlkini bitirdiğinde ağırlıkların ve gelişimin burada görünür.</p></header>`;
    const ids = [...new Set(S.sessions.flatMap(s => s.ex.map(e => e.id)))];
    const prog = ids.map(id => {
      const h = S.sessions.map(s => s.ex.filter(e => e.id === id).flatMap(e => e.sets)).filter(x => x.length).map(x => Math.max(...x.map(t => EX[id].bw || EX[id].sec ? t.r : t.w || 0)));
      const u = EX[id].bw ? 'tekrar' : EX[id].sec ? 'sn' : 'kg', d = h[h.length - 1] - h[0];
      return `<li class="line"><b>${esc(EX[id].n)}</b><span>${h.length > 1 ? `${nf(h[0])} → ` : ''}${nf(h[h.length - 1])} ${u}${d > 0 ? ` <em>+${nf(d)}</em>` : ''}</span></li>`;
    }).join('');
    return `<header class="top"><h1>Geçmiş</h1><p>Toplam ${S.sessions.length} antrenman.</p></header>
      <h2>Son 7 gün</h2><dl class="stats"><div><dt>Antrenman</dt><dd>${week.length}</dd></div><div><dt>Biseps seti</dt><dd>${cnt('biseps')}</dd></div><div><dt>Bilek seti</dt><dd>${cnt('bilek')}</dd></div></dl>
      <h2>Gelişim <small>en ağır set, ilk → son</small></h2><ul class="lines">${prog}</ul>
      <h2>Antrenmanlar</h2>${S.sessions.map((s, i) => ({ s, i })).reverse().slice(0, 60).map(({ s, i }) => `
        <details><summary><b>${fmtDate(s.start)}</b><span>${s.day} günü, ${Math.max(1, Math.round((s.end - s.start) / 60000))} dk, ${s.ex.reduce((n, e) => n + e.sets.length, 0)} set</span></summary>
        <ul class="lines">${s.ex.map(e => `<li class="line"><b>${esc(EX[e.id].n)}</b><span>${e.sets.map(t => setText(e.id, t)).join(', ')}</span></li>`).join('')}</ul>
        <button class="link danger" data-act="delSession" data-i="${i}">Bu kaydı sil</button></details>`).join('')}`;
  }

  const FREQ = { g2: '2 günde bir', g3: '3 günde bir', pcc: 'Pazartesi, Çarşamba, Cuma', scp: 'Salı, Perşembe, Cumartesi' };
  const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  let draft = null;
  function icsName(r) {
    const t = r.time.replace(':', '');
    if (r.freq === 'pcc' || r.freq === 'scp') return `${r.freq}-${t}.ics`;
    const n = r.freq === 'g2' ? 2 : 3, [y, m, d] = r.start.split('-').map(Number);
    const diff = Math.round((Date.UTC(y, m - 1, d) - BASE) / DAY);
    return `${r.freq}-${((diff % n) + n) % n}-${t}.ics`;
  }
  function viewSettings() {
    draft = draft || { ...(S.settings.rem || { time: '18:00', freq: 'g2', start: today() }) };
    if (draft.start < today()) draft.start = nextFrom(draft);
    const times = []; for (let m = 360; m <= 1410; m += 30) times.push(String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'));
    const sel = (k, opts) => `<select data-set="${k}">${opts}</select>`;
    const rest = v => [45, 60, 75, 90, 105, 120, 150, 180].map(s => `<option value="${s}" ${s === v ? 'selected' : ''}>${s} saniye</option>`).join('');
    return `<header class="top"><h1>Ayarlar</h1></header>
      <section class="box"><h2>Hatırlatıcı</h2>
        <label class="field"><span>Saat</span><select data-rem="time">${times.map(t => `<option ${t === draft.time ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="field"><span>Ne sıklıkta</span><select data-rem="freq">${Object.keys(FREQ).map(f => `<option value="${f}" ${f === draft.freq ? 'selected' : ''}>${FREQ[f]}</option>`).join('')}</select></label>
        ${draft.freq[0] === 'g' ? `<label class="field"><span>İlk gün</span><input type="date" data-rem="start" min="${today()}" value="${draft.start}"></label>` : ''}
        <a class="btn main" data-act="ics" href="../takvim/${icsName(draft)}" target="_blank" rel="noopener">Takvime ekle</a>
        <p class="hint">Açılan ekranda "Ekle" ya da "Tümünü Ekle"ye dokun. Bildirimi iPhone'un Takvim uygulaması gönderir.</p>
        ${S.settings.rem ? `<p class="hint okay">Son seçimin: ${FREQ[S.settings.rem.freq]}, ${S.settings.rem.time}.</p>` : ''}
        <details><summary>Saati değiştirmek istersem?</summary><p>Yeni saati seçip tekrar ekle. Eskisini Takvim'den sil: "Spor zamanı" etkinliğine dokun, "Etkinliği Sil", sonra "Gelecekteki Tüm Etkinlikleri Sil".</p></details>
        <details><summary>Takvim açılmadıysa</summary><p>Takvim uygulamasında + ile yeni etkinlik oluştur. Adını "Spor zamanı" yap, saatini seç. Yinele bölümünde Özel, Günlük, 2 günde bir seç. Uyarı bölümünde "Etkinlik saatinde" seç.</p></details>
      </section>
      <section class="box"><h2>Dinlenme</h2>
        <label class="field"><span>Büyük hareketler</span>${sel('restBig', rest(S.settings.restBig))}</label>
        <label class="field"><span>Küçük hareketler</span>${sel('restSmall', rest(S.settings.restSmall))}</label>
        <label class="field check"><span>Süre bitince ses çal</span><input type="checkbox" data-set="sound" ${S.settings.sound ? 'checked' : ''}></label>
        <p class="hint">Ses, uygulama ekranda açıkken çalar. Telefonun sessizdeyse duyulmayabilir.</p></section>
      <section class="box"><h2>Program</h2>
        <label class="field check"><span>İlk 3 hafta alışma dönemi</span><input type="checkbox" data-set="ramp" ${S.settings.ramp ? 'checked' : ''}></label>
        <p class="hint">Bileklerin ve dirseklerin alışsın diye ikinci biseps ve bilek hareketleri 1 set az başlar.</p></section>
      <section class="box"><h2>Yedek</h2><p class="hint">Kayıtların sadece bu telefonda durur. Uygulamayı silmeden önce yedek al.</p>
        <div class="row"><button class="btn small" data-act="export">Yedek al</button><button class="btn small ghost" data-act="import">Yedek yükle</button></div>
        <input type="file" id="file" accept=".json,application/json" hidden>
        <button class="link danger" data-act="reset">Her şeyi sıfırla</button></section>
      ${isApp() ? '' : '<section class="box"><h2>Tam ekran</h2><button class="btn small" data-act="install">Ana ekrana nasıl eklenir?</button></section>'}`;
  }
  function nextFrom(r) { // geçmişte kalan başlangıcı ritmi bozmadan bugüne taşır
    const n = r.freq === 'g3' ? 3 : 2, p = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
    let t = p(r.start); const now = p(today()); t += Math.ceil((now - t) / DAY / n) * n * DAY;
    return new Date(t).toISOString().slice(0, 10);
  }

  const VIEWS = { today: viewToday, moves: viewMoves, history: viewHistory, settings: viewSettings };
  function render(top) {
    $('#view').innerHTML = VIEWS[tab]();
    document.querySelectorAll('nav button').forEach(b => b.dataset.v === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    window.Fig.scan($('#view')); tick();
    if (top) window.scrollTo(0, 0);
  }

  /* ---------- Paneller ---------- */
  const dlg = $('#sheet');
  function sheet(html) {
    $('#sheetBody').innerHTML = html; if (!dlg.open) dlg.showModal();
    $('#sheetBody').scrollTop = 0; window.Fig.scan(dlg);
  }
  const closeSheet = () => dlg.open && dlg.close();
  dlg.addEventListener('click', e => { if (e.target === dlg) closeSheet(); });

  function formSheet(id, k) {
    const e = EX[id], a = S.active, inA = a && a.slots.find(x => x.k === k && x.ex === id);
    sheetCtx = { id, k };
    const ul = (t, l, c) => `<h3>${t}</h3><ul class="${c}">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    sheet(`<div class="fig"><canvas data-fig="${id}" data-big role="img" aria-label="${esc(e.n)} animasyonu"></canvas><button class="btn small ghost" data-act="pause">Durdur</button></div>
      <h2>${esc(e.n)}</h2>
      <p class="tags"><span class="tag">${GROUPS[e.g]}</span><span class="tag">${e.eq}</span>${e.grip ? `<span class="tag hot">${e.grip}</span>` : ''}</p>
      <p class="feel"><b>Burada hissetmelisin:</b> ${esc(e.feel)}</p>
      <h3>Nasıl yapılır</h3><ol>${e.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
      ${ul('Püf noktaları', e.tips, 'good')}${ul('Sık yapılan hatalar', e.errs, 'bad')}
      <a class="btn ghost" href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.en + ' proper form')}" target="_blank" rel="noopener">YouTube'da videosuna bak</a>
      <div class="acts">
        ${inA ? `<button class="btn ghost" data-act="swap">Bugün başkasıyla değiştir</button><button class="btn ghost" data-act="skip">Sadece bugün atla</button>` : ''}
        ${blocked(id) ? `<button class="btn main" data-act="unblock" data-id="${id}">Programa geri getir</button>` : `<button class="btn warn" data-act="block" data-id="${id}">Bu salonda yapamıyorum</button><p class="hint">Hafızaya alınır ve bir daha programına gelmez. Hareketlerim bölümünden geri getirebilirsin.</p>`}
      </div>`);
  }
  function ask(title, text, yes, fn, danger) {
    askFn = fn;
    sheet(`<h2>${title}</h2><p>${text}</p><div class="acts"><button class="btn ${danger ? 'warn' : 'main'}" data-act="yes">${yes}</button><button class="btn ghost" data-act="close">Vazgeç</button></div>`);
  }
  let askFn = null;

  /* ---------- İşlemler ---------- */
  function replaceIn(x, id) {
    const d = x.sets.filter(t => t.d);
    if (d.length) S.active.extra.push({ id: x.ex, sets: d.map(t => ({ w: t.w, r: t.r })) });
    x.ex = id; x.sets = makeSets(slotOf(x.k), id);
  }
  function block(id) {
    const before = JSON.stringify(S);
    if (!blocked(id)) S.blocked.push(id);
    let msg = `${EX[id].n} elendi.`;
    if (S.active) for (const x of S.active.slots.filter(y => y.ex === id && !finished(y))) {
      const n = nextCandidate(slotOf(x.k), id);
      if (n) { replaceIn(x, n); msg = `${EX[id].n} elendi, yerine ${EX[n].n} geldi.`; }
      else { x.skip = true; msg = `${EX[id].n} elendi, yerine geçecek hareket kalmadı.`; }
    } else {
      const day = dayView || S.next, sl = PROGRAM[day].findIndex(s => s.pool.find(p => p === id || !blocked(p)) === id), n = sl >= 0 && plan(day)[sl].id;
      if (n && tab === 'today') msg = `${EX[id].n} elendi, yerine ${EX[n].n} geldi.`;
    }
    save(); closeSheet(); render();
    toast(msg, () => { S = clean(JSON.parse(before)); save(); render(); });
  }
  function finish() {
    const a = S.active;
    const ex = [...a.extra, ...a.slots.map(x => ({ id: x.ex, sets: x.sets.filter(t => t.d).map(t => ({ w: t.w, r: t.r })) }))].filter(e => e.sets.length);
    if (!ex.length) return toast('Henüz tamamlanan set yok.');
    const go = () => {
      const end = Date.now(), sets = ex.reduce((n, e) => n + e.sets.length, 0), g = k => ex.reduce((n, e) => n + (EX[e.id].g === k ? e.sets.length : 0), 0);
      S.sessions.push({ day: a.day, start: a.start, end, ex });
      S.next = a.day === 'A' ? 'B' : 'A'; S.active = null; S.rest = null; dayView = null; openK = null;
      save(); keepAwake(); render(true);
      sheet(`<h2>Eline sağlık</h2><dl class="stats"><div><dt>Süre</dt><dd>${Math.max(1, Math.round((end - a.start) / 60000))}<small> dk</small></dd></div><div><dt>Set</dt><dd>${sets}</dd></div><div><dt>Biseps + bilek</dt><dd>${g('biseps') + g('bilek')}</dd></div></dl><p>Sıradaki antrenman: ${S.next} günü. En az bir gün dinlen.</p><div class="acts"><button class="btn main" data-act="close">Tamam</button></div>`);
    };
    const left = a.slots.filter(x => !finished(x)).length;
    left ? ask('Antrenman bitsin mi?', `${left} hareket yarım ya da yapılmadı. Tamamladığın setler kaydedilir.`, 'Bitir ve kaydet', go) : go();
  }
  const slot = k => S.active && S.active.slots.find(x => x.k === k);

  const ACT = {
    tab: d => { tab = d.v; draft = null; render(true); },
    day: d => { dayView = d.v; render(); },
    form: d => formSheet(d.id, d.k),
    close: closeSheet,
    yes: () => { const f = askFn; askFn = null; closeSheet(); f && f(); },
    install: () => sheet(`<h2>Ana ekrana ekle</h2><ol><li>Bu sayfayı iPhone'unda <b>Safari</b> ile aç.</li><li><b>Paylaş</b> düğmesine dokun (kareden çıkan yukarı ok).</li><li>Aşağı kaydır, <b>Ana Ekrana Ekle</b>'yi seç.</li><li><b>Ekle</b>'ye dokun ve uygulamayı ana ekrandaki simgesinden aç.</li></ol><p class="hint">Kayıtların Safari'de değil bu simgeyle açılan uygulamada tutulur. Hep oradan gir.</p><div class="acts"><button class="btn main" data-act="close">Tamam</button></div>`),
    hideInstall: () => { S.hideInstall = true; save(); render(); },
    start: d => {
      unlockAudio();
      if (!S.programStart) S.programStart = Date.now();
      S.active = { day: d.v, start: Date.now(), extra: [], slots: plan(d.v).filter(x => x.id).map(x => ({ k: x.sl.k, ex: x.id, skip: false, sets: makeSets(x.sl, x.id) })) };
      if (!S.active.slots.length) { S.active = null; return toast('Yapabileceğin hareket kalmadı. Hareketlerim bölümünden geri getir.'); }
      openK = null; save(); keepAwake(); render(true);
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    },
    open: d => { openK = openK === d.k ? '-' : d.k; if (openK === '-') { openK = null; const c = current(); if (c && c.k !== d.k) openK = c.k; } render(); },
    step: d => {
      const t = slot(d.k).sets[d.i], v = +d.v;
      t[d.f] = Math.max(d.f === 'r' ? 1 : 0, Math.round(((t[d.f] || 0) + v) * 100) / 100);
      spread(slot(d.k), +d.i, d.f); save();
      const el = document.querySelector(`input[data-in="${d.f}"][data-k="${d.k}"]`); if (el) el.value = nf(t[d.f]);
    },
    done: d => {
      unlockAudio();
      const x = slot(d.k), t = x.sets[d.i];
      if (!EX[x.ex].bw && t.w === null) { toast('Önce ağırlığı yaz.'); const el = $('input[data-in="w"]'); return el && el.focus(); }
      if (!t.r) return toast('Tekrar sayısını yaz.');
      t.d = true;
      const p = partner(x), go = p && !finished(p) && doneN(p) < doneN(x);
      if (go) { S.rest = null; toast(`Dinlenmeden geç: ${EX[p.ex].n}`); }
      else if (current()) startRest(x.ex); else S.rest = null;
      const c = current(); openK = c ? c.k : null;
      save(); render();
      const el = document.querySelector('.ex.open'); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    },
    chip: d => { const x = slot(d.k); x.sets[d.i].d = false; openK = d.k; save(); render(); },
    addset: d => { const x = slot(d.k), l = x.sets[x.sets.length - 1]; if (x.sets.length < 8) x.sets.push({ w: l.w, r: l.r, d: false }); save(); render(); },
    swap: () => {
      const x = slot(sheetCtx.k), n = nextCandidate(slotOf(x.k), x.ex);
      if (!n) { closeSheet(); return toast('Değiştirebileceğin başka hareket yok.'); }
      const old = x.ex; replaceIn(x, n); openK = x.k; save(); closeSheet(); render(); toast(`${EX[old].n} yerine bugün ${EX[n].n}.`);
    },
    skip: () => { const x = slot(sheetCtx.k); x.skip = true; openK = null; save(); closeSheet(); render(); toast(`${EX[x.ex].n} bugün atlandı.`, () => { x.skip = false; save(); render(); }); },
    unskip: d => { const x = slot(d.k); if (blocked(x.ex)) { const n = nextCandidate(slotOf(x.k), x.ex); if (!n) return toast('Bu hareket elenmiş. Hareketlerim bölümünden geri getir.'); replaceIn(x, n); } x.skip = false; openK = x.k; save(); render(); },
    block: d => block(d.id),
    unblock: d => { S.blocked = S.blocked.filter(x => x !== d.id); save(); closeSheet(); render(); toast(`${EX[d.id].n} programa döndü.`); },
    finish,
    cancel: () => ask('Antrenman iptal edilsin mi?', 'Bugün girdiğin setler silinir. Eski kayıtların durur.', 'İptal et', () => { S.active = null; S.rest = null; openK = null; save(); keepAwake(); render(true); }, true),
    restAdd: d => { if (S.rest) { S.rest.end += +d.v * 1000; S.rest.total = Math.max(S.rest.total, (S.rest.end - Date.now()) / 1000); save(); tick(); } },
    restSkip: () => { S.rest = null; save(); tick(); },
    undo: () => { const f = undoFn; $('#toast').hidden = true; undoFn = null; f && f(); },
    pause: (d, b) => { const c = dlg.querySelector('canvas'), p = c.dataset.paused !== '1'; c.dataset.paused = p ? '1' : ''; c.dataset.done = ''; b.textContent = p ? 'Oynat' : 'Durdur'; },
    ics: () => { S.settings.rem = { ...draft }; save(); setTimeout(render, 400); },
    delSession: d => ask('Kayıt silinsin mi?', `${fmtDate(S.sessions[d.i].start)} antrenmanı kalıcı olarak silinir.`, 'Sil', () => { S.sessions.splice(d.i, 1); save(); render(); }, true),
    export: async () => {
      const name = `spor-yedek-${today()}.json`, txt = JSON.stringify(S);
      const f = new File([txt], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [f] }) && navigator.maxTouchPoints) {
        try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; }
      }
      const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    },
    import: () => $('#file').click(),
    reset: () => ask('Her şey silinsin mi?', 'Antrenman geçmişin, ağırlıkların, elediğin hareketler ve ayarların kalıcı olarak silinir.', 'Hepsini sil', () => { S = fresh(); draft = null; save(); keepAwake(); render(true); toast('Uygulama sıfırlandı.'); }, true)
  };
  function spread(x, i, f) { for (let n = i + 1; n < x.sets.length; n++) if (!x.sets[n].d) x.sets[n][f] = x.sets[i][f]; }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    const f = ACT[b.dataset.act]; if (f) f(b.dataset, b);
  });
  document.addEventListener('focusin', e => { if (e.target.dataset && e.target.dataset.in) e.target.select(); });
  document.addEventListener('input', e => {
    const d = e.target.dataset; if (!d.in) return;
    const x = slot(d.k), s = e.target.value.trim().replace(',', '.'), v = s === '' ? null : Number(s);
    if (v !== null && !Number.isFinite(v)) return;
    x.sets[d.i][d.in] = d.in === 'r' ? num(v === null ? 0 : Math.round(v), 0, 999, 0) : num(v, 0, 2000, null);
    spread(x, +d.i, d.in); save();
  });
  document.addEventListener('change', async e => {
    const el = e.target, d = el.dataset;
    if (d.rem) { if (!el.value) { el.value = draft[d.rem]; return; } draft[d.rem] = el.value; render(); }
    if (d.set) { S.settings[d.set] = el.type === 'checkbox' ? el.checked : +el.value; save(); }
    if (el.id === 'file' && el.files[0]) {
      let raw; try { raw = JSON.parse(await el.files[0].text()); } catch (x) { raw = null; }
      el.value = '';
      if (!raw || raw.v !== 1 || !Array.isArray(raw.sessions)) return toast('Bu dosya bir spor yedeği değil.');
      const n = clean(raw);
      ask('Yedek yüklensin mi?', `Yedekte ${n.sessions.length} antrenman var. Bu telefondaki kayıtların yerine geçer.`, 'Yükle', () => { S = n; draft = null; save(); render(true); toast('Yedek yüklendi.'); }, true);
    }
  });

  render(); keepAwake();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();

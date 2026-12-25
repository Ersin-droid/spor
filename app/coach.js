/* Program yorumcusu. Kurallarla çalışır, internet ve yapay zeka kullanmaz.
   review(days, env) -> { verdict, level, bars, items, good }
   env: { perWeek, blocked(id), minutes(list), resolve(list) -> [id|null], defaults(id) }
   Dolaylı çalışan kasa set başına yarım set yazılır (ör. lat pulldown -> biseps). */
(function () {
  const { EX, GROUPS } = window.GYM;
  const LOW = 4, FOCUS_MIN = 10, HIGH = 25, DAY_MAX = 11, LONG = 75, MAX_EX = 15;
  const FOCUS = ['biseps', 'bilek'], LETTERS = 'ABCD';

  /* p: hareket kalıbı, s: dolaylı çalışan bölgeler */
  const M = {
    leg_press: { p: 'squat' }, goblet_squat: { p: 'squat' }, split_squat: { p: 'squat' }, leg_extension: { p: 'legext' },
    seated_leg_curl: { p: 'legcurl' }, lying_leg_curl: { p: 'legcurl' }, db_rdl: { p: 'hinge' },
    pec_deck: { p: 'fly' }, cable_fly: { p: 'fly' }, db_fly: { p: 'fly' },
    chest_press_machine: { p: 'press', s: ['triceps', 'omuz'] }, flat_db_press: { p: 'press', s: ['triceps', 'omuz'] }, pushup: { p: 'press', s: ['triceps', 'omuz'] },
    incline_db_press: { p: 'incline', s: ['triceps', 'omuz'] },
    lat_pulldown: { p: 'pull', s: ['biseps'] }, cable_row: { p: 'row', s: ['biseps'] }, machine_row: { p: 'row', s: ['biseps'] }, db_row: { p: 'row', s: ['biseps'] },
    lateral_raise: { p: 'lateral' }, cable_lateral: { p: 'lateral' }, db_shoulder_press: { p: 'ohp', s: ['triceps'] }, machine_shoulder_press: { p: 'ohp', s: ['triceps'] },
    triceps_pushdown: { p: 'pushdown' }, overhead_ext: { p: 'overhead' },
    preacher_machine: { p: 'preacher' }, preacher_db: { p: 'preacher' }, concentration_curl: { p: 'preacher' },
    incline_curl: { p: 'inclcurl' }, db_curl: { p: 'curl' }, cable_curl: { p: 'curl' }, hammer_curl: { p: 'hammer', s: ['bilek'] }, rope_hammer: { p: 'hammer', s: ['bilek'] },
    wrist_curl: { p: 'flex' }, behind_back_wrist: { p: 'flex' }, reverse_wrist_curl: { p: 'ext' }, reverse_curl: { p: 'revcurl', s: ['biseps'] }, farmer_hold: { p: 'grip' }
  };
  /* Bir bölge eksikse ilk önerilecek hareketler */
  const BEST = {
    onbacak: ['leg_press', 'goblet_squat', 'leg_extension', 'split_squat'], arkabacak: ['seated_leg_curl', 'lying_leg_curl', 'db_rdl'],
    gogus: ['pec_deck', 'chest_press_machine', 'incline_db_press', 'flat_db_press', 'cable_fly', 'db_fly', 'pushup'],
    sirt: ['lat_pulldown', 'cable_row', 'machine_row', 'db_row'], omuz: ['lateral_raise', 'cable_lateral', 'db_shoulder_press', 'machine_shoulder_press'],
    triceps: ['triceps_pushdown', 'overhead_ext'], biseps: ['incline_curl', 'preacher_machine', 'preacher_db', 'hammer_curl', 'db_curl', 'cable_curl', 'rope_hammer', 'concentration_curl'],
    bilek: ['wrist_curl', 'reverse_wrist_curl', 'reverse_curl', 'behind_back_wrist', 'farmer_hold']
  };
  /* Program genelinde bulunması iyi olan kalıplar. when: bölgede en az kaç hareket varsa bakılır. */
  const COVER = [
    { g: 'sirt', any: ['pull'], ids: ['lat_pulldown'], when: 1, t: 'Sırtta yalnızca önden çekiş var', why: 'Yukarıdan çekiş (lat pulldown) sırtın yan bölgesini daha iyi hedefler.' },
    { g: 'sirt', any: ['row'], ids: ['cable_row', 'machine_row', 'db_row'], when: 1, t: 'Sırtta yalnızca yukarıdan çekiş var', why: 'Row hareketi kürek kemiklerinin arasını da çalıştırır.' },
    { g: 'gogus', any: ['press', 'incline'], ids: ['incline_db_press', 'chest_press_machine', 'flat_db_press', 'pushup'], when: 1, t: 'Göğüste yalnızca fly var', why: 'Bir press eklersen triceps ve ön omuz da çalışır.' },
    { g: 'omuz', any: ['lateral'], ids: ['lateral_raise', 'cable_lateral'], when: 1, t: 'Omuzda yana açış yok', why: 'Yan omuzu en doğrudan bu hareket çalıştırır.' },
    { g: 'bilek', any: ['ext', 'revcurl'], ids: ['reverse_wrist_curl', 'reverse_curl'], when: 1, t: 'Ön kolun üst tarafı eksik', why: 'Avuç aşağı bakan bir hareket ön kolu iki taraftan geliştirir.' },
    { g: 'bilek', any: ['flex'], ids: ['wrist_curl', 'behind_back_wrist'], when: 1, t: 'Ön kolun iç tarafı eksik', why: 'Bilek curl ön kolun en kalın kısmını doğrudan çalıştırır.' },
    { g: 'biseps', any: ['hammer', 'revcurl'], ids: ['hammer_curl', 'rope_hammer'], when: 2, t: 'Bisepste avuç içe bakan hareket yok', why: 'Hammer curl kolun yan kalınlığını ve ön kolu da çalıştırır.' },
    { g: 'biseps', any: ['inclcurl'], ids: ['incline_curl'], when: 2, t: 'Bisepste kol geride yapılan hareket yok', why: 'Eğimli curl bisepsi gergin konumda çalıştırır.' },
    { g: 'biseps', any: ['preacher'], ids: ['preacher_machine', 'preacher_db', 'concentration_curl'], when: 3, t: 'Bisepste kol önde yapılan hareket yok', why: 'Preacher curl bisepsin dirseğe yakın bölümünü iyi çalıştırır.' }
  ];
  const lower = g => GROUPS[g].toLocaleLowerCase('tr');
  const nf = n => String(Math.round(n * 2) / 2).replace('.', ',');
  const copy = x => JSON.parse(JSON.stringify(x));

  function review(days, env) {
    const groups = Object.keys(GROUPS);
    /* Elenen hareketlerin yerine gerçekte yapılacak olan değerlendirilir. */
    const see = (list, d) => { const ids = env.resolve(list); return list.map((x, i) => ({ x, d, i, id: ids[i] })).filter(o => o.id).map(o => ({ ...o, e: EX[o.id], g: EX[o.id].g, m: M[o.id] || { p: o.id } })); };
    const D = days.map(see);
    const all = D.flat(), filled = days.filter(l => l.length).length, items = [], good = [];
    if (!all.length) return { verdict: 'Program boş', level: 'fix', bars: [], items, good };
    const per = env.perWeek / filled;
    const gain = (o, g) => (o.g === g ? 1 : 0) + ((o.m.s || []).includes(g) && o.g !== g ? 0.5 : 0);
    const inDay = (d, g) => D[d].reduce((n, o) => n + o.x.sets * gain(o, g), 0);
    const week = {}; groups.forEach(g => { week[g] = all.reduce((n, o) => n + o.x.sets * gain(o, g), 0) * per; });
    const of = g => all.filter(o => o.g === g);
    const mins = days.map(l => l.length ? env.minutes(l) : 0);
    const dayName = d => `${LETTERS[d]} günü`;

    const has = (d, id) => days[d].some(x => x.id === id) || D[d].some(o => o.id === id);
    const hasP = (d, p, not) => D[d].some(o => o.m.p === p && o !== not);
    const newK = ds => 'u' + (Math.max(0, ...ds.flat().map(x => +x.k.slice(1))) + 1);
    const edit = f => { const c = copy(days); f(c); return c; };
    const item = (id, sets, ds) => { const f = env.defaults(id); return { k: newK(ds), id, sets: sets || f.sets, lo: f.lo, hi: f.hi, pair: null }; };
    const swapTo = (o, id) => edit(c => { const x = c[o.d][o.i], a = EX[x.id], b = EX[id]; x.id = id; if (a.lo || b.lo || a.g !== b.g || !!a.big !== !!b.big) { const f = env.defaults(id); x.lo = f.lo; x.hi = f.hi; } });
    /* Büyük hareketler başa yakın, bilek en sona gelecek şekilde uygun yere koyar. */
    const insert = (list, x) => {
      const rank = id => EX[id].big ? 0 : EX[id].g === 'bilek' ? 2 : 1;
      let i = list.length; while (i > 0 && rank(list[i - 1].id) > rank(x.id)) i--;
      while (i > 0 && i < list.length && list[i - 1].pair === list[i].k) i--;
      list.splice(i, 0, x);
    };
    const push = (level, t, why, fix) => items.push({ level, t, why, fix: fix || null });
    const isLeg = g => g === 'onbacak' || g === 'arkabacak';
    /* Hareket eklenecek gün: bacakta önce bacaksız gün, sonra en kısa gün. */
    const dayFor = (id, ok) => days.map((l, d) => d).filter(d => days[d].length && days[d].length < MAX_EX && !has(d, id) && (!ok || ok(d)))
      .sort((a, b) => (isLeg(EX[id].g) ? D[a].filter(o => isLeg(o.g)).length - D[b].filter(o => isLeg(o.g)).length : 0) || mins[a] - mins[b])[0];
    const addFix = (ids, sets, ok) => {
      for (const id of ids) if (!env.blocked(id)) {
        const d = dayFor(id, ok); if (d === undefined) continue;
        return { label: `${EX[id].n} ekle (${dayName(d)})`, days: edit(c => insert(c[d], item(id, sets, c))) };
      }
      return null;
    };
    const swapFix = (o, ids) => {
      const id = ids.find(i => !env.blocked(i) && !has(o.d, i) && !hasP(o.d, M[i].p, o));
      return id ? { label: `${o.e.n} yerine ${EX[id].n}`, days: swapTo(o, id) } : null;
    };

    /* 1. Eksik ve az çalışan bölgeler */
    groups.forEach(g => {
      const list = of(g), w = week[g], focus = FOCUS.includes(g);
      if (!list.length && !(g === 'triceps' && w >= LOW)) {
        const other = isLeg(g) ? of(g === 'onbacak' ? 'arkabacak' : 'onbacak') : [];
        const fix = (other.length > 1 && swapFix(other[other.length - 1], BEST[g])) || addFix(BEST[g]);
        return push('fix', `${GROUPS[g]} için hareket yok`, w >= 1 ? `Diğer hareketlerden haftada yaklaşık ${nf(w)} set dolaylı çalışıyor, tek başına az kalır.` : 'Bu bölge şu an hiç çalışmıyor.' + (other.length && filled === 1 ? ' Antrenmanda tek bacak hareketi istiyorsan yeni bir gün ekleyip oraya koy.' : ''), fix);
      }
      const goal = w < LOW ? LOW : focus && w < FOCUS_MIN ? FOCUS_MIN : 0;
      if (!goal || !list.length) return;
      const hard = goal === LOW;
      const o = list.filter(y => y.x.sets < 5 && inDay(y.d, g) + 1 <= DAY_MAX && (hard || mins[y.d] < LONG - 5)).sort((a, b) => a.x.sets - b.x.sets)[0];
      let fix = null;
      if (o) {
        const n = Math.min(5, o.x.sets + Math.max(1, Math.min(2, Math.ceil((goal - w) / per))));
        fix = { label: `${o.e.n}: ${n} set yap`, days: edit(c => { c[o.d][o.i].sets = n; }) };
      } else fix = addFix(BEST[g].filter(i => !list.some(y => y.id === i)), 2, d => inDay(d, g) + 2 <= DAY_MAX && (hard || mins[d] < LONG - 10));
      push(hard ? 'fix' : 'tip', `${GROUPS[g]} ${hard ? 'az çalışıyor' : 'biraz daha çalışabilir'}`,
        `Haftada yaklaşık ${nf(w)} set. ${hard ? `Gelişmesi için en az ${LOW}-5 set iyi olur.` : `Öncelik verdiğin bölge olduğu için ${FOCUS_MIN} ve üstü daha uygun.`}`, fix);
    });

    /* 2. Fazla yüklenme */
    const trim = (list, ok) => {
      const o = list.filter(y => y.x.sets > 2 && (!ok || ok(y))).sort((a, b) => b.x.sets - a.x.sets || b.i - a.i)[0];
      return o ? { label: `${o.e.n}: ${o.x.sets - 1} set yap`, days: edit(c => { c[o.d][o.i].sets--; }) } : null;
    };
    /* Setler zaten azsa, bölgede başka hareket kalıyorsa sonuncuyu çıkar. */
    const drop = (list, ok) => {
      const o = list.filter(y => list.filter(z => z.g === y.g).length > 1 && (!ok || ok(y))).sort((a, b) => a.x.sets - b.x.sets || b.i - a.i)[0];
      return o ? { label: `${o.e.n} hareketini çıkar`, days: edit(c => { c[o.d].splice(o.i, 1); }) } : null;
    };
    let heavy = false;
    D.forEach((list, d) => groups.forEach(g => {
      const n = inDay(d, g); if (n <= DAY_MAX) return;
      heavy = true;
      const mine = list.filter(o => o.g === g), o = mine[mine.length - 1];
      const to = mine.length > 1 ? days.map((l, i) => i).filter(i => i !== d && days[i].length && days[i].length < MAX_EX && !has(i, o.id) && !has(i, o.x.id) && !hasP(i, o.m.p) && inDay(i, g) + o.x.sets <= DAY_MAX - 1 && mins[i] <= 60).sort((a, b) => mins[a] - mins[b])[0] : undefined;
      const fix = to !== undefined
        ? { label: `${o.e.n} hareketini ${dayName(to)} yap`, days: edit(c => { const [x] = c[d].splice(o.i, 1); x.pair = null; insert(c[to], x); }) }
        : trim(mine) || drop(mine) || trim(list.filter(y => gain(y, g))) || drop(list.filter(y => gain(y, g)));
      push('fix', `${dayName(d)} ${lower(g)} için fazla`, `Tek antrenmanda yaklaşık ${nf(n)} set. ${DAY_MAX} setten sonrası çok az şey katar, yorgunluğu artırır.`, fix);
    }));
    groups.forEach(g => {
      if (week[g] <= HIGH || D.some((l, d) => inDay(d, g) > DAY_MAX)) return;
      push('tip', `${GROUPS[g]} haftalık olarak çok yüksek`, `Haftada yaklaşık ${nf(week[g])} set. Set arttıkça her yeni setin katkısı azalır, dirsek ve bilekler yorulabilir.`, trim(of(g)) || drop(of(g)));
    });

    /* 3. Aynı gün birbirinin benzeri hareketler */
    D.forEach((list, d) => {
      const seen = {};
      list.forEach(o => {
        const f = seen[o.m.p]; if (!f) { seen[o.m.p] = o; return; }
        const fix = swapFix(o, BEST[o.g]);
        if (fix) push('tip', `${dayName(d)} iki benzer hareket var`, `${f.e.n} ve ${o.e.n} neredeyse aynı işi yapıyor. Birini farklı açıdan çalıştıran bir hareketle değiştirmek daha verimli.`, fix);
      });
    });

    /* 4. Program genelinde eksik açı */
    COVER.forEach(c => {
      const list = of(c.g); if (list.length < c.when || all.some(o => c.any.includes(o.m.p))) return;
      const ids = c.ids.filter(i => !env.blocked(i)); if (!ids.length) return;
      /* Kalıbı başka yerde de bulunan bir hareket varsa onu değiştir, yoksa ekle. */
      const dup = list.filter(o => list.some(y => y !== o && y.m.p === o.m.p)).reverse();
      let fix = null; for (const o of dup) { fix = swapFix(o, ids); if (fix) break; }
      if (!fix && week[c.g] + 2 * per <= HIGH) fix = addFix(ids, 2, d => inDay(d, c.g) + 2 <= DAY_MAX && mins[d] < LONG - 10);
      push('tip', c.t, c.why + (fix ? '' : ' Yer açmak için başka bir hareketi çıkarman ya da değiştirmen gerekir.'), fix);
    });

    /* 5. Sıra: büyük hareketten önce onun yardımcı kasını ya da kavramayı yorma */
    const clash = (a, b) => { // a, b'den önce yapılırsa sorun olur mu
      if (a.g === 'bilek') return b.g === 'sirt' || b.m.p === 'hinge' ? 'Kavraman yorulur, çekişte ağırlığın düşer.' : b.g === 'biseps' ? 'Yorgun bilek curl hareketlerini zorlaştırır.' : '';
      if (a.e.big || !b.e.big) return '';
      if (a.g === b.g) return 'Büyük hareketi dinçken yaparsan daha çok ağırlık kaldırırsın.';
      return (b.m.s || []).includes(a.g) ? `${GROUPS[a.g]} yorulunca büyük harekette ağırlığın düşer.` : '';
    };
    D.forEach((list, d) => {
      const hit = units => { for (let i = 0; i < units.length; i++) for (let j = i + 1; j < units.length; j++) for (const a of units[i]) for (const b of units[j]) { const w = clash(a, b); if (w) return { i, j, a, b, w }; } return null; };
      const blocks = (l, keep) => l.reduce((u, o) => { const p = u[u.length - 1]; if (keep && p && p[p.length - 1].x.pair === o.x.k) p.push(o); else u.push([o]); return u; }, []);
      const first = hit(blocks(list, true)); if (!first) return;
      /* Önce dönüşümlü çiftleri bozmadan dene, olmazsa ayırarak. Elenen hareketlerin yedeği sıraya göre
         değişebildiği için sonucu yeniden kontrol et; gerçekten düzelmiyorsa düğme gösterme. */
      let fix = null;
      for (const [keep, clear] of [[true, false], [false, false], [false, true]]) {
        const units = blocks(list, keep); let v = hit(units);
        for (let n = 0; v && n < 200; n++) { units.splice(v.i, 0, units.splice(v.j, 1)[0]); v = hit(units); }
        if (v) continue;
        const order = units.flat().map(o => o.x.k), at = k => { const i = order.indexOf(k); return i < 0 ? 99 : i; };
        const days2 = edit(c => { const l = c[d]; l.sort((x, y) => at(x.k) - at(y.k));
          l.forEach((x, i) => { if (clear || ![l[i - 1], l[i + 1]].some(y => y && y.k === x.pair)) x.pair = null; }); });
        if (!hit(blocks(see(days2[d], d), true))) { fix = { label: 'Sırayı düzelt', days: days2 }; break; }
      }
      push('tip', `${dayName(d)} sırası değişebilir`, `Önce ${first.b.e.n}, sonra ${first.a.e.n} yap. ${first.w}`, fix);
    });

    /* 6. Dönüşümlü çiftler */
    const rival = (a, b) => {
      const flexes = o => o.m.p === 'flex', exts = o => o.m.p === 'ext' || o.m.p === 'revcurl';
      if (a.g === b.g) return !(flexes(a) && exts(b) || flexes(b) && exts(a));
      if ((a.m.s || []).includes(b.g) || (b.m.s || []).includes(a.g)) return true;
      const grip = o => o.g === 'sirt' || o.g === 'biseps' || o.m.p === 'hinge';
      return a.g === 'bilek' && grip(b) || b.g === 'bilek' && grip(a);
    };
    D.forEach((list, d) => list.forEach((a, i) => {
      const b = list[i + 1]; if (!b || a.x.pair !== b.x.k || !rival(a, b)) return;
      push('tip', 'Dönüşümlü çift birbirini yoruyor', `${a.e.n} ve ${b.e.n} aynı kasları kullanıyor. Aralarında dinlenirsen daha çok tekrar yaparsın.`,
        { label: 'Dönüşümlü yapma', days: edit(c => { c[d][a.i].pair = null; c[d][b.i].pair = null; }) });
    }));

    /* 7. Süre */
    mins.forEach((t, d) => {
      if (t <= LONG) return;
      const list = D[d]; let best = null;
      list.forEach((a, i) => {
        const b = list[i + 1]; if (!b || b.i !== a.i + 1 || a.x.pair || b.x.pair || rival(a, b) || a.e.big && b.e.big) return;
        const days2 = edit(c => { c[d][a.i].pair = b.x.k; c[d][b.i].pair = a.x.k; }), m = env.minutes(days2[d]);
        if (m < t && (!best || m < best.m)) best = { m, label: `${a.e.n} + ${b.e.n} dönüşümlü`, days: days2 };
      });
      const floor = o => FOCUS.includes(o.g) ? FOCUS_MIN + 1 : 8;
      const fix = best || trim(list, o => week[o.g] - per >= floor(o)) || drop(list, o => week[o.g] - o.x.sets * per >= floor(o)) || drop(list, o => list.length > 9 && week[o.g] - o.x.sets * per >= LOW);
      push('fix', `${dayName(d)} uzun sürüyor`, `Yaklaşık ${t} dakika, hedefin 60 dakika civarı. Uzadıkça son hareketlerin kalitesi düşer.${fix ? '' : filled < 4 ? ' Yeni bir gün ekleyip hareketleri bölebilirsin.' : ' Senin için daha az önemli bir hareketi çıkarabilirsin.'}`, fix && { label: fix.label, days: fix.days });
    });

    /* 8. Tekrar aralıkları ve tek hareketteki set sayısı */
    all.forEach(o => {
      const { lo, hi, sets } = o.x, f = env.defaults(o.id); if (o.x.id !== o.id) return;
      const set = (l, h) => ({ label: `${o.e.n}: ${l}-${h} ${o.e.sec ? 'saniye' : 'tekrar'}`, days: edit(c => { c[o.d][o.i].lo = l; c[o.d][o.i].hi = h; }) });
      if (!o.e.sec) {
        if (o.g === 'bilek' ? lo < 8 : o.e.big ? lo < 5 : lo < 6) return push('tip', `${o.e.n} çok ağır kalabilir`, `${lo} tekrar bu hareket için düşük. ${o.g === 'bilek' ? 'Bilek eklemi hafif ağırlık ve çok tekrarla daha rahat çalışır.' : 'Daha çok tekrarla formunu korumak kolaylaşır.'}`, set(f.lo, f.hi));
        if (lo > 25) return push('tip', `${o.e.n} çok hafif kalabilir`, `${lo} tekrar ve üstü genelde kas yerine nefesi yorar.`, set(f.lo, f.hi));
      }
      if (hi - lo < (o.e.sec ? 5 : 2)) return push('tip', `${o.e.n} için aralık dar`, 'Alt ve üst sınır arasında boşluk olursa önce tekrarı, sonra ağırlığı artırabilirsin.', set(lo, lo + (o.e.sec ? 15 : 4)));
      if (sets > 5) {
        const id = days[o.d].length < MAX_EX && BEST[o.g].find(i => !env.blocked(i) && !has(o.d, i) && !hasP(o.d, M[i].p));
        const n = Math.ceil(sets / 2);
        push('tip', `${o.e.n} için ${sets} set fazla`, 'Aynı hareketi uzatmak yerine setleri iki farklı harekete bölmek daha dengeli.',
          id ? { label: `${n} set + ${EX[id].n} ${sets - n} set`, days: edit(c => { c[o.d][o.i].sets = n; insert(c[o.d], item(id, sets - n, c)); }) }
            : { label: `${o.e.n}: 5 set yap`, days: edit(c => { c[o.d][o.i].sets = 5; }) });
      }
    });

    /* İyi yanlar */
    const pat = new Set(all.map(o => o.m.p)), w = g => nf(week[g]);
    if (groups.every(g => week[g] >= LOW)) good.push('Bütün bölgeler yeterince çalışıyor.');
    if (!heavy && FOCUS.every(g => week[g] >= FOCUS_MIN && week[g] <= HIGH)) good.push(`Biseps (${w('biseps')} set) ve bilek (${w('bilek')} set) önceliğine uygun.`);
    if (pat.has('pull') && pat.has('row')) good.push('Sırtı hem yukarıdan hem önden çekiyorsun.');
    if (pat.has('fly') && (pat.has('press') || pat.has('incline'))) good.push('Göğüste fly ve press birbirini tamamlıyor.');
    if (pat.has('flex') && (pat.has('ext') || pat.has('revcurl'))) good.push('Ön kolun iki tarafı da çalışıyor.');
    if (mins.every(t => t <= 70)) good.push('Antrenman süresi uygun.');

    items.sort((a, b) => (a.level === 'fix' ? 0 : 1) - (b.level === 'fix' ? 0 : 1));
    const nFix = items.filter(x => x.level === 'fix').length, n = items.length;
    return {
      level: nFix ? 'fix' : n ? 'tip' : 'ok',
      verdict: nFix ? `${nFix} önemli nokta var` : n ? 'İyi bir program, küçük dokunuşlar kaldı' : 'Programın dengeli',
      bars: groups.map(g => ({ g, n: week[g], state: week[g] < LOW ? 'az' : week[g] > HIGH ? 'çok' : week[g] < FOCUS_MIN ? 'yeterli' : 'iyi' })),
      items, good
    };
  }
  window.Coach = { review, HIGH, known: id => !!M[id] };
})();

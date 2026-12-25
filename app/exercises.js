/* Hareket kütüphanesi ve program.
   fig: animasyon pozları (figure.js okur). Açılar derece: 0 = sağ, 90 = aşağı, -90 = yukarı.
   v:'s' yandan, v:'f' önden. a = başlangıç, b = bitiş (yalnızca değişen alanlar). */
(function () {
  const STAND = { h: [100, 78], t: -90, L: [90, 90] };
  const SEAT = { h: [70, 112], t: -92, L: [0, 90] };
  const bench = (x1, x2, y) => [['pad', x1, y, x2, y], ['post', x1 + 8, y + 4, x1 + 8, 148], ['post', x2 - 8, y + 4, x2 - 8, 148]];

  const EX = {
    /* ---------- BACAK ---------- */
    leg_press: {
      n: 'Leg press', en: 'leg press', g: 'onbacak', eq: 'Makine', inc: 5, big: 1,
      steps: ['Sırtını ve kalçanı mindere tamamen yasla.', 'Ayaklarını platformun ortasına, omuz genişliğinde koy.', 'Dizlerini göğsüne doğru 3 saniyede bük.', 'Topuklarınla iterek kalk, dizini tam kilitleme.'],
      tips: ['Dizlerin ayak parmaklarınla aynı yöne baksın.', 'Kalçan minderden kalkmadan inebildiğin en derin noktaya in.'],
      errs: ['Belin yuvarlanacak kadar derine inmek.', 'Dizleri içe düşürmek.', 'Üstte dizleri sertçe kilitlemek.'],
      feel: 'Ön bacak, biraz da kalça.',
      fig: { v: 's', m: ['quad'], tr: 'f', a: { h: [70, 118], t: -140, A: [55, 5], F: [116, 75], ft: -132 }, b: { F: [99, 91] }, rev: 1,
        props: [['pad', 78, 124, 60, 126], ['pad', 60, 124, 26, 95], ['post', 58, 128, 58, 148], ['post', 84, 142, 158, 74], ['post', 40, 148, 160, 148]], dyn: [['sled']] }
    },
    goblet_squat: {
      n: 'Goblet squat', en: 'goblet squat', g: 'onbacak', eq: 'Dumbbell', inc: 2, big: 1,
      steps: ['Dumbbell\'ı dik tut, göğsüne yasla.', 'Ayaklar omuz genişliğinde, uçları hafif dışa.', 'Kalçanı iki topuğunun arasına indir.', 'Yere basarak dik kalk.'],
      tips: ['Dirseklerin dizlerinin içinden geçsin.', 'Göğsün karşıya baksın, topukların yerde kalsın.'],
      errs: ['Topukları kaldırmak.', 'Öne doğru katlanmak.', 'Dizleri içe düşürmek.'],
      feel: 'Ön bacak ve kalça.',
      fig: { v: 's', m: ['quad'], tr: 'h', a: { h: [96, 80], t: -90, A: [88, -48], F: [96, 146] }, b: { h: [74, 116], t: -62 }, rev: 1, props: [], dyn: [['dbn']] }
    },
    leg_extension: {
      n: 'Leg extension', en: 'leg extension machine', g: 'onbacak', eq: 'Makine', inc: 5,
      steps: ['Dizini makinenin dönme noktasıyla hizala.', 'Alt minder ayak bileğinin hemen üstünde olsun.', 'Bacaklarını düzleşene kadar kaldır, 1 saniye sık.', '3 saniyede indir.'],
      tips: ['Kolları tut, kalçanı mindere bastır.', 'Yukarıda ön bacağını bilerek sık.'],
      errs: ['Ağırlığı savurmak.', 'Kalçayı kaldırmak.'],
      feel: 'Sadece ön bacak.',
      fig: { v: 's', m: ['quad'], tr: 'f', a: { h: [70, 102], t: -100, A: [82, 45], L: [0, 98] }, b: { L: [0, 12] },
        props: [['pad', 64, 110, 100, 110], ['pad', 60, 104, 51, 60], ['post', 78, 114, 78, 148], ['post', 50, 148, 110, 148]], dyn: [['roller', 1]] }
    },
    split_squat: {
      n: 'Split squat', en: 'dumbbell split squat', g: 'onbacak', eq: 'Dumbbell', inc: 2, big: 1, uni: 1,
      steps: ['Bir ayağın önde, bir ayağın arkada uzun adım pozisyonu al.', 'Dumbbell\'lar yanında sarksın.', 'Arka dizini yere doğru dik indir.', 'Ön topuğunla iterek kalk. Bir bacak bitince diğerine geç.'],
      tips: ['Ağırlığın çoğu ön ayakta olsun.', 'Denge zorsa bir elinle bir yere tutun.'],
      errs: ['Çok kısa adım.', 'Ön topuğu kaldırmak.'],
      feel: 'Ön bacak ve kalça.',
      fig: { v: 's', m: ['quad'], tr: 'h', a: { h: [94, 84], t: -88, A: [90, 90], F: [114, 146], F2: [64, 144] }, b: { h: [90, 110] }, rev: 1, props: [], dyn: [['dbn']] }
    },
    seated_leg_curl: {
      n: 'Oturarak leg curl', en: 'seated leg curl', g: 'arkabacak', eq: 'Makine', inc: 5,
      steps: ['Dizini makinenin dönme noktasıyla hizala.', 'Üst minder bacağını sabitlesin.', 'Topuklarını altına doğru çek, 1 saniye sık.', '3 saniyede geri uzat.'],
      tips: ['Hafif öne eğilmek arka bacağı daha çok gerer.', 'Geri dönüşü frenle, ağırlık seni çekmesin.'],
      errs: ['Ağırlığı düşürmek.', 'Kalçayı kaydırmak.'],
      feel: 'Bacağının arkası.',
      fig: { v: 's', m: ['ham'], tr: 'f', a: { h: [70, 102], t: -88, A: [70, 25], L: [0, 8] }, b: { L: [0, 105] },
        props: [['pad', 64, 111, 98, 111], ['pad', 59, 104, 57, 60], ['pad', 84, 92, 98, 92], ['post', 78, 115, 78, 148], ['post', 50, 148, 110, 148]], dyn: [['roller', -1]] }
    },
    lying_leg_curl: {
      n: 'Yatarak leg curl', en: 'lying leg curl', g: 'arkabacak', eq: 'Makine', inc: 5,
      steps: ['Yüzüstü yat, dizlerin minderin hemen dışında kalsın.', 'Kolları tut, kalçanı mindere bastır.', 'Topuklarını kalçana doğru çek.', '3 saniyede indir.'],
      tips: ['Ayak uçlarını hafif kendine çek.', 'Yukarıda bir an dur.'],
      errs: ['Kalçayı minderden kaldırmak.', 'Hızlı bırakmak.'],
      feel: 'Bacağının arkası.',
      fig: { v: 's', m: ['ham'], tr: 'f', a: { h: [98, 98], t: 0, A: [75, 10], L: [180, 180], ft: 92 }, b: { L: [180, 278], ft: 190 },
        props: [['pad', 70, 108, 150, 108], ['post', 84, 112, 84, 148], ['post', 138, 112, 138, 148]], dyn: [['roller', -1]] }
    },
    db_rdl: {
      n: 'Dumbbell Romanian deadlift', en: 'dumbbell romanian deadlift', g: 'arkabacak', eq: 'Dumbbell', inc: 2, big: 1,
      steps: ['Dik dur, dumbbell\'lar bacağının önünde.', 'Dizini hafif bük ve öyle tut.', 'Kalçanı geriye iterek öne eğil.', 'Arka bacağın gerilince kalçanı öne iterek kalk.'],
      tips: ['Arkandaki kapıyı kalçanla kapatıyormuş gibi düşün.', 'Ağırlık bacağına yakın insin.'],
      errs: ['Sırtı yuvarlamak.', 'Squat gibi dizden çökmek.', 'Yere değdirmek için zorlamak.'],
      feel: 'Bacağının arkası ve kalça.',
      fig: { v: 's', m: ['ham'], tr: 'g', a: { h: [98, 80], t: -90, A: [84, 84], F: [96, 146] }, b: { h: [80, 86], t: -20, A: [112, 106] }, rev: 1, props: [], dyn: [['db']] }
    },

    /* ---------- GÖĞÜS ---------- */
    pec_deck: {
      n: 'Makinede fly (pec deck)', en: 'pec deck machine fly', g: 'gogus', eq: 'Makine', inc: 5,
      steps: ['Koltuğu, tutma yerleri göğüs hizasına gelecek şekilde ayarla.', 'Sırtını yasla, dirseğini hafif bük ve öyle tut.', 'Kollarını geniş bir yay çizerek önünde birleştir.', '1 saniye sık, 3 saniyede aç.'],
      tips: ['Elini değil, dirseklerini birbirine yaklaştırmayı düşün.', 'Omuzların aşağıda ve geride kalsın.', 'Göğsün gerilince dur, daha geriye zorlama.'],
      errs: ['Omuzları öne yuvarlamak.', 'Dirsekten itip press\'e çevirmek.', 'Ağırlıkları çarptırmak.'],
      feel: 'Göğsünün ortası ve dış kısmı.',
      fig: { v: 'f', seat: 1, m: ['chest'], a: { h: [100, 108], P: [24, 5, 45, 0] }, b: { P: [11, 9, -11, 5] },
        props: [['pad', 100, 60, 100, 104, 26], ['post', 60, 12, 140, 12], ['post', 100, 12, 100, 30]], dyn: [['arm', 30, 12]] }
    },
    chest_press_machine: {
      n: 'Göğüs press makinesi', en: 'machine chest press', g: 'gogus', eq: 'Makine', inc: 5, big: 1,
      steps: ['Tutma yerleri göğsünün ortası hizasında olsun.', 'Kürek kemiklerini geriye al, sırtını yasla.', 'İleri it, dirseğini kilitleme.', '3 saniyede geri gel.'],
      tips: ['Dirseklerin gövdene yaklaşık 45-60 derece açıyla dursun.', 'Bileğin düz kalsın.'],
      errs: ['Omuzları öne çıkarmak.', 'Yarım hareket yapmak.'],
      feel: 'Göğüs, biraz da triceps.',
      fig: { v: 's', m: ['chest'], a: { h: [68, 108], t: -95, L: [0, 88], H: [84, 78], eb: 1 }, b: { H: [111, 70] },
        props: [['pad', 60, 117, 96, 117], ['pad', 56, 108, 53, 56], ['post', 76, 121, 76, 148], ['post', 48, 148, 112, 148]], dyn: [['lever', 98, 14]] }
    },
    cable_fly: {
      n: 'Kablo fly', en: 'cable fly', g: 'gogus', eq: 'Kablo', inc: 2.5,
      steps: ['Makaraları omuz hizasına ya da biraz üstüne al.', 'Bir adım öne çık, dirseğin hafif bükük.', 'Ellerini göğsünün önünde buluştur.', 'Yavaşça aç.'],
      tips: ['Büyük bir ağaca sarılıyormuş gibi düşün.', 'Gövden sabit kalsın.'],
      errs: ['Dirseği büküp itmek.', 'Çok ağır alıp öne savrulmak.'],
      feel: 'Göğsünün ortası.',
      fig: { v: 'f', m: ['chest'], a: { h: [100, 80], P: [24, 0, 45, -5] }, b: { P: [11, 13, -11, 18] },
        props: [['post', 8, 10, 8, 148], ['post', 192, 10, 192, 148]], dyn: [['cable2', 8, 24]] }
    },
    db_fly: {
      n: 'Dumbbell fly', en: 'dumbbell fly', g: 'gogus', eq: 'Dumbbell + sehpa', inc: 2,
      steps: ['Sırtüstü yat, dumbbell\'lar göğsünün üstünde.', 'Dirseğini hafif bük ve öyle tut.', 'Kollarını yana doğru yay çizerek aç.', 'Göğsünü sıkarak kapat.'],
      tips: ['Hafif ağırlıkla başla.', 'Üst kolun gövde hizasına gelince dur.'],
      errs: ['Çok derine inip omzu zorlamak.', 'Kolları tamamen düz tutmak.'],
      feel: 'Göğsünün dış kısmı ve ortası.',
      fig: { v: 'f', lie: 1, m: ['chest'], a: { h: [100, 100], A: [-4, -28] }, b: { A: [-66, -108] }, props: [['pad', 78, 114, 122, 114], ['post', 100, 118, 100, 148], ['post', 82, 148, 118, 148]], dyn: [['db']] }
    },
    incline_db_press: {
      n: 'Eğimli dumbbell press', en: 'incline dumbbell press', g: 'gogus', eq: 'Dumbbell + sehpa', inc: 2, big: 1,
      steps: ['Sehpayı yaklaşık 30 dereceye ayarla.', 'Dumbbell\'ları dizinden destekle omzuna al.', 'Yukarı it, üstte hafifçe yaklaştır.', 'Göğsün gerilene kadar 3 saniyede indir.'],
      tips: ['Kürek kemiklerini sehpaya sıkıştır.', 'Ön kolun hep yere dik kalsın.'],
      errs: ['Sehpayı çok dik yapmak, yük omza kayar.', 'Beli aşırı kaldırmak.'],
      feel: 'Göğsünün üst kısmı.',
      fig: { v: 's', m: ['chest'], a: { h: [94, 114], t: -145, F: [130, 146], H: [77, 80], eb: 1, hn: -90 }, b: { H: [63, 42] },
        props: [['pad', 100, 124, 84, 124], ['pad', 86, 122, 44, 92], ['post', 90, 128, 90, 148], ['post', 60, 107, 60, 148], ['post', 52, 148, 100, 148]], dyn: [['db']] }
    },
    flat_db_press: {
      n: 'Düz dumbbell press', en: 'dumbbell bench press', g: 'gogus', eq: 'Dumbbell + sehpa', inc: 2, big: 1,
      steps: ['Sırtüstü yat, ayakların yere sağlam bassın.', 'Dumbbell\'lar göğsünün iki yanında.', 'Yukarı it, üstte hafifçe yaklaştır.', '3 saniyede indir.'],
      tips: ['Kürek kemiklerini geri ve aşağı al.', 'Dirseklerin 45-60 derece açıyla dursun.'],
      errs: ['Dirsekleri omuz hizasına açmak.', 'Alttan sektirmek.'],
      feel: 'Göğüs ve triceps.',
      fig: { v: 's', m: ['chest'], a: { h: [104, 100], t: 180, F: [138, 146], H: [78, 78], eb: 1, hn: -90 }, b: { H: [64, 53] },
        props: bench(44, 116, 109), dyn: [['db']] }
    },
    pushup: {
      n: 'Şınav', en: 'push up', g: 'gogus', eq: 'Vücut ağırlığı', bw: 1, lo: 8, hi: 20, big: 1,
      steps: ['Eller omuz genişliğinden biraz geniş.', 'Baştan topuğa düz bir çizgi ol.', 'Göğsünü yere yaklaştır.', 'Yeri iterek kalk.'],
      tips: ['Karnını ve kalçanı sık.', 'Zorsa ellerini sehpaya koy.'],
      errs: ['Beli çökertmek.', 'Başı öne düşürmek.'],
      feel: 'Göğüs, triceps ve karın.',
      fig: { v: 's', m: ['chest'], tr: 'h', a: { h: [93, 113], t: -24, F: [32, 140], ft: 70, H: [136, 145], eb: 1, hn: 0 }, b: { h: [98, 130], t: -8 }, rev: 1, props: [['post', 16, 148, 184, 148]], dyn: [] }
    },

    /* ---------- SIRT ---------- */
    lat_pulldown: {
      n: 'Lat pulldown', en: 'lat pulldown', g: 'sirt', eq: 'Makine', inc: 5, big: 1,
      steps: ['Barı omzundan biraz geniş tut, dizlerini sabitle.', 'Göğsünü hafif yukarı kaldır.', 'Dirseklerini cebine sokar gibi aşağı çek.', 'Kolların uzayana kadar 3 saniyede bırak.'],
      tips: ['Elini kanca gibi düşün, çekişi dirsek yapsın.', 'Bar üst göğüs hizasına gelsin.'],
      errs: ['Barı enseye indirmek.', 'Geriye savrularak çekmek.'],
      feel: 'Koltuk altından bele inen sırt kasları.',
      fig: { v: 'f', seat: 1, back: 1, m: ['lats'], a: { h: [100, 110], A: [-52, -72] }, b: { A: [62, -68] },
        props: [['pad', 84, 119, 116, 119], ['post', 100, 122, 100, 148], ['post', 70, 5, 130, 5]], dyn: [['pullbar', 100, 5]] }
    },
    cable_row: {
      n: 'Oturarak kablo row', en: 'seated cable row', g: 'sirt', eq: 'Kablo', inc: 5, big: 1,
      steps: ['Dizlerin hafif bükük, sırtın dik otur.', 'Önce kürek kemiklerini geriye çek.', 'Tutma yerini göbeğine doğru çek.', 'Kolların uzayana kadar yavaş bırak.'],
      tips: ['Dirseklerin gövdene yakın geçsin.', 'Çekişin sonunda 1 saniye dur.'],
      errs: ['Belden ileri geri sallanmak.', 'Omuzları kulağa kaldırmak.'],
      feel: 'Sırtının ortası ve yanları.',
      fig: { v: 's', m: ['back'], a: { h: [64, 116], t: -82, F: [122, 126], ft: -75, H: [114, 86], eb: 1, hn: 0 }, b: { t: -94, H: [82, 93] },
        props: [['pad', 44, 125, 84, 125], ['post', 64, 129, 64, 148], ['post', 44, 148, 186, 148], ['post', 186, 60, 186, 148], ['pad', 132, 112, 128, 138]], dyn: [['cable', 184, 92], ['dbh']] }
    },
    machine_row: {
      n: 'Makinede row', en: 'chest supported machine row', g: 'sirt', eq: 'Makine', inc: 5, big: 1,
      steps: ['Göğsünü mindere yasla.', 'Koltuğu, tutma yerleri göğüs altına gelecek şekilde ayarla.', 'Dirseklerini geriye çek.', '3 saniyede uzat.'],
      tips: ['Göğsün minderden ayrılmasın.', 'Kürek kemiklerini birbirine yaklaştır.'],
      errs: ['Ağırlığı savurmak.', 'Omuzları kaldırmak.'],
      feel: 'Sırtının ortası.',
      fig: { v: 's', m: ['back'], a: { h: [72, 110], t: -84, L: [8, 98], H: [120, 78], eb: 1, hn: 0 }, b: { H: [90, 86] },
        props: [['pad', 54, 119, 92, 119], ['pad', 90, 62, 90, 90], ['post', 72, 123, 72, 148], ['post', 50, 148, 140, 148]], dyn: [['lever', 134, 14]] }
    },
    db_row: {
      n: 'Tek kol dumbbell row', en: 'one arm dumbbell row', g: 'sirt', eq: 'Dumbbell + sehpa', inc: 2, big: 1, uni: 1,
      steps: ['Bir elini sehpaya koy, sırtın düz olsun.', 'Dumbbell omzunun altında sarksın.', 'Dirseğini kalçana doğru çek.', 'Yavaşça indir. Bir kol bitince diğerine geç.'],
      tips: ['Çim biçme makinesi çalıştırır gibi değil, kalçana doğru çek.', 'Gövden dönmesin.'],
      errs: ['Sırtı yuvarlamak.', 'Bisepsle çekmek.'],
      feel: 'Koltuk altı ve sırtının yanı.',
      fig: { v: 's', m: ['back'], a: { h: [78, 82], t: -14, F: [82, 146], F2: [56, 145], H: [118, 118], H2: [138, 111], eb: 1, eb2: 1, hn: 90 }, b: { H: [99, 92] },
        props: bench(118, 182, 117), dyn: [['dbh']] }
    },

    /* ---------- OMUZ ---------- */
    lateral_raise: {
      n: 'Yana açış', en: 'dumbbell lateral raise', g: 'omuz', eq: 'Dumbbell', inc: 1,
      steps: ['Dumbbell\'lar yanında, dirseğin hafif bükük.', 'Kollarını yana, omuz hizasına kadar aç.', 'Bir an dur.', '3 saniyede indir.'],
      tips: ['Kollarını tam yana değil, hafif öne doğru aç.', 'Uzağa uzanmayı düşün, yukarı çekmeyi değil.'],
      errs: ['Omuzları kulağa kaldırmak.', 'Belden sallanmak.'],
      feel: 'Omzunun yanı.',
      fig: { v: 'f', m: ['delt'], a: { h: [100, 80], A: [80, 86] }, b: { A: [0, 6] }, props: [], dyn: [['dbc']] }
    },
    cable_lateral: {
      n: 'Kablo yana açış', en: 'cable lateral raise', g: 'omuz', eq: 'Kablo', inc: 1, uni: 1,
      steps: ['Makarayı en alta al, yan dur.', 'Kabloyu uzak elinle tut.', 'Kolunu yana, omuz hizasına kadar aç.', 'Yavaşça indir. Sonra diğer kol.'],
      tips: ['Boştaki elinle direğe tutun.', 'Dirseğin elinden önde gitsin.'],
      errs: ['Gövdeyi yana yatırmak.', 'Çok ağır almak.'],
      feel: 'Omzunun yanı.',
      fig: { v: 'f', one: 1, m: ['delt'], a: { h: [104, 80], A: [84, 92] }, b: { A: [0, 6] }, props: [['post', 30, 20, 30, 148]], dyn: [['cable', 32, 142]] }
    },
    db_shoulder_press: {
      n: 'Dumbbell omuz press', en: 'seated dumbbell shoulder press', g: 'omuz', eq: 'Dumbbell + sehpa', inc: 2, big: 1,
      steps: ['Sehpayı dike yakın ayarla, sırtını yasla.', 'Dumbbell\'lar kulak hizasında.', 'Yukarı it, üstte hafifçe yaklaştır.', '3 saniyede kulak hizasına indir.'],
      tips: ['Dirseklerin gövdenin biraz önünde olsun.', 'Karnını sık, belin çukurlaşmasın.'],
      errs: ['Beli aşırı bükmek.', 'Yarım indirmek.'],
      feel: 'Omuz, biraz da triceps.',
      fig: { v: 'f', seat: 1, m: ['delt'], a: { h: [100, 110], A: [28, -86] }, b: { A: [-62, -96] }, props: [['pad', 100, 64, 100, 108, 28], ['pad', 84, 119, 116, 119], ['post', 100, 122, 100, 148]], dyn: [['db']] }
    },
    machine_shoulder_press: {
      n: 'Omuz press makinesi', en: 'machine shoulder press', g: 'omuz', eq: 'Makine', inc: 5, big: 1,
      steps: ['Tutma yerleri omuz hizasında olsun.', 'Sırtını yasla.', 'Yukarı it, dirseğini kilitleme.', '3 saniyede indir.'],
      tips: ['Boynun rahat, omuzların kulağından uzak kalsın.'],
      errs: ['Beli minderden kaldırmak.', 'Hızlı indirmek.'],
      feel: 'Omuz ve triceps.',
      fig: { v: 'f', seat: 1, m: ['delt'], a: { h: [100, 110], A: [28, -86] }, b: { A: [-58, -90] }, props: [['pad', 100, 64, 100, 108, 28], ['pad', 84, 119, 116, 119], ['post', 100, 122, 100, 148], ['post', 154, 20, 154, 148], ['post', 46, 20, 46, 148]], dyn: [['rail', 54]] }
    },

    /* ---------- TRICEPS ---------- */
    triceps_pushdown: {
      n: 'Triceps pushdown', en: 'triceps pushdown', g: 'triceps', eq: 'Kablo', inc: 2.5,
      steps: ['Makarayı en üste al, ip ya da bar tak.', 'Dirseklerini gövdene yapıştır.', 'Kolun düzleşene kadar aşağı it, 1 saniye sık.', 'Ön kolun yere paralel olana kadar bırak.'],
      tips: ['Sadece ön kolun hareket etsin.', 'İp kullanıyorsan altta iki yana ayır.'],
      errs: ['Dirsekleri ileri geri oynatmak.', 'Üstüne abanmak.'],
      feel: 'Kolunun arkası.',
      fig: { v: 's', m: ['tri'], a: { h: [90, 80], t: -84, L: [90, 90], A: [92, -22] }, b: { A: [92, 78] }, props: [['post', 146, 8, 146, 148], ['post', 126, 8, 146, 8]], dyn: [['cable', 126, 10], ['grip']] }
    },
    overhead_ext: {
      n: 'Baş üstü triceps açış', en: 'overhead dumbbell triceps extension', g: 'triceps', eq: 'Dumbbell', inc: 2,
      steps: ['Bir dumbbell\'ı iki elinle başının üstünde tut.', 'Dirseklerin yukarı baksın.', 'Başının arkasına doğru indir.', 'Kolunu düzleştirerek kaldır.'],
      tips: ['Üst kolun kulağının yanında sabit kalsın.', 'Karnını sık.'],
      errs: ['Dirsekleri yana açmak.', 'Beli bükmek.'],
      feel: 'Kolunun arkası, özellikle uzun baş.',
      fig: { v: 's', m: ['tri'], a: { h: [96, 114], t: -90, L: [0, 90], A: [-84, 128] }, b: { A: [-84, 266] }, props: bench(74, 118, 123), dyn: [['db']] }
    },

    /* ---------- BİSEPS ---------- */
    preacher_machine: {
      n: 'Preacher curl makinesi', en: 'machine preacher curl', g: 'biseps', eq: 'Makine', inc: 2.5, grip: 'Avuç yukarı',
      steps: ['Koltuğu, koltuk altın minderin üst kenarına oturacak şekilde ayarla.', 'Üst kolunun arkasını mindere tamamen yasla.', 'Avuçların yukarı bakarken kaldır, üstte 1 saniye sık.', 'Kolun neredeyse düzleşene kadar 3 saniyede indir.'],
      tips: ['En çok gelişim yavaş indirişte ve alttaki gerilmede.', 'Bileğin düz kalsın, içeri kıvrılmasın.', 'Barı parmak uçlarınla değil avucunla tut.'],
      errs: ['Alttayken aniden bırakmak, dirseği zorlar.', 'Omuzla ya da gövdeyle yardım etmek.', 'Yarım hareket yapmak.'],
      feel: 'Bisepsin alt kısmı, dirseğe yakın bölge.',
      fig: { v: 's', m: ['bi'], a: { h: [62, 112], t: -78, L: [0, 90], A: [42, 32] }, b: { A: [42, -88] },
        props: [['pad', 46, 121, 82, 121], ['post', 62, 125, 62, 148], ['pad', 76, 82, 100, 104], ['post', 92, 100, 92, 148], ['post', 46, 148, 116, 148]], dyn: [['pivot'], ['grip']] }
    },
    preacher_db: {
      n: 'Tek dumbbell preacher curl', en: 'one arm dumbbell preacher curl incline bench', g: 'biseps', eq: 'Dumbbell + sehpa', inc: 1, uni: 1, grip: 'Avuç yukarı',
      steps: ['Eğimli sehpanın arkasında dur.', 'Üst kolunun arkasını sırt minderine yasla.', 'Avucun yukarı bakarken kaldır.', 'Kolun neredeyse düzleşene kadar 3 saniyede indir. Sonra diğer kol.'],
      tips: ['Koltuk altın minderin üst kenarına otursun.', 'Zayıf kolunla başla, diğerini onunla eşitle.'],
      errs: ['Dirseği minderden kaldırmak.', 'Alttayken ağırlığı düşürmek.'],
      feel: 'Bisepsin alt kısmı.',
      fig: { v: 's', solo: 1, m: ['bi'], a: { h: [58, 81], t: -68, L: [90, 90], A: [50, 40] }, b: { A: [50, -80] },
        props: [['pad', 78, 54, 122, 106], ['pad', 128, 112, 150, 104], ['post', 124, 110, 124, 148], ['post', 100, 148, 156, 148]], dyn: [['db']] }
    },
    db_curl: {
      n: 'Ayakta dumbbell curl', en: 'standing dumbbell curl', g: 'biseps', eq: 'Dumbbell', inc: 1, grip: 'Avuç yukarı',
      steps: ['Dik dur, dirseklerin gövdenin yanında.', 'Kaldırırken avuçlarını yukarı çevir.', 'Üstte 1 saniye sık.', '3 saniyede tam aşağı indir.'],
      tips: ['Serçe parmağını yukarı çevirmeyi düşün.', 'Kürek kemiklerin geride, dirseğin sabit kalsın.'],
      errs: ['Belden sallanmak.', 'Dirseği öne kaydırmak.', 'Aşağıda yarım bırakmak.'],
      feel: 'Bisepsin tamamı.',
      fig: { v: 's', m: ['bi'], a: { ...STAND, A: [92, 84] }, b: { A: [88, -58] }, props: [], dyn: [['db']] }
    },
    incline_curl: {
      n: 'Eğimli dumbbell curl', en: 'incline dumbbell curl', g: 'biseps', eq: 'Dumbbell + sehpa', inc: 1, grip: 'Avuç yukarı',
      steps: ['Sehpayı 45-60 dereceye ayarla, sırtını yasla.', 'Kolların arkada, serbestçe sarksın.', 'Üst kolunu oynatmadan kaldır.', '3 saniyede tam uzayana kadar indir.'],
      tips: ['Ayakta yaptığından daha hafif al, biseps gergin başlar.', 'Omzun sehpadan ayrılmasın.', 'Altta 1 saniye gerilmeyi hisset.'],
      errs: ['Dirseği öne getirmek.', 'Başı öne kaldırmak.', 'Çok ağır alıp yarım yapmak.'],
      feel: 'Bisepsin üst ve dış kısmı.',
      fig: { v: 's', m: ['bi'], a: { h: [92, 112], t: -128, L: [4, 86], A: [90, 86] }, b: { A: [90, -52] },
        props: [['pad', 108, 121, 86, 121], ['pad', 84, 116, 54, 77], ['post', 96, 125, 96, 148], ['post', 62, 92, 62, 148], ['post', 54, 148, 106, 148]], dyn: [['db']] }
    },
    concentration_curl: {
      n: 'Konsantrasyon curl', en: 'concentration curl', g: 'biseps', eq: 'Dumbbell', inc: 1, uni: 1, grip: 'Avuç yukarı',
      steps: ['Otur, bacaklarını aç.', 'Dirseğini iç bacağına yasla.', 'Dumbbell\'ı omzuna doğru kaldır.', 'Yavaşça tam indir. Sonra diğer kol.'],
      tips: ['Üstte bisepsini bilerek sık.', 'Boştaki elini diğer dizine koy.'],
      errs: ['Bacağınla itmek.', 'Gövdeyle geriye yaslanmak.'],
      feel: 'Bisepsin tepe kısmı.',
      fig: { v: 's', solo: 1, m: ['bi'], a: { h: [66, 110], t: -48, L: [0, 88], A: [84, 84] }, b: { A: [84, -78] }, props: bench(44, 84, 119), dyn: [['db']] }
    },
    hammer_curl: {
      n: 'Hammer curl', en: 'dumbbell hammer curl', g: 'biseps', eq: 'Dumbbell', inc: 1, grip: 'Avuç içe',
      steps: ['Avuçların birbirine baksın, başparmak yukarıda.', 'Dirseklerin gövdende sabit kalsın.', 'Çekiç tutar gibi kaldır.', '3 saniyede indir.'],
      tips: ['Avucunu hareket boyunca hiç çevirme.', 'Dumbbell\'ı sıkıca kavra, ön kolun da çalışsın.'],
      errs: ['Sallanmak.', 'Dirseği öne götürmek.'],
      feel: 'Bisepsin dışı ve ön kolun üst kısmı.',
      fig: { v: 's', m: ['bi', 'fa'], a: { ...STAND, A: [92, 84] }, b: { A: [88, -58] }, props: [], dyn: [['dbn']] }
    },
    rope_hammer: {
      n: 'İple hammer curl', en: 'cable rope hammer curl', g: 'biseps', eq: 'Kablo', inc: 2.5, grip: 'Avuç içe',
      steps: ['Makarayı en alta al, ip tak.', 'Avuçların birbirine baksın.', 'Dirseğini sabit tutup kaldır.', 'Yavaşça indir.'],
      tips: ['Üstte ipin uçlarını hafifçe ayır.'],
      errs: ['Geriye yaslanmak.'],
      feel: 'Bisepsin dışı ve ön kol.',
      fig: { v: 's', m: ['bi', 'fa'], a: { h: [86, 78], t: -90, L: [90, 90], A: [90, 76] }, b: { A: [88, -54] }, props: [['post', 168, 20, 168, 148]], dyn: [['cable', 166, 142], ['dbn']] }
    },
    cable_curl: {
      n: 'Kablo curl', en: 'cable curl', g: 'biseps', eq: 'Kablo', inc: 2.5, grip: 'Avuç yukarı',
      steps: ['Makarayı en alta al, düz bar tak.', 'Bir adım geri çekil, dirseklerin yanında.', 'Barı göğsüne doğru kaldır, 1 saniye sık.', '3 saniyede indir.'],
      tips: ['Kablo sürekli gergin kalsın, ağırlıklar yere değmesin.', 'Son tekrarlarda bile dirseğin sabit olsun.'],
      errs: ['Geriye yaslanıp çekmek.', 'Omuzları öne düşürmek.'],
      feel: 'Bisepsin tamamı, hareket boyunca sabit gerilim.',
      fig: { v: 's', m: ['bi'], a: { h: [86, 78], t: -90, L: [90, 90], A: [90, 76] }, b: { A: [88, -54] }, props: [['post', 168, 20, 168, 148]], dyn: [['cable', 166, 142], ['grip']] }
    },

    /* ---------- BİLEK / ÖN KOL ---------- */
    wrist_curl: {
      n: 'Bilek curl', en: 'seated dumbbell wrist curl', g: 'bilek', eq: 'Dumbbell', inc: 1, grip: 'Avuç yukarı',
      steps: ['Otur, ön kolunu bacağının üstüne koy.', 'Bileğin dizinin ucundan dışarı taşsın, avucun yukarı baksın.', 'Dumbbell\'ı parmaklarına doğru yuvarla, bileğini aşağı bırak.', 'Parmaklarını kapat ve bileğini yukarı kıvır, 1 saniye sık.'],
      tips: ['Ön kolun bacağından hiç kalkmasın.', 'Küçük hareket ama tam hareket: en alta in, en üste çık.', 'Son tekrarlarda yanma normal, keskin ağrı değil.'],
      errs: ['Çok ağır alıp yarım yapmak.', 'Dirsekten kaldırmak.', 'Hızlı sallamak.'],
      feel: 'Ön kolunun iç kısmı.',
      fig: { v: 's', m: ['faf'], a: { h: [58, 112], t: -58, L: [0, 90], A: [98, 2], hn: 62 }, b: { hn: -58 }, big: 1, zoom: [92, 98, 1.7], props: bench(36, 76, 121), dyn: [['db']] }
    },
    behind_back_wrist: {
      n: 'Arkada bilek curl', en: 'behind the back wrist curl', g: 'bilek', eq: 'Dumbbell', inc: 2, grip: 'Avuç arkaya',
      steps: ['Dik dur, dumbbell\'ları kalçanın arkasında tut.', 'Avuçların arkaya baksın.', 'Bileklerini yukarı ve geriye kıvır.', 'Yavaşça parmaklarına doğru bırak.'],
      tips: ['Kolların düz kalsın, sadece bileğin oynasın.', 'Oturacak yer yoksa en pratik seçenek.'],
      errs: ['Dirsek bükmek.', 'Omuz silkmek.'],
      feel: 'Ön kolunun iç kısmı.',
      fig: { v: 's', m: ['fab'], a: { ...STAND, A: [108, 102], hn: 82 }, b: { hn: 178 }, big: 1, zoom: [90, 74, 1.7], props: [], dyn: [['db']] }
    },
    reverse_wrist_curl: {
      n: 'Ters bilek curl', en: 'seated reverse wrist curl dumbbell', g: 'bilek', eq: 'Dumbbell', inc: 1, grip: 'Avuç aşağı',
      steps: ['Bilek curl ile aynı pozisyon, bu kez avucun aşağı baksın.', 'Bileğini aşağı bırak.', 'Elinin üstünü tavana doğru kaldır, 1 saniye sık.', '3 saniyede indir.'],
      tips: ['Bilek curl\'de kullandığının yaklaşık yarısıyla başla.', 'Başparmağını da kapat, sıkı tut.'],
      errs: ['Ağır alıp ön kolu kaldırmak.', 'Yarım hareket.'],
      feel: 'Ön kolunun dış, üst kısmı.',
      fig: { v: 's', m: ['fae'], a: { h: [58, 112], t: -58, L: [0, 90], A: [98, 2], hn: 60 }, b: { hn: -42 }, big: 1, zoom: [92, 98, 1.7], props: bench(36, 76, 121), dyn: [['db']] }
    },
    reverse_curl: {
      n: 'Ters curl', en: 'dumbbell reverse curl', g: 'bilek', eq: 'Dumbbell', inc: 1, grip: 'Avuç aşağı',
      steps: ['Dik dur, avuçların aşağı baksın.', 'Dirseklerin gövdende sabit kalsın.', 'Elinin üstü yukarı bakarken kaldır.', '3 saniyede indir.'],
      tips: ['Bileğini düz tut, aşağı sarkmasın.', 'Normal curl\'den daha hafif al.'],
      errs: ['Bileği bükmek.', 'Sallanmak.'],
      feel: 'Ön kolunun üstü, dirseğe yakın kalın kas.',
      fig: { v: 's', m: ['fa'], a: { ...STAND, A: [92, 84] }, b: { A: [88, -50] }, props: [], dyn: [['db']] }
    },
    farmer_hold: {
      n: 'Farmer yürüyüşü', en: 'farmer walk dumbbell', g: 'bilek', eq: 'Dumbbell', inc: 2, sec: 1, lo: 30, hi: 45, grip: 'Avuç içe',
      steps: ['İki ağır dumbbell al, dik dur.', 'Omuzların geride, karnın sıkı.', 'Kısa adımlarla yürü ya da yer yoksa olduğun yerde tut.', 'Kavraman bozulmadan bırak.'],
      tips: ['Tekrar yerine saniye yaz.', 'Dumbbell\'ı ezmek ister gibi sık.'],
      errs: ['Omuzları düşürmek.', 'Yana yatmak.'],
      feel: 'Ön kol, kavrama ve üst sırt.',
      fig: { v: 's', m: ['faf'], tr: '-', a: { h: [100, 80], t: -90, A: [90, 88], L: [72, 92], L2: [104, 118] }, b: { L: [104, 118], L2: [72, 92] }, props: [['post', 20, 148, 180, 148]], dyn: [['dbh']] }
    }
  };

  const GROUPS = {
    onbacak: 'Ön bacak', arkabacak: 'Arka bacak', gogus: 'Göğüs', sirt: 'Sırt',
    omuz: 'Omuz', triceps: 'Triceps', biseps: 'Biseps', bilek: 'Bilek ve ön kol'
  };

  /* pool: tercih sırası. Elenen hareketin yerine listedeki sıradaki gelir. */
  const PROGRAM = {
    A: [
      { k: 'A1', t: 'Bacak', sets: 3, lo: 10, hi: 12, pool: ['leg_press', 'goblet_squat', 'leg_extension', 'split_squat'] },
      { k: 'A2', t: 'Göğüs', sets: 3, lo: 10, hi: 15, pool: ['pec_deck', 'chest_press_machine', 'cable_fly', 'db_fly', 'flat_db_press', 'pushup'] },
      { k: 'A3', t: 'Sırt', sets: 3, lo: 8, hi: 12, pool: ['lat_pulldown', 'machine_row', 'cable_row', 'db_row'] },
      { k: 'A4', t: 'Omuz', sets: 2, lo: 12, hi: 15, pool: ['lateral_raise', 'cable_lateral', 'machine_shoulder_press', 'db_shoulder_press'] },
      { k: 'A5', t: 'Biseps', sets: 3, lo: 8, hi: 12, pool: ['preacher_machine', 'preacher_db', 'db_curl', 'concentration_curl', 'cable_curl'] },
      { k: 'A6', t: 'Biseps', sets: 2, lo: 10, hi: 12, ramp: 1, pool: ['hammer_curl', 'rope_hammer', 'db_curl', 'concentration_curl'] },
      { k: 'A7', t: 'Bilek', sets: 3, lo: 12, hi: 20, ramp: 1, pair: 'A8', pool: ['wrist_curl', 'behind_back_wrist', 'farmer_hold'] },
      { k: 'A8', t: 'Bilek', sets: 2, lo: 12, hi: 20, ramp: 1, pair: 'A7', pool: ['reverse_wrist_curl', 'reverse_curl', 'farmer_hold'] }
    ],
    B: [
      { k: 'B1', t: 'Bacak', sets: 3, lo: 10, hi: 12, pool: ['seated_leg_curl', 'lying_leg_curl', 'db_rdl'] },
      { k: 'B2', t: 'Göğüs', sets: 3, lo: 8, hi: 12, pool: ['incline_db_press', 'chest_press_machine', 'flat_db_press', 'pec_deck', 'cable_fly', 'pushup'] },
      { k: 'B3', t: 'Sırt', sets: 3, lo: 8, hi: 12, pool: ['cable_row', 'machine_row', 'db_row', 'lat_pulldown'] },
      { k: 'B4', t: 'Omuz', sets: 2, lo: 8, hi: 12, pool: ['db_shoulder_press', 'machine_shoulder_press', 'lateral_raise', 'cable_lateral'] },
      { k: 'B5', t: 'Biseps', sets: 3, lo: 8, hi: 12, pool: ['incline_curl', 'db_curl', 'concentration_curl', 'preacher_db', 'cable_curl'] },
      { k: 'B6', t: 'Triceps', sets: 2, lo: 10, hi: 15, pair: 'B7', pool: ['triceps_pushdown', 'overhead_ext'] },
      { k: 'B7', t: 'Biseps', sets: 2, lo: 10, hi: 15, ramp: 1, pair: 'B6', pool: ['cable_curl', 'db_curl', 'hammer_curl', 'concentration_curl'] },
      { k: 'B8', t: 'Bilek', sets: 2, lo: 10, hi: 15, ramp: 1, pair: 'B9', pool: ['reverse_curl', 'reverse_wrist_curl', 'farmer_hold'] },
      { k: 'B9', t: 'Bilek', sets: 2, lo: 12, hi: 20, ramp: 1, pair: 'B8', pool: ['wrist_curl', 'behind_back_wrist', 'farmer_hold'] }
    ]
  };

  window.GYM = { EX, GROUPS, PROGRAM };
})();

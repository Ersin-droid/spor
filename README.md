# Full Body

iPhone ana ekranına eklenen, internetsiz çalışan full body antrenman uygulaması. Kayıtlar yalnızca telefonda durur.

- `app/`: uygulama
- `takvim/`: hatırlatıcı dosyaları (`python tools/build.py` ile üretilir)
- `app/` içinde bir dosya değişince `app/sw.js` içindeki `VERSION` artırılmalı
- `app/coach.js`: kurallarla çalışan program yorumcusu, testi `tools/coach-test.js`

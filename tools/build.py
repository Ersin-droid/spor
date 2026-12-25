"""Takvim dosyalarını (takvim/*.ics) ve uygulama ikonlarını üretir. Çalıştırma: python tools/build.py"""
from datetime import date, timedelta
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
BASE = date(2026, 12, 25)  # app.js içindeki BASE ile aynı olmalı


def ics(name, first, rule, hhmm):
    start = f"{first:%Y%m%d}T{hhmm}00"
    lines = [
        "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Full Body//TR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
        "BEGIN:VEVENT", f"UID:{name}@fullbody.app", "DTSTAMP:20261225T000000Z",
        f"DTSTART:{start}", "DURATION:PT1H", f"RRULE:{rule}",
        "SUMMARY:Spor zamanı", "DESCRIPTION:Full body antrenman günü. Uygulamayı aç ve başla.",
        "TRANSP:TRANSPARENT",
        "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Spor zamanı", "TRIGGER:PT0S", "END:VALARM",
        "END:VEVENT", "END:VCALENDAR", "",
    ]
    (ROOT / "takvim" / f"{name}.ics").write_bytes("\r\n".join(lines).encode("utf-8"))


def calendars():
    out = ROOT / "takvim"
    out.mkdir(exist_ok=True)
    for m in range(360, 1411, 30):
        t = f"{m // 60:02d}{m % 60:02d}"
        for n in (2, 3):
            for p in range(n):
                ics(f"g{n}-{p}-{t}", BASE + timedelta(days=p), f"FREQ=DAILY;INTERVAL={n}", t)
        ics(f"pcc-{t}", date(2026, 12, 25), "FREQ=WEEKLY;BYDAY=MO,WE,FR", t)
        ics(f"scp-{t}", date(2026, 12, 26), "FREQ=WEEKLY;BYDAY=TU,TH,SA", t)


def icon(size, pad):
    s = 1024
    im = Image.new("RGB", (s, s), "#ffc933")
    d = ImageDraw.Draw(im)
    k = 1 - pad
    ink = "#171c1f"

    def box(x, y, w, h, r):
        cx, cy = s / 2 + x * k, s / 2 + y * k
        d.rounded_rectangle((cx - w * k / 2, cy - h * k / 2, cx + w * k / 2, cy + h * k / 2), r * k, fill=ink)

    box(0, 0, 760, 84, 42)
    for side in (-1, 1):
        box(side * 205, 0, 116, 520, 48)
        box(side * 325, 0, 88, 360, 40)
    return im.resize((size, size), Image.LANCZOS)


def icons():
    out = ROOT / "app" / "icons"
    out.mkdir(parents=True, exist_ok=True)
    for size in (180, 192, 512):
        icon(size, 0.08).save(out / f"icon-{size}.png", optimize=True)
    icon(512, 0.28).save(out / "maskable-512.png", optimize=True)


if __name__ == "__main__":
    calendars()
    icons()

#!/usr/bin/env python3
"""
МЕТАЛ КАРДБОТ: ОХОТНИКИ ЗА КАРТАМИ — медиа-пайплайн.

Берёт ВСЕ файлы из `images/` и генерирует лёгкие веб-ассеты в `public/media/`
плюс манифест `public/media/manifest.json`, который игра читает автоматически.

Форматы:
  * art/<slug>.webp        — крупный карточный арт (до 1100 px)
  * avatar/<slug>.webp     — умный квадратный кроп для кружков и иконок
  * anim/<slug>.webp       — анимированный WebP (основной формат, лёгкий)
  * anim/<slug>.gif        — реальный GIF-фолбэк (как просил заказчик)
  * anim-sm/<slug>.gif|webp— мини-анимация для списков (140 px)
  * poster/*.webp          — постеры, обложки
  * faces/face-XX.webp     — 18 чиби-голов из листа MC1.jpg

Исходники в `images/` не изменяются и не удаляются.
Запуск:  npm run media   (или python3 scripts/build_media.py)
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

try:
    from PIL import Image, ImageSequence
except ImportError:  # pragma: no cover
    sys.exit("Нужен Pillow:  pip install pillow")

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "images"
OUT = ROOT / "public" / "media"

# ---------------------------------------------------------------------------
# Карта исходников → slug персонажа (в игре имена берутся из src/data/roster.ts)
# ---------------------------------------------------------------------------
CHAR_ART = {
    "MC3 Блю Коп.jpg": "bluecop",
    "MC4 Блейон.jpg": "blayon",
    "MC5 Фантом Хорнет.jpg": "hornet",
    "MC6 Маслхайд.jpg": "muscle",
    "MC7 Knight.jpg": "guardy",
    "MC8 Бласттрейн.jpg": "blastrain",
    "MC2.jpg": "heavyiron",
    "MC9 Metal Cardbot W.jpg": "heavyiron-2",
}

CHAR_ANIM = {
    "Blue cop - metal-cardbot-mcb.gif": "bluecop",
    "metal-cardbot-mcb 2.gif": "shadowx",
    "metal-cardbot-mcb 6.gif": "phoenix",
    "metal-cardbot-mcb 7.gif": "buffalo",
    "metal-cardbot-mcb 9.gif": "redblitz",
    "metal-cardbot-mcb 10.gif": "dexter",
    "metal-cardbot-mecha 3.gif": "ambler",
    "metal-cardbot-mecha 4.gif": "muscle",
    "metal-cardbot-mecha 5.gif": "heavyiron",
    "metal-cardbot-mecha 8.gif": "ambler-2",
}

POSTERS = {
    "Intro screen.jpg": "intro",
    "Intro screen 2.jpg": "intro2",
    "MC1.jpg": "faces",
}

GIF_SIZE = 340
GIF_SM = 140
GIF_COLORS = 30
WEBP_SIZE = 380
WEBP_QUALITY = 68
CLIP_SEC = 2.6          # длина зацикленного клипа
FPS = 14
ART_MAX = 1100
AVATAR = 320


def clear_meta(img: Image.Image) -> Image.Image:
    """Копия без EXIF/ICC — заметно уменьшает вес и убирает артефакты."""
    clean = Image.new(img.mode, img.size)
    clean.putdata(list(img.getdata()))
    return clean


def save_webp(img: Image.Image, path: Path, quality: int = 88) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    clear_meta(img.convert("RGB")).save(path, "WEBP", quality=quality, method=4)


def rel(p: Path) -> str:
    return "/" + str(p.relative_to(ROOT / "public")).replace("\\", "/")


# ---------------------------------------------------------------------------
# 1. Статичные арты + аватары
# ---------------------------------------------------------------------------
def build_art() -> dict[str, dict]:
    out: dict[str, dict] = {}
    for name, slug in CHAR_ART.items():
        src = SRC / name
        if not src.exists():
            print("  !! нет файла", name)
            continue
        im = Image.open(src).convert("RGB")
        art = im.copy()
        art.thumbnail((ART_MAX, ART_MAX), Image.LANCZOS)
        save_webp(art, OUT / "art" / f"{slug}.webp", 90)

        w, h = im.size
        side = min(w, h)
        # портреты — акцент на верх (голова), пейзажи — по центру
        top = int((h - side) * 0.06) if h > w else (h - side) // 2
        left = (w - side) // 2
        sq = im.crop((left, top, left + side, top + side)).resize((AVATAR, AVATAR), Image.LANCZOS)
        save_webp(sq, OUT / "avatar" / f"{slug}.webp", 86)
        out[slug] = {
            "art": rel(OUT / "art" / f"{slug}.webp"),
            "avatar": rel(OUT / "avatar" / f"{slug}.webp"),
            "source": f"/images/{name}",
        }
        print(f"  art  {slug:12s} {art.size}")
    return out


def avatar_from_gif(name: str, slug: str) -> None:
    src = SRC / name
    if not src.exists():
        return
    gif = Image.open(src)
    n = getattr(gif, "n_frames", 1)
    gif.seek(int(n * 0.35))
    im = gif.convert("RGB").resize((AVATAR, AVATAR), Image.LANCZOS)
    save_webp(im, OUT / "avatar" / f"{slug}.webp", 86)


# ---------------------------------------------------------------------------
# 2. Клип из GIF: фиксированная длина, 14 fps — для лёгких webp/gif
# ---------------------------------------------------------------------------
def clip_frames(gif: Image.Image) -> list[Image.Image]:
    n = getattr(gif, "n_frames", 1)
    durs = []
    for fr in ImageSequence.Iterator(gif):
        durs.append(fr.info.get("duration", 40) or 40)
    avg = sum(durs) / max(1, len(durs))
    step = max(1, round(avg / (1000 / FPS)))
    want = int(CLIP_SEC * FPS)
    # стартуем чуть дальше начала — там обычно уже «танец», а не заставка
    start = int(n * 0.18)
    frames, idx = [], start
    while len(frames) < want and idx < n:
        gif.seek(idx)
        frames.append(gif.convert("RGB").resize((WEBP_SIZE, WEBP_SIZE), Image.LANCZOS))
        idx += step
    if not frames:
        gif.seek(0)
        frames = [gif.convert("RGB").resize((WEBP_SIZE, WEBP_SIZE), Image.LANCZOS)]
    return frames


ART_FROM_GIF = {
    "redblitz", "phoenix", "buffalo", "dexter", "shadowx", "ambler",
}


def build_art_from_gif(slug: str, gif_path: Path, dest: Path) -> None:
    """Для героев без статичного арта — берём самый удачный кадр GIF."""
    gif = Image.open(gif_path)
    n = getattr(gif, "n_frames", 1)
    best = None
    # кадр ближе к «груди» персонажа + апскейл до карточного размера
    for frac in (0.3, 0.45, 0.6, 0.2, 0.75):
        gif.seek(int(n * frac))
        fr = gif.convert("RGB")
        best = fr
        break
    art = best.resize((760, 760), Image.LANCZOS)
    save_webp(art, dest, 88)


def build_anims() -> dict[str, dict]:
    out: dict[str, dict] = {}
    for name, slug in CHAR_ANIM.items():
        src = SRC / name
        if not src.exists():
            print("  !! нет файла", name)
            continue
        frames = clip_frames(Image.open(src))

        webp_path = OUT / "anim" / f"{slug}.webp"
        webp_path.parent.mkdir(parents=True, exist_ok=True)
        clear_meta(frames[0]).save(
            webp_path, "WEBP", save_all=True,
            append_images=[clear_meta(f) for f in frames[1:]],
            duration=int(1000 / FPS), loop=0, quality=WEBP_QUALITY, method=4,
        )

        gif_frames = [f.resize((GIF_SIZE, GIF_SIZE), Image.LANCZOS).quantize(
            colors=GIF_COLORS, method=Image.MEDIANCUT, dither=Image.NONE) for f in frames]
        gif_path = OUT / "anim" / f"{slug}.gif"
        gif_frames[0].save(gif_path, save_all=True, append_images=gif_frames[1:],
                           duration=int(1000 / FPS), loop=0, optimize=True, disposal=2)

        sm_frames = [f.resize((GIF_SM, GIF_SM), Image.LANCZOS).quantize(
            colors=24, method=Image.MEDIANCUT, dither=Image.NONE) for f in frames]
        sm_gif = OUT / "anim-sm" / f"{slug}.gif"
        sm_gif.parent.mkdir(parents=True, exist_ok=True)
        sm_frames[0].save(sm_gif, save_all=True, append_images=sm_frames[1:],
                          duration=int(1000 / FPS), loop=0, optimize=True, disposal=2)

        clear_meta(frames[0].resize((GIF_SM, GIF_SM), Image.LANCZOS)).save(
            OUT / "anim-sm" / f"{slug}.webp", "WEBP", quality=70, method=4)

        avatar_from_gif(name, slug)
        art_path = OUT / "art" / f"{slug}.webp"
        if slug in ART_FROM_GIF and not art_path.exists():
            build_art_from_gif(slug, src, art_path)
            print(f"  art* {slug:12s} (кадр GIF)")
        out[slug] = {
            "anim": rel(webp_path),
            "gif": rel(gif_path),
            "animSmall": rel(sm_gif),
            "art": rel(art_path) if art_path.exists() else None,
            "avatar": rel(OUT / "avatar" / f"{slug}.webp"),
            "source": f"/images/{name}",
            "frames": len(frames),
        }
        print(f"  anim {slug:12s} webp {webp_path.stat().st_size // 1024} kB · "
              f"gif {gif_path.stat().st_size // 1024} kB")
    return out


# ---------------------------------------------------------------------------
# 3. Постеры и лист чиби-голов
# ---------------------------------------------------------------------------
def build_posters() -> dict[str, str]:
    out = {}
    for name, slug in POSTERS.items():
        src = SRC / name
        if not src.exists():
            continue
        im = Image.open(src).convert("RGB")
        if slug == "faces":
            im.thumbnail((900, 1600), Image.LANCZOS)
        else:
            im.thumbnail((1900, 1900), Image.LANCZOS)
        p = OUT / "poster" / f"{slug}.webp"
        save_webp(im, p, 86)
        out[slug] = rel(p)
        print(f"  poster {slug:8s} {im.size} {p.stat().st_size // 1024} kB")

    faces = SRC / "MC1.jpg"
    if faces.exists():
        im = Image.open(faces).convert("RGB")
        w, h = im.size
        for r in range(6):
            for c in range(3):
                x0, x1 = int(w * c / 3), int(w * (c + 1) / 3)
                y0, y1 = int(h * r / 6), int(h * (r + 1) / 6)
                dx, dy = int((x1 - x0) * 0.06), int((y1 - y0) * 0.06)
                cell = im.crop((x0 + dx, y0 + dy, x1 - dx, y1 - dy)).resize((160, 160), Image.LANCZOS)
                save_webp(cell, OUT / "faces" / f"face-{r * 3 + c + 1:02d}.webp", 84)
        print("  faces  18 медальонов")
    return out


# ---------------------------------------------------------------------------
# 4. Авто-обнаружение всех исходников (чтобы ни один файл не потерялся)
# ---------------------------------------------------------------------------
def scan_sources() -> list[dict]:
    known = set(CHAR_ART) | set(CHAR_ANIM) | set(POSTERS)
    found = []
    for p in sorted(SRC.iterdir()):
        if p.suffix.lower() not in {".png", ".jpg", ".jpeg", ".webp", ".gif"}:
            continue
        found.append({
            "file": p.name,
            "url": f"/images/{p.name}",
            "known": p.name in known,
            "kind": "anim" if p.suffix.lower() == ".gif" else "art",
        })
    return found


def main() -> None:
    if not SRC.exists():
        sys.exit("Нет папки images/")
    (OUT).mkdir(parents=True, exist_ok=True)
    print("→ Статичные арты и аватары")
    arts = build_art()
    print("→ Анимации (webp + gif + мини)")
    anims = build_anims()
    print("→ Постеры")
    posters = build_posters()

    manifest = {
        "generatedAt": __import__("datetime").datetime.utcnow().isoformat() + "Z",
        "arts": arts,
        "anims": anims,
        "posters": posters,
        "sources": scan_sources(),
    }
    mpath = OUT / "manifest.json"
    mpath.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")

    size = sum(f.stat().st_size for f in OUT.rglob("*") if f.is_file())
    print(f"\nГотово: {mpath.relative_to(ROOT)} · public/media = {size / 1024 / 1024:.1f} MB")
    print(f"Исходников найдено: {len(manifest['sources'])} "
          f"(из них вне ручной карты: {sum(1 for s in manifest['sources'] if not s['known'])})")


if __name__ == "__main__":
    main()

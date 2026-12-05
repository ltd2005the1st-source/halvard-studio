#!/usr/bin/env python3
"""Re-export site photos from the original PNGs.

For every derivative in public/photos and public/materials it finds the lowest
quality setting whose result still scores SSIM >= TARGET against the original
(resized with Lanczos to the same width), so smooth images stay small and
textured ones get the bits they need. Derivatives that already pass are left
alone. Needs Pillow with AVIF + WebP support and numpy.

  python3 scripts/reexport-photos.py <photos-dir> <materials-dir> [--dry]

<photos-dir> holds 01..34 *.png (numbered as in src/lib/photos.ts) and
<materials-dir> holds 35..50 *.png (see MATERIALS below).
"""
import glob, io, os, re, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PUB = os.path.join(ROOT, 'public')
TARGET = 0.96
MATERIALS = dict(zip(range(35, 51), ['oak', 'lime', 'concrete', 'granite', 'larch', 'linen', 'ash', 'brick-old', 'concrete-polished', 'zinc', 'steel', 'glass', 'felt', 'lino', 'pine', 'brick']))
QUALITY = {'avif': range(50, 91, 4), 'webp': range(72, 96, 3)}


def lum(im): return np.asarray(im.convert('L'), dtype=np.float64)


def box(a, k=8):
    c = np.cumsum(np.cumsum(np.pad(a, ((1, 0), (1, 0))), 0), 1)
    return (c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]) / (k * k)


def ssim(a, b):
    mx, my = box(a), box(b); vx = box(a * a) - mx ** 2; vy = box(b * b) - my ** 2; cv = box(a * b) - mx * my
    return float((((2 * mx * my + 6.5025) * (2 * cv + 58.5225)) / ((mx ** 2 + my ** 2 + 6.5025) * (vx + vy + 58.5225))).mean())


def encode(img, ext, q):
    b = io.BytesIO()
    if ext == 'avif': img.save(b, 'AVIF', quality=q, speed=4)
    else: img.save(b, 'WEBP', quality=q, method=6)
    return b.getvalue()


def score(img, data):
    return ssim(lum(img), lum(Image.open(io.BytesIO(data))))


def job(args):
    src, path, dry = args
    ext = path.rsplit('.', 1)[1]
    cur = Image.open(path); size = cur.size
    s = Image.open(src).convert('RGB')
    ref = s.resize(size, Image.LANCZOS) if s.size != size else s
    before = (os.path.getsize(path), score(ref, open(path, 'rb').read()))
    if before[1] >= TARGET: return (os.path.relpath(path, PUB), before, before, None)
    best = None
    for q in QUALITY[ext]:
        data = encode(ref, ext, q); sc = score(ref, data)
        best = (data, q, sc)
        if sc >= TARGET: break
    if not dry: open(path, 'wb').write(best[0])
    return (os.path.relpath(path, PUB), before, (len(best[0]), best[2]), best[1])


def main():
    photos_dir, mats_dir = sys.argv[1], sys.argv[2]; dry = '--dry' in sys.argv
    src = {int(os.path.basename(f).split('.')[0]): f for f in glob.glob(os.path.join(photos_dir, '**', '*.png'), recursive=True) + glob.glob(os.path.join(mats_dir, '**', '*.png'), recursive=True)}
    ids = [m[1] for m in re.finditer(r"^  \"(?:.+?)\": \['([a-z-]+)'", open(os.path.join(ROOT, 'src/lib/photos.ts')).read(), re.M)]
    jobs = []
    for n, i in enumerate(ids, 1):
        jobs += [(src[n], p, dry) for p in sorted(glob.glob(os.path.join(PUB, 'photos', i + '-*'))) if re.search(r'-\d+\.(avif|webp)$', p)]
    for n, m in MATERIALS.items():
        jobs += [(src[n], p, dry) for p in sorted(glob.glob(os.path.join(PUB, 'materials', m + '.*'))) if p.endswith(('.avif', '.webp'))]
    with ProcessPoolExecutor() as ex:
        for name, b, a, q in ex.map(job, jobs):
            print(f"{name}\t{b[0] // 1024}\t{b[1]:.3f}\t{a[0] // 1024}\t{a[1]:.3f}\t{q if q else 'kept'}", flush=True)


if __name__ == '__main__':
    main()

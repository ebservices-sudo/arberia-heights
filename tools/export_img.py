"""Export a photo to AVIF + WebP at several widths: name-<w>.avif / .webp, plus a JPEG fallback at the middle width."""
import sys
from PIL import Image
src, name = sys.argv[1], sys.argv[2]
widths = [int(w) for w in sys.argv[3].split(',')]
crop = sys.argv[4] if len(sys.argv) > 4 else None
im = Image.open(src).convert('RGB')
if crop:
    x, y, w, h = map(int, crop.split(','))
    im = im.crop((x, y, x + w, y + h))
for w in widths:
    if w > im.width: w = im.width
    h = round(im.height * w / im.width)
    r = im.resize((w, h), Image.LANCZOS)
    r.save(f'{name}-{w}.webp', 'WEBP', quality=86, method=6)
    r.save(f'{name}-{w}.avif', 'AVIF', quality=66, speed=4)
mid = widths[len(widths) // 2]
im.resize((mid, round(im.height * mid / im.width)), Image.LANCZOS).save(f'{name}-{mid}.jpg', 'JPEG', quality=86, optimize=True, progressive=True)
print(name, im.size)

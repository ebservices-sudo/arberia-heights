"""Even out the background of a photoreal apartment render so every render sits on the same tone as the page.
Usage: python3 tools/render_bg.py in.png out.png  (scales each channel so the corner colour becomes #ECE9E3)"""
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB'); w, h = im.size
pts = [(12, 12), (w - 12, 12), (12, h - 12), (w - 12, h - 12), (w // 2, 12)]
px = sorted([im.getpixel(p) for p in pts], key=sum)[1:-1]          # drop the darkest/lightest corner
bg = [sum(c[i] for c in px) / len(px) for i in range(3)]
target = (236, 233, 227)
bands = [b.point(lambda v, g=target[i] / bg[i]: min(255, round(v * g))) for i, b in enumerate(im.split())]
Image.merge('RGB', bands).save(sys.argv[2])
print(sys.argv[2], [round(v) for v in bg])

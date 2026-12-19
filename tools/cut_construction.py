"""Cut a construction photo back to a given floor: replace the structure above `cut`
with fitted sky, put the top formwork/rebar strip back on the new top slab, keep the
yellow cranes. Optional `band`: copy rows [b0,b1) onto [t0,t0+b1-b0) inside the tower."""
import sys, json
import numpy as np
from PIL import Image

src, out, cfg = sys.argv[1], sys.argv[2], json.loads(sys.argv[3])
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float64)
orig = im.copy()
H, W, _ = im.shape
x0, x1, cut = cfg['x0'], cfg['x1'], cfg['cut']
s0, s1 = cfg['strip']

r, g, b = orig[..., 0], orig[..., 1], orig[..., 2]
yellow = (r > 120) & (r - b > 60) & (g > 70) & (g - b > 25)
# sky fit on bright, low-saturation-ish blue pixels in the upper part, away from cranes
ys, xs = np.mgrid[0:int(cfg.get('skyrows', 800)):4, 0:W:4]
p = orig[ys, xs]
bright = p.sum(-1) > 450
notyellow = ~yellow[ys, xs]
away = (xs < x0 - 60) | (xs > x1 + 60)
sel = bright & notyellow & away
X = xs[sel] / W; Y = ys[sel] / H
A = np.stack([np.ones_like(X), X, X**2, Y, Y**2, X * Y], 1)
coef = [np.linalg.lstsq(A, p[..., c][sel], rcond=None)[0] for c in range(3)]
gy, gx = np.mgrid[0:H, 0:W].astype(np.float64)
B = np.stack([np.ones_like(gx), gx / W, (gx / W) ** 2, gy / H, (gy / H) ** 2, gx * gy / W / H], -1)
sky = np.stack([B @ coef[c] for c in range(3)], -1)

if 'band' in cfg:
    b0, b1, t0 = cfg['band']
    im[t0:t0 + (b1 - b0), x0:x1] = orig[b0:b1, x0:x1]

# replace the tower above the cut with sky (soft 2px edge at the sides)
reg = np.zeros((H, W)); reg[:cut, x0:x1] = 1
im = im * (1 - reg[..., None]) + sky * reg[..., None]
# put the top strip (formwork / rebar) back on the new top slab; only its non-sky pixels
sh = s1 - s0
strip = orig[s0:s1, x0:x1]
sdiff = np.abs(strip - sky[s0:s1, x0:x1]).sum(-1)
a = np.clip((sdiff - 25) / 30, 0, 1)[..., None]
dst = im[cut - sh:cut, x0:x1]
im[cut - sh:cut, x0:x1] = strip * a + dst * (1 - a)
# cranes back on top
ym = np.zeros_like(yellow)
for kx0, ky0, kx1, ky1 in cfg.get('keep', []):
    ym[ky0:ky1, kx0:kx1] = yellow[ky0:ky1, kx0:kx1]
ym[cut:] = False
im[ym] = orig[ym]
rng = np.random.default_rng(3)
im[:cut] += rng.normal(0, 0.8, im[:cut].shape)
Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).save(out)
print('ok', out)

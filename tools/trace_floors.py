"""Trace one polygon per floor from the hero photo's silhouette.
Floor k sits between slab lines k-1 and k:  y_k = BASE - k * P."""
import json, sys
import numpy as np
from PIL import Image

src = sys.argv[1]
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float64)
H, W, _ = im.shape
P, BASE = 63.4, 1357.0
X0, X1 = 1150, 1900

ys, xs = np.mgrid[0:880:5, 0:W:5]
sel = ((xs < 1120) | (xs > 1930))
X = xs[sel] / W; Y = ys[sel] / H
A = np.stack([np.ones_like(X), X, X**2, Y, Y**2, X * Y], 1)
coef = [np.linalg.lstsq(A, im[ys, xs][..., c][sel], rcond=None)[0] for c in range(3)]
gy, gx = np.mgrid[0:H, X0:X1].astype(np.float64)
B = np.stack([np.ones_like(gx), gx / W, (gx / W) ** 2, gy / H, (gy / H) ** 2, gx * gy / W / H], -1)
sky = np.stack([B @ coef[c] for c in range(3)], -1)
diff = np.abs(im[:, X0:X1] - sky).sum(-1)
mask = diff > 30

def extents(y):
    row = mask[int(round(y))]
    idx = np.where(row)[0]
    if len(idx) < 20: return None
    # longest run that contains the tower centre (x ~ 1500)
    c = 1500 - X0
    # walk outwards from centre allowing small gaps (railing glass)
    l = c
    gap = 0
    while l > 0:
        if row[l - 1]: gap = 0
        else: gap += 1
        if gap > 6: break
        l -= 1
    r = c; gap = 0
    while r < len(row) - 1:
        if row[r + 1]: gap = 0
        else: gap += 1
        if gap > 6: break
        r += 1
    return (X0 + l + 6 if not row[l] else X0 + l, X0 + r - 6 if not row[r] else X0 + r)

def floor_profile(k, src_k=None):
    """returns list of (y, xl, xr) for floor k, optionally sampled from floor src_k's band"""
    sk = src_k or k
    yt, yb = BASE - k * P, BASE - (k - 1) * P
    syt = BASE - sk * P
    pts = []
    n = 22
    for i in range(n + 1):
        t = i / n
        y = yt + t * (yb - yt)
        sy = syt + t * P
        e = extents(min(max(sy, 0), H - 1))
        # the tower is a prism: clamp stray samples to the facade band
        xl = min(max(e[0], 1226), 1246); xr = min(max(e[1], 1764), 1790)
        pts.append((y, xl, xr))
    return pts

def simplify(pts, tol=1.2):
    # Ramer-Douglas-Peucker
    if len(pts) < 3: return pts
    a, b = np.array(pts[0]), np.array(pts[-1])
    ab = b - a; L = np.hypot(*ab) or 1
    d = [abs(ab[0] * (p[1] - a[1]) - ab[1] * (p[0] - a[0])) / L for p in pts[1:-1]]
    i = int(np.argmax(d))
    if d[i] > tol:
        return simplify(pts[:i + 2], tol)[:-1] + simplify(pts[i + 1:], tol)
    return [pts[0], pts[-1]]

floors = []
for k in range(1, 17):
    # floors 1-6 have hills/buildings behind them: borrow the silhouette of the same
    # facade position from floor k+6 (the tower is a straight prism)
    src_k = k + 7 if k <= 6 else None
    prof = floor_profile(k, src_k)
    left = [(xl, y) for y, xl, xr in prof]
    right = [(xr, y) for y, xl, xr in prof][::-1]
    poly = simplify(left) + simplify(right)
    floors.append({'floor': k, 'points': ' '.join('%d,%d' % (round(x), round(y)) for x, y in poly)})
print(json.dumps({'width': W, 'height': H, 'floors': floors}))

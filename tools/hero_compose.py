"""Add one typical floor to the hero photo and extend the sky upward.
The source is a straight-on photo with straight verticals, so repeating one
floor period (63 px) is seamless. Sky is rebuilt as a smooth fitted gradient."""
import sys
import numpy as np
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float64)
H, W, _ = im.shape
P = 63          # one floor period in px (measured 63.4)
Y0 = 381        # insert the copy at this row (sky on both sides)
E = 200         # extra sky rows on top
BOTTOM = 1330   # crop the empty road below this row

# --- sky model: colour = f(x, y), quadratic in x, linear+quadratic in y, fitted on clear sky
ys, xs = np.mgrid[0:720:6, 0:W:6]
samp = im[ys, xs]
sel = ((xs < 1150) | (xs > 1900)) & (ys < 700)
# drop pixels that are not sky (left buildings start ~y 740)
X = xs[sel] / W; Y = ys[sel] / H
A = np.stack([np.ones_like(X), X, X**2, Y, Y**2, X * Y], 1)
coef = [np.linalg.lstsq(A, samp[..., c][sel], rcond=None)[0] for c in range(3)]
def sky(yy, xx):
    Xn = xx / W; Yn = yy / H
    B = np.stack([np.ones_like(Xn), Xn, Xn**2, Yn, Yn**2, Xn * Yn], -1)
    return np.stack([B @ coef[c] for c in range(3)], -1)

gy, gx = np.mgrid[0:H, 0:W].astype(np.float64)
skyo = sky(gy, gx)
diff = np.abs(im - skyo).sum(-1)
alpha = np.clip((diff - 14) / 22, 0, 1)            # 1 = building, 0 = sky
# grow the building mask by 1px to keep edge pixels
a2 = alpha.copy()
for dy, dx in [(0,1),(0,-1),(1,0),(-1,0)]:
    a2 = np.maximum(a2, np.roll(np.roll(alpha, dy, 0), dx, 1) * 0.85)
alpha = a2
alpha[700:] = 1.0                                   # below the hill line keep the original
# blend band 640..700 so the fitted sky meets the original sky smoothly
ramp = np.clip((np.arange(H) - 640) / 60, 0, 1)[:, None]
alpha = np.maximum(alpha, ramp)

clean = im * alpha[..., None] + skyo * (1 - alpha[..., None])

# --- assemble: [new sky E] + [rows 0..Y0) + [copy of Y0..Y0+P) + [rows Y0..BOTTOM)
top = clean[:Y0]; band = clean[Y0:Y0 + P]; rest = clean[Y0:BOTTOM]
body = np.concatenate([top, band, rest], 0)
# rows in `top` and `band` are now P rows higher than their true sky position; rebuild their sky
nT = Y0 + P
gyy, gxx = np.mgrid[0:nT, 0:W].astype(np.float64)
true_y = gyy - P                                     # sky position continuing the original gradient
a_top = np.concatenate([alpha[:Y0], alpha[Y0:Y0 + P]], 0)
sky_top = sky(true_y, gxx)
body[:nT] = body[:nT] * a_top[..., None] + sky_top * (1 - a_top[..., None]) if False else \
    np.concatenate([im[:Y0], im[Y0:Y0 + P]], 0) * a_top[..., None] + sky_top * (1 - a_top[..., None])
ey, ex = np.mgrid[0:E, 0:W].astype(np.float64)
ext = sky(ey - E - P, ex)
final = np.concatenate([ext, body], 0)
# whisper of grain so the rebuilt sky matches the photo
rng = np.random.default_rng(7)
final += rng.normal(0, 0.9, final.shape)
Image.fromarray(np.clip(final, 0, 255).astype(np.uint8)).save(out)
print('saved', out, final.shape)

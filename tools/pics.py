# python tools/pics.py [NAME ...] : makes the pictures of the website (web/img) in AVIF and WebP and the list web/img/pics.json (widths, shape, colour while loading)
# Sources: the finished pictures of the 3D (tour/3d) and the large interior renders (../Arberia3D/renders)
import os, sys, json, glob
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
OUT = 'web/img/'; T = 'tour/3d/'; R = '../Arberia3D/renders/'; OLD = 'web/img/'
def floor():
    f = Image.open(T + 'fl/shot/w/C0_night.webp').convert('RGBA'); b = Image.open(T + 'fl/shot/w/14-0_night.webp').convert('RGB')
    w = round(b.width * f.height / b.height); b = b.resize((w, f.height), Image.LANCZOS); x = (w - f.width) // 2; b = b.crop((x, 0, x + f.width, f.height)); b.paste(f, (0, 0), f); return b
def crop(p, x0, y0, x1, y1):
    i = Image.open(p).convert('RGB'); return i.crop((round(x0 * i.width), round(y0 * i.height), round(x1 * i.width), round(y1 * i.height)))
full = lambda p: crop(p, 0, 0, 1, 1)
def slim(p, mid, ratio):  # upright part of a wide picture, mid = where its middle is
    i = Image.open(p); w = i.height * ratio / i.width; x = min(max(mid - w / 2, 0), 1 - w); return crop(p, x, 0, x + w, 1)
SETS = {
    'hero-w': (lambda: full(T + 'tower/s/000.webp'), [1280, 1920, 2560, 3840]),
    'hero-q': (lambda: crop(T + 'tower/s/000.webp', 1159 / 3840, 0, 3319 / 3840, 1), [720, 1080, 1440, 1920]),
    'night-w': (lambda: full(T + 'tower/night/s/036.webp'), [960, 1440, 1920, 2560, 3840]),
    'night-q': (lambda: slim(T + 'tower/night/s/036.webp', .572, .8), [780, 1170, 1728]),
    'floor': (floor, [800, 1200, 1800, 2720]),
    'room': (lambda: full(T + 'pan/C1/first_blue_t.webp'), [480, 900]),
    'in-living': (lambda: full(R + 'fin7_living.png'), [800, 1280, 1920, 2560, 3840]),
    'in-kitchen': (lambda: full(R + 'fin7_kitchen.png'), [640, 1024, 1600, 2400]),
    'in-bedroom': (lambda: full(R + 'fin7_bedroom.png'), [640, 1024, 1600, 2400]),
    'type-1': (lambda: slim(OLD + 'living2-1600.webp', .42, .8), [480, 853]),
    'type-2': (lambda: slim(OLD + 'living3-1600.webp', .3, .8), [480, 853]),
    'type-3': (lambda: slim(OLD + 'living-1600.webp', .36, .8), [480, 870]),
    'type-4': (lambda: slim(OLD + 'penthouse-1600.webp', .45, .8), [480, 870]),
}
OLDSETS = {'balcony': 0, 'bathroom': 0, 'bathroom2': 0, 'bedroom': 0, 'bedroom2': 0, 'kitchen': 0, 'living': 0, 'living2': 0, 'living3': 0, 'penthouse': 0, 'penthouse2': 0, 'lobby': 0}
def info(im): return '#%02x%02x%02x' % im.convert('RGB').resize((1, 1), Image.BOX).getpixel((0, 0))
def make(n):
    f, W = SETS[n]; im = f().convert('RGB'); W = [w for w in W if w <= im.width]; size = {}
    for w in W:
        s = im if w == im.width else im.resize((w, round(w * im.height / im.width)), Image.LANCZOS)
        s.save(f'{OUT}{n}-{w}.avif', quality=54 if w > 2600 else 60, speed=4); size[w] = os.path.getsize(f'{OUT}{n}-{w}.avif') // 1024
        if w <= 2000: s.save(f'{OUT}{n}-{w}.webp', quality=80, method=6)
    print(n, im.size, 'KB', size, flush=True); return n, {'w': W, 'webp': [w for w in W if w <= 2000], 'r': [im.width, im.height], 'c': info(im)}
if __name__ == '__main__':
    want = sys.argv[1:] or list(SETS); J = json.load(open(OUT + 'pics.json')) if os.path.exists(OUT + 'pics.json') else {}
    with ProcessPoolExecutor(6) as ex:
        for n, d in ex.map(make, want): J[n] = d
    for n in OLDSETS:
        W = sorted(int(p.rsplit('-', 1)[1][:-5]) for p in glob.glob(f'{OUT}{n}-[0-9]*.avif')); im = Image.open(f'{OUT}{n}-{W[-1]}.webp'); J[n] = {'w': W, 'webp': W, 'r': list(im.size), 'c': info(im)}
    for n in ('project-1', 'project-2', 'project-3'):
        W = [640, 960, 1280]; im = Image.open(f'web/assets/img/{n}-1280.webp'); J[n] = {'w': W, 'webp': W, 'r': list(im.size), 'c': info(im), 'dir': 'assets/img/'}
    json.dump(J, open(OUT + 'pics.json', 'w'), indent=0)
    if 'floor' in want:  # the sharing picture of the 3D website
        f = floor(); os.makedirs('tour/img', exist_ok=True); f.crop((0, 0, 2720, 1428)).resize((1200, 630), Image.LANCZOS).save('tour/img/share.jpg', quality=86)

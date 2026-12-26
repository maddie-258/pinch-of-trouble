"""Seamless white marble with soft grey-gold veins, generated so no download is needed."""
import numpy as np, os
from PIL import Image
N = 2048; rng = np.random.default_rng(7)
def noise(f, seed):
    r = np.random.default_rng(seed); g = r.random((f, f)) * 2 * np.pi; y, x = np.mgrid[0:N, 0:N] / N * f
    xi, yi = x.astype(int), y.astype(int); u, v = x - xi, y - yi; s = lambda t: t * t * t * (t * (t * 6 - 15) + 10)
    d = lambda i, j: np.cos(g[(yi + j) % f, (xi + i) % f]) * (u - i) + np.sin(g[(yi + j) % f, (xi + i) % f]) * (v - j)
    a = d(0, 0) + s(u) * (d(1, 0) - d(0, 0)); b = d(0, 1) + s(u) * (d(1, 1) - d(0, 1)); return a + s(v) * (b - a)
fbm = lambda f, seed, o=5: sum(noise(f * 2 ** i, seed + i) / 2 ** i for i in range(o))
def warp(a, dx, dy, k):
    y, x = np.mgrid[0:N, 0:N]; return a[(y + dy * k).astype(int) % N, (x + dx * k).astype(int) % N]
w1, w2 = fbm(3, 10), fbm(3, 30)
def vein(f, seed, width, k): return np.exp(-np.abs(warp(fbm(f, seed, 3), w1, w2, k)) / width)
big = vein(2, 50, .012, 420) * np.clip(fbm(2, 90, 2) * 2.2 + .55, 0, 1); thin = vein(5, 60, .010, 300) * np.clip(fbm(3, 95, 2) * 2 + .4, 0, 1)
halo = vein(2, 50, .11, 420) * np.clip(fbm(2, 90, 2) * 2 + .5, 0, 1); cloud = np.clip(fbm(2, 70) * .5 + .5, 0, 1)
base = np.array([.93, .925, .915]); grey = np.array([.44, .45, .47]); gold = np.array([.66, .54, .38])
c = base - (.055 * cloud)[..., None]; a = np.clip(halo * .30, 0, 1)[..., None]; c = c * (1 - a) + np.array([.66, .66, .68]) * a
a = np.clip(big * .85 + thin * .4, 0, 1)[..., None]; t = np.clip(noise(3, 77) * 1.6 + .25, 0, 1)[..., None]; c = c * (1 - a) + (grey * (1 - t) + gold * t) * a
d = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.cache', 'ph', 'tex', 'white_marble'); os.makedirs(d, exist_ok=True)
Image.fromarray((np.clip(c, 0, 1) * 255).astype('u1')).save(d + '/diffuse.jpg', quality=92)

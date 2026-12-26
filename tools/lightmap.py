"""Denoise the baked light and store it as 8-bit sRGB images: python lightmap.py scene group..."""
import sys, os, ctypes, glob, numpy as np
from PIL import Image
for l in glob.glob(os.path.join(sys.prefix, 'lib', 'libtbb.so.12*')): ctypes.CDLL(l, mode=ctypes.RTLD_GLOBAL); break
import oidn
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.cache', 'build'); SCALE = 4.0
def denoise(a):
    a = np.ascontiguousarray(a.astype('f4')); out = np.zeros_like(a); d = oidn.NewDevice(); oidn.CommitDevice(d); f = oidn.NewFilter(d, 'RTLightmap')
    oidn.SetSharedFilterImage(f, 'color', a, oidn.FORMAT_FLOAT3, a.shape[1], a.shape[0]); oidn.SetSharedFilterImage(f, 'output', out, oidn.FORMAT_FLOAT3, a.shape[1], a.shape[0])
    oidn.CommitFilter(f); oidn.ExecuteFilter(f); print('oidn', oidn.GetDeviceError(d)); return out
def fill(a):
    """Give texels the bake never reached the colour of their nearest neighbours, so no black bleeds onto edges."""
    def go(c, w):
        if min(w.shape) <= 1: return c / np.maximum(w, 1e-8)[..., None]
        h, k = w.shape[0] // 2, w.shape[1] // 2
        low = go(c.reshape(h, 2, k, 2, 3).sum((1, 3)) / 4, w.reshape(h, 2, k, 2).sum((1, 3)) / 4).repeat(2, 0).repeat(2, 1)
        return np.where(w[..., None] > 0, c / np.maximum(w, 1e-8)[..., None], low)
    w = (a.sum(-1) > 0).astype('f4'); return go(a * w[..., None], w)
for g in sys.argv[2:]:
    a = np.load(f'{B}/{sys.argv[1]}_lm_{g}.npy'); d = denoise(fill(np.minimum(a, 40))); print(g, a.mean(), d.mean(), np.percentile(d, [50, 95, 99.5]))
    x = np.clip(d / SCALE, 0, 1); x = np.where(x <= .0031308, x * 12.92, 1.055 * np.power(np.maximum(x, 1e-6), 1 / 2.4) - .055)
    x = x * 255 + (np.random.default_rng(1).random(x.shape) - .5); Image.fromarray(np.clip(x + .5, 0, 255).astype('u1')[::-1]).save(f'{B}/{sys.argv[1]}_lm_{g}.png')

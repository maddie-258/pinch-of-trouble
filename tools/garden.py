"""The view through the windows: a tone-mapped copy of the sky image. `garden.py living` makes the sunset view, and the matching sky for baking."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *
import numpy as np
from PIL import Image
OUT_ = os.path.join(HERE, '..', '.cache', 'build')
def load(n): i = bpy.data.images.load(f'{PH}/hdri/{n}.hdr'); w, h = i.size; a = np.empty(w * h * 4, 'f4'); i.pixels.foreach_get(a); return a.reshape(h, w, 4)[::-1, :, :3].copy()
def view(a, path):
    a = a / (1 + a * .55); a = np.clip(np.where(a < .0031308, a * 12.92, 1.055 * np.power(np.maximum(a, 1e-6), 1 / 2.4) - .055), 0, 1); Image.fromarray((a * 255).astype('u1')).save(path)
if sys.argv[1:2] == ['laundry']: # the same garden on a rainy day: heavy grey sky, wet dark greens, far things lost in the drizzle
    a = load('suburban_garden'); h, w, _ = a.shape; v = ((np.arange(h) + .5) / h)[:, None]; u = (np.arange(w) + .5)[None] / w * 2 * np.pi
    lum = np.maximum(a.max(2), 1e-4); blue = a[..., 2] / np.maximum(a[..., 0], 1e-4); sky = np.maximum(np.clip((blue - 1.12) / .14, 0, 1) * np.clip((lum - .12) / .08, 0, 1), np.clip((lum - 1.6) / .8, 0, 1)) * np.clip((.49 - v) / .012, 0, 1); sky = np.maximum(sky, np.clip((.26 - v) / .05, 0, 1)) # what is sky and what is garden
    for _ in range(2): sky = (sky + np.roll(sky, 1, 0) + np.roll(sky, -1, 0) + np.roll(sky, 1, 1) + np.roll(sky, -1, 1)) / 5
    clouds = sum(np.sin(u * k + p + 2.2 * np.sin(v * q * 7 + p)) * np.sin(v * q * 21 + p * 2 + np.sin(u * (k + 1) + p)) / n for n, (k, q, p) in enumerate(((3, 1.1, .4), (5, 1.7, 2.1), (9, 2.6, 4.2), (14, 4.1, 1.3)), 1)) # soft layers of cloud
    grey = (np.array([.60, .66, .72])[None, None] * (1.15 - .35 * np.clip(v * 2, 0, 1))[..., None]) * (1 + .13 * clouds)[..., None]
    wet = a.mean(2, keepdims=True) * .35 + a * .65; wet = wet / (1 + wet * .9) * np.array([.60, .72, .70]); mist = np.exp(-((v - .5) / .045) ** 2)[..., None] * .45; wet = wet * (1 - mist) + np.array([.42, .48, .52]) * mist
    a = (grey * sky[..., None] + wet * (1 - sky[..., None])).astype('f4'); view(a * 1.02, os.path.join(OUT_, 'laundry_sky.png'))
    b = a[::-1]; i = bpy.data.images.new('s', w, h, float_buffer=True); i.pixels.foreach_set(np.dstack([b, np.ones((h, w, 1), 'f4')]).astype('f4').ravel()); i.file_format = 'HDR'; i.filepath_raw = f'{PH}/hdri/laundry_sky.hdr'; i.save()
elif sys.argv[1:2] != ['living']: view(load('suburban_garden') * .8, os.path.join(OUT_, 'garden.png'))
else:
    a = load('golf_course_sunrise'); h, w, _ = a.shape; v = (np.arange(h) + .5) / h; u = (np.arange(w) + .5) / w - .584; u = np.abs((u + .5) % 1 - .5)
    # Golden hour: orange round the low sun, rosy along the horizon, dusky blue above
    el = np.clip((.5 - v) * 2, 0, 1)[:, None]; glow = np.exp(-(u[None] / .16) ** 2 - (el / .22) ** 2); band = np.exp(-(el / .16) ** 2)
    warm = np.array([1.5, .74, .30]); rose = np.array([1.22, .88, .80]); dusk = np.array([.80, .84, 1.12]); gold = np.array([1.25, .95, .66])
    sky = dusk * (1 - band[..., None]) + rose * band[..., None]; sky = sky * (1 - glow[..., None]) + warm * 1.7 * glow[..., None]; m = np.clip((.53 - v) / .05, 0, 1)[:, None, None]; a = a * (sky * m + gold * (1 - m))
    to = np.array([-.88, .25, .40]); a3 = np.arctan2(to[2], to[0]) / (2 * np.pi) + .5  # where three.js looks for the sun; Blender counts from the other side
    # What you see round the sun stays orange instead of bleaching to white: brightness is squeezed, colour is kept
    lum = np.maximum(a.max(2, keepdims=True), 1e-4); g = np.exp(-(u[None] / .24) ** 2 - (el / .5) ** 2)[..., None]; core = np.exp(-(u[None] / .035) ** 2 - ((el - .1) / .07) ** 2)[..., None]
    want = np.array([1.0, .56, .24]) * (1 - core) + np.array([1.0, .86, .56]) * core; k = np.clip((lum - .35) / 1.2, 0, 1) * np.clip(g * 1.5, 0, 1); hue = a / lum * (1 - k) + want * k
    seen = np.clip(hue * (lum / (1 + lum * .72)) * 1.16, 0, 1); seen = np.where(seen < .0031308, seen * 12.92, 1.055 * np.power(np.maximum(seen, 1e-6), 1 / 2.4) - .055)
    Image.fromarray((np.clip(np.roll(seen, int(round((a3 - .584) * w)), 1), 0, 1) * 255).astype('u1')).save(os.path.join(OUT_, 'living_sky.png'))
    b = np.roll(a, int(round((a3 - .5 - .584) * w)), 1)[::-1]; i = bpy.data.images.new('s', w, h, float_buffer=True); i.pixels.foreach_set(np.dstack([b, np.ones((h, w, 1), 'f4')]).astype('f4').ravel()); i.file_format = 'HDR'; i.filepath_raw = f'{PH}/hdri/living_sky.hdr'; i.save()

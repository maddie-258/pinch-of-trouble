"""The view through the window: a tone-mapped copy of the sky image."""
from bl import *
import numpy as np
from PIL import Image
i = bpy.data.images.load(f'{PH}/hdri/suburban_garden.hdr'); w, h = i.size; a = np.empty(w * h * 4, 'f4'); i.pixels.foreach_get(a); a = a.reshape(h, w, 4)[::-1, :, :3] * .8
a = a / (1 + a * .55); a = np.clip(np.where(a < .0031308, a * 12.92, 1.055 * np.power(np.maximum(a, 1e-6), 1 / 2.4) - .055), 0, 1)
Image.fromarray((a * 255).astype('u1')).save(os.path.join(HERE, '..', '.cache', 'build', 'garden.png'))

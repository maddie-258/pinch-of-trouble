// Every room of the game, in the order you play them.
import kitchen from './house/kitchen.js';
import kitchenBrain from './house/kitchen.bot.js';
import { Guide as KitchenGuide } from './house/kitchen.guide.js';
import { kitchenView } from './house/kitchen.view.js';
import kitchenGeo from './house/kitchen.geo.json';
import kitchenFiles from './house/kitchen.manifest.json';
import dining from './house/dining.js';
import diningBrain from './house/dining.bot.js';
import { Guide as DiningGuide } from './house/dining.guide.js';
import { diningView } from './house/dining.view.js';
import diningGeo from './house/dining.geo.json';
import diningFiles from './house/dining.manifest.json';
import living from './house/living.js';
import livingBrain from './house/living.bot.js';
import { Guide as LivingGuide } from './house/living.guide.js';
import { livingView } from './house/living.view.js';
import livingGeo from './house/living.geo.json';
import livingFiles from './house/living.manifest.json';
import laundry from './house/laundry.js';
import laundryBrain from './house/laundry.bot.js';
import { Guide as LaundryGuide } from './house/laundry.guide.js';
import { laundryView } from './house/laundry.view.js';
import laundryGeo from './house/laundry.geo.json';
import laundryFiles from './house/laundry.manifest.json';

/** the: how a sentence names it. level: rules. brain: robot partner. files: what to download, with sizes. light: its own sun and sky, matching tools/lighting.py. next: teaser while the room after it does not exist yet. */
export const ROOMS = [
  { id: 'kitchen', the: 'the kitchen', level: kitchen, brain: kitchenBrain, Guide: KitchenGuide, view: kitchenView, geo: kitchenGeo, files: kitchenFiles },
  { id: 'dining', the: 'the dining room', level: dining, brain: diningBrain, Guide: DiningGuide, view: diningView, geo: diningGeo, files: diningFiles },
  { id: 'living', the: 'the living room', level: living, brain: livingBrain, Guide: LivingGuide, view: livingView, geo: livingGeo, files: livingFiles, light: { dir: [-.88, .25, .40], color: '#ffb070', power: 6.5, sky: 1.35 } },
  { id: 'laundry', the: 'the laundry', level: laundry, brain: laundryBrain, Guide: LaundryGuide, view: laundryView, geo: laundryGeo, files: laundryFiles, light: { dir: [-.72, .62, .30], color: '#cfe2ff', power: 1.1, sky: 1.6 }, next: 'The entry hall and the front door come next.' },
];
export const roomOf = (id) => ROOMS.find((r) => r.id === id);
export const after = (r) => ROOMS[ROOMS.indexOf(r) + 1];
/** A saved game that starts at the beginning of a room. */
export const fresh = (r, time = 0) => ({ level: r.id, S: {}, cp: [0, 0], time });

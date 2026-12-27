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

/** the: how a sentence names it. level: rules. brain: robot partner. files: what to download, with sizes. next: teaser while the room after it does not exist yet. */
export const ROOMS = [
  { id: 'kitchen', the: 'the kitchen', level: kitchen, brain: kitchenBrain, Guide: KitchenGuide, view: kitchenView, geo: kitchenGeo, files: kitchenFiles, },
  { id: 'dining', the: 'the dining room', level: dining, brain: diningBrain, Guide: DiningGuide, view: diningView, geo: diningGeo, files: diningFiles, next: 'The living room is being tidied next.' },
];
export const roomOf = (id) => ROOMS.find((r) => r.id === id);
export const after = (r) => ROOMS[ROOMS.indexOf(r) + 1];
/** A saved game that starts at the beginning of a room. */
export const fresh = (r, time = 0) => ({ level: r.id, S: {}, cp: [0, 0], time });

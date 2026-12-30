import { dayOf, mapOfDay, GIFTS } from './meta.js';
import { MAPS } from './maps.js';
export { GIFTS };
export const MAP_OF = () => { const day = dayOf(Date.now()); return { day, map: MAPS[mapOfDay(day)].name }; };

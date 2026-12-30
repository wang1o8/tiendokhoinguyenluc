import type {EnemyDef,StoryEventDef} from './types';
import raw from '../../public/story/catalog/events.json';
import enemies from '../../public/story/catalog/enemies.json';
import {memories} from './origins';
export const ENEMIES=enemies as unknown as Record<string,EnemyDef>;
const main=JSON.parse(JSON.stringify(raw),(key,v)=>key==='combat'?ENEMIES[v]:v) as StoryEventDef[];
export const STORY_EVENTS=[...memories,...main];

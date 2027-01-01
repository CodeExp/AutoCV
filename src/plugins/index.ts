import type { BuiltInPlugin } from './api';
import { coaching } from './coaching/Coaching';

/** Plugins delivered with AutoCV. Each one lives in its own folder here and can be turned off. */
export const builtInPlugins: BuiltInPlugin[] = [coaching];

// The looks the engine can draw: each bakes the model's fields into its tables (the files beside this one). The page and the
// worker (work.js) read the same list.

import { bakeModelLook, MODEL_LOOK } from './model.js';
import { bakeMmLook, MM_LOOK } from './mm.js';
import { bakeContinuumLook, OPTICAL_LOOK, MIR_LOOK } from './continuum.js';
import { bakeCoLook, CO_LOOK } from './co.js';

export const LOOKS = {
  model: { params: MODEL_LOOK, bake: bakeModelLook },
  optical: { params: OPTICAL_LOOK, bake: bakeContinuumLook },
  mir: { params: MIR_LOOK, bake: bakeContinuumLook },
  mm: { params: MM_LOOK, bake: bakeMmLook },
  co: { params: CO_LOOK, bake: bakeCoLook }
};

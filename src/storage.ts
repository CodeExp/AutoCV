import { type Cv, emptyCv, readCv } from './cv';

const KEY = 'autocv.cv';

export function loadCv(): Cv {
  try {
    return readCv(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return emptyCv();
  }
}

/** Returns false when the data could not be stored, for example on a full disk. */
export function saveCv(cv: Cv): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(cv));
    return true;
  } catch {
    return false;
  }
}

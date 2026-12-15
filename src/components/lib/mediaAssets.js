/* global __PUBLIC_ASSETS__ */

/**
 * Checks whether an optional asset file (e.g. hero-loop.mp4, voice-lock.mp4, claim-seal.gif)
 * exists in `public/assets/` at build/dev time so missing optional media never causes 404 console errors.
 */
export function hasPublicAsset(filename) {
  try {
    const list = typeof __PUBLIC_ASSETS__ !== 'undefined' && Array.isArray(__PUBLIC_ASSETS__) ? __PUBLIC_ASSETS__ : [];
    return list.includes(filename);
  } catch {
    return false;
  }
}

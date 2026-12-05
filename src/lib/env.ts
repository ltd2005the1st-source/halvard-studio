export const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
export const finePointer = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1024px)');
export const isMobile = window.matchMedia('(max-width: 767px)');
export const prefersReduced = () => reduceMotion.matches;
/** Rough guess at a weaker machine: few cores, little memory, or data saver on. Used to drop the costliest effects. */
const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
export const lowPower = isMobile.matches || (navigator.hardwareConcurrency || 8) <= 4 || (nav.deviceMemory ?? 8) <= 4 || !!nav.connection?.saveData;
/** Phones and small tablets: coarse pointer, no hover. Drives touch-friendly layouts and lighter motion. */
export const isTouch = window.matchMedia('(hover: none), (pointer: coarse)');

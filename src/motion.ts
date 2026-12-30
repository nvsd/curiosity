const ask = (globalThis as { matchMedia?: (query: string) => { matches: boolean } }).matchMedia;

/** Whether this computer asks for less motion. The native window has no such question, and moves. */
export const wantsLessMotion = (): boolean => ask?.("(prefers-reduced-motion: reduce)").matches ?? false;

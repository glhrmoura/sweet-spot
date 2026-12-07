const EVENTS = ['pointerdown', 'pointermove', 'keydown', 'touchstart', 'wheel'] as const;

export function afterSettle(action: () => void): void {
  const idle = () => {
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(() => action());
    else setTimeout(action, 200);
  };
  const next = () => requestAnimationFrame(() => window.setTimeout(idle));
  if (document.readyState === 'complete') next();
  else window.addEventListener('load', next, { once: true });
}
const FALLBACK_MS = 15000;

export function onFirstEngage(action: () => void): void {
  let done = false;
  let timer = 0;
  const run = () => {
    if (done) return;
    done = true;
    window.clearTimeout(timer);
    EVENTS.forEach((type) => window.removeEventListener(type, run, true));
    action();
  };
  EVENTS.forEach((type) => window.addEventListener(type, run, { capture: true, passive: true }));
  timer = window.setTimeout(run, FALLBACK_MS);
}

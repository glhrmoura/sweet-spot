const EVENTS = ['pointerdown', 'keydown', 'touchstart', 'wheel'] as const;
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

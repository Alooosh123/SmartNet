/**
 * Touch screens have no hover, so a press marks the control for a moment and its icon plays its
 * motion to the end even after the finger lifts (see `styles/icon-motion.css`). It is a data
 * attribute, not a class, so React never wipes it while re-rendering the control.
 */
const CONTROLS = 'a, button, label, [role="button"], [role="radio"], [role="tab"], [role="link"]';
const PLAY = 'data-icon-play';
const timers = new WeakMap<Element, number>();

function play(target: EventTarget | null) {
  const control = target instanceof Element ? target.closest(CONTROLS) : null;
  if (!control || control.matches(':disabled') || !control.querySelector('svg[data-icon]')) return;
  playIcon(control);
}

/** Plays the motion of the icons inside `element` once, from the start. `AnimatedIcon` uses it too. */
export function playIcon(element: Element) {
  element.removeAttribute(PLAY);
  // Reading layout here lets a second play restart the motion instead of continuing it.
  void (element as HTMLElement).offsetWidth;
  element.setAttribute(PLAY, '');
  window.clearTimeout(timers.get(element));
  timers.set(
    element,
    window.setTimeout(() => element.removeAttribute(PLAY), 1100),
  );
}

/** Call once at start-up. Returns a function that stops listening. */
export function startIconPress(): () => void {
  const onPointer = (event: PointerEvent) => play(event.target);
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') play(event.target);
  };
  document.addEventListener('pointerdown', onPointer, { passive: true });
  document.addEventListener('keydown', onKey);
  return () => {
    document.removeEventListener('pointerdown', onPointer);
    document.removeEventListener('keydown', onKey);
  };
}

import { type SVGProps, useEffect, useRef } from 'react';
import { playIcon } from '../lib/iconPress';
import { Icon, type IconName } from './Icon';

/**
 * An icon that plays its own motion (`styles/icon-motion.css`) without being touched: once when it
 * first comes into view (after `delay` ms), again whenever `trigger` changes, and, with `idle`,
 * every `every` ms while it is on screen, so a page never sits quite still. Give neighbours rising
 * delays and different periods so they don't move together. It does nothing under reduced motion,
 * and only icons that have a motion rule move at all.
 */
export function AnimatedIcon({
  name,
  delay = 0,
  idle = false,
  every = 4200,
  trigger,
  ...props
}: {
  name: IconName;
  delay?: number;
  idle?: boolean;
  every?: number;
  trigger?: unknown;
} & SVGProps<SVGSVGElement>) {
  const host = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = host.current;
    if (!element || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let timer = 0;
    let started = false;
    let visible = typeof IntersectionObserver === 'undefined';
    const tick = () => {
      if (visible && !document.hidden) playIcon(element);
      if (idle) timer = window.setTimeout(tick, every);
    };
    const start = () => {
      started = true;
      timer = window.setTimeout(tick, delay);
    };
    const observer = visible
      ? null
      : new IntersectionObserver(([entry]) => {
          visible = entry?.isIntersecting ?? false;
          if (visible && !started) start();
        });
    if (observer) observer.observe(element);
    else start();
    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
    };
  }, [delay, idle, every, trigger]);

  return (
    <span ref={host} className="icon-play">
      <Icon name={name} {...props} />
    </span>
  );
}

import type { ElementType, HTMLAttributes, ReactNode } from 'react';
import { cx } from '../lib/cx';
import { Icon, type IconName } from './Icon';

interface GlassProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
  thick?: boolean;
  pill?: boolean;
}

/** A liquid-glass surface. */
export function Glass({ as: Tag = 'div', thick, pill, className, ...props }: GlassProps) {
  return <Tag className={cx('glass', thick && 'glass--thick', pill && 'glass--pill', className)} {...props} />;
}

interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: ReactNode;
  icon?: IconName;
  actions?: ReactNode;
  /** A solid «أساس الفاخر» surface instead of glass (needs styles/luxe.css). */
  solid?: boolean;
}

export function Card({ title, icon, actions, solid, children, className, ...props }: CardProps) {
  const content = (
    <>
      {(title || actions) && (
        <header className="card__header">
          <h2 className="card__title">
            {icon && <Icon name={icon} />}
            {title}
          </h2>
          {actions}
        </header>
      )}
      {children}
    </>
  );
  if (solid) {
    return (
      <section className={cx('surface', 'card', className)} {...props}>
        {content}
      </section>
    );
  }
  return (
    <Glass as="section" className={cx('card', className)} {...props}>
      {content}
    </Glass>
  );
}

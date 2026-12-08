/**
 * Skeleton loading: placeholders shaped like the content that is on its way, so a page keeps its layout while it
 * loads and nothing jumps when the data arrives.
 *
 *  - <Skeleton height count shape?>  a list of placeholders of a given height. Left on `auto`, the height picks the
 *    shape: a row (avatar and two lines), a card (title, lines, chips) or a panel (a heading and many lines).
 *  - Page, board, chat, stats, calendar and table skeletons for whole views.
 *
 * Every bone shares one sweep of light (a fixed background), so the page shimmers as one; with reduced motion it is still.
 */
import type { CSSProperties } from 'react';
import { cx } from '../lib/cx';
import { kitText } from '../lib/i18n';

type Shape = 'auto' | 'row' | 'card' | 'panel' | 'block';

/** One placeholder bar. Width as a CSS length or percent; round for avatars. */
export function Bone({ w = '100%', h = 12, round, className, style }: { w?: number | string; h?: number; round?: boolean; className?: string; style?: CSSProperties }) {
  return <span className={cx('sk-bone', round && 'sk-bone--round', className)} style={{ width: w, height: h, ...style }} aria-hidden="true" />;
}

/** Varied but stable line widths, so a list doesn't look stamped. */
const WIDTHS = ['72%', '54%', '86%', '63%', '78%', '48%', '68%', '90%'];
const width = (i: number) => WIDTHS[i % WIDTHS.length];

function Lines({ count, from = 0, h = 10 }: { count: number; from?: number; h?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <Bone key={i} w={i === count - 1 && count > 1 ? '42%' : width(from + i)} h={h} />
      ))}
    </>
  );
}

function RowBody({ height, i }: { height: number; i: number }) {
  if (height < 44) return <Bone w={width(i)} h={10} />;
  const avatar = Math.min(40, height - 22);
  return (
    <>
      <Bone w={avatar} h={avatar} round />
      <span className="sk-stack">
        <Bone w={width(i)} h={11} />
        {height >= 56 && <Bone w={width(i + 3)} h={9} style={{ maxWidth: '40%' }} />}
      </span>
      {height >= 60 && <Bone w={56} h={20} className="sk-pill" />}
    </>
  );
}

function CardBody({ height, i }: { height: number; i: number }) {
  const lines = Math.max(1, Math.min(4, Math.floor((height - 78) / 22)));
  return (
    <>
      <span className="sk-head">
        <Bone w={28} h={28} round />
        <Bone w={width(i + 1)} h={13} style={{ maxWidth: '50%' }} />
      </span>
      <span className="sk-stack sk-grow">
        <Lines count={lines} from={i} />
      </span>
      <span className="sk-chips">
        <Bone w={64} h={20} className="sk-pill" />
        <Bone w={48} h={20} className="sk-pill" />
      </span>
    </>
  );
}

function PanelBody({ height, i }: { height: number; i: number }) {
  const lines = Math.max(2, Math.min(14, Math.floor((height - 70) / 26)));
  return (
    <>
      <Bone w="34%" h={16} />
      <span className="sk-stack sk-grow sk-stack--loose">
        <Lines count={lines} from={i} />
      </span>
    </>
  );
}

export function Skeleton({ height = 64, count = 1, shape = 'auto' }: { height?: number; count?: number; shape?: Shape }) {
  const kind: Shape = shape !== 'auto' ? shape : height <= 100 ? 'row' : height <= 240 ? 'card' : 'panel';
  return (
    <div className="list" aria-busy="true" aria-label={kitText('loading')}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={cx('skeleton', `sk sk--${kind}`)} style={{ height, '--i': i } as CSSProperties}>
          {kind === 'row' && <RowBody height={height} i={i} />}
          {kind === 'card' && <CardBody height={height} i={i} />}
          {kind === 'panel' && <PanelBody height={height} i={i} />}
        </div>
      ))}
    </div>
  );
}

/** A page on its way: title, subtitle, a toolbar, then rows (or cards). */
export function PageSkeleton({ rows = 6, cards = false, stats = 0 }: { rows?: number; cards?: boolean; stats?: number }) {
  return (
    <div className="sk-page" aria-busy="true" aria-label={kitText('loading')}>
      <div className="sk-page__head">
        <Bone w={220} h={26} style={{ maxWidth: '60%' }} />
        <Bone w={340} h={12} style={{ maxWidth: '85%' }} />
      </div>
      <div className="sk-page__toolbar">
        <Bone w={150} h={36} className="sk-pill" />
        <Bone w={96} h={36} className="sk-pill" />
        <Bone w={96} h={36} className="sk-pill" />
      </div>
      {stats > 0 && <StatsSkeleton count={stats} />}
      {cards ? <CardsSkeleton count={rows} /> : <Skeleton height={68} count={rows} />}
    </div>
  );
}

/** A grid of cards (projects, teams, workspaces…). */
export function CardsSkeleton({ count = 6, height = 168 }: { count?: number; height?: number }) {
  return (
    <div className="sk-cards" aria-busy="true" aria-label={kitText('loading')}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skeleton sk sk--card" style={{ height, '--i': i } as CSSProperties}>
          <CardBody height={height} i={i} />
        </div>
      ))}
    </div>
  );
}

/** Number tiles (dashboards, statistics). */
export function StatsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid--stats" aria-busy="true" aria-label={kitText('loading')}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skeleton sk sk--tile" style={{ '--i': i } as CSSProperties}>
          <Bone w="46%" h={10} />
          <Bone w="38%" h={28} />
          <Bone w="62%" h={8} />
        </div>
      ))}
    </div>
  );
}

/** Kanban columns with cards of different heights. */
export function BoardSkeleton({ columns = 4 }: { columns?: number }) {
  const cards = [3, 2, 4, 1, 3, 2] as const;
  return (
    <div className="sk-board" aria-busy="true" aria-label={kitText('loading')}>
      {Array.from({ length: columns }, (_, c) => (
        <div key={c} className="sk-board__col" style={{ '--i': c } as CSSProperties}>
          <span className="sk-head">
            <Bone w={10} h={10} round />
            <Bone w={width(c)} h={12} style={{ maxWidth: '55%' }} />
            <Bone w={22} h={18} className="sk-pill" />
          </span>
          {Array.from({ length: cards[c % cards.length] ?? 2 }, (_, i) => (
            <div key={i} className="skeleton sk sk--card sk-board__card" style={{ height: 96 + ((c + i) % 3) * 22 } as CSSProperties}>
              <Bone w={width(c + i)} h={11} />
              <Bone w={width(c + i + 2)} h={9} style={{ maxWidth: '70%' }} />
              <span className="sk-chips">
                <Bone w={44} h={18} className="sk-pill" />
                <Bone w={24} h={24} round style={{ marginInlineStart: 'auto' }} />
              </span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/** A conversation: bubbles from both sides. */
export function ChatSkeleton({ count = 7 }: { count?: number }) {
  return (
    <div className="sk-chat" aria-busy="true" aria-label={kitText('loading')}>
      {Array.from({ length: count }, (_, i) => {
        const mine = i % 3 === 1;
        return (
          <div key={i} className={cx('sk-chat__row', mine && 'is-mine')} style={{ '--i': i } as CSSProperties}>
            {!mine && <Bone w={32} h={32} round />}
            <div className="skeleton sk sk-chat__bubble" style={{ width: `${38 + ((i * 17) % 34)}%` }}>
              {!mine && <Bone w="36%" h={9} />}
              <Bone w="92%" h={10} />
              {i % 2 === 0 && <Bone w="58%" h={10} />}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** A month grid. */
export function CalendarSkeleton() {
  return (
    <div className="sk-calendar" aria-busy="true" aria-label={kitText('loading')}>
      {Array.from({ length: 7 }, (_, i) => (
        <span key={`h${i}`} className="sk-calendar__head">
          <Bone w="50%" h={10} />
        </span>
      ))}
      {Array.from({ length: 35 }, (_, i) => (
        <div key={i} className="skeleton sk sk-calendar__cell" style={{ '--i': i % 7 } as CSSProperties}>
          <Bone w={18} h={10} />
          {i % 4 === 1 && <Bone w="80%" h={14} className="sk-pill" />}
          {i % 9 === 3 && <Bone w="65%" h={14} className="sk-pill" />}
        </div>
      ))}
    </div>
  );
}

/** A table: a header and rows of cells. */
export function TableSkeleton({ rows = 6, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="sk-table" aria-busy="true" aria-label={kitText('loading')} style={{ '--cols': cols } as CSSProperties}>
      {Array.from({ length: cols }, (_, c) => (
        <span key={`h${c}`} className="sk-table__head">
          <Bone w={width(c + 4)} h={10} style={{ maxWidth: '70%' }} />
        </span>
      ))}
      {Array.from({ length: rows * cols }, (_, i) => (
        <span key={i} className="sk-table__cell" style={{ '--i': Math.floor(i / cols) } as CSSProperties}>
          {i % cols === 0 ? (
            <span className="sk-head">
              <Bone w={26} h={26} round />
              <Bone w={width(i)} h={10} style={{ maxWidth: '60%' }} />
            </span>
          ) : (
            <Bone w={width(i + 1)} h={10} style={{ maxWidth: '80%' }} />
          )}
        </span>
      ))}
    </div>
  );
}

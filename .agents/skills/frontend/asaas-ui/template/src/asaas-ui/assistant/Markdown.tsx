import type { ReactNode } from 'react';

/**
 * A tiny, safe Markdown view for assistant replies: headings, bullet and numbered lists,
 * **bold**, *italic*, `code` and http(s) links. Everything is built as React nodes,
 * never as HTML, so a reply can't inject markup.
 */
const INLINE = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;

function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) return <em key={i}>{part.slice(1, -1)}</em>;
    const link = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(part);
    if (link) {
      return (
        <a key={i} href={link[2]} target="_blank" rel="noopener noreferrer">
          {link[1]}
        </a>
      );
    }
    return part;
  });
}

export function Markdown({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let bullets: string[] = [];
  let numbered = false;

  const flushBullets = () => {
    if (bullets.length === 0) return;
    const items = bullets.map((item, i) => <li key={i}>{inline(item)}</li>);
    blocks.push(numbered ? <ol key={`ol-${blocks.length}`}>{items}</ol> : <ul key={`ul-${blocks.length}`}>{items}</ul>);
    bullets = [];
  };

  for (const raw of text.split('\n')) {
    const line = raw.trim();
    const bullet = /^[-•*]\s+(.*)$/.exec(line);
    const step = /^\d+[.)]\s+(.*)$/.exec(line);
    const item = bullet ?? step;
    if (item) {
      if (bullets.length > 0 && numbered !== Boolean(step)) flushBullets();
      numbered = Boolean(step);
      bullets.push(item[1]!);
      continue;
    }
    flushBullets();
    if (!line) continue;
    const heading = /^#{1,4}\s+(.*)$/.exec(line);
    blocks.push(
      heading ? (
        <h4 key={blocks.length} className="md-heading">
          {inline(heading[1]!)}
        </h4>
      ) : (
        <p key={blocks.length}>{inline(line)}</p>
      ),
    );
  }
  flushBullets();
  return <div className="md">{blocks}</div>;
}

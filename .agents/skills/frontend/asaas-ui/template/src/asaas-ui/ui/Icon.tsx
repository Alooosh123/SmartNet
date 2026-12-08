import type { SVGProps } from 'react';
import { cx } from '../lib/cx';

/**
 * Line icons in the brand style: rounded caps, 1.75 stroke, on a 24 grid.
 *
 * The order of the parts inside an icon matters: `styles/icon-motion.css` moves each part by its position (the bell's
 * clapper swings, the printer's sheet slides out), so redrawing an icon that has a motion means checking its rule.
 */
const paths = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7.5" height="9" rx="2" />
      <rect x="13.5" y="3" width="7.5" height="5" rx="2" />
      <rect x="13.5" y="11" width="7.5" height="10" rx="2" />
      <rect x="3" y="15" width="7.5" height="6" rx="2" />
    </>
  ),
  collect: (
    <>
      <path d="M12 3v4" />
      <circle cx="12" cy="11" r="4" />
      <path d="M12 9.6v2.8M10.6 11h2.8" />
      <path d="M3 17.5c2.4 0 3.6-1.5 6-1.5h4.5a1.5 1.5 0 0 1 0 3H10" />
      <path d="M13.5 19h3l4.2-2.6a1.4 1.4 0 0 0-1.5-2.4L15 16" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.6-3.3 3.2-5.5 6.5-5.5s5.9 2.2 6.5 5.5" />
      <path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c1.9.7 3.2 2.6 3.5 5.2" />
    </>
  ),
  receipt: (
    <>
      <path d="M5 3h14v18l-2.5-1.6L14 21l-2-1.6L10 21l-2.5-1.6L5 21z" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </>
  ),
  briefcase: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="3" />
      <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7" />
      <path d="M3 12.5h18M11 12.5h2" />
    </>
  ),
  vault: (
    <>
      <rect x="3" y="4" width="18" height="15" rx="3" />
      <circle cx="12" cy="11.5" r="3.5" />
      <path d="M12 8v1M12 14v1M15.5 11.5h-1M9.5 11.5h-1M6 19v2M18 19v2" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  chevronLeft: <path d="m15 6-6 6 6 6" />,
  chevronRight: <path d="m9 6 6 6-6 6" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
    </>
  ),
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />,
  trash: (
    <>
      <path d="M4 7h16M10 11v6M14 11v6" />
      <path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7" />
    </>
  ),
  edit: (
    <>
      <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" />
      <path d="m13.5 6.5 4 4" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12.3 2.8 2.8L16.2 9.6" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  alert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5.5M12 16.5v.01" />
    </>
  ),
  arrowDown: <path d="M12 5v14M6 13l6 6 6-6" />,
  arrowUp: <path d="M12 19V5M6 11l6-6 6 6" />,
  wallet: (
    <>
      <path d="M19 7V5.5A1.5 1.5 0 0 0 17.5 4H6a3 3 0 0 0 0 6h13a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3V7" />
      <path d="M16.5 14.5h.01" />
    </>
  ),
  trend: (
    <>
      <path d="M3 17l6-6 4 4 8-8" />
      <path d="M15 7h6v6" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
    </>
  ),
  list: <path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" />,
  phone: (
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  pause: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M10 9v6M14 9v6" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeOff: (
    <>
      <path d="M10.6 5.1A9.9 9.9 0 0 1 12 5c6 0 9.5 7 9.5 7a16 16 0 0 1-2.4 3.3M6.6 6.6A16.4 16.4 0 0 0 2.5 12s3.5 7 9.5 7a9.6 9.6 0 0 0 5.4-1.6" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18" />
    </>
  ),
  logout: (
    <>
      <path d="M14 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
      <path d="M10 16l-4-4 4-4M6 12h9" />
    </>
  ),
  file: (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5M9 13h6M9 17h4" />
    </>
  ),
  sparkle: (
    <>
      <path d="M11 3.5 12.9 8.6 18 10.5l-5.1 1.9L11 17.5l-1.9-5.1L4 10.5l5.1-1.9z" />
      <path d="M18.5 15.5 19.3 17.7 21.5 18.5l-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
    </>
  ),
  send: (
    <>
      <path d="M3 3l18 9-18 9 3.5-9z" />
      <path d="M6.5 12H13" />
    </>
  ),
  /* ── اطبعلي additions ── */
  pin: (
    <>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.4" />
    </>
  ),
  bell: (
    <>
      <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z" />
      <path d="M10 20.5a2.2 2.2 0 0 0 4 0" />
    </>
  ),
  navigation: <path d="M20 4 4 11l7 2 2 7z" />,
  map: (
    <>
      <path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6z" />
      <path d="M9 4v14M15 6v14" />
    </>
  ),
  printer: (
    <>
      <path d="M7 8V3.5h10V8" />
      <rect x="3" y="8" width="18" height="9" rx="2.5" />
      <path d="M7 14h10v6.5H7z" />
      <path d="M17.5 11h.01" />
    </>
  ),
  layers: (
    <>
      <path d="m12 4 8.5 4.5L12 13 3.5 8.5z" />
      <path d="m3.5 12.5 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5" />
    </>
  ),
  tag: (
    <>
      <path d="M3.5 12.5V4.5h8l9 9-8 8z" />
      <circle cx="8" cy="9" r="1.4" />
    </>
  ),
  home: (
    <>
      <path d="M3.5 10.5 12 4l8.5 6.5" />
      <path d="M5.5 9v10.5h13V9M10 19.5v-5h4v5" />
    </>
  ),
  chat: (
    <>
      <path d="M4 18.5V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H8z" />
      <path d="M8.5 9.5h7M8.5 13h4.5" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.8" />
      <path d="M4.5 20.5c1.2-3.6 4-5.4 7.5-5.4s6.3 1.8 7.5 5.4" />
    </>
  ),
  bike: (
    <>
      <circle cx="6" cy="16.5" r="3" />
      <circle cx="18" cy="16.5" r="3" />
      <path d="M6 16.5 9.5 10h5l3.5 6.5M14.5 10l-1.5-3.5h-2.5M9.5 10l2.5 6.5h2.5" />
    </>
  ),
  upload: (
    <>
      <path d="M12 15.5V4M7.5 8.5 12 4l4.5 4.5" />
      <path d="M4.5 15v3.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V15" />
    </>
  ),
  whatsapp: (
    <>
      <path d="M4 20l1.3-4A8.2 8.2 0 1 1 8.6 19z" />
      <path d="M9.2 8.6c.3 2.9 2.4 5 5.3 5.6l1.2-1.3-1.8-.9-.8.8c-1-.4-1.8-1.2-2.2-2.2l.8-.8-.8-1.8z" />
    </>
  ),
  star: <path d="m12 3.8 2.5 5.2 5.6.7-4.1 3.9 1 5.6L12 16.5l-5 2.7 1-5.6-4.1-3.9 5.6-.7z" />,
  minus: <path d="M5 12h14" />,
  bag: (
    <>
      <path d="M5 8h14l-1.2 12.5H6.2z" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
    </>
  ),
  ticket: (
    <>
      <path d="M3.5 8.5V6h17v2.5a2.5 2.5 0 0 0 0 5V18h-17v-4.5a2.5 2.5 0 0 0 0-5z" />
      <path d="M14 6.5v11" strokeDasharray="1.6 2.2" />
    </>
  ),
  flip: (
    <>
      <rect x="7" y="3.5" width="10" height="12.5" rx="1.6" />
      <path d="M10 7.5h4M10 10.5h4" />
      <path d="M4.5 18.2c2.2 1.6 4.7 2.3 7.5 2.3s5.3-.7 7.5-2.3" />
      <path d="m16.9 17.4 2.6.8-.7 2.6" />
    </>
  ),
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.2" />
      <path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5" />
    </>
  ),
  wand: (
    <>
      <path d="m4 20 10-10" />
      <path d="m12.5 8.5 3 3" />
      <path d="M17.5 3v3.5M15.75 4.75h3.5M20 10.5v2.5M18.75 11.75h2.5M9.5 3.5v2M8.5 4.5h2" />
    </>
  ),
  scan: (
    <>
      <path d="M4 8.5V6a2 2 0 0 1 2-2h2.5M15.5 4H18a2 2 0 0 1 2 2v2.5M20 15.5V18a2 2 0 0 1-2 2h-2.5M8.5 20H6a2 2 0 0 1-2-2v-2.5" />
      <path d="M7 12h10" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="m11 12 8.5-8.5M16.5 6.5l2.5 2.5M14.5 8.5 16 10" />
    </>
  ),
  store: (
    <>
      <path d="M4 10v10h16V10" />
      <path d="M3 6.5 5 3h14l2 3.5c0 1.9-1.4 3.5-3 3.5s-3-1.6-3-3.5c0 1.9-1.4 3.5-3 3.5S9 8.4 9 6.5C9 8.4 7.6 10 6 10S3 8.4 3 6.5z" />
      <path d="M10 20v-5h4v5" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </>
  ),
  message: (
    <>
      <path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1Z" />
      <path d="M8 10h8M8 13h5" />
    </>
  ),
  flag: (
    <>
      <path d="M5 21V4" />
      <path d="M5 4h11l-2 4 2 4H5" />
    </>
  ),
  bug: (
    <>
      <rect x="7" y="7" width="10" height="13" rx="5" />
      <path d="M12 11v9M7 12H3M21 12h-4M7 16.5l-3 1.5M17 16.5l3 1.5M7 8.5 4.5 6M17 8.5 19.5 6M9 7a3 3 0 0 1 6 0" />
    </>
  ),
  book: (
    <>
      <path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2Z" />
      <path d="M4 20a2 2 0 0 0 2 1h13v-3M8 7h7" />
    </>
  ),
  link: (
    <>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </>
  ),
  video: (
    <>
      <rect x="3" y="6" width="13" height="12" rx="3" />
      <path d="m16 10.5 5-3v9l-5-3" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
    </>
  ),
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <circle cx="9" cy="10" r="1.8" />
      <path d="m21 16-5-5-9 9" />
    </>
  ),
  paperclip: <path d="m20 11.5-7.8 7.8a5 5 0 0 1-7-7l8-8a3.3 3.3 0 0 1 4.7 4.7l-8 8a1.7 1.7 0 0 1-2.4-2.4l7.4-7.4" />,
  smile: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01" />
    </>
  ),
  filter: <path d="M4 5h16l-6 7.5V19l-4 2v-8.5z" />,
  more: <path d="M5 12h.01M12 12h.01M19 12h.01" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z" />
    </>
  ),
  lock: (
    <>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6z" />
      <path d="m9 12 2.2 2.2L15.5 10" />
    </>
  ),
  kanban: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="M8 7v8M12 7v4M16 7v10" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20V10M10 20V4M16 20v-7M21 20H3" />
    </>
  ),
  at: (
    <>
      <circle cx="12" cy="12" r="3.5" />
      <path d="M15.5 12v1.5a2.5 2.5 0 0 0 5 0V12a8.5 8.5 0 1 0-3.4 6.8" />
    </>
  ),
  reply: <path d="M10 8 5 12.5l5 4.5M5.5 12.5H14a5.5 5.5 0 0 1 5.5 5.5v1" />,
  download: <path d="M12 4v12M7 11l5 5 5-5M4 16v2.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V16" />,
  inbox: (
    <>
      <path d="M3 13.5 5.5 5h13l2.5 8.5V19a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
      <path d="M3 13.5h5l1.5 2.5h5l1.5-2.5h5" />
    </>
  ),
  login: (
    <>
      <path d="M10 4H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3" />
      <path d="M14 8l4 4-4 4M18 12H9" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 11a8 8 0 0 0-14.6-4.5L4 8" />
      <path d="M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5L20 16" />
      <path d="M20 20v-4h-4" />
    </>
  ),
  swap: <path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />,
  crown: <path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5z" />,
  rocket: (
    <>
      <path d="M12 15 9 12c1.5-4.5 4.5-8 10-9-1 5.5-4.5 8.5-9 10" />
      <path d="M9 12H5l2.5-3.5H11M12 15v4l3.5-2.5V13M6 17c-1 1-1.5 3-1.5 3s2-.5 3-1.5" />
    </>
  ),
  mute: (
    <>
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      <path d="m16.5 9.5 5 5M21.5 9.5l-5 5" />
    </>
  ),
  play: <path d="M7 4.5v15l12-7.5z" />,
  stop: <rect x="6" y="6" width="12" height="12" rx="2" />,
  poll: (
    <>
      <path d="M4 6h10M4 12h16M4 18h7" />
    </>
  ),
  hash: <path d="M9 3 7 21M17 3l-2 18M4 8.5h17M3 15.5h17" />,
  externalLink: <path d="M14 4h6v6M20 4l-9 9M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10" />,
  // A path through stops: approval tracks (methodologies).
  flow: (
    <>
      <circle cx="6" cy="19" r="2.5" />
      <circle cx="18" cy="5" r="2.5" />
      <path d="M8.5 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5" />
    </>
  ),
  // ───────── Kinds of task (features/issues/issueTypes.ts). The three original kinds use checkCircle, bug and book. ─────────
  // A conical flask with a wavy liquid line: a test.
  flask: (
    <>
      <path d="M9.5 3h5" />
      <path d="M10.5 3v6L5 18.2A2 2 0 0 0 6.7 21h10.6a2 2 0 0 0 1.7-2.8L13.5 9V3" />
      <path d="M7.6 15.2c1.4-.9 2.8.9 4.4 0s3-.9 4.4 0" />
    </>
  ),
  // A big sparkle with a small plus: something new.
  featureStar: (
    <>
      <path d="M10 5.5 11.8 10.2 16.5 12 11.8 13.8 10 18.5 8.2 13.8 3.5 12 8.2 10.2z" />
      <path d="M18.5 3.5v5M16 6h5" />
    </>
  ),
  // Two chevrons rising: make what exists better.
  upgrade: (
    <>
      <path d="m6.5 11.5 5.5-5.5 5.5 5.5" />
      <path d="m6.5 18.5 5.5-5.5 5.5 5.5" />
    </>
  ),
  // A compass needle in a ring: explore before deciding.
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.8 8.2-2 5.6-5.6 2 2-5.6z" />
    </>
  ),
  // A painter's palette with three paint wells.
  palette: (
    <>
      <path d="M12 3a9 9 0 0 0 0 18c1.4 0 2.1-1 2.1-2.1 0-.6-.3-1-.6-1.4-.3-.4-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4C21 6.7 17 3 12 3z" />
      <circle cx="7.6" cy="11.4" r=".6" />
      <circle cx="10.2" cy="7.6" r=".6" />
      <circle cx="14.8" cy="7.6" r=".6" />
    </>
  ),
  // A page with lines and a folded corner, plus a pen mark: documentation.
  docLines: (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5M8.5 12.5h7M8.5 16.5h7" />
    </>
  ),
  // A life ring: help is on the way.
  lifebuoy: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="3.6" />
      <path d="m5.6 5.6 3.9 3.9M14.5 14.5l3.9 3.9M18.4 5.6l-3.9 3.9M9.5 14.5l-3.9 3.9" />
    </>
  ),
  // A shield with a keyhole.
  shieldKey: (
    <>
      <path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6z" />
      <circle cx="12" cy="10.3" r="1.9" />
      <path d="M12 12.2v3.3" />
    </>
  ),
  // An open-ended spanner on the diagonal: upkeep.
  wrench: (
    <>
      <path d="M14.5 6.2a4.3 4.3 0 0 0 5.2 5.3l.1-.1a5.2 5.2 0 0 1-6.9 3.2l-6.7 6.7a2 2 0 0 1-2.9-2.9l6.7-6.7A5.2 5.2 0 0 1 12.6 4.2z" />
      <circle cx="5.9" cy="18.1" r=".6" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m3.8 6.6 7 5.4a2 2 0 0 0 2.4 0l7-5.4" />
    </>
  ),
  seal: (
    <>
      <circle cx="12" cy="10" r="6" />
      <circle cx="12" cy="10" r="2.6" />
      <path d="m8.6 15-1.6 6 5-2.4 5 2.4-1.6-6" />
    </>
  ),
  signature: (
    <>
      <path d="M3 17c2.5-5 4.5-9 6-9 2 0-2.5 9 .5 9 2 0 3-4 4.5-4 1.2 0 .6 3 2 3 1 0 2-1 3-2" />
      <path d="M3 21h18" />
    </>
  ),
  building: (
    <>
      <path d="M3.5 9.5 12 4l8.5 5.5" />
      <path d="M5.5 10v8M9.8 10v8M14.2 10v8M18.5 10v8M3.5 20.5h17" />
    </>
  ),
  cap: (
    <>
      <path d="M2.5 9 12 4.5 21.5 9 12 13.5z" />
      <path d="M6.5 11v5c1.5 1.6 3.3 2.5 5.5 2.5s4-.9 5.5-2.5v-5M21.5 9v5" />
    </>
  ),
  award: (
    <>
      <circle cx="12" cy="9" r="5.5" />
      <path d="m8.8 13.5-1.3 7 4.5-2.5 4.5 2.5-1.3-7" />
    </>
  ),
  heart: <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" />,
  laptop: (
    <>
      <rect x="4.5" y="5" width="15" height="10.5" rx="1.8" />
      <path d="M2.5 19h19" />
    </>
  ),
  language: (
    <>
      <path d="M3.5 5.5h9M8 3.5v2c0 4-2 7-4.5 8.5M5.5 9.5c1.3 2.3 3.4 3.8 6 4.5" />
      <path d="m12.5 20.5 4-9 4 9M14 17.5h5" />
    </>
  ),
  external: (
    <>
      <path d="M14 4.5h5.5V10M19.5 4.5 11 13" />
      <path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />
    </>
  ),
  captions: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="M10.5 10.2a2.2 2.2 0 1 0 0 3.6M17 10.2a2.2 2.2 0 1 0 0 3.6" />
    </>
  ),
  transcript: (
    <>
      <path d="M6 3.5h8.5L19 8v11.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1Z" />
      <path d="M14 3.5V8h5M8.5 12.5h7M8.5 16h4.5" />
    </>
  ),
  chapters: (
    <>
      <path d="M4 6h2M4 12h2M4 18h2M9.5 6H20M9.5 12H17M9.5 18H19" />
    </>
  ),
  flame: (
    <>
      <path d="M12 21c3.9 0 7-2.8 7-6.6 0-3.1-2-5.6-3.7-7.5-.4 1.9-1.4 3.2-2.8 3.6.4-3-1-5.8-3.5-7.5.2 3-1.6 5-3.1 7A7.4 7.4 0 0 0 5 14.4C5 18.2 8.1 21 12 21Z" />
      <path d="M12 21c-1.7 0-3-1.2-3-2.9 0-1.6 1.4-2.7 2.3-4 .9 1.4 3.7 2.4 3.7 4 0 1.7-1.3 2.9-3 2.9Z" />
    </>
  ),
  cards: (
    <>
      <rect x="7.5" y="3" width="13" height="15" rx="2.2" transform="rotate(8 14 10.5)" />
      <rect x="3.5" y="6" width="12.5" height="15" rx="2.2" />
      <path d="M7 11h5.5M7 14.5h3.5" />
    </>
  ),
  note: (
    <>
      <path d="M5 4h10l4 4v12H5Z" />
      <path d="M8.5 12h7M8.5 15.5h4M14.5 4v4h4.5" />
    </>
  ),
  highlighter: (
    <>
      <path d="m14.5 4.5 5 5-7.8 7.8-3.6.6-1.5-1.5.6-3.6Z" />
      <path d="m6.6 15.4-3 3.1L7 19.8l1.5-1.6M12.3 6.7l5 5" />
    </>
  ),
  medal: (
    <>
      <path d="M8 3h3l2 5M16 3h-3l-1.2 3" />
      <circle cx="12" cy="14.5" r="6" />
      <path d="m12 11.4.95 1.9 2.1.3-1.5 1.5.35 2.1L12 16.2l-1.9 1 .35-2.1-1.5-1.5 2.1-.3Z" />
    </>
  ),
  share: (
    <>
      <circle cx="18" cy="5.5" r="2.5" />
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="18.5" r="2.5" />
      <path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1" />
    </>
  ),
  brain: (
    <>
      <path d="M9.5 4.5A2.5 2.5 0 0 0 7 7a3 3 0 0 0-2.5 4.4A3 3 0 0 0 6 17a3 3 0 0 0 3.5 2.5c1.4 0 2.5-1.1 2.5-2.5V7a2.5 2.5 0 0 0-2.5-2.5Z" />
      <path d="M14.5 4.5A2.5 2.5 0 0 1 17 7a3 3 0 0 1 2.5 4.4A3 3 0 0 1 18 17a3 3 0 0 1-3.5 2.5c-1.4 0-2.5-1.1-2.5-2.5" />
    </>
  ),
  move: (
    <>
      <path d="M12 3v18M3 12h18M12 3 9.5 5.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5" />
    </>
  ),
  undo: (
    <>
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </>
  ),
  shieldCheck: (
    <>
      <path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6z" />
      <path d="m8.8 12.2 2.3 2.3 4.3-4.6" />
    </>
  ),
  xCircle: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m9 9 6 6M15 9l-6 6" />
    </>
  ),
  pulse: <path d="M3 12h4l2.5-6 5 12L17 12h4" />,
  idCard: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <circle cx="8.5" cy="11" r="2" />
      <path d="M5.8 16c.6-1.4 1.6-2.1 2.7-2.1s2.1.7 2.7 2.1M14 10h4M14 13.5h3" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  face: (
    <>
      <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" />
      <path d="M9 10h.01M15 10h.01M9.5 14.5c1.4 1.2 3.6 1.2 5 0" />
    </>
  ),
  code: <path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16" />,
  expand: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  mapPin: (
    <>
      <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  cpu: (
    <>
      <rect x="6" y="6" width="12" height="12" rx="2.5" />
      <rect x="9.5" y="9.5" width="5" height="5" rx="1" />
      <path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3" />
    </>
  ),
  bolt: <path d="M13 2.5 5 13.5h6l-1 8 8-11h-6z" />,
  compare: (
    <>
      <path d="M7 4v16M17 4v16" />
      <path d="m4 8 3-4 3 4M14 16l3 4 3-4" />
    </>
  ),
  box: (
    <>
      <path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" />
      <path d="m3 8 9 5 9-5M12 13v8" />
    </>
  ),
} as const;

export type IconName = keyof typeof paths;

/** Every icon name, for pickers and an icon gallery. */
export const ICON_NAMES = Object.keys(paths) as IconName[];

/**
 * Icons that point along the reading direction. They are drawn for Arabic
 * (chevronLeft = "next/forward") and mirror themselves when `<html dir="ltr">`.
 */
const DIRECTIONAL = new Set<IconName>(['chevronLeft', 'chevronRight']);

/**
 * `data-icon` names the symbol so `styles/icon-motion.css` can give it its own motion when its control is pressed,
 * hovered, focused or becomes current. The default size (1.25em) keeps an icon an icon where no CSS rule sizes it;
 * any CSS width and height override it.
 */
export function Icon({ name, className, ...props }: { name: IconName } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="1.25em"
      height="1.25em"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-icon={name}
      className={cx(DIRECTIONAL.has(name) && 'icon--dir', className)}
      {...props}
    >
      {paths[name]}
    </svg>
  );
}

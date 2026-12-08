# Components and helpers

Everything below is exported from `src/asaas-ui` (`import { Card, Button } from './asaas-ui'`).

## Contents
- Page frame: SiteHeader, TabBar, container and layout classes
- Surfaces: Ambient, Glass, Card
- Actions: Button
- Forms: Field, TextInput, TextArea, Select, MoneyInput, PasswordInput, PasswordStrength, FormError, Segmented
- Overlays: Modal, ConfirmDialog, Toast
- Data display: Stat, ProgressBar, ProgressRing, StatusPill, Avatar, MonthSwitcher, lists, tables, pills, chips
- Feedback: EmptyState, ErrorState, Skeleton and the page-shaped skeletons
- Typography: Swash, Stretch
- Icons and icon motion
- Helpers: format, period, useTheme, useScrollLock, kitText, cx
- Page layout classes
- «أساس الفاخر» (opt-in): luxe.css, Card solid, Seal, GoldThread, GoldShimmer, StarDivider

---

## Page frame

**`<SiteHeader brand nav actions? />`** is the sticky glass top bar. `nav` is the site's links
(`<NavLink>` or `<a>`), rendered once: in the bar above 900px, and in a panel behind a menu
button at 900px and below. The panel closes on a link tap, Escape, a tap outside, and when
the window grows past 900px. Keep `actions` to two or three small controls (theme, language,
sign-in).
```tsx
<SiteHeader
  brand={<Link to="/" className="brand"><span className="brand__mark" />أساس</Link>}
  nav={<><NavLink to="/" end>الرئيسية</NavLink><NavLink to="/projects">المشاريع</NavLink></>}
  actions={<Button variant="ghost" icon={theme === 'dark' ? 'sun' : 'moon'} label="الوضع" onClick={toggle} />}
/>
<main className="container">…</main>
```

**`<TabBar label?>`** is a bottom tab bar for apps with three to five sections, shown at 900px
and below. Give each `NavLink` an `<Icon>` and a one-word label. When it is on the page, the
body gets bottom padding and the assistant launcher moves above it.

**Classes:** `.container` (shared width and side padding), `.section` (vertical rhythm for
marketing sections), `.display` and `.title` (fluid hero and section headings), `.cluster`
(a wrapping row of buttons or tags).

## Surfaces

**`<Ambient />`** is the brand background (gold orbs, a pattern, a faint logo watermark).
Mount it once, behind everything. The glass refracts it.

**`<Glass as? thick? pill? className? …>`** is a liquid-glass surface. Pass `as="header"`,
`"section"` or `"nav"` for semantics, `thick` for floating chrome (bars, panels, dialogs), and
`pill` for capsules. Every other HTML attribute passes through.

**`<Card title? icon? actions? solid? className?>`** is a glass card with an optional header: a
title, an icon from the icon set, and actions on the far side. `solid` makes it an opaque
`.surface` card (needs `luxe.css`).
```tsx
<Card title="آخر الحركات" icon="list" actions={<Button size="sm" variant="ghost">الكل</Button>}>
  …
</Card>
```

## Actions

**`<Button variant? size? icon? label? loading? loadingLabel? ref? …button attrs>`**
- `variant`: `'glass'` (default) · `'primary'` (gold, one per view) · `'ghost'` · `'danger'`
- `size`: `'md'` (default) · `'sm'`
- `icon` + children gives an icon with text. `icon` + `label` and no children gives an
  icon-only button, where `label` is the accessible name and the tooltip.
- `loading` puts a spinner in place of the icon, disables the button and sets `aria-busy`.
  `loadingLabel` («جارٍ الحفظ…») replaces the text while it spins, so the button says what
  is happening.
- `ref` reaches the `<button>` (React 19 passes it as a prop), for example to focus it.
```tsx
<Button variant="primary" icon="plus" onClick={add}>تسجيل مصروف</Button>
<Button variant="primary" icon="check" loading={save.isPending} loadingLabel="جارٍ الحفظ…">حفظ</Button>
<Button variant="ghost" size="sm" icon="trash" label="حذف" onClick={remove} />
```
Links styled as buttons: `<a className="btn btn--primary">…</a>` (classes `btn`,
`btn--primary|glass|ghost|danger`, `btn--sm`).

## Forms

Wrap a form in `<form className="form">`. Put two fields side by side with
`<div className="form__row">`; they stack on phones.

**`<Field label hint?>{(id) => <TextInput id={id} … />}</Field>`**. The child is a function
that receives the generated `id`, so the label is always linked to its input. `hint` can be a
string or a node.

- **`TextInput`, `TextArea`, `Select`** are the native elements, styled.
- **Dates and times:** `TextInput type="date" | "datetime-local" | "time"` keeps the native
  picker (the phone's wheel, the browser's calendar) but shows the value in the kit's own
  face: Latin digits, the month by name in the page language («26 نوفمبر 2026»), a calendar or
  clock icon, and «اختر التاريخ» when empty. The value stays the native `YYYY-MM-DD` /
  `YYYY-MM-DDTHH:mm` / `HH:mm` string.
  ```tsx
  <Field label="تاريخ التسليم">{(id) => <TextInput id={id} type="date" value={due} onChange={(e) => setDue(e.target.value)} />}</Field>
  ```
- **`MoneyInput value onChange`** takes integer amounts, shows thousands separators, and
  calls `onChange(number | null)`.
- **`PasswordInput`** has a show/hide toggle. **`PasswordStrength password`** is a 4-step
  meter you can put in `hint`.
- **`FormError error`** shows an error's message (an `Error` or any value), or nothing (also
  for an empty string).
- **`Segmented label value options onChange`** is a sliding segmented control.
  `options: { value, label, count? }[]`.

```tsx
<form className="form" onSubmit={submit}>
  <div className="form__row">
    <Field label="الاسم">{(id) => <TextInput id={id} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
    <Field label="المبلغ" hint="بالريال">{(id) => <MoneyInput id={id} value={amount} onChange={setAmount} />}</Field>
  </div>
  <FormError error={save.error} />
  <Button type="submit" variant="primary" icon="check" loading={save.isPending}>حفظ</Button>
</form>
```

## Overlays

**`<Modal title onClose footer? wide?>`** is a glass dialog in a portal. It moves focus to the
first field (or the dialog), keeps Tab inside, locks page scroll (`useScrollLock`, on both
`<html>` and `<body>`), scrolls a long body
inside the dialog with the header and footer fixed, closes on Escape, the
backdrop and the close button, returns focus to the opener, and gives a string `title` its
swash form. Put the
actions in `footer`, primary first. To submit a form from the footer, give the form an `id`
and use `<Button type="submit" form="that-id">`.

**`<ConfirmDialog title onConfirm onClose pending? error? confirmLabel? tone? icon?>children</ConfirmDialog>`**
asks before an action. The default `tone="danger"` is for deleting: a red «حذف» button with
the trash icon and «جارٍ الحذف…» while `pending`. `tone="primary"` is for approving, sending
or publishing: a gold button with a check (or `icon`), labelled by `confirmLabel`.
```tsx
<ConfirmDialog title="حذف المهمة؟" onConfirm={remove} onClose={close} pending={del.isPending} error={del.error}>لا يمكن التراجع.</ConfirmDialog>
<ConfirmDialog title="اعتماد الطلب؟" tone="primary" confirmLabel="اعتماد" icon="send" onConfirm={approve} onClose={close}>…</ConfirmDialog>
```

**Toasts:** `const notify = useToast(); notify('تم الحفظ'); notify('تعذر الحفظ', 'error');`
This needs `<ToastProvider>` at the root.

## Data display

- **`<Stat label icon amount foot? tone? unit? delta?>`** is a headline number tile. `unit`
  follows the number: the site currency by default, `"%"` or a word, or `null` for a plain
  count. `delta` is a small change note beside it («+3 هذا الأسبوع»). Use `tone="negative"`
  to show it in red. Lay several out in `<div className="grid grid--stats">`.
- **`<ProgressBar value max />`** and **`<ProgressRing value max size? >{centre}</ProgressRing>`**
  show progress, with a gold gradient on the ring.
- **`<StatusPill status />`** shows `'paid' | 'partial' | 'unpaid'` with an icon and a label,
  using the reserved state colours. Edit `STATUS_META` in `ui/Status.tsx` for other domains
  (each `label` is a `kitText` key, so add the words to `lib/i18n.ts`), but keep three states
  at most.
- **`<Avatar name status? size? />`** shows initials (skipping «ال»). A `status` adds a
  coloured ring.
- **`<MonthSwitcher value onChange />`** moves between months for `YYYY-MM` values, and has a
  "this month" shortcut.

Classes for lists and tables:
- **Lists:** `div.list > div.row` (add `row--stack` to stack on phones). Inside a row:
  `.row__main` with `.row__title` and `.row__meta`, then `.row__amount` and `.row__actions`.
  `.kind-icon` with `--in`, `--out` or `--gold` is a round icon at the start.
- **Tables:** `div.table-wrap > table.table`.
- **Pills:** `span.pill` with `--paid`, `--partial`, `--unpaid`, `--neutral`, `--in` or `--out`.
- **Chips:** `button.chip` with `aria-pressed` makes filter chips, inside `div.chips`.
- **Text:** `.muted` (secondary text), `.subtle` (smaller tertiary text), `.num` (numbers in
  Sans, bidi-isolated).

## Feedback

- **`<EmptyState icon? title>{children}</EmptyState>`** says what is missing and what to do.
- **`<ErrorState error onRetry? />`** shows a load failure with a retry button.
- **Skeletons** (`ui/Skeleton.tsx`, `styles/skeleton.css`) stand in for content while it
  loads, shaped like what is coming so nothing jumps when it arrives. They are hidden from
  screen readers, which hear «جارٍ التحميل» once, and stop shimmering under reduced motion.
  - `<Skeleton height? count? shape?>` rows or blocks; `<Bone w h round?>` one bar to build
    your own.
  - Page shapes: `<PageSkeleton rows? cards? stats?>`, `<CardsSkeleton count?>`,
    `<StatsSkeleton count?>`, `<TableSkeleton rows? cols?>`, `<BoardSkeleton columns?>`
    (kanban), `<ChatSkeleton>`, `<CalendarSkeleton>`.
  ```tsx
  if (tasks.isPending) return <PageSkeleton stats={4} rows={8} />;
  ```

## Typography

- **`<Swash>{title}</Swash>`** puts a swash on the last letter, when that letter has one
  (ئ ب ت ث س ش ص ض ف ق ك م ن ى ي). Use it once per heading.
- **`<Stretch before="صب" after="اح" length={3} />`** renders «صبَــاح» with the extended
  fatha. It uses font feature `ss0(length + 2)`, and `length` can be 1 to 5.
- Headings `h1`–`h3` use Serif Display automatically. Long copy uses `.prose` or
  `var(--font-text)`.

## Icons

`<Icon name="…" />` draws stroke icons in `currentColor`, sized to the text (`1.25em`; CSS or
`width`/`height` set another size). There are 137 of them, and `ICON_NAMES` lists every name (the
`IconName` type checks it). Look there before drawing a new one. They cover money and
dashboards (`wallet vault receipt chart trend`), work (`kanban flag target calendar clock`), people (`users user crown award`), messages (`message mail bell send reply
paperclip`), files and media (`file image video mic camera printer`), settings and
security (`settings lock shield shieldCheck key`), learning (`book cap brain note`) and AI
(`sparkle cpu bolt`).

`chevronLeft` and `chevronRight` are directional: drawn for Arabic (`chevronLeft` = next) and
mirrored automatically when `<html dir="ltr">`. To add an icon, put its SVG parts into the
`paths` map in `ui/Icon.tsx` (24×24 viewBox, stroke-based, no fill), and add its name to
`DIRECTIONAL` if it points along the reading direction.

**Motion.** Every icon is `svg[data-icon="name"]`, and `styles/icon-motion.css` gives 56 of them
a motion of their own, addressed by the order of their parts (`--ic-m1` moves the first
part, `--ic-m` all of them). It plays when the control is hovered, focused from the keyboard,
tapped (`startIconPress()` in `main.tsx` marks the pressed control with `data-icon-play` for a
second), or is the current choice (`aria-current`, `aria-pressed`, `aria-selected`,
`.is-active`). It is off under reduced motion. If you redraw an icon that has a rule, keep
the order of its parts, or update its rule.

**`<AnimatedIcon name delay? idle? every? trigger? …svg attrs>`** plays that same motion without
a touch: once when it first comes into view (after `delay` ms), again when `trigger` changes,
and with `idle` every `every` ms (4200 by default) while it is on screen and the tab is open. Use
it where an icon stands alone and draws the eye: the round icon at the start of account or
settings rows, an empty state, a hero badge. Stagger neighbours so they don't move together, and
keep `idle` to a few icons per screen. Buttons and tabs already play on press and when current, so
they keep plain `icon`.

```tsx
{links.map((link, i) => (
  <a className="row" href={link.href} key={link.href}>
    <span className="kind-icon kind-icon--gold">
      <AnimatedIcon name={link.icon} delay={300 + i * 90} idle every={5200 + i * 900} />
    </span>
    <span className="row__main"><span className="row__title">{link.label}</span></span>
  </a>
))}
```

## Helpers

- **`lib/format`:**
  - Numbers: `formatNumber(n)`, `formatMoney(n)`, `formatSigned(n, 'in' | 'out')`,
    `formatCompact(n)`.
  - Dates and months: `formatDate('YYYY-MM-DD' | ISO)`, `formatDateTime(ISO)` («26 نوفمبر،
    10:30 ص»), `formatPeriod('YYYY-MM')` («أكتوبر 2026»), `formatMonthShort`.
  - Names: `firstName(name)`, `initials(name)`.
  - Currency: `CURRENCY`.
  - Output uses Latin digits, a true minus sign (−), and month names in the page language
    (Arabic, or English when `<html lang="en">`).
- **`lib/period`:** `today()`, `currentPeriod()`, `shiftPeriod(p, ±n)`, `periodBounds(p)`
  (`{ from, to }`).
- **`useTheme()`** returns `[theme, toggle]`. It saves the choice to `localStorage`
  (`asaas-theme`) and updates `<html data-theme>` and the `theme-color` meta. A typical
  toggle button is `<Button icon={theme === 'dark' ? 'sun' : 'moon'} label="الوضع" onClick={toggle} />`.
- **`kitText(key)`** returns one of the kit's own words in the page language (`<html lang>`);
  **`setKitText(lang, entries)`** rewords them, and **`kitLang()`** returns `'ar'` or `'en'`.
- **`useScrollLock(active?)`** stops the page behind an overlay from scrolling (a drawer, a
  full-screen panel). `Modal` already uses it. Layers opened over each other each restore what they found.
- **`cx(...classes)`** joins class names and skips falsy ones.

## Page layout classes

- **`div.page`:** the page column, with a gap and an entry animation.
- **`div.toolbar`:** a title row with actions on the far side. On phones its buttons go full
  width.
- **Grids:** `div.grid` (one column), `.grid--stats` (auto tiles, two columns on phones),
  `.grid--main` (wide + narrow) and `.grid--halves`. The last two become one column under
  1080px.
- **`.brand` / `.brand__mark` / `.brand__name` / `.brand__tag`:** the logo lockup. The mark
  switches between `/logo-dark.png` and `/logo-light.png` with the theme.
- **`.hide-mobile`:** hidden under 900px, where the gutter also narrows to 14px.
- **Breakpoints:** 640px (phone), 900px (tablet: header menu, tab bar), 1080px (grids to one
  column). Use the same values in site CSS.

## «أساس الفاخر» (opt-in)

Import `./asaas-ui/styles/luxe.css` after `index.css` (it brings `identity.css` with it). It
only adds classes, so the glass kit keeps working beside it.

- **Solid surfaces:** `.surface` (opaque card), `.surface--flat`, `--well` (sunken),
  `--raised`, `--window` (a dialog-like panel) and `--crowned` (a gold hairline on top; once
  per screen). `<Card solid>` renders a `.surface` card. `.on-canvas` puts a section on the
  page colour.
- **Buttons and fields:** `btn--gold` (solid gold, the one main action), `btn--ink`,
  `btn--solid`, and `input--solid`.
- **Tags:** `span.tag` with `--gold`, `--ok`, `--warn`, `--err` or `--info`.
- **Type scale:** `.t-display`, `.t-h1`–`.t-h3`, `.t-lead`, `.t-body`, `.t-ui`, `.t-caption`,
  `.t-eyebrow`, and `.tabular` for aligned figures.
- **Category tiles:** `.cat-tile` (and `--sm`) takes its colour from `--cat`, set per tile:
  `style={{ '--cat': 'var(--accent)' }}`.
- **Signature pieces** (`ui/Signature.tsx`):
  - `<Seal size? stamp? label?>`: the gold seal with the eight-point star, for one success
    moment (published, approved). `stamp` presses it in.
  - `<GoldThread d live?>`: a gold connector path, drawn inside your own `<svg>`; `live`
    runs a glint along it while something is working.
  - `<GoldShimmer lines? height? label?>`: a quiet gold loading placeholder for a premium
    screen (use the regular skeletons elsewhere).
  - `<StarDivider label?>`: a rule with the star in the middle, between sections.
  - `starPathD(cx, cy, long, short)` gives the star's path for your own SVG.

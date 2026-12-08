# Maintaining the kit

For whoever changes `template/` itself. Building a site with the kit needs none of this.

## Where the kit comes from

The kit started as the shared UI of the Asaas fund (fund.ai-asaas.com) and is now ahead of it:
bilingual kit text (`lib/i18n.ts`), `ui/SiteHeader.tsx` with `TabBar`, `styles/shell.css`,
`public/theme-init.js`, logical CSS for English, mirrored chevrons, a focus-trapping `Modal`,
and the general assistant in `assistant/`.

In November 2026 the newer projects' additions were merged back in (commit `7a6f13f`): the full
icon set with its motion (Itbali admin, Sawwi, the academy, Malamih), skeletons and
`useScrollLock` (Sawwi), date fields, button spinners and `ConfirmDialog tone` (Sawwi, Itbali),
the assistant's photos, saved chats and Markdown (the accounting system and the company site),
and the luxe layer (Mesbah). Later, `AnimatedIcon` came from the Itbali phone app, where icons
play their motion when they appear and every few seconds.

## Bringing a project's change back

Each site owns its copy of the kit and may change it. When a project adds something general (a
component, an icon, a fix that every site needs), bring it back here:

1. Compare the project's `src/asaas-ui/` with `template/src/asaas-ui/`, ignoring line endings
   (`diff -r --strip-trailing-cr`). Most differences are the project's own wording or an older
   copy of the kit; keep only what is newer and general.
2. Port it by hand. Keep the kit's conventions: logical CSS, tokens instead of colours, words
   through `kitText`, and type checks that pass under `noUncheckedIndexedAccess`.
3. Update `index.ts`, `references/components.md` (including the icon and motion counts) and
   this file's history.
4. Install the kit into a fresh `react-ts` Vite project and run `npm run build`, then check the
   change in the browser in both themes, in English, and at 375px.

Git history is the backup: there is no need to copy the kit elsewhere before a merge.

## Comparing with the fund

`scripts/assemble-from-fund.cjs` assembles the fund's version of the kit's files (with the
fund-only imports removed) into an empty folder, so you can compare it with the kit and port
what the fund changed:

```bash
node scripts/assemble-from-fund.cjs <fund repo>/apps/web <empty folder>
```

It never writes into `template/`. `assistant/` and `index.ts` are the kit's own and have no fund
version.

# Acron mobile design system — ChatGPT theme

Since 2026-11-16 the app uses the web portal's **ChatGPT** theme: an almost-black canvas (white in light mode), graphite surfaces, hairline borders, and neutral primary buttons (white in dark, black in light). Purple (`#a376ed` dark / `#7c4ddc` light) is the only accent: links, focus, progress and the assistant. Everything is flat: no gradients on hero cards, the splash or anywhere else. The layout and components from the earlier "soft premium" pass stay the same: Plus Jakarta Sans, the Shopify-style dock and the Sidekick-style assistant. Older notes below may still mention green; `src/lib/theme.ts` is the source of truth.

**Sources of truth**
- `src/lib/theme.ts`: hex palette, tones, pastels, type roles, spacing, radii, elevation, springs.
- `src/global.css`: the same colors as CSS variables, the font variables HeroUI reads, the radius base, and the card shadow.
- `src/components/ui/typography.tsx`: type-role components, including `Money`.

Keep `theme.ts` and `global.css` in step. `node scripts/check-ui-theme.cjs` fails if any text, badge, pastel, button or hero pair drops below WCAG AA.

## Color

| Role | Light | Dark | Use |
|---|---|---|---|
| `background` | `#eff2f0` mint-grey canvas | `#0b0d0c` charcoal | Screen |
| `surface` | `#ffffff` | `#161a18` | Cards, dock, header buttons |
| `surface-secondary` / `-tertiary` | `#f4f6f5` / `#e6ebe8` | `#1e2321` / `#2a302d` | Pressed states, tracks, current-tab disc |
| `foreground` / `muted` | `#0f1412` / `#5b6862` | `#f1f4f2` / `#9aa6a0` | Text |
| `ink` / `ink-foreground` | `#0f1412` / `#fff` | `#f1f4f2` / `#0b0d0c` | **Primary buttons**: the black pill (white pill in dark) |
| `accent` | `#11744b` | `#4fd394` | Links, unread dots, progress |
| `lime` | `#c6f36d` | same | Highlights on the green hero only (always with ink text) |
| Status | `success` `warning` `danger` `info` | — | Status text and badges only |

- **Hero (`summaryPalette`):** a gradient from `#0a2f22` to `#12634a` with lime and teal glows, identical in both schemes.
- **Pastels (`getPastel`):** `mint`, `sky`, `peach`, `lilac`, `lemon`. They identify things (a class, a metric), never status. A class's pastel is hashed from its title, so it stays the same everywhere.

## Typography

One family: **Plus Jakarta Sans**, registered per weight (`PlusJakartaSans-Regular/Medium/SemiBold/Bold`), because Android can't synthesize weights for custom fonts. HeroUI's `Text` picks it up through `--font-normal/medium/semibold/bold`. Don't set `fontWeight` on raw text; use `fonts.*`.

| Role | Size / line | Use |
|---|---|---|
| `Hero` | 40 / 46 bold | Welcome |
| `Title` | 28 / 34 bold, one line | Tab-root titles (dashboards show the first name; the greeting and club go in the context line) |
| `TitleCompact` | 22 / 28 bold | Pushed screens, auth steps |
| `Money` / `Figure` | 40 / 46 semibold | Hero amounts; cents are set at 62% size and 55% opacity |
| `FigureSm` | 26 / 32 | Tiles, prices |
| `SectionTitle` | 18 / 24 bold | Section headings |
| `Eyebrow` | 13 / 18 medium, sentence case | Context lines, small labels |

Display roles cap system text scaling at 1.2×; body text scales freely. Money is formatted with `narrowSymbol`, and a guard strips Android's "US$" prefix.

## Layout, shape, elevation

- **Spacing:** gutter 20, 28 between sections, 12 between cards, 18 inside cards.
- **Radius:** controls about 14 (`rounded-lg`), cards 24–28 (`rounded-2xl` / `radius.lg`), hero 30, pills and the dock `rounded-full`.
- **Cards float:** `shadow-surface` / `elevation.card` (`0 6 18 rgba(29,42,36,.06)`) with no border. Dark mode drops the shadow and relies on the surface tone.
- **Header:** pinned. A context line (the greeting and club), a one-line title, and the bell sit above the scroll area; a hairline appears under the header only once content scrolls.
- **Lists that are feeds** (notifications) run full-bleed: no card, hairline row borders, grouped into "New" and "Earlier".

## Navigation: the dock

`DockTabBar` (`components/tab-bar.tsx`), after Shopify:
- A floating white pill with the role's main destinations as 46pt icon buttons.
- **Profile** in its own round button beside the pill.
- The current tab gets a soft grey disc and a filled glyph; others are muted outlines. There are no colored highlights.
- Every button has `tab` role, `selected` state and its name as the accessibility label. Long-press emits `tabLongPress`.
- Hidden for the keyboard on Android. Content clears it via `useTabBarInset()`.

## Components

| Component | Notes |
|---|---|
| `AppScreen` | Pinned header, pull-to-refresh, and a "Refresh page" accessibility action on the title row (checked) |
| `Button` | `primary` = ink pill (inline style, so it beats HeroUI's variant class), `secondary`, `danger`, `ghost`; 52pt |
| `SummaryCard` | Gradient hero; `Money` figure when the title is an amount; children for chips and a white action pill |
| `StatCard` | Pastel tile, no border; `adjustsFontSizeToFit` on the figure |
| `ClassCard` | Pastel class card: time chip, bold title, capacity rail, "x spots left" / "Class full" / "You're booked" in words |
| `Panel` / `PanelRow`, `QuickActions` | White floating cards, circular icon discs |
| Classes `WeekStrip` | Seven day pills; the selected day is an ink pill, and a dot marks days with classes |
| `Badge`, `Input`, `FieldGroup` | Pills / persistent labels / grouped white card |

## Motion and accessibility

Unchanged from before:
- Springs (`standard`, `gentle`, `press`); `PressableScale` on tiles and cards; reduced motion respected.
- Figures render immediately; ornaments and glows are hidden from screen readers.
- Status is always in words.
- Targets are at least 44pt.

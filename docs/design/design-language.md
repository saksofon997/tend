# Tend Design Language

A visual and interaction language for a comfort companion that feels calm, honest, and useful — never like a productivity tool or guilt-driven todo list.

---

## 1. Design principles

These come directly from the MVP product rules. Every UI decision should pass at least one of these checks.

| Principle | What it means in UI |
|-----------|---------------------|
| **Awareness, not pressure** | Surfaces drift with neutral language ("11 days ago", "Getting stale"). No countdown timers, no "OVERDUE" badges, no red. |
| **Straightforward** | One primary action per screen region. No kanban, projects, labels, or nested navigation. |
| **Fast to scan** | Home answers one question: *what could use attention now?* Hierarchy is status → type → age. |
| **Gentle by default** | Mild palette, soft borders, generous whitespace. Stronger emphasis only for `must` items that need attention. |
| **Honest metadata** | Show rhythm, last tended, and type openly. The user should understand *why* something is surfaced. |
| **Sparse musts** | Must/Want selector includes guidance copy. Must styling is noticeable but not alarming. |

### Anti-patterns (do not build)

- Red, orange alarm colors for stale items
- Streak counters, points, progress rings
- Checkbox todo lists with due dates
- Dense data tables or analytics charts
- Modal nag loops for reminders
- Harsh validation (shake animations, loud error banners)

---

## 2. Visual personality

**One-line summary:** *An illustrated Japanese journal on a quiet morning — aged parchment, ink, and a little morning dew.*

- **Paper first:** Warm washi surfaces (`#E8DDCA` page, `#F4EDE1` cards). About 80–90% of the interface is parchment, ink, and botanical color.
- **Dew second:** Translucent ivory controls (Soft Dew and Raised Dew) for filters, date controls, and small floating menus. Never on content cards or the journal sheet.
- **Gentle fonts:** Newsreader for titles, statistics, and journal writing. DM Sans for UI, buttons, and metadata.
- **Straightforward layout:** Single-column content, clear section headers, solid moss-green primary buttons.
- **Artwork stays behind the UI:** A parchment landscape or portrait fills the page. Cards and type use tokens, not colors sampled from the painting.

---

## 3. Typography

### Font pairing

Load in `app/layout.tsx` via `next/font/google`:

| Role | Family | Weights | Usage |
|------|--------|---------|-------|
| Display | **Newsreader** | 400, 500, 600 | Page titles, statistics, journal writing |
| Body / UI | **DM Sans** | 400, 500, 600 | Body copy, labels, buttons, list items |
| Mono (optional) | **DM Mono** | 400 | Time ranges in availability editor only |

```tsx
// layout.tsx pattern
import { DM_Sans, Newsreader } from "next/font/google";

const display = Newsreader({ subsets: ["latin", "latin-ext"], variable: "--font-display" });
const body = DM_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-body" });
```

Apply: `className={`${display.variable} ${body.variable} font-body`}` on `<body>`.

### Type scale

| Token | Size | Weight | Font | Example |
|-------|------|--------|------|---------|
| `text-3xl` | 36px | 500 | display | Editorial title |
| `text-2xl` | 32px | 500 | display | Screen title |
| `text-xl` | 22px | 500 | display | Section: "Needs attention" |
| `text-lg` | 18px | 500 | body | Item card title |
| `text-base` | 16px | 400 | body | Body paragraphs, form labels |
| `text-sm` | 14px | 400 | body | Metadata ("every 7 days") |
| `text-xs` | 12px | 500 | body | Badges, chip labels |

### Copy tone

| Context | Do | Don't |
|---------|-----|-------|
| Status | "Getting stale", "Needs attention" | "Overdue", "Late", "Missed" |
| Age | "Last tended 11 days ago" | "11 days overdue" |
| Reminders | "Bed sheets could use attention" | "You forgot bed sheets!" |
| Empty state | "Nothing needs attention right now" | "All caught up! 🎉" |
| Errors | "Enter a valid email address" | "Invalid input!" |
| Must guidance | "Use must sparingly — for things that truly can't drift" | "Must = urgent!!!" |

---

## 4. Color system

All values live in [`tokens.css`](./tokens.css). Use semantic tokens, not raw hex, in components.

### Surfaces

```
Page          → --tend-bg (#E8DDCA parchment), with the scene painting behind the column
Card          → --tend-bg-elevated (#F4EDE1), 16px radius, 1px --tend-border
Inset section → --tend-bg-muted (#EEE5D7)
Raised paper  → --tend-bg-raised (#F8F2E8)
List hover    → --tend-bg-subtle
```

Soft Dew (`.tend-dew-soft`) and Raised Dew (`.tend-dew-raised`) live in `apps/web/app/globals.css` and `apps/mobile/src/theme.ts` (`dewSoft`, `dewRaised`). Change those values to adjust translucency everywhere. Selected filters use solid `--tend-primary-muted` with sage border (`.tend-dew-selected`), not transparency alone.

### Status colors

Status communicates drift, not failure. Wants never look "broken."

| Status | Text token | Background token | When |
|--------|------------|------------------|------|
| Fresh | `--tend-status-fresh` | `--tend-status-fresh-bg` | Within half the rhythm |
| Getting stale | `--tend-status-stale` | `--tend-status-stale-bg` | Past half rhythm, within full rhythm |
| Needs attention | `--tend-status-attention` | `--tend-status-attention-bg` | Past full rhythm |

**Must + needs attention:** Tint the whole card with `--tend-type-must-bg`, keep the normal 1px border, and let the Must badge say the rest. No side stripes on any card. This is the strongest emphasis in the app, and still not red.

### Type colors

| Type | Accent | Background | Border |
|------|--------|------------|--------|
| Want | `--tend-type-want` | `--tend-type-want-bg` | `--tend-type-want-border` |
| Must | `--tend-type-must` | `--tend-type-must-bg` | `--tend-type-must-border` |

### What comes first

One rule orders home and picks the item named under the greeting (`attentionPriority` in `@tend/domain`):

1. Status first: needs attention, then getting stale, then looking good.
2. Within a status, how late something is **for its own rhythm**: `days past rhythm / (rhythm + 3)`. Two weeks late on a weekly tend counts for more than two weeks late on a yearly one.
3. Musts get a head start of 0.5. Want lateness stops counting at 1.

So a must normally leads. A want leads when it has clearly drifted and the must only just came due. A must that is truly late always leads. Something never tended counts as a full 1.

Phone notifications keep their own stricter order, in `docs/api/notifications.md`.

### Life area chips (optional filter)

Use neutral chip styling; area-specific color is not required for MVP. If adding color later, keep each area within the same muted saturation as status tokens.

| Area | Suggested muted accent |
|------|------------------------|
| household | `#8a9a7b` |
| health | `#7a9a8f` |
| relationships | `#9a8a7b` |
| pets | `#8a8a9a` |
| vehicle | `#7a8a9a` |
| admin | `#8a8580` |
| personal | `#9a858f` |

---

## 5. Spacing & layout

### Grid

4px base unit. Prefer `--tend-space-4` (16px) as default padding inside cards; `--tend-space-6` (24px) between sections.

### Page structure

```
┌─────────────────────────────────────────┐
│ AppShell header (logo, nav, user)       │
├─────────────────────────────────────────┤
│                                         │
│   PageHeader (title + subtitle)         │
│                                         │
│   [ max-width: 640px, centered ]        │
│                                         │
│   Section 1                             │
│   Section 2                             │
│                                         │
└─────────────────────────────────────────┘
```

- **Content max width:** `640px` (`--tend-content-max`) for home and lists
- **Form max width:** `768px` (`--tend-content-wide`) for item create/edit
- **Mobile:** Full bleed with `16px` horizontal padding; no side nav. On compact web viewports the AppShell header folds away while scrolling down and returns on scroll up.

### Section rhythm

Each attention section on home:

1. Section header (`text-xl`, display font) + optional count
2. `12px` gap
3. Stack of `TendItemCard` with `8px` gap between cards
4. `32px` gap before next section

---

## 6. Elevation & borders

Tend is mostly **flat**. Depth is communicated through background shifts, not shadows.

| Element | Treatment |
|---------|-----------|
| Cards | 16px radius, `1px` border `--tend-border`, optional `--tend-shadow-sm` |
| Inputs | Warm paper, `1px` border `--tend-border-subtle`; focus ring sage with a soft green halo |
| Chips | Soft Dew when idle; solid sage fill when selected. Radius 18px |
| Modals / sheets | Paper surface, `--tend-shadow-lg`, 16px radius |
| Menus | Raised Dew for the short account menu |
| Buttons | Solid moss primary (`#596D55`, pressed `#485A45`, radius 12px). Secondary actions use muted paper. Soft Dew only for lightweight controls |

---

## 7. Motion

Subtle and functional. No bounce, no confetti.

| Interaction | Duration | Easing |
|-------------|----------|--------|
| Button hover | 120ms | `--tend-ease` |
| Focus ring | 120ms | `--tend-ease` |
| Card hover bg | 200ms | `--tend-ease` |
| Section expand | 200ms | `--tend-ease` |
| Compact header fold | 200ms | `--tend-ease` |
| Swipe to tend | 240ms out, 180ms close | `--tend-ease`; follows the finger while dragging |

Honor `prefers-reduced-motion: reduce` — tokens zero out durations.

---

## 8. Iconography

Use **Lucide React** (ships with shadcn). Stroke width 1.5, size 16–20px inline with text. `HandsGivingIcon` is the converted filled palms-up glyph, not a Lucide stroke.

| Concept | Icon |
|---------|------|
| Mark tended | Palms-up-together (`HandsGivingIcon`) — tending, not a to-do check |
| Add item | `Plus` |
| Edit | `Pencil` |
| Archive | `Archive` |
| Delete | `Trash2` |
| Settings / availability | `Clock` |
| Must indicator | `CircleDot` (small, in badge) |
| Reminder | `Bell` (outline only, never filled red) |

---

## 9. Screen patterns

Maps to routes in `docs/pre-alpha-development-plan.md`.

### Auth (`/login`, `/register`)

- Centered card on linen background
- Short pre-alpha disclaimer in `text-sm` muted
- Single-column form, `FormField` stack
- Primary button full width

### Onboarding (`/onboarding`)

- Full-page steps, no chrome beyond logo
- One decision per step (welcome → choose path → form/presets)
- Skip always visible as ghost button, never hidden
- Progress: subtle step dots, not a progress bar

### Home (`/`)

```
Greeting + one thing to start with
LifeAreaFilter chips
─────────────────────────────────────
Needs attention          [count]
  TendItemCard × n
Getting stale            [count]
  TendItemCard × n
Looking good             [count]
  TendItemCard × n (collapsed by default if >3)
─────────────────────────────────────
```

### Item detail (`/items/[id]`)

- Header: name + `StatusBadge` + `TypeBadge`
- Metadata block: rhythm, last tended (`RelativeTime`), life area
- Primary: `MarkTendedButton` (full width)
- Secondary: Edit, Archive
- Recent events list (simple, no charts)

### Quick add (`/items/new`)

- Same fields as onboarding item form
- `TypeSelector` with must guidance callout
- `RhythmSelect`, optional life area, last tended date

### Presets (`/presets` or modal)

- `TabList` for life areas
- `PresetCard` grid/list — tap opens edit form pre-filled

### Settings (Android app)

- One menu: account, preferences, reminders, then start fresh
- Each row shows its current saved value and opens its own page; Availability is one tap away
- Sign out sits in the account group, apart from Reset, which always asks first
- Feedback appears on the page, or under the row if a result lands after leaving
- Back returns to the row it came from

### Availability (`/settings/availability`)

- Per-day rows: day label + time window inputs
- Empty days are fine — show muted "No windows"
- Save is explicit; no auto-save toast spam

### History (`/history`)

- Flat list: item name + tended date
- Tap to correct — no streaks, no stats
- On mobile web, reached from Check In rather than the primary nav
- `/activity` redirects here

### Reflections (`/reflections`)

- One leaf per calendar day, up to 1000 characters
- Date picker to jump; desktop month tiles; mobile notebook paging
- Lined paper, never a score or streak

---

## 10. Accessibility

- Minimum touch target: `44×44px` for primary actions
- Focus visible on all interactive elements (ring token)
- Status never conveyed by color alone — always paired with text label
- `role="alert"` on form errors; `aria-live="polite"` when marking tended updates list
- Contrast: body text `#3F382F` on `#E8DDCA` ≈ 8.6:1. Badge ink is slightly darker than the palette swatches so small status text stays at or above 4.5:1 on the soft fills. Placeholder ink (`#8B8174`) is for hints, not body copy.

---

## 11. shadcn theming notes

When initializing shadcn, map component defaults to Tend tokens:

```css
/* globals.css — after importing tokens.css */
@theme inline {
  --font-sans: var(--tend-font-body);
  --font-serif: var(--tend-font-display);
}
```

Override shadcn `destructive` to use `--tend-error` (muted brick). Do not use default bright red.

Recommended shadcn components: `button`, `input`, `textarea`, `label`, `select`, `card`, `badge`, `dialog`, `tabs`, `separator`, `alert`, `calendar`, `popover`, `carousel`.

---

## 12. Reference mood

Think: **a cozy nature comic on a linen page**, not **SaaS dashboard**.

- Warm, lived-in, unhurried
- Information density: low on home, medium on forms
- Delight from clarity, copy, and a quiet outdoor scene — not gamification

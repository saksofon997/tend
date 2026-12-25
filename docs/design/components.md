# Tend Component Catalog

Implementation specs for React components in `apps/web/components/`. Each entry includes file path, props, anatomy, states, and which user stories / routes use it.

**Convention:** Primitives in `ui/` (shadcn-themed). Domain components in `tend/`. Layout in `layout/`. Forms in `forms/`.

---

## Quick reference

| Component | File | Stories |
|-----------|------|---------|
| [AppShell](#appshell) | `layout/app-shell.tsx` | All |
| [TendSceneBackground](#tendscenebackground) | `layout/tend-scene-background.tsx` | All |
| [SiteFooter](#sitefooter) | `layout/site-footer.tsx` | 1, All |
| [LanguageSelect](#languageselect) | `layout/language-select.tsx` | 1 |
| [LandingPage](#landingpage) | `marketing/landing-page.tsx` | 1 |
| [LegalPage](#legalpage) | `marketing/legal-page.tsx` | 1 |
| [TendLogoLink](#tendlogolink) | `layout/tend-logo-link.tsx` | 1, All |
| [UserMenu](#usermenu) | `layout/user-menu.tsx` | All |
| [Reset tend](#reset-tend) | `tend/reset-tend-section.tsx` | Settings |
| [Timezone settings](#timezone-settings) | `tend/timezone-settings-section.tsx` | Settings |
| [TimezoneSync](#timezonesync) | `tend/timezone-sync.tsx` | All signed-in |
| [PageHeader](#pageheader) | `layout/page-header.tsx` | All pages |
| [Button](#button) | `ui/button.tsx` | All |
| [DropdownMenu](#dropdownmenu) | `ui/dropdown-menu.tsx` | All |
| [FormField](#formfield) | `forms/form-field.tsx` | 1, 3, 8, 10 |
| [DatePickerField](#datepickerfield) | `forms/date-picker-field.tsx` | 3, 8, 14 |
| [Input](#input) | `ui/input.tsx` | 1, 3, 8 |
| [Textarea](#textarea) | `ui/textarea.tsx` | Reflections |
| [PasswordInput](#passwordinput) | `forms/password-input.tsx` | 1 |
| [Select](#select) | `ui/select.tsx` | 3, 4, 8, 13 |
| [Calendar](#calendar) | `ui/calendar.tsx` | Reflections, DatePickerField |
| [Popover](#popover) | `ui/popover.tsx` | DatePickerField |
| [Carousel](#carousel) | `ui/carousel.tsx` | Reflections |
| [Select](#select) | `ui/select.tsx` | 3, 4, 8, 13 |
| [Card](#card) | `ui/card.tsx` | 1, 5, 6 |
| [Alert](#alert) | `ui/alert.tsx` | 1, 11 |
| [StatusBadge](#statusbadge) | `tend/status-badge.tsx` | 5, 6, 11 |
| [TypeBadge](#typebadge) | `tend/type-badge.tsx` | 5, 6, 12 |
| [SharedWithBadge](#sharedwithbadge) | `tend/shared-with-badge.tsx` | Tend with a Friend |
| [RelativeTime](#relativetime) | `tend/relative-time.tsx` | 5, 6, 11, 14 |
| [TendItemCard](#tenditemcard) | `tend/tend-item-card.tsx` | 5, 7, 11 |
| [AttentionSection](#attentionsection) | `tend/attention-section.tsx` | 5 |
| [MarkTendedButton](#marktendedbutton) | `tend/mark-tended-button.tsx` | 7, 11 |
| [HandsGivingIcon](#handsgivingicon) | `tend/hands-giving-icon.tsx` | 7, 11 |
| [TypeSelector](#typeselector) | `forms/type-selector.tsx` | 3, 8, 12 |
| [RhythmSelect](#rhythmselect) | `forms/rhythm-select.tsx` | 3, 4, 8 |
| [LifeAreaChip](#lifeareachip) | `tend/life-area-chip.tsx` | 4, 13 |
| [LifeAreaFilter](#lifeareafilter) | `tend/life-area-filter.tsx` | 13 |
| [PresetCard](#presetcard) | `tend/preset-card.tsx` | 4 |
| [PresetSuggestions](#presetsuggestions) | `tend/preset-suggestions.tsx` | 3, 4 |
| [TabList](#tablist) | `ui/tabs.tsx` | 4 |
| [SwipeToTend](#swipetotend) | `tend/swipe-to-tend.tsx` | 7 |
| [Home highlight](#home-highlight) | `tend/home-view.tsx` | 11 |
| [Shared pieces](#shared-pieces) | `ui/`, `tend/`, `layout/` | All |
| [EmptyState](#emptystate) | `tend/empty-state.tsx` | 5, 14 |
| [CheckInView](#checkinview) | `tend/check-in-view.tsx` | Check In |
| [CheckInPeriodFilter](#checkinperiodfilter) | `tend/check-in-period-filter.tsx` | Check In |
| [ReflectionsView](#reflectionsview) | `tend/reflections-view.tsx` | Reflections |
| [ReflectionLeaf](#reflectionleaf) | `tend/reflection-leaf.tsx` | Reflections |
| [ReflectionsMonthGrid](#reflectionsmonthgrid) | `tend/reflections-month-grid.tsx` | Reflections |
| [ActivityListItem](#activitylistitem) | `tend/activity-list-item.tsx` | 14 |
| [ActivityFilters](#activityfilters) | `tend/activity-filters.tsx` | 14 |
| [AvailabilityEditor](#availabilityeditor) | `forms/availability-editor.tsx` | 10 |
| [ConfirmDialog](#confirmdialog) | `ui/dialog.tsx` | 9 |
| [AuthForm](#authform) | `forms/auth-form.tsx` | 1 |
| [ItemForm](#itemform) | `forms/item-form.tsx` | 3, 4, 8 |
| [ItemDetailView](#itemdetailview) | `tend/item-detail-view.tsx` | 6, 7, 8, 14 |
| [ItemTendCalendar](#itemtendcalendar) | `tend/item-tend-calendar.tsx` | 6 |
| [TendEventRow](#tendeventrow) | `tend/tend-event-row.tsx` | 6, 14 |
| [OnboardingStep](#onboardingstep) | `layout/onboarding-step.tsx` | 2 |
| [OnboardingLayout](#onboardinglayout) | `layout/onboarding-layout.tsx` | 2 |
| [PromoCarousel](#promocarousel) | `onboarding/promo-carousel.tsx` | 2 |

---

## Layout

### AppShell

**File:** `components/layout/app-shell.tsx`

**Purpose:** Persistent chrome — logo, primary nav, user menu.

```tsx
interface AppShellProps {
  children: React.ReactNode;
  user?: { displayName: string };
}
```

**Anatomy:**
```
┌──────────────────────────────────────────────┐
│ [Tend logo]  Home  Check In  Reflections  ▾  │  ← History is desktop-only
├──────────────────────────────────────────────┤
│  {children}                                   │
├──────────────────────────────────────────────┤
│  Privacy · Terms · App/API version · Release  │  ← SiteFooter
└──────────────────────────────────────────────┘
```

**Styles:**
- Header: `--tend-bg-elevated`, bottom border `--tend-border`, full-width bar
- Header and page body share `.tend-content-column` (`max-width: 640px`, centered, `padding-inline: 16px`)
- Logo: `TendLogoLink` image (`/promo/tend-logo.png`), `h-7` in the shell header
- `width="wide"` uses `.tend-wide-column` for two-column pages (item detail, Check In) on desktop
- Below `md`, the header links are replaced by `BottomNav`
- Nav links: centered in the column; `text-sm`, muted default, primary color when active. Compact viewports may wrap; desktop keeps the links on one line.
- User menu: `UserMenu` dropdown in the header trailing slot (sign out today; expandable)

**Notes:** Hide full nav during onboarding. Auth pages use `AuthLayout` with `SiteFooter`. Page chrome sits on `TendSceneBackground` (parchment painting). On compact web viewports, the header slides away while scrolling down and returns on scroll up; desktop stays pinned.

---

### TendSceneBackground

**File:** `components/layout/tend-scene-background.tsx`

Decorative parchment painting: aged paper, distant hills, and plants with dew in the lower corners. Landscape art (`/scene/tend-scene-landscape.webp`) on wide screens; portrait art (`/scene/tend-scene-portrait.webp`) when the viewport is taller than it is wide. The image is anchored to the bottom center so the plants stay in frame. `aria-hidden`. Used in `AppShell`, `AuthLayout`, `OnboardingLayout`, `LandingPage`, and `LegalPage`. Mobile uses the same portrait illustration in `SceneBackground`. Keep the art as a quiet backdrop — not a poster in front of the UI.

---

### SiteFooter

**File:** `components/layout/site-footer.tsx`

**Purpose:** Legal links, app/API version labels, and a quiet app release link on public and app surfaces.

**Links:** Privacy (`/privacy`), Terms (`/terms`), app/API version labels (from `version.json`), and app release link.

**Used in:** `AppShell`, `AuthLayout`, `LandingPage`, `LegalPage`.

**Props:** `variant?: "default" | "landing"`. `landing` shows only the privacy, terms and beta links, small and wrapping, with 44px targets. Only `LandingPage` uses it, below a closing invitation with a primary registration `Button`.

---

### TendLogoLink

**File:** `components/layout/tend-logo-link.tsx`

Linked Tend wordmark image. Used in `AppShell`, `AuthLayout`, and anywhere the brand mark links home.

### LanguageSelect

**File:** `components/layout/language-select.tsx`

Native select for public language switching. Used in the landing header near sign in. Authenticated app language switching lives inside `UserMenu` as radio items. On mobile, `LanguageSwitch` is in the splash and auth headers so language can be chosen before sign-in or onboarding.

---

### UserMenu

**File:** `components/layout/user-menu.tsx`

Account dropdown in the app header. Contains language radio items above **Sign out**.

---

### PageHeader

**File:** `components/layout/page-header.tsx`

```tsx
interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode; // e.g. "Add" button
}
```

**Styles:**
- Title: `text-2xl`, display font, `--tend-text`
- Subtitle: `text-sm`, `--tend-text-muted`, `mt-1`
- Action: right-aligned on desktop, below title on mobile
- Bottom margin: `--tend-space-6`

---

### OnboardingStep

**File:** `components/layout/onboarding-step.tsx`

```tsx
interface OnboardingStepProps {
  step: number;
  totalSteps: number;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode; // Back / Skip / Continue buttons
}
```

**Anatomy:** Centered column, `max-w-[480px]`. Step dots (`totalSteps` wide, current filled). No heavy progress bar.

**Stories:** 2, 4

---

### OnboardingLayout

**File:** `components/layout/onboarding-layout.tsx`

**Purpose:** Shared onboarding shell — page background, `max-w-[30rem]` column, and `TendLogoLink` header on every step.

```tsx
interface OnboardingLayoutProps {
  children: React.ReactNode;
}
```

**Anatomy:** Full-height background, logo row (`pt-6`), then step content. Pair with `OnboardingStep` (top-aligned by default).

---

### PromoCarousel

**File:** `components/onboarding/promo-carousel.tsx`

**Purpose:** Swipeable promo screenshot carousel on onboarding welcome step. Uses `/promo/tend-*.jpg` assets; `tend-remember.jpg` is always first.

```tsx
interface PromoCarouselProps {
  slides: readonly OnboardingPromoSlide[];
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
}
```

**Stories:** 2 (welcome step)

---

## Primitives (shadcn-themed)

### Button

**File:** `components/ui/button.tsx` (shadcn)

Extend shadcn variants:

| Variant | Background | Text | Border | Usage |
|---------|------------|------|--------|-------|
| `default` | `--tend-primary` | inverse | none | Primary actions. Radius 12px. Pressed `--tend-primary-hover` |
| `secondary` | `--tend-bg-muted` | `--tend-text` | `--tend-border` | Back, cancel, paper secondary |
| `dew` | Soft Dew | `--tend-text` | dew border | Lightweight controls (filters, today's page) |
| `ghost` | transparent | `--tend-text-muted` | none | Skip, low emphasis |
| `destructive` | `--tend-error-bg` | `--tend-error` | `--tend-error` 1px | Delete and reset confirm |

**Sizes:** `sm` (32px), `default` (40px), `lg` (44px), `icon` (44px square)

**States:** `disabled` → 50% opacity, no pointer. `loading` → spinner + "Saving…" label pattern.

---

### DropdownMenu

**File:** `components/ui/dropdown-menu.tsx`

Radix-based menu panel for compact actions (e.g. account menu in `AppShell`). Matches card elevation and border tokens.

---

### Input

**File:** `components/ui/input.tsx`

**Styles:**
- Height: `40px`
- Background: `--tend-bg-elevated`
- Border: `1px solid --tend-border-subtle`
- Radius: `--tend-radius-md`
- Padding: `12px`
- Font: body, `text-base`
- Placeholder: `--tend-text-subtle`
- Focus: border `--tend-border-focus`, ring `2px` offset

**Types used:** `text`, `email`, `password`, `date`

---

### PasswordInput

**File:** `components/forms/password-input.tsx`

Password field with a show/hide toggle. Same visual treatment as `Input`, with right padding for the toggle button.

Used in `AuthForm` for password and confirm-password fields (register) and sign-in password.

---

### Select

**File:** `components/ui/select.tsx` (shadcn Radix)

Same visual treatment as Input. Chevron icon muted. Dropdown panel: elevated card with `--tend-shadow-md`.

---

### Textarea

**File:** `components/ui/textarea.tsx` (shadcn)

Multiline field matching `Input` tokens. Reflections paper leaves override borders and background so the lines show through.

---

### Calendar

**File:** `components/ui/calendar.tsx` (shadcn + `react-day-picker`)

Single-month DayPicker with Tend tokens, 44px hit targets, Sunday-first weeks, and motion off. Previous and next month buttons sit on either side of the caption. Used compact inside `DatePickerField` and with paper-tile day buttons on Reflections.

---

### Popover

**File:** `components/ui/popover.tsx` (shadcn Radix)

Elevated panel (`--tend-shadow-md`) for the date calendar. No bounce or zoom animation.

---

### Carousel

**File:** `components/ui/carousel.tsx` (shadcn + Embla)

Horizontal or vertical snapping slides. Reflections uses the vertical axis for the mobile notebook. Drag starting on a `textarea` is ignored so writing is not captured as a page change.

---

### Card

**File:** `components/ui/card.tsx`

```tsx
// shadcn Card + CardHeader + CardContent + CardFooter
```

- Background: `--tend-bg-elevated` (`#F4EDE1`)
- Border: `1px --tend-border`
- Radius: `--tend-radius-xl` (16px paper card). The `tend-thought-card` class name remains as the shared card hook.
- Padding: `--tend-space-4` (content), `--tend-space-5` (header)

Used for: auth forms, preset picker container, Check In stats.

---

### Alert

**File:** `components/ui/alert.tsx`

| Variant | Background | Icon color | Usage |
|---------|------------|------------|-------|
| `info` | `--tend-info-bg` | `--tend-info` | Must guidance, pre-alpha notes |
| `error` | `--tend-error-bg` | `--tend-error` | Form validation |
| `reminder` | `--tend-status-stale-bg` | `--tend-status-stale` | In-app reminders |

No warning variant with yellow/red — use `reminder` or `info`.

---

### FormField

**File:** `components/forms/form-field.tsx`

```tsx
interface FormFieldProps {
  id: string;
  label: string;
  helper?: string;
  error?: string;
  required?: boolean;
  counter?: { length: number; max: number };
  children: React.ReactNode; // Input or Select
}
```

**Anatomy:**
```
Label (text-base, medium)     [optional *]
Helper (text-sm, muted)       — if helper
{children}
Footer row                    — if counter and/or error
  Error (text-sm, error)      — left, if error
  Counter (text-xs, muted)    — right, e.g. 85/200; destructive at max
```

**Spacing:** `16px` between fields. Label `4px` above control.

**Stories:** 1, 3, 8, 10

---

## Marketing

### LandingPage

**File:** `components/marketing/landing-page.tsx`

**Purpose:** Public landing at `/` for unauthenticated visitors. Value prop, one readable Home example (`LandingHomeExample`), differentiation copy. The compact header holds logo, language and the only Sign in; the hero has a single Create an account button.

**Layout:** Hero is copy-left + example-right from `lg`, centered on each other; stacked below, with the headline, registration and top of the example in a phone's opening screen. Every following section uses the same rhythm (`mt-16 border-t pt-10`). How-it-works and Check In open with a centered `h2` intro (`max-w-2xl`); how-it-works follows it with [`LandingRitualWalkthrough`](#landingritualwalkthrough). Shared care is a single `Card` spread: the uncropped photograph beside the heading and one two-person ritual story from `lg`; below `lg` it stacks heading, photo, story. The Check In section ends with one compact example (`LandingCheckInSample`).

**Routes:** `/` (when no session)

---

### LandingCheckInSample

**File:** `components/marketing/landing-check-in-sample.tsx`

**Purpose:** One example weekly pattern for the landing Check In section: a seven-day strip of shared walks and a one-sentence observation. The counts, the observation, and the strip's text equivalent all come from `SAMPLE_WALKS_BY_WEEKDAY`. It has no app chrome or controls and is not a copy of the signed-in Check In screen.

### LandingRitualWalkthrough

**File:** `components/marketing/landing-ritual-walkthrough.tsx`

**Purpose:** "How Tend works" as one ritual (Call parents, every 2 weeks) in three numbered steps: choose a rhythm, see its status, mark it tended. The example matches the first hero preview image and the onboarding preset. Illustrations are static, built from `StatusBadge`, button and chip styles, and the app's relative-time copy.

**Layout:** One card with light dividers; three columns from `md`, a vertical sequence below it.

**Used in:** `LandingPage`

---

### LandingHomeExample

**File:** `components/marketing/landing-home-example.tsx`

**Purpose:** One native-size sample of Home on parchment: the "Needs attention" group, a card with `LifeAreaTile` and `TendItemMeta`, and a plain sentence saying why it surfaced. It is real text in a labelled `figure`, with no links or buttons.

**Used in:** `LandingPage`

---

### LegalPage

**File:** `components/marketing/legal-page.tsx`

**Purpose:** Renders sample Privacy or Terms markdown with alpha disclaimer banner.

```tsx
interface LegalPageProps {
  slug: "privacy" | "terms";
}
```

**Routes:** `/privacy`, `/terms`

---

## Domain components

### StatusBadge

**File:** `components/tend/status-badge.tsx`

```tsx
import type { TendStatus } from "@tend/domain";

interface StatusBadgeProps {
  status: TendStatus;
  size?: "sm" | "md";
}
```

**Label map:**
```ts
const STATUS_LABELS: Record<TendStatus, string> = {
  fresh: "Fresh",
  getting_stale: "Getting stale",
  needs_attention: "Needs attention",
};
```

**Styles:**
| Status | Text | BG |
|--------|------|-----|
| `fresh` | `--tend-status-fresh` | `--tend-status-fresh-bg` |
| `getting_stale` | `--tend-status-stale` | `--tend-status-stale-bg` |
| `needs_attention` | `--tend-status-attention` | `--tend-status-attention-bg` |

- `sm`: `text-xs`, padding `4px 8px`, radius `--tend-radius-sm`
- `md`: `text-sm`, padding `6px 10px`

Always render text label — never color-only.

---

### TypeBadge

**File:** `components/tend/type-badge.tsx`

```tsx
interface TypeBadgeProps {
  type: TendItemType; // "must" | "want"
  size?: "sm" | "md";
}
```

| Type | Label | Accent |
|------|-------|--------|
| `want` | Want | `--tend-type-want` on `--tend-type-want-bg` |
| `must` | Must | `--tend-type-must` on `--tend-type-must-bg` |

Optional `CircleDot` icon (12px) before label for must.

---

### SharedWithBadge

**File:** `components/tend/shared-with-badge.tsx`

Compact secondary badge for shared Tends. Displays `With {{name}}` next to `TypeBadge` on item cards, detail metadata, and reminder-adjacent item metadata. Use only when an item response includes `sharedWith`.

**Styles:**
- Uses the shared-care tokens, `--tend-shared` on `--tend-shared-bg` with `--tend-shared-border`, so shared context is distinguishable from status and type without feeling urgent.
- Includes a small `Users` icon plus the `With {{name}}` label. Never show a color-only shared indicator.
- Text truncates inside narrow rows so long display names do not push actions out of view.

---

### RelativeTime

**File:** `components/tend/relative-time.tsx`

```tsx
interface RelativeTimeProps {
  date: Date | string | null;
  prefix?: string; // default: "Last tended"
}
```

**Output examples:**
- `Last tended today`
- `Last tended 2 days ago`
- `Last tended 11 days ago`
- `Never tended` (null date)

**Styles:** `text-sm`, `--tend-text-muted`. Never append "overdue".

```ts
// lib/design/relative-time.ts — implementation helper
export function formatRelativeTended(date: Date | null, now: Date): string;
```

---

### TendItemCard

**File:** `components/tend/tend-item-card.tsx` (mobile: `src/components/item-card.tsx`)

One tend on home. A `LifeAreaTile` tinted by status and the full name. Names wrap; they are never cut off. Web follows with type, last tended and rhythm on one quiet line. The app follows with last tended, then rhythm, then type and sharing as quieter plain text.

- **Touch:** the card sits in `SwipeToTend`; swipe left or right to mark it tended. Web shows no button. The app shows a quiet `MarkTendedButton` below the details, outside the target that opens them.
- **Saving (app):** one write per item at a time across button, swipe and accessibility action.
- **Mouse:** `MarkTendedButton` on the right.
- **Not swiping:** on web the button stays in the page for screen readers. In the app the details also expose a "Mark tended" accessibility action, and their spoken label includes the status. Item detail always has the button.
- **Must + needs attention:** whole card tinted `--tend-type-must-bg`, normal border. No side stripe.
- The whole card opens `/items/[id]`.
- The quiet line is `TendItemMeta` (`components/tend/tend-item-meta.tsx`), shared with `LandingHomeExample`.

**Stories:** 5, 7, 11

---

### AttentionSection

**File:** `components/tend/attention-section.tsx`

Collapsible group on home: display title, count pill, cards. Renders nothing when empty. "Looking good" starts open only when nothing else is asking for attention.

**Stories:** 5

---

### MarkTendedButton

**File:** `components/tend/mark-tended-button.tsx`

```tsx
interface MarkTendedButtonProps {
  itemId: string;
  itemName?: string;
  onTend: (id: string) => Promise<boolean | undefined>; // false: it did not save
  size?: "sm" | "default" | "lg";
  className?: string;
}
```

- Label: "Mark tended" (not "Complete" or "Done")
- Loading: "Updating…"
- Confirmation: "Tended" for less than 1 second when the parent surface does not immediately remove the item
- Icon: `HandsGivingIcon` 16px before label (palms up together; not a checkmark)
- Variant: `default` (primary green)
- Motion: subtle hover lift and check scale, using Tend duration tokens and respecting reduced motion
- On success: parent removes card from section when appropriate (optimistic update encouraged)

---

### HandsGivingIcon

**File:** `components/tend/hands-giving-icon.tsx`

Palms-up-together glyph used only on `MarkTendedButton`. Converted filled silhouette of two cupped hands, `currentColor`. Do not reuse a checkmark for tending.

---

### TypeSelector

**File:** `components/forms/type-selector.tsx` (mobile: `src/components/type-selector.tsx`)

Asks what happens **if this slips for a while**, because people can answer that more easily than "must or want?".

| Answer | Means |
|--------|-------|
| Want | Nothing breaks. A walk, a call, a hobby. |
| Must | Something goes wrong. Bills, medicine, pets. |

Two tiles side by side with the type icon. Choosing Must shows one line asking to keep musts sparse.

**Stories:** 3, 8, 12

---

### RhythmSelect

**File:** `components/forms/rhythm-select.tsx` (mobile: `src/components/rhythm-picker.tsx`)

`Chip` row for the common rhythms in `RHYTHM_OPTIONS`, plus **Custom**, which reveals a day count from 1 to 365.

---

### LifeAreaChip

**File:** `components/tend/life-area-chip.tsx`

```tsx
interface LifeAreaChipProps {
  area: LifeArea;
  selected?: boolean;
  onClick?: () => void;
}
```

Small pill: `text-xs`, `padding 6px 12px`, `radius-full`. Selected: `--tend-primary-muted` bg, `--tend-primary` text.

---

### LifeAreaPicker (mobile)

**File:** `apps/mobile/src/components/life-area-picker.tsx`

The optional life area on the mobile item form. One row with the current icon and label (or **None**) opens a single-choice dialog: **None** first, then every area, with the selection marked. Picking a row, Cancel, a tap outside, or Android Back closes it, and screen reader focus returns to the row.

---

### LifeAreaFilter

**File:** `components/tend/life-area-filter.tsx`

One-tap, sideways-scrolling row: **All**, then the life areas the user actually has. Hidden when there are fewer than two areas in use.

---

### PresetCard

**File:** `components/tend/preset-card.tsx`

```tsx
interface PresetCardProps {
  name: string;
  type: TendItemType;
  rhythmDays: number;
  onSelect: () => void;
}
```

**Anatomy:** Tappable card. Name `font-display text-lg`. Type badge and rhythm with a repeat icon.

**Stories:** 4

---

### PresetSuggestions

**File:** `components/tend/preset-suggestions.tsx`

```tsx
interface PresetSuggestionsProps {
  onSelect: (preset: TendPreset) => void;
  selectedPresetName?: string;
  className?: string;
}
```

**Anatomy:** Collapsible panel on `/items/new`, hidden by default. **Need ideas?** sits in the page header action column (right). Panel sits above `ItemForm` with a short helper line, life-area filter pills, then suggestion chips.

**Visual hierarchy:** Life areas use filled `rounded-full` chips; suggestions use outlined `rounded-md` chips so the two rows read as filter vs. actions.

**Behavior:** Hidden until toggled with a subtle expand/collapse animation via `.tend-collapsible-reveal` (`--tend-duration-slow`, 320ms). Selecting a preset pre-fills the form below and focuses the name field.

**Stories:** 3 (add item), 4 (presets)

---

### SwipeToTend

**File:** `components/tend/swipe-to-tend.tsx` (mobile: `src/components/swipe-to-tend.tsx`)

Drag a card left or right to mark it tended. The hands icon grows in behind it and the card fades. At 96px the background turns sage: letting go now tends it, and the card slides out and its space closes. Shorter drags settle back. Vertical movement always scrolls. On web, drags that start at the screen edge are left to the browser's back gesture. If saving fails the card returns.

`SwipeHint` explains the gesture until it has worked once on that device. `UndoToast` offers **Undo** for 6 seconds after a tend from home. It never takes focus. On web the countdown pauses while the toast is hovered or focused, then starts again. On Android it follows the "Time to take action" accessibility setting, pauses while Undo has keyboard focus, and stays up while a screen reader is on.

### Home highlight

The greeting subtitle names one thing to start with: the first surfaced reminder that needs attention, want or must. See "What comes first" in `design-language.md`.

### Shared pieces

| Component | File | Use |
|-----------|------|-----|
| `Chip` | `ui/chip.tsx` | Single-choice pills: rhythm, life area, filters |
| `StatRow` | `ui/stat-row.tsx` | Two or three plain counts side by side. No goals or progress |
| `LifeAreaTile` | `tend/life-area-tile.tsx` | Life area icon, tinted by status |
| `BottomNav` | `layout/bottom-nav.tsx` | Phone navigation with Add in the middle, same order as the app |
| `LanguageSettingsSection`, `AccountSettingsSection` | `tend/` | Language and sign out on Settings, where phones have no user menu |

---

### EmptyState

**File:** `components/tend/empty-state.tsx`

```tsx
interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}
```

**Presets:**

| Key | Title | Description |
|-----|-------|-------------|
| `no-items` | "Nothing to tend yet" | "Add something you want to maintain — plants, sheets, a friendship." |
| `all-fresh` | "Nothing needs attention right now" | "Your rhythms are in good shape. Tend will let you know when something drifts." |
| `no-activity` | "No tending logged yet" | "When you mark items as tended, they'll show up here." |
| `no-availability` | "No availability set yet" | — |

**Styles:** Centered, `text-muted`, no illustration required for pre-alpha (optional `Leaf` icon 32px muted).

---

### CheckInView

**File:** `components/tend/check-in-view.tsx`

**Purpose:** Authenticated Check In page showing calm tending patterns derived from active items and every tended event in the selected period. It uses the shared `summarizeCheckInTallies` domain helper, not a separate analytics model.

**Anatomy:**
```
PageHeader
History (mobile web only; desktop uses nav)
Period filter (week / month / 90 days / all)
Gentle qualitative note
Summary stat cards (tending logged, days with care, shared)
Patterns worth knowing
Weekday rhythm
Right now attention mix
```

**Copy constraints:** No streaks, rankings, alarm language, or productivity-style performance framing. Use tending moments, shared care, weekdays, and current attention mix. Period filtering changes history stats only; "Right now" stays current.

A **History** button sits near the top so mobile web can reach `/history` after History left the primary nav.

### CheckInPeriodFilter

**File:** `components/tend/check-in-period-filter.tsx`

Quiet chip row for `week`, `month`, `ninety`, and `all`. Used on Check In. Minimum hit target 44px.

---

### ReflectionsView

**File:** `components/tend/reflections-view.tsx`

**Purpose:** One journal leaf per calendar day. Desktop writes the selected page first, then browses a month of paper tiles. Mobile web uses a snapping notebook of full leaves.

**Anatomy:**
```
PageHeader
Date picker (Calendar popover) + today's page
Desktop: selected leaf editor, then a react-day-picker month of paper tiles
Mobile: Embla vertical carousel of full leaves
```

Lined paper (`tend-paper-leaf`) with a faint grain. Rules sit on the writing baseline and scroll with the text. Copy stays invitational — never overdue, streaks, or missed-day language. Max 1000 characters.

Each page saves on its own after a pause in writing. Saving and saved feedback belong to the selected page; a page that failed to save keeps its error, named by day, until it saves.

### ReflectionLeaf

**File:** `components/tend/reflection-leaf.tsx`

Lined paper page with a display-font textarea, date heading, and a quiet character count.

### ReflectionsMonthGrid

**File:** `components/tend/reflections-month-grid.tsx`

Sunday-first month of paper tiles on `Calendar`. Written days show a short preview; blank days stay empty leaves. Hidden below the `md` breakpoint.

---

### ActivityFilters

**File:** `components/tend/activity-filters.tsx`

```tsx
interface ActivityFiltersProps {
  value: { q: string; type: "" | "must" | "want"; from: string; to: string };
  onChange: (filters: ActivityFiltersProps["value"]) => void;
}
```

Quiet look-up bar on `/history`: tend name, must/want type, and an inclusive date range via `DatePickerField` (calendar trigger, formatted date, optional clear). Clearing restores the unfiltered list. Empty results use a distinct “nothing matches” state, not the never-tended empty copy.

**Stories:** 14

---

### ActivityListItem

**File:** `components/tend/activity-list-item.tsx`

```tsx
interface ActivityListItemProps {
  timeZone: string; // account time zone, used to show the day
  entry: ActivityEntryResponse;
  onUpdate: (eventId: string, tendedOn: string) => Promise<void>;
  onDelete: (eventId: string) => Promise<void>;
}
```

Simple row: name left, formatted date right, optional edit on hover.

**Stories:** 14

---

## Forms (composite)

### AuthForm

**File:** `components/forms/auth-form.tsx`

```tsx
interface AuthFormProps {
  mode: "login" | "register";
  onSubmit: (data: AuthFormData) => Promise<void>;
}

interface AuthFormData {
  displayName?: string; // register only
  email: string;
  password: string;
}
```

Wraps `FormField` + `Input` / `PasswordInput` + `Button`. Register includes display name and confirm password fields with live password validation. Sign-in includes a **Forgot password?** link to `/forgot-password`.

Related routes: `/forgot-password` (`ForgotPasswordForm`), `/reset-password` (`ResetPasswordForm`).

Pre-alpha footer note via `Alert` variant `info`.

**Stories:** 1

---

### DatePickerField

**File:** `components/forms/date-picker-field.tsx`

```tsx
interface DatePickerFieldProps {
  id: string;
  value: string; // YYYY-MM-DD or ""
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  placeholder?: string;
  allowEmpty?: boolean;
  invalid?: boolean;
}
```

Calendar-styled date control. Shows a formatted date (or placeholder) with a calendar icon; a `Calendar` popover opens on click. Optional dates can be cleared. Used by `ActivityFilters`, `ItemForm`, `ActivityListItem`, `TendEventRow`, and Reflections.

**Stories:** 3, 8, 14

---

### ItemForm

**File:** `components/forms/item-form.tsx`

```tsx
interface ItemFormProps {
  timeZone: string; // account time zone, used for today's date
  initial?: Partial<ItemFormValues>;
  onSubmit: (values: ItemFormValues) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
}

interface ItemFormValues {
  name: string;
  type: TendItemType;
  rhythmDays: number;
  lifeArea: LifeArea | null;
  lastTendedDate: string; // YYYY-MM-DD input value
  chosenTendedDate?: string; // only set when a day was picked
  sharedWithEmail: string;
}
```

Composes: name `Input`, `TypeSelector`, `RhythmSelect`, life area `Select`, optional friend email `Input type="email"`, last tended date `DatePickerField`.

Extract from current `onboarding-flow.tsx` `itemForm()` — that function is the behavioral reference.

**Stories:** 2, 3, 4, 8

---

### ItemDetailView

**File:** `components/tend/item-detail-view.tsx`

```tsx
interface ItemDetailViewProps {
  user: { displayName: string };
  initialItem: ItemResponse;
  initialEvents: TendEventResponse[];
  initialRegularity: ItemRegularityResponse;
  timeZone: string;
}
```

**Purpose:** Item detail screen with view/edit modes, mark tended action, a `StatRow` with this month, usual gap and total, a calendar where any past day can be added or removed, and the five latest dates with more on request. Two columns on desktop.

**Stories:** 6, 7, 8, 14

---

### ItemTendCalendar

**File:** `components/tend/item-tend-calendar.tsx`

Month grid for one tend. Marks days that were tended. The week starts on Sunday in English and Monday in Serbian. No streaks or progress rings.

**Stories:** 6

---

### TendEventRow

**File:** `components/tend/tend-event-row.tsx`

```tsx
interface TendEventRowProps {
  timeZone: string; // account time zone, used to show the day
  event: TendEventResponse;
  onUpdate: (eventId: string, tendedOn: string) => Promise<void>;
  onDelete: (eventId: string) => Promise<void>;
}
```

**Purpose:** Single tend event row with inline date edit and remove actions.

**Stories:** 6, 14

---

### AvailabilityEditor

**File:** `components/forms/availability-editor.tsx`

```tsx
interface AvailabilityEditorProps {
  windows: AvailabilityWindow[];
  onChange: (windows: AvailabilityWindow[]) => void;
  onSave: () => Promise<void>;
}

interface AvailabilityWindow {
  dayOfWeek: 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday
  startTime: string; // "HH:MM"
  endTime: string;
}
```

**Anatomy:** 7 rows (Sun–Sat). Each row: day label + start/end time inputs (`type="time"`) + add/remove window.

Empty day: muted text "No windows set".

**Stories:** 10

---

### ConfirmDialog

**File:** `components/ui/dialog.tsx` (shadcn)

Used for archive and permanent delete.

```tsx
interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  variant?: "default" | "destructive";
  confirming?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}
```

**Copy:**
- Archive: "Archive {name}? It won't appear on your home screen but history stays saved."
- Delete: "Permanently delete {name}? This removes all tending history."

**Stories:** 9

---

## lib helpers

**File:** `lib/design/status-labels.ts`

```ts
import type { TendStatus, TendItemType, LifeArea } from "@tend/domain";

export const STATUS_LABELS: Record<TendStatus, string>;
export const TYPE_LABELS: Record<TendItemType, string>;
export const LIFE_AREA_LABELS: Record<LifeArea, string>;
// Re-export or align with @/lib/onboarding/constants
```

**File:** `lib/design/relative-time.ts`

```ts
export function formatRelativeTended(lastTendedAt: Date | null, now?: Date): string;
export function formatRhythm(days: number): string; // "Every 7 days"
```

---

## Migration from current code

| Current | Replace with |
|---------|--------------|
| `onboarding-flow.tsx` bare `<main>` | `OnboardingStep` + `ItemForm` + styled primitives |
| `login/page.tsx` inline form | `AuthForm` inside `Card` |
| `register/page.tsx` inline form | `AuthForm` |
| `page.tsx` placeholder home | `AttentionSection` + `TendItemCard` |
| `sign-out-button.tsx` | Keep; restyle with `Button` variant `ghost` |

---

## Example: Home page composition

```tsx
// app/page.tsx (target structure — illustrative)
<AppShell user={user}>
  <PageHeader
    title="Tend"
    subtitle={`Welcome back, ${user.displayName}`}
    action={<Button href="/items/new">Add item</Button>}
  />

  <LifeAreaFilter areas={areas} selected={filter} onChange={setFilter} />

  <AttentionSection title="Needs attention" count={groups.needsAttention.length}>
    {groups.needsAttention.map((item) => (
      <TendItemCard key={item.id} {...item} onTend={handleTend} />
    ))}
  </AttentionSection>

  <AttentionSection title="Getting stale" count={groups.gettingStale.length}>
    {groups.gettingStale.map((item) => (
      <TendItemCard key={item.id} {...item} onTend={handleTend} />
    ))}
  </AttentionSection>

  <AttentionSection title="Looking good" count={groups.lookingGood.length} defaultOpen={false}>
    {groups.lookingGood.map((item) => (
      <TendItemCard key={item.id} {...item} onTend={handleTend} />
    ))}
  </AttentionSection>

</AppShell>
```

Data from `groupForAttention()` in `@tend/domain` — already implemented.

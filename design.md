# Design — System & Screens

## 1. Design language

**Neobrutalism, restrained.** The CSS tokens you provided commit to this already: zero border-radius, no shadows, 1px solid black borders, flat color blocks, sans-serif body with a mono accent for numbers. Lean into it instead of softening it.

- **Edges** — every border is `1px solid var(--border)` (black in light, mid-gray in dark). No `rounded-*` anywhere.
- **Surfaces** — flat. `--shadow-*` is set to zero opacity intentionally; don't override.
- **Spacing** — `--spacing` is `0.25rem`; use Tailwind defaults (`p-2`, `p-4`, `p-6`). Be generous: brutalist UIs read better with breathing room.
- **Density** — tables can be compact (rows ~40px); forms should be roomy (inputs ~48px tall).

---

## 2. Color usage (semantic, not decorative)

The tokens are already defined. This is how to **use** them.

| Token | Used for |
|---|---|
| `--primary` (indigo `#4C57E6`) | Primary actions, links, active nav, focus rings via `--ring` |
| `--secondary` (green `#17B814`) | Success states: target met, Closed Won badge, "submitted" status |
| `--accent` (amber `#F59E0B`) | Attention: blocker flags, "due today", Negotiation stage |
| `--destructive` (red) | Errors, Closed Lost, missed-day indicators, deactivate confirm |
| `--muted` | Table header backgrounds, disabled inputs, secondary metadata |
| `--card` | Surface for stat boxes, panels — same as background in dark mode |

**Deal-stage colors** (apply to badges and pipeline summary rows)
- Lead → muted
- Qualified → primary (indigo)
- Proposal Sent → primary lighter (use indigo 100 background with indigo text)
- Negotiation → accent (amber)
- Closed Won → secondary (green)
- Closed Lost → destructive (red)

**Target progress** — bar color = secondary if ≥100%, primary if 50–99%, accent if 1–49%, muted if 0%.

---

## 3. Typography

| Use | Font | Weight | Size |
|---|---|---|---|
| Body | DM Sans | 400 | 14–16px |
| Section headers | DM Sans | 600 | 18–24px |
| Page title | DM Sans | 700 | 28–32px |
| Numbers in tables, stat boxes, KES amounts | **Space Mono** | 400–700 | inherits |
| Labels | DM Sans | 500 | 13px, uppercase optional |

Using mono for numbers gives the dashboard that "Excel-like trustworthiness" while keeping the rest readable. This is the single most important typographic decision.

---

## 4. Component primitives (`components/ui/`)

Don't pull in shadcn wholesale — copy only what you use and rewrite to match these tokens.

### Button
- Variants: `primary` (filled indigo, white text, 1px black border), `secondary` (filled green), `outline` (transparent fill, 1px black border, black text), `ghost` (no border, hover background `--muted`), `destructive`
- Sizes: `sm` (32px), `md` (40px), `lg` (48px)
- Active state: shift content 1px down-right, no shadow change (true brutalist tap feedback)

### Input / Select / Textarea / DatePicker
- Height 40px (md), 48px (lg)
- 1px solid black border
- Focus: `outline: 2px solid var(--ring)` with 2px offset
- Disabled: `--muted` background, no border color change
- DatePicker: native `<input type="date">` is fine — don't ship a JS picker for v1

### Table
- Header: `--muted` background, `--muted-foreground` text, uppercase 12px, 500 weight, sticky on scroll
- Cells: 1px border on right and bottom only (creates a grid without doubled borders)
- Row hover: `--muted` background
- Numbers right-aligned, in Space Mono; text left-aligned
- Empty state: full-row cell with centered muted text + a CTA button

### Card / Panel
- 1px solid black border, no radius, no shadow
- `--card` background, `--card-foreground` text
- Use for stat boxes, form sections, sidebar widgets

### Badge
- Inline, 1px border, 0 radius, 11px text, uppercase, 2px vertical + 6px horizontal padding
- Color combinations per the deal-stage table above
- Status badges (rep-submitted, missing, blocked) use the same component

### Stat box
- Large number (Space Mono, 32–40px), label below (DM Sans, 12px uppercase), optional small target progress bar at bottom
- Card primitive as its container

### Sidebar nav
- Left rail, 240px desktop / off-canvas on mobile
- Item: 40px tall, `--sidebar` background, 1px-top border between groups
- Active item: `--sidebar-primary` background, white text, no other treatment

### Toast (for action feedback)
- Top-right, 1px border, no radius, `--card` background, 3-second auto-dismiss
- Color stripe on left edge (4px) using primary/secondary/destructive

---

## 5. Screen layouts

All screens use the same shell: sidebar left, content right. Mobile collapses to a top bar with a sheet menu.

### 5.1 `/login`
Single centered card on a `--background` page. Logo wordmark, email + password, primary button. Below the button: small "forgot password?" link.

On error, render a single line of `--destructive` text above the button: "Invalid email or password." Same message for every failure mode (wrong email, wrong password, deactivated user, rate-limited) — never leak which one.

### 5.1a `/forgot-password`
Same centered card. Single email input + primary button. After submit, replace the form with a muted-background panel: "If an account exists for that email, we've sent reset instructions." No matter what.

### 5.1b `/reset-password/[token]`
Centered card with two password inputs (new password, confirm). Primary button "Reset password". Show password rules inline (min 8 chars). On expired/invalid token, render an error panel with a link back to `/forgot-password`.

### 5.1c `/change-password`
Reached when `user.mustChangePassword === true`. Three inputs: current (the temp password from the welcome email), new, confirm. Top of the card: a muted info panel — "Please set a new password before continuing." No nav, no logout link visible until they complete this.

### 5.2 `/rep` (rep home)
Three sections, vertically stacked:

1. **Today's log status** — either "✓ Logged at 17:42" (secondary badge) or "Missing — log now" (accent badge + primary button to `/rep/daily-log/today`)
2. **This week so far** — 4 stat boxes in a grid: Calls, Meetings, Deals Closed, Revenue Closed. Each with a small target progress bar showing month-to-date vs. monthly target.
3. **Top 5 open deals** — compact table, columns: Account, Value, Stage, Next Step, Expected Close. Click row → `/rep/pipeline?deal=id`.

### 5.3 `/rep/daily-log`
Header: "Daily Log" + "+ New entry" button.
Table of last 30 calendar days, one row per day:
- Date (with weekday)
- Status badge (Submitted / Missing / Weekend)
- Calls, Meetings, Leads, Proposals, Closed, Revenue (mono)
- Action: "Edit" link
Weekends rendered with muted background.

### 5.4 `/rep/daily-log/[date]`
Two-column layout on desktop, stacked on mobile.
- Left: numerical inputs (Calls, Meetings, Leads, Proposals, Deals Closed, Revenue Closed) — each in its own row with label left, input right
- Right: textareas (Blockers, Top 3 Priorities for Tomorrow)
- Below: large primary "Save" button + "Save and add tomorrow's" secondary button
- A subtle line at the top showing the auto-derived Week Ending date

### 5.5 `/rep/pipeline`
Header: "Pipeline" + filter chips (Open / Closed / All) + "+ New deal" button.
Table: Account, Contact, Value (mono), Stage (badge), Probability % (mono), Weighted Value (mono), Expected Close, Next Step, Notes (truncated).
Row click opens an edit drawer (slide from right, 480px wide, 1px left border).

### 5.6 `/rep/weekly-summary`
Page title: "Week of [Mon date]–[Sun date]".

**Top — auto-computed (read-only, in a card with muted background)**
- 4×2 grid of small stat boxes: Calls / Meetings / Leads / Proposals / Deals Closed / Revenue Closed / Conversion / Avg Deal Size
- Below: "Top 5 open deals to close in next 30 days" mini-table

**Bottom — narrative (writable card)**
- Textareas in order: Wins this week, Losses this week, Forecast next week (single number input + textarea for context), Support needed
- Primary "Submit summary" button. After submit, the page renders in read-only mode with a "Submitted on [date]" stamp at the top.

### 5.7 `/admin` (team dashboard)
Mirrors the Excel Dashboard tab.

- Filter row: Week ending date picker (defaults to current week)
- Performance table: one row per rep — Calls, Meetings, Leads, Proposals, Deals Closed, Revenue (mono). Last row "TEAM TOTAL" with `--muted` background and 700 weight.
- Below: Pipeline Summary table grouped by stage — Stage badge, # of Deals, Total Value, Weighted Value. Last row "TOTAL".
- Right sidebar widget: "Blockers raised this week" list — each item shows rep name + blocker text + date, with a link to that day's log.

### 5.8 `/admin/users`
Table of reps: Name, Email, Revenue Target, Calls Target, Meetings Target, Status badge, Actions (Edit, Deactivate). "+ Add rep" button top-right.

### 5.9 `/admin/users/[id]` and `/admin/users/new`
Form: Name, Email (disabled on edit), Monthly Revenue Target, Monthly Calls Target, Monthly Meetings Target, Active toggle. Save / Cancel.

### 5.10 `/admin/settings`
Read-only list of the six deal stages with their default probabilities. Note at the bottom: "Stages are defined in code for now."

### 5.11 `/admin/reps/[id]/*`
Reuses rep screens with a top banner: "Viewing as admin — [Rep Name]". Banner uses `--accent` background. All forms are disabled.

---

## 6. Email templates (Resend)

All emails: 600px max width, white background, black text, single-column. No fancy CSS — use inline styles via `react-email`. Mono for any numbers.

- **Welcome** — greeting, login URL, temp password in a bordered code block, prompt to change password on first login
- **Password reset** — single primary button with the reset link, expiry note
- **Daily reminder** — short, direct: "You haven't logged today. [Log now]"
- **Weekly digest** — table of reps with their week's activity totals, then a bulleted list of blockers raised, then a link to `/admin`
- **Blocker alert** — rep name, date, blocker text quoted in a left-bordered block, link to that day's log

---

## 7. Dark mode

Already specified in your CSS. Wire it via:
- `<html className={isDark ? 'dark' : ''}>` set from a cookie
- Toggle in the sidebar footer
- Default: respect `prefers-color-scheme`

Borders soften to mid-gray in dark, primary/secondary/accent shift to their lighter variants. Nothing else changes.

---

## 8. Mobile

Below `md` (768px):
- Sidebar becomes a top bar with a hamburger that opens a sheet
- Tables convert to stacked cards (each row → one card with label/value pairs)
- Two-column form layouts collapse to one column
- Stat-box grids go from 4-up to 2-up

This is the only real responsive work; everything else inherits cleanly.

---

## 9. Accessibility checks

- All interactive elements reachable by Tab in source order
- Focus ring is `--ring` (light indigo) — visible against every background
- Form inputs have associated `<label>` elements; errors announced via `aria-describedby`
- Color is never the only signal — every status with color also has a text label or icon
- Minimum touch target 44×44px on mobile (button `lg` size meets this)
- Run axe DevTools before each phase's acceptance check

---

## 10. Don't do

- No gradients, no glassmorphism, no shadows even on hover
- No rounded corners — anywhere, including avatars (use square initials in a 1px-border box)
- No icon-only buttons without a tooltip — always have a text fallback
- No "fancy" animation — 150ms color/opacity transitions are the ceiling
- No date pickers shipped as JS components in v1 — native `<input type="date">` is fine and matches the aesthetic

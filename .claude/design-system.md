# WeavoGo Design System Reference

> Complete design token reference for the WeavoGo Vercel/Linear-inspired zinc palette.
> All tokens defined in `src/styles.css` using Tailwind v4 CSS-first `@theme` blocks.

---

## Color Tokens (HSL Format)

### Light Theme (`:root`)

| Token | HSL Value | Usage |
|-------|-----------|-------|
| `--background` | `0 0% 100%` | Page background (white) |
| `--foreground` | `240 10% 3.9%` | Primary text (near black) |
| `--card` | `0 0% 100%` | Card backgrounds |
| `--card-foreground` | `240 10% 3.9%` | Card text |
| `--popover` | `0 0% 100%` | Popover/dropdown bg |
| `--popover-foreground` | `240 10% 3.9%` | Popover text |
| `--primary` | `240 5.9% 10%` | Primary actions (dark zinc) |
| `--primary-foreground` | `0 0% 98%` | Text on primary |
| `--secondary` | `240 4.8% 95.9%` | Secondary surfaces |
| `--secondary-foreground` | `240 5.9% 10%` | Text on secondary |
| `--muted` | `240 4.8% 95.9%` | Muted/disabled areas |
| `--muted-foreground` | `240 3.8% 46.1%` | Muted text (gray) |
| `--accent` | `240 4.8% 95.9%` | Accent/hover surfaces |
| `--accent-foreground` | `240 5.9% 10%` | Text on accent |
| `--destructive` | `0 84.2% 60.2%` | Error/delete (red) |
| `--destructive-foreground` | `0 0% 98%` | Text on destructive |
| `--border` | `240 5.9% 90%` | Border color (light gray) |
| `--input` | `240 5.9% 90%` | Input borders |
| `--ring` | `240 5.9% 10%` | Focus ring |

### Dark Theme (`.dark`)

| Token | HSL Value | Usage |
|-------|-----------|-------|
| `--background` | `240 10% 3.9%` | Page background (near black) |
| `--foreground` | `0 0% 98%` | Primary text (white) |
| `--card` | `240 10% 3.9%` | Card backgrounds |
| `--card-foreground` | `0 0% 98%` | Card text |
| `--popover` | `240 10% 3.9%` | Popover/dropdown background |
| `--popover-foreground` | `0 0% 98%` | Popover text |
| `--primary` | `0 0% 98%` | Primary actions (inverted to white) |
| `--primary-foreground` | `240 5.9% 10%` | Text on primary (dark) |
| `--secondary` | `240 3.7% 15.9%` | Secondary surfaces |
| `--secondary-foreground` | `0 0% 98%` | Text on secondary |
| `--muted` | `240 3.7% 15.9%` | Muted areas |
| `--muted-foreground` | `240 5% 64.9%` | Muted text (lighter gray) |
| `--accent` | `240 3.7% 15.9%` | Accent/hover surfaces |
| `--accent-foreground` | `0 0% 98%` | Text on accent |
| `--destructive` | `0 62.8% 30.6%` | Error/delete (darker red) |
| `--destructive-foreground` | `0 0% 98%` | Text on destructive |
| `--border` | `240 3.7% 15.9%` | Borders (dark gray) |
| `--input` | `240 3.7% 15.9%` | Input borders |
| `--ring` | `240 4.9% 83.9%` | Focus ring (light zinc) |

`--background`, `--card` and `--popover` share one value in dark mode, so separate surfaces with `border-border`, not with background color.

### Dark variant

`styles.css` binds Tailwind's `dark:` to the `.dark` class with `@custom-variant dark (&:where(.dark, .dark *));`. Do not remove it: without it, `dark:` follows the OS setting and leaks dark colors into the light theme. PrimeNG uses the same class through `darkModeSelector: '.dark'` in `app.config.ts`.

### Chart Colors

| Token | Light HSL | Dark HSL |
|-------|-----------|----------|
| `--chart-1` | `12 76% 61%` | `220 70% 50%` |
| `--chart-2` | `173 58% 39%` | `160 60% 45%` |
| `--chart-3` | `197 37% 24%` | `30 80% 55%` |
| `--chart-4` | `43 74% 66%` | `280 65% 60%` |
| `--chart-5` | `27 87% 67%` | `340 75% 55%` |

---

## Tailwind v4 Class Mapping

```css
/* In styles.css @theme block — maps CSS vars to Tailwind classes */
--color-background     → bg-background
--color-foreground     → text-foreground
--color-primary        → bg-primary, text-primary
--color-secondary      → bg-secondary
--color-muted          → bg-muted
--color-muted-foreground → text-muted-foreground
--color-accent         → bg-accent
--color-destructive    → bg-destructive, text-destructive
--color-border         → border-border
--color-border-subtle  → border-border-subtle (50% opacity)
--color-input          → border-input
--color-ring           → ring-ring
--color-card           → bg-card
```

**Important**: Tailwind v4 uses CSS-first configuration. There is **no `tailwind.config.js`**. All theme tokens are defined in the `@theme` block within `src/styles.css`.

---

## Shadow Tokens

| Token | Value |
|-------|-------|
| `--shadow-soft` | `0 4px 20px -2px rgba(0,0,0,0.05), 0 2px 10px -2px rgba(0,0,0,0.03)` |
| `--shadow-card` | `0 10px 30px -5px rgba(0,0,0,0.04), 0 4px 12px -2px rgba(0,0,0,0.03)` |

Usage: `shadow-soft`, `shadow-card`

---

## Radius Tokens

| Token | Value |
|-------|-------|
| `--radius` | `0.5rem` (base) |
| `--radius-sm` | `calc(var(--radius) - 4px)` |
| `--radius-md` | `calc(var(--radius) - 2px)` |
| `--radius-lg` | `var(--radius)` |
| `--radius-xl` | `calc(var(--radius) + 4px)` |

Usage: `rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-xl`

---

## Typography

| Level | Size | Weight | Letter Spacing |
|-------|------|--------|----------------|
| h1 | 2.25rem | 700 | -0.025em |
| h2 | 1.5rem | 600 | -0.015em |
| h3 | 1.25rem | 600 | — |
| h4 | 1rem | 600 | — |

Font stack: `"Ubuntu Sans", sans-serif`
`index.html` also loads Inter and IBM Plex Sans, but neither is in the active font stack.

---

## Module Gradient Classes

| Module | Gradient Class |
|--------|----------------|
| HCM | `bg-gradient-to-br from-blue-500 to-blue-700` |
| Merchandising | `bg-gradient-to-br from-purple-500 to-purple-700` |
| Sample Dev | `bg-gradient-to-br from-pink-500 to-pink-700` |
| Production | `bg-gradient-to-br from-orange-500 to-orange-700` |
| Inventory | `bg-gradient-to-br from-emerald-500 to-emerald-700` |
| Supply Chain | `bg-gradient-to-br from-cyan-500 to-cyan-700` |
| Quality | `bg-gradient-to-br from-red-500 to-red-700` |
| Finance | `bg-gradient-to-br from-green-500 to-green-700` |
| IE | `bg-gradient-to-br from-amber-500 to-amber-700` |
| Commercial | `bg-gradient-to-br from-indigo-500 to-indigo-700` |
| Compliance | `bg-gradient-to-br from-teal-500 to-teal-700` |
| Administration | `bg-gradient-to-br from-slate-500 to-slate-700` |
| MIS | `bg-gradient-to-br from-violet-500 to-violet-700` |
| Projects | `bg-gradient-to-br from-rose-500 to-rose-700` |
| Office Docs | `bg-gradient-to-br from-sky-500 to-sky-700` |

These gradients are stored on each `Module` object in `core/models/module.model.ts` and accessed via `ModuleRegistryService.getModuleGradient(moduleId)`.

---

## Status Tones (badges, pills, dots)

Semantic status colors come from `src/app/shared/components/data-table/data-grid.tokens.ts`, not from CSS variables. Reuse these maps instead of writing new color classes.

| Map | Use for |
|-----|---------|
| `BADGE_TONE` | Category badges: tinted surface with a ring |
| `PILL_TONE` | Status pills: same family, stronger ring |
| `DOT_TONE` | Small status dots: saturated |
| `avatarTint(seed)` | Stable avatar color per person |

Tones: `blue`, `orange`, `purple`, `green` (emerald), `red` (rose), `slate`, `amber`, `indigo`. Light mode uses the `100` surface with `800` text (`900` for amber) for contrast; each tone includes its `dark:` variant.

---

## Scrollbar Styling

```css
/* Ultra-thin 2px scrollbar */
::-webkit-scrollbar { width: 2px; height: 2px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: hsl(var(--border)); border-radius: 4px; }
::-webkit-scrollbar-thumb:hover { background: hsl(var(--muted-foreground) / 0.4); }

/* Firefox */
* { scrollbar-width: thin; scrollbar-color: hsl(var(--border)) transparent; }
```

---

## ThemeService

`src/app/core/services/theme.service.ts`. Users change only the **mode**, from the profile panel.

| Property | Values | Default | Effect today |
|----------|--------|---------|--------------|
| `mode` | `light`, `dark`, `system` | `light` | Sets `.light` or `.dark` on `<html>` |
| `radius` | `0`, `0.3`, `0.5`, `0.75`, `1.0` (rem) | `0.5` | Sets `--radius`; works, but no UI calls it |
| `color` | `blue`, `purple`, `green`, `orange`, `slate` | `blue` | None. Sets `--primary-hue`, which no CSS reads |
| `font` | `inter`, `system`, `roboto` | `inter` | None. Sets `--font-family`, which no CSS reads |

### Known issues (2026-12-14)

1. **System mode is inverted.** `effectiveMode` returns `'dark'` when the OS prefers light, and `'light'` when it prefers dark.
2. **System mode does not follow OS changes.** `effectiveMode` is a `computed` that reads `matchMedia` directly, so its cached value survives an OS switch.
3. **The theme is not persisted.** It resets to light on reload.
4. **Two PrimeNG themes load.** `updatePrimeNGTheme()` injects the legacy Lara stylesheet from a CDN on top of the Aura preset set in `app.config.ts`. Aura is the intended theme.

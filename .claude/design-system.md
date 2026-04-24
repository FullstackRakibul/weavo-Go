# WeavoGo Design System Reference

> Complete design token reference for the WeavoGo Vercel-style zinc palette.

---

## Color Tokens (HSL Format)

### Light Theme (`:root`)

| Token                      | HSL Value           | Usage                          |
|----------------------------|---------------------|--------------------------------|
| `--background`             | `0 0% 100%`         | Page background (white)        |
| `--foreground`             | `240 10% 3.9%`      | Primary text (near black)      |
| `--card`                   | `0 0% 100%`         | Card backgrounds               |
| `--card-foreground`        | `240 10% 3.9%`      | Card text                      |
| `--popover`               | `0 0% 100%`         | Popover/dropdown bg            |
| `--popover-foreground`    | `240 10% 3.9%`      | Popover text                   |
| `--primary`               | `240 5.9% 10%`      | Primary actions (dark zinc)    |
| `--primary-foreground`    | `0 0% 98%`          | Text on primary                |
| `--secondary`             | `240 4.8% 95.9%`    | Secondary surfaces             |
| `--secondary-foreground`  | `240 5.9% 10%`      | Text on secondary              |
| `--muted`                 | `240 4.8% 95.9%`    | Muted/disabled areas           |
| `--muted-foreground`      | `240 3.8% 46.1%`    | Muted text (gray)              |
| `--accent`                | `240 4.8% 95.9%`    | Accent/hover surfaces          |
| `--accent-foreground`     | `240 5.9% 10%`      | Text on accent                 |
| `--destructive`           | `0 84.2% 60.2%`     | Error/delete (red)             |
| `--destructive-foreground`| `0 0% 98%`          | Text on destructive            |
| `--border`                | `240 5.9% 90%`      | Border color (light gray)      |
| `--input`                 | `240 5.9% 90%`      | Input borders                  |
| `--ring`                  | `240 5.9% 10%`      | Focus ring                     |

### Dark Theme (`.dark`)

| Token                      | HSL Value           | Usage                          |
|----------------------------|---------------------|--------------------------------|
| `--background`             | `240 10% 3.9%`      | Page background (near black)   |
| `--foreground`             | `0 0% 98%`          | Primary text (white)           |
| `--primary`               | `0 0% 98%`          | Primary (inverted to white)    |
| `--primary-foreground`    | `240 5.9% 10%`      | Text on primary (dark)         |
| `--secondary`             | `240 3.7% 15.9%`    | Secondary surfaces (dark gray) |
| `--muted`                 | `240 3.7% 15.9%`    | Muted areas                    |
| `--muted-foreground`      | `240 5% 64.9%`      | Muted text (lighter gray)      |
| `--border`                | `240 3.7% 15.9%`    | Border (dark gray)             |
| `--destructive`           | `0 62.8% 30.6%`     | Error (darker red)             |

### Chart Colors

| Token       | Light HSL          | Dark HSL           |
|-------------|--------------------|--------------------|
| `--chart-1` | `12 76% 61%`      | `220 70% 50%`     |
| `--chart-2` | `173 58% 39%`     | `160 60% 45%`     |
| `--chart-3` | `197 37% 24%`     | `30 80% 55%`      |
| `--chart-4` | `43 74% 66%`      | `280 65% 60%`     |
| `--chart-5` | `27 87% 67%`      | `340 75% 55%`     |

---

## Tailwind v4 Class Mapping

```css
/* In styles.css @theme block */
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

---

## Shadow Tokens

| Token          | Value                                                                           |
|----------------|---------------------------------------------------------------------------------|
| `--shadow-soft`| `0 4px 20px -2px rgba(0,0,0,0.05), 0 2px 10px -2px rgba(0,0,0,0.03)`         |
| `--shadow-card`| `0 10px 30px -5px rgba(0,0,0,0.04), 0 4px 12px -2px rgba(0,0,0,0.03)`        |

Usage: `shadow-soft`, `shadow-card`

---

## Radius Tokens

| Token          | Value                       |
|----------------|-----------------------------|
| `--radius`     | `0.5rem` (base)             |
| `--radius-sm`  | `calc(var(--radius) - 4px)` |
| `--radius-md`  | `calc(var(--radius) - 2px)` |
| `--radius-lg`  | `var(--radius)`             |
| `--radius-xl`  | `calc(var(--radius) + 4px)` |

Usage: `rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-xl`

---

## Typography

| Level | Size      | Weight | Letter Spacing |
|-------|-----------|--------|----------------|
| h1    | 2.25rem   | 700    | -0.025em       |
| h2    | 1.5rem    | 600    | -0.015em       |
| h3    | 1.25rem   | 600    | —              |
| h4    | 1rem      | 600    | —              |

Font stack: `"Ubuntu Sans", sans-serif`

---

## Module Gradient Classes

| Module             | Gradient Class                                    |
|--------------------|---------------------------------------------------|
| HCM                | `bg-gradient-to-br from-blue-500 to-blue-700`    |
| Merchandising      | `bg-gradient-to-br from-purple-500 to-purple-700`|
| Sample Development | `bg-gradient-to-br from-pink-500 to-pink-700`    |
| Production         | `bg-gradient-to-br from-orange-500 to-orange-700`|
| Inventory          | `bg-gradient-to-br from-emerald-500 to-emerald-700`|
| Supply Chain       | `bg-gradient-to-br from-cyan-500 to-cyan-700`    |
| Quality            | `bg-gradient-to-br from-red-500 to-red-700`      |
| Finance            | `bg-gradient-to-br from-green-500 to-green-700`  |
| IE                 | `bg-gradient-to-br from-amber-500 to-amber-700`  |
| Commercial         | `bg-gradient-to-br from-indigo-500 to-indigo-700`|
| Compliance         | `bg-gradient-to-br from-teal-500 to-teal-700`    |
| Administration     | `bg-gradient-to-br from-slate-500 to-slate-700`  |
| MIS                | `bg-gradient-to-br from-violet-500 to-violet-700`|
| Projects           | `bg-gradient-to-br from-rose-500 to-rose-700`    |
| Office Docs        | `bg-gradient-to-br from-sky-500 to-sky-700`      |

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

## ThemeService Configuration Options

| Property | Type     | Values                                 |
|----------|----------|----------------------------------------|
| `mode`   | `ThemeMode`   | `'light'`, `'dark'`, `'system'`   |
| `color`  | `ThemeColor`  | `'blue'`, `'purple'`, `'green'`, `'orange'`, `'slate'` |
| `radius` | `string`      | `'0'`, `'0.3'`, `'0.5'`, `'0.75'`, `'1.0'` (rem) |
| `font`   | `string`      | `'inter'`, `'system'`, `'roboto'` |

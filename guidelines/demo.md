**Project Design Governance Standard**

## 1. Design Philosophy (North Star)

- **Design once, scale everywhere**: All components must be fluid, constraint-driven, and breakpoint-aware.
- **Desktop-first with mobile intelligence**: Core workflows optimized for desktop productivity, gracefully distilled for tablet and mobile.
- **Future-proof layouts**: Avoid fixed pixels; embrace adaptive grids, auto layout, and scalable tokens.
- **Legacy-respectful, innovation-forward**: Familiar enterprise UX patterns with modern responsiveness.

---

## 2. Supported Device Breakpoints (Mandatory)

### Desktop (Primary Work Environment)

| Resolution | Category                        |
| ---------- | ------------------------------- |
| 1920×1080  | Full HD (Primary Design Canvas) |
| 1536×864   | Scaled Laptop                   |
| 1366×768   | Standard Laptop                 |
| 1280×720   | Compact Desktop                 |

**Design Rule**

- Primary Figma frame: **1440px or 1920px width**
- Max content width: **1200–1440px**
- Use **12-column grid**
- Gutter: **24px**
- Margin: **32–64px**

---

### Tablet (Hybrid Productivity)

| Resolution |
| ---------- |
| 768×1024   |
| 800×1280   |
| 820×1180   |
| 1280×800   |

**Design Rule**

- Use **8-column grid**
- Touch-first spacing (minimum **44px tap targets**)
- Convert sidebars → collapsible drawers
- Tables → horizontal scroll or card stacks

---

### Mobile (Operational & Approval Use)

| Resolution |
| ---------- |
| 360×800    |
| 390×844    |
| 393×873    |
| 412×915    |

**Design Rule**

- Use **4-column grid**
- Single-column layouts only
- Sticky primary actions (bottom)
- Replace dense tables with **cards + filters**
- Font size minimum: **14px body / 16px inputs**

---

## 3. Figma Setup Standards (Non-Negotiable)

### Frames

- Create **separate pages** in Figma:
  - `01_Desktop`
  - `02_Tablet`
  - `03_Mobile`

- Each screen must exist in **at least one desktop + one mobile variant**

---

### Auto Layout (Mandatory Everywhere)

- Every component must use **Auto Layout**
- Direction rules:
  - Desktop: Horizontal-first
  - Mobile: Vertical-first

- Spacing tokens only (no manual spacing)

---

### Constraints & Resizing

| Element  | Rule                                           |
| -------- | ---------------------------------------------- |
| Headers  | Left + Right                                   |
| Tables   | Scale horizontally                             |
| Sidebars | Fixed width (Desktop), Overlay (Tablet/Mobile) |
| Modals   | Centered, max-width constrained                |
| Buttons  | Hug content                                    |

---

## 4. Component Responsiveness Rules

### Navigation

- **Desktop**: Persistent left sidebar
- **Tablet**: Collapsible sidebar
- **Mobile**: Bottom navigation or hamburger menu

---

### Tables & Data Grids

- Desktop: Full-featured tables
- Tablet: Scrollable columns
- Mobile:
  - Card-based rows
  - Inline actions only
  - Expand for details

---

### Forms

- Desktop: 2–3 column forms
- Tablet: 2 columns max
- Mobile: Single column only

---

## 5. Typography Scaling System

Use a **type scale**, not fixed sizes.

| Context       | Desktop | Mobile  |
| ------------- | ------- | ------- |
| Page Title    | 28–32px | 20–22px |
| Section Title | 20–24px | 16–18px |
| Body          | 14–16px | 14px    |
| Caption       | 12px    | 12px    |

Line height: **1.4–1.6**

---

## 6. Spacing & Density Rules

- Desktop: Comfortable density (data-heavy friendly)
- Tablet: Balanced
- Mobile: Compact but touch-safe

**Golden Rule**

> If it cannot be tapped with confidence on mobile, it is not production-ready.

---

## 7. Design Token Strategy

All designs must reference:

- Color tokens (Primary, Secondary, Semantic)
- Spacing tokens (4, 8, 12, 16, 24, 32)
- Radius tokens (4, 8, 12)
- Shadow tokens (Low, Medium)

No hardcoded values.

---

## 8. Responsiveness Validation Checklist (Before Handoff)

✔ Resizes cleanly between all listed resolutions
✔ No text truncation or overflow
✔ Touch targets ≥ 44px on mobile
✔ No horizontal scroll (except data tables)
✔ Sidebar and navigation adapt correctly
✔ Tested using Figma **Prototype Resize**

---

## 9. Competitive Benchmark Expectation

Design quality must be comparable to:

- SAP Fiori (Enterprise clarity)
- Workday (Responsive enterprise UX)
- https://vercel.com/ /Notion / Linear (Modern layout discipline)

---

## 10. Final Governance Rule

> **Any screen not responsive across Desktop, Tablet, and Mobile is considered incomplete and will not move to development.**

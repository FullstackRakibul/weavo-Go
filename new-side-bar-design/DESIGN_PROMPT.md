# WeavoGo Enterprise SaaS Platform - Layout Design Specification

## Overview
WeavoGo is an enterprise SaaS platform with a modular architecture featuring a fixed sidebar, Chrome-style IDE workspace tab bar, global search command palette, and professional design system.

---

## Design System Principles

### Typography
- **Font Family**: Inter (modern enterprise font used by GitHub, Vercel, Linear)
- **Scale**: Strict 4-step locked typography scale
- **Sizes**: 10px, 11px, 12px, 13px (primary text sizes)
- **Weights**: Regular (400), Medium (500), Semibold (600), Bold (700)

### Color Philosophy
- **Minimal Color Usage**: Only badges, notifications, and status indicators use color
- **All Icons & Text**: Must use muted theme colors for professional appearance
- **Notification Badges**: ALL count badges use red (`bg-destructive`) with NO exceptions
- **Theme Support**: Full dark/light mode with CSS variables only (zero hardcoded hex colors)

### Color Palette
- **Base**: Modern industrial zinc/slate palette
- **Accent**: Subtle primary color for interactive states
- **Destructive**: Red for all notification counts and critical actions
- **Muted**: Gray tones for icons, borders, and secondary text
- **Success**: Green for positive states
- **Chart Colors**: 5 distinct colors for data visualization and module identification

---

## Layout Structure

```
┌─────────────────────────────────────────────────────────────────┐
│  HEADER (44px height)                                           │
│  [Pin] [Logo] WeavoGo | [Search] ... [Tasks][Notify][Help][User]│
├──────────┬──────────────────────────────────────────────────────┤
│          │  TAB BAR (36px height)                               │
│          │  [Tab 1 ×] [Tab 2 ×] [Tab 3 ×] ...                   │
│ SIDEBAR  ├──────────────────────────────────────────────────────┤
│ (248px)  │  PAGE CONTENT                                        │
│          │  ┌────────────────────────────────────────────────┐  │
│          │  │ Page Header (optional)                         │  │
│          │  │ [Breadcrumb] Title                  [Actions]  │  │
│          │  ├────────────────────────────────────────────────┤  │
│          │  │                                                │  │
│          │  │ Main Content Area                              │  │
│          │  │                                                │  │
│          │  └────────────────────────────────────────────────┘  │
└──────────┴──────────────────────────────────────────────────────┘
```

---

## 1. HEADER (44px height)

### Layout
- **Height**: 44px (h-11 = 2.75rem)
- **Background**: Card background with bottom border
- **Padding**: Horizontal 8px-12px (responsive)
- **Z-index**: 10 (stays above content)

### Left Section
1. **Pin/Sidebar Toggle Button**
   - Size: 32px × 32px (w-8 h-8)
   - Icons: 
     - `PanelLeft` when sidebar is hidden (shows "open")
     - `PanelLeftClose` when sidebar is visible (shows "close")
   - Icon size: 18px
   - Colors: Muted foreground → foreground on hover
   - Hover: Subtle accent background
   - Accessibility: aria-label, aria-expanded

2. **Vertical Divider**
   - Width: 1px
   - Height: 20px
   - Color: Border with 60% opacity
   - Hidden on mobile (<640px)

3. **Logo & Branding**
   - Logo: 18px × 18px SVG with primary color
   - Text Stack (hidden on mobile):
     - "WeavoGo" - 13px semibold, foreground color
     - "Enterprise Suite" - 10px, muted-foreground, uppercase tracking

4. **Vertical Divider** (same as above, hidden on tablet <768px)

5. **Global Search Bar** (hidden on mobile <768px)
   - Max width: 512px (max-w-sm)
   - Flex: 1 (grows to available space)
   - Components: Search icon + input + keyboard hint (⌘K)

### Right Section
1. **Mobile Search Button** (visible only <768px)
   - Same styling as Pin button
   - Icon: Search (18px)

2. **Tasks Button**
   - Icon: ListChecks (18px)
   - Same interactive styling
   - Dropdown: Tasks & Approvals panel

3. **Notifications Button**
   - Icon: Bell (18px)
   - Badge: Red circle with count (99+ max)
   - Badge position: Absolute top-right (-4px, -4px)
   - Badge size: 18px min, rounded-full
   - Badge colors: `bg-destructive text-destructive-foreground`

4. **Help Button**
   - Icon: CircleHelp (18px)
   - Dropdown: Help resources panel

5. **Profile Button**
   - Avatar: 28px circle with gradient background
   - Initials: 11px semibold uppercase
   - Chevron: 14px ChevronDown
   - Dropdown: User menu panel

### Interactions
- All buttons: Rounded-lg (8px), hover:bg-accent/50, active:bg-accent
- Focus: Ring-2 ring-ring (WCAG AA compliant)
- Transitions: All 200ms ease

---

## 2. SIDEBAR (248px width)

### Overall Layout
- **Width**: 248px fixed
- **Background**: Card with right border
- **Collapse**: Smooth 300ms animation, -translate-x-full on mobile
- **Mobile**: Drawer overlay with backdrop blur

### Section A: Quick Access (Top)
**Padding**: 12px (px-3 pt-3 pb-3)

**Header**:
- Text: "QUICK ACCESS" - 11px, uppercase, tracking-wider, semibold
- Color: Muted foreground

**Grid Layout**:
- 2 columns (grid-cols-2)
- Gap: 8px (gap-2)
- 2 rows (4 items per page)

**Quick Access Card**:
- **Size**: Full width × 72px height (exact!)
- **Layout**: Flex column, justify-between
- **Padding**: 12px (p-3)
- **Border**: 1px border-border
- **Background**: Card → accent/50 on hover
- **Border radius**: 8px (rounded-lg)

**Card Content**:
- **Top**: Icon (20px, muted-foreground)
- **Bottom**: Row with text + badge
  - **Text**: 12px font-medium, truncate
  - **Badge** (if count > 0):
    - Min-width: 20px, height: 20px
    - Padding: 6px horizontal
    - Background: `bg-destructive` (RED - project standard)
    - Text: `text-destructive-foreground`
    - Font: 11px bold
    - Border radius: 6px (rounded-md)
    - Content: Show "99+" if count ≥ 99

**Remove Button** (hover only):
- Position: Absolute top-right (-4px, -4px)
- Size: 16px × 16px
- Icon: X (10px)
- Opacity: 0 → 100 on hover

**Pagination Dots** (if multiple pages):
- Height: 6px
- Active: 20px width, primary color
- Inactive: 6px width, muted 30% opacity
- Centered, gap: 6px

**Divider**: 1px horizontal line, margin 12px horizontal

---

### Section B: Module Selector

**Padding**: 12px (px-3 py-3)

**Dropdown Button**:
- **Layout**: Flex row, gap: 12px
- **Padding**: 10px (p-2.5)
- **Border**: 1px border-border
- **Border radius**: 8px (rounded-lg)
- **Background**: Card → accent/30 on hover

**Icon Container**:
- Size: 32px × 32px
- Background: Muted
- Border radius: 8px (rounded-lg)
- Icon: 18px muted-foreground

**Text Stack**:
- **Label**: "Module" - 10px uppercase, tracking-wider, semibold, muted
- **Value**: Current module name - 13px semibold, foreground, truncate

**Chevron**:
- Icon: ChevronDown (16px)
- Rotation: 0° → 180° when open
- Transition: 200ms

**Module Launcher Overlay** (when open):
- Position: Absolute, full width
- Top margin: 8px
- Background: Card with border
- Shadow: xl
- Border radius: 8px
- Z-index: 50

**Overlay Sections**:
1. **Search Header**: Search input with clear button
2. **Module Grid**: Scrollable list (max-height: 380px)
3. **Footer**: Count + keyboard hints (↑↓ ↵)

---

### Section C: Filter Search

**Padding**: 12px horizontal, 8px vertical (px-3 py-2)

**Search Bar**:
- **Layout**: Flex row, gap: 8px
- **Padding**: 12px horizontal, 6px vertical (px-3 py-1.5)
- **Border**: 1px border-border → primary/30 on focus
- **Border radius**: 8px (rounded-lg)
- **Background**: Card

**Components**:
1. Search icon (14px, muted-foreground)
2. Input placeholder: "Filter menu..."
3. Keyboard hint: "/" (11px, font-mono, bg-muted)
4. Clear button (X icon, 12px) - shown when has text

---

### Section D: Navigation Menu (Scrollable)

**Padding**: 12px horizontal (px-3 pb-3 pt-0.5)
**Scroll**: overflow-y-auto, flex-1

**Direct Pages** (no group header):
- Margin top: 4px
- Gap: 2px between items

**Menu Groups**:
- Margin top: 12px (mt-3)

**Group Header**:
- Layout: Flex row with divider line
- Text: 11px uppercase, tracking-wider, muted
- Divider: 1px horizontal line (flex-1)
- Count: 11px muted

**Menu Item**:
- **Layout**: Flex row, gap: 10px
- **Padding**: 8px horizontal, 6px vertical (px-2 py-1.5)
- **Border radius**: 6px (rounded-md)
- **Icon**: 16px (muted → colored when active)
- **Text**: 13px font-medium

**Active State**:
- Background: Module color subtle background
- Text color: Module color
- Left accent bar: 3px width, 16px height, rounded-r-full
- Icon: Module color

**Hover State**:
- Background: Accent
- Text: Foreground

---

### Section E: Footer (Bottom)

**Layout**: Pinned to bottom (mt-auto)
**Padding**: 12px (px-3 py-3)
**Border**: Top border

**Content** (centered):
- Line 1: "WeavoGo © 2026 RAS Tech Co." - 11px medium
- Line 2: "All rights reserved." - 10px, 70% opacity
- Both: Muted foreground color

---

## 3. TAB BAR (36px height)

### Layout
- **Height**: 36px (h-9)
- **Background**: Card with bottom border
- **Padding**: 4px horizontal (px-1)
- **Scroll**: Horizontal auto, hide scrollbar

### Chrome-Style Tabs

**Tab Container**:
- Display: Flex row
- Gap: 2px
- Align: Items center

**Individual Tab**:
- **Height**: 28px
- **Min width**: 120px, Max width: 200px
- **Padding**: 6px horizontal (px-1.5)
- **Background**: Transparent → accent on hover
- **Border radius**: 6px top (rounded-t-md)
- **Transition**: All 200ms

**Tab Content Layout**:
- Flex row, gap: 8px
- Align: Center

**Tab Elements**:
1. **Module Icon** (14px, muted-foreground)
2. **Title** (12px, font-medium, truncate)
3. **Close Button** (hover visible):
   - Size: 16px × 16px
   - Icon: X (12px)
   - Hover: bg-muted, rounded

**Active Tab**:
- Background: Accent/80
- Border bottom: 2px primary color
- Text: Foreground (not muted)

**Home Tab** (Dashboard):
- Icon: Home (14px)
- Cannot be closed
- Always first position

---

## 4. PAGE HEADER (Optional, varies by page)

### Layout
- **Padding**: 24px all sides (p-6)
- **Background**: Card or transparent (page dependent)
- **Border**: Bottom border (optional)

### Structure

**Breadcrumb** (if applicable):
- Size: 12px
- Color: Muted foreground
- Separator: ChevronRight (12px)
- Hover: Underline on links

**Title Row**:
- **Layout**: Flex row, justify-between
- **Align**: Items-center
- **Margin**: 8px top (if breadcrumb exists)

**Title**:
- Size: 24px (h2 equivalent)
- Weight: Semibold
- Color: Foreground

**Description** (optional):
- Size: 13px
- Color: Muted foreground
- Margin: 4px top
- Max width: 80ch

**Action Buttons** (right side):
- **Primary Button**:
  - Padding: 8px 16px
  - Background: Primary
  - Text: Primary foreground
  - Border radius: 6px
  - Font: 13px medium
  - Icon + text or text only

- **Secondary Button**:
  - Same size as primary
  - Background: Transparent
  - Border: 1px border-border
  - Text: Foreground
  - Hover: Accent background

**Stats Row** (optional):
- Margin: 16px top
- Grid: 3-4 columns
- Gap: 16px

**Stat Card**:
- Padding: 12px
- Background: Muted/20
- Border: 1px border
- Border radius: 8px
- Layout:
  - Label: 11px uppercase, muted
  - Value: 20px semibold, foreground
  - Change: 12px with icon (↑ green / ↓ red)

---

## Responsive Breakpoints

### Mobile (< 640px - sm)
- Sidebar: Drawer overlay with backdrop
- Header: Hide branding text, show mobile search button
- Tab bar: Full width scroll
- Page header: Reduce padding to 16px

### Tablet (640px - 768px - md)
- Sidebar: Drawer overlay (optional collapse)
- Header: Show branding, hide desktop search
- Tab bar: Normal behavior

### Desktop (≥ 768px - lg)
- Sidebar: Fixed 248px, smooth collapse animation
- Header: Full layout with all elements
- Tab bar: Normal with overflow scroll
- Page header: Full padding

---

## Accessibility (WCAG AA)

1. **Focus States**: All interactive elements have visible focus rings
2. **Keyboard Navigation**: Full support for Tab, Enter, Escape, Arrows
3. **ARIA Labels**: Proper labels on all buttons and interactive elements
4. **Color Contrast**: Minimum 4.5:1 for text, 3:1 for UI components
5. **Screen Readers**: Semantic HTML with proper roles and landmarks
6. **Skip Links**: Allow keyboard users to skip navigation

---

## Interactions & Animations

### Hover States
- Background: accent/50 → accent (200ms transition)
- Text: muted-foreground → foreground (200ms transition)
- Icon: Scale 105% for some elements
- Border: border → primary/20 for inputs

### Focus States
- Ring: 2px ring-ring
- Offset: 2px
- Border radius: Matches element

### Active States
- Background: accent (full)
- Transform: scale(0.98) for buttons
- No transition delay

### Sidebar Collapse
- Transform: translateX(-100%) on mobile
- Width: 248px → 0px on desktop
- Duration: 300ms
- Easing: ease-in-out

### Tab Transitions
- Background: 200ms ease
- Border: 150ms ease
- All: 200ms for general properties

### Dropdown Panels
- Opacity: 0 → 1 (200ms)
- Transform: translateY(-8px) → translateY(0)
- Background blur: Backdrop blur on overlays

---

## CSS Variables (Theme System)

### Colors (Light Mode)
```css
--background: 0 0% 100%;           /* White */
--foreground: 240 10% 3.9%;        /* Near black */
--card: 0 0% 100%;                 /* White */
--card-foreground: 240 10% 3.9%;  
--muted: 240 4.8% 95.9%;           /* Light gray */
--muted-foreground: 240 3.8% 46.1%; /* Medium gray */
--accent: 240 4.8% 95.9%;          /* Light accent */
--accent-foreground: 240 5.9% 10%;
--border: 240 5.9% 90%;            /* Light border */
--primary: 240 5.9% 10%;           /* Dark primary */
--primary-foreground: 0 0% 98%;
--destructive: 0 84.2% 60.2%;      /* Red */
--destructive-foreground: 0 0% 98%;
```

### Spacing Scale
- 1px = 0.25rem
- 2px = 0.5rem
- 4px = 1rem
- 8px = 2rem
- etc.

### Border Radius
- sm: 4px
- md: 6px  
- lg: 8px
- xl: 12px
- full: 9999px

---

## Module Color System

Each module has a unique color for visual identification:

1. **Dashboard**: Primary (blue-gray)
2. **Production**: Chart-2 (blue)
3. **Quality**: Chart-3 (green)
4. **Inventory**: Chart-4 (orange)
5. **Human Capital**: Chart-5 (purple)
6. **Maintenance**: Chart-3 (green)
7. **Compliance**: Success (green)
8. **Reports**: Primary (blue-gray)
9. **Administration**: Chart-4 (orange)

Colors are used for:
- Module icon backgrounds
- Active menu item highlights
- Left accent bars
- Quick access colored dots
- Tab indicators

---

## Best Practices

1. **Never hardcode colors** - Always use CSS variables
2. **Maintain hierarchy** - Clear visual hierarchy with size and weight
3. **Minimize color** - Only use color for status/notifications
4. **Consistent spacing** - Use 4px/8px grid system
5. **Touch targets** - Minimum 44px for mobile interactions
6. **Loading states** - Show skeleton loaders for async content
7. **Error handling** - Clear error messages with recovery actions
8. **Empty states** - Friendly messages with suggested actions

---

## Example Use Cases

### Dashboard Page
- Header: With all elements
- Sidebar: Expanded on desktop, collapsed on mobile
- Tab bar: Single "Dashboard" tab (home)
- Page header: Title "Dashboard Overview" + date range filter
- Content: Grid of KPI cards + charts

### Production Orders Page
- Header: Same
- Sidebar: Production module active
- Tab bar: Dashboard + Production Orders tabs
- Page header: Breadcrumb + title + "New Order" button
- Content: Data table with filters

### Settings Page  
- Header: Same
- Sidebar: Administration module active
- Tab bar: Multiple tabs for different settings sections
- Page header: Title + save/cancel buttons
- Content: Form sections with tabs

---

This specification ensures a consistent, professional, and accessible enterprise SaaS interface across all platforms.

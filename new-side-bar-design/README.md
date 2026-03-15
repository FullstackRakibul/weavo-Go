# WeavoGo Enterprise SaaS Platform - Angular Implementation

## Overview
This is the Angular implementation of the WeavoGo enterprise SaaS platform with a modular architecture featuring:
- Fixed sidebar with Quick Access, Module selector, and navigation menu
- Chrome-style IDE workspace tab bar
- Professional header with pin toggle, search, and user menu
- Fully responsive design with mobile drawer
- Complete dark/light theme support

## Project Structure

```
Angular/
├── components/
│   ├── header/
│   │   ├── header.component.ts
│   │   ├── header.component.html
│   │   └── header.component.scss
│   ├── sidebar/
│   │   ├── sidebar.component.ts
│   │   ├── sidebar.component.html
│   │   └── sidebar.component.scss
│   └── tab-bar/
│       ├── tab-bar.component.ts
│       ├── tab-bar.component.html
│       └── tab-bar.component.scss
├── services/
│   └── app.service.ts
├── styles/
│   └── theme.scss
├── app.component.ts
├── app.component.html
├── app.component.scss
├── DESIGN_PROMPT.md
└── README.md
```

## Design System

### Typography
- **Font**: Inter (modern enterprise font)
- **Sizes**: 10px, 11px, 12px, 13px (strict scale)
- **Weights**: Regular (400), Medium (500), Semibold (600), Bold (700)

### Color Philosophy
- Minimal color usage - only for status and notifications
- All icons and text use muted theme colors
- **ALL notification badges use red** (`bg-destructive`)
- Zero hardcoded colors - CSS variables only

### Components

#### 1. Header (44px)
- Sidebar pin/toggle button with dynamic icons
- Logo and branding
- Global search (desktop)
- Action buttons: Tasks, Notifications (with red badge), Help
- User profile menu

#### 2. Sidebar (248px)
- **Quick Access**: 2x2 grid, 72px card height, red count badges
- **Module Selector**: Dropdown with current module
- **Filter Search**: Input with "/" keyboard hint
- **Navigation Menu**: Grouped menu items with active states
- **Footer**: Copyright text

#### 3. Tab Bar (36px)
- Chrome-style tabs with icons
- Active tab indicator (bottom border)
- Closeable tabs (except home)
- Horizontal scroll overflow

#### 4. Layout
- Responsive: Mobile drawer, desktop fixed sidebar
- Smooth 300ms collapse animation
- Mobile backdrop overlay

## Setup Instructions

### Prerequisites
```bash
npm install -g @angular/cli
```

### Installation

1. Create new Angular project:
```bash
ng new weavogo
cd weavogo
```

2. Copy all files from this Angular folder to your project:
```bash
cp -r Angular/* src/app/
```

3. Update `angular.json` to include theme styles:
```json
"styles": [
  "src/app/styles/theme.scss",
  "src/styles.scss"
],
```

4. Install required dependencies:
```bash
npm install @angular/forms @angular/router
```

### Module Configuration

Update `app.module.ts`:

```typescript
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { AppComponent } from './app.component';
import { HeaderComponent } from './components/header/header.component';
import { SidebarComponent } from './components/sidebar/sidebar.component';
import { TabBarComponent } from './components/tab-bar/tab-bar.component';
import { AppService } from './services/app.service';

@NgModule({
  declarations: [
    AppComponent,
    HeaderComponent,
    SidebarComponent,
    TabBarComponent
  ],
  imports: [
    BrowserModule,
    FormsModule,
    RouterModule.forRoot([
      { path: '', component: DashboardComponent },
      { path: 'production/orders', component: ProductionOrdersComponent },
      // Add more routes as needed
    ])
  ],
  providers: [AppService],
  bootstrap: [AppComponent]
})
export class AppModule { }
```

### Add Inter Font

Add to `index.html`:
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
```

## Usage

### Toggle Sidebar
```typescript
import { AppService } from './services/app.service';

constructor(private appService: AppService) {}

toggleSidebar() {
  this.appService.toggleSidebar();
}
```

### Add Quick Access Items
```typescript
quickAccess: QuickAccessItem[] = [
  { 
    id: 'qa-1', 
    label: 'Dashboard', 
    icon: 'layout-dashboard', 
    path: '/', 
    module: 'dashboard' 
  },
  { 
    id: 'qa-2', 
    label: 'Orders', 
    icon: 'clipboard-list', 
    path: '/production/orders', 
    module: 'production',
    count: 127  // Red badge will show
  }
];
```

### Add Modules
```typescript
modules: Module[] = [
  { 
    id: 'production', 
    label: 'Production', 
    icon: 'factory', 
    description: 'Orders, lines & tracking' 
  }
];
```

### Add Tabs
```typescript
tabs: Tab[] = [
  { 
    id: 'dashboard', 
    title: 'Dashboard', 
    path: '/', 
    icon: 'home', 
    closeable: false 
  },
  { 
    id: 'orders', 
    title: 'Production Orders', 
    path: '/production/orders', 
    icon: 'clipboard', 
    closeable: true 
  }
];
```

## Theme Switching

Add theme toggle to your component:

```typescript
currentTheme: 'light' | 'dark' = 'light';

toggleTheme() {
  this.currentTheme = this.currentTheme === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', this.currentTheme);
}
```

## Responsive Breakpoints

- **Mobile**: < 640px (sm)
  - Sidebar: Drawer overlay
  - Header: Hide branding text, show mobile search
  
- **Tablet**: 640px - 768px (md)
  - Sidebar: Drawer overlay
  - Header: Show branding, hide desktop search
  
- **Desktop**: ≥ 768px (lg)
  - Sidebar: Fixed 248px
  - Header: Full layout
  - Smooth collapse animation

## Component Props

### AppService
```typescript
sidebarCollapsed: boolean;
toggleSidebar(): void;
collapseSidebar(): void;
expandSidebar(): void;
```

### SidebarComponent
```typescript
quickAccess: QuickAccessItem[];
modules: Module[];
currentModule: Module;
searchQuery: string;
launcherOpen: boolean;
```

### TabBarComponent
```typescript
tabs: Tab[];
activeTabId: string;
selectTab(tab: Tab): void;
closeTab(event: Event, tabId: string): void;
```

### HeaderComponent
```typescript
notificationCount: number;
profileOpen: boolean;
notificationsOpen: boolean;
tasksOpen: boolean;
helpOpen: boolean;
```

## Accessibility (WCAG AA)

- All interactive elements have focus states
- Proper ARIA labels and roles
- Keyboard navigation support
- Color contrast minimum 4.5:1
- Screen reader friendly

## Best Practices

1. **Never hardcode colors** - Always use CSS variables
2. **Maintain hierarchy** - Clear visual hierarchy with size/weight
3. **Minimize color** - Only use color for status/notifications
4. **Consistent spacing** - Use 4px/8px grid system
5. **Touch targets** - Minimum 44px for mobile
6. **Loading states** - Show skeleton loaders
7. **Error handling** - Clear error messages
8. **Empty states** - Friendly messages with actions

## Advanced Features

### Icon System
Create an icon component to handle all icons:

```typescript
// icon.component.ts
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-icon',
  template: `
    <svg [attr.width]="size" [attr.height]="size" viewBox="0 0 24 24" fill="none" stroke="currentColor" [attr.stroke-width]="strokeWidth">
      <ng-content></ng-content>
    </svg>
  `
})
export class IconComponent {
  @Input() size = 16;
  @Input() strokeWidth = 2;
}
```

### Global Search Modal
Implement a modal that opens with ⌘K:

```typescript
@HostListener('window:keydown', ['$event'])
handleKeyDown(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
    event.preventDefault();
    this.openGlobalSearch();
  }
}
```

## Support

For detailed design specifications, see `DESIGN_PROMPT.md`.

## License

© 2026 RAS Tech Co. All rights reserved.

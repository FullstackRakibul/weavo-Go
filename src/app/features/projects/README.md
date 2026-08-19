# Projects — Task Manager & Project Co-Worker Agent

Frontend-only feature module (`/#/projects/task-manager`). No backend calls yet — all state
lives in signals seeded from `mocks/task-manager.mock.ts`.

## Structure

```
features/projects/
├── projects.component.ts            # module shell (<router-outlet />)
├── projects.routes.ts               # PROJECTS_ROUTES
├── models/
│   ├── task.model.ts                # Task, Project, TeamMember, columns
│   ├── agent.model.ts               # AgentSuggestion, ProjectHealth, AgentMessage…
│   ├── task-ui.const.ts             # priority/status presentation tokens
│   └── date.util.ts                 # local (non-UTC) calendar-day helpers
├── mocks/task-manager.mock.ts       # team, projects, tasks (dates relative to today)
├── services/
│   ├── task-board.service.ts        # signal store: tasks, filters, highlights
│   ├── co-worker-agent.service.ts   # mock intelligence: health, summaries,
│   │                                #   suggestions, command parser, toasts
│   └── co-worker-agent.service.spec.ts
├── components/
│   ├── workspace-sidebar.component.ts
│   └── agent/
│       ├── agent-sidebar.component.ts     # "Co-Worker Agent" section (under Reports)
│       ├── agent-suggestion.component.ts  # one applicable recommendation
│       ├── agent-chat.component.ts        # floating bubble + chat (portals to <body>)
│       └── agent-toast.component.ts       # action confirmations (portals to <body>)
└── pages/task-manager/
    ├── task-manager.component.{ts,html,css}
    └── views/{board,list,calendar,planner,task-card}.component.ts
```

`AgentChatComponent` and `AgentToastComponent` append their host to `document.body` in
`ngAfterViewInit` (and `remove()` on destroy) so their fixed layers are not trapped by an
ancestor stacking context — the pattern documented in `.claude/skill.md § stacking rule`.

## Registration

- `MODULE_IMPORT_MAP` → `src/app/app.routes.ts` **and**
  `src/app/core/services/module-registry.service.ts` (`projects`)
- Sidebar nav item `task-manager` added to `projectsNavigation` in
  `core/models/module.models.NavigationItem.ts` → resolves to `/projects/task-manager`
- The existing **Quick Actions → Task Manager** shortcut (`/todo`) loads the same page

## Manual test script

Open the app (`npm start`), then Projects → **Task Manager** (or the Task Manager quick action).

### Agent panel (sidebar)

1. The **CO-WORKER AGENT** section sits directly under *Reports* and shows a red badge with the
   number of overdue + urgent tasks.
2. Each project row shows a progress bar, `done/total`, capacity %, member avatars and — when
   applicable — a red overdue chip. *Maintenance* and *Finance* start with overdue work.
3. Click a project → **Summarize** renders a headline plus bullets (completion, unassigned count,
   capacity, next best action) and raises a toast.
4. Click **Suggest** → at least one suggestion card appears (delegate / escalate / unblock / focus).
5. Click **Apply** on a *Delegate* card → the task gains an assignee (visible on the board card and
   in List view), a success toast appears and the card disappears.
6. Click **Apply** on an *Escalate* card → the task's priority badge turns `URGENT`.

### Floating chat

7. The sparkle bubble sits bottom-right (above the mobile tab bar). Click it to expand.
8. Type `Show me tasks for Finance` → board filters to Finance, a chip appears in the toolbar and
   the agent replies with the task count.
9. Type `Assign T-102 to Sarah` → T-102's assignee becomes Sarah Connor, the card is highlighted
   with a primary ring, and a toast confirms.
10. Type `What is urgent?` → every open urgent task gets the highlight ring and the toolbar shows
    "N highlighted by agent".
11. Type `Move T-101 to done` → the card moves to the Done column.
12. Type `Mark T-105 as urgent`, `Summarize Compliance`, `What should I work on next?`,
    `clear filters` — each is recognised. Anything unrecognised returns the help reply.
13. The **Quick Ask** box at the bottom of the sidebar panel accepts the same commands and pops the
    chat open.

### Views & regressions

14. Board / List / Calendar / Planner all respect the active filters and highlights.
15. Drag a board card between columns → status updates and a toast confirms.
16. Click any task → detail rail (right on ≥1024px, bottom sheet below) allows renaming, status,
    priority, assignee and delete.
17. Toggle dark mode from the header — every agent surface follows the theme tokens.
18. Switch tabs away and back: the page header, highlights and toasts reset cleanly.

### Automated

```bash
npx vitest run src/app/features/projects/services/co-worker-agent.service.spec.ts
```

Covers filtering, assignment, status/priority commands, urgent highlighting, summaries,
suggestion application, project health and transcript bookkeeping.

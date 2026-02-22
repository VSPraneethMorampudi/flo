# Flowqet – Product & UX Roadmap

## 1. Dashboard card & button connections (current)

| Element | Action | Destination |
|--------|--------|-------------|
| **Command Center** | "View All Projects" | Projects tab |
| **Command Center** | "Executive Report" | Reports tab |
| **Total Staff** (stat card) | Click card / "Directory" | Directory tab |
| **Workforce Today** | Click card / "Attendance" | Attendance tab |
| **Active Tasks** | Click card / "Across projects" | Projects tab |
| **Critical Flags** | Click card / "Requires Action" | Projects tab |
| **Department Performance** | "View by project" | Projects tab |
| **Activity Feed** | "View report" | Reports tab |
| **Header avatar/name** | Click | User menu → Settings / My Profile → Settings tab |
| **FAB (+)** on dashboard | Add Task, Start Chat, Scratchpad | Task modal, Chat tab, stays on dashboard |

All primary buttons and stat cards are wired so the next logical action is one click away.

---

## 2. Jira-like features to replicate

### 2.1 Project structure & hierarchy

- **Project overview page** (when a project is selected from Projects):
  - **Overview tab**: Description, key stakeholders, start/end dates, status, task summary.
  - **Backlog / Roadmap**: Prioritized list of all tasks (epics, stories, tasks, bugs) with drag-and-drop reorder.
  - **Boards**: Kanban/Scrum view with columns (To Do, In Progress, Review, Done); task cards with type, assignee, status, priority, due date.
  - **Timeline / Gantt**: Visual schedule and dependencies (optional phase).

### 2.2 Task (issue) model

- **Task type**: Story, Bug, Task, Epic (with icons/colors).
- **Task card**: Type, assignee (avatar + name), status, priority, due date, description snippet, comment count, attachment count.
- **Workflow**: Configurable status transitions (e.g. To Do → In Progress → Done) with optional automation (e.g. notify assignee on status change).

### 2.3 Search & filtering

- **Global search**: Extend to support filters (assignee, status, due date, project, priority).
- **Project/board filters**: Filter by assignee, label/tag, priority, due range.
- **“Critical Flags” from dashboard**: Optional – navigate to Projects with a pre-applied filter (e.g. `priority=Critical`) so the number on the card matches the filtered view.

### 2.4 Reporting & analytics

- **Reports**: Burndown/burnup, cumulative flow, lead/cycle time, completion rate, team velocity.
- **Critical Flags**: Tie to notifications (overdue, blocking, due soon) and link from dashboard to filtered project/task view.

### 2.5 Collaboration

- **Task comments**: Threaded comments on tasks with @mentions.
- **Attachments**: Files and images on tasks (already partially present).
- **Quick Add / FAB**: “Create Task” with project, type, assignee, priority, description, due date (Jira-style create).

---

## 3. User detail form & profile enhancements

### 3.1 Where to open a user profile

- **Header**: Click current user name/avatar → menu → “My Profile” → Settings (profile section). **Done.**
- **Directory**: Click a user card → open **User Detail** view (new or modal).
- **Task assignee / comments**: Click assignee or commenter name/avatar → User Detail.
- **“Total Staff”**: Click → Directory; from Directory, click person → User Detail.

### 3.2 User detail form fields (suggested)

| Section | Fields |
|--------|--------|
| **Personal** | Full name, email, contact number, profile picture, job title, department |
| **Organization** | Reporting manager, team, join date, employee ID, payroll type |
| **Role & permissions** | System role (Admin, PM, Team member), permissions summary |
| **Activity** | Recent logins, tasks created, comments, projects joined (user-scoped activity feed) |
| **Work** | Projects they’re in, tasks assigned (with status and due date) |
| **Attendance** | Link to their attendance records / “Workforce today” contribution |

### 3.3 Behaviour

- **Self**: “My Profile” in Settings – user can edit allowed fields (name, contact, photo, etc.).
- **Others**: User Detail (from Directory or assignee link) – view only for non-admins; admins can edit.
- **Directory**: Keep filtering/sorting; from a user row, “View profile” or click card → User Detail.

### 3.4 Optional

- **Team view**: From a user’s profile, “View team” (direct reports or same department).
- **Performance**: Simple metrics (e.g. tasks completed, projects delivered) on profile or in Reports.

---

## 4. Implementation priority (suggestion)

1. **Short term**
   - User Detail view/modal from Directory (and optionally from assignee links).
   - “Critical Flags” → Projects with priority filter (query/state).
   - Task type (Story/Bug/Task/Epic) and clearer task cards on boards.

2. **Medium term**
   - Project overview with tabs (Overview, Board, Backlog).
   - Task comments with @mentions.
   - Advanced search and filters (assignee, status, project, priority).

3. **Longer term**
   - Configurable workflows and automation.
   - Gantt/timeline and dependency tracking.
   - Burndown, velocity, and other Reports.


# Flowqet Feature Roadmap: Jira-Inspired Enhancements

**Perspective:** Product Manager, Product Designer, UX Architect  
**Goal:** Make Flowqet more powerful, collaborative, and actionable—like Jira—across Self, Team, Project, and Organization levels.

---

## 1. Information Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  ORGANIZATION (Leadership)                                                  │
│  Portfolio view · Cross-project health · Org burndown · Capacity planning   │
├─────────────────────────────────────────────────────────────────────────────┤
│  TEAM (Managers)                                                            │
│  Team workload · Sprint board · Approval queue · Team velocity               │
├─────────────────────────────────────────────────────────────────────────────┤
│  PROJECT (PMs, Team Leads)                                                   │
│  Kanban · Backlog · Sprints · Gantt · Releases · Dependencies                │
├─────────────────────────────────────────────────────────────────────────────┤
│  SELF (Everyone)                                                            │
│  My tasks · My week · Focus mode · Time log · Notifications                 │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Self-Level Features (Employee / Vendor)

| Feature | Jira Equivalent | UX Value | Priority |
|---------|-----------------|----------|----------|
| **My Week View** | My Work | Tasks by day (Mon–Fri), drag to reschedule | High |
| **Focus Mode** | Single-task focus | One task at a time, Pomodoro-style timer | High |
| **Time Logging per Task** | Work Log | Log hours on tasks, link to attendance | High |
| **Upcoming Deadlines Widget** | Due dates filter | Next 7 days, overdue highlighted | Done ✓ |
| **Quick Add Task** | Create issue | Inline create from dashboard, assign to self | Medium |
| **My Activity Stream** | Activity tab | Recent comments, status changes, mentions | Medium |
| **Saved Filters** | Saved filters | "My critical", "Due this week", "Blocked" | Medium |
| **@Mentions in Comments** | @mention | Notify others, link to user profile | Medium |
| **Keyboard Shortcuts** | Jira shortcuts | `C` create, `G` go to, `?` help | Low |
| **Dark Mode** | Theme toggle | Reduce eye strain, preference persistence | Low |

**UX Pattern:** Progressive disclosure—show summary first, expand on click. Mobile-first for quick actions (clock in, log time, update status).

---

## 3. Team-Level Features (Managers, Team Leads)

| Feature | Jira Equivalent | UX Value | Priority |
|---------|-----------------|----------|----------|
| **Team Sprint Board** | Sprint board | Filter Kanban by "My Team" scope | High |
| **Team Workload Bar** | Capacity view | Horizontal bar: tasks per person, overload warning | Done ✓ |
| **Approval Queue** | Inbox | Tasks in Review + Pending leaves in one list | Done ✓ |
| **Quick Assign** | Assign from board | Assign from dashboard without opening task | High |
| **Team Velocity Chart** | Velocity chart | Story points completed per sprint | High |
| **Team Burndown** | Burndown | Remaining work vs ideal line | Done ✓ |
| **Leave Calendar** | Team calendar | Who's out when, overlap view | Medium |
| **Team Capacity Planning** | Capacity | Available hours vs committed work | Medium |
| **Bulk Actions** | Bulk change | Assign, change status, set priority for multiple tasks | Medium |
| **Team Notifications** | Watchers | Notify team when task status changes | Low |

**UX Pattern:** Context switcher (My Team | Project | Self). Every metric links to actionable view. Approval queue with inline approve/reject.

---

## 4. Project-Level Features (PMs, Project View)

| Feature | Jira Equivalent | UX Value | Priority |
|---------|-----------------|----------|----------|
| **Sprints** | Sprints | Time-boxed iterations, sprint planning, start/complete | High |
| **Backlog Grooming** | Backlog | Drag to prioritize, estimate, assign to sprint | High |
| **Story Points / Estimation** | Story points | T-shirt sizes or numeric, for velocity | High |
| **Task Dependencies** | Issue links | Blocked by / Blocks, visual dependency graph | High |
| **Swimlanes** | Swimlanes | Kanban by assignee, priority, or epic | Medium |
| **Epic → Story Hierarchy** | Epic link | Epic contains stories, progress rollup | Medium |
| **Releases / Versions** | Fix versions | "v1.2", "Q1 Release", release notes | Medium |
| **Custom Workflows** | Workflow | Per-project status flow (e.g. QA → UAT) | Medium |
| **Project Roadmap** | Roadmap | Timeline of epics/releases, drag to adjust | Medium |
| **Gantt Dependencies** | Gantt | Critical path, dependency lines | Done ✓ |
| **Bulk Import** | CSV import | Import tasks from spreadsheet | Low |
| **Project Templates** | Project template | Clone project structure for new projects | Low |

**UX Pattern:** Drill-down: Project → Epic → Story → Subtask. Kanban + Backlog + Timeline as tabs. Filters persist per project.

---

## 5. Organization-Level Features (Leadership)

| Feature | Jira Equivalent | UX Value | Priority |
|---------|-----------------|----------|----------|
| **Portfolio / Program View** | Jira Align | All projects, health, risk heatmap | High |
| **Org Burndown** | Portfolio burndown | Aggregate remaining work across projects | Done ✓ |
| **Critical Issues Heatmap** | Risk matrix | Dept × Project, overdue/critical count | High |
| **SLA / Overdue Tracker** | SLA | Tasks past due by project, escalation rules | Done ✓ |
| **Executive Summary** | Dashboard gadgets | 1–2 sentence AI summary of org health | Done ✓ |
| **Department Drill-Down** | Hierarchy | Org → Dept → Project → Team → Individual | Done ✓ |
| **Capacity vs Demand** | Capacity planning | Headcount, attendance, workload balance | Medium |
| **Cross-Project Dependencies** | Portfolio dependencies | Project A blocks Project B | Medium |
| **Audit Trail / Compliance** | Audit log | Who did what, when, export for audit | Medium |
| **Custom Dashboards** | Dashboard builder | Drag-and-drop widgets, save layouts | Low |
| **Report Scheduling** | Scheduled reports | Weekly email digest to leadership | Low |

**UX Pattern:** Hero KPI first (e.g. "3 Projects at Risk"). Drill-down on click. Export to PDF/Excel for board meetings.

---

## 6. Leave Applications & Enhancements

| Feature | Description | UX Value | Priority |
|---------|-------------|----------|----------|
| **Leave Request Form** | Start/end date, type (Casual/Sick/Annual/Comp-off), reason, attachments | Clear, auditable requests | Done ✓ |
| **Leave Balance Display** | Casual, Sick, Annual remaining; pending this month | Employee visibility | Done ✓ |
| **Approval Workflow** | Manager/Nodal Officer approves or rejects | Delegation, audit trail | Done ✓ |
| **Leave Calendar View** | My leaves + team leaves on calendar | Plan around absences | High |
| **Half-day / Hourly Leave** | 0.5 day, 2h options | Flexible for short absences | High |
| **Leave Type Policies** | Max days per type, carry-forward rules | Org policy enforcement | Medium |
| **Leave History & Export** | Past leaves, export to PDF/Excel | Compliance, personal records | Medium |
| **Cancellation / Withdraw** | Cancel pending or future approved leave | Flexibility | Medium |
| **Delegate Approver** | Manager on leave → delegate to deputy | No bottleneck | Low |
| **Bulk Approve Leaves** | Select multiple, approve all | Manager efficiency | High |
| **Leave Overlap Warning** | Warn if team has too many out same day | Capacity planning | Medium |
| **Auto-reject / SLA** | Reject if not acted on in X days | Prevents stuck requests | Low |

**UX patterns:** Inline approve/reject in approval queue. Leave card shows: requester, dates, type, reason, balance impact. One-click bulk approve for similar requests.

---

## 7. Review Workflows (Tasks, Leaves, MPR, etc.)

| Feature | Description | Approver | UX Value | Priority |
|---------|-------------|----------|----------|----------|
| **Task Review** | Tasks in "Review" status | Manager / Assignee | Done ✓ | — |
| **Leave Review** | Pending leave requests | Manager / Nodal Officer | Done ✓ | — |
| **MPR Review** | Monthly Progress Report | Manager / Leadership | Pending submissions | Medium |
| **Unified Approval Queue** | Tasks + Leaves + MPR in one inbox | Manager | Done ✓ | — |
| **Review Comments** | Add comment when approving/rejecting | All | Audit trail, feedback | High |
| **Rejection Reason** | Mandatory reason on reject | All | Clear feedback | High |
| **Approval Delegation** | Assign approval to someone else | Manager | When on leave | Medium |
| **Multi-level Approval** | E.g. Manager → HR for long leave | Configurable | Policy compliance | Low |
| **Approval SLA Alerts** | "3 leaves pending > 2 days" | Manager | Prevents backlog | Medium |
| **Approval History** | Who approved when, with comment | All | Audit | Medium |

**UX patterns:** Approval queue as single inbox. Each item: type badge (Task/Leave/MPR), summary, requester, date. Inline Approve / Reject. Reject opens reason modal. Bulk approve with checkbox.

---

## 8. Audits & Compliance

| Feature | Description | Who Sees | UX Value | Priority |
|---------|-------------|----------|----------|----------|
| **Audit Log API** | List logs with action, user, details, timestamp | Leadership, Admin | Done ✓ | — |
| **Entity Types** | User, Task, System, Settings, Auth, Attendance | — | Done ✓ | — |
| **Filter by Entity** | Filter logs by entityType (Task, User, etc.) | Admin | High |
| **Filter by Department** | Filter by user's department | Leadership | High |
| **Filter by Date Range** | From/to date picker | Admin | High |
| **Filter by User** | Who performed the action | Admin | Medium |
| **Audit Trail UI** | Dedicated page in Settings/Reports | Leadership, Admin | High |
| **Export Audit Log** | PDF, CSV, Excel for compliance | Admin | High |
| **Auto-logging** | Log on task create/update, leave approve, user change | Backend | High |
| **Before/After Values** | Store old vs new for updates (e.g. status change) | Admin | Medium |
| **Retention Policy** | Configurable retention (e.g. 2 years) | Admin | Medium |
| **Audit by Department** | Dept-level view: "Establishment audit", "Project audit" | Dept heads | Medium |
| **Compliance Reports** | Pre-built: "All leave approvals", "All role changes" | Leadership | Low |

**Current state:** Filters on GET (entity, dept, user, date range), Audit Trail UI in Settings, auto-logging on key actions, CSV export. EntityType includes: Leave, MPR, Attendance.

---

## 9. Departments & Department-Specific Features

| Feature | Description | UX Value | Priority |
|---------|-------------|----------|----------|
| **Department List** | Master list (Leadership, Establishment, Project, etc.) | Config, reporting | High |
| **Department Model** | Optional: id, name, code, headId, parentId | Hierarchy, drill-down | Medium |
| **Dept Dashboard** | Dept head sees: headcount, attendance %, tasks, leaves | Dept visibility | High |
| **Dept Filter** | Filter tasks, users, attendance by department | All views | Done ✓ (partial) |
| **Dept Drill-Down** | Leadership: Org → Dept → Project → Team | Done ✓ | — |
| **Dept-Specific Workflows** | E.g. Establishment: different leave approver | Policy | Medium |
| **Dept Announcements** | Announcements visible only to dept | Comms | Medium |
| **Dept Reports** | Attendance, leave, tasks by dept | Reports tab | High |
| **Dept Capacity** | Headcount, on leave, available per dept | Planning | Medium |
| **Cross-Dept View** | Compare depts (attendance %, task count) | Leadership | Medium |
| **Department Heads** | Assign dept head, they see dept audit | RBAC | Low |

**Current departments (from seed):** Leadership, Establishment, Project. Vendors (RamTech) may map to Establishment or separate.

**UX pattern:** Department switcher in Leadership dashboard. Dept cards show: name, headcount, attendance %, critical tasks. Click → drill to dept detail.

---

## 10. Other High-Value Features

| Feature | Area | Description | Priority |
|---------|------|-------------|----------|
| **Notifications** | All | Bell icon, unread count, mark read, filter by type | High |
| **Attendance Correction** | Attendance | Request correction, manager approves | Medium |
| **OD / On Duty** | Attendance | Mark official travel, link to project | Medium |
| **Expense Claims** | Finance | Submit, attach receipts, approve | Medium |
| **Asset Request** | IT/Admin | Laptop, ID card, approve workflow | Low |
| **Training / Learning** | HR | Enroll, completion tracking | Low |
| **Polls / Surveys** | Engagement | Quick polls, feedback surveys | Low |
| **Announcements** | Comms | Org-wide or dept announcements | Medium |
| **Document Library** | Knowledge | Policies, templates, searchable | Medium |
| **Helpdesk / Support** | IT | Raise ticket, track, resolve | Low |

---

## 11. Cross-Cutting Features (All Levels)

| Feature | Jira Equivalent | UX Value | Priority |
|---------|-----------------|----------|----------|
| **Advanced Search / Query** | JQL | "assignee = me AND status = In Progress" | High |
| **Saved Filters** | Saved filters | "My critical", "Team overdue", share with team | High |
| **Global Search** | Quick search | Cmd+K, search tasks/projects/users | Done ✓ |
| **Notifications Center** | Notifications | Bell icon, unread count, mark as read | High |
| **Activity Feed** | Activity stream | Recent changes, filterable | Medium |
| **Bulk Edit** | Bulk change | Multi-select, change status/assignee/priority | Medium |
| **Keyboard Shortcuts** | Shortcuts | Power-user efficiency | Medium |
| **Mobile App / PWA** | Mobile | Clock in, quick task update, approvals | Medium |
| **Integrations** | Integrations | Slack, email, webhooks | Low |
| **API / Webhooks** | REST API | External tools, automation | Low |

---

## 12. UX Principles (Jira-Inspired)

1. **Progressive disclosure** – Summary first, details on demand. Don't overwhelm.
2. **Context switching** – One click to switch Org → Team → Project → Self.
3. **Action-oriented** – Every card/stat links to the view where you can act.
4. **Consistent patterns** – Same filter bar, date picker, export across modules.
5. **Keyboard-first** – Power users live on keyboard; shortcuts for create, search, navigate.
6. **Mobile parity** – Key actions (clock, approve, update status) on mobile.
7. **Accessibility** – WCAG AA, keyboard nav, screen reader support.

---

## 13. Implementation Phases

### Phase 1: Quick Wins (1–2 sprints)
- [x] **Leave approve/reject API** – PUT `/leaves/:id` with status + optional comment
- [x] **Review comments** – Add comment when approving/rejecting leaves
- [x] My Week view (tasks by day)
- [x] Focus Mode (single-task focus)
- [x] Time logging per task (link to attendance – in TaskDetailModal)
- [x] Notifications center (bell icon, mark read, mark all read)
- [x] Saved filters (assignee, status, project, priority)

### Phase 2: Team & Project Core (2–3 sprints)
- [x] **Audit Trail UI** – Dedicated page with filters (entity, dept, user)
- [x] **Audit filters** – Filter by entityType, department, userId
- [x] **Dept dashboard** – Dept head sees headcount, attendance %, tasks
- [x] **Dept reports** – Attendance, leave, tasks by department
- [x] **Bulk approve leaves** – Select multiple, approve all from approval queue
- [x] **Leave calendar** – Team leaves on calendar, overlap view
- [x] **Half-day / hourly leave** – 0.5 day, 2h options
- [x] Sprints (create, start, complete)
- [x] Story points / estimation
- [x] Task dependencies (blocked by / blocks)
- [x] Team velocity chart
- [x] Quick assign from dashboard
- [ ] Bulk actions (assign, status, priority)

### Phase 3: Organization & Advanced (3–4 sprints)
- [x] **Auto-logging** – Log on task create/update, leave approve/reject
- [x] **Export audit log** – PDF, CSV for compliance
- [ ] **Dept capacity** – Headcount, on leave, available per dept
- [ ] Portfolio view (all projects, health)
- [ ] Critical issues heatmap
- [ ] Swimlanes (by assignee/priority)
- [ ] Epic → Story hierarchy
- [ ] Releases / versions
- [ ] Advanced search (JQL-like)

### Phase 4: Polish & Scale
- [ ] Custom workflows per project
- [ ] Project roadmap
- [ ] Custom dashboards (drag-and-drop)
- [ ] Report scheduling
- [ ] Integrations (Slack, webhooks)

---

## 14. Competitive Differentiation (vs Jira)

| Jira | Flowqet Advantage |
|------|-------------------|
| Generic PM tool | **CHiPS-native** – Attendance, MPR, Leave, Org chart in one place |
| Separate products for HR | **Unified** – Tasks + Attendance + Reports + Directory |
| Complex setup | **Simpler** – Role-based views, less configuration |
| Per-user pricing | **Org-wide** – Internal deployment, no per-seat cost |

**Positioning:** "Jira-like project management, built for government/CHiPS workflows—tasks, attendance, leave, and reports in one platform."

---

## 15. Summary

| Level | Top 3 Features to Add |
|-------|------------------------|
| **Self** | My Week, Focus Mode, Time Logging |
| **Team** | Team Sprint Board, Quick Assign, Team Velocity |
| **Project** | Sprints, Story Points, Task Dependencies |
| **Organization** | Portfolio View, Critical Heatmap, Capacity Planning |
| **Leave & Reviews** | Approve/reject API, Bulk approve, Review comments, Leave calendar |
| **Audits** | Audit Trail UI, Filters (entity/dept/date), Export, Auto-logging |
| **Departments** | Dept dashboard, Dept reports, Dept filter, Dept capacity |
| **Cross-cutting** | Advanced Search, Notifications, Saved Filters |

Start with **Phase 1** for immediate impact, then **Phase 2** for core Jira parity. Phase 3–4 differentiate Flowqet for leadership and scale.

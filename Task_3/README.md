# STRATA — Real-Time Collaborative Project Management Tool

A full-stack project management platform (inspired by Linear, Trello, and Asana) built with **HTML5, CSS3, Vanilla JS**, **Express.js**, **Socket.IO**, and **SQLite (`node:sqlite`)**.

---

## Core & Bonus Features

- **User Authentication & Profiles:** Salted `scryptSync` password hashing, HMAC-SHA256 signed HTTP-only cookies & Bearer tokens, registration, login, and 1-click demo team identities.
- **Group Projects & Team Invitations:** Create multi-member project boards with custom key prefixes (`STR`, `MOB`), invite teammates by email, and view live online presence avatars.
- **Multiple Project Views:**
  - **Kanban Board:** Customizable columns with WIP limits, smooth HTML5 drag-and-drop card transitions, inline `+ Add Task`, labels, subtask progress bars, and overdue indicators.
  - **List View:** Clean tabular overview of keys, statuses, priorities, assignees, subtasks, and due dates.
  - **Analytics View:** KPI cards, per-stage task distribution bars, and per-member workload breakdown.
  - **Activity Feed:** Chronological project audit trail.
- **Rich Task Cards & Modal:** Edit title/description, assign to team members, set priority (`Urgent`, `High`, `Medium`, `Low`), due dates, story points, subtask checklists, and threaded **Comments with `@mention` quick pills** + live typing indicators.
- **Real-Time WebSocket Sync & Notification Center (Bonus):**
  - Moving cards, creating/updating tasks, toggling subtasks, and posting comments sync instantaneously across all connected teammates via Socket.IO.
  - Persistent Notification Center with unread badge, real-time toast alerts on task assignments/moves/@mentions, and click-to-open-task deep navigation.

---

## Quick Start

```bash
npm install
npm start
# Open http://localhost:3000
```

### Run Integration Tests
```bash
npm test
```

### Demo Team Accounts (Seeded Automatically)
| Name | Email | Password |
| :--- | :--- | :--- |
| **Elena Rostova** | `elena@strata.app` | `Demo123!` |
| **Marcus Vance** | `marcus@strata.app` | `Demo123!` |
| **Aisha Patel** | `aisha@strata.app` | `Demo123!` |

*(Open two browser tabs, sign in as Elena in Tab 1 and Marcus in Tab 2, drag tasks across columns, assign tasks, or `@mention` each other to watch real-time Socket.IO updates and live notifications.)*

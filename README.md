# CodeAlpha Full-Stack Development Tasks

A unified repository containing three production-grade full-stack web applications built with **HTML5, CSS3, Vanilla JavaScript**, **Node.js / Express.js**, **Socket.IO**, **WebRTC**, and **SQLite (`node:sqlite`)**.

---

## Projects Included

| Folder | Project | Description | Key Technologies |
| :--- | :--- | :--- | :--- |
| [`Task_1`](./Task_1) | **VELORA — E-Commerce Store** | Curated storefront with product filtering, quick view, product comparison, shopping bag with promo codes, atomic checkout & order tracking, wishlist, verified reviews, and admin studio. | HTML, CSS, JS, Express.js, SQLite |
| [`Task_2`](./Task_2) | **ORBIT — Real-Time Communication Studio** | Multi-user encrypted video conferencing & collaboration platform with pre-join green room, WebRTC mesh video/audio, screen sharing, E2EE (`AES-256-GCM`) chat & file sharing, live collaborative whiteboard, polls, and notes. | WebRTC, Socket.IO, Web Crypto API, Express.js, SQLite |
| [`Task_3`](./Task_3) | **STRATA — Project Management Tool** | Collaborative workspace with group projects, Kanban drag-and-drop boards, list & analytics views, subtask checklists, `@mention` comment threads, command palette (`Ctrl+K`), and live WebSocket notifications. | Socket.IO, Express.js, SQLite, HTML/CSS/JS |

---

## Running Any Task Locally

Each task folder is self-contained with its own `package.json`, database seed, and automated integration test suite:

```bash
# Example: Run Task 1, Task 2, or Task 3
cd Task_1   # or Task_2 / Task_3
npm install
npm test
npm start
# Open http://localhost:3000
```

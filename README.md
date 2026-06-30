# DevBoard // Agile Kanban Workspace

DevBoard is an interactive, client-side Agile Kanban Board application designed to manage and streamline software development workflows. Built entirely with vanilla client-side technologies (HTML5, CSS3, JavaScript), this application features a state-driven architecture, a premium dark-themed glassmorphism interface, local data persistence, and interactive drag-and-drop workflow columns.

This project was built to master modern DOM manipulation, event delegation, native browser API integration, and modular CSS design.

---

## Key Features

- **Full CRUD Functionality**:
  - **Create**: Add new tasks with details (Title, Description, Status, Priority, Due Date, and custom tags).
  - **Read**: Dynamic rendering of cards in Backlog, In Progress, Review, and Completed columns.
  - **Update**: Edit details, change status dropdowns, or drag cards across columns to transition status.
  - **Delete (with Undo)**: Remove tasks with a safety-net toast alert that lets you instantly restore them.
- **HTML5 Drag and Drop API**: Fluidly move tasks between workflow columns with visual drop-zone indicators and automatic state transitions.
- **Advanced Filtering & Search**:
  - Full-text search (scans title, description, and tags).
  - Filter by priority levels (High, Medium, Low).
  - Interactive tag pills (click tags in the filter bar to isolate matching cards).
- **Dashboard Stats & Analytics Widget**: Real-time widgets tracking Total Tasks, Active Work count, and overall Completion Progress (with a styled percentage progress bar).
- **LocalStorage Data Persistence**: Automatically saves board status and tasks on any CRUD or drag event, ensuring user data is retained across browser refreshes and restarts.
- **Premium Glassmorphism Tech UI**: A futuristic dark theme using modern typography (Space Grotesk & Inter), gradient accents, subtle absolute glow backdrops, and card lift hover animations.

---

## Technical Highlights

### 1. State-Driven Architecture
Unlike traditional projects that scrape values directly from HTML elements, DevBoard uses a single source of truth:
```javascript
let state = {
    tasks: [],
    filters: { search: '', priority: 'all', tag: 'all' },
    modalTags: [],
    deletedTaskBackup: null
};
```
Any user interaction mutates the `state` first. The rendering pipeline (`renderBoard()`) then reads the state, applies filter configurations, and draws the DOM elements dynamically.

### 2. Event Delegation
To optimize performance and show clean code practices, card interactions (such as editing, deleting, and drag starting) are attached to parent grid containers using event delegation (`e.target.closest()`) rather than binding listeners to individual elements.

### 3. Native Drag & Drop
We use the HTML5 Drag & Drop API. Columns act as drop targets, handling `dragover`, `dragleave`, and `drop` events. Dropping a card updates the task's status in the state array, saves it to `localStorage`, and triggers a smooth UI re-render.

---

## Project Structure

```text
devboard/
├── index.html        # Semantic HTML5 layout, analytics widget, modal, and toast shells
├── style.css         # Custom CSS variables, glassmorphic filters, glow layers, and animations
├── app.js            # JavaScript engine (state manager, event delegation, drag-and-drop, and CRUD APIs)
└── README.md         # Documentation and project manual
```

---

## How to Run the Project Locally

No installation or build steps are required. 

1. Clone or download this repository.
2. Double-click the `index.html` file to launch the application directly in any modern web browser (Chrome, Firefox, Safari, Edge).
3. (Optional) Run it on a local development server using Python or Node:
   - **Python**: `python -m http.server 8000`
   - **Node (npx)**: `npx serve`

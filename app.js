/**
 * DEVBOARD - Agile Kanban Board Application Engine
 * Core Logic: State Management, DOM Manipulation, Event Delegation, Drag & Drop, LocalStorage
 */

// ==========================================================================
// 1. DUMMY SEED DATA
// ==========================================================================
const DEFAULT_TASKS = [
    {
        id: 'seed-task-1',
        title: 'Design Dark Mode UI System',
        description: 'Create responsive CSS layout variables, custom neon glow accents, and glassmorphic form elements.',
        status: 'backlog',
        priority: 'high',
        tags: ['Design', 'UI/UX'],
        dueDate: '2026-07-05',
        createdAt: Date.now() - 3600000 * 24 // 1 day ago
    },
    {
        id: 'seed-task-2',
        title: 'Implement OAuth Authentication',
        description: 'Integrate Google and GitHub authentication provider flows using secure JSON Web Tokens (JWT).',
        status: 'in-progress',
        priority: 'high',
        tags: ['Security', 'Backend'],
        dueDate: '2026-07-02',
        createdAt: Date.now() - 3600000 * 12 // 12 hours ago
    },
    {
        id: 'seed-task-3',
        title: 'Conduct Accessibility Audit',
        description: 'Verify keyboard navigation paths, contrast ratios, and aria-expanded roles for interactive form modals.',
        status: 'review',
        priority: 'low',
        tags: ['QA', 'A11y'],
        dueDate: '2026-07-10',
        createdAt: Date.now() - 3600000 * 6 // 6 hours ago
    },
    {
        id: 'seed-task-4',
        title: 'Resolve API Hydration Bugs',
        description: 'Fix race conditions on dynamic client-side hydration when requesting real-time board statistics.',
        status: 'completed',
        priority: 'medium',
        tags: ['Bug', 'Frontend'],
        dueDate: '2026-06-29',
        createdAt: Date.now() - 3600000 * 48 // 2 days ago
    }
];

// ==========================================================================
// 2. STATE MANAGER
// ==========================================================================
let state = {
    tasks: [],
    filters: {
        search: '',
        priority: 'all',
        tag: 'all'
    },
    modalTags: [], // Temporary storage for tags during task creation/editing
    deletedTaskBackup: null // Temporary backup of deleted task for Undo action
};

// DOM References
const boardGrid = document.querySelector('.board-grid');
const searchInput = document.getElementById('search-input');
const btnClearSearch = document.getElementById('btn-clear-search');
const filterPriority = document.getElementById('filter-priority');
const filterTagsList = document.getElementById('filter-tags-list');
const btnClearFilters = document.getElementById('btn-clear-filters');
const btnReset = document.getElementById('btn-reset');
const btnAddTaskHeader = document.getElementById('btn-add-task-header');

// Modal Elements
const taskModal = document.getElementById('task-modal');
const taskForm = document.getElementById('task-form');
const modalTitle = document.getElementById('modal-title');
const btnCloseModal = document.getElementById('btn-close-modal');
const btnCancelModal = document.getElementById('btn-cancel-modal');
const taskTagRawInput = document.getElementById('task-tag-raw');
const modalTagsList = document.getElementById('modal-tags-list');

// Stats Elements
const statTotal = document.getElementById('stat-total').querySelector('.stat-value');
const statActive = document.getElementById('stat-active').querySelector('.stat-value');
const statCompleted = document.getElementById('stat-completed').querySelector('.stat-value');
const progressBarFill = document.querySelector('.progress-bar-fill');

// Toast Container
const toastContainer = document.getElementById('toast-container');

// ==========================================================================
// 3. INITIALIZATION & STORAGE ACTIONS
// ==========================================================================

function init() {
    loadTasks();
    setupEventListeners();
    renderBoard();
}

function loadTasks() {
    const localData = localStorage.getItem('devboard_tasks');
    if (localData) {
        try {
            state.tasks = JSON.parse(localData);
        } catch (e) {
            console.error('Error parsing local storage tasks. Seeding default data.', e);
            state.tasks = [...DEFAULT_TASKS];
            saveTasks();
        }
    } else {
        // First load: seed default tasks
        state.tasks = JSON.parse(JSON.stringify(DEFAULT_TASKS));
        saveTasks();
    }
}

function saveTasks() {
    localStorage.setItem('devboard_tasks', JSON.stringify(state.tasks));
}

// ==========================================================================
// 4. RENDERING PIPELINE
// ==========================================================================

function renderBoard() {
    // 1. Clear Columns
    const columns = {
        'backlog': document.getElementById('col-backlog'),
        'in-progress': document.getElementById('col-in-progress'),
        'review': document.getElementById('col-review'),
        'completed': document.getElementById('col-completed')
    };

    Object.values(columns).forEach(col => col.innerHTML = '');

    // 2. Filter Tasks
    const filteredTasks = state.tasks.filter(task => {
        const matchesSearch = 
            task.title.toLowerCase().includes(state.filters.search.toLowerCase()) ||
            task.description.toLowerCase().includes(state.filters.search.toLowerCase()) ||
            task.tags.some(tag => tag.toLowerCase().includes(state.filters.search.toLowerCase()));

        const matchesPriority = 
            state.filters.priority === 'all' || task.priority === state.filters.priority;

        const matchesTag = 
            state.filters.tag === 'all' || task.tags.includes(state.filters.tag);

        return matchesSearch && matchesPriority && matchesTag;
    });

    // Column Counters Map
    const counters = { backlog: 0, 'in-progress': 0, review: 0, completed: 0 };

    // 3. Generate DOM Cards & Inject
    filteredTasks.forEach(task => {
        if (columns[task.status]) {
            const cardEl = createTaskCard(task);
            columns[task.status].appendChild(cardEl);
            counters[task.status]++;
        }
    });

    // 4. Render Empty Placeholders if Column Empty
    Object.keys(columns).forEach(status => {
        const columnHeaderCount = document.querySelector(`[data-status="${status}"] .column-count`);
        columnHeaderCount.textContent = counters[status];

        if (counters[status] === 0) {
            const placeholder = document.createElement('div');
            placeholder.className = 'empty-placeholder';
            placeholder.innerHTML = `
                <i class="fa-regular fa-folder-open"></i>
                <span>No tasks here</span>
            `;
            columns[status].appendChild(placeholder);
        }
    });

    // 5. Update Stats
    updateStatsWidget();

    // 6. Update Dynamic Tag Filter List
    renderFilterTagsList();

    // 7. Toggle Toolbar "Clear Filters" Button Visibility
    toggleClearFiltersButton();
}

function createTaskCard(task) {
    const card = document.createElement('article');
    card.className = 'task-card';
    card.setAttribute('draggable', 'true');
    card.setAttribute('data-id', task.id);
    card.setAttribute('data-priority', task.priority);

    // Format Date for view
    let dateHTML = '';
    if (task.dueDate) {
        const dueDateObj = new Date(task.dueDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const isOverdue = dueDateObj < today && task.status !== 'completed';
        const formattedDate = dueDateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        
        dateHTML = `
            <div class="due-date ${isOverdue ? 'overdue' : ''}">
                <i class="fa-regular fa-calendar-days"></i>
                <span>${formattedDate}${isOverdue ? ' (Overdue)' : ''}</span>
            </div>
        `;
    }

    // Build Tags HTML
    const tagsHTML = task.tags.map(tag => `<span class="card-tag">${escapeHTML(tag)}</span>`).join('');

    card.innerHTML = `
        <div class="card-header">
            <span class="priority-badge ${task.priority}">${task.priority}</span>
            <div class="card-actions">
                <button class="btn-edit-card" title="Edit details"><i class="fa-regular fa-pen-to-square"></i></button>
                <button class="btn-delete-card" title="Delete task"><i class="fa-regular fa-trash-can"></i></button>
            </div>
        </div>
        <h4>${escapeHTML(task.title)}</h4>
        <p>${escapeHTML(task.description || 'No description provided.')}</p>
        <div class="card-tags">${tagsHTML}</div>
        <div class="card-footer">
            ${dateHTML}
            <div class="drag-handle"><i class="fa-solid fa-grip-vertical"></i></div>
        </div>
    `;

    return card;
}

function updateStatsWidget() {
    const total = state.tasks.length;
    const completed = state.tasks.filter(t => t.status === 'completed').length;
    const active = total - completed;

    statTotal.textContent = total;
    statActive.textContent = active;

    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    statCompleted.textContent = `${percentage}%`;
    progressBarFill.style.width = `${percentage}%`;
}

function renderFilterTagsList() {
    // Extract unique tags
    const allTags = new Set();
    state.tasks.forEach(task => {
        task.tags.forEach(tag => allTags.add(tag));
    });

    const activeTag = state.filters.tag;
    
    // Clear and build list
    filterTagsList.innerHTML = '';
    
    if (allTags.size === 0) {
        filterTagsList.innerHTML = `<span class="text-muted" style="font-size: 0.75rem;">None created yet</span>`;
        return;
    }

    allTags.forEach(tag => {
        const pill = document.createElement('span');
        pill.className = `tag-pill ${tag === activeTag ? 'active' : ''}`;
        pill.textContent = tag;
        pill.setAttribute('data-tag', tag);
        filterTagsList.appendChild(pill);
    });
}

function toggleClearFiltersButton() {
    const isFiltered = 
        state.filters.search !== '' || 
        state.filters.priority !== 'all' || 
        state.filters.tag !== 'all';
    
    if (isFiltered) {
        btnClearFilters.classList.remove('hidden');
    } else {
        btnClearFilters.classList.add('hidden');
    }
}

// Helper to escape HTML tags to avoid XSS injections
function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, 
        tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
}

// ==========================================================================
// 5. TOAST AND NOTIFICATION SUBSYSTEM
// ==========================================================================

function showToast(message, type = 'success', undoAction = null) {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconClass = 'fa-circle-check';
    if (type === 'warning') iconClass = 'fa-triangle-exclamation';
    if (type === 'error') iconClass = 'fa-circle-exclamation';

    const undoButtonHTML = undoAction ? `<button class="btn-undo">Undo</button>` : '';

    toast.innerHTML = `
        <div class="toast-content">
            <i class="fa-solid ${iconClass}"></i>
            <span>${message}</span>
        </div>
        ${undoButtonHTML}
    `;

    toastContainer.appendChild(toast);

    // Bind undo button if exists
    if (undoAction) {
        const btnUndo = toast.querySelector('.btn-undo');
        btnUndo.addEventListener('click', () => {
            undoAction();
            toast.remove();
        });
    }

    // Auto removal
    setTimeout(() => {
        toast.classList.add('fadeOut');
        toast.addEventListener('animationend', () => toast.remove());
    }, 4000);
}

// ==========================================================================
// 6. CORE EVENT HANDLERS (EVENT DELEGATION)
// ==========================================================================

function setupEventListeners() {
    // --- 6.1 BOARD CRUD & INTERACTIONS (DELEGATED) ---
    boardGrid.addEventListener('click', (e) => {
        const target = e.target;

        // Click Edit Button
        const btnEdit = target.closest('.btn-edit-card');
        if (btnEdit) {
            const card = btnEdit.closest('.task-card');
            const taskId = card.getAttribute('data-id');
            openTaskModal(taskId);
            return;
        }

        // Click Delete Button
        const btnDelete = target.closest('.btn-delete-card');
        if (btnDelete) {
            const card = btnDelete.closest('.task-card');
            const taskId = card.getAttribute('data-id');
            deleteTask(taskId);
            return;
        }
    });

    // --- 6.2 DRAG & DROP EVENT DELEGATION ---
    let draggedCardId = null;

    // Drag Start (Delegated to Grid Container)
    boardGrid.addEventListener('dragstart', (e) => {
        const card = e.target.closest('.task-card');
        if (!card) return;

        draggedCardId = card.getAttribute('data-id');
        card.classList.add('dragging');
        
        // Setup Drag shadow effect data transfer
        e.dataTransfer.setData('text/plain', draggedCardId);
        e.dataTransfer.effectAllowed = 'move';
    });

    // Drag End (Delegated to Grid Container)
    boardGrid.addEventListener('dragend', (e) => {
        const card = e.target.closest('.task-card');
        if (card) {
            card.classList.remove('dragging');
        }
        
        // Remove highlighting from all columns
        document.querySelectorAll('.board-column').forEach(col => {
            col.classList.remove('drag-over');
        });
        
        draggedCardId = null;
    });

    // Drag Over Drop Target Columns
    document.querySelectorAll('.column-body.drag-zone').forEach(zone => {
        const column = zone.closest('.board-column');

        zone.addEventListener('dragover', (e) => {
            e.preventDefault(); // Required to allow drop action
            e.dataTransfer.dropEffect = 'move';
            
            if (column) {
                column.classList.add('drag-over');
            }
        });

        zone.addEventListener('dragleave', () => {
            if (column) {
                column.classList.remove('drag-over');
            }
        });

        zone.addEventListener('drop', (e) => {
            e.preventDefault();
            if (column) {
                column.classList.remove('drag-over');
            }

            const taskId = e.dataTransfer.getData('text/plain') || draggedCardId;
            const newStatus = column.getAttribute('data-status');
            
            if (taskId && newStatus) {
                moveTaskStatus(taskId, newStatus);
            }
        });
    });

    // --- 6.3 TOOLBAR FILTERS & SEARCH ---
    // Search Box Listener
    searchInput.addEventListener('input', (e) => {
        state.filters.search = e.target.value;
        
        if (state.filters.search.length > 0) {
            btnClearSearch.classList.remove('hidden');
        } else {
            btnClearSearch.classList.add('hidden');
        }
        
        renderBoard();
    });

    // Clear Search Input Button
    btnClearSearch.addEventListener('click', () => {
        searchInput.value = '';
        state.filters.search = '';
        btnClearSearch.classList.add('hidden');
        renderBoard();
    });

    // Priority Change Selector
    filterPriority.addEventListener('change', (e) => {
        state.filters.priority = e.target.value;
        renderBoard();
    });

    // Tag Filter Pills Selector (Delegated Click)
    filterTagsList.addEventListener('click', (e) => {
        const pill = e.target.closest('.tag-pill');
        if (!pill) return;

        const selectedTag = pill.getAttribute('data-tag');
        
        if (state.filters.tag === selectedTag) {
            // Already active, toggle off
            state.filters.tag = 'all';
        } else {
            state.filters.tag = selectedTag;
        }
        
        renderBoard();
    });

    // Clear All Filters Toolbar Button
    btnClearFilters.addEventListener('click', () => {
        searchInput.value = '';
        filterPriority.value = 'all';
        
        state.filters.search = '';
        state.filters.priority = 'all';
        state.filters.tag = 'all';
        
        btnClearSearch.classList.add('hidden');
        renderBoard();
    });

    // --- 6.4 RESET BOARD ---
    btnReset.addEventListener('click', () => {
        if (confirm('Are you sure you want to reset the board? This will restore the initial demonstration tasks.')) {
            state.tasks = JSON.parse(JSON.stringify(DEFAULT_TASKS));
            saveTasks();
            
            // Clear current filters
            state.filters.search = '';
            state.filters.priority = 'all';
            state.filters.tag = 'all';
            searchInput.value = '';
            filterPriority.value = 'all';
            
            renderBoard();
            showToast('Board successfully reset to default demo layout!', 'success');
        }
    });

    // --- 6.5 MODAL SYSTEM LOGIC ---
    
    // Open Modal for New Task (Header Button)
    btnAddTaskHeader.addEventListener('click', () => {
        openTaskModal();
    });

    // Open Modal for New Task inside specific column (Column headers "+")
    document.addEventListener('click', (e) => {
        const addColBtn = e.target.closest('.btn-add-in-column');
        if (addColBtn) {
            const defaultStatus = addColBtn.getAttribute('data-status');
            openTaskModal(null, defaultStatus);
        }
    });

    // Close Modal Event bindings
    btnCloseModal.addEventListener('click', closeTaskModal);
    btnCancelModal.addEventListener('click', closeTaskModal);
    
    // Close modal by clicking backdrop overlay
    taskModal.addEventListener('click', (e) => {
        if (e.target === taskModal) {
            closeTaskModal();
        }
    });

    // Tag chip addition within Form Modal
    taskTagRawInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault(); // Stop form submission
            
            const rawValue = taskTagRawInput.value.trim().replace(/,/g, '');
            if (rawValue && !state.modalTags.includes(rawValue)) {
                if (state.modalTags.length >= 5) {
                    showToast('Maximum of 5 tags allowed per task', 'warning');
                    return;
                }
                state.modalTags.push(rawValue);
                renderModalTags();
                taskTagRawInput.value = '';
            }
        }
    });

    // Remove tag chip within Form Modal (Delegated Click)
    modalTagsList.addEventListener('click', (e) => {
        const removeIcon = e.target.closest('.fa-xmark');
        if (removeIcon) {
            const chip = removeIcon.closest('.modal-tag-chip');
            const tagVal = chip.getAttribute('data-tag');
            state.modalTags = state.modalTags.filter(t => t !== tagVal);
            renderModalTags();
        }
    });

    // Form Submit Event Handler
    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        saveFormTask();
    });
}

// ==========================================================================
// 7. TASK MUTATION ACTIONS (CRUD WRAPPERS)
// ==========================================================================

function moveTaskStatus(taskId, newStatus) {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    if (task.status !== newStatus) {
        const oldStatus = task.status;
        task.status = newStatus;
        saveTasks();
        renderBoard();
        
        // Show status change toast
        const statusLabels = {
            'backlog': 'Backlog',
            'in-progress': 'In Progress',
            'review': 'Review',
            'completed': 'Completed'
        };
        showToast(`Moved "${task.title}" to ${statusLabels[newStatus]}`, 'success');
    }
}

function openTaskModal(taskId = null, defaultStatus = 'backlog') {
    taskForm.reset();
    state.modalTags = [];
    modalTagsList.innerHTML = '';
    
    const idInput = document.getElementById('task-id');
    const titleInput = document.getElementById('task-input-title');
    const descInput = document.getElementById('task-input-desc');
    const statusSelect = document.getElementById('task-input-status');
    const prioritySelect = document.getElementById('task-input-priority');
    const dateInput = document.getElementById('task-input-date');

    if (taskId) {
        // Edit mode
        const task = state.tasks.find(t => t.id === taskId);
        if (!task) return;

        modalTitle.textContent = 'Edit Task Details';
        idInput.value = task.id;
        titleInput.value = task.title;
        descInput.value = task.description;
        statusSelect.value = task.status;
        prioritySelect.value = task.priority;
        dateInput.value = task.dueDate || '';
        
        state.modalTags = [...task.tags];
        renderModalTags();
    } else {
        // Create mode
        modalTitle.textContent = 'Create New Task';
        idInput.value = '';
        statusSelect.value = defaultStatus;
        prioritySelect.value = 'medium';
        
        // Set today's date + 3 days as default due date for convenience
        const defaultDate = new Date();
        defaultDate.setDate(defaultDate.getDate() + 3);
        dateInput.value = defaultDate.toISOString().split('T')[0];
    }

    // Display modal backdrop
    taskModal.classList.remove('hidden');
    titleInput.focus();
}

function closeTaskModal() {
    taskModal.classList.add('hidden');
    taskForm.reset();
}

function renderModalTags() {
    modalTagsList.innerHTML = '';
    state.modalTags.forEach(tag => {
        const chip = document.createElement('span');
        chip.className = 'modal-tag-chip';
        chip.setAttribute('data-tag', tag);
        chip.innerHTML = `
            <span>${escapeHTML(tag)}</span>
            <i class="fa-solid fa-xmark" title="Remove tag"></i>
        `;
        modalTagsList.appendChild(chip);
    });
}

function saveFormTask() {
    const idInput = document.getElementById('task-id').value;
    const titleInput = document.getElementById('task-input-title').value.trim();
    const descInput = document.getElementById('task-input-desc').value.trim();
    const statusSelect = document.getElementById('task-input-status').value;
    const prioritySelect = document.getElementById('task-input-priority').value;
    const dateInput = document.getElementById('task-input-date').value;

    if (!titleInput) {
        showToast('Task title is required', 'error');
        return;
    }

    if (idInput) {
        // Update Action
        const taskIndex = state.tasks.findIndex(t => t.id === idInput);
        if (taskIndex !== -1) {
            state.tasks[taskIndex] = {
                ...state.tasks[taskIndex],
                title: titleInput,
                description: descInput,
                status: statusSelect,
                priority: prioritySelect,
                tags: [...state.modalTags],
                dueDate: dateInput
            };
            showToast('Task details updated successfully!', 'success');
        }
    } else {
        // Create Action
        const newTask = {
            id: 'task-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
            title: titleInput,
            description: descInput,
            status: statusSelect,
            priority: prioritySelect,
            tags: [...state.modalTags],
            dueDate: dateInput,
            createdAt: Date.now()
        };
        state.tasks.push(newTask);
        showToast(`Task "${titleInput}" created!`, 'success');
    }

    saveTasks();
    closeTaskModal();
    renderBoard();
}

function deleteTask(taskId) {
    const taskIndex = state.tasks.findIndex(t => t.id === taskId);
    if (taskIndex === -1) return;

    const taskToDelete = state.tasks[taskIndex];
    
    // Store backup for restoration
    const backupTask = { ...taskToDelete };
    const backupIndex = taskIndex;

    // Delete
    state.tasks.splice(taskIndex, 1);
    saveTasks();
    renderBoard();

    // Trigger Toast with functional Undo callback
    showToast(`Deleted task "${backupTask.title}"`, 'warning', () => {
        // Restore Task
        state.tasks.splice(backupIndex, 0, backupTask);
        saveTasks();
        renderBoard();
        showToast(`Restored task "${backupTask.title}"`, 'success');
    });
}

// ==========================================================================
// 8. KICKSTART BOARD RUNTIME
// ==========================================================================
document.addEventListener('DOMContentLoaded', init);

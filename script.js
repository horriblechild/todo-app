const todoInput = document.getElementById('todoInput');
const addBtn = document.getElementById('addBtn');
const todoList = document.getElementById('todoList');
const themeToggle = document.getElementById('themeToggle');
const appTitle = document.getElementById('appTitle');

let todos = JSON.parse(localStorage.getItem('todos')) || [];

// Theme Management
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);
    updateThemeToggleIcon(savedTheme);
}

function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    updateThemeToggleIcon(theme);
}

function updateThemeToggleIcon(theme) {
    themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
}

// Name Personalization (Inline Editing)
function initName() {
    const savedTitle = localStorage.getItem('appTitle');
    if (savedTitle) {
        appTitle.textContent = savedTitle;
    }
}

function updateAppTitle(title) {
    appTitle.textContent = title || 'My Todo App';
}

function startEditingTitle() {
    appTitle.classList.add('editing');
    appTitle.contentEditable = 'true';
    appTitle.focus();
    
    // Select all text
    const range = document.createRange();
    range.selectNodeContents(appTitle);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
}

function finishEditingTitle() {
    appTitle.classList.remove('editing');
    appTitle.contentEditable = 'false';
    
    let title = appTitle.textContent.trim();
    
    if (title) {
        localStorage.setItem('appTitle', title);
    } else {
        localStorage.removeItem('appTitle');
        updateAppTitle('');
    }
}


function loadTodos() {
    if (!Array.isArray(todos)) {
        todos = [];
    }

    todos = todos.map((todo) => {
        if (typeof todo === 'string') {
            return {
                text: todo,
                completed: false,
                createdAt: Date.now(),
            };
        }

        return {
            text: todo.text || '',
            completed: !!todo.completed,
            createdAt: todo.createdAt || Date.now(),
        };
    });
}

function saveTodos() {
    localStorage.setItem('todos', JSON.stringify(todos));
}

function getAgeLabel(createdAt) {
    const diffMs = Date.now() - createdAt;
    const diffMinutes = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 0) {
        return diffDays === 1 ? '1 day ago' : `${diffDays} days ago`;
    }

    if (diffHours > 0) {
        return diffHours === 1 ? '1 hour ago' : `${diffHours} hours ago`;
    }

    if (diffMinutes > 0) {
        return diffMinutes === 1 ? '1 minute ago' : `${diffMinutes} minutes ago`;
    }

    return 'Just now';
}

function formatCreatedAt(createdAt) {
    const date = new Date(createdAt);
    return date.toLocaleString([], {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
}

function updateAppTime() {
    const appTime = document.getElementById('appTime');
    if (!appTime) {
        return;
    }

    const now = new Date();
    appTime.textContent = now.toLocaleString([], {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
    });
}

function renderTodos() {
    todoList.innerHTML = '';

    if (todos.length === 0) {
        todoList.innerHTML = '<li class="empty-state">No todos yet. Add one to get started!</li>';
        return;
    }

    todos.forEach((todo, index) => {
        const li = document.createElement('li');
        li.className = 'todo-item';
        li.draggable = true;
        li.dataset.index = index;
        if (todo.completed) {
            li.classList.add('completed');
        }

        li.addEventListener('dragstart', (event) => {
            event.dataTransfer.setData('text/plain', index.toString());
            event.dataTransfer.effectAllowed = 'move';
            li.classList.add('dragging');
        });

        li.addEventListener('dragover', (event) => {
            event.preventDefault();
            event.dataTransfer.dropEffect = 'move';
            li.classList.add('drag-over');
        });

        li.addEventListener('dragleave', () => {
            li.classList.remove('drag-over');
        });

        li.addEventListener('drop', (event) => {
            event.preventDefault();
            li.classList.remove('drag-over');
            const fromIndex = Number(event.dataTransfer.getData('text/plain'));
            const toIndex = Number(li.dataset.index);
            moveTodo(fromIndex, toIndex);
        });

        li.addEventListener('dragend', () => {
            document.querySelectorAll('.todo-item').forEach((item) => {
                item.classList.remove('dragging', 'drag-over');
            });
        });

        const indexLabel = document.createElement('span');
        indexLabel.className = 'todo-index';
        indexLabel.textContent = `${index + 1}.`;

        const todoText = document.createElement('span');
        todoText.className = 'todo-text';
        todoText.innerHTML = escapeHtml(todo.text);
        todoText.addEventListener('click', () => toggleComplete(index));

        const meta = document.createElement('div');
        meta.className = 'todo-meta';

        const age = document.createElement('span');
        age.className = 'todo-age';
        age.textContent = getAgeLabel(todo.createdAt);

        const createdAt = document.createElement('span');
        createdAt.className = 'todo-added';
        createdAt.textContent = formatCreatedAt(todo.createdAt);

        meta.appendChild(age);
        meta.appendChild(createdAt);

        const rightSide = document.createElement('div');
        rightSide.className = 'todo-right';
        rightSide.appendChild(meta);

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'delete-btn';
        deleteBtn.textContent = 'Delete';
        deleteBtn.addEventListener('click', () => deleteTodo(index));
        rightSide.appendChild(deleteBtn);

        li.appendChild(indexLabel);
        li.appendChild(todoText);
        li.appendChild(rightSide);
        todoList.appendChild(li);
    });
}

function addTodo() {
    const text = todoInput.value.trim();

    if (text === '') {
        alert('Please enter a todo!');
        return;
    }

    todos.push({
        text,
        completed: false,
        createdAt: Date.now(),
    });

    saveTodos();
    renderTodos();
    todoInput.value = '';
    todoInput.focus();
}

function deleteTodo(index) {
    todos.splice(index, 1);
    saveTodos();
    renderTodos();
}

function moveTodo(fromIndex, toIndex) {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= todos.length || toIndex >= todos.length) {
        return;
    }

    const [moved] = todos.splice(fromIndex, 1);
    todos.splice(toIndex, 0, moved);
    saveTodos();
    renderTodos();
}

function toggleComplete(index) {
    todos[index].completed = !todos[index].completed;
    saveTodos();
    renderTodos();
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

addBtn.addEventListener('click', addTodo);

todoInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        addTodo();
    }
});

loadTodos();
renderTodos();
updateAppTime();
initTheme();
initName();
setInterval(renderTodos, 60000);
setInterval(updateAppTime, 1000);

// Event listeners for theme and name
themeToggle.addEventListener('click', toggleTheme);

// Title editing listeners
appTitle.addEventListener('click', startEditingTitle);
appTitle.addEventListener('blur', finishEditingTitle, true);
appTitle.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        finishEditingTitle();
    }
});
appTitle.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        e.preventDefault();
        initName();
    }
});

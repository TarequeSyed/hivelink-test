// @hivelink DEC-001@1
(function () {
  "use strict";

  const STORAGE_KEY = "hivelink_todo_items_v1";

  function loadTodos() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveTodos(todos) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  function initTodoApp() {
    const form = document.getElementById("todo-form");
    const input = document.getElementById("todo-input");
    const list = document.getElementById("todo-list");
    const countEl = document.getElementById("todo-count");
    const clearBtn = document.getElementById("todo-clear-completed");
    const filterButtons = Array.from(document.querySelectorAll("[data-filter]"));

    if (!form || !input || !list) {
      return;
    }

    let todos = loadTodos();
    let currentFilter = "all";

    function createId() {
      return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }

    function getFilteredTodos() {
      if (currentFilter === "active") {
        return todos.filter((t) => !t.completed);
      }
      if (currentFilter === "completed") {
        return todos.filter((t) => t.completed);
      }
      return todos;
    }

    function updateFilterButtons() {
      for (const btn of filterButtons) {
        const isActive = btn.getAttribute("data-filter") === currentFilter;
        btn.classList.toggle("active", isActive);
        btn.setAttribute("aria-pressed", String(isActive));
      }
    }

    function render() {
      const visible = getFilteredTodos();
      list.innerHTML = "";

      for (const todo of visible) {
        const li = document.createElement("li");
        li.className = todo.completed ? "todo-item completed" : "todo-item";
        li.dataset.id = todo.id;

        const toggle = document.createElement("input");
        toggle.type = "checkbox";
        toggle.className = "todo-toggle";
        toggle.checked = Boolean(todo.completed);
        toggle.setAttribute("aria-label", `Mark "${todo.text}" as ${todo.completed ? "active" : "completed"}`);

        const text = document.createElement("span");
        text.className = "todo-text";
        text.textContent = todo.text;

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "todo-delete";
        delBtn.setAttribute("aria-label", `Delete "${todo.text}"`);
        delBtn.textContent = "×";

        li.appendChild(toggle);
        li.appendChild(text);
        li.appendChild(delBtn);
        list.appendChild(li);
      }

      const activeCount = todos.filter((t) => !t.completed).length;
      if (countEl) {
        countEl.textContent = `${activeCount} ${activeCount === 1 ? "item" : "items"} left`;
      }

      if (clearBtn) {
        const hasCompleted = todos.some((t) => t.completed);
        clearBtn.disabled = !hasCompleted;
      }

      updateFilterButtons();
      saveTodos(todos);
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const text = input.value.trim();
      if (!text) return;

      todos.push({
        id: createId(),
        text,
        completed: false,
      });

      input.value = "";
      input.focus();
      render();
    });

    list.addEventListener("change", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || !target.classList.contains("todo-toggle")) {
        return;
      }
      const item = target.closest(".todo-item");
      if (!item) return;
      const id = item.getAttribute("data-id");
      todos = todos.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t));
      render();
    });

    list.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;

      if (target.classList.contains("todo-delete")) {
        const item = target.closest(".todo-item");
        if (!item) return;
        const id = item.getAttribute("data-id");
        todos = todos.filter((t) => t.id !== id);
        render();
      }
    });

    for (const btn of filterButtons) {
      btn.addEventListener("click", () => {
        const filter = btn.getAttribute("data-filter");
        if (filter === "all" || filter === "active" || filter === "completed") {
          currentFilter = filter;
          render();
        }
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        todos = todos.filter((t) => !t.completed);
        render();
      });
    }

    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initTodoApp);
  } else {
    initTodoApp();
  }
})();

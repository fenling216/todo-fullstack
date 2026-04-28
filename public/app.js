const form = document.querySelector('#todo-form');
const input = document.querySelector('#todo-input');
const list = document.querySelector('#todo-list');
const message = document.querySelector('#message');
const count = document.querySelector('#todo-count');
const clearCompletedButton = document.querySelector('#clear-completed');

async function request(url, options) {
  const response = await fetch(url, options);

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || '请求失败');
  }

  return response.json();
}

function showMessage(text) {
  message.textContent = text;
}

function renderTodos(todos) {
  list.innerHTML = '';
  count.textContent = `${todos.length} 个任务`;

  if (todos.length === 0) {
    const emptyItem = document.createElement('li');
    emptyItem.className = 'todo-item';
    emptyItem.textContent = '暂无任务';
    list.appendChild(emptyItem);
    return;
  }

  todos.forEach((todo) => {
    const item = document.createElement('li');
    item.className = todo.completed ? 'todo-item completed' : 'todo-item';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = todo.completed;
    checkbox.addEventListener('change', () => updateTodo(todo.id, checkbox.checked));

    const content = document.createElement('span');
    content.className = 'todo-content';
    content.textContent = todo.content;

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'delete-button';
    deleteButton.textContent = '×';
    deleteButton.addEventListener('click', () => deleteTodo(todo.id));

    item.append(checkbox, content, deleteButton);
    list.appendChild(item);
  });
}

async function loadTodos() {
  try {
    showMessage('');
    const todos = await request('/api/todos');
    renderTodos(todos);
  } catch (error) {
    showMessage(error.message);
  }
}

async function addTodo(content) {
  try {
    await request('/api/todos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ content })
    });

    input.value = '';
    await loadTodos();
  } catch (error) {
    showMessage(error.message);
  }
}

async function updateTodo(id, completed) {
  try {
    await request(`/api/todos/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ completed })
    });

    await loadTodos();
  } catch (error) {
    showMessage(error.message);
  }
}

async function deleteTodo(id) {
  try {
    await request(`/api/todos/${id}`, {
      method: 'DELETE'
    });

    await loadTodos();
  } catch (error) {
    showMessage(error.message);
  }
}

async function clearCompletedTodos() {
  try {
    await request('/api/todos/completed', {
      method: 'DELETE'
    });

    await loadTodos();
  } catch (error) {
    showMessage(error.message);
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const content = input.value.trim();
  if (!content) {
    showMessage('请输入任务内容');
    return;
  }

  addTodo(content);
});

clearCompletedButton.addEventListener('click', clearCompletedTodos);

loadTodos();

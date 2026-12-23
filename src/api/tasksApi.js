const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
const TASKS_URL = `${API_BASE}/tasks`;

function normalizeFromApi(task) {
  return {
    ...task,
    description: task.description || "",
    status: task.status === "Completed" ? "Completed" : "Inprogress",
    important: Boolean(task.important),
    category: task.category || "",
    dueDate: task.dueDate || "",
    dueTime: task.dueTime ? String(task.dueTime).slice(0, 5) : "",
    notified: Boolean(task.notified),
    completedAt: task.completedAt || null,
    createdAt: task.createdAt || null,
    updatedAt: task.updatedAt || null,
    deleted: Boolean(task.deleted),
    deletedAt: task.deletedAt || null,
    subtasks: Array.isArray(task.subtasks)
      ? task.subtasks.map((s) => ({
          id: s.id,
          title: s.title || "",
          done: Boolean(s.done),
          position: typeof s.position === "number" ? s.position : 0,
        }))
      : [],
  };
}

function toApiPayload(task) {
  return {
    title: task.title?.trim() || "",
    description: task.description?.trim() || "",
    status: task.status === "Completed" ? "Completed" : "Inprogress",
    important: task.important === "Yes" || task.important === true,
    category: task.category?.trim() || null,
    dueDate: task.dueDate ? task.dueDate : null,
    dueTime: task.dueTime ? String(task.dueTime).slice(0, 5) : null,
    notified: Boolean(task.notified),
  };
}

async function request(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (data?.message) message = data.message;
    } catch {
      // Non-JSON error body
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export async function fetchTasks(params = {}) {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (typeof params.important === "boolean") query.set("important", String(params.important));
  if (params.category) query.set("category", params.category);
  if (params.search) query.set("search", params.search);

  const qs = query.toString();
  const data = await request(qs ? `${TASKS_URL}?${qs}` : TASKS_URL);
  return Array.isArray(data) ? data.map(normalizeFromApi) : [];
}

export async function fetchCategories() {
  const data = await request(`${TASKS_URL}/categories`);
  return Array.isArray(data) ? data : [];
}

export async function createTask(task) {
  const created = await request(TASKS_URL, {
    method: "POST",
    body: JSON.stringify(toApiPayload(task)),
  });
  return normalizeFromApi(created);
}

export async function updateTask(id, task) {
  const updated = await request(`${TASKS_URL}/${id}`, {
    method: "PUT",
    body: JSON.stringify(toApiPayload(task)),
  });
  return normalizeFromApi(updated);
}

export async function toggleTaskComplete(id) {
  const updated = await request(`${TASKS_URL}/${id}/toggle-complete`, {
    method: "PATCH",
  });
  return normalizeFromApi(updated);
}

export async function toggleTaskImportant(id) {
  const updated = await request(`${TASKS_URL}/${id}/toggle-important`, {
    method: "PATCH",
  });
  return normalizeFromApi(updated);
}

export async function markTaskNotified(id) {
  const updated = await request(`${TASKS_URL}/${id}/mark-notified`, {
    method: "PATCH",
  });
  return normalizeFromApi(updated);
}

export async function deleteTask(id) {
  const trashed = await request(`${TASKS_URL}/${id}`, {
    method: "DELETE",
  });
  return trashed ? normalizeFromApi(trashed) : null;
}

export async function clearCompletedTasks() {
  await request(`${TASKS_URL}/completed`, {
    method: "DELETE",
  });
}

export async function fetchTrashTasks() {
  const data = await request(`${TASKS_URL}/trash`);
  return Array.isArray(data) ? data.map(normalizeFromApi) : [];
}

export async function restoreTask(id) {
  const restored = await request(`${TASKS_URL}/${id}/restore`, {
    method: "PATCH",
  });
  return normalizeFromApi(restored);
}

export async function restoreAllTrash() {
  await request(`${TASKS_URL}/trash/restore-all`, {
    method: "PATCH",
  });
}

export async function permanentlyDeleteTask(id) {
  await request(`${TASKS_URL}/${id}/permanent`, {
    method: "DELETE",
  });
}

export async function emptyTrash() {
  await request(`${TASKS_URL}/trash`, {
    method: "DELETE",
  });
}

export async function parseTaskWithAi({
  text,
  currentDateTime,
  timeZone,
  categories,
}) {
  return request(`${API_BASE}/ai/parse-task`, {
    method: "POST",
    body: JSON.stringify({
      text,
      currentDateTime,
      timeZone,
      categories,
    }),
  });
}

export async function duplicateTask(id) {
  const copy = await request(`${TASKS_URL}/${id}/duplicate`, {
    method: "POST",
  });
  return normalizeFromApi(copy);
}

export async function breakDownTaskWithAi(id) {
  return request(`${API_BASE}/ai/tasks/${id}/breakdown`, {
    method: "POST",
  });
}

export async function addSubtask(taskId, title) {
  return request(`${TASKS_URL}/${taskId}/subtasks`, {
    method: "POST",
    body: JSON.stringify({ title }),
  });
}

export async function saveSubtasks(taskId, titles, mode = "replace") {
  return request(`${TASKS_URL}/${taskId}/subtasks?mode=${encodeURIComponent(mode)}`, {
    method: "PUT",
    body: JSON.stringify({ titles }),
  });
}

export async function updateSubtask(taskId, subtaskId, patch) {
  return request(`${TASKS_URL}/${taskId}/subtasks/${subtaskId}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export async function deleteSubtask(taskId, subtaskId) {
  await request(`${TASKS_URL}/${taskId}/subtasks/${subtaskId}`, {
    method: "DELETE",
  });
}

export async function planMyDayWithAi({ currentDateTime, timeZone }) {
  return request(`${API_BASE}/ai/plan-day`, {
    method: "POST",
    body: JSON.stringify({
      currentDateTime,
      timeZone,
    }),
  });
}

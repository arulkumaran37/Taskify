export function getTaskDueDateTime(task) {
  if (!task?.dueDate) return null;
  const time = task.dueTime ? String(task.dueTime).slice(0, 5) : "23:59";
  const parsed = new Date(`${task.dueDate}T${time}`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function isTaskOverdue(task, now = new Date()) {
  if (!task || task.status === "Completed") return false;
  const due = getTaskDueDateTime(task);
  if (!due) return false;
  return due < now;
}

export function isTaskDueToday(task, now = new Date()) {
  if (!task || task.status === "Completed" || !task.dueDate) return false;
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return task.dueDate === `${year}-${month}-${day}`;
}

export function isTaskDueNow(task, now = new Date()) {
  if (!task || task.status === "Completed") return false;
  const due = getTaskDueDateTime(task);
  if (!due) return false;
  return due <= now;
}

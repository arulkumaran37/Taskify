import { useState, useMemo } from "react";
import { IoStarOutline, IoPricetagOutline } from "react-icons/io5";
import TaskCard from "../Components/TaskCard/TaskCard.jsx";
import AddTaskPopup from "../Components/AddTaskPopUp/addtaskpopup.jsx";
import {
  getCategoryStyle,
  getUniqueCategories,
} from "../constants/categories.js";

function ImportantTasks({
  tasks,
  searchTerm = "",
  onUpdateTask,
  onDeleteTask,
  onDuplicateTask,
  onToggleComplete,
  onToggleImportant,
  breakingDownTaskId,
  onBreakDownTask,
  onToggleSubtask,
  onAddSubtask,
  onRenameSubtask,
  onDeleteSubtask,
}) {
  const [editingTask, setEditingTask] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState("all");

  const baseImportant = useMemo(
    () =>
      tasks.filter(
        (task) => task.important === "Yes" || task.important === true
      ),
    [tasks]
  );

  const categories = useMemo(
    () => getUniqueCategories(baseImportant),
    [baseImportant]
  );

  const query = searchTerm.trim().toLowerCase();
  const importantTasks = baseImportant.filter((task) => {
    const matchesSearch =
      !query ||
      task.title?.toLowerCase().includes(query) ||
      task.description?.toLowerCase().includes(query) ||
      task.category?.toLowerCase().includes(query);

    const matchesCategory =
      categoryFilter === "all" ||
      (task.category || "").trim().toLowerCase() === categoryFilter.toLowerCase();

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Important
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {baseImportant.length === 0
              ? "Star any task to keep it pinned here."
              : `${importantTasks.length} important ${
                  importantTasks.length === 1 ? "task" : "tasks"
                }.`}
          </p>
        </div>
      </div>

      {categories.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 uppercase tracking-wider mr-1 shrink-0">
            <IoPricetagOutline className="text-xs" />
            Category
          </span>
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap border transition-all ${
              categoryFilter === "all"
                ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                : "bg-white text-slate-600 border-slate-200/80 hover:bg-slate-50"
            }`}
          >
            All categories
          </button>
          {categories.map((cat) => {
            const isActive =
              categoryFilter.toLowerCase() === cat.toLowerCase();
            const style = getCategoryStyle(cat);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(isActive ? "all" : cat)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap border transition-all ${
                  isActive
                    ? style.activeChip
                    : "bg-white text-slate-600 border-slate-200/80 hover:bg-slate-50"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isActive ? "bg-white" : style.dot
                  }`}
                />
                {cat}
              </button>
            );
          })}
        </div>
      )}

      {importantTasks.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/80 px-6 py-16 text-center">
          <div className="mx-auto w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center mb-3">
            <IoStarOutline className="text-2xl text-amber-500" />
          </div>
          <h3 className="text-sm font-semibold text-slate-900">
            No important tasks
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
            {searchTerm
              ? `No important tasks match "${searchTerm}".`
              : categoryFilter !== "all"
              ? `No important tasks in "${categoryFilter}".`
              : "Click the star icon on any task to highlight it here."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {importantTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onEdit={setEditingTask}
              onDelete={onDeleteTask}
              onDuplicate={onDuplicateTask}
              onToggleComplete={onToggleComplete}
              onToggleImportant={onToggleImportant}
              onBreakDown={onBreakDownTask}
              breakingDown={breakingDownTaskId === task.id}
              onToggleSubtask={onToggleSubtask}
              onAddSubtask={onAddSubtask}
              onRenameSubtask={onRenameSubtask}
              onDeleteSubtask={onDeleteSubtask}
            />
          ))}
        </div>
      )}

      {editingTask && (
        <AddTaskPopup
          taskToEdit={editingTask}
          onClose={() => setEditingTask(null)}
          onTaskCreate={async (updated) => {
            return onUpdateTask?.({ ...updated, id: editingTask.id });
          }}
        />
      )}
    </div>
  );
}

export default ImportantTasks;

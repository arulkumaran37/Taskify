import { useState, useMemo } from "react";
import {
  IoCheckmarkDoneOutline,
  IoTrashOutline,
  IoPricetagOutline,
} from "react-icons/io5";
import TaskCard from "../Components/TaskCard/TaskCard.jsx";
import AddTaskPopup from "../Components/AddTaskPopUp/addtaskpopup.jsx";
import {
  getCategoryStyle,
  getUniqueCategories,
} from "../constants/categories.js";

const CompletedTasks = ({
  tasks,
  searchTerm = "",
  onUpdateTask,
  onDeleteTask,
  onDuplicateTask,
  onToggleComplete,
  onToggleImportant,
  onClearCompleted,
  breakingDownTaskId,
  onBreakDownTask,
  onToggleSubtask,
  onAddSubtask,
  onRenameSubtask,
  onDeleteSubtask,
}) => {
  const [editingTask, setEditingTask] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState("all");

  const baseCompleted = useMemo(
    () => tasks.filter((task) => task.status === "Completed"),
    [tasks]
  );

  const categories = useMemo(
    () => getUniqueCategories(baseCompleted),
    [baseCompleted]
  );

  const query = searchTerm.trim().toLowerCase();
  const completedTasks = baseCompleted.filter((task) => {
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

  const handleClearCompleted = () => {
    onClearCompleted?.();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Completed
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {baseCompleted.length === 0
              ? "Finished tasks will show up here."
              : `${completedTasks.length} completed ${
                  completedTasks.length === 1 ? "task" : "tasks"
                }.`}
          </p>
        </div>

        {baseCompleted.length > 0 && (
          <button
            type="button"
            onClick={handleClearCompleted}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-white border border-slate-200 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 text-slate-600 text-xs font-medium transition-colors self-start sm:self-auto"
          >
            <IoTrashOutline className="text-sm" />
            Clear completed
          </button>
        )}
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

      {completedTasks.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/80 px-6 py-16 text-center">
          <div className="mx-auto w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center mb-3">
            <IoCheckmarkDoneOutline className="text-2xl text-emerald-500" />
          </div>
          <h3 className="text-sm font-semibold text-slate-900">
            No completed tasks yet
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
            {searchTerm
              ? `No completed tasks match "${searchTerm}".`
              : categoryFilter !== "all"
              ? `No completed tasks in "${categoryFilter}".`
              : "Check off tasks as you finish them to track your progress."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {completedTasks.map((task) => (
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
};

export default CompletedTasks;

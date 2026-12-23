import { useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import {
  IoClipboardOutline,
  IoAddOutline,
  IoSwapVerticalOutline,
  IoPricetagOutline,
} from "react-icons/io5";
import AddTaskPopup from "../Components/AddTaskPopUp/addtaskpopup.jsx";
import TaskCard from "../Components/TaskCard/TaskCard.jsx";
import {
  getCategoryStyle,
  getUniqueCategories,
} from "../constants/categories.js";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "inprogress", label: "In progress" },
  { id: "important", label: "Important" },
  { id: "completed", label: "Completed" },
];

const AllTasks = ({
  tasks,
  searchTerm = "",
  onCreateTask,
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
  embedded = false,
  activeFilter,
  onFilterChange,
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [localFilter, setLocalFilter] = useState("all");
  const [localCategory, setLocalCategory] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [currentTask, setCurrentTask] = useState(null);

  const filter = activeFilter ?? localFilter;
  const setFilter = onFilterChange ?? setLocalFilter;

  const urlCategory = !embedded ? searchParams.get("category") || "all" : null;
  const categoryFilter = urlCategory ?? localCategory;

  const setCategoryFilter = (cat) => {
    if (!embedded) {
      const next = new URLSearchParams(searchParams);
      if (cat === "all") {
        next.delete("category");
      } else {
        next.set("category", cat);
      }
      setSearchParams(next, { replace: true });
    } else {
      setLocalCategory(cat);
    }
  };

  const categories = useMemo(() => getUniqueCategories(tasks), [tasks]);

  const handleEdit = (task) => {
    setCurrentTask(task);
    setIsPopupOpen(true);
  };

  const handleOpenCreate = () => {
    setCurrentTask(null);
    setIsPopupOpen(true);
  };

  const handleClosePopup = () => {
    setIsPopupOpen(false);
    setCurrentTask(null);
  };

  const handleSaveTask = async (taskData) => {
    if (currentTask) {
      return onUpdateTask?.({ ...taskData, id: currentTask.id });
    }
    return onCreateTask?.(taskData);
  };

  const filteredTasks = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    const catQuery = categoryFilter.toLowerCase();

    const matched = tasks.filter((task) => {
      const matchesSearch =
        !query ||
        task.title?.toLowerCase().includes(query) ||
        task.description?.toLowerCase().includes(query) ||
        task.category?.toLowerCase().includes(query);

      if (!matchesSearch) return false;

      if (catQuery !== "all") {
        if ((task.category || "").trim().toLowerCase() !== catQuery) {
          return false;
        }
      }

      if (filter === "completed") return task.status === "Completed";
      if (filter === "inprogress") return task.status !== "Completed";
      if (filter === "important")
        return task.important === "Yes" || task.important === true;
      return true;
    });

    if (sortBy === "dueDate") {
      return [...matched].sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        const aTime = new Date(`${a.dueDate}T${a.dueTime || "23:59"}`).getTime();
        const bTime = new Date(`${b.dueDate}T${b.dueTime || "23:59"}`).getTime();
        return aTime - bTime;
      });
    }

    return matched;
  }, [tasks, searchTerm, filter, categoryFilter, sortBy]);

  const hasActiveFilter = filter !== "all" || categoryFilter !== "all";

  return (
    <section className="space-y-4">
      {!embedded && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-2">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
              All tasks
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              View and filter all your tasks.
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-xs transition-colors self-start sm:self-auto"
          >
            <IoAddOutline className="text-lg" />
            New task
          </button>
        </div>
      )}

      {/* Toolbar: status pills + sort */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {FILTERS.map((item) => {
            const isActive = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all border ${
                  isActive
                    ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                    : "bg-white text-slate-600 border-slate-200/80 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2">
          <span className="text-xs text-slate-500 tabular-nums">
            {filteredTasks.length}{" "}
            {filteredTasks.length === 1 ? "task" : "tasks"}
          </span>
          <button
            type="button"
            onClick={() =>
              setSortBy((prev) => (prev === "newest" ? "dueDate" : "newest"))
            }
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-white border border-slate-200/80 hover:bg-slate-50 text-xs font-medium text-slate-600 transition-colors"
          >
            <IoSwapVerticalOutline className="text-slate-400" />
            {sortBy === "newest" ? "Newest" : "By due date"}
          </button>
        </div>
      </div>

      {/* Category filter row */}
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

      {/* Task grid / Empty state */}
      {filteredTasks.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/80 px-6 py-16 text-center">
          <div className="mx-auto w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-3">
            <IoClipboardOutline className="text-2xl text-slate-400" />
          </div>
          <h3 className="text-sm font-semibold text-slate-900">
            No tasks found
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
            {searchTerm
              ? `No tasks match "${searchTerm}". Try a different keyword.`
              : hasActiveFilter
              ? "No tasks match the selected filters."
              : "Create your first task to start organizing your day."}
          </p>
          {!searchTerm && hasActiveFilter ? (
            <button
              type="button"
              onClick={() => {
                setFilter("all");
                setCategoryFilter("all");
              }}
              className="mt-4 inline-flex items-center h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors"
            >
              Reset filters
            </button>
          ) : (
            !searchTerm && (
              <button
                type="button"
                onClick={handleOpenCreate}
                className="mt-4 inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-xs transition-colors"
              >
                <IoAddOutline className="text-lg" />
                Create task
              </button>
            )
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onEdit={handleEdit}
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

      {isPopupOpen && (
        <AddTaskPopup
          onClose={handleClosePopup}
          onTaskCreate={handleSaveTask}
          taskToEdit={currentTask}
        />
      )}
    </section>
  );
};

export default AllTasks;

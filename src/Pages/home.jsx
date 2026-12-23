import { useState, useMemo, useRef } from "react";
import {
  IoAlertCircleOutline,
  IoCalendarOutline,
  IoCheckmarkCircleOutline,
} from "react-icons/io5";
import { Link } from "react-router-dom";
import QuickAddBar from "../Components/QuickAddBar/QuickAddBar.jsx";
import DashboardCharts from "../Components/DashboardCharts/DashboardCharts.jsx";
import TaskCard from "../Components/TaskCard/TaskCard.jsx";
import AddTaskPopup from "../Components/AddTaskPopUp/addtaskpopup.jsx";
import AllTasks from "./alltasks.jsx";
import {
  getTaskDueDateTime,
  isTaskDueToday,
  isTaskOverdue,
} from "../utils/taskDates.js";

const Home = ({
  tasks,
  searchTerm,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
  onDuplicateTask,
  onToggleComplete,
  onToggleImportant,
}) => {
  const [quickFilter, setQuickFilter] = useState("all");
  const [highlightedSection, setHighlightedSection] = useState(null);
  const [editingFocusTask, setEditingFocusTask] = useState(null);

  const todaySectionRef = useRef(null);
  const taskListRef = useRef(null);

  const totalCount = tasks.length;
  const completedCount = tasks.filter((t) => t.status === "Completed").length;
  const inProgressCount = totalCount - completedCount;
  const importantCount = tasks.filter(
    (t) => t.important === "Yes" || t.important === true
  ).length;

  const { focusTasks, overdueCount } = useMemo(() => {
    const now = new Date();
    const list = tasks
      .filter((t) => isTaskOverdue(t, now) || isTaskDueToday(t, now))
      .sort((a, b) => {
        const aTime = getTaskDueDateTime(a)?.getTime() ?? 0;
        const bTime = getTaskDueDateTime(b)?.getTime() ?? 0;
        return aTime - bTime;
      });
    const overdue = list.filter((t) => isTaskOverdue(t, now)).length;
    return { focusTasks: list, overdueCount: overdue };
  }, [tasks]);

  const flashSection = (name, ref) => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    setHighlightedSection(name);
    window.setTimeout(() => {
      setHighlightedSection((curr) => (curr === name ? null : curr));
    }, 1100);
  };

  const handleJumpInProgress = () => {
    setQuickFilter("inprogress");
    flashSection("list", taskListRef);
  };

  const handleJumpOverdue = () => {
    flashSection("today", todaySectionRef);
  };

  const formattedDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="space-y-6">
      {/* Header + slim stat strip */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-indigo-600 mb-1">
            {formattedDate}
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Dashboard
          </h2>
        </div>

        {/* Slim single-row stat strip (no repeated completed count) */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleJumpInProgress}
            className={`inline-flex items-center gap-2 h-9 px-3 rounded-lg border text-xs font-medium transition-all ${
              quickFilter === "inprogress"
                ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                : "bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40"
            }`}
          >
            <span>In progress</span>
            <span
              className={`px-1.5 py-0.5 rounded-md tabular-nums font-semibold ${
                quickFilter === "inprogress"
                  ? "bg-white/20 text-white"
                  : "bg-indigo-50 text-indigo-700"
              }`}
            >
              {inProgressCount}
            </span>
          </button>

          <button
            type="button"
            onClick={handleJumpOverdue}
            className={`inline-flex items-center gap-2 h-9 px-3 rounded-lg border text-xs font-medium transition-all ${
              overdueCount > 0
                ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100/70"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            <IoAlertCircleOutline className="text-sm" />
            <span>Overdue</span>
            <span
              className={`px-1.5 py-0.5 rounded-md tabular-nums font-semibold ${
                overdueCount > 0
                  ? "bg-rose-100 text-rose-700"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {overdueCount}
            </span>
          </button>

          <Link
            to="/important"
            className="inline-flex items-center gap-2 h-9 px-3 rounded-lg bg-white border border-slate-200 hover:border-amber-200 hover:bg-amber-50/40 text-xs font-medium text-slate-700 transition-colors"
          >
            <span>Important</span>
            <span className="px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700 tabular-nums font-semibold">
              {importantCount}
            </span>
          </Link>

          <Link
            to="/alltasks"
            className="inline-flex items-center gap-2 h-9 px-3 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors"
          >
            <span>Total</span>
            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700 tabular-nums font-semibold">
              {totalCount}
            </span>
          </Link>
        </div>
      </div>

      {/* Today & Overdue right near the top */}
      <section
        id="today-overdue-section"
        ref={todaySectionRef}
        className={`scroll-mt-20 rounded-xl transition-all duration-300 ${
          highlightedSection === "today"
            ? "ring-2 ring-rose-300 ring-offset-4 ring-offset-[#F8F9FB]"
            : ""
        }`}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <IoCalendarOutline className="text-indigo-600 text-base" />
            <h3 className="text-sm font-semibold text-slate-900">
              Today &amp; overdue
            </h3>
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-600 tabular-nums">
              {focusTasks.length}
            </span>
          </div>
        </div>

        {focusTasks.length === 0 ? (
          <div className="flex items-center gap-2.5 bg-white rounded-xl border border-slate-200/80 px-4 py-3.5 text-sm text-slate-500">
            <IoCheckmarkCircleOutline className="text-emerald-500 text-lg shrink-0" />
            <span>No tasks due today or overdue.</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {focusTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onEdit={setEditingFocusTask}
                onDelete={onDeleteTask}
                onDuplicate={onDuplicateTask}
                onToggleComplete={onToggleComplete}
                onToggleImportant={onToggleImportant}
              />
            ))}
          </div>
        )}
      </section>

      {/* Natural language quick add */}
      <QuickAddBar tasks={tasks} onCreateTask={onCreateTask} />

      {/* Full task list */}
      <div
        id="all-tasks-section"
        ref={taskListRef}
        className={`scroll-mt-20 rounded-xl transition-all duration-300 ${
          highlightedSection === "list"
            ? "ring-2 ring-indigo-300 ring-offset-4 ring-offset-[#F8F9FB]"
            : ""
        }`}
      >
        <AllTasks
          tasks={tasks}
          searchTerm={searchTerm}
          onCreateTask={onCreateTask}
          onUpdateTask={onUpdateTask}
          onDeleteTask={onDeleteTask}
          onDuplicateTask={onDuplicateTask}
          onToggleComplete={onToggleComplete}
          onToggleImportant={onToggleImportant}
          embedded
          activeFilter={quickFilter}
          onFilterChange={setQuickFilter}
        />
      </div>

      {/* Charts moved below the task list */}
      <section className="pt-2">
        <h3 className="text-sm font-semibold text-slate-900 mb-3">
          Overview
        </h3>
        <DashboardCharts tasks={tasks} />
      </section>

      {editingFocusTask && (
        <AddTaskPopup
          taskToEdit={editingFocusTask}
          onClose={() => setEditingFocusTask(null)}
          onTaskCreate={async (updated) => {
            return onUpdateTask?.({ ...updated, id: editingFocusTask.id });
          }}
        />
      )}
    </div>
  );
};

export default Home;

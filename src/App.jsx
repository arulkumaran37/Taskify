import { useState, useEffect, useCallback } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import {
  IoSearchOutline,
  IoCloseOutline,
  IoCloudOfflineOutline,
  IoRefreshOutline,
} from "react-icons/io5";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import Home from "./Pages/home.jsx";
import Important from "./Pages/importanttasks.jsx";
import Completed from "./Pages/completedtasks.jsx";
import Alltasks from "./Pages/alltasks.jsx";
import TrashPage from "./Pages/trash.jsx";
import Sidebar from "./Components/SideBar/Sidebar.jsx";
import NavBar from "./Components/NavBar/Navbar.jsx";
import ProfilePage from "./Components/Profile.jsx";
import ConfirmDialog from "./Components/ConfirmDialog/ConfirmDialog.jsx";
import BreakdownModal from "./Components/BreakdownModal/BreakdownModal.jsx";
import {
  fetchTasks,
  fetchTrashTasks,
  createTask,
  updateTask,
  duplicateTask,
  deleteTask,
  toggleTaskComplete,
  toggleTaskImportant,
  markTaskNotified,
  clearCompletedTasks,
  restoreTask,
  restoreAllTrash,
  permanentlyDeleteTask,
  emptyTrash,
  breakDownTaskWithAi,
  addSubtask,
  saveSubtasks,
  updateSubtask,
  deleteSubtask,
} from "./api/tasksApi.js";

function App() {
  const [tasks, setTasks] = useState([]);
  const [trashTasks, setTrashTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [breakingDownTaskId, setBreakingDownTaskId] = useState(null);
  const [breakdownState, setBreakdownState] = useState(null);
  const location = useLocation();

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setApiError(null);
    try {
      const [activeData, trashData] = await Promise.all([
        fetchTasks(),
        fetchTrashTasks(),
      ]);
      setTasks(activeData);
      setTrashTasks(trashData);
    } catch (err) {
      setApiError(
        err?.message || "Could not connect to the Spring Boot backend."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleCreateTask = useCallback(async (newTask) => {
    try {
      const created = await createTask(newTask);
      setTasks((prev) => [created, ...prev]);
      setApiError(null);
      toast.success("Task created");
      return true;
    } catch (err) {
      toast.error(err?.message || "Failed to create task");
      return false;
    }
  }, []);

  const handleUpdateTask = useCallback(async (updatedTask) => {
    try {
      const saved = await updateTask(updatedTask.id, updatedTask);
      setTasks((prev) =>
        prev.map((task) => (task.id === saved.id ? saved : task))
      );
      toast.success("Task updated");
      return true;
    } catch (err) {
      toast.error(err?.message || "Failed to update task");
      return false;
    }
  }, []);

  const showUndoToast = useCallback((message, onUndo) => {
    toast(
      ({ closeToast }) => (
        <div className="flex items-center justify-between gap-3 w-full">
          <span className="text-slate-800">{message}</span>
          <button
            type="button"
            onClick={async () => {
              closeToast();
              await onUndo();
            }}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 shrink-0 px-2 py-1 rounded hover:bg-indigo-50 transition-colors"
          >
            Undo
          </button>
        </div>
      ),
      { autoClose: 6000, closeOnClick: false }
    );
  }, []);

  const handleRestoreTask = useCallback(async (taskId) => {
    try {
      const restored = await restoreTask(taskId);
      setTrashTasks((prev) => prev.filter((t) => t.id !== taskId));
      setTasks((prev) => [restored, ...prev]);
      toast.success("Task restored from Trash");
    } catch (err) {
      toast.error(err?.message || "Could not restore task");
    }
  }, []);

  const handleRestoreAllTrash = useCallback(async () => {
    try {
      await restoreAllTrash();
      const [activeData, trashData] = await Promise.all([
        fetchTasks(),
        fetchTrashTasks(),
      ]);
      setTasks(activeData);
      setTrashTasks(trashData);
      toast.success("All tasks restored from Trash");
    } catch (err) {
      toast.error(err?.message || "Could not restore Trash");
    }
  }, []);

  const requestDeleteTask = useCallback(
    (taskId) => {
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return;
      setConfirmState({
        type: "trashOne",
        task: target,
        title: "Move task to Trash?",
        message: `"${target.title}" will be moved to the Trash bin. You can restore it anytime from Trash.`,
        confirmLabel: "Move to Trash",
      });
    },
    [tasks]
  );

  const requestClearCompleted = useCallback(() => {
    const completedList = tasks.filter((t) => t.status === "Completed");
    if (completedList.length === 0) return;
    setConfirmState({
      type: "trashCompleted",
      tasks: completedList,
      title: `Move ${completedList.length} completed ${
        completedList.length === 1 ? "task" : "tasks"
      } to Trash?`,
      message:
        "They will be moved to the Trash bin, where you can restore them or delete them permanently.",
      confirmLabel: "Move to Trash",
    });
  }, [tasks]);

  const requestPermanentDelete = useCallback(
    (taskId) => {
      const target = trashTasks.find((t) => t.id === taskId);
      if (!target) return;
      setConfirmState({
        type: "permanentOne",
        task: target,
        title: "Delete permanently?",
        message: `"${target.title}" will be permanently deleted from Trash. This cannot be undone.`,
        confirmLabel: "Delete forever",
      });
    },
    [trashTasks]
  );

  const requestEmptyTrash = useCallback(() => {
    if (trashTasks.length === 0) return;
    setConfirmState({
      type: "emptyTrash",
      title: `Empty Trash (${trashTasks.length} ${
        trashTasks.length === 1 ? "task" : "tasks"
      })?`,
      message:
        "Every task in the Trash bin will be permanently deleted. This cannot be undone.",
      confirmLabel: "Empty trash",
    });
  }, [trashTasks]);

  const handleConfirmAction = useCallback(async () => {
    if (!confirmState) return;
    setConfirmBusy(true);

    try {
      if (confirmState.type === "trashOne") {
        const target = confirmState.task;
        const trashed = await deleteTask(target.id);
        setTasks((prev) => prev.filter((t) => t.id !== target.id));
        setTrashTasks((prev) => [
          trashed || { ...target, deleted: true, deletedAt: new Date().toISOString() },
          ...prev,
        ]);
        setConfirmState(null);

        showUndoToast("Moved to Trash", () => handleRestoreTask(target.id));
      } else if (confirmState.type === "trashCompleted") {
        const removed = confirmState.tasks;
        await clearCompletedTasks();
        const [activeData, trashData] = await Promise.all([
          fetchTasks(),
          fetchTrashTasks(),
        ]);
        setTasks(activeData);
        setTrashTasks(trashData);
        setConfirmState(null);

        showUndoToast(
          `Moved ${removed.length} completed ${
            removed.length === 1 ? "task" : "tasks"
          } to Trash`,
          async () => {
            try {
              await Promise.all(removed.map((t) => restoreTask(t.id)));
              const [nextActive, nextTrash] = await Promise.all([
                fetchTasks(),
                fetchTrashTasks(),
              ]);
              setTasks(nextActive);
              setTrashTasks(nextTrash);
              toast.success("Completed tasks restored");
            } catch (err) {
              toast.error(err?.message || "Could not restore completed tasks");
            }
          }
        );
      } else if (confirmState.type === "permanentOne") {
        const target = confirmState.task;
        await permanentlyDeleteTask(target.id);
        setTrashTasks((prev) => prev.filter((t) => t.id !== target.id));
        setConfirmState(null);
        toast.success("Task permanently deleted");
      } else if (confirmState.type === "emptyTrash") {
        await emptyTrash();
        setTrashTasks([]);
        setConfirmState(null);
        toast.success("Trash emptied");
      }
    } catch (err) {
      toast.error(err?.message || "Action failed");
    } finally {
      setConfirmBusy(false);
    }
  }, [confirmState, showUndoToast, handleRestoreTask]);

  const handleDuplicateTask = useCallback(async (task) => {
    try {
      const created = await duplicateTask(task.id);
      setTasks((prev) => [created, ...prev]);
      toast.info("Task duplicated");
    } catch (err) {
      toast.error(err?.message || "Failed to duplicate task");
    }
  }, []);

  const handleBreakDownTask = useCallback(async (task) => {
    if (breakingDownTaskId !== null) return;
    setBreakingDownTaskId(task.id);
    try {
      const res = await breakDownTaskWithAi(task.id);
      setBreakdownState({
        task,
        suggestions: Array.isArray(res?.subtasks) ? res.subtasks : [],
      });
    } catch (err) {
      toast.error(err?.message || "Could not break down task");
    } finally {
      setBreakingDownTaskId(null);
    }
  }, [breakingDownTaskId]);

  const handleSaveSubtasks = useCallback(async (taskId, titles, mode) => {
    try {
      const updatedList = await saveSubtasks(taskId, titles, mode);
      setTasks((prev) =>
        prev.map((task) =>
          task.id === taskId ? { ...task, subtasks: updatedList } : task
        )
      );
      toast.success("Subtasks saved");
      return true;
    } catch (err) {
      toast.error(err?.message || "Failed to save subtasks");
      return false;
    }
  }, []);

  const handleAddSubtask = useCallback(async (taskId, title) => {
    try {
      const created = await addSubtask(taskId, title);
      setTasks((prev) =>
        prev.map((task) =>
          task.id === taskId
            ? { ...task, subtasks: [...(task.subtasks || []), created] }
            : task
        )
      );
      return true;
    } catch (err) {
      toast.error(err?.message || "Failed to add subtask");
      return false;
    }
  }, []);

  const handleToggleSubtask = useCallback(async (taskId, subtaskId, done) => {
    try {
      const updated = await updateSubtask(taskId, subtaskId, { done });
      setTasks((prev) =>
        prev.map((task) =>
          task.id === taskId
            ? {
                ...task,
                subtasks: (task.subtasks || []).map((s) =>
                  s.id === subtaskId ? { ...s, done: Boolean(updated.done) } : s
                ),
              }
            : task
        )
      );
    } catch (err) {
      toast.error(err?.message || "Failed to update subtask");
    }
  }, []);

  const handleRenameSubtask = useCallback(async (taskId, subtaskId, title) => {
    try {
      const updated = await updateSubtask(taskId, subtaskId, { title });
      setTasks((prev) =>
        prev.map((task) =>
          task.id === taskId
            ? {
                ...task,
                subtasks: (task.subtasks || []).map((s) =>
                  s.id === subtaskId ? { ...s, title: updated.title } : s
                ),
              }
            : task
        )
      );
    } catch (err) {
      toast.error(err?.message || "Failed to rename subtask");
    }
  }, []);

  const handleDeleteSubtask = useCallback(async (taskId, subtaskId) => {
    try {
      await deleteSubtask(taskId, subtaskId);
      setTasks((prev) =>
        prev.map((task) =>
          task.id === taskId
            ? {
                ...task,
                subtasks: (task.subtasks || []).filter((s) => s.id !== subtaskId),
              }
            : task
        )
      );
    } catch (err) {
      toast.error(err?.message || "Failed to delete subtask");
    }
  }, []);

  const handleToggleComplete = useCallback(async (taskId) => {
    try {
      const saved = await toggleTaskComplete(taskId);
      setTasks((prev) =>
        prev.map((task) => (task.id === saved.id ? saved : task))
      );
    } catch (err) {
      toast.error(err?.message || "Failed to update task status");
    }
  }, []);

  const handleToggleImportant = useCallback(async (taskId) => {
    try {
      const saved = await toggleTaskImportant(taskId);
      setTasks((prev) =>
        prev.map((task) => (task.id === saved.id ? saved : task))
      );
    } catch (err) {
      toast.error(err?.message || "Failed to update priority");
    }
  }, []);

  const handleMarkNotified = useCallback(async (taskId) => {
    try {
      const saved = await markTaskNotified(taskId);
      setTasks((prev) =>
        prev.map((task) => (task.id === saved.id ? saved : task))
      );
    } catch {
      setTasks((prev) =>
        prev.map((task) =>
          task.id === taskId ? { ...task, notified: true } : task
        )
      );
    }
  }, []);

  const sharedTaskProps = {
    tasks,
    searchTerm,
    onCreateTask: handleCreateTask,
    onUpdateTask: handleUpdateTask,
    onDeleteTask: requestDeleteTask,
    onDuplicateTask: handleDuplicateTask,
    onToggleComplete: handleToggleComplete,
    onToggleImportant: handleToggleImportant,
    onClearCompleted: requestClearCompleted,
    breakingDownTaskId,
    onBreakDownTask: handleBreakDownTask,
    onToggleSubtask: handleToggleSubtask,
    onAddSubtask: handleAddSubtask,
    onRenameSubtask: handleRenameSubtask,
    onDeleteSubtask: handleDeleteSubtask,
  };

  return (
    <div className="min-h-screen bg-[#F8F9FB] text-slate-900">
      <Sidebar
        tasks={tasks}
        trashCount={trashTasks.length}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="lg:pl-64 flex flex-col min-h-screen">
        <NavBar
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          tasks={tasks}
          onMarkNotified={handleMarkNotified}
          onCreateTask={handleCreateTask}
          onOpenSidebar={() => setSidebarOpen(true)}
        />

        <main className="flex-1 pt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            {location.pathname !== "/profile" && (
              <div className="relative mb-5 sm:hidden">
                <IoSearchOutline className="text-slate-400 text-[17px] absolute top-1/2 -translate-y-1/2 left-3 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  placeholder="Search tasks..."
                  className="w-full h-10 bg-white border border-slate-200 rounded-lg pl-9 pr-8 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15"
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded text-slate-400 hover:text-slate-700"
                    aria-label="Clear search"
                  >
                    <IoCloseOutline className="text-base" />
                  </button>
                )}
              </div>
            )}

            {apiError && location.pathname !== "/profile" && (
              <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                <div className="flex items-start sm:items-center gap-2.5">
                  <IoCloudOfflineOutline className="text-lg shrink-0 mt-0.5 sm:mt-0 text-amber-600" />
                  <span>
                    Backend unreachable ({apiError}). Make sure MySQL and the
                    Spring Boot server are running on port 8080.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={loadTasks}
                  className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg bg-white border border-amber-200 hover:bg-amber-100/60 text-xs font-medium text-amber-800 shrink-0 transition-colors"
                >
                  <IoRefreshOutline className="text-sm" />
                  Retry
                </button>
              </div>
            )}

            {loading && location.pathname !== "/profile" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 py-4">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-36 rounded-xl border border-slate-200/80 bg-white p-5 animate-pulse"
                  >
                    <div className="h-4 w-2/3 bg-slate-200/80 rounded mb-3" />
                    <div className="h-3 w-full bg-slate-100 rounded mb-2" />
                    <div className="h-3 w-4/5 bg-slate-100 rounded" />
                  </div>
                ))}
              </div>
            ) : (
              <Routes>
                <Route path="/" element={<Home {...sharedTaskProps} />} />
                <Route path="/home" element={<Home {...sharedTaskProps} />} />
                <Route path="/alltasks" element={<Alltasks {...sharedTaskProps} />} />
                <Route path="/important" element={<Important {...sharedTaskProps} />} />
                <Route path="/completed" element={<Completed {...sharedTaskProps} />} />
                <Route
                  path="/trash"
                  element={
                    <TrashPage
                      trashTasks={trashTasks}
                      searchTerm={searchTerm}
                      onRestoreTask={handleRestoreTask}
                      onRestoreAllTrash={handleRestoreAllTrash}
                      onPermanentDelete={requestPermanentDelete}
                      onEmptyTrash={requestEmptyTrash}
                    />
                  }
                />
                <Route path="/profile" element={<ProfilePage tasks={tasks} />} />
              </Routes>
            )}
          </div>
        </main>
      </div>

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmLabel={confirmState?.confirmLabel}
        loading={confirmBusy}
        onConfirm={handleConfirmAction}
        onCancel={() => {
          if (!confirmBusy) setConfirmState(null);
        }}
      />

      {breakdownState && (
        <BreakdownModal
          task={breakdownState.task}
          initialSuggestions={breakdownState.suggestions}
          onClose={() => setBreakdownState(null)}
          onSave={handleSaveSubtasks}
        />
      )}

      <ToastContainer
        position="bottom-right"
        autoClose={3000}
        hideProgressBar
        newestOnTop
        closeOnClick
        pauseOnHover={false}
        draggable
        theme="light"
      />
    </div>
  );
}

export default App;

import { useState, useEffect, useRef, useMemo } from "react";
import {
  IoCloseOutline,
  IoStarOutline,
  IoStar,
  IoCalendarOutline,
  IoTimeOutline,
  IoPricetagOutline,
} from "react-icons/io5";
import { PRESET_CATEGORIES, getCategoryStyle } from "../../constants/categories.js";

const EMPTY_TASK = {
  title: "",
  description: "",
  status: "Inprogress",
  important: false,
  category: "",
  dueDate: "",
  dueTime: "",
};

function buildInitialTask(taskToEdit, initialValues) {
  const source = taskToEdit || initialValues;
  if (!source) {
    return { ...EMPTY_TASK };
  }
  return {
    ...(taskToEdit ? taskToEdit : {}),
    title: source.title || "",
    description: source.description || "",
    status: taskToEdit ? source.status || "Inprogress" : "Inprogress",
    important: source.important === "Yes" || source.important === true,
    category: source.category || "",
    dueDate: source.dueDate || "",
    dueTime: source.dueTime ? String(source.dueTime).slice(0, 5) : "",
  };
}

const AddTaskPopup = ({ onClose, onTaskCreate, taskToEdit, initialValues }) => {
  const initialTask = useMemo(
    () => buildInitialTask(taskToEdit, initialValues),
    [taskToEdit, initialValues]
  );
  const cleanBaseline = useMemo(
    () => (taskToEdit ? initialTask : EMPTY_TASK),
    [taskToEdit, initialTask]
  );
  const [task, setTask] = useState(initialTask);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const titleInputRef = useRef(null);

  useEffect(() => {
    setTask(initialTask);
    setSubmitError(null);
    setConfirmDiscard(false);
  }, [initialTask]);

  useEffect(() => {
    titleInputRef.current?.focus();
  }, []);

  const isDirty = useMemo(() => {
    return (
      task.title !== cleanBaseline.title ||
      task.description !== cleanBaseline.description ||
      task.status !== cleanBaseline.status ||
      task.important !== cleanBaseline.important ||
      task.category !== cleanBaseline.category ||
      task.dueDate !== cleanBaseline.dueDate ||
      task.dueTime !== cleanBaseline.dueTime
    );
  }, [task, cleanBaseline]);

  const requestClose = () => {
    if (saving) return;
    if (isDirty) {
      setConfirmDiscard(true);
    } else {
      onClose();
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (saving) return;
        if (isDirty) {
          setConfirmDiscard(true);
        } else {
          onClose();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDirty, saving, onClose]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setSubmitError(null);
    setConfirmDiscard(false);
    setTask((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedTitle = task.title.trim();
    if (!trimmedTitle || saving) return;

    setSaving(true);
    setSubmitError(null);
    setConfirmDiscard(false);

    try {
      const result = await onTaskCreate({
        ...task,
        title: trimmedTitle,
        description: task.description.trim(),
        category: task.category.trim(),
        important: task.important ? "Yes" : "No",
        notified: taskToEdit ? taskToEdit.notified : false,
      });

      if (result === false) {
        setSubmitError("Could not save task. Your changes are still here—please try again.");
        return;
      }

      onClose();
    } catch (err) {
      setSubmitError(
        err?.message || "Could not save task. Your changes are still here—please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="w-full max-w-lg max-h-[92vh] flex flex-col bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden animate-modal-in">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
          <div>
            <h2
              id="task-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              {taskToEdit ? "Edit task" : "Create new task"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {taskToEdit
                ? "Update task details, status, or schedule."
                : "Add a title and optional details or due reminder."}
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={requestClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition-colors"
            aria-label="Close modal"
          >
            <IoCloseOutline className="text-xl" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {submitError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {submitError}
            </div>
          )}

          {confirmDiscard && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
              <span className="font-medium">Discard unsaved changes?</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDiscard(false)}
                  className="px-2.5 py-1 rounded-md bg-white border border-amber-200 hover:bg-amber-100/60 font-medium text-amber-800 transition-colors"
                >
                  Keep editing
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-700 font-medium text-white transition-colors"
                >
                  Discard
                </button>
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="title"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Title <span className="text-rose-500">*</span>
            </label>
            <input
              ref={titleInputRef}
              type="text"
              id="title"
              name="title"
              value={task.title}
              onChange={handleInputChange}
              placeholder="e.g. Finalize project proposal"
              required
              disabled={saving}
              className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15 disabled:opacity-60 transition-all"
            />
          </div>

          <div>
            <label
              htmlFor="description"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Description
            </label>
            <textarea
              id="description"
              name="description"
              value={task.description}
              onChange={handleInputChange}
              rows={3}
              disabled={saving}
              placeholder="Add notes, links, or next steps..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15 disabled:opacity-60 transition-all resize-none"
            />
          </div>

          {/* Category picker */}
          <div>
            <label
              htmlFor="category"
              className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-2"
            >
              <IoPricetagOutline className="text-slate-400" />
              Category
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {PRESET_CATEGORIES.map((cat) => {
                const selected =
                  task.category.trim().toLowerCase() === cat.toLowerCase();
                const style = getCategoryStyle(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      setConfirmDiscard(false);
                      setTask((prev) => ({
                        ...prev,
                        category: selected ? "" : cat,
                      }));
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-all disabled:opacity-60 ${
                      selected
                        ? style.activeChip
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        selected ? "bg-white" : style.dot
                      }`}
                    />
                    {cat}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              id="category"
              name="category"
              maxLength={50}
              value={task.category}
              onChange={handleInputChange}
              disabled={saving}
              placeholder="Or type a custom category..."
              className="w-full h-9 rounded-lg border border-slate-200 bg-slate-50/60 focus:bg-white px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15 disabled:opacity-60 transition-all"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="dueDate"
                className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-1.5"
              >
                <IoCalendarOutline className="text-slate-400" />
                Due date
              </label>
              <input
                type="date"
                id="dueDate"
                name="dueDate"
                value={task.dueDate}
                onChange={handleInputChange}
                disabled={saving}
                className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50/60 focus:bg-white px-3 text-sm text-slate-800 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15 disabled:opacity-60 transition-all"
              />
            </div>

            <div>
              <label
                htmlFor="dueTime"
                className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-1.5"
              >
                <IoTimeOutline className="text-slate-400" />
                Due time
              </label>
              <input
                type="time"
                id="dueTime"
                name="dueTime"
                value={task.dueTime}
                onChange={handleInputChange}
                disabled={saving}
                className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50/60 focus:bg-white px-3 text-sm text-slate-800 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15 disabled:opacity-60 transition-all"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {/* Important toggle */}
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setConfirmDiscard(false);
                setTask((prev) => ({ ...prev, important: !prev.important }));
              }}
              className={`inline-flex items-center gap-2 h-9 px-3 rounded-lg text-xs font-medium border transition-all disabled:opacity-60 ${
                task.important
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {task.important ? (
                <IoStar className="text-amber-500 text-sm" />
              ) : (
                <IoStarOutline className="text-slate-400 text-sm" />
              )}
              <span>{task.important ? "Marked important" : "Mark important"}</span>
            </button>

            {/* Status toggle */}
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200/70">
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setConfirmDiscard(false);
                  setTask((prev) => ({ ...prev, status: "Inprogress" }));
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all disabled:opacity-60 ${
                  task.status !== "Completed"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                In progress
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setConfirmDiscard(false);
                  setTask((prev) => ({ ...prev, status: "Completed" }));
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all disabled:opacity-60 ${
                  task.status === "Completed"
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Completed
              </button>
            </div>
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-end gap-2.5 pt-4 mt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={saving}
              onClick={requestClose}
              className="h-9 px-4 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-60 text-white text-sm font-medium shadow-xs transition-colors"
            >
              {saving
                ? "Saving..."
                : taskToEdit
                ? "Save changes"
                : "Create task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddTaskPopup;

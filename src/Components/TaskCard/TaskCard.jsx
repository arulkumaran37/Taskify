import { useState, useRef, useEffect } from "react";
import { toast } from "react-toastify";
import {
  IoCheckmark,
  IoStar,
  IoStarOutline,
  IoEllipsisVertical,
  IoCreateOutline,
  IoTrashOutline,
  IoCopyOutline,
  IoShareSocialOutline,
  IoCalendarOutline,
  IoSparklesOutline,
  IoListOutline,
  IoAddOutline,
  IoCloseOutline,
} from "react-icons/io5";
import Timer from "../timer/timer.jsx";
import { getCategoryStyle } from "../../constants/categories.js";

const MAX_SUBTASK_LENGTH = 120;

const TaskCard = ({
  task,
  onEdit,
  onDelete,
  onDuplicate,
  onToggleComplete,
  onToggleImportant,
  onBreakDown,
  breakingDown = false,
  onToggleSubtask,
  onAddSubtask,
  onRenameSubtask,
  onDeleteSubtask,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [subtasksExpanded, setSubtasksExpanded] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [editingSubId, setEditingSubId] = useState(null);
  const [editingSubTitle, setEditingSubTitle] = useState("");
  const menuRef = useRef(null);

  const isCompleted = task.status === "Completed";
  const isImportant = task.important === "Yes" || task.important === true;
  const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
  const doneCount = subtasks.filter((s) => s.done).length;

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  const handleShare = () => {
    const text = `${task.title}${task.description ? ` — ${task.description}` : ""}`;
    if (navigator.share) {
      navigator
        .share({
          title: task.title,
          text,
        })
        .catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      toast.info("Task copied to clipboard");
    }
    setMenuOpen(false);
  };

  const handleAddInlineSubtask = async (e) => {
    e.preventDefault();
    const trimmed = newSubtaskTitle.trim();
    if (!trimmed) return;
    if (trimmed.length > MAX_SUBTASK_LENGTH) {
      toast.error(`Subtask must be ${MAX_SUBTASK_LENGTH} characters or fewer.`);
      return;
    }
    const ok = await onAddSubtask?.(task.id, trimmed);
    if (ok !== false) {
      setNewSubtaskTitle("");
    }
  };

  const handleCommitRename = async (sub) => {
    const trimmed = editingSubTitle.trim();
    setEditingSubId(null);
    if (!trimmed || trimmed === sub.title) return;
    if (trimmed.length > MAX_SUBTASK_LENGTH) {
      toast.error(`Subtask must be ${MAX_SUBTASK_LENGTH} characters or fewer.`);
      return;
    }
    await onRenameSubtask?.(task.id, sub.id, trimmed);
  };

  return (
    <article
      className={`group relative flex flex-col justify-between bg-white rounded-xl border p-5 transition-all duration-150 ${
        isCompleted
          ? "border-slate-200/70 bg-slate-50/40"
          : "border-slate-200/90 hover:border-indigo-200 hover:shadow-[0_4px_16px_-4px_rgba(15,23,42,0.06)]"
      }`}
    >
      {/* Top Row: checkbox + title + actions */}
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => onToggleComplete?.(task.id)}
              aria-label={isCompleted ? "Mark incomplete" : "Mark complete"}
              className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-all ${
                isCompleted
                  ? "bg-emerald-500 border-emerald-500 text-white"
                  : "border-slate-300 hover:border-indigo-500 bg-white text-transparent"
              }`}
            >
              <IoCheckmark className="text-xs stroke-2" />
            </button>

            <h3
              className={`text-[15px] font-semibold leading-snug break-words ${
                isCompleted
                  ? "text-slate-400 line-through"
                  : "text-slate-900"
              }`}
            >
              {task.title}
            </h3>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleImportant?.(task.id)}
              aria-label={isImportant ? "Remove important" : "Mark important"}
              className={`p-1.5 rounded-lg transition-colors ${
                isImportant
                  ? "text-amber-500 hover:bg-amber-50"
                  : "text-slate-300 hover:text-amber-500 hover:bg-slate-100"
              }`}
            >
              {isImportant ? (
                <IoStar className="text-[16px]" />
              ) : (
                <IoStarOutline className="text-[16px]" />
              )}
            </button>

            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="Task options"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                {breakingDown ? (
                  <span className="block w-3.5 h-3.5 rounded-full border-2 border-indigo-200 border-t-indigo-600 animate-spin" />
                ) : (
                  <IoEllipsisVertical className="text-[15px]" />
                )}
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-1.5 w-44 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-30 animate-modal-in">
                  <button
                    type="button"
                    disabled={breakingDown}
                    onClick={() => {
                      setMenuOpen(false);
                      onBreakDown?.(task);
                    }}
                    className="flex items-center gap-2 w-full px-3 py-1.5 text-left text-xs font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-50 transition-colors"
                  >
                    <IoSparklesOutline className="text-sm text-indigo-500" />
                    {breakingDown ? "Breaking down..." : "Break down"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onEdit?.(task);
                    }}
                    className="flex items-center gap-2 w-full px-3 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <IoCreateOutline className="text-sm text-slate-400" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onDuplicate?.(task);
                    }}
                    className="flex items-center gap-2 w-full px-3 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <IoCopyOutline className="text-sm text-slate-400" />
                    Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={handleShare}
                    className="flex items-center gap-2 w-full px-3 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <IoShareSocialOutline className="text-sm text-slate-400" />
                    Share
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete?.(task.id);
                    }}
                    className="flex items-center gap-2 w-full px-3 py-1.5 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors"
                  >
                    <IoTrashOutline className="text-sm" />
                    Move to Trash
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Description */}
        {task.description && (
          <p
            className={`mt-2 ml-8 text-sm leading-relaxed line-clamp-2 ${
              isCompleted ? "text-slate-400" : "text-slate-500"
            }`}
          >
            {task.description}
          </p>
        )}

        {/* Inline Subtasks Checklist (expandable) */}
        {subtasksExpanded && (
          <div className="mt-3 ml-8 pt-2.5 border-t border-slate-100 space-y-1.5">
            {subtasks.map((sub) => (
              <div
                key={sub.id}
                className="flex items-center gap-2 group/sub py-0.5"
              >
                <button
                  type="button"
                  onClick={() => onToggleSubtask?.(task.id, sub.id, !sub.done)}
                  aria-label={sub.done ? "Mark subtask incomplete" : "Mark subtask done"}
                  className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                    sub.done
                      ? "bg-indigo-600 border-indigo-600 text-white"
                      : "border-slate-300 hover:border-indigo-500 bg-white text-transparent"
                  }`}
                >
                  <IoCheckmark className="text-[10px]" />
                </button>

                {editingSubId === sub.id ? (
                  <input
                    type="text"
                    autoFocus
                    maxLength={MAX_SUBTASK_LENGTH}
                    value={editingSubTitle}
                    onChange={(e) => setEditingSubTitle(e.target.value)}
                    onBlur={() => handleCommitRename(sub)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleCommitRename(sub);
                      } else if (e.key === "Escape") {
                        setEditingSubId(null);
                      }
                    }}
                    className="flex-1 h-7 rounded border border-indigo-300 bg-white px-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSubId(sub.id);
                      setEditingSubTitle(sub.title);
                    }}
                    title="Click to rename"
                    className={`flex-1 text-left text-xs break-words ${
                      sub.done ? "text-slate-400 line-through" : "text-slate-700"
                    }`}
                  >
                    {sub.title}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onDeleteSubtask?.(task.id, sub.id)}
                  aria-label="Delete subtask"
                  className="p-0.5 rounded text-slate-300 hover:text-rose-600 opacity-0 group-hover/sub:opacity-100 focus:opacity-100 transition-all"
                >
                  <IoCloseOutline className="text-sm" />
                </button>
              </div>
            ))}

            <form
              onSubmit={handleAddInlineSubtask}
              className="flex items-center gap-1.5 pt-1"
            >
              <input
                type="text"
                maxLength={MAX_SUBTASK_LENGTH}
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
                placeholder="Add subtask..."
                className="flex-1 h-7 rounded-md border border-slate-200 bg-slate-50/70 focus:bg-white px-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-400"
              />
              <button
                type="submit"
                disabled={!newSubtaskTitle.trim()}
                aria-label="Add subtask"
                className="h-7 px-2 rounded-md bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-40 text-slate-600 text-xs font-medium transition-colors"
              >
                <IoAddOutline className="text-sm" />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Footer metadata */}
      <div className="mt-4 pt-3.5 ml-8 border-t border-slate-100 flex items-center flex-wrap gap-2">
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium border ${
            isCompleted
              ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
              : "bg-indigo-50 text-indigo-700 border-indigo-200/80"
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isCompleted ? "bg-emerald-500" : "bg-indigo-500"
            }`}
          />
          {isCompleted ? "Completed" : "In progress"}
        </span>

        {subtasks.length > 0 && (
          <button
            type="button"
            onClick={() => setSubtasksExpanded((prev) => !prev)}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium tabular-nums border transition-colors ${
              subtasksExpanded
                ? "bg-indigo-600 text-white border-indigo-600"
                : doneCount === subtasks.length
                ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 hover:bg-emerald-100/70"
                : "bg-slate-50 text-slate-600 border-slate-200/80 hover:bg-slate-100"
            }`}
          >
            <IoListOutline className="text-[12px]" />
            {doneCount}/{subtasks.length}
          </button>
        )}

        {task.category && (
          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium border ${
              getCategoryStyle(task.category).pill
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                getCategoryStyle(task.category).dot
              }`}
            />
            {task.category}
          </span>
        )}

        {task.dueDate && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-slate-50 text-slate-600 border border-slate-200/80 tabular-nums">
            <IoCalendarOutline className="text-[12px] text-slate-400" />
            {task.dueDate}
            {task.dueTime ? ` · ${task.dueTime}` : ""}
          </span>
        )}

        {task.dueDate && task.dueTime && !isCompleted && (
          <Timer
            deadline={`${task.dueDate}T${task.dueTime}`}
            isCompleted={isCompleted}
          />
        )}
      </div>
    </article>
  );
};

export default TaskCard;

import { useState, useMemo } from "react";
import { IoSparklesOutline, IoAddOutline } from "react-icons/io5";
import AddTaskPopup from "../AddTaskPopUp/addtaskpopup.jsx";
import { parseTaskWithAi } from "../../api/tasksApi.js";
import {
  PRESET_CATEGORIES,
  getUniqueCategories,
} from "../../constants/categories.js";

const MAX_LENGTH = 300;

function formatLocalDateTime(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

const QuickAddBar = ({ tasks = [], onCreateTask }) => {
  const [text, setText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState(null);
  const [popupOpen, setPopupOpen] = useState(false);
  const [prefill, setPrefill] = useState(null);
  const [clearOnSave, setClearOnSave] = useState(false);

  const categories = useMemo(() => {
    const merged = new Map();
    [...PRESET_CATEGORIES, ...getUniqueCategories(tasks)].forEach((cat) => {
      const trimmed = cat?.trim();
      if (!trimmed) return;
      const key = trimmed.toLowerCase();
      if (!merged.has(key)) merged.set(key, trimmed);
    });
    return Array.from(merged.values());
  }, [tasks]);

  const handleParse = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || parsing) return;

    setParsing(true);
    setError(null);

    try {
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const parsed = await parseTaskWithAi({
        text: trimmed,
        currentDateTime: formatLocalDateTime(new Date()),
        timeZone,
        categories,
      });

      setPrefill({
        title: parsed.title || trimmed,
        description: parsed.description || "",
        category: parsed.category || "",
        important: Boolean(parsed.important),
        dueDate: parsed.dueDate || "",
        dueTime: parsed.dueTime || "",
      });
      setClearOnSave(true);
      setPopupOpen(true);
    } catch (err) {
      setError(
        err?.message || "Could not parse task with AI. You can still add it manually."
      );
    } finally {
      setParsing(false);
    }
  };

  const handleOpenManual = (useTypedText = false) => {
    const trimmed = text.trim();
    setPrefill(useTypedText && trimmed ? { title: trimmed } : null);
    setClearOnSave(useTypedText && Boolean(trimmed));
    setPopupOpen(true);
  };

  const handleSave = async (taskData) => {
    const ok = await onCreateTask?.(taskData);
    if (ok !== false && clearOnSave) {
      setText("");
      setError(null);
    }
    return ok;
  };

  const handleClosePopup = () => {
    setPopupOpen(false);
    setPrefill(null);
    setClearOnSave(false);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200/85 p-3.5 sm:p-4 shadow-xs">
      <form
        onSubmit={handleParse}
        className="flex flex-col sm:flex-row sm:items-center gap-2.5"
      >
        <div className="relative flex-1 min-w-0">
          <IoSparklesOutline className="text-indigo-500 text-base absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={text}
            maxLength={MAX_LENGTH}
            disabled={parsing}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError(null);
            }}
            placeholder='Quick add: "submit report Friday 5pm, important, work"'
            aria-label="Quick add task using natural language"
            className="w-full h-10 rounded-lg border border-slate-200 bg-slate-50/70 focus:bg-white pl-9 pr-14 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15 disabled:opacity-60 transition-all"
          />
          {text.length >= 200 && (
            <span
              className={`absolute right-3 top-1/2 -translate-y-1/2 text-[11px] tabular-nums ${
                text.length >= MAX_LENGTH ? "text-rose-500 font-medium" : "text-slate-400"
              }`}
            >
              {text.length}/{MAX_LENGTH}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="submit"
            disabled={!text.trim() || parsing}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium shadow-xs transition-colors"
          >
            {parsing ? (
              <>
                <span className="w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                <span>Parsing...</span>
              </>
            ) : (
              <>
                <IoSparklesOutline className="text-sm" />
                <span>Parse</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={parsing}
            onClick={() => handleOpenManual(false)}
            className="inline-flex items-center justify-center gap-1 h-10 px-3 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium disabled:opacity-50 transition-colors"
            title="Open blank task form"
          >
            <IoAddOutline className="text-base" />
            <span>Manual</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => handleOpenManual(true)}
            className="font-semibold text-indigo-700 hover:text-indigo-800 underline underline-offset-2 shrink-0"
          >
            Add manually
          </button>
        </div>
      )}

      {popupOpen && (
        <AddTaskPopup
          initialValues={prefill}
          onClose={handleClosePopup}
          onTaskCreate={handleSave}
        />
      )}
    </div>
  );
};

export default QuickAddBar;

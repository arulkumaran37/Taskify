import { useState, useEffect } from "react";
import {
  IoCloseOutline,
  IoSparklesOutline,
  IoTrashOutline,
  IoAddOutline,
  IoAlertCircleOutline,
} from "react-icons/io5";

const MAX_LENGTH = 120;

const BreakdownModal = ({
  task,
  initialSuggestions = [],
  onClose,
  onSave,
}) => {
  const existingCount = task?.subtasks?.length || 0;
  const [items, setItems] = useState(() =>
    initialSuggestions.map((title, idx) => ({ key: `${idx}-${Date.now()}`, title }))
  );
  const [newStep, setNewStep] = useState("");
  const [mode, setMode] = useState(existingCount > 0 ? "append" : "replace");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !saving) onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [saving, onClose]);

  const handleUpdateItem = (key, value) => {
    setError(null);
    setItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, title: value } : item))
    );
  };

  const handleRemoveItem = (key) => {
    setError(null);
    setItems((prev) => prev.filter((item) => item.key !== key));
  };

  const handleAddItem = () => {
    const trimmed = newStep.trim();
    if (!trimmed) return;
    if (trimmed.length > MAX_LENGTH) {
      setError(`Each subtask must be ${MAX_LENGTH} characters or fewer.`);
      return;
    }
    setItems((prev) => [
      ...prev,
      { key: `custom-${Date.now()}-${prev.length}`, title: trimmed },
    ]);
    setNewStep("");
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    const cleaned = [];
    const seen = new Set();
    for (const item of items) {
      const normalized = item.title.replace(/\s+/g, " ").trim();
      if (!normalized) continue;
      if (normalized.length > MAX_LENGTH) {
        setError(`Each subtask must be ${MAX_LENGTH} characters or fewer.`);
        return;
      }
      const lower = normalized.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        cleaned.push(normalized);
      }
    }

    if (cleaned.length === 0) {
      setError("Keep or add at least one subtask before saving.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const ok = await onSave(task.id, cleaned, existingCount > 0 ? mode : "replace");
      if (ok !== false) {
        onClose?.();
      } else {
        setError("Could not save subtasks. Please try again.");
      }
    } catch (err) {
      setError(err?.message || "Could not save subtasks. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="breakdown-modal-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden animate-modal-in">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-slate-100 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <IoSparklesOutline className="text-indigo-600 text-base shrink-0" />
              <h2
                id="breakdown-modal-title"
                className="text-base font-semibold text-slate-900"
              >
                Suggested subtasks
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              For: <span className="font-medium text-slate-700">{task?.title}</span>
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition-colors"
            aria-label="Close modal"
          >
            <IoCloseOutline className="text-xl" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <p className="text-xs text-slate-500">
            Edit, remove, or add steps below. Nothing is saved until you click{" "}
            <span className="font-medium text-slate-700">Save subtasks</span>.
          </p>

          {existingCount > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 space-y-2.5">
              <div className="flex items-start gap-2 text-xs text-amber-800">
                <IoAlertCircleOutline className="text-base shrink-0 mt-0.5 text-amber-600" />
                <span>
                  This task already has{" "}
                  <strong>
                    {existingCount} {existingCount === 1 ? "subtask" : "subtasks"}
                  </strong>
                  . How should these be saved?
                </span>
              </div>
              <div className="flex flex-wrap gap-2 pl-6">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setMode("append")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    mode === "append"
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-white text-slate-700 border-amber-200 hover:bg-amber-100/50"
                  }`}
                >
                  Add to existing
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setMode("replace")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    mode === "replace"
                      ? "bg-rose-600 text-white border-rose-600"
                      : "bg-white text-slate-700 border-amber-200 hover:bg-amber-100/50"
                  }`}
                >
                  Replace existing
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="space-y-2">
            {items.map((item, idx) => (
              <div key={item.key} className="flex items-center gap-2">
                <span className="w-5 text-right text-xs text-slate-400 tabular-nums shrink-0">
                  {idx + 1}.
                </span>
                <input
                  type="text"
                  maxLength={MAX_LENGTH}
                  value={item.title}
                  disabled={saving}
                  onChange={(e) => handleUpdateItem(item.key, e.target.value)}
                  className="flex-1 h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15 disabled:opacity-60"
                />
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleRemoveItem(item.key)}
                  aria-label="Remove subtask"
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-50 transition-colors"
                >
                  <IoTrashOutline className="text-sm" />
                </button>
              </div>
            ))}
          </div>

          {/* Add another step */}
          <div className="flex items-center gap-2 pt-1">
            <span className="w-5 shrink-0" />
            <input
              type="text"
              maxLength={MAX_LENGTH}
              value={newStep}
              disabled={saving}
              onChange={(e) => setNewStep(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddItem();
                }
              }}
              placeholder="Add another step..."
              className="flex-1 h-9 rounded-lg border border-dashed border-slate-300 bg-slate-50/60 focus:bg-white px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-400"
            />
            <button
              type="button"
              disabled={!newStep.trim() || saving}
              onClick={handleAddItem}
              className="inline-flex items-center gap-1 h-9 px-3 rounded-lg bg-slate-100 hover:bg-slate-200/80 disabled:opacity-50 text-xs font-medium text-slate-700 transition-colors"
            >
              <IoAddOutline className="text-sm" />
              Add
            </button>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 pt-4 mt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="h-9 px-4 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || items.length === 0}
              className="h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium shadow-xs transition-colors"
            >
              {saving
                ? "Saving..."
                : existingCount > 0 && mode === "replace"
                ? "Replace subtasks"
                : "Save subtasks"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BreakdownModal;

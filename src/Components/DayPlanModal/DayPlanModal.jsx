import { useEffect } from "react";
import {
  IoCloseOutline,
  IoSparklesOutline,
  IoCalendarOutline,
  IoAlertCircleOutline,
  IoStar,
  IoCheckmarkCircleOutline,
} from "react-icons/io5";
import { getCategoryStyle } from "../../constants/categories.js";

const DayPlanModal = ({ plan, onClose }) => {
  const items = Array.isArray(plan?.items) ? plan.items : [];
  const message = plan?.message;

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="day-plan-modal-title"
    >
      <div className="w-full max-w-lg max-h-[88vh] flex flex-col bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden animate-modal-in">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-slate-100 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <IoSparklesOutline className="text-indigo-600 text-base shrink-0" />
              <h2
                id="day-plan-modal-title"
                className="text-base font-semibold text-slate-900"
              >
                Suggested plan for your day
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Read-only suggestion covering overdue, today, and the next 3 days.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Close modal"
          >
            <IoCloseOutline className="text-xl" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto">
          {items.length === 0 ? (
            <div className="py-8 text-center">
              <div className="mx-auto w-11 h-11 rounded-xl bg-emerald-50 text-emerald-500 flex items-center justify-center mb-3">
                <IoCheckmarkCircleOutline className="text-2xl" />
              </div>
              <p className="text-sm font-medium text-slate-900">
                {message || "No overdue or upcoming tasks due in the next 3 days."}
              </p>
            </div>
          ) : (
            <ol className="space-y-3">
              {items.map((item, idx) => {
                const catStyle = getCategoryStyle(item.category);
                return (
                  <li
                    key={item.taskId}
                    className="flex items-start gap-3.5 rounded-xl border border-slate-200/85 bg-slate-50/40 p-3.5"
                  >
                    <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                      {idx + 1}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-semibold text-slate-900 break-words">
                          {item.title}
                        </span>
                        {item.important && (
                          <IoStar
                            className="text-amber-500 text-xs shrink-0"
                            aria-label="Important"
                          />
                        )}
                      </div>

                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {item.reason}
                      </p>

                      <div className="flex items-center flex-wrap gap-1.5 mt-2">
                        {item.overdue && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-rose-50 text-rose-700 border border-rose-200/80">
                            <IoAlertCircleOutline className="text-xs" />
                            Overdue
                          </span>
                        )}

                        {item.dueDate && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-white text-slate-600 border border-slate-200/80 tabular-nums">
                            <IoCalendarOutline className="text-[11px] text-slate-400" />
                            {item.dueDate}
                            {item.dueTime ? ` · ${item.dueTime}` : ""}
                          </span>
                        )}

                        {item.category && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${catStyle.pill}`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${catStyle.dot}`}
                            />
                            {item.category}
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-3.5 border-t border-slate-100 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default DayPlanModal;

import {
  IoTrashOutline,
  IoArrowUndoOutline,
  IoInformationCircleOutline,
} from "react-icons/io5";
import { getCategoryStyle } from "../constants/categories.js";

function formatDeletedAt(deletedAt) {
  if (!deletedAt) return "Recently moved to Trash";
  const date = new Date(deletedAt);
  if (Number.isNaN(date.getTime())) return "Recently moved to Trash";

  const diffMins = Math.floor((new Date() - date) / (1000 * 60));
  if (diffMins < 1) return "Moved to Trash just now";
  if (diffMins < 60) return `Moved to Trash ${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `Moved to Trash ${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "Moved to Trash yesterday";
  return `Moved to Trash ${diffDays}d ago`;
}

const TrashPage = ({
  trashTasks = [],
  searchTerm = "",
  onRestoreTask,
  onRestoreAllTrash,
  onPermanentDelete,
  onEmptyTrash,
}) => {
  const query = searchTerm.trim().toLowerCase();
  const filtered = trashTasks.filter(
    (task) =>
      !query ||
      task.title?.toLowerCase().includes(query) ||
      task.description?.toLowerCase().includes(query) ||
      task.category?.toLowerCase().includes(query)
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Trash
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {trashTasks.length === 0
              ? "No deleted tasks."
              : `${trashTasks.length} ${
                  trashTasks.length === 1 ? "task" : "tasks"
                } in Trash.`}
          </p>
        </div>

        {trashTasks.length > 0 && (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={onRestoreAllTrash}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-white border border-slate-200 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 text-xs font-medium transition-colors"
            >
              <IoArrowUndoOutline className="text-sm" />
              Restore all
            </button>
            <button
              type="button"
              onClick={onEmptyTrash}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium shadow-xs transition-colors"
            >
              <IoTrashOutline className="text-sm" />
              Empty trash
            </button>
          </div>
        )}
      </div>

      {/* Clear explanation banner */}
      <div className="flex items-start sm:items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
        <IoInformationCircleOutline className="text-base text-indigo-500 shrink-0 mt-0.5 sm:mt-0" />
        <span>
          Deleted tasks stay in the Trash bin until you restore them or delete
          them permanently.
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/80 px-6 py-16 text-center">
          <div className="mx-auto w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-3">
            <IoTrashOutline className="text-2xl text-slate-400" />
          </div>
          <h3 className="text-sm font-semibold text-slate-900">
            {searchTerm ? "No matching tasks in Trash" : "Trash is empty"}
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
            {searchTerm
              ? `No deleted tasks match "${searchTerm}".`
              : "When you delete a task, it moves here so you can recover it later."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((task) => {
            const catStyle = getCategoryStyle(task.category);
            return (
              <article
                key={task.id}
                className="flex flex-col justify-between bg-white rounded-xl border border-slate-200/85 p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[15px] font-semibold text-slate-700 break-words">
                      {task.title}
                    </h3>
                    {task.status === "Completed" && (
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80 shrink-0">
                        Completed
                      </span>
                    )}
                  </div>

                  {task.description && (
                    <p className="mt-2 text-sm text-slate-500 line-clamp-2">
                      {task.description}
                    </p>
                  )}

                  <div className="mt-3 flex items-center flex-wrap gap-2">
                    {task.category && (
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium border ${catStyle.pill}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${catStyle.dot}`}
                        />
                        {task.category}
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400">
                      {formatDeletedAt(task.deletedAt)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onRestoreTask?.(task.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-medium transition-colors"
                  >
                    <IoArrowUndoOutline className="text-sm" />
                    Restore
                  </button>
                  <button
                    type="button"
                    onClick={() => onPermanentDelete?.(task.id)}
                    className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg bg-white border border-slate-200 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 text-slate-600 text-xs font-medium transition-colors"
                  >
                    <IoTrashOutline className="text-sm" />
                    Delete forever
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TrashPage;

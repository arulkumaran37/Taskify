import { useMemo } from "react";
import {
  IoAlertCircleOutline,
  IoCheckmarkCircleOutline,
  IoTrendingUpOutline,
} from "react-icons/io5";
import { getCategoryStyle } from "../../constants/categories.js";
import { getTaskDueDateTime, isTaskOverdue } from "../../utils/taskDates.js";

function startOfWeekMonday(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const diff = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - diff);
  return d;
}

function formatShortDate(date) {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function parseTaskTimestamp(task) {
  const raw = task.completedAt || task.updatedAt || task.createdAt;
  if (raw) {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  if (task.dueDate) {
    const parsed = new Date(`${task.dueDate}T${task.dueTime || "12:00"}`);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return null;
}

function formatOverdueAgo(task, now) {
  const due = getTaskDueDateTime(task);
  if (!due) return "";
  const diffHours = Math.max(1, Math.floor((now - due) / (1000 * 60 * 60)));
  if (diffHours < 24) {
    return `${diffHours}h overdue`;
  }
  const days = Math.floor(diffHours / 24);
  return `${days}d overdue`;
}

const DashboardCharts = ({ tasks = [] }) => {
  const { weeklyBuckets, maxCount, completedLast4Weeks, overdueTasks, onTrackCount, completedCount } =
    useMemo(() => {
      const now = new Date();
      const thisMonday = startOfWeekMonday(now);

      const buckets = [3, 2, 1, 0].map((weeksAgo) => {
        const start = new Date(thisMonday);
        start.setDate(thisMonday.getDate() - weeksAgo * 7);
        const end = new Date(start);
        end.setDate(start.getDate() + 6);
        end.setHours(23, 59, 59, 999);

        const label =
          weeksAgo === 0
            ? "This week"
            : weeksAgo === 1
            ? "Last week"
            : `${weeksAgo} wks ago`;

        return {
          key: start.toISOString(),
          label,
          range: `${formatShortDate(start)} – ${formatShortDate(end)}`,
          start,
          end,
          count: 0,
        };
      });

      let completedTotal = 0;
      let completedRecent = 0;
      const overdue = [];
      let onTrack = 0;

      tasks.forEach((task) => {
        if (task.status === "Completed") {
          completedTotal += 1;
          const ts = parseTaskTimestamp(task);
          if (ts) {
            const match = buckets.find((b) => ts >= b.start && ts <= b.end);
            if (match) {
              match.count += 1;
              completedRecent += 1;
            }
          }
        } else if (isTaskOverdue(task, now)) {
          overdue.push(task);
        } else {
          onTrack += 1;
        }
      });

      overdue.sort((a, b) => {
        const aTime = getTaskDueDateTime(a)?.getTime() ?? 0;
        const bTime = getTaskDueDateTime(b)?.getTime() ?? 0;
        return aTime - bTime;
      });

      const peak = Math.max(...buckets.map((b) => b.count), 1);

      return {
        weeklyBuckets: buckets,
        maxCount: peak,
        completedLast4Weeks: completedRecent,
        overdueTasks: overdue,
        onTrackCount: onTrack,
        completedCount: completedTotal,
      };
    }, [tasks]);

  const totalCount = tasks.length;
  const overdueCount = overdueTasks.length;

  // SVG donut geometry
  const size = 112;
  const strokeWidth = 11;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = useMemo(() => {
    if (totalCount === 0) return [];
    const raw = [
      { key: "overdue", count: overdueCount, color: "#f43f5e" },
      { key: "completed", count: completedCount, color: "#10b981" },
      { key: "ontrack", count: onTrackCount, color: "#4f46e5" },
    ].filter((s) => s.count > 0);

    let offset = 0;
    return raw.map((seg) => {
      const length = (seg.count / totalCount) * circumference;
      const item = { ...seg, length, offset };
      offset += length;
      return item;
    });
  }, [totalCount, overdueCount, completedCount, onTrackCount, circumference]);

  const now = new Date();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Completed per week bar chart */}
      <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/85 p-5">
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <div className="flex items-center gap-2">
              <IoTrendingUpOutline className="text-indigo-600 text-base" />
              <h3 className="text-sm font-semibold text-slate-900">
                Completed per week
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Tasks finished over the last 4 weeks
            </p>
          </div>
          <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold tabular-nums">
            {completedLast4Weeks} in 4 wks
          </span>
        </div>

        {/* Chart area */}
        <div className="relative pt-6">
          {/* Horizontal grid lines */}
          <div
            className="absolute inset-x-0 top-6 bottom-12 flex flex-col justify-between pointer-events-none"
            aria-hidden="true"
          >
            <div className="border-t border-dashed border-slate-200/80" />
            <div className="border-t border-dashed border-slate-200/80" />
            <div className="border-t border-slate-200" />
          </div>

          <div className="relative grid grid-cols-4 gap-3 sm:gap-6 items-end h-44 pb-12">
            {weeklyBuckets.map((bucket, index) => {
              const isCurrentWeek = index === weeklyBuckets.length - 1;
              const pct =
                bucket.count === 0
                  ? 0
                  : Math.max(14, Math.round((bucket.count / maxCount) * 100));

              return (
                <div
                  key={bucket.key}
                  className="group relative flex flex-col items-center justify-end h-full"
                >
                  {/* Count label */}
                  <span
                    className={`text-xs font-semibold tabular-nums mb-1.5 transition-colors ${
                      bucket.count > 0
                        ? isCurrentWeek
                          ? "text-indigo-600"
                          : "text-slate-700"
                        : "text-slate-300"
                    }`}
                  >
                    {bucket.count}
                  </span>

                  {/* Bar */}
                  <div className="w-full max-w-[56px] flex-1 flex items-end justify-center">
                    <div
                      title={`${bucket.label} (${bucket.range}): ${bucket.count} completed`}
                      className={`w-full rounded-t-lg transition-all duration-300 ${
                        bucket.count === 0
                          ? "h-1.5 rounded-full bg-slate-200/80"
                          : isCurrentWeek
                          ? "bg-indigo-600 group-hover:bg-indigo-700 shadow-xs"
                          : "bg-indigo-200 group-hover:bg-indigo-400"
                      }`}
                      style={bucket.count > 0 ? { height: `${pct}%` } : undefined}
                    />
                  </div>

                  {/* X-axis label */}
                  <div className="absolute -bottom-11 inset-x-0 text-center">
                    <p
                      className={`text-[11px] font-medium truncate ${
                        isCurrentWeek ? "text-slate-900" : "text-slate-500"
                      }`}
                    >
                      {bucket.label}
                    </p>
                    <p className="text-[10px] text-slate-400 hidden sm:block truncate">
                      {bucket.range}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Overdue count & breakdown card */}
      <div className="bg-white rounded-xl border border-slate-200/85 p-5 flex flex-col">
        <div className="flex items-start justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Overdue overview
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Task status breakdown
            </p>
          </div>
          {overdueCount > 0 ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200/80 text-xs font-medium">
              <IoAlertCircleOutline className="text-xs" />
              Needs focus
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-xs font-medium">
              <IoCheckmarkCircleOutline className="text-xs" />
              On track
            </span>
          )}
        </div>

        {/* Ring + legend */}
        <div className="flex items-center gap-5">
          <div className="relative shrink-0" style={{ width: size, height: size }}>
            <svg width={size} height={size} className="-rotate-90">
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="#f1f5f9"
                strokeWidth={strokeWidth}
              />
              {segments.map((seg) => (
                <circle
                  key={seg.key}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${seg.length} ${circumference}`}
                  strokeDashoffset={-seg.offset}
                  className="transition-all duration-300"
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className={`text-2xl font-semibold tabular-nums leading-none ${
                  overdueCount > 0 ? "text-rose-600" : "text-slate-900"
                }`}
              >
                {overdueCount}
              </span>
              <span className="text-[10px] font-medium text-slate-400 mt-1">
                overdue
              </span>
            </div>
          </div>

          <ul className="flex-1 space-y-2 text-xs">
            <li className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-600">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                Overdue
              </span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {overdueCount}
              </span>
            </li>
            <li className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-600">
                <span className="w-2 h-2 rounded-full bg-indigo-600" />
                On track
              </span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {onTrackCount}
              </span>
            </li>
            <li className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-600">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Completed
              </span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {completedCount}
              </span>
            </li>
          </ul>
        </div>

        {/* Top overdue tasks list */}
        <div className="mt-4 pt-3.5 border-t border-slate-100 flex-1">
          {overdueTasks.length === 0 ? (
            <p className="text-xs text-slate-500">
              No overdue tasks right now.
            </p>
          ) : (
            <ul className="space-y-2">
              {overdueTasks.slice(0, 3).map((task) => {
                const style = getCategoryStyle(task.category);
                return (
                  <li
                    key={task.id}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${style.dot}`}
                      />
                      <span className="text-slate-700 truncate font-medium">
                        {task.title}
                      </span>
                    </span>
                    <span className="text-[11px] font-medium text-rose-600 shrink-0 tabular-nums">
                      {formatOverdueAgo(task, now)}
                    </span>
                  </li>
                );
              })}
              {overdueTasks.length > 3 && (
                <li className="text-[11px] text-slate-400">
                  +{overdueTasks.length - 3} more overdue
                </li>
              )}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardCharts;

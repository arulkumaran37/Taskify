import { useEffect, useState } from "react";
import { IoTimeOutline, IoAlertCircleOutline } from "react-icons/io5";

const DeadlineNotifier = ({ deadline, isCompleted = false }) => {
  const [timeState, setTimeState] = useState(() => computeTimeLeft(deadline));

  useEffect(() => {
    if (!deadline || isCompleted) {
      setTimeState(null);
      return;
    }

    setTimeState(computeTimeLeft(deadline));

    const interval = setInterval(() => {
      const next = computeTimeLeft(deadline);
      setTimeState(next);
      if (next?.overdue) {
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [deadline, isCompleted]);

  if (!deadline || isCompleted || !timeState) return null;

  if (timeState.overdue) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200/80">
        <IoAlertCircleOutline className="text-[13px]" />
        Overdue
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium tabular-nums border ${
        timeState.urgent
          ? "bg-amber-50 text-amber-700 border-amber-200/80"
          : "bg-slate-50 text-slate-600 border-slate-200/80"
      }`}
    >
      <IoTimeOutline className="text-[13px]" />
      {timeState.label}
    </span>
  );
};

function computeTimeLeft(deadline) {
  if (!deadline) return null;
  const deadlineDate = new Date(deadline);
  if (Number.isNaN(deadlineDate.getTime())) return null;

  const diff = deadlineDate - new Date();
  if (diff <= 0) {
    return { overdue: true, urgent: false, label: "Overdue" };
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  const urgent = days === 0 && hours < 3;

  let label;
  if (days > 0) {
    label = `${days}d ${hours}h ${minutes}m`;
  } else if (hours > 0) {
    label = `${hours}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`;
  } else {
    label = `${minutes}m ${String(seconds).padStart(2, "0")}s`;
  }

  return { overdue: false, urgent, label };
}

export default DeadlineNotifier;

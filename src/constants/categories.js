export const PRESET_CATEGORIES = [
  "Work",
  "Personal",
  "Study",
  "Health",
  "Finance",
  "Errands",
];

const CATEGORY_STYLES = {
  work: {
    pill: "bg-blue-50 text-blue-700 border-blue-200/80",
    dot: "bg-blue-500",
    activeChip: "bg-blue-600 text-white border-blue-600",
  },
  personal: {
    pill: "bg-violet-50 text-violet-700 border-violet-200/80",
    dot: "bg-violet-500",
    activeChip: "bg-violet-600 text-white border-violet-600",
  },
  study: {
    pill: "bg-sky-50 text-sky-700 border-sky-200/80",
    dot: "bg-sky-500",
    activeChip: "bg-sky-600 text-white border-sky-600",
  },
  health: {
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    dot: "bg-emerald-500",
    activeChip: "bg-emerald-600 text-white border-emerald-600",
  },
  finance: {
    pill: "bg-amber-50 text-amber-700 border-amber-200/80",
    dot: "bg-amber-500",
    activeChip: "bg-amber-500 text-white border-amber-500",
  },
  errands: {
    pill: "bg-rose-50 text-rose-700 border-rose-200/80",
    dot: "bg-rose-500",
    activeChip: "bg-rose-600 text-white border-rose-600",
  },
};

const DEFAULT_STYLE = {
  pill: "bg-slate-100 text-slate-700 border-slate-200/80",
  dot: "bg-slate-400",
  activeChip: "bg-slate-800 text-white border-slate-800",
};

export function getCategoryStyle(category) {
  if (!category) return DEFAULT_STYLE;
  return CATEGORY_STYLES[category.trim().toLowerCase()] || DEFAULT_STYLE;
}

export function getUniqueCategories(tasks = []) {
  const seen = new Map();
  tasks.forEach((task) => {
    const raw = task.category?.trim();
    if (!raw) return;
    const key = raw.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, raw);
    }
  });
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
}

import { Link, useLocation } from "react-router-dom";
import Logo from "../../assets/logo.png";
import {
  IoHomeOutline,
  IoCheckmarkDoneOutline,
  IoListOutline,
  IoStarOutline,
  IoPersonOutline,
  IoCloseOutline,
  IoTrashOutline,
} from "react-icons/io5";
import {
  getCategoryStyle,
  getUniqueCategories,
} from "../../constants/categories.js";

const SideBar = ({ tasks = [], trashCount = 0, isOpen = false, onClose }) => {
  const location = useLocation();

  const totalCount = tasks.length;
  const importantCount = tasks.filter(
    (t) => t.important === "Yes" || t.important === true
  ).length;
  const completedCount = tasks.filter((t) => t.status === "Completed").length;
  const completionRate =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const categories = getUniqueCategories(tasks);
  const activeCategory = new URLSearchParams(location.search).get("category");

  const navlinks = [
    {
      name: "Home",
      path: "/home",
      matchPaths: ["/", "/home"],
      icon: IoHomeOutline,
      count: null,
    },
    {
      name: "All Tasks",
      path: "/alltasks",
      matchPaths: ["/alltasks"],
      icon: IoListOutline,
      count: totalCount,
    },
    {
      name: "Important",
      path: "/important",
      matchPaths: ["/important"],
      icon: IoStarOutline,
      count: importantCount,
    },
    {
      name: "Completed",
      path: "/completed",
      matchPaths: ["/completed"],
      icon: IoCheckmarkDoneOutline,
      count: completedCount,
    },
    {
      name: "Trash",
      path: "/trash",
      matchPaths: ["/trash"],
      icon: IoTrashOutline,
      count: trashCount,
    },
  ];

  const isLinkActive = (matchPaths) => matchPaths.includes(location.pathname);

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200/80 flex flex-col transition-transform duration-200 ease-out lg:translate-x-0 ${
          isOpen ? "translate-x-0 shadow-xl lg:shadow-none" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100">
          <Link
            to="/home"
            onClick={onClose}
            className="flex-1 h-16 overflow-hidden flex items-center justify-center lg:justify-center"
            aria-label="Taskify Home"
          >
            <img
              src={Logo}
              alt="Taskify"
              className="h-40 w-40 max-w-none object-contain translate-y-1"
            />
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="lg:hidden shrink-0 p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            aria-label="Close sidebar"
          >
            <IoCloseOutline className="text-xl" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-5 overflow-y-auto">
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>
          <ul className="space-y-1">
            {navlinks.map((link) => {
              const Icon = link.icon;
              const active = isLinkActive(link.matchPaths);

              return (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    onClick={onClose}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                      active
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        className={`text-lg ${
                          active ? "text-indigo-600" : "text-slate-400"
                        }`}
                      />
                      <span>{link.name}</span>
                    </span>
                    {link.count !== null && (
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-full tabular-nums ${
                          active
                            ? "bg-indigo-100 text-indigo-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {link.count}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>

          {categories.length > 0 && (
            <div className="mt-6 pt-6 border-t border-slate-100">
              <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Categories
              </p>
              <ul className="space-y-1">
                {categories.map((cat) => {
                  const count = tasks.filter(
                    (t) => (t.category || "").trim().toLowerCase() === cat.toLowerCase()
                  ).length;
                  const active =
                    location.pathname === "/alltasks" &&
                    activeCategory?.toLowerCase() === cat.toLowerCase();
                  const style = getCategoryStyle(cat);

                  return (
                    <li key={cat}>
                      <Link
                        to={`/alltasks?category=${encodeURIComponent(cat)}`}
                        onClick={onClose}
                        className={`flex items-center justify-between px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                          active
                            ? "bg-indigo-50 text-indigo-700"
                            : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${style.dot}`} />
                          <span className="truncate">{cat}</span>
                        </span>
                        <span
                          className={`text-xs font-medium px-2 py-0.5 rounded-full tabular-nums ${
                            active
                              ? "bg-indigo-100 text-indigo-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {count}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className="mt-6 pt-6 border-t border-slate-100">
            <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Account
            </p>
            <Link
              to="/profile"
              onClick={onClose}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                location.pathname === "/profile"
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
              }`}
            >
              <IoPersonOutline
                className={`text-lg ${
                  location.pathname === "/profile"
                    ? "text-indigo-600"
                    : "text-slate-400"
                }`}
              />
              <span>Profile</span>
            </Link>
          </div>
        </nav>

        {/* Footer Progress Bar */}
        <div className="p-4 border-t border-slate-100">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-medium text-slate-500">
              Progress
            </span>
            <span className="text-xs font-semibold text-indigo-600 tabular-nums">
              {completionRate}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${completionRate}%` }}
            />
          </div>
        </div>
      </aside>
    </>
  );
};

export default SideBar;

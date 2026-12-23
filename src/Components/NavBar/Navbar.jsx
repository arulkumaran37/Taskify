import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  IoNotificationsOutline,
  IoSearchOutline,
  IoAddOutline,
  IoMenuOutline,
  IoCloseOutline,
  IoPersonOutline,
  IoLogOutOutline,
  IoCheckmarkCircleOutline,
} from "react-icons/io5";
import { CgProfile } from "react-icons/cg";
import { toast } from "react-toastify";
import AddTaskPopup from "../AddTaskPopUp/addtaskpopup.jsx";
import { signInWithGoogle, logout, onAuthChange } from "../../firebase";
import { isTaskDueNow } from "../../utils/taskDates.js";

const PAGE_TITLES = {
  "/": "Dashboard",
  "/home": "Dashboard",
  "/alltasks": "All Tasks",
  "/important": "Important",
  "/completed": "Completed",
  "/trash": "Trash",
  "/profile": "Profile",
};

function Navbar({
  searchTerm,
  setSearchTerm,
  tasks,
  onMarkNotified,
  onCreateTask,
  onOpenSidebar,
}) {
  const [showPopup, setShowPopup] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [user, setUser] = useState(null);

  const location = useLocation();
  const navigate = useNavigate();

  const notificationsRef = useRef(null);
  const profileRef = useRef(null);

  const pageTitle = PAGE_TITLES[location.pathname] || "Taskify";

  // Request browser notification permission once safely
  useEffect(() => {
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }
  }, []);

  // Listen for Firebase auth changes
  useEffect(() => {
    const unsub = onAuthChange((u) => {
      setUser(u);
    });
    return () => unsub && unsub();
  }, []);

  // Poll for due tasks (date-only tasks trigger at end of day 23:59, matching dashboard overdue logic)
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const dueTasks = tasks.filter(
        (task) => isTaskDueNow(task, now) && !task.notified
      );

      if (dueTasks.length > 0) {
        setNotifications((prev) => [...dueTasks, ...prev]);

        dueTasks.forEach((task) => {
          if (
            typeof Notification !== "undefined" &&
            Notification.permission === "granted"
          ) {
            new Notification("Task Due", {
              body: `${task.title} is due now!`,
            });
          }
          onMarkNotified?.(task.id);
        });
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [tasks, onMarkNotified]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target)
      ) {
        setShowDropdown(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const clearNotifications = () => setNotifications([]);

  const handleLogin = async () => {
    try {
      await signInWithGoogle();
      setShowProfileMenu(false);
    } catch (err) {
      console.error("Login error:", err);
      if (
        err?.code !== "auth/popup-closed-by-user" &&
        err?.code !== "auth/cancelled-popup-request"
      ) {
        toast.error(
          err?.code ? `Sign-in failed (${err.code})` : "Sign-in failed"
        );
      }
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      setShowProfileMenu(false);
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  const goToProfile = () => {
    setShowProfileMenu(false);
    navigate("/profile");
  };

  return (
    <>
      <header className="fixed top-0 left-0 lg:left-64 right-0 h-16 bg-white/85 backdrop-blur-md border-b border-slate-200/80 z-30">
        <div className="h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 sm:gap-4">
          {/* Left: Menu trigger + page title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onOpenSidebar}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              aria-label="Open navigation menu"
            >
              <IoMenuOutline className="text-xl" />
            </button>
            <h1 className="text-base sm:text-lg font-semibold text-slate-900 tracking-tight truncate">
              {pageTitle}
            </h1>
          </div>

          {/* Center: Search */}
          <div className="relative flex-1 max-w-md hidden sm:block">
            <IoSearchOutline className="text-slate-400 text-[17px] absolute top-1/2 -translate-y-1/2 left-3 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              placeholder="Search tasks..."
              className="w-full h-9 bg-slate-100/80 hover:bg-slate-100 focus:bg-white border border-transparent focus:border-indigo-300 rounded-lg pl-9 pr-8 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/15 transition-all"
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-slate-400 hover:text-slate-700"
                aria-label="Clear search"
              >
                <IoCloseOutline className="text-base" />
              </button>
            )}
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowPopup(true)}
              aria-label="New task"
              className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white text-sm font-medium shadow-xs transition-colors"
            >
              <IoAddOutline className="text-lg" />
              <span className="hidden sm:inline">New task</span>
            </button>

            {/* Notifications */}
            <div ref={notificationsRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowDropdown((prev) => !prev);
                  setShowProfileMenu(false);
                }}
                className="relative p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                aria-label="Notifications"
              >
                <IoNotificationsOutline className="text-[20px]" />
                {notifications.length > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 flex items-center justify-center bg-rose-500 text-white text-[10px] font-semibold rounded-full ring-2 ring-white tabular-nums">
                    {notifications.length > 9 ? "9+" : notifications.length}
                  </span>
                )}
              </button>

              {showDropdown && (
                <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-50 animate-modal-in">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                    <h3 className="font-semibold text-sm text-slate-900">
                      Notifications
                    </h3>
                    {notifications.length > 0 && (
                      <button
                        type="button"
                        onClick={clearNotifications}
                        className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                      >
                        Clear all
                      </button>
                    )}
                  </div>

                  <div className="max-h-72 overflow-y-auto">
                    {notifications.length > 0 ? (
                      notifications.map((task, idx) => (
                        <div
                          key={`${task.id}-${idx}`}
                          className="flex items-start gap-2.5 px-4 py-3 border-b last:border-none border-slate-100 hover:bg-slate-50 transition-colors"
                        >
                          <span className="mt-1 w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-800 truncate">
                              {task.title}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Due {task.dueDate}
                              {task.dueTime ? ` at ${task.dueTime}` : ""}
                            </p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="px-4 py-8 text-center">
                        <IoCheckmarkCircleOutline className="mx-auto text-2xl text-slate-300 mb-1.5" />
                        <p className="text-sm text-slate-500">No notifications yet.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowProfileMenu((prev) => !prev);
                  setShowDropdown(false);
                }}
                className="flex items-center justify-center w-9 h-9 rounded-full hover:ring-2 hover:ring-slate-200 transition-all overflow-hidden"
                aria-label="Account menu"
              >
                {user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || "Profile"}
                    className="w-9 h-9 rounded-full object-cover"
                  />
                ) : (
                  <CgProfile className="text-slate-500 text-2xl" />
                )}
              </button>

              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-xl shadow-lg p-1.5 z-50 animate-modal-in">
                  {user ? (
                    <>
                      <div className="px-3 py-2.5 border-b border-slate-100 mb-1">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {user.displayName}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {user.email}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={goToProfile}
                        className="flex items-center gap-2.5 w-full text-left px-3 py-2 rounded-lg text-sm text-slate-700 hover:bg-slate-100 transition-colors"
                      >
                        <IoPersonOutline className="text-base text-slate-400" />
                        <span>View profile</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex items-center gap-2.5 w-full text-left px-3 py-2 rounded-lg text-sm text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <IoLogOutOutline className="text-base" />
                        <span>Sign out</span>
                      </button>
                    </>
                  ) : (
                    <div className="p-2">
                      <button
                        type="button"
                        onClick={handleLogin}
                        className="w-full h-9 inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors"
                      >
                        Sign in with Google
                      </button>
                      <button
                        type="button"
                        onClick={goToProfile}
                        className="w-full mt-1.5 h-8 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                      >
                        Open profile page
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {showPopup && (
        <AddTaskPopup
          onClose={() => setShowPopup(false)}
          onTaskCreate={onCreateTask}
        />
      )}
    </>
  );
}

export default Navbar;

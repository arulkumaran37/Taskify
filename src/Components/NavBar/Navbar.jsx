// src/components/Navbar.jsx
import { useState, useEffect, useRef } from "react";
import { IoIosNotificationsOutline } from "react-icons/io";
import { CgProfile } from "react-icons/cg";
import { IoAddCircleSharp, IoSearchOutline } from "react-icons/io5";
import AddTaskPopup from "../AddTaskPopUp/addtaskpopup.jsx";
import { useLocation, useNavigate } from "react-router-dom";

// Firebase helpers (adjust path if your firebase.js is elsewhere)
import { signInWithGoogle, logout, onAuthChange } from "../../firebase";

// Import your profile page (you requested this import)
import ProfilePage from "../Profile.jsx"
function Navbar({ setSearchTerm, tasks, setTasks }) {
  const [showPopup, setShowPopup] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const [user, setUser] = useState(null);

  const location = useLocation();
  const navigate = useNavigate();

  const notificationsRef = useRef();
  const profileRef = useRef();

  const navlinks = [
    { name: "Tasks Home", href: "/home" },
    { name: "Important Tasks", href: "/important" },
    { name: "Completed Tasks", href: "/completed" },
    { name: "All Tasks", href: "/alltasks" },
  ];

  // Request notification permission once
  useEffect(() => {
    if (Notification && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  // Listen for Firebase auth changes
  useEffect(() => {
    const unsub = onAuthChange((u) => {
      setUser(u);
    });
    return () => unsub && unsub();
  }, []);

  // Poll for due tasks (your existing logic)
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const dueTasks = tasks.filter((task) => {
        if (!task.dueDate) return false;
        const taskTime = new Date(`${task.dueDate}T${task.dueTime || "00:00"}`);
        return taskTime <= now && !task.notified;
      });

      if (dueTasks.length > 0) {
        setNotifications((prev) => [...prev, ...dueTasks]);

        dueTasks.forEach((task) => {
          if (Notification && Notification.permission === "granted") {
            new Notification("Task Due!", {
              body: `${task.title} is due now!`,
              icon: "/task-icon.png",
            });
          }
        });

        setTasks((prevTasks) =>
          prevTasks.map((t) =>
            dueTasks.some((dt) => dt.id === t.id) ? { ...t, notified: true } : t
          )
        );
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [tasks, setTasks]);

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

  // Auth handlers
  const handleLogin = async () => {
    try {
      await signInWithGoogle();
      setShowProfileMenu(false);
    } catch (err) {
      console.error("Login error:", err);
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

  // Navigate to profile page
  const goToProfile = () => {
    setShowProfileMenu(false);
    navigate("/profile");
  };

  return (
    <>
      <div className="fixed top-0 left-64 right-0 h-16 bg-white shadow-sm flex items-center justify-between p-4 z-40">
        {/* Left: current page title */}
        <span className="font-semibold text-xl text-[#696565] ml-10">
          {navlinks.find((link) => link.href === location.pathname)?.name || ""}
        </span>

        {/* Center: search */}
        <div className="relative flex-grow max-w-xl mx-8">
          <IoSearchOutline className="text-gray-600 text-xl absolute top-3 left-3" />
          <input
            type="text"
            placeholder="Search..."
            className="bg-[#E4E4E4] border border-gray-300 rounded-md p-2 pl-10 w-full focus:outline-none focus:ring-2 focus:ring-blue-300"
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Add new task */}
        <button
          onClick={() => setShowPopup(true)}
          className="bg-[#546FFF] hover:bg-[#6d83ff] rounded-3xl text-white p-2 flex items-center space-x-2"
        >
          <IoAddCircleSharp className="text-white text-xl" />
          <span>Add New</span>
        </button>

        {/* Notifications */}
        <div ref={notificationsRef} className="relative ml-4">
          <IoIosNotificationsOutline
            className={`text-gray-600 text-3xl cursor-pointer transition-transform ${
              notifications.length > 0 ? "animate-pulse" : ""
            }`}
            onClick={() => {
              setShowDropdown((prev) => !prev);
              setShowProfileMenu(false);
            }}
          />
          {notifications.length > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full px-1">
              {notifications.length}
            </span>
          )}

          {showDropdown && (
            <div className="absolute right-0 mt-2 w-64 bg-white shadow-lg rounded p-2 z-50">
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-semibold text-sm">Notifications</h3>
                <button
                  onClick={clearNotifications}
                  className="text-xs text-red-500 hover:underline"
                >
                  Clear
                </button>
              </div>

              {notifications.length > 0 ? (
                notifications.map((task) => (
                  <div
                    key={`${task.id}-${task.notified}`}
                    className="p-2 border-b last:border-none text-sm"
                  >
                    {task.title} is due!
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-sm">No new notifications</p>
              )}
            </div>
          )}
        </div>

        {/* Profile (avatar or icon) */}
        <div ref={profileRef} className="relative">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt="profile"
              className="w-9 h-9 rounded-full mr-10 cursor-pointer object-cover"
              onClick={() => {
                setShowProfileMenu((prev) => !prev);
                setShowDropdown(false);
              }}
            />
          ) : (
            <CgProfile
              className="text-gray-600 text-3xl mr-10 cursor-pointer"
              onClick={() => {
                setShowProfileMenu((prev) => !prev);
                setShowDropdown(false);
              }}
            />
          )}

          {/* Profile dropdown */}
          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-white shadow-lg rounded p-3 z-50">
              {user ? (
                <>
                  <div className="mb-2 border-b pb-2">
                    <p className="text-sm font-semibold">{user.displayName}</p>
                    <p className="text-xs text-gray-500">{user.email}</p>
                  </div>

                  <button
                    onClick={goToProfile}
                    className="block w-full text-left px-2 py-2 hover:bg-blue-200 text-sm"
                  >
                    Profile
                  </button>

                  <button className="block w-full text-left px-2 py-2 hover:bg-blue-200 text-sm">
                    Settings
                  </button>

                  <button
                    onClick={handleLogout}
                    className="block w-full text-left px-2 py-2 hover:bg-red-100 text-sm text-red-500"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <div className="flex flex-col gap-2">
                  <button
                    onClick={handleLogin}
                    className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 text-sm"
                  >
                    Sign in with Google
                  </button>
                  <p className="text-xs text-gray-500 mt-1">
                    Sign-in to see profile & sync tasks
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Add Task Popup */}
      {showPopup && (
        <AddTaskPopup
          onClose={() => setShowPopup(false)}
          onTaskCreate={() => setShowPopup(false)}
        />
      )}
    </>
  );
}

export default Navbar;

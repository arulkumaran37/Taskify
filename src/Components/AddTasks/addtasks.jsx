import { useState } from "react";
import { IoAddOutline } from "react-icons/io5";
import AddTaskPopup from "../AddTaskPopUp/addtaskpopup.jsx";

const AddTask = ({ onTaskCreate }) => {
  const [showPopup, setShowPopup] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setShowPopup(true)}
        className="w-full group flex items-center justify-between gap-4 rounded-xl border border-dashed border-slate-300 hover:border-indigo-400 bg-white hover:bg-indigo-50/30 px-5 py-4 text-left transition-all"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 group-hover:bg-indigo-600 text-indigo-600 group-hover:text-white flex items-center justify-center transition-colors">
            <IoAddOutline className="text-xl" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Add a new task
            </p>
            <p className="text-xs text-slate-500">
              Create a task with a category, priority, or due date.
            </p>
          </div>
        </div>

        <span className="hidden sm:inline-flex items-center h-8 px-3 rounded-lg bg-slate-100 group-hover:bg-indigo-600 text-xs font-medium text-slate-700 group-hover:text-white transition-colors">
          Create
        </span>
      </button>

      {showPopup && (
        <AddTaskPopup
          onClose={() => setShowPopup(false)}
          onTaskCreate={onTaskCreate}
        />
      )}
    </>
  );
};

export default AddTask;

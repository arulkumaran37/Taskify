import React, { useState, useEffect, useRef } from "react";
import { toast } from "react-toastify";

const AddTaskPopup = ({ onClose, onTaskCreate, taskToEdit }) => {
  const [task, setTask] = useState({
    title: '',
    description: '',
    status: '',
    important: false, // Default to false
    dueDate: '',
    dueTime: '',
  });
  const popupRef = useRef(null);

  useEffect(() => {
    if (taskToEdit) {
      setTask({
        ...taskToEdit,
        important: taskToEdit.important === 'Yes', // Ensure the checkbox reflects the correct state
        dueDate: taskToEdit.dueDate || '',
        dueTime: taskToEdit.dueTime || '',
      });
    }
  }, [taskToEdit]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setTask({
      ...task,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Only show toast if all required fields are filled
    if (task.title.trim() && task.description.trim() && task.status && task.dueDate && task.dueTime) {
      onTaskCreate({ ...task, important: task.important ? "Yes" : "No" });
      updatePop();
      onClose();
    }
    // else do nothing (no toast)
  };

  const handleClickOutside = (e) => {
    if (popupRef.current && !popupRef.current.contains(e.target)) {
      onClose();
    }
  };

  useEffect(() => {
    window.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const updatePop = () => {
    const message = taskToEdit ? "updated" : "created";
    toast.success(`Task ${message} successfully!`, {
      className: "toast-update",
    });
  };

  return (
    <div className="fixed justify-center items-center flex overflow-x-hidden inset-0 z-50">
    <div className="relative">
      <div ref={popupRef} className="bg-white rounded-lg shadow-lg p-7 w-170 h-110">
        <h1 className="text-3xl text-[#546FFF] font-semibold mb-10">Create <span className="text-black font-semibold">Task</span></h1>
        <form onSubmit={handleSubmit} className="grid gap-2">
          <label htmlFor="title" className="font-semibold text-2xl">
            Task Title
          </label>
          <input
            type="text"
            id="title"
            name="title"
            value={task.title}
            onChange={handleInputChange}
            required
            className=" border-[#546FFF] border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 w-1/2"
          />
          <label htmlFor="description" className="font-semibold">
            Description:
          </label>
          <textarea
            id="description"
            name="description"
            value={task.description}
            onChange={handleInputChange}
            required
            className="border-[#546FFF] border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none w-1/2 h-34"
          />

          <div className="absolute right-3">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col flex-1">
              <label htmlFor="dueDate" className="font-semibold text-2xl mb-2">Due Date:</label>
              <input
                type="date"
                id="dueDate"
                name="dueDate"
                value={task.dueDate}
                onChange={handleInputChange}
                required
                className="border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
            <div className="flex flex-col flex-1">
              <label htmlFor="dueTime" className="font-semibold text-2xl mb-2">Due Time:</label>
              <input
                type="time"
                id="dueTime"
                name="dueTime"
                value={task.dueTime}
                onChange={handleInputChange}
                required
                className="border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
          </div>
          <label className="font-semibold">Status:</label>
          <div className="flex gap-4 items-center">
            <input
              type="radio"
              id="complete"
              name="status"
              value="Completed"
              checked={task.status === "Completed"}
              onChange={handleInputChange}
              required
              className="accent-blue-500"
            />
            <label htmlFor="complete" className="mr-4">
              Completed
            </label>
            <input
              type="radio"
              id="inprogress"
              name="status"
              value="Inprogress"
              checked={task.status === "Inprogress"}
              onChange={handleInputChange}
              required
              className="accent-blue-500"
            />
            <label htmlFor="inprogress">In Progress</label>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="important"
              name="important"
              checked={task.important}
              onChange={handleInputChange}
              className="accent-yellow-500"
            />
            <label htmlFor="important">Important</label>
          </div>
          <div className="flex justify-end gap-3 mt-4">
            <button
              type="button"
              className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold"
              onClick={onClose}
            >
              Close
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded bg-blue-600 hover:bg-blue-700 text-white font-semibold"
            >
              {taskToEdit ? "Update" : "Create"}
            </button>
          </div>
          </div>
        </form>
      </div>
    </div>
    </div>
  );
};

export default AddTaskPopup;

import { useState, useEffect, useRef } from "react";
import { toast } from "react-toastify";

const AddTaskPopup = ({ onClose, onTaskCreate, taskToEdit }) => {
  const [task, setTask] = useState({
    title: '',
    description: '',
    status: 'Inprogress',
    important: false, 
    dueDate: '',
    dueTime: '',
  });
  const popupRef = useRef(null);

  useEffect(() => {
    if (taskToEdit) {
      setTask({
        ...taskToEdit,
        important: taskToEdit.important === 'Yes', 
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

  if (task.title && task.description && task.dueDate && task.dueTime) {
    onTaskCreate({
      ...task,
      important: task.important ? "Yes" : "No",
      notified: taskToEdit ? taskToEdit.notified : false, // 👈 keep notified status
    });
    updatePop();
    onClose();
  }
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
      <div ref={popupRef} className="bg-[#caddff] rounded-lg shadow-lg p-7 w-170 h-110">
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

          <div className="absolute right-20">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col w-50">
              <label htmlFor="dueDate" className="font-semibold text-2xl mb-2">Due Date:</label>
              <input
                type="date"
                id="dueDate"
                name="dueDate"
                value={task.dueDate}
                onChange={handleInputChange}
                className="border border-gray-300 bg-[#3351fa8f] rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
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
                className="mb-4 border border-gray-300 bg-[#3351fa8f] rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
          </div>


          { taskToEdit && (
          <div className="  ">
          <label className="font-semibold text-2xl mt-5">Status:</label> 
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
                      </div>
            )}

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

import { ToastContainer, toast } from "react-toastify"; 
import AddTaskPopup from "../Components/AddTaskPopUp/addtaskpopup.jsx";
import Timer from "../Components/timer/timer.jsx";
import { useState } from "react";
import { HiDotsVertical } from "react-icons/hi";

const AllTasks = ({ tasks, setTasks, searchTerm }) => {
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [currentTask, setCurrentTask] = useState(null);
  const [activeMenuId, setActiveMenuId] = useState(null);

  const duplicatetasks = (newTask) => {
    setTasks([...tasks, { ...newTask, id: Date.now() }]);
    setIsPopupOpen(false);
  };

  const handleEdit = (taskId) => {
    const taskToEdit = tasks.find((task) => task.id === taskId);
    setCurrentTask(taskToEdit);
    setIsPopupOpen(true);
  };

  const handleDelete = (taskId) => {
    setTasks(tasks.filter((task) => task.id !== taskId));
    toast.warning(`Task deleted successfully`);
  };

  const handleShare = (task) => {
    if (navigator.share) {
      navigator.share({
        title: task.title,
        text: task.description,
        time: `${task.dueDate} ${task.dueTime || ""}`,
      });
    } else {
      navigator.clipboard.writeText(`${task.title} - ${task.description}`);
      toast.info("Task info copied to clipboard!");
    }
    setActiveMenuId(null); 
  };

  const handleClosePopup = () => {
    setIsPopupOpen(false);
    setCurrentTask(null);
  };

  const handleTaskUpdate = (updatedTask) => {
    setTasks(
      tasks.map((task) => (task.id === updatedTask.id ? updatedTask : task))
    );
    handleClosePopup();
  };

  const filteredTasks = tasks.filter((task) =>
    task.title.toLowerCase().includes((searchTerm || "").toLowerCase())
  );

  return (
    <div className="px-4 py-1">
      <div className="mt-8">
        {filteredTasks.length === 0 ? (
          <p className="text-3xl mt-32 flex items-center justify-center text-gray-500 text-center">
            No tasks available
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTasks.map((task) => (
              <div
                key={task.id}
                className="bg-[#546FFF] rounded-lg text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between"
              >
                <div className="flex-1">
                  <h2 className="text-xl font-semibold mb-2">{task.title}</h2>
                  <p className="text-gray-200 mb-2">{task.description}</p>
                  <div className="flex gap-4 text-sm flex-wrap">
                    <div className="px-2 py-1 rounded bg-blue-100 text-blue-700 font-medium">
                      {task.status}
                    </div>
                    {task.important === "Yes" && (
                      <div className="px-2 py-1 rounded bg-yellow-100 text-yellow-700 font-medium">
                        Important
                      </div>
                    )}
                    {task.dueDate && task.dueTime && (
                      <Timer deadline={`${task.dueDate}T${task.dueTime}`} />
                    )}
                  </div>
                </div>

                <div className="relative mt-4 sm:mt-0 sm:ml-6">
                  <HiDotsVertical
                    className="cursor-pointer  text-white text-1xl"
                    onClick={() =>
                      setActiveMenuId(activeMenuId === task.id ? null : task.id)
                    }
                  />

                  {activeMenuId === task.id && (
                    <div className="absolute right-0 mt-2 w-36 bg-white text-gray-800 rounded shadow-lg z-50">
                      <button
                        onClick={() => { handleEdit(task.id); setActiveMenuId(null); }}
                        className="block w-full text-left px-4 py-2 hover:bg-gray-100 text-sm"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => { handleDelete(task.id); setActiveMenuId(null); }}
                        className="block w-full text-left px-4 py-2 hover:bg-gray-100 text-sm"
                      >
                        Delete
                      </button>
                      <button
                        onClick={() => { duplicatetasks(task); setActiveMenuId(null); }}
                        className="block w-full text-left px-4 py-2 hover:bg-gray-100 text-sm"
                      >
                        Duplicate
                      </button>
                      <button
                        onClick={() => handleShare(task)}
                        className="block w-full text-left px-4 py-2 hover:bg-gray-100 text-sm"
                      >
                        Share
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {isPopupOpen && (
        <AddTaskPopup
          onClose={handleClosePopup}
          onTaskCreate={handleTaskUpdate}
          taskToEdit={currentTask}
        />
      )}

      <ToastContainer
        autoClose={5000}
        closeButton={false}
        pauseOnHover={false}
        draggable={true}
        position="top-right"
      />
    </div>
  );
};

export default AllTasks;

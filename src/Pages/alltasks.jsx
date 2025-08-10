import React, { useState, useEffect } from "react";
import data from "../assets/data.js";
import { ToastContainer, toast } from "react-toastify";
import AddTasks from "../Components/AddTasks/addtasks.jsx";
import AddTaskPopup from "../Components/AddTaskPopUp/addtaskpopup.jsx";

const AllTasks = () => {

      const [tasks, setTasks] = useState([]);
      const [isPopupOpen, setIsPopupOpen] = useState(false);
      const [currentTask, setCurrentTask] = useState(null);
    
      useEffect(() => {
        setTasks(data);
      }, []);
    
      const handleEdit = (taskId) => {
        const taskToEdit = tasks.find((task) => task.id === taskId);
        setCurrentTask(taskToEdit);
        setIsPopupOpen(true);
      };
    
      const handleDelete = (taskId) => {
        setTasks(tasks.filter((task) => task.id !== taskId));
      };
    
      const deletePop = () => {
        toast.warning(`Task deleted successfully`, {
          className: "toast-delete",
        });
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
    
      const handleTaskCreate = (newTask) => {
        setTasks([...tasks, { ...newTask, id: tasks.length + 1 }]);
      };

    return (
        <>
         <div className="px-4 py-1">
      <div className="mt-8">
        {tasks.length === 0 ? (
          <p className="text-3xl mt-32 flex items-center justify-center text-gray-500 text-center">
            No tasks available
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="bg-white rounded-lg shadow p-6 flex flex-col sm:flex-row sm:items-center justify-between"
              >
                <div className="flex-1">
                  <h2 className="text-xl font-semibold mb-2">{task.title}</h2>
                  <p className="text-gray-600 mb-2">{task.description}</p>
                  <div className="flex gap-4 text-sm flex-wrap">
                    <div className="px-2 py-1 rounded bg-blue-100 text-blue-700 font-medium">
                      {task.status}
                    </div>
                    {task.important === "Yes" && (
                      <div className="px-2 py-1 rounded bg-yellow-100 text-yellow-700 font-medium">
                        Important
                      </div>
                    )}
                    {task.dueDate && (
                      <div className="px-2 py-1 rounded bg-gray-100 text-gray-700 font-medium">
                        Due: {task.dueDate}
                        {task.dueTime && (
                          <span> at {task.dueTime}</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex gap-3 mt-4 sm:mt-0 sm:ml-6">
                  <button onClick={() => handleEdit(task.id)}>Edit</button>
                  <button
                    onClick={() => {
                      handleDelete(task.id);
                      deletePop();
                    }}
                  >
                    Delete
                  </button>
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
        </>

    );
}
export default AllTasks;

import { useState, useEffect } from "react";

const CompletedTasks = () => {
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    const saved = localStorage.getItem("tasks");
    setTasks(saved ? JSON.parse(saved) : []);
  }, []);

  const completedTasks = tasks.filter((task) => task.status === "Completed");

  return (
    <div className="p-8">
      {completedTasks.length === 0 ? (
        <p className="text-gray-500">No completed tasks found.</p>
      ) : (
        <div className="grid gap-4">
          {completedTasks.map((task) => (
            <div key={task.id} className="bg-white rounded shadow p-4">
              <h2 className="text-lg font-semibold">{task.title}</h2>
              <p className="text-gray-600">{task.description}</p>
              <div className="flex gap-2 mt-2 text-sm">
                <span className="px-2 py-1 rounded bg-blue-100 text-blue-700 font-medium">
                  {task.status}
                </span>
                {task.dueDate && (
                  <span className="px-2 py-1 rounded bg-gray-100 text-gray-700 font-medium">
                    Due: {task.dueDate}
                    {task.dueTime && <span> at {task.dueTime}</span>}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CompletedTasks;

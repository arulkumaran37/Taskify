function ImportantTasks({ tasks, searchTerm = "" }) {
  const importantTasks = tasks.filter(
    (task) =>
      (task.important === "Yes" || task.important === true) &&
      task.title?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-8">
      {importantTasks.length === 0 ? (
        <p className="text-gray-500">No important tasks found.</p>
      ) : (
        <div className="grid gap-4">
          {importantTasks.map((task) => (
            <div key={task.id} className="bg-white rounded shadow p-4">
              <h2 className="text-lg font-semibold">{task.title}</h2>
              <p className="text-gray-600">{task.description}</p>
              <div className="flex gap-2 mt-2 text-sm">
                <span className="px-2 py-1 rounded bg-blue-100 text-blue-700 font-medium">
                  Important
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
}
export default ImportantTasks;
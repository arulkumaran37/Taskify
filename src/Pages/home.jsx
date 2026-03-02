import AddTasks from "../Components/AddTasks/addtasks.jsx"; 
import AllTasks from "./alltasks.jsx";

const Home = ({ tasks, setTasks, searchTerm }) => {
  const handleTaskCreate = (newTask) => {
    setTasks([
      ...tasks,
      { ...newTask, id: tasks.length + 1, notified: false }, // 👈 add notified: false
    ]);
  };

  return (
    <div className="px-4 py-8">
      <AddTasks onTaskCreate={handleTaskCreate} />
      <AllTasks tasks={tasks} setTasks={setTasks} searchTerm={searchTerm} />
    </div>
  );
};

export default Home;

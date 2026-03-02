import { useState, useEffect } from 'react';
import Home from './Pages/home.jsx';
import Sidebar from './Components/SideBar/Sidebar.jsx';
import { Route, Routes } from 'react-router-dom';
import Important from './Pages/importanttasks.jsx';
import Completed from './Pages/completedtasks.jsx';
import Alltasks from './Pages/alltasks.jsx';
import NavBar from './Components/NavBar/Navbar.jsx';
import './App.css';

function App() {
  const [tasks, setTasks] = useState(() => {
    const savedTasks = localStorage.getItem("tasks");
    return savedTasks ? JSON.parse(savedTasks) : [];
  });

  useEffect(() => {
    localStorage.setItem("tasks", JSON.stringify(tasks));
  }, [tasks]);

  const [searchTerm, setSearchTerm] = useState("");

  return (
    <div>
      <Sidebar />

      <NavBar setSearchTerm={setSearchTerm} tasks={tasks} setTasks={setTasks} />

      <main className="ml-64 mt-16 p-4">
        <Routes>
          <Route path='/' element={<Home tasks={tasks} setTasks={setTasks} searchTerm={searchTerm} />} />
          <Route path='/home' element={<Home tasks={tasks} setTasks={setTasks} searchTerm={searchTerm} />} />
          <Route path='/completed' element={<Completed tasks={tasks} setTasks={setTasks} searchTerm={searchTerm} />} />
          <Route path='/alltasks' element={<Alltasks tasks={tasks} setTasks={setTasks} searchTerm={searchTerm} />} />
          <Route path='/important' element={<Important tasks={tasks} setTasks={setTasks} searchTerm={searchTerm} />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;

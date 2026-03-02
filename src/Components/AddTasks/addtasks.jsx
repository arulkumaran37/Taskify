import React, { useState } from 'react';
import AddTaskPopup from '../AddTaskPopUp/addtaskpopup.jsx';
import TaskBg from '../../assets/task.png'
import { IoAddCircleSharp } from "react-icons/io5";
const AddTask = ({ onTaskCreate }) => {
  const [showPopup, setShowPopup] = useState(false);

  const togglePopup = () => {
    setShowPopup(!showPopup);
  };

  const handleClose = () => {
    setShowPopup(false);
  };

  const handleTaskCreate = (newTask) => {
    onTaskCreate(newTask);
    console.log('Task created:', newTask);
    
  };

  return (
    <div className='addtask'>
      {showPopup && <AddTaskPopup onClose={handleClose} onTaskCreate={handleTaskCreate} />}
      <div className='relative rounded w-30 border-[#546FFF] border hover:cursor-pointer hover:shadow-xl'>
        <img src={TaskBg} alt="" onClick={togglePopup} className='h-30  rounded-lg border border-gray-300 shadow'/>
        <button onClick={togglePopup} className='absolute bottom-2 right-2 rounded-full  '>
          <IoAddCircleSharp className='text-3xl text-blue-400 rounded-full ' />
          <span onClick={togglePopup} className='absolute right-1 top-10 bg-[#546FFF] text-white px-2 rounded-2xl w-25'>AddTask</span>
        </button>

      </div>

    </div>
  );
};

export default AddTask;
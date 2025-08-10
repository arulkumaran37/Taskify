import React, { useState } from 'react';
import AddTaskPopup from '../AddTaskPopUp/addtaskpopup.jsx';

const AddTask = ({ onTaskCreate }) => {
  const [showPopup, setShowPopup] = useState(false);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);

  const togglePopup = () => {
    setShowPopup(!showPopup);
  };

  const handleClose = () => {
    setShowPopup(false);
  };

  const handleTaskCreate = (newTask) => {
    onTaskCreate(newTask);
    setShowSuccessMessage(true);
    console.log('Task created:', newTask);
  };

  return (
    <div className='addtask'>
      {showPopup && <AddTaskPopup onClose={handleClose} onTaskCreate={handleTaskCreate} />}
      <button onClick={togglePopup} className='bg-amber-500'>Add Task</button>
      {showSuccessMessage && (
        <p>Task has been successfully created!</p>
      )}
    </div>
  );
};

export default AddTask;
import data from "../assets/data.js";
import Home from '../Pages/home.jsx'

const ImportantTasks = () => {
    const importantTasks = data.filter(task => task.important);
    return (
        <div>
            <h1>Important Tasks Page</h1>

                <Home />

        </div>
    );
}
export default ImportantTasks;

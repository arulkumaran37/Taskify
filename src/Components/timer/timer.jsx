import { useState, useEffect } from 'react';

const DeadlineNotifier = ({ deadline }) => {
  const [timeLeft, setTimeLeft] = useState(null);

  useEffect(() => {
    if (!deadline) {
      setTimeLeft(null);
      return;
    }

    const interval = setInterval(() => {
      const now = new Date();
      const deadlineDate = new Date(deadline);
      const diff = deadlineDate - now;

      if (diff <= 0) {
        setTimeLeft("00:00");
        clearInterval(interval);
      } else {

        const day = Math.floor(diff / 1000 / 60 / 60 /24);
        const hours = Math.floor((diff / 1000 / 60 / 60) % 24);

        const minutes = Math.floor((diff / 1000 / 60) % 60);
        const seconds = Math.floor((diff / 1000) % 60);

        const formatted =
          `${day.toString().padStart(2, ' ')}d:
          ${hours.toString().padStart(2, '0')}h:
          ${minutes.toString().padStart(2, '0')}m:
          ${seconds.toString().padStart(2, '0')}s`;

        setTimeLeft(formatted);
      }
    },[]);

    return () => clearInterval(interval);
  }, [deadline]);

 if (!deadline) return null;

  return (
    <div className="px-2 py-1 rounded bg-green-100 text-green-700 font-medium">
      {`Time left: ${timeLeft}`}
    </div>
  );
};

export default DeadlineNotifier;